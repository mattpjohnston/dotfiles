---
name: sql-craft
description: Write, debug, test, and review SQL and schema changes for Cloudflare D1, SQLite, and PostgreSQL. Use for queries, joins, NULL traps, transactions, concurrency, migrations, tenant isolation, query plans, and DB tests.
---

# SQL craft

Apply to the change at hand; repo instructions win.

## Dialect, grain, and NULL correctness

- Identify the exact engine and version first (D1/SQLite vs PostgreSQL). For PostgreSQL queries, concurrency, migrations, or Workers/Hyperdrive connections, read [PostgreSQL guidance](references/postgres.md).
- Do not port Snowflake `QUALIFY`/`MERGE`, PostgreSQL types, or server-specific locking syntax into D1/SQLite.
- State the row grain and unique key before writing joins, aggregates, dedupes, or upserts; never slap `DISTINCT` onto a join to mask an accidental many-to-many blowup.
- `NULL` traps: prefer `EXISTS` and `NOT EXISTS` over `NOT IN` (which yields unknown when a subquery has `NULL`); putting a predicate on a nullable `LEFT JOIN` table inside `WHERE` silently turns it into an `INNER JOIN`; in SQLite, declared column types do not enforce domain validity without explicit constraints (`CHECK`, `NOT NULL`, `STRICT`).
- Store money in integer minor units or exact decimal with explicit scale (never binary float). Store instants in UTC and convert only for display; use half-open `[start, end)` time windows.
- Always include a unique tie-breaker in `ORDER BY` for latest-row or paginated queries.

## Indexing, pagination, and query patterns

- Keep predicates sargable so B-tree indexes stay usable: rewrite `WHERE DATE(created_at) = ?` as `created_at >= ? AND created_at < ?`, and match composite index column order to equality predicates first, then range or sort columns.
- Prefer keyset (cursor) pagination (`(created_at, id) < (?, ?)`) over deep `OFFSET` on large or live tables, because `OFFSET` scans discarded rows and drifts under concurrent writes.
- Eliminate N+1 query loops with joins, CTEs, or batched queries. Bound result sizes and avoid `SELECT *` on stable API contracts.

## Safe writes, isolation, and migrations

- Bind values via driver parameters; allowlist dynamic identifiers and sort directions. Scope private reads and writes by both object ID and owner or tenant ID.
- Avoid read-modify-write races and write skew: enforce uniqueness and foreign keys in the database and use atomic conditional writes (`UPDATE ... SET balance = balance - ? WHERE id = ? AND balance >= ?`) or `INSERT ... ON CONFLICT` instead of preflight `SELECT` checks. Make upserts and webhook writes idempotent.
- Verify the engine's actual transaction API: D1 is single-threaded with a 100-bound-parameter cap per statement and uses `db.batch()` rather than interactive multi-round-trip `BEGIN`/`COMMIT`. Chunk bulk writes cleanly. (PostgreSQL `40001`/`40P01` full-transaction retry exception is covered in `references/postgres.md`.)
- Keep migrations append-only (expand, migrate, contract) so rollbacks do not break against changed schemas. Obtain explicit approval and a backup or Time Travel bookmark before production migrations; batch and make large backfills resumable.

## Query plans and verification

- Inspect plans on realistic data before adding indexes (`EXPLAIN QUERY PLAN` for SQLite; see `references/postgres.md` for Postgres `EXPLAIN ANALYZE` write caveats).
- Test dialect-dependent queries on the real target engine (SQLite fixtures do not validate PostgreSQL) covering empty tables, `NULL`s, duplicate keys, ties, concurrent writes, and cross-tenant isolation.
- Run local migrations, DB tests, and relevant repo checks for the change; report exact commands and gaps.

## Analytics note

- On analytics warehouses (dbt, Snowflake, Postgres), validate partition and clustering changes with real plans and costs, and ensure `MERGE` sources have one deterministic row per target key.

## Related

- [D1 SQL API](https://developers.cloudflare.com/d1/sql-api/) · [SQLite query planner](https://www.sqlite.org/queryplanner.html) · [SQLite NULL handling](https://www.sqlite.org/nulls.html)
- Grounded in *Designing Data-Intensive Applications*, *SQL Performance Explained*, and *The Art of PostgreSQL*.
