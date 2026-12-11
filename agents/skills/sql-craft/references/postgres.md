# PostgreSQL

Check the project's PostgreSQL version, driver, migration tool, and hosting configuration before selecting syntax or operational commands. These rules supplement the shared SQL correctness rules in SKILL.md.

## Types and constraints

- Use native types that match the domain. Use NOT NULL, foreign keys, unique constraints, and CHECK constraints to enforce durable invariants.
- A CHECK expression that evaluates to NULL does not reject a row. Add NOT NULL when absence is invalid.
- Decide whether NULL values should count as duplicates in a uniqueness rule. Verify support before using version-specific features such as NULLS NOT DISTINCT.
- Use integer minor units or numeric with a deliberate precision and scale for money. Keep currency explicit and avoid conversion through JavaScript floating point when exactness matters.
- Use timestamptz for instants. PostgreSQL preserves the instant, not the original timezone name. Store that name separately when the domain needs it.
- Use date for calendar dates and timestamp without time zone only when the domain really describes a timezone-free local time.
- Use jsonb for genuinely variable document data. Keep fields that define relationships or important invariants in constrained columns.

## Upserts and deterministic results

- Use INSERT ... ON CONFLICT against a real matching uniqueness rule. Define whether a conflict means ignore, replace, increment, or reject.
- Deduplicate bulk upsert input deterministically before a single statement tries to update the same target row twice.
- For DISTINCT ON, begin ORDER BY with the DISTINCT ON expressions, then choose descending event time and a unique tie-breaker when selecting the latest row.
- Specify NULLS FIRST or NULLS LAST where nullable sort keys affect the result. Include stable tie-breakers in pagination.
- Use RETURNING when the caller needs the actual row written, rather than assuming an earlier read is still current.

## Transactions and concurrency

- A transaction alone does not make a read-then-write sequence race-free. Identify the invariant and choose an atomic conditional write, constraint, explicit lock, or suitable isolation level.
- PostgreSQL's default Read Committed isolation gives each statement a new snapshot. Do not assume repeated reads in one transaction see identical data.
- Prefer atomic updates with predicates for counters and balances. Check affected rows or RETURNING to distinguish success from a rejected condition.
- Use SELECT ... FOR UPDATE when the operation needs a locked read of existing rows. It does not lock an absent row into existence. Use uniqueness constraints or another appropriate strategy for insertion races.
- Acquire locks in a consistent order and keep transactions short. Do not hold a transaction open while calling payment, email, or other external services.
- Set appropriate statement and lock timeouts through the driver or transaction configuration. Keep all transaction statements on the same checked-out connection and roll back before releasing a failed transaction.

### Bounded transaction retries are a narrow exception

The general rule against retrying outbound service calls inside requests still applies. A PostgreSQL-only transaction may need a bounded retry for serialization failure SQLSTATE 40001 or, after inspecting the operation, deadlock SQLSTATE 40P01.

- Retry the complete transaction, including the reads and logic that choose subsequent writes. Do not retry only the failed statement in an aborted transaction.
- Keep retry ownership in one transaction helper or caller. Bound attempts and elapsed time within the request deadline, with backoff and jitter where appropriate.
- Put no non-transactional side effects in the retried body. Use a transactional outbox or durable follow-up when a committed write must trigger external work.
- Do not blanket-retry uniqueness violations or all database exceptions. A uniqueness violation may represent a permanent conflict, not a transient race.
- A lost connection during commit can leave the result unknown. Do not blindly repeat a non-idempotent write. Reconcile using a durable operation ID or idempotency key.
- If a transaction cannot finish within the interactive budget, return a deliberate retryable result or move the operation to durable work. Do not loop indefinitely.
- Test concurrent sessions and assert the invariant and final row values, not merely the number of retries.

## Indexes and query plans

