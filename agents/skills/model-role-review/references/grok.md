# Grok Build

Verify installed help and docs before changing controls. Invoke `/model-role-review`. Skills load from resolved `$GROK_HOME/skills` (normally `~/.grok/skills`) and shared `.agents/skills`.

## Inspect

- `grok inspect --json` shows discovered configuration sources and native agents. Project relevant fields; do not dump private headers/config.
- `models_cache.json` contains model IDs, efforts, auth method, and fetch time. A recent catalog is not proof of inference entitlement. `grok models` refreshes native model metadata without an inference task.
- OAuth subscription and `XAI_API_KEY` billing are separate routes. Do not transfer OAuth tokens into custom/public API endpoints or silently add paid keys.
- `grok usage SESSION_ID` reports persisted session token/cost data, not necessarily remaining SuperGrok allowance. Do not enable telemetry for a review. Use only safely available native quota metadata; otherwise state unknown.

## Controls

- Main: `[models] default`, `default_reasoning_effort`. Session flags: `--model`, `--reasoning-effort`/`--effort`. Current catalog offers `grok-4.7` with low/medium/high/xhigh; no max effort advertised. The build-fast variant is not automatically allowed or preferred.
- Main config, managed layers, environment, CLI, and resumed session state can differ. Preserve permission settings even if permissive.
- Native general-purpose/explore/plan subagents inherit the parent's model without an override. `[subagents.models]` pins model per type; it is not a universal independent effort map.
- Custom roles and personas can supply model and effort defaults where the installed schema supports them. Precedence runs from explicit spawn to role to persona to parent. A persona used only as instructions is not a model pin. Do not add a collection of custom roles when inherited defaults suffice.
- Some inline agent/tool CLI options are headless-only despite appearing in general help. Verify target mode.
- `models.session_summary` couples titles and summaries; no separate effort selector established. Do not invent independent tiny/summary/memory settings.
- Grok-only native setup conserves GPT allowance, but does not establish parity with Sol on hard reasoning or final review. Recommend a separate Sol review handoff when warranted, not an unsupported subscription bridge in Grok config.

## Sources

Prefer installed `$GROK_HOME/docs/user-guide`: `02-authentication.md`, `11-custom-models.md`, `14-headless-mode.md`, `16-subagents.md`, `26-config-reference.md`.

- https://github.com/xai-org/grok-build/tree/main/crates/codegen/xai-grok-pager/docs/user-guide
