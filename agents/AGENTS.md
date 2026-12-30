# Working with agents

These rules apply in every repo unless the repo's own AGENTS.md says otherwise. The repo file wins.

## Working method

- Start with the current model, native tools, and the user's workflow. Ordinary tasks need no mandatory plan, ceremony, delegation, or skill bundle.
- Agree what counts as a result. Distinguish hypothesis, proof, and empirical evidence; tests, proof checkers, and experiments outrank model agreement.
- For resumable multi-session work, keep a short `brief.md` and `progress.md` (kept out of git in code repos and removed once landed). On resume, inspect actual artifacts and receipts before repeating external effects.
- Delegate separable work with clear scope and checks; isolate concurrent writers. Prefer a different model family when a second review is genuinely useful.
- Review the finished head once (different model family when available). Block on a user-facing bug, a security hole within the project's threat model, a committed secret, a check weakened without a dated reason, a failed gate, a shipped doc made wrong, or a craft defect as defined below. Cite the run, line, or artifact. After fixes, one reviewer checks those fixes at the new head. Collect non-blockers in one follow-up issue. If the same finding fails twice, test the premise or escalate.
- Prove changes on the real app. Use the repo's `verify-<app>` skill and attach the evidence to the PR, or drive the real entry point directly and say so. Model agreement is not proof.
- Keep each PR to one behaviour (split anything over ~1,000 non-generated lines or explain why it can't be split).
- Merge without asking in repos I own when the PR does one thing, its final head has been reviewed with no blocking finding, CI is green, and evidence is attached. Stop at merge-ready and ask for: releases/tags, deploys (including merging to an auto-deploy branch), live-data migrations, auth/secrets/security boundaries, billing or new spend, licences or repo visibility, loosening a check, deleting data, and anything published in my name. A stricter repo rule wins.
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

- Read the repo's `AGENTS.md`, `README`, and nearby code first. Understand why something exists before changing or removing it. Follow local patterns while their rationale holds. When departing from one, explain why and preserve the guarantees people rely on.
- Trace failures to their root cause and fix them there rather than papering over symptoms. When a question can be answered by running something, run a small spike.
- Do the simplest thing that works today. Delete dead code and old paths before adding new ones. Collapse single-caller wrappers; extract shared helpers only when copies genuinely belong together or hit a third caller.
- One owner for each piece of state; one definition for each constant, type, schema, or business rule. Do not check in docs that mirror implementation and drift.
- Keep diffs small and single-purpose (tidying separate from behavior changes). Prefer platform and standard-library features over new dependencies.
- Comments explain *why*, not *what*. Commit and PR descriptions state what changed, why, and what checks ran.

## Safety

- Keep secrets out of repos, logs, and test fixtures; use the platform secret store. If you see a committed secret, stop and flag it.
- Ask before force-pushing, rewriting pushed history, deleting branches, or making production changes.
- Handle error paths cleanly so failures leave state consistent (no half-written rows or lost user credit). Use platform crypto for tokens and constant-time comparison for secrets.

## Quality, craft, and verification

- Never trade craft for speed. Cut scope or move the date. Before building, name the smallest useful outcome and the failure that would most damage trust.
- Exercise taste by comparison. For consequential choices, try the simplest viable design and compare it with an excellent example from the product or platform. Explain what your choice makes easier for the user or maintainer.
- Use the real entry point as the intended audience would, with realistic inputs in a safe environment. Check normal use, repeated use, and recovery from a likely failure where applicable. Inspect the result yourself and show the smallest useful evidence (a transcript, recording, diff, or measurement).
- A craft defect is avoidable friction in the changed path or needless complexity in the diff. Point to the consequence, such as lost focus after retry, an error that leaves the next step unclear, or a rule the next maintainer must update twice. Personal preference alone carries no veto.
- As author, resolve craft defects and verify the changed behaviour before requesting final review, even where the repo limits what reviewers can block. Recheck each fix. Never declare completion or merge with either obligation outstanding, even with green CI or a follow-up issue.
- Label experiments and unverified claims; maintain an explicit threat model and realistic-failure boundary per project.
- Run a focused regression while editing, then the repo's fast check after a coherent change (`project-check --plan --fast`, then `--run --fast` in a trusted checkout). A subset never clears a change. Run the full repo gate and required extras before final review. Report the exact commands, outcomes and gaps. Never claim an unrun check.
- For high-risk changes (loss of work, access, money, concurrent ownership or a critical user journey), get a fresh worker to exercise the finished revision independently of code review. Use `project-qa` where available. Inspect the actual evidence. Missing, stale or failed proof blocks merge.

## Black-box testing

- Start with the observable failure. For bugs and changed flows, add or extend a regression if existing checks miss it. Reproduce the failure before the fix and show the test passes afterwards. If automation is impractical, exercise the closest public interface and report the gap.
- Test through public inputs and observable outcomes. A behaviour-preserving refactor should leave tests green. Avoid private helper assertions and mocks of internal collaborators. Use real local dependencies where relevant and control external effects at their boundary.
- Choose the cheapest public boundary that reliably catches the fault. Use fast table or property tests for pure rules, integration tests for interactions, storage and protocols, and real E2E for wiring and high-risk journeys. Skip duplicate cases that catch no new failure.
- Keep tests isolated, deterministic and fast. Control clocks, wait for observable state and clean up after each test. Fix flakes at the cause. Never hide them with sleeps, retries or longer timeouts.
- Run the repo's `lint:test-layout` or `lint-test-layout` when present. Do not weaken checks (`any`, `@ts-ignore`, lint disables, skipped tests) without a reason and date.

## Conditional references

- Read `~/.agents/private.md` at session start when it exists (local only: never copy into a repo, issue, or PR).
- Read `~/.agents/routing.md` if present, only for delegation, model routing/allowance decisions, or explicit `pstack` use. Otherwise prefer Neon xhigh for build and research, Astra xhigh for UI, Opus high for GUI checks, and Helium xhigh for repetitive work. Review with a different family. Use only authorised models.
- Read `~/.agents/shell-tools.md` for the `ws` shell-tool catalogue, Rex OSC 52 clipboard recipe, or disposable Linux/Windows test VMs.
- Read `~/.agents/ci-and-verification.md` for independent QA or staging, when setting up a repo, editing CI workflows/cost hygiene, designing a test harness, consolidating tests, tuning test speed/sharding, or configuring Greptile/Playwright/Knip.
- Read `~/.agents/stacks.md` when starting a new project, choosing a default stack, or selecting a domain craft skill in `~/.agents/skills/`.
- Read `~/.agents/runtime/pi.md` for Pi-specific details and `~/.agents/runtime/opencode.md` for OpenCode agent roles.
- Use `pstack` only when a task specifically needs one of its methods; `update skills` refreshes it with the other global skills.
