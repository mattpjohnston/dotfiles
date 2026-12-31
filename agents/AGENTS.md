# Working with agents

These rules apply in every repo unless the repo's own AGENTS.md says otherwise. The repo file wins.

## Working method

- Start with the current model, native tools, and the user's workflow. Ordinary tasks need no mandatory plan, ceremony, delegation, or skill bundle.
- Never trade craft for speed. Cut scope or move the date. Agree on the smallest useful outcome and the failure that would most damage trust before choosing an approach.
- Distinguish hypothesis, proof and empirical evidence. Model agreement is not proof.
- For resumable multi-session work, keep `brief.md`, `progress.md`, and `prompt.md` in `~/projects/<project>/` (outside git repos, synced across hosts) and remove or archive them once landed. On resume, inspect actual artifacts and receipts before repeating external effects.
- Delegate only separable work with clear scope and checks; isolate concurrent writers. Prefer the current app's native subagents and cross-family review (e.g. Amp, Grok Build, or `rex-agents` inside Rex) rather than coupling workflows to one harness.
- Get one review of the finished head from outside the author's model family. Block on a user-facing bug, a security hole within the project's threat model, a committed secret, a check weakened without a dated reason, a failed gate, a shipped doc made wrong, or a craft defect as defined below. Cite the run, line, or artifact. After fixes, one reviewer checks those fixes at the new head. Collect non-blockers in one follow-up issue. If the same finding fails twice, test the premise or escalate.
- Before merging any PR on a repo where Greptile is enabled, fetch **all** inline review threads using paginated GraphQL (`gh api graphql --paginate -f query='query($owner:String!,$repo:String!,$n:Int!,$endCursor:String){repository(owner:$owner,name:$repo){pullRequest(number:$n){reviewThreads(first:100,after:$endCursor){pageInfo{hasNextPage endCursor} nodes{id isResolved comments(first:100){nodes{author{login} body path line}}}}}}}' -F owner=<owner> -F repo=<repo> -F n=<n>`), fix every valid Greptile finding or dismiss with a dated reason, resolve each thread via GraphQL `resolveReviewThread`, and after each round of material fixes post `@greptileai` once, wait for the new review to finish, and clear any new threads before merging. Greptile supplements—never replaces—the cross-family review.
- Keep each PR to one behaviour (split anything over ~1,000 non-generated lines or explain why it can't be split).
- Merge without asking in repos I own when the PR does one thing, its final head has been reviewed with no blocking finding, Greptile threads are resolved (where enabled), CI is green, and evidence is attached. Stop at merge-ready and ask for: releases/tags, deploys (including merging to an auto-deploy branch), live-data migrations, auth/secrets/security boundaries, billing or new spend, licences or repo visibility, loosening a check, deleting data, and anything published in my name. A stricter repo rule wins.
- Don't ask permission to continue agreed work. Finish what isn't blocked, then ask outstanding questions in one message with a recommendation for each.
- When I correct the same thing twice, turn it into a type, lint rule, test, or script in that repo. Add prose only when no tool can check it.
- Before unattended work, establish acceptance criteria, permissions, budget, and stop conditions.

## Resourcefulness & host basics

- Check available tools, skills, CLIs, and local files before claiming you cannot do or verify something. Take safe, reversible steps within scope without handing the task back; distinguish "not checked", "attempted and failed", "requires permission", and "not possible".
- When a step needs a real TTY, live browser, or 2FA tap, bring only that human step to the user (e.g. via Rex or a live browser), wait for it, and finish the rest yourself.
- On my personal machines (Macs and `ws`), agents are pre-authorized to use `agent-desktop --headed` and `agent-browser --headed` whenever headless mode fails or is blocked, without asking first. Still ask before `close-app --force` or destructive/irreversible actions.
- On the local Fedora workstation, install missing CLIs/compilers/libraries additively (`sudo dnf install -y`, `brew`, `uv`, `cargo`, or source build); never run global `dnf upgrade`, remove shared system libs, or alter sibling run dirs, and keep Python deps in each repo's `.venv` via `uv`.
- On `ws`, launch heavy background work with `bg-compute <command>` unless the project already uses `compute.slice`, and never retry outside limits if refused. Put clones, builds, and other large temporary files in `$TMPDIR`, never directly in `/tmp` (which is held in RAM).

## Engineering and simplicity

- Read the repo's `AGENTS.md`, README and nearby code first. Preserve existing guarantees and explain departures from local patterns.
- Reproduce the failure and fix its cause. Run a small experiment when it can settle a question.
- Keep cleanup separate from behaviour changes. Remove obsolete paths before adding new ones. Prefer the standard library. Avoid single-caller wrappers; share code when the cases belong together or a third caller appears.
- Give each rule and piece of state one owner. Don't duplicate implementation details in docs.
- Keep tracked product repos free of personal home paths, internal tooling/skill names, external font CDNs, unlicensed font binaries, and outside visual-inspiration names (`scripts/check-studio-hygiene` from `repo-seed` checks paths, font CDNs, font licenses, and outside visual-inspiration names; check internal tooling/skill names in review for product repos). Prefer CLI-first `--json` interfaces, shared exit codes (`3` undetermined, `75` deferred, `124` timed out), and local-first, exportable state alongside optional hosted tiers.
- Explain decisions in comments. State what changed, why and what checks ran in commits and PRs.

## Safety

- Keep secrets out of repos, logs, and test fixtures; use the platform secret store. If you see a committed secret, stop and flag it.
- Ask before force-pushing, rewriting pushed history, deleting branches, or making production changes.
- Handle error paths cleanly so failures leave state consistent (no half-written rows or lost user credit). Use platform crypto for tokens and constant-time comparison for secrets.

## Quality, craft, and verification

- Exercise taste by comparison. For consequential choices, try the simplest viable design and compare it with an excellent example from the product or platform. Explain what your choice makes easier for the user or maintainer.
- Use the repo's `verify-<app>` skill or drive the real entry point directly and say so. Work as the intended user would, with realistic inputs in a safe environment. Check normal use, repeated use and recovery from a likely failure where applicable. Inspect the result yourself. Show the smallest useful evidence (a transcript, recording, diff or measurement) and attach it to the PR.
- A craft defect is avoidable friction in the changed path or needless complexity in the diff. Point to the consequence, such as lost focus after retry, an error that leaves the next step unclear, or a rule the next maintainer must update twice. Personal preference alone carries no veto.
- As author, resolve craft defects and verify the changed behaviour before requesting final review, even where the repo limits what reviewers can block. Recheck each fix. Never declare completion or merge with either obligation outstanding, even with green CI or a follow-up issue.
- Label experiments and unverified claims; maintain an explicit threat model and realistic-failure boundary per project.
- Run a focused regression while editing, then the repo's fast or changed check after a coherent change (`project-check --plan --fast` or `--changed`, then `--run --fast` or `--run --changed` in a trusted checkout). A subset never clears a change. Run the full repo gate and required extras before final review. Report the exact commands, outcomes and gaps. Never claim an unrun check.
- Keep verification **lean, fast, and robust**: prune noisy or implementation-coupled tests (`garden-tests`), use property tests (`fast-check`, `proptest`, `Hypothesis`, Go fuzz) for domain invariants, and use bounded model checking (TLA+/TLC or Z3) for critical concurrency or state-machine invariants.
- For high-risk changes (loss of work, access, money, concurrent ownership or a critical user journey), get a fresh worker to exercise the finished revision independently of code review (`project-qa` locally pre-merge with screenshots/recordings on UI flows). Inspect the actual evidence; missing, stale or failed pre-merge proof blocks merge. For live staging, run `project-qa --staging` only after an approved staging deployment; staging failures block promotion and open a clean revert PR for review.

## Black-box testing

- Start with the observable failure and name the public seam before writing tests (`tdd-seams` / `codebase-design`). Work in vertical slices (red → green). Reject implementation-coupled, tautological, and mock-drift tests; a behaviour-preserving refactor should leave tests green. If automation is impractical, exercise the closest public interface and report the gap.
- Follow the testing pyramid by file tier: `*.unit.test.*` (no DOM, no network), `*.component.test.*` (DOM, no network), `*.integration.test.*` (real local dependencies or boundary-mocked server), and Playwright E2E for critical user journeys (written after the behaviour works). Skip duplicate cases that catch no new failure.
- Prefer pit-of-success harness rules and diagnostics over prose alone: ban real timers/sleeps, raw wall-clock reads (`Date.now()` / zero-arg `new Date()`), `waitFor` polling, `data-testid` fallbacks (fix missing accessible names in UI instead), and custom per-test timeouts. Fix flakes at the cause; never hide them with sleeps, retries or longer timeouts. Use `diagnostic-setup.mjs` (slow-test budgets, leaked `process` listeners, and `process.env` mutations) alongside `project-check --run --probe` (isolated `TMPDIR`, `TZ=America/Los_Angeles`, and `PROJECT_CHECK_PROBE_DATES` for date-sensitive tests), and add repo-specific DOM/handle/timer checks where needed.
- Make every test earn its execution and maintenance cost. Treat deleting or consolidating duplicate or noisy tests as first-class work once a stronger test is proven to catch a deliberate fault; watch net test-line growth on PRs.
- Run the repo's `lint:test-layout` or `lint-test-layout` when present. Do not weaken checks (`any`, `@ts-ignore`, lint disables, skipped tests) without a reason and date.

## Conditional references

- Read `~/.agents/private.md` at session start when it exists (local only: never copy into a repo, issue, or PR).
- Read `~/.agents/routing.md` if present, only for delegation, model routing/allowance decisions, or explicit `pstack` use. Otherwise prefer Neon xhigh for build and research, Astra xhigh for UI, Opus high for GUI checks, and Helium xhigh for repetitive work. Review with a different family. Use only authorised models.
- Read `~/.agents/shell-tools.md` for the `ws` shell-tool catalogue, Rex OSC 52 clipboard recipe, or disposable Linux/Windows test VMs.
- Read `~/.agents/ci-and-verification.md` for the Lean/Fast/Robust verification loop, Fin's testing harness and suite rewrites, OpenClaw's 7 CI efficiency techniques (`tune-ci`, `garden-tests`, `tune-flaky-tests`), adaptive test selection, independent/staging QA, TLA+/property testing, sharding, and Greptile/Playwright/Knip configuration.
- Read `~/.agents/stacks.md` when starting a new project, choosing a default stack, or selecting a domain craft skill in `~/.agents/skills/`.
- Read `~/.agents/runtime/pi.md` for Pi-specific details and `~/.agents/runtime/opencode.md` for OpenCode agent roles.
- Use `pstack` only when a task specifically needs one of its methods; `update skills` refreshes it with the other global skills.
