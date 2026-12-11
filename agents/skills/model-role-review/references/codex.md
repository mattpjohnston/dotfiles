# Codex

Verify installed help and schema before changing controls. Invoke `$model-role-review` or `/skills`. Shared skills load from `~/.agents/skills`.

## Inspect

- `codex login status` distinguishes ChatGPT from API-key auth. `debug models --bundled` is a passive bundled catalog, not account entitlement; native refreshed metadata may be needed for viable candidates.
- App-server metadata supports `account/read`, `account/rateLimits/read`, `model/list`, and `config/read` without inference. Project only plan/type, usage percentages/windows/reset times, candidate models, and relevant config keys; never print account identity/tokens. Do not set reserve-experiment capabilities, consume resets, or use `exec`/`review` as metadata checks.
- Five-hour and weekly allowance may be shared with Work and other clients using the same ChatGPT route. API rates and credit estimates do not prove included-allowance burn.
- Read resolved `$CODEX_HOME/config.toml`, selected profile, trusted project overrides, and `~/.codex/agents`/`.codex/agents`. A saved config can differ from active sessions.

## Native controls

- Main: `model`, `model_reasoning_effort`.
- Plan: `plan_mode_reasoning_effort`; no separate native `plan_model` established.
- `/review`: `review_model` overrides model; no separate review-effort key established. State coupling; for a fixed high-effort review use a high-effort review session or a configured reviewer agent, not an invented key.
- Global children: `[agents] default_subagent_model`, `default_subagent_reasoning_effort`, `max_concurrent_threads_per_session`. Limiting concurrency controls fan-out rate, not total usage. Explicit spawn settings override global defaults.
- Standalone `~/.codex/agents/*.toml` or project `.codex/agents/*.toml` require `name`, `description`, `developer_instructions`. They can set `model`, `model_reasoning_effort`, and supported config-layer fields. A custom definition matching built-in `worker`/`explorer` takes precedence; its model/effort overrides resolved spawn/global/parent values. Pin both together.
- Profiles in this build use `--profile NAME` with `$CODEX_HOME/NAME.config.toml`; verify format instead of using obsolete profile-table examples.
- Native catalogs may include `ultra` as well as low/medium/high/xhigh/max. Ultra can add agents; do not recommend it as routine reasoning when conserving usage. Fast/priority is a separate choice and is not automatically economical.

Do not invent independent commit/title/memory/vision controls. Approval `auto_review` is not code review. A custom API provider does not make SuperGrok OAuth automatically usable inside Codex; keep Grok work in an independently supported harness.

## Sources

- https://developers.openai.com/codex/config-reference
- https://developers.openai.com/codex/config-advanced
- https://developers.openai.com/codex/subagents
- https://developers.openai.com/codex/app-server
- https://developers.openai.com/codex/auth
