---
name: frontend-craft
description: Build, debug, test, and review frontend features in TanStack Start with React or Solid. Use for routes, loaders, server functions, SSR hydration, reactivity, forms, accessibility, browser security, and Playwright/Vitest tests.
---

# Frontend craft

Apply to the change at hand; repo instructions win.

## Stack and references

- Greenfield apps default to **TanStack Start** with **React or Solid** (match existing framework in existing repos; do not introduce Next.js, RSC, or Angular defaults). Toolchain: pnpm, strict TypeScript, type-aware oxlint, oxfmt, Vitest, Playwright.
- Read [TanStack Start boundaries](references/tanstack-start.md) for routing, loaders, SSR, server functions, or Workers deployment.
- Read [React and Solid state](references/react-solid.md) for component state, effects, or Solid reactivity gotchas.
- Read [Accessibility and browser security](references/accessibility-security.md) for forms, navigation, auth, or untrusted content.

## State ownership, effects, and server boundaries

- One owner per value: shareable filters, sort, and pagination in validated URL search params; transient UI state local; remote data in route loaders or TanStack Query. Compute derived values during render rather than syncing state through `useEffect` + `setState`, and handle user actions in event handlers rather than effects.
- Guard async UI work against races and stale overwrites (`AbortController` or request cancellation), deduplicate or disable double-submits on mutations, and roll back optimistic updates cleanly on error.
- Add TanStack Query only when caching, invalidation, polling, or mutations have a real caller. When used, preload the exact same query keys in route loaders and include every input affecting the result in the key.
- Instantiate router and QueryClient per SSR request; never share authenticated caches across requests or users, and clear client caches on account switch or logout.
- Every server function and server route is a public endpoint: validate input at runtime and check auth plus object-level authorization on the server. Keep secrets, bindings, and DB code out of client bundles.
- Use server functions for app RPCs and server routes for external APIs or webhooks; do not add a parallel Hono endpoint without an external caller.

## UI, accessibility, security, and performance

- Match the repo's visual system and cover loading, empty, error, pending submission, and success states without losing form input or focus on failure.
- Prefer native HTML controls (`<button>`, `<a href>`, `<label>`, `<dialog>`) over clickable `<div>`s and ARIA patches; keep keyboard navigation and visible focus indicators intact.
- Never inject untrusted HTML without strict sanitization, never store long-lived auth tokens in `localStorage` (prefer `HttpOnly`, `SameSite`, `Secure` cookies), and validate redirect targets against open redirects.
- Keep browser-only APIs out of SSR and match initial client render to SSR output. Measure waterfalls, bundle cost, or interaction latency before adding memoization or code splitting.

## Verification

- Default to black-box Playwright E2E tests (`test/e2e/`) for user journeys (assert persisted writes survive reload, direct navigation works, and unauthorized calls fail) when a practical local path exists; use black-box integration or component tests under `test/integration/` or `tests/` (asserting accessible outcomes, never internals, and avoiding colocated `src/**/*.test.*`) only for behavior E2E cannot cheaply isolate. Otherwise verify the closest observable behavior and disclose gaps.
- For SSR changes, verify initial response, hydration, client navigation, console errors, and keyboard/a11y basics.
- Run the repo's relevant checks (typecheck, lint, format, tests, e2e, build as scoped to the change) and report exact commands and outcomes.

## Related

- Grounded in *You Might Not Need an Effect*, Solid reactivity docs, *Inclusive Components*, and OWASP browser security. Pair with `frontend-design`, `web-design-guidelines`, or `workers-best-practices` when relevant. React performance advice does not transfer to Solid.