- Measure realistic queries with representative data. Compare estimated and actual row counts, scans, buffers, sorting, and total execution time.
- EXPLAIN does not execute the query. EXPLAIN (ANALYZE, BUFFERS) does, including writes and invoked functions. Use a safe local or staging dataset unless an approved production measurement is necessary.
- Do not treat wrapping EXPLAIN ANALYZE in a rollback as universally harmless. Sequence changes and external function side effects may not roll back.
- Choose composite index column order from actual equality, range, ordering, and pagination needs. Measure rather than assuming one ordering fits every query.
- Consider partial and expression indexes only when query predicates and expressions can use them. Check write overhead and redundant indexes.
- PostgreSQL does not automatically index referencing foreign-key columns. Assess indexes for joins and parent updates or deletes.
- Inspect stale statistics and query shape before forcing an index or changing server-wide planner settings.

## Migrations and operational safety

- Keep applied migrations append-only. Use expand, backfill, switch callers, then contract so rolling deployments and rollback remain possible.
- Inspect the lock mode, expected duration, and rewrite behavior of each ALTER TABLE operation on the actual PostgreSQL version and data volume.
- Use a deliberate lock timeout so a migration fails rather than waiting indefinitely and blocking other work. Test the migration tool's transaction behavior.
- CREATE INDEX CONCURRENTLY avoids blocking ordinary writes for the whole build, but still takes locks, performs more work, and may wait on other transactions. It cannot run inside a transaction block.
- A failed concurrent index build can leave an invalid index. Inspect validity and plan recovery before retrying. IF NOT EXISTS does not prove an existing index has the intended definition or is valid.
- Where supported and appropriate, add eligible foreign-key or CHECK constraints as NOT VALID, then validate separately. Do not assume the same technique works for every constraint type.
- Batch and resume backfills by stable keys. Verify counts and constraints before removing compatibility code.
- Obtain approval and a recovery plan before production changes. A successful local migration is not permission to run it remotely.

## PostgreSQL from Workers

- Verify that the driver, adapter, and PostgreSQL host support the deployed Workers runtime. Inspect current Cloudflare guidance rather than copying a Node server pool configuration.
- Consider Hyperdrive when its connection pooling fits the workload. Do not add it or provision a database without a concrete requirement and approval for remote changes.
- With Hyperdrive, follow the documented per-invocation client lifecycle and close the client correctly. Hyperdrive manages the underlying origin pool. A module-global client or application pool is not a substitute.
- Verify session-state, prepared-statement, transaction, and caching behavior for the chosen driver and pooling mode. Do not rely on session state surviving checkout or treat pooler caching as application authorization.
- Keep connection strings in secrets or generated bindings and redact them from logs. Bound queries and connection establishment within the operation deadline.

## Test on PostgreSQL

- Run dialect-dependent queries, migrations, and constraints against a real isolated PostgreSQL instance matching the supported major version. SQLite fixtures are not a substitute.
- Test NULL behavior, duplicate keys, deterministic ties, tenant boundaries, and timestamp round trips.
- Use multiple independent connections to exercise competing updates, uniqueness races, and retry paths. Assert durable outcomes after commit.
- Apply migrations from both an empty database and the supported previous schema. Verify that the previous application version remains compatible during expansion.
- Run the repository's typecheck, lint, format, database tests, and affected e2e journeys. This reference does not install a PostgreSQL server or those checks.

## Official references

- [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).
- [PostgreSQL date and time types](https://www.postgresql.org/docs/current/datatype-datetime.html).
- [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html).
- [Serialization failure handling](https://www.postgresql.org/docs/current/mvcc-serialization-failure-handling.html).
- [CREATE INDEX and concurrent builds](https://www.postgresql.org/docs/current/sql-createindex.html).
- [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html).
- [Hyperdrive connection lifecycle](https://developers.cloudflare.com/hyperdrive/concepts/connection-lifecycle/).
- [Connecting Workers to PostgreSQL with Hyperdrive](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/).
