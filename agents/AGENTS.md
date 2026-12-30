# Working with agents

These rules apply in every repo unless the repo's own AGENTS.md says otherwise. The repo file wins.

## Working method

- Start with the current model, native tools, and the user's workflow. Ordinary tasks need no mandatory plan, ceremony, delegation, or skill bundle.
- Agree what counts as a result. Distinguish hypothesis, proof, and empirical evidence; tests, proof checkers, and experiments outrank model agreement.
- For resumable multi-session work, keep a short `brief.md` and `progress.md` (kept out of git in code repos and removed once landed). On resume, inspect actual artifacts and receipts before repeating external effects.
- Delegate separable work with clear scope and checks; isolate concurrent writers. Prefer a different model family when a second review is genuinely useful.
- Review once, then close out: one full review at the finished head (different model family when available). Blockers: a user-facing bug, a security hole within the project's threat model, a committed secret, a check weakened without a dated reason, a failed gate, or a shipped doc made wrong (each needs a failing run or cited line). After fixes, one reviewer checks those fixes at the new head; put non-blockers in one follow-up issue. If the same finding fails twice, test the premise or escalate.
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

- Read the repo's `AGENTS.md`, `README`, and nearby code first; match local patterns. Understand why something exists before removing it.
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

- When time is short, cut scope or move the date — never lower the standard. Before building, name the smallest useful outcome and the failure that would most damage trust.
- Use the finished work as its intended audience would, through the real entry point, and try the failure path too. Fix rough edges in the changed path before calling it done. A green build alone does not prove the experience is good.
- Label experiments and unverified claims; maintain an explicit threat model and realistic-failure boundary per project.
- Name the observable failure first; put each regression at the cheapest public boundary that catches it (table/property tests for pure rules, integration for storage/protocols, real E2E for wiring and high-risk flows). Avoid mocking internal collaborators.
- Run a focused regression while editing, then the repo's fast check after a coherent change (`project-check --plan --fast`, then `--run --fast` in a trusted checkout). A subset never clears a change. Run the full repo gate and required extras before final review. Report the exact commands, outcomes and gaps. Never claim an unrun check.
- For high-risk changes (loss of work, access, money, concurrent ownership or a critical user journey), get a fresh worker to exercise the finished revision independently of code review. Use `project-qa` where available. Inspect the actual evidence. Missing, stale or failed proof blocks merge.
- Fix flaky tests instead of retrying past them. Wait for observable state rather than sleeping; control clocks for date logic. Do not weaken checks (`any`, `@ts-ignore`, lint disables, skipped tests) without a reason and date.

## Conditional references

- Read `~/.agents/private.md` at session start when it exists (local only: never copy into a repo, issue, or PR).
- Read `~/.agents/routing.md` only for delegation, model routing/allowance decisions, or explicit `pstack` use.
- Read `~/.agents/shell-tools.md` for the `ws` shell-tool catalogue, Rex OSC 52 clipboard recipe, or disposable Linux/Windows test VMs.
- Read `~/.agents/ci-and-verification.md` for independent QA or staging, when setting up a repo, editing CI workflows/cost hygiene, designing a test harness, consolidating tests, tuning test speed/sharding, or configuring Greptile/Playwright/Knip.
- Read `~/.agents/stacks.md` when starting a new project, choosing a default stack, or selecting a domain craft skill in `~/.agents/skills/`.
- Read `~/.agents/runtime/pi.md` for Pi-specific details and `~/.agents/runtime/opencode.md` for OpenCode agent roles.
- Use `pstack` only when a task specifically needs one of its methods; `~/repos/dotfiles/scripts/sync-pstack` is its upstream updater.
