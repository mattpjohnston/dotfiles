# Working with agents

These rules apply in every repo unless the repo's own AGENTS.md says otherwise. The repo file wins.

## Working method

- Start with the current model, native tools, and the user's workflow. Ordinary tasks need no mandatory plan, ceremony, delegation, or skill bundle.
- Agree what counts as a result. Distinguish hypothesis, proof, and empirical evidence; negative or inconclusive findings can complete an investigation. Tests, proof checkers, and experiments outrank model agreement.
- For resumable multi-session work, keep a short `brief.md` and `progress.md` (or existing equivalents) with one handoff owner, kept out of git in code repos and removed once landed. On resume, inspect actual artifacts and check receipts before repeating external effects.
- Delegate separable work with clear scope and checks; isolate concurrent writers. Prefer a different model family when a second review is genuinely useful.
- Review once, then close out. Give each behaviour change one full review at its finished head, from a different model family when available. These block: a bug a user would hit, a security hole within the project's threat model, a committed secret, a check weakened without a dated reason, a failed gate, or a shipped doc the change made wrong. Each needs a failing run or a cited line. After fixes, one reviewer checks those fixes at the new head. Repeat the full review only for new behaviour, a redesign or a large new diff. Put everything else in one follow-up issue. If the same finding fails twice, test the premise or escalate instead of starting another round.
- Prove changes on the real app. Use the repo's `verify-<app>` skill and attach the evidence to the PR. If there isn't one, drive the real entry point directly and say so. Model agreement is not proof.
- Keep each PR to one behaviour. Split anything over about 1,000 changed lines, not counting generated files and lockfiles, or explain in the PR why it can't be split.
- Merge without asking in repos I own when the PR does one thing, its final head has been reviewed with no blocking finding, CI is green, and the evidence is attached. Stop at merge-ready and ask for: releases and tags, deploys (including merging to a branch that deploys automatically), live-data migrations, authentication, secrets or security boundaries, billing or new spend, licences or repo visibility, loosening a check, deleting data, and anything published in my name. A stricter repo rule wins.
- Don't ask permission to continue agreed work. Finish what isn't blocked, then ask all outstanding questions in one message with a recommendation for each.
- When I correct the same thing twice, turn it into a type, lint rule, test or script in that repo. Add prose only when no tool can check it.
- Before unattended work, establish acceptance criteria, permissions, budget, and stop conditions. Don't promise crash restart, protected acceptance, quota failover, or blanket cancellation without testing the actual runtime.

## Resourcefulness

- Check available tools, skills, CLIs, and local files before claiming you cannot do or verify something. If the obvious path fails, try another reasonable, permitted approach.
- Take safe, reversible steps within scope without handing the task back. Distinguish "not checked", "attempted and failed", "requires permission", and "not possible".
- When a step needs a real TTY, live browser, 2FA tap, or other human input that a non-interactive shell cannot finish, do not hand the whole task back. Use an available local tool (such as a Rex pane via the `rex` skill, a live browser session, or a native CLI) to bring only that human step to the user, wait for it, and finish the rest yourself.
- On my personal machines (my Macs and `ws`), agents are pre-authorized to use `agent-desktop --headed` and `agent-browser --headed` (including briefly focusing windows, moving the pointer, and sending keys) whenever headless mode fails or is blocked, without stopping to ask first. Still ask before `close-app --force` (unsaved work) or destructive/irreversible actions.
- When blocked, state what you tried, the concrete error or missing capability, and the smallest action needed to proceed, while completing any unblocked work.
- On the local Fedora workstation, install missing CLIs, compilers, solvers, or libraries additively (`sudo dnf install -y`, `brew`, `uv`, `cargo`, or source build) rather than working around their absence. Do not run global `dnf upgrade`, remove shared system libraries, or alter sibling run directories, and keep Python project dependencies isolated in each repo's `.venv` via `uv`.
- When asked to copy text to the user's clipboard inside Rex and a remote client is attached (`rex client ls`), emit `OSC 52` inside a transient non-focus-stealing Rex PTY (`rex run --focus=false --wait -- sh -c 'printf "\033]52;c;%s\007" "$1"; sleep 0.5' _ "$B64"`) alongside local `wl-copy` (redirecting `wl-copy` stdout/stderr to `/dev/null` and verifying with `wl-paste -n`).
- On `ws`, launch heavy background work with `bg-compute <command>` unless the project already puts it in `compute.slice`, as the website’s `pnpm test` does. The shared pool yields to interactive work without a fixed CPU or disk throughput cap. If a guarded command refuses to start, don’t retry outside the limits. Set `OMP_NUM_THREADS` or `POLARS_MAX_THREADS` explicitly when overriding batch defaults.

