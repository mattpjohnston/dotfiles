---
name: ts-backend-craft
description: Build, debug, test, and review TypeScript backend code on Cloudflare Workers, Hono, D1, R2, Queues, Workflows and Durable Objects. Use for server handlers, bindings, validation, outbound HTTP, background jobs, logging and Workers runtime tests.
---

# TypeScript backend craft

Apply to the change at hand; repo instructions win.

## Stack defaults

- Greenfield services default to Cloudflare Workers and Hono (add D1, R2, or Queues only when needed; do not provision speculatively). Use TanStack Start server functions or routes for app-owned backend operations, and add Hono only for a distinct API.
- Toolchain: pnpm, strict TypeScript, type-aware oxlint, oxfmt, Vitest, Playwright. Follow existing repo scripts and versions; use `cf` CLI or `wrangler` per project setup.
- Default to native `async`/`await` and discriminated unions for expected failures. Consider Effect 4 when composing typed failures, coordinating concurrent work and cancellation, or managing resource lifetimes and dependencies would otherwise require substantial custom code. Keep it within the domain that benefits and follow existing Effect conventions where adopted.
- Do not introduce Lambda, CDK, NestJS, Express, Axios, or AWS SDK conventions unless the project uses them.

## Type boundaries and Workers runtime traps

- Generate binding types via `wrangler types` (or the repo's codegen script); never maintain a parallel hand-written `Env` interface.
- Parse untrusted input (JSON, env, params, queue messages, webhooks) once at the boundary into narrow domain types using the repo's existing validation library. Model state with discriminated unions and `never` exhaustiveness checks, brand easily confused IDs where risk warrants it, and avoid `any`, double casts through `unknown`, and non-null assertions.
- Keep request, user, and transaction state request-local. Module globals are shared across requests inside an isolate and do not coordinate across isolates.
- Await, return, or attach every Promise to a supported lifetime (let type-aware `no-floating-promises` catch dropped work). Use `ctx.waitUntil` only for bounded best-effort tasks. Make Queue consumers idempotent and handle terminal failures.
- In Cloudflare Workflows, give each durable step a stable name. Use the same operation key across retries of an external write. Test interruption after the write but before the step completes, and verify that replay preserves the result without duplicating the write.
- Consume or explicitly cancel (`await res.body?.cancel()`) every outbound `fetch` response body so Workers isolates do not leak sockets. Stream large bodies, bound buffering, and never consume a `Request` or `Response` body twice.
- Keep Hono handlers inline near routes with `app.route()` modules rather than indirection-heavy controller layers, and centralize safe boundary error mapping in `app.onError()`.

## Reliability and security

- Give outbound fetches explicit deadlines and cancellation (covering body reads), validate user-supplied outbound URLs against SSRF, and handle non-2xx statuses explicitly.
- Do not retry inside interactive requests; verify SDK and platform retry defaults so one layer owns retries.
- Authorize every protected endpoint against the specific object; verify webhook signatures against the raw body; use Web Crypto (`crypto.getRandomValues`, `crypto.subtle.timingSafeEqual`) for tokens and secret comparisons; enforce write idempotency with storage constraints or keys so partial failures never lose credit or leave half-written state.
- Return safe, typed errors at the HTTP boundary (preserving internal cause in structured JSON logs); never expose secrets, raw credentials, or sensitive payloads in client env, responses, or logs.

## Verification

- Test black-box E2E (`test/e2e/`) and integration (`test/integration/` or `tests/`) through real request handlers and local platform bindings in the Workers runtime (not Node-only mocks or colocated `src/**/*.test.ts` unit tests), exercising auth, malformed payloads, timeouts, duplicate messages, and storage failures where relevant. Put fast black-box tests for pure parsers, codecs, or state machines under `test/integration/` or `tests/` via exported APIs.
- Cover request and storage regressions through the Workers entry point. Use Playwright for browser-dependent behaviour, wiring and high-risk journeys. If automation is impractical, verify the closest observable behaviour and disclose the gap.
- Run the repo's relevant checks (`pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, e2e/build as scoped to the change) and report exact commands and outcomes.

## Related

- [Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/) · [Hono best practices](https://hono.dev/docs/guides/best-practices)
- Grounded in *Effective TypeScript*, *Parse, Don't Validate*, and Cloudflare Workers/Hono docs. Pair with `workers-best-practices`, `sql-craft`, or `service-craft` when relevant; core rules are self-contained here.
