---
name: service-craft
description: Design, debug, test, and review backend service reliability in any language. Use for outbound deadlines, queues, retries, idempotency, caching, API error contracts, authorization, and partial-failure recovery.
---

# Service craft

Apply to the change at hand; repo instructions win.

## Deadlines, retries, and backpressure

- Bound every outbound call (connect, headers, and body read) within the operation's overall deadline. Propagate cancellation and bound inbound payload sizes, response sizes, worker concurrency, and queue batches so slow dependencies cannot exhaust memory or sockets.
- Do not retry inside interactive requests. Move retryable work to a queue or durable workflow with bounded attempts, exponential backoff and a terminal failure path (dead-letter or explicit failed state). Use full jitter when the application controls retry timing.
- Check SDK and platform defaults first so exactly one layer owns retries (stacked retries cause retry storms). Retry only transient failures on safe or idempotent operations with a stable idempotency key across attempts, honor `Retry-After` on 429 or 503, and never retry non-429 4xx client errors.
- Use monotonic clocks for elapsed durations and timeouts; never rely on wall-clock alignment across hosts or event arrival order for correctness.

## Atomic writes, outbox, and partial failures

- Enforce uniqueness in storage rather than check-then-write. Verify webhook signatures against the raw body, record event IDs, and handle duplicate and out-of-order delivery.
- An external side effect (payment, email, webhook dispatch) and a local DB transaction are not one atomic operation. Record an explicit intent or transactional outbox row before calling the external system, transition state with compare-and-swap predicates (`WHERE status = 'pending'`), and define reconciliation for unknown outcomes so credits are preserved and work is never marked complete before durable storage succeeds.
- Rate-limit unauthenticated operations that spend money, validate user-supplied outbound URLs against SSRF, and enforce object-level authorization on reads and writes rather than only at route entry.

## Caching gotchas

- Make key, tenant or user scope, TTL, invalidation trigger, and refresh-failure behavior explicit. Never cache private data under a public key or cache an error as an empty success.
- A process-local lock or cache does not coordinate across Workers isolates or service instances; use durable coordination (or fencing tokens when stale writers can outlive leases) only when an invariant actually requires it.
- Coalesce concurrent refreshes only on measured need, and always release pending state on failure so later callers recover.

## Errors, observability, and structure

- Use explicit result types for expected failures where the language or repo supports them; reserve exceptions for unexpected faults and preserve original causes.
- Translate failures to safe HTTP status and bodies at the boundary (no tokens, stack traces, or raw upstream bodies). Emit one wide structured JSON event at the handling boundary with operation, correlation ID, duration, status, and safe error class rather than scattered debug prints.
- When diagnosing a request across services, prefer OpenTelemetry for distributed tracing. Propagate trace context across trusted calls and messages, keep sensitive data out of spans and baggage, and verify that a failed request can be followed across the boundary.
- Do not add DI containers, universal transport wrappers, or circuit breakers without an observed need. On long-lived processes, stop accepting work before draining. On Workers, respect the lifetime of the request, `waitUntil`, Queue consumer or Workflow step.

## Verification

- Exercise timeouts, cancellation, dependency errors, duplicate and out-of-order events, and mid-write failures against real local storage and narrow boundary doubles when practical; assert durable state, not mock call counts.
- Run the repo's relevant checks for the scope of the change and report exact commands and coverage gaps.

## Related

- [AWS Builders' Library: Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) · [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- Grounded in *Designing Data-Intensive Applications*, *Release It!*, and the *AWS Builders' Library*. Pair with `ts-backend-craft`, `python-craft`, or `sql-craft` when relevant; core rules are self-contained here.