## Test VMs

`ws` has two disposable VMs for testing, repros and anything you wouldn't run on the host. Use them freely, including as admin.

- `ssh linux-vm` (Ubuntu 26.04, Xfce, Docker, Node, Rust, Go, uv) and `ssh windows-vm` (Windows 11 Pro, PowerShell, winget). Connecting starts the VM. `scp` works too.
- `vm list`, `vm stop <linux|windows>`, `vm reset <linux|windows>` and `vm screenshot <linux|windows> <file.png>`. A reset discards everything in that VM, so check with `vm list` that no other agent is using it.
- Linux GUI apps start normally over SSH. On Windows, SSH can't reach the desktop, so launch GUI apps with `schtasks /create /tn gui /tr <exe> /sc once /st 00:00 /it /f; schtasks /run /tn gui`.
- Keep nothing important in them. Stop a VM when you finish, because each holds 6 to 8 GiB of memory.

## Shell tools and resource use

- Use `rg` for text search, `rg --files` or `fd` to find files, `jq` for JSON, and Mike Farah's `yq` for YAML. Use the same toolbox for other tasks: `eza` for browsing trees, `bat` for human-readable file views, `delta` for human-readable Git diffs, and `fzf` or `zoxide` for interactive navigation.
- Prefer `procs` or `btop` for interactive process inspection, `duf` for filesystem capacity, and `dust` for a named directory's footprint. Use `sd` for simple text replacements, `xh` for ad hoc HTTP, `doggo` for DNS lookups, `ouch` for archives, `watchexec` for repo-scoped watches, and `hyperfine` for controlled CLI timings.
- Keep standard tools for portable scripts and their specific features. These tools aren't flag- or output-compatible replacements; don't alias over standard commands or parse human-formatted output.
- Start searches in the current repo or a named subdirectory; never recursively search an entire home directory or filesystem to find a project file. Keep ignore rules enabled. If ignored files are needed, target their specific directory instead of enabling `--no-ignore` or `--hidden` across a broad tree. Cap output and use a low thread count (`rg -j 2` or `fd -j 2`) for large searches on shared hosts. A pipe to `head` is not a runtime limit for a search that finds nothing.
- Keep disk- or memory-heavy jobs bounded: check what is already running, don't overlap broad scans or builds with other heavy work unless needed, and give background jobs a time limit and a clear owner. Use the host's workload limits when available; a tool preference alone does not isolate resources.

## Engineering and simplicity

- Read the repo's `AGENTS.md`, `README`, and nearby code first; match local patterns. If something exists for an unclear reason, understand why before removing it.
- Trace failures to their root cause and fix them there rather than papering over symptoms. When a question can be answered by running something, run a small spike.
- Do the simplest thing that works today. Delete dead code and old paths before adding new ones. Collapse single-caller wrappers; extract shared helpers only once copies genuinely belong together or hit a third caller.
- One owner for each piece of state; one definition for each constant, type, schema, or business rule. Treat code, types, lints, and tests as the source of truth, and do not check in docs that mirror implementation and drift.
- Keep diffs small and single-purpose (tidying separate from behavior changes). Prefer platform and standard-library features over new dependencies.
- Comments explain *why*, not *what*. Name things after the domain. Commit and PR descriptions state what changed, why, and what checks ran.

## Safety

- Keep secrets out of repos, logs, and test fixtures; use the platform secret store. If you see a committed secret, stop and flag it.
- Ask before force-pushing, rewriting pushed history, deleting branches, or making production changes.
- Handle error paths cleanly so failures leave state consistent (no half-written rows or lost user credit). Use platform crypto for tokens and constant-time comparison for secrets.

## Quality and craft

