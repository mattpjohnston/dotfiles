# OpenCode v2

Verify installed help and schema before changing controls. Only V2 is in scope. Skills load from shared `.agents/skills` and native global or project skill directories; V2 documents `@model-role-review` and skill-tool discovery, not necessarily a slash command.

## Inspect auth and effective controls

- `opencode --version`, `auth list`, `debug config`, `debug agents`, and `models` are metadata calls, though they may start normal background server/storage. Never use `run`, `/connect`, or auth login as passive probes.
- Read `opencode api GET /api/integration`, projecting IDs and auth method types and labels only. xAI offers OAuth method `device`, labeled **SuperGrok Subscription**. OpenAI offers ChatGPT token-sharing and legacy Codex OAuth. Earlier V2 source inspections that lacked xAI OAuth are obsolete for current builds.
- Offered methods do not prove the active credential's type. `auth list` reports stored integrations but may omit billing route. If needed, resolve the DB with `debug paths db` and inspect only `integration_id`, `method_id`, `active`, and `json_extract(value,'$.type')` from `credential`, read-only. Never emit `value`, export credentials, or copy another client's tokens.
- A stored OAuth connection still does not prove working inference. Confirm current subscription with the user and inspect existing outcomes before proposing paid tests.
- `stats --days N --models --cost --json` gives historical tokens and catalog cost estimates, not necessarily invoices or remaining subscription capacity. OpenAI OAuth does not provide a separate quota from the same account in Codex/Pi.

## Configuration

- Root `model`, `default_agent`; plural `agents`, `providers`, `permissions`. Do not mix V1 `agent`, `provider`, or `small_model` examples into V2.
- Explicit agent models use `provider/model#variant`. Root `model` selects only provider/model and does not retain the variant. Put default effort in supported provider-model `settings` or explicit agent variants.
- Verified config shape example: root `openai/gpt-6.2-sol`; `providers.openai.models["gpt-6.2-sol"].settings.reasoningEffort = "medium"`; `agents.build.model = "openai/gpt-6.2-sol#medium"`.
- Build/plan are primary agents; general/explore are subagents. `debug agents` shows resolved pins. A session stores its selected model separately: changing primary agent or saved config does not necessarily switch an existing session.
- Subagents use their configured model or inherit the parent's session model. Hidden compaction/title/summary helpers exist; do not assume they all use a V1 `small_model`. Confirm their overrides and provider defaults before proposing cheap helper routing.
- Reviewer is not built-in: use a minimal custom Markdown/JSON agent only if the workflow needs one. Markdown agents live in `~/.config/opencode/agents` or `.opencode/agents`; frontmatter supports `mode: subagent` and `model: openai/gpt-6.2-sol#high`. Keep permissions appropriate and unchanged unless authorized.
- V2 docs warn per-agent `request` overlays are preserved but not yet sent by the session runner. Configure active effort at provider/model/variant level, not an inert per-agent request body.
- Put active global routing guidance in `~/.config/opencode/AGENTS.md`. V2 accepts an `instructions` config array but does not currently resolve it; do not use that array to claim instructions were applied.

## Sources

- https://v2.opencode.ai/docs/config
- https://v2.opencode.ai/docs/models
- https://v2.opencode.ai/docs/agents
- https://v2.opencode.ai/docs/skills
- https://v2.opencode.ai/docs/providers
- https://v2.opencode.ai/docs/cli/providers
- https://v2.opencode.ai/docs/instructions
