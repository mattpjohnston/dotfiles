---
name: sql-craft
description: Write, debug, test, and review SQL and schema changes for Cloudflare D1, SQLite, and PostgreSQL. Use for queries, joins, NULL traps, transactions, concurrency, migrations, tenant isolation, query plans, and DB tests.
---

# SQL craft

Apply to the change at hand; repo instructions win.

## Dialect & correctness gotchas

- Identify the exact engine and version first (D1/SQLite vs PostgreSQL). For PostgreSQL queries, concurrency, migrations, or Workers/Hyperdrive connections, read [PostgreSQL guidance](references/postgres.md).
- Do not port Snowflake `QUALIFY`/`MERGE`, PostgreSQL types, or server-specific locking syntax into D1/SQLite.
- State the row grain and unique key before writing joins, aggregates, dedupes, or upserts; never slap `DISTINCT` onto a join to mask an accidental many-to-many blowup.
- `NULL` traps: prefer `EXISTS`/`NOT EXISTS` over `NOT IN` (which yields unknown when a subquery has `NULL`); putting a predicate on a nullable `LEFT JOIN` table inside `WHERE` silently turns it into an `INNER JOIN`; in SQLite, declared column types do not enforce domain validity without explicit constraints.
- Store money in integer minor units or exact decimal with explicit scale (never binary float). Store instants in UTC and convert only for display; use half-open `[start, end)` time windows.
- Always include a unique tie-breaker in `ORDER BY` for latest-row or paginated queries.

## Safe writes, isolation & migrations

- Bind values via driver parameters; allowlist dynamic identifiers/sort directions. Scope private reads and writes by both object ID and owner/tenant ID.
- Enforce uniqueness and foreign-key invariants in the database (a preflight `SELECT` is not concurrency protection). Make upserts and webhook writes idempotent.
- Verify the engine's actual transaction API: D1 uses batch/supported APIs rather than arbitrary interactive `BEGIN`/`COMMIT`. (PostgreSQL `40001`/`40P01` full-transaction retry exception is covered in `references/postgres.md`.)
- Keep migrations append-only (expand → migrate → contract). Obtain explicit approval and a backup/recovery bookmark before production migrations; batch and make large backfills resumable.

## Query plans & verification

- Inspect plans on realistic data before adding indexes (`EXPLAIN QUERY PLAN` for SQLite; see `references/postgres.md` for Postgres `EXPLAIN ANALYZE` write caveats). Bound result sizes and avoid `SELECT *` on stable API contracts.
- Test dialect-dependent queries on the real target engine (SQLite fixtures do not validate PostgreSQL) covering empty tables, `NULL`s, duplicate keys, ties, and cross-tenant isolation.
- Run local migrations, DB tests, and relevant repo checks for the change; report exact commands and gaps.

## Analytics note

- On analytics warehouses (dbt, Snowflake, Postgres), validate partition/clustering changes with real plans and costs, and ensure `MERGE` sources have one deterministic row per target key.

## Related

- [D1 SQL API](https://developers.cloudflare.com/d1/sql-api/) · [SQLite query planner](https://www.sqlite.org/queryplanner.html) · [SQLite NULL handling](https://www.sqlite.org/nulls.html)
