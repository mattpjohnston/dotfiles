---
name: ts-backend-craft
description: Build, debug, test, and review TypeScript backend code on Cloudflare Workers, Hono, D1, R2, and Queues. Use for server handlers, bindings, validation, outbound HTTP, queues, logging, and Workers runtime tests.
---

# TypeScript backend craft

Apply to the change at hand; repo instructions win.

## Stack defaults

- Greenfield services default to Cloudflare Workers and Hono (add D1, R2, or Queues only when needed; do not provision speculatively). Use TanStack Start server functions or routes for app-owned backend operations, and add Hono only for a distinct API.
- Toolchain: pnpm, strict TypeScript, type-aware oxlint, oxfmt, Vitest, Playwright. Follow existing repo scripts and versions; use `cf` CLI or `wrangler` per project setup.
- Do not introduce Lambda, CDK, NestJS, Express, Axios, or AWS SDK conventions unless the project uses them.

## Workers runtime & boundary gotchas

- Generate binding types via `wrangler types` (or the repo's codegen script); never maintain a parallel hand-written `Env` interface.
- Keep request, user, and transaction state request-local. Module globals are shared across requests inside an isolate and do not coordinate across isolates.
- Await, return, or attach async work to a supported lifetime. Use `ctx.waitUntil` only for bounded best-effort tasks; put durable/retryable work in Queues with idempotent consumers and terminal failure handling.
- Stream large bodies; bound buffering and never consume a `Request`/`Response` body twice.
- Parse untrusted input (JSON, env, params, queue messages, webhooks) once at the boundary into domain types using the repo's existing validation library. Use exhaustive discriminated unions rather than broad defaults; avoid `any`, double casts through `unknown`, and non-null assertions.

## Reliability & security

- Give outbound fetches explicit deadlines/cancellation (covering body reads) and handle non-2xx statuses explicitly.
- Do not retry inside interactive requests; verify SDK/platform retry defaults so one layer owns retries.
- Authorize every protected endpoint against the specific object; verify webhook signatures against the raw body; enforce write idempotency with storage constraints/keys so partial failures never lose credit or leave half-written state.
- Return safe, typed errors at the HTTP boundary (preserving internal cause in structured JSON logs); never expose secrets, raw credentials, or sensitive payloads in client env, responses, or logs.

## Verification

- Test through real request handlers and local platform bindings in the Workers runtime (not Node-only mocks), exercising auth, malformed payloads, timeouts, duplicate messages, and storage failures where relevant.
- Add a regression test for bug fixes and Playwright coverage for changed user journeys when a practical local path exists; otherwise verify the closest observable behavior and disclose coverage gaps.
- Run the repo's relevant checks (`pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, e2e/build as scoped to the change) and report exact commands and outcomes.

## Related

- [Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/) · [Hono best practices](https://hono.dev/docs/guides/best-practices)
- Pair with `workers-best-practices`, `sql-craft`, or `service-craft` when relevant; core rules are self-contained here.
