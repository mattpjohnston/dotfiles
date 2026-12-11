---
name: service-craft
description: Design, debug, test, and review backend service reliability in any language. Use for outbound deadlines, queues, retries, idempotency, caching, API error contracts, authorization, and partial-failure recovery.
---

# Service craft

Apply to the change at hand; repo instructions win.

## Deadlines, retries & concurrency

- Bound every outbound call (connect, headers, and body read) within the operation's overall deadline; propagate cancellation and bound concurrency, response sizes, and queue batches.
- Do not retry inside interactive requests. Move retryable work to a queue with bounded attempts, backoff + jitter, and a terminal failure path. Check SDK/platform defaults first so exactly one layer owns retries.
- Retry only transient failures on safe/idempotent operations with a stable idempotency key across attempts.

## Atomic writes & partial failures

- Enforce uniqueness in storage rather than check-then-write. Verify webhook signatures against the raw body, record event IDs, and handle duplicates and out-of-order delivery.
- An external side effect (payment, email) and a local DB transaction are not one atomic operation. Define partial-failure recovery so credits are preserved, unknown outcomes are reconciled, and work is never marked complete before durable storage succeeds.
- Rate-limit unauthenticated operations that spend money, and enforce object-level authorization on reads and writes rather than only at route entry.

## Caching gotchas

- Make key, tenant/user scope, TTL, invalidation trigger, and refresh-failure behavior explicit. Never cache private data under a public key or cache an error as an empty success.
- A process-local lock or cache does not coordinate across Workers isolates or service instances; use durable coordination only when an invariant actually requires it.
- Coalesce concurrent refreshes only on measured need, and always release pending state on failure so later callers recover.

## Errors & structure

- Use explicit result types for expected failures where the language/repo supports them; reserve exceptions for unexpected faults and preserve original causes.
- Translate failures to safe HTTP status/bodies at the boundary (no tokens, stack traces, or raw upstream bodies). Log once at the handling boundary with operation, correlation ID, duration, and safe classification.
- Do not add DI containers, universal transport wrappers, or circuit breakers without an observed need. On long-lived processes, stop accepting work before draining; on Workers, use supported request/`waitUntil`/Queue lifetimes.

## Verification

- Exercise timeouts, cancellation, dependency errors, duplicate/out-of-order events, and mid-write failures against real local storage and narrow boundary doubles when practical; assert durable state, not mock call counts.
- Run the repo's relevant checks for the scope of the change and report exact commands and coverage gaps.

## Related

- [AWS Builders' Library: Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) · [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- Pair with `ts-backend-craft`, `python-craft`, or `sql-craft` when relevant; core rules are self-contained here.
