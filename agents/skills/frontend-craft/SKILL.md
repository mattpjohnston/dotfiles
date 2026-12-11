---
name: frontend-craft
description: Build, debug, test, and review frontend features in TanStack Start with React or Solid. Use for routes, loaders, server functions, SSR hydration, reactivity, forms, accessibility, browser security, and Playwright/Vitest tests.
---

# Frontend craft

Apply to the change at hand; repo instructions win.

## Stack & references

- Greenfield apps default to **TanStack Start** with **React or Solid** (match existing framework in existing repos; do not introduce Next.js, RSC, or Angular defaults). Toolchain: pnpm, strict TypeScript, type-aware oxlint, oxfmt, Vitest, Playwright.
- Read [TanStack Start boundaries](references/tanstack-start.md) for routing, loaders, SSR, server functions, or Workers deployment.
- Read [React and Solid state](references/react-solid.md) for component state, effects, or Solid reactivity gotchas.
- Read [Accessibility and browser security](references/accessibility-security.md) for forms, navigation, auth, or untrusted content.

## State ownership & server boundary gotchas

- One owner per value: shareable filters/sort/pagination in validated URL search params, transient UI state local, remote data in route loaders or TanStack Query (never mirror remote data into component state or sync derived state via effects).
- Add TanStack Query only when caching/invalidation/polling/mutations have a real caller. When used, preload the exact same query keys in route loaders and include every input affecting the result in the key.
- Instantiate router and QueryClient per SSR request; never share authenticated caches across requests or users, and clear client caches on account switch/logout.
- Every server function and server route is a public endpoint: validate input at runtime and check auth + object-level authorization on the server. Keep secrets, bindings, and DB code out of client bundles.
- Use server functions for app RPCs and server routes for external APIs/webhooks; do not add a parallel Hono endpoint without an external caller.

## UI & performance discipline

- Match the repo's visual system and cover loading, empty, error, pending submission, and success states without losing form input or focus on failure.
- Keep browser-only APIs out of SSR and match initial client render to SSR output.
- Measure waterfalls, bundle cost, or interaction latency before adding memoization or code splitting.

## Verification

- Use Vitest + framework Testing Library for component behavior (assert accessible outcomes, not internals) and Playwright for changed user journeys (assert persisted writes survive reload, direct navigation works, and unauthorized calls fail) when a practical local path exists; otherwise verify the closest observable behavior and disclose gaps.
- For SSR changes, verify initial response, hydration, client navigation, console errors, and keyboard/a11y basics.
- Run the repo's relevant checks (typecheck, lint, format, tests, e2e, build as scoped to the change) and report exact commands and outcomes.

## Related

- Pair with `frontend-design`, `web-design-guidelines`, or `workers-best-practices` when relevant. React performance advice does not transfer to Solid.
