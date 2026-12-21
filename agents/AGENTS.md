# Working with agents

These rules apply in every repo unless the repo's own AGENTS.md says otherwise. The repo file wins.

## Working method

- Start with the current model, native tools, and the user's workflow. Ordinary tasks need no mandatory plan, ceremony, delegation, or skill bundle.
- Agree what counts as a result. Distinguish hypothesis, proof, and empirical evidence; negative or inconclusive findings can complete an investigation. Tests, proof checkers, and experiments outrank model agreement.
- For resumable multi-session work, keep a short `brief.md` and `progress.md` (or existing equivalents) with one handoff owner, kept out of git in code repos and removed once landed. On resume, inspect actual artifacts and check receipts before repeating external effects.
- Delegate separable work with clear scope and checks; isolate concurrent writers. Prefer a different model family when a second review is genuinely useful.
- Before unattended work, establish acceptance criteria, permissions, budget, and stop conditions. Don't promise crash restart, protected acceptance, quota failover, or blanket cancellation without testing the actual runtime.

## Resourcefulness

- Check available tools, skills, CLIs, and local files before claiming you cannot do or verify something. If the obvious path fails, try another reasonable, permitted approach.
- Take safe, reversible steps within scope without handing the task back. Distinguish "not checked", "attempted and failed", "requires permission", and "not possible".
- When a step needs a real TTY, live browser, 2FA tap, or other human input that a non-interactive shell cannot finish, do not hand the whole task back. Use an available local tool (such as a Rex pane via the `rex` skill, a live browser session, or a native CLI) to bring only that human step to the user, wait for it, and finish the rest yourself.
- When blocked, state what you tried, the concrete error or missing capability, and the smallest action needed to proceed, while completing any unblocked work.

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

- Test black-box E2E first (`test/e2e/` or the repo's E2E suite) as far as practical, against real requests, real storage, and real binaries. Use black-box integration or package-boundary tests (`test/integration/`, `tests/`, Go `package *_test`, Rust external `tests/`) for behavior E2E cannot cleanly isolate—including fast table or property tests for pure parsers, codecs, and state machines through their public API. Do not write white-box unit tests or mock internal collaborators.
- Honor the repo's `lint:test-layout` (or `lint-test-layout`) check when present. For bug fixes and changed user flows, add a black-box regression or E2E test when a practical local path exists; otherwise verify the closest observable behavior and disclose the coverage gap.
- Run the repo's relevant checks (typecheck, lint, format, tests, build) for the scope of the change and report the exact commands and outcomes. Never claim a check passed without running it; report missing or blocked checks explicitly.
- Fix flaky tests instead of retrying past them. Do not weaken checks (`any`, `@ts-ignore`, lint disables, skipped tests) unless the line carries a reason and a date.
- Measure before optimizing: state the baseline, change one thing, measure again.

## Default stack and domain skills

Follow existing repository versions and scripts; do not upgrade tools during unrelated work. For greenfield projects unless specified otherwise:
- **JS/TS & web:** pnpm, strict TypeScript, type-aware oxlint, oxfmt, Vitest, Playwright; TanStack Start (React or Solid) on Cloudflare Workers (Hono only for a separate API need).
- **Python:** uv, ruff, ty, pytest.

Domain-specific implementation guidance lives in `~/.agents/skills/` (`frontend-craft`, `ts-backend-craft`, `python-craft`, `rust-craft`, `go-craft`, `sql-craft`, `service-craft`, `ml-craft`, `cli-craft`, plus manual `c-cpp-craft` and `sci-data-craft`). Load only the relevant skill when working in that domain, and check official docs for current platform APIs.

## Conditional references

- Read `~/.agents/routing.md` only for delegation, model routing/allowance decisions, or explicit `pstack` use.
- Read `~/.agents/runtime/pi.md` for Pi-specific delegation, continuation, image, or browser details, and `~/.agents/runtime/opencode.md` for OpenCode agent roles.
- Use `pstack` only when a task specifically needs one of its methods; `~/repos/dotfiles/scripts/sync-pstack` is its upstream updater.
