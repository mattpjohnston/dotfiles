# Default stack and domain skills

Read this file when starting a new project, choosing a stack, or picking a domain craft skill. Follow existing repository versions and scripts during unrelated work; schedule major stack upgrades as dedicated, verifiable changes and check official docs/registries for current stable APIs.

## Default stack

- **Infrastructure:** Cloudflare-native by default (Workers, D1, R2, KV, `@cloudflare/vite-plugin`, `cf` CLI). Use Queues for independent jobs, Workflows for multi-step jobs that must resume after interruption, and Durable Objects for shared state that needs coordination per key.
- **Static & content websites:** Astro on Cloudflare Workers.
- **Interactive web applications:** Solid 2.0 (NOT SolidStart) or TanStack Start (Solid or React) on Cloudflare Workers.
- **TypeScript APIs:** Hono on Cloudflare Workers.
- **State management:** TanStack Query when server data needs client caching, invalidation, or synchronization; XState when nested or parallel transitions benefit from an explicit state machine.
- **JS/TS tooling & styling:** Vite 8+ (Rolldown), pnpm, strict TypeScript, type-aware oxlint and oxfmt (prefer over legacy ESLint/Webpack), Vitest, Playwright. Modern native CSS (`@layer`, nesting, `light-dark()`, container queries, `oklch()`); if a styling framework is needed, prefer StyleX over Tailwind; zero runtime CSS-in-JS.
- **Python (APIs, ML, scientific, grading, scripting):** Litestar for Python APIs; uv, ruff, ty, pytest.
- **Systems, CLIs, TUIs, backends & native desktop:** Rust (Axum for HTTP backends, Tauri 2 + Solid 2.0 for cross-platform desktop apps/popovers, GPUI for native GPU desktop workspaces like Baro, Ratatui for TUIs), or static `CGO_ENABLED=0` Go where Go's stdlib/concurrency/control-plane ecosystem is the stronger fit.
- **Data, boundaries & sandboxes:** SQLite (WAL) / Cloudflare D1 for local and edge state (`sqlx`/`rusqlite` in Rust, `modernc.org/sqlite` in Go), migrating to PostgreSQL if a workload outgrows SQLite/D1; DuckDB + Polars for analytical/scientific workloads; Valibot or Zod v4 (TS, Standard Schema), msgspec / Pydantic v2 (Python/Litestar), and serde + `ts-rs` (Rust ↔ TS codegen); rootless Podman (OCI) for local sandboxes.

## Domain craft skills

Domain-specific implementation guidance lives in `~/.agents/skills/` (`frontend-craft`, `ts-backend-craft`, `python-craft`, `rust-craft`, `go-craft`, `sql-craft`, `service-craft`, `ml-craft`, `cli-craft`, plus manual `c-cpp-craft` and `sci-data-craft`). Load only the relevant skill when working in that domain, and check official docs for current platform APIs.
