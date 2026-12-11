# Personal Pi package

Local Pi package loaded from `~/.pi/agent/settings.json` as `../../repos/dotfiles/pi`.

## Extensions

The package registers no extra tools while idle.

- `calm-footer.ts` renders a compaction-relative context gauge, an exception-only cache warning, and an asynchronous git dirty indicator. Run `/footer` to switch back to the default Pi footer.
- `goal.ts` adds `/goal` with optional deterministic `--check "<cmd>"` gates, an independent evaluator model, stall and turn limits, error classification, and deferral while `pi-rex-subagents` runs are active.
- `uv.ts` and `intercepted-commands/` intercept `pip`, `pip3`, `poetry`, and `python -m venv` calls and redirect them to `uv`.
- `trust-github-repos.ts`, `no-sleep.ts`, `notify.ts`, `btw.ts`, `review.ts`, `session-breakdown.ts`, `files.ts`, `answer.ts`, `split-fork.ts`, and `continue.ts` provide slash commands and lifecycle helpers.

## Skills

- Auto-invocable skills are `commit`, `github`, and `uv`.
- Manual-only skills (`disable-model-invocation: true`) are `librarian`, `summarize`, and `update-changelog`.

## Prompts

- `discuss.md` provides the `/discuss` prompt template.