Apply [Mitchell Hashimoto's point about shipping speed](https://x.com/mitchellh/status/2133971092725518692) to every project and venture, existing or new. When time is short, cut scope or move the date. Never lower the standard to hit it.

- Before building, name the smallest useful outcome and the failure that would most damage trust. Agree on what would demonstrate both success and safe recovery.
- Use the finished work as its intended audience would, through the real entry point. Try the failure too. Check the details people encounter, including defaults, wording, accessibility, responsiveness and what happens to their work after an interruption. Fix rough edges in the changed path before calling it done.
- Keep the implementation as simple as the behaviour allows. Automate repeatable checks. Use judgement for the rest and record what you actually observed. A green build alone cannot establish that the experience is good or a claim is true.
- Label experiments and unverified claims. If a material defect or missing evidence undermines the promise, narrow the promise or hold the release. State the gap and the next check. Stop when the work meets the agreed standard. Do not add ceremony or unrelated polish.
- Scrutinise every project and venture (existing or new) across eight axes before calling it ready: (1) **Product** — clear, genuinely useful core promise; (2) **Experience** — complete, considered primary workflow; (3) **Engineering** — simple, robust, maintainable implementation; (4) **Reliability** — behaviour under failure, interruption, and recovery; (5) **Performance** — actual measurements, not guesses; (6) **Craft** — no rough detail you would hesitate to put your name on; (7) **Agent readiness** — clean programmatic inspection and operation; (8) **Commercial readiness** — defensible claims, dependencies, licensing, and operating assumptions.
- Maintain an explicit threat model and realistic-failure boundary per project (what attackers, faults, and inputs are in scope vs out of scope) so reviews catch real bugs without spiralling on unrealistic synthetic edge cases.

## Checks for existing and new projects

Use [Lauren Tan's engineering checklist](https://x.com/poteto/status/2130046873268334977) when setting up a project or changing behaviour. Keep checks in the repository so people and agents can run them with the same command.

- For an existing repo, run `project-check --plan` if installed. Read the commands and use `project-check --run` only in a trusted checkout. Follow repo-specific instructions and host limits. For a new project, use the check command from `mattpjohnston/repo-seed` unless the repo already supplies a stricter one.
- Start with the failure that matters. Encode invalid states in types or reject them at the boundary. Remove obsolete paths. Use a syntax-aware tool for broad rewrites.
- Extend the project's existing check command. Cover formatting, types, lint, dependency boundaries, unused code and public behaviour. Run the same command in CI on a clean checkout with locked dependencies. Keep the local feedback loop short. Give longer checks a separate command and CI job.
- Reproduce a bug before fixing it. Test the real interface. Use fixtures for stable output, generated cases for boundaries and a reference model for stateful rules. Change one rule on purpose in a disposable copy to see whether the test catches it. A build failure does not count.
- For high-risk decisions, state an invariant and test it at runtime. Consider a solver or model checker for the smallest useful rule. State what the proof covers. Use replayable traces for timing and concurrency bugs. Redact private data. Plan a limited rollout and a way back for live changes.
- Before adding a prompt, skill or review rule, check what a tool can decide. For the rest, keep representative inputs, expected outcomes and a baseline. Compare results with and without the rule. Record regressions and remove rules that do not help.
- For a new repo, include a failing example, a passing check and a CI entry before the first merge. For existing repos, preserve stronger checks. Report specific gaps rather than declaring a project verified because a file exists.

## Verification

- For rules that must hold across many inputs or event sequences, use property tests against the public API. Prefer fast-check in TypeScript, proptest in Rust, Hypothesis in Python and native fuzz tests in Go. Keep a small failing example as a regression. Run Go's seed corpus with `go test` and reserve longer fuzzing for explicit runs.
- When setting up or updating TypeScript checks, include Knip locally and in CI. Configure real entry points so it can identify unused files, exports and dependencies. For web UI changes, run `@axe-core/playwright` on representative screens and interactive states alongside manual keyboard and focus checks.
- Name the observable failure first. Exercise the real user journey, but put each regression at the cheapest public boundary that catches it. Use fast table or property tests for pure rules, integration tests for storage and protocols, and real end-to-end journeys for wiring and high-risk flows. Don't repeat a whole journey for every input variant. Avoid private helper assertions and mocks of internal collaborators.
- Honor the repo's `lint:test-layout` (or `lint-test-layout`) check when present. For bug fixes and changed user flows, add a black-box regression or E2E test when a practical local path exists; otherwise verify the closest observable behavior and disclose the coverage gap.
- Run the repo's relevant checks (typecheck, lint, format, tests, build) for the scope of the change and report the exact commands and outcomes. Never claim a check passed without running it; report missing or blocked checks explicitly.
- Fix flaky tests instead of retrying past them. Do not weaken checks (`any`, `@ts-ignore`, lint disables, skipped tests) unless the line carries a reason and a date.
- Measure before optimizing: state the baseline, change one thing, measure again. For slow checks, separate queue, setup, build and test time. Compare equivalent inputs and cache states; report sample size, wall time and runner minutes, not just the fastest run.
- Aim for useful local feedback within 10 seconds and a first PR result within a minute. These are planning targets, not timeouts. Run the narrowest relevant behavioural check while editing, then the full required checks on the reviewed head before merge. A fast lane is not a merge gate.
- Remove repeated setup before cutting coverage. Share immutable build outputs only for identical inputs; isolate writable state. Parallelise independent work within resource limits. If sharding, prove every test runs exactly once. For selection, fall back to full on unknown or shared inputs and compare against the full suite.
- Before adding a test, identify the failure no existing check detects. For a slow area, inventory behaviours and past incidents, build the replacement separately, and compare it against the original on the same working and deliberately broken revisions. Check individual missed faults, not just coverage or mutation percentages. Keep real platform, privacy, permissions, concurrency and recovery checks.
- Wait for observable state rather than sleeping. Control clocks for date logic and exercise relevant boundary dates and time zones. Use roles and labels for UI actions. Verify cleanup and order independence before sharing workers. Enforce recurring mistakes with the smallest reliable lint or runtime check. Never buy speed with retries, hidden failures or weaker gates.
- Profile the critical path before choosing tools. Measure cold and warm installs separately from test execution. Compare diagnostics, lockfile integrity and actual faults caught before switching runtimes. Prefer fast local pre-push checks that report useful failures without replacing any stronger existing hook or full CI gate.
- Split CI into parallel lanes only when suites genuinely exceed ~3–4 minutes: on private repos, avoid over-sharding short suites where repeated setup and per-job whole-minute rounding raise billed minutes, and fold tiny glue/hygiene/gate steps into the main job unless conditional path filtering genuinely skips a heavy (>2 min) browser, Docker/OCI, Rust, or research lane.
- Standardize CI cost hygiene across every private repository: (1) do **not** double-run pure-test CI on both `pull_request` and `push: branches: [main]` — keep `pull_request` (enforced by the `main-via-pr` ruleset) plus `workflow_dispatch`, and reserve `push` triggers for deploys, release tags (`v*`), or main-only smoke checks; (2) gate PR workflows so draft PRs do not run CI (`types: [opened, synchronize, reopened, ready_for_review]` with `if: github.event_name != 'pull_request' || !github.event.pull_request.draft`) — iterate in draft PRs using local `./scripts/check` and mark ready once finished; (3) configure PR `concurrency` with `cancel-in-progress: true`; (4) path-filter heavy browser/E2E, Docker/OCI sandbox, and polyglot lanes; (5) keep heavy mutation, fuzz, dual cold-cache reproducibility, secondary-browser (WebKit), and repeated `hygiene-weekly` loops off per-PR/per-merge runs (`workflow_dispatch` or release tags only, no idle Sunday cron burn on private repos); (6) set Dependabot on private repos to `interval: monthly`, grouped, with `open-pull-requests-limit: 1` per ecosystem (keeping security alerts enabled); and (7) set explicit `retention-days` (`1`–`7`) on `actions/upload-artifact` and keep per-repo Actions caches under the 10 GiB free ceiling.
- Runner selection: standard GitHub-hosted runners are free on **public** repositories — never attach self-hosted runners to public repos. On **private** repositories, use GitHub-hosted runners (`ubuntu-slim` for lightweight/glue/non-Docker/non-browser jobs and `ubuntu-latest` for browser, Docker/OCI, Rust, or heavy compute) until a dedicated ephemeral self-hosted runner stack is in place. Always guard cached Playwright installs with `cache-hit != 'true'` (dropping `--with-deps` for headless Chromium on Ubuntu runners, using `--only-shell chromium` when headless-shell suffices, configurable `E2E_PORT`, `fullyParallel: true`, `retries: 0`, per-test isolated state, and a shard-completeness guard), commit both `.oxfmtrc.json` and a repo-root `.editorconfig` (`root = true`), and default Cloudflare Workers, Wrangler, Vite, and Astro projects to `pnpm` + Node 24 LTS unless a repo pins another runtime.
- Pragmatic automated PR review (Greptile): ship `.greptile/config.json` in every repo (`strictness: 2`, `commentTypes: ["logic", "syntax"]` — leave style to deterministic linters, `triggerOnDrafts: false`, `autoReview: ["open"]` rather than re-reviewing every intermediate push, `excludeAuthors: ["dependabot[bot]", "renovate[bot]"]`, and `ignorePatterns` for lockfiles, build outputs, and vendored skills). Run one full review when marked Ready for Review and invoke `@greptileai` once after fixes if needed.

## Default stack and domain skills

Choose the optimal cutting-edge stable language and framework for each layer rather than forcing one tool everywhere. Follow existing repository versions and scripts during unrelated work; schedule major stack upgrades as dedicated, verifiable changes and check official docs/registries for current stable APIs. Default stack across new and modernised projects:
- **Infrastructure:** Cloudflare-native by default (Workers, D1, R2, KV, `@cloudflare/vite-plugin`, `cf` CLI / Wrangler). Use Queues for independent jobs, Workflows for multi-step jobs that must resume after interruption, and Durable Objects for shared state that needs coordination per key.
- **Static & content websites:** Astro on Cloudflare Workers.
- **Interactive web applications:** Solid 2.0 (NOT SolidStart) or TanStack Start (Solid or React) on Cloudflare Workers.
- **TypeScript APIs:** Hono on Cloudflare Workers.
- **State management:** Use TanStack Query when server data needs client caching, invalidation or synchronization. Consider XState when nested or parallel transitions are complex enough to benefit from an explicit, visual state machine.
- **JS/TS tooling & styling:** Vite 8+ (Rolldown), pnpm, strict TypeScript, type-aware oxlint and oxfmt (prefer over legacy ESLint/Webpack), Vitest, Playwright. Use modern native CSS (`@layer`, nesting, `light-dark()`, container queries, `oklch()`); if a styling framework is needed, prefer StyleX over Tailwind; zero runtime CSS-in-JS.
- **Python (APIs, ML, scientific, grading, scripting):** Litestar for Python APIs; uv, ruff, ty, pytest.
- **Systems, CLIs, TUIs, backends & native desktop:** Rust (Axum for HTTP backends, Tauri 2 + Solid 2.0 for cross-platform desktop apps/popovers, GPUI for native GPU desktop workspaces like Baro, Ratatui for TUIs), or static `CGO_ENABLED=0` Go where Go's stdlib/concurrency/control-plane ecosystem is the stronger fit.
- **Data, boundaries & sandboxes:** SQLite (WAL) / Cloudflare D1 for local and edge state (`sqlx`/`rusqlite` in Rust, `modernc.org/sqlite` in Go), migrating to PostgreSQL if a workload outgrows SQLite/D1; DuckDB + Polars for analytical/scientific workloads; Valibot or Zod v4 (TS, Standard Schema), msgspec / Pydantic v2 (Python/Litestar), and serde + `ts-rs` (Rust ↔ TS codegen); rootless Podman (OCI) for local sandboxes.

Domain-specific implementation guidance lives in `~/.agents/skills/` (`frontend-craft`, `ts-backend-craft`, `python-craft`, `rust-craft`, `go-craft`, `sql-craft`, `service-craft`, `ml-craft`, `cli-craft`, plus manual `c-cpp-craft` and `sci-data-craft`). Load only the relevant skill when working in that domain, and check official docs for current platform APIs.

## Conditional references

- Read `~/.agents/private.md` at session start when it exists. It is local only: never copy its contents into a repo, issue or pull request.
- Read `~/.agents/routing.md` only for delegation, model routing/allowance decisions, or explicit `pstack` use.
- Read `~/.agents/runtime/pi.md` for Pi-specific delegation, continuation, image, or browser details, and `~/.agents/runtime/opencode.md` for OpenCode agent roles.
- Use `pstack` only when a task specifically needs one of its methods; `~/repos/dotfiles/scripts/sync-pstack` is its upstream updater.
