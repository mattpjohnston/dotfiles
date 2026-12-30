# CI cost hygiene, project checks, and test setup

Read this file when setting up a new repo, editing GitHub Actions workflows, designing a test harness, consolidating tests, tuning test speed/sharding, or configuring automated PR review.

## Project checks (Lauren Tan checklist)

Use [Lauren Tan's engineering checklist](https://x.com/poteto/status/2130046873268334977) when setting up a project or changing behaviour. Keep checks in the repository so people and agents can run them with the same command.

- For an existing repo, run `project-check --plan` if installed. Read the commands and use `project-check --run` only in a trusted checkout. For a new project, use the check command from `mattpjohnston/repo-seed` unless the repo already supplies a stricter one.
- Extend the project's existing check command to cover formatting, types, lint, dependency boundaries, unused code, and public behaviour. Run the same command in CI on a clean checkout with locked dependencies. Give longer checks a separate command and CI job.
- For rules that must hold across many inputs or event sequences, use property tests against the public API (`fast-check` in TS, `proptest` in Rust, `Hypothesis` in Python, native fuzz tests in Go with seed corpus in `go test`). Keep a small failing example as a regression.
- When setting up or updating TypeScript checks, include Knip locally and in CI with real entry points. For web UI changes, run `@axe-core/playwright` on representative screens and interactive states alongside manual keyboard and focus checks.
- For high-risk decisions, state an invariant and test it at runtime (or a solver/model checker for the smallest useful rule). Use replayable traces for timing and concurrency bugs. Redact private data. Plan a limited rollout and a way back for live changes.
- Before adding a prompt, skill, or review rule, check what a tool can decide. For the rest, keep representative inputs, expected outcomes, and a baseline; remove rules that do not help.
- For a new repo, include a failing example, a passing check, and a CI entry before the first merge. For existing repos, preserve stronger checks.

## Verification loop

- Check the plan against repo instructions. After a focused regression, use `project-check --run --fast` (executable `scripts/test-fast`, then locked npm/pnpm `test:fast`, otherwise full). Use full for shared or unknown changes. Keep a deterministic user journey in required CI. Run the fast subset locally; in CI run each test once per environment, not both the subset and its superset. Never substitute a fast subset or PR text for a passing full check on the current head.
- For independent QA on a trusted, clean commit, choose the operate route in `~/.agents/routing.md` and run `project-qa AGENT MODEL "user journey" [EFFORT]`. This runs the full local project check first. Run any missing repo extras separately. Give the worker the user goal and failure boundary, not a walkthrough. Without Rex, use a fresh worker with the same brief or report the block. A QA worker is not the code reviewer. Choose an inspector that can write private evidence; if it cannot, report the block rather than granting broader permissions.
- Inspect the transcript and side effects for success, repeat use, likely failure and recovery. Attach a redacted excerpt or recording, commit ID, full results and known gaps. Keep private paths, customer data, session details and raw agent logs local. Recheck invalidated evidence on a new head.
- Use local fixtures by default. Only after an approved staging deployment, run `project-qa --staging` on the deployed commit. The repo's reviewed `scripts/qa-staging SHA EVIDENCE_DIR` must reject non-staging targets and mismatched revisions, use isolated test accounts, check the journey, clean up its data, and write a redacted `observations.txt`. Never fall back to production. Block promotion on failure, preserve the reproduction and prepare a revert for review. For auto-deploy branches do QA before merge and ask before deployment.

## Test design and consolidation

Follow [Fin's approach to evaluating a suite](https://fin.ai/blog/should-you-rewrite-your-whole-test-suite) and [Kent C. Dodds on confidence](https://kentcdodds.com/blog/write-tests). Judge the faults caught, isolation, determinism and cost. Let the mix of tests follow the risks.

- Before adding a test, name the fault existing checks miss. Prove the test catches it on the broken revision or by deliberately changing one rule in a disposable copy. A build error proves nothing about detection.
- Give each test only the resources it needs. Pure rules need no DOM or network. For a screen, use real components and control external responses at the network boundary. Use a real browser for behaviour that depends on it.
- Isolate writable state and clean up timers, listeners and processes. Check suspect tests alone and in a different order. For date logic, vary the controlled clock and time zone across relevant boundaries. Measure slow or leaky tests and turn repeated mistakes into lint or runtime checks that explain the fix.
- Before replacing tests, inventory behaviours and past incidents. Build the candidate separately. Run both suites on the same good revision and against the same deliberately broken examples in disposable copies. Check each failure occurred for the intended reason.
- Compare individual missed faults, runtime, flakes and leaks. Investigate any lost detection even if aggregate coverage or mutation scores improve. Preserve unique regressions and real platform, privacy, permissions, concurrency and recovery checks. Follow the existing approval rule for any weaker gate.

## Speed, profiling, and sharding

- Measure before optimizing: state the baseline, change one thing, measure again. Separate queue, setup, build, and test time; report sample size, wall time, and runner minutes.
- Aim for useful local feedback within 10 seconds and a first PR result within a minute (planning targets, not timeouts). A fast lane is not a merge gate.
- Remove repeated setup before cutting coverage. Share immutable build outputs only for identical inputs; isolate writable state. If sharding, prove every test runs exactly once. For test selection, fall back to full on unknown or shared inputs and compare against the full suite.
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
- Where Greptile is enabled, ship `.greptile/config.json` (`strictness: 2`, `commentTypes: ["logic", "syntax"]`, `triggerOnDrafts: false`, `autoReview: ["open"]`, `excludeAuthors: ["dependabot[bot]", "renovate[bot]"]`, and `ignorePatterns` for lockfiles, build outputs, and vendored skills). Run one full review when marked Ready for Review and invoke `@greptileai` once after fixes if needed.
