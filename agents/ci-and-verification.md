# Verification loops, testing harness, and CI efficiency

Read this file when setting up a repo, editing GitHub Actions workflows, designing or rewriting a test harness, tuning CI cost or latency (`tune-ci`), pruning noisy tests (`garden-tests`, `tune-flaky-tests`), running independent or staging QA, or configuring formal checks, Playwright, Knip, or Greptile.

Standards here align three primary references with [Lauren Tan's engineering checklist](https://x.com/poteto/status/2130046873268334977):
- [Ben Holmes — Fix your agent's verification loop](https://x.com/BHolmesDev/status/2138010573598032078) (Lean, Fast, Robust)
- [Vincent Koc — Making OpenClaw CI faster and 95% cheaper](https://vincent.build/openclaw-ci-cost-reduction/) (7 CI efficiency techniques + adaptive testing)
- [Fin.ai — Should you rewrite your whole test suite?](https://fin.ai/blog/should-you-rewrite-your-whole-test-suite) (constrained testing harness, pyramid tiers, diagnostic runner, mutation-measured rewrites)

## 1. Verification loop: Lean, Fast, Robust

Keep checks in the repository so people and agents run the exact same command locally and in CI (`project-check --plan`, then `--run` in a trusted checkout). For a new project, apply `mattpjohnston/repo-seed` and ship a failing example, passing check, and CI entry before the first merge; preserve stronger checks on existing repos.

### Lean — pull weeds before they spread

Agents copy whatever testing patterns already exist in a codebase. Remove poor patterns before agents replicate them:

- Use `tdd-seams` and `codebase-design` to agree public seams first and work in vertical slices (red → green). Reject implementation-coupled tests (internal mocks, call counts, CSS/HTML snapshot regexes), tautological assertions (recomputing expected output the same way as prod), mock drift (boundary mocks diverging from real APIs), and horizontal bulk test dumps.
- Delete tests covering low-value internal playgrounds or duplicating stronger owners (`garden-tests`). Cover critical user funnels (signup, auth, billing, core workflows) with real Playwright E2E added *after* the behaviour works.
- Before adding a prompt, skill, or review rule, check whether a type, lint rule, or script can enforce it. Keep representative inputs and baselines for prose rules and remove ones that do not help.

### Fast — keep agents in flow on every turn

- Use Rust-based static tools (`oxlint --type-aware`, `oxfmt`, `ruff`, `ty`, `vitest`, `cargo clippy`). In legacy or hybrid JS repos that still need an ESLint plugin (for example React Compiler rules), offload general rules to Oxlint and enable `eslint --cache` so repeat turns run in seconds.
- Include Knip locally and in CI with real entry points for TypeScript repos. Run `@axe-core/playwright` on representative screens and interactive states alongside manual keyboard and focus checks.
- Iterate with a focused regression, then `project-check --run --fast` or `project-check --run --changed` (`scripts/test-fast` / `scripts/test-changed` / locked `test:fast` / `test:changed`, falling back to full). Never substitute a fast subset or PR text for a passing full check on the current head.
- Aim for useful local feedback within 10 seconds and a first PR result within a minute (planning targets, not timeouts). Hillclimb CI parallelization from measured baselines, never guesses.

### Robust — close the 90% → 99% → 100% trust gap

- **Computer-use QA agents (hybrid pre-merge + post-merge):**
  - *Pre-merge local QA:* On high-risk changes (loss of work, access, money, concurrent ownership, or a critical user journey), choose the `operate` route in `~/.agents/routing.md` and run `project-qa AGENT MODEL "user journey" [EFFORT]` on a clean commit. This runs the full local check first, then spawns an independent Rex worker (never the code reviewer) with the user goal and failure boundary (not a walkthrough). Without Rex, use a fresh worker with the same brief or report the block; choose an inspector that can write private evidence, and report a block rather than granting broader permissions. Capture screenshots/recordings and a redacted transcript (`observations.txt`) covering success, repeat use, likely failure, and recovery. Keep private paths, customer data, and raw logs local; attach redacted evidence and the commit SHA to the PR. Recheck invalidated evidence on a new head.
  - *Post-merge live staging QA:* Only after an approved staging deployment, run `project-qa --staging`. The repo's reviewed `scripts/qa-staging SHA EVIDENCE_DIR` (starter template in `repo-seed/templates/qa-staging.sh`) must reject non-staging URLs and mismatched revisions, use isolated test accounts, check the end-to-end journey, clean up its data, and write a redacted `observations.txt`. Never fall back to production. On failure, block promotion, preserve the reproduction, and open a clean revert PR for review before changes reach production. For auto-deploy branches, complete QA before merge and ask before deployment.
- **Property testing (90% → 99%):** For domain invariants (parsers, serializers, round trips, policy engines, financial rounding, state transitions), write property tests against the public API with explicit input dictionaries (`fast-check` in TS, `proptest` in Rust, `Hypothesis` in Python, native `go test -fuzz` with seed corpus in Go). Run bounded checks/seeds in ordinary CI, keep extended fuzzing on `workflow_dispatch`, and keep minimal failing counterexamples as permanent regressions.
- **Bounded model checking (last-mile concurrency and state-machine proof):** For mission-critical sync engines, conflict resolution, locks, queues, or multi-actor state transitions, specify the invariant and state machine in **TLA+ / TLC** (or **TLA-ts** / **Z3**) under the **small-scope hypothesis** (2–3 concurrent actors, bounded cycles) to exhaustively check reachable state graphs for race conditions. Document what the model proves and track spec-to-code drift explicitly. Use replayable traces for timing bugs, redact private data, and plan a limited rollout and rollback path for live changes.

## 2. Constrained testing harness and suite rewrites (Fin.ai)

Measure suites against four Kent Beck Test Desiderata properties: **Behavioral** (mutation testing / deliberate fault injection), **Isolated** (standalone + shuffled order + zero leaks), **Deterministic** (controlled clocks + temporal boundary probes), and **Fast** (per-tier duration budgets).

### Pit-of-success harness rules (enforce in lint, not prose alone)

In TypeScript repos, adopt `repo-seed/templates/ts-test-harness/` (`oxlint` JS plugin + Vitest diagnostic setup) alongside `templates/ts-test-helpers/`. Every lint error names its exact replacement so agents fix violations without asking:

1. **No real timers or sleeps** (`setTimeout`, `setInterval`, `sleep`) → use a controlled fake clock (`vi.useFakeTimers()` / test clock fixture).
2. **No raw wall-clock reads** (`Date.now()`, zero-arg `new Date()`) → start tests at a fixed instant (`vi.setSystemTime(...)` or injected clock).
3. **No `waitFor` polling** → wait for user-visible state (`findBy*` or Playwright web-first assertions).
4. **No `data-testid` / `*ByTestId`** → query by accessible role, label, or text. When an element has no accessible name, fix the UI component to expose one rather than falling back to a test ID.
5. **No custom per-test timeouts** → fix the slow or flaky cause instead of hiding it.

### Pyramid tiers by file name

Each test declares its tier in its filename and receives only the resources that tier needs (enforced by `lint-test-layout` and `test-harness/pyramid-boundaries`):

- `*.unit.test.*`: pure rules — **no DOM, no network** (runs in Node; fastest, forms the broad base).
- `*.component.test.*`: UI components — **DOM, no network**.
- `*.integration.test.*` / `*.feature.test.*`: boundary wiring — real local storage/runtime or network-boundary mocks (MSW / local worker).
- `e2e/*.spec.*` / `*.e2e.test.*`: critical user journeys — real browser (Playwright).

### Give agents "eyes" — diagnostic runner and temporal probes

Pass/fail alone hides 500ms unit tests, leaked listeners, and leap-day bugs. Wire `repo-seed/templates/ts-test-harness/diagnostic-setup.mjs` from a Vitest setup file and run `project-check --run --probe` (which isolates `TMPDIR`, sets `TZ=America/Los_Angeles`, and exports `PROJECT_CHECK_PROBE=1` + `PROJECT_CHECK_PROBE_DATES` for date-sensitive tests to consume via `getProbeDates()`) to surface:

- Per-test duration budget warnings on every run (`unit` 100ms, `component` 500ms, `integration` 2000ms) via `diagnostic-setup.mjs`.
- Leaked `process` listeners and stray `process.env` mutations via `diagnostic-setup.mjs` (add repo-specific checks for DOM/`window` listeners, open handles, timers, or leftover temp files where relevant).
- Temporal and locale determinism probes across UTC and `America/Los_Angeles` **New Year's Eve** (`2026-12-31T23:59:59Z`, `2027-01-01T07:59:59Z`), **leap day** (`2028-02-29T12:00:00Z`), and **DST transitions** (`2026-03-08T09:59:59Z`, `2026-11-01T08:59:59Z`).

### Repeatable subsystem rewrite procedure

When consolidating or rewriting an overgrown suite (prefer rewriting one subsystem at a time over piecemeal nudging):

1. Read production code first; inventory all behaviours currently tested plus past customer-facing incidents.
2. Build the replacement candidate separately against the constrained harness, shifting shape from an overloaded integration trophy toward a fast pyramid.
3. Run both old and candidate suites on the same healthy revision and against the same deliberately broken faults (or mutation testing) in disposable copies. Verify every failure occurs for the intended assertion (a build failure proves nothing).
4. Compare individual missed faults, wall/CPU runtime, flakes, and leaks. Investigate any lost detection even if aggregate coverage or mutation scores rise. Preserve unique regressions and platform, privacy, permission, concurrency, and recovery checks.
5. **Fix the harness, UI accessibility, or procedure** whenever a rewrite hits friction (never hand-patch one test and move on). Follow the approval rule before loosening any gate.

## 3. CI cost, latency, and adaptive testing (OpenClaw 7 techniques)

Use `tune-ci` for pipeline audits/optimization, `garden-ci` to repair broken main or release-validation checks, `garden-tests` for sustained cleanup campaigns, and `tune-flaky-tests` for intermittent failures and fault injection. Watch **two clocks** together — **CI feedback time (p50/p90)** and **PR delivery cycle time (open → merge)** (`agent-scorecard` reports raw open → merge p50/p90; reconstruct ready/draft transitions separately when measuring draft-adjusted delivery cohorts) — alongside runner minutes and compute cost. Measure before optimizing, separate queue/setup/build/test time, change one thing, and verify on comparable cohorts.

1. **Delete waste first + test-line growth guard:** Read production code before tests, keep one strong owner per contract, and enforce a PR test-line growth budget (`repo-seed/scripts/check_test_budget.py`, default 400 net new test lines without consolidation offset or explicit `Test-budget-justification:` rationale). Never offset growth by deleting an independent safety contract.
2. **Put each check at the right stage:** Separate required PR answers, lightweight main-push guards, and scheduled/release broad validation (each qualifying a named revision with an explicit owner). Stop superseded or unneeded work *before* runner allocation:
   - Gate PR workflows so draft PRs do not run CI (`types: [opened, synchronize, reopened, ready_for_review]` with `if: github.event_name != 'pull_request' || !github.event.pull_request.draft`).
   - Configure `concurrency` with `cancel-in-progress: true` on PR lanes.
   - Classify changed paths in a lightweight `ubuntu-slim` preflight job before starting heavy browser, Docker/OCI, Rust, Python, or Go lanes.
   - On **private** repos: never double-run pure-test CI on both `pull_request` and `push: branches: [main]` (keep `pull_request` enforced by `main-via-pr` plus `workflow_dispatch`; reserve `push` for deploys, `v*` release tags, or small main-only smoke checks), and keep heavy mutation, fuzz, secondary-browser, and weekly hygiene loops off idle Sunday crons (`workflow_dispatch` or release tags only).
   - Reuse unchanged security scan results (e.g. CodeQL per-category baselines) only when bound to unchanged inputs, category, success, and bounded age; re-run changed, stale, failed, or incomplete categories.
3. **Deduplicate automated reviews:** Run one automatic review when a PR opens or becomes ready (`autoReview: ["open"]`, `triggerOnDrafts: false`, `statusCheck: true` in `.greptile/config.json`) and request follow-ups explicitly after material fixes. Run local branch reviews before pushing draft churn. Before merging, inspect every Greptile thread, fix valid findings or dismiss with a dated reason, resolve each thread, and re-invoke `@greptileai` once after material fixes.
4. **Deterministic adaptive test selection:** Choose affected tests with boring, inspectable code from the exact `base...head` diff (preserving additions, deletions, and renames): map explicit owners, sibling tests, reverse imports, and declared disk-fixture inputs, and always union fixed smoke and policy checks.
   - **Fail closed:** missing, unknown, shared, or unclassifiable inputs widen to the full suite. An empty plan is valid only for proven non-code diffs and must still emit the required status check.
   - Separate independent language/platform owners (e.g. TS-only changes skip Rust/Python/Docker proof; shared config/fixtures run both).
   - Expose local `test:changed` (`project-check --run --changed`) and a CI escape hatch (e.g. `CI_TEST_SELECTION=full`) to revert to full runs without editing tests.
   - Replay pre-fix historical regressions to prove selection catches real faults. Keep any learned or historical-graph omission strictly in **shadow mode** (proposal frozen before tests run; zero skip authority until natural-regression recall meets a stated miss budget using the `3/N` upper bound on independent failure episodes).
5. **Catch cheap failures locally; use faster tools:** Keep formatting, lint, and focused/changed tests fast locally before pushing to remote runners, while retaining required CI gates. Qualify faster compilers/checkers (e.g. `tsgo`/`tsrs`) on identical inputs against the release checker and retain the release checker as fallback until proven.
6. **Stop rebuilding the same environment:**
   - Use **blobless checkouts** (`fetch-depth: 0` with `filter: blob:none`) whenever merge-base diff history is required without downloading all historical blobs up front. On **private** repos, do not combine `filter: blob:none` with `persist-credentials: false` in jobs that run `git show`, `git cat-file`, `gitleaks git`, or other commands that lazily fetch historical blobs (unauthenticated lazy fetches fail on private repos). Harden `gitleaks git` steps to fail closed on git errors or `0 commits scanned` when the commit range has non-empty diffs, because `gitleaks` can exit `0` after a subprocess `git` failure.
   - Key caches strictly to the reused artifact (lockfile + toolchain + platform; key Playwright browser caches to the resolved Playwright version + OS + arch rather than churning on unrelated lockfile edits), guard restores with `cache-hit != 'true'`, verify trusted cache writers, and stay under the 10 GiB per-repo cache ceiling.
   - Split runtime payloads from build tooling where consumers differ. Trim simulator/platform startup overhead without trimming tested behaviour.
   - Reuse workers (`isolate: false` in Vitest) *only* on proven pure/stateless unit lanes where every test resets mocks, timers, handles, and fixtures (verified cold and shuffled); keep process isolation for DB, network, and E2E lanes. Narrow fixtures so tests load only what they need.
7. **Pack, balance, and size from evidence:**
   - Sharding is not parallelism. Avoid over-sharding short suites (<3–4 min), especially on private repos where repeated setup and whole-minute billing rounding raise cost; fold tiny glue/hygiene steps into the main job unless path filtering genuinely skips a heavy (>2 min) lane.
   - Pack compatible small suites first, balance stragglers using measured per-shard timings, and prove shard completeness (every test runs exactly once). End conditional or sharded workflows with a fail-closed always-run `gate` job.
   - Right-size runners from measured CPU, peak memory, and elapsed time: standard GitHub-hosted runners are free on **public** repos (never attach self-hosted runners to public repos); on **private** repos, use `ubuntu-slim` for lightweight/glue/non-Docker/non-browser jobs and `ubuntu-latest` for browser, Docker/OCI, Rust, or heavy compute (avoid 10× macOS private runners unless native OS proof is required).

## 4. Standard repo defaults (Dependabot, Playwright, formatting, Greptile)

- **Dependabot (private repos):** `interval: monthly`, grouped, `open-pull-requests-limit: 1` per ecosystem, keeping security alerts enabled.
- **Artifacts:** Always set explicit `retention-days` (`1`–`7`) on `actions/upload-artifact`.
- **Playwright:** `--only-shell chromium` when headless-shell suffices, drop `--with-deps` for headless Chromium on Ubuntu runners, cache with `cache-hit != 'true'` keyed on Playwright version + OS + arch, configurable `E2E_PORT`, `fullyParallel: true`, `retries: 0`, per-test isolated state, and shard-completeness guard.
- **TypeScript / JS formatting & runtime:** Commit `.oxfmtrc.json` and repo-root `.editorconfig` (`root = true`), and default Cloudflare Workers/Vite/Astro projects to `pnpm` + Node 24 LTS unless pinned otherwise.
- **Greptile:** Where enabled, ship `.greptile/config.json` (`strictness: 2`, `commentTypes: ["logic", "syntax"]`, `triggerOnDrafts: false`, `autoReview: ["open"]`, `statusCheck: true`, `excludeAuthors: ["dependabot[bot]", "renovate[bot]"]`, ignoring lockfiles, build outputs, and vendored skills). Run one full review when ready; before merge, inspect every Greptile thread, fix valid findings or dismiss with a dated reason, resolve each thread, and invoke `@greptileai` once after material fixes.
