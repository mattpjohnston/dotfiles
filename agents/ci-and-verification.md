# CI cost hygiene, project checks, and test setup

Read this file when setting up a new repo, editing GitHub Actions workflows, tuning test speed/sharding, or configuring automated PR review.

## Project checks (Lauren Tan checklist)

Use [Lauren Tan's engineering checklist](https://x.com/poteto/status/2130046873268334977) when setting up a project or changing behaviour. Keep checks in the repository so people and agents can run them with the same command.

- For an existing repo, run `project-check --plan` if installed. Read the commands and use `project-check --run` only in a trusted checkout. For a new project, use the check command from `mattpjohnston/repo-seed` unless the repo already supplies a stricter one.
- Extend the project's existing check command to cover formatting, types, lint, dependency boundaries, unused code, and public behaviour. Run the same command in CI on a clean checkout with locked dependencies. Give longer checks a separate command and CI job.
- For rules that must hold across many inputs or event sequences, use property tests against the public API (`fast-check` in TS, `proptest` in Rust, `Hypothesis` in Python, native fuzz tests in Go with seed corpus in `go test`). Keep a small failing example as a regression.
- When setting up or updating TypeScript checks, include Knip locally and in CI with real entry points. For web UI changes, run `@axe-core/playwright` on representative screens and interactive states alongside manual keyboard and focus checks.
- For high-risk decisions, state an invariant and test it at runtime (or a solver/model checker for the smallest useful rule). Use replayable traces for timing and concurrency bugs. Redact private data. Plan a limited rollout and a way back for live changes.
- Before adding a prompt, skill, or review rule, check what a tool can decide. For the rest, keep representative inputs, expected outcomes, and a baseline; remove rules that do not help.
- For a new repo, include a failing example, a passing check, and a CI entry before the first merge. For existing repos, preserve stronger checks.

## Speed, profiling, and sharding

- Measure before optimizing: state the baseline, change one thing, measure again. Separate queue, setup, build, and test time; report sample size, wall time, and runner minutes.
- Aim for useful local feedback within 10 seconds and a first PR result within a minute (planning targets, not timeouts). A fast lane is not a merge gate.
- Remove repeated setup before cutting coverage. Share immutable build outputs only for identical inputs; isolate writable state. If sharding, prove every test runs exactly once. For test selection, fall back to full on unknown or shared inputs and compare against the full suite.
- Before adding a test, identify the failure no existing check detects. Change one rule on purpose in a disposable copy to see whether the test catches it.
- Profile the critical path before choosing tools. Measure cold and warm installs separately from test execution.

## CI cost hygiene (private repos)

- Split CI into parallel lanes only when suites genuinely exceed ~3–4 minutes: on private repos, avoid over-sharding short suites where repeated setup and per-job whole-minute rounding raise billed minutes, and fold tiny glue/hygiene/gate steps into the main job unless path filtering genuinely skips a heavy (>2 min) browser, Docker/OCI, Rust, or research lane.
- Standardize across every private repository:
  1. Do **not** double-run pure-test CI on both `pull_request` and `push: branches: [main]` — keep `pull_request` (enforced by `main-via-pr`) plus `workflow_dispatch`, and reserve `push` for deploys, release tags (`v*`), or main-only smoke checks.
  2. Gate PR workflows so draft PRs do not run CI (`types: [opened, synchronize, reopened, ready_for_review]` with `if: github.event_name != 'pull_request' || !github.event.pull_request.draft`).
  3. Configure PR `concurrency` with `cancel-in-progress: true`.
  4. Path-filter heavy browser/E2E, Docker/OCI sandbox, and polyglot lanes.
  5. Keep heavy mutation, fuzz, dual cold-cache reproducibility, secondary-browser (WebKit), and weekly hygiene loops off per-PR/per-merge runs (`workflow_dispatch` or release tags only, no idle Sunday cron burn on private repos).
  6. Set Dependabot on private repos to `interval: monthly`, grouped, with `open-pull-requests-limit: 1` per ecosystem (keeping security alerts enabled).
  7. Set explicit `retention-days` (`1`–`7`) on `actions/upload-artifact` and keep per-repo Actions caches under the 10 GiB free ceiling.

## Runners, Playwright, and Greptile

- Standard GitHub-hosted runners are free on **public** repos — never attach self-hosted runners to public repos. On **private** repos, use GitHub-hosted runners (`ubuntu-slim` for lightweight/glue/non-Docker/non-browser jobs; `ubuntu-latest` for browser, Docker/OCI, Rust, or heavy compute) until an ephemeral self-hosted runner stack is in place.
- Guard cached Playwright installs with `cache-hit != 'true'` (drop `--with-deps` for headless Chromium on Ubuntu runners, use `--only-shell chromium` when headless-shell suffices, configurable `E2E_PORT`, `fullyParallel: true`, `retries: 0`, per-test isolated state, and a shard-completeness guard). Commit `.oxfmtrc.json` and repo-root `.editorconfig` (`root = true`), and default Cloudflare Workers/Vite/Astro projects to `pnpm` + Node 24 LTS unless pinned otherwise.
- Ship `.greptile/config.json` in every repo (`strictness: 2`, `commentTypes: ["logic", "syntax"]`, `triggerOnDrafts: false`, `autoReview: ["open"]`, `excludeAuthors: ["dependabot[bot]", "renovate[bot]"]`, and `ignorePatterns` for lockfiles, build outputs, and vendored skills). Run one full review when marked Ready for Review and invoke `@greptileai` once after fixes if needed.
