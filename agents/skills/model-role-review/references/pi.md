# Pi with installed plugins

Plugin behavior is not Pi core behavior. This machine delegates via the `rex-agents` CLI (`claude`, `codex`, `pi`, `agy`, `opencode`, and `copilot` workers in Rex), not the older serial tmux subagent example. Current runtime notes live in `~/.agents/runtime/pi.md`; role intent lives in `~/.agents/routing.md`.

## Inspect

- Resolve `PI_CODING_AGENT_DIR` (default `~/.pi/agent`), `settings.json`, `models.json`, `mcp.json`, `web-search.json`, `trust.json`, instructions, configured packages, and loaded extensions. Saved defaults, resumed sessions, and CLI overrides can differ.
- Use `pi --offline --no-extensions --list-models` for passive catalog metadata and `pi mcp list` for MCP server state. `--list-models SEARCH` is fuzzy search, not `--models` glob syntax.
- Stored OAuth/API-key types and auth-ready status do not prove inference entitlement or remaining allowance. Never print credentials or copy another client's tokens. OpenCode Go can use an API key without authorizing paid overflow.
- Catalog dollar estimates are not subscription burn. Clients on the same account share its allowance (`openai`, `anthropic`/`claude-bridge`, `google-ai-ultra`, `xai`).
- Read version-matched installed docs (`docs/settings.md`, `models.md`, `compaction.md`, `mcp.md`, `codemode.md`, `security.md`) before changing controls.

## Native controls and consumers

- **Main defaults & effort:** `defaultProvider`, `defaultModel`, `defaultThinkingLevel`, and exact `provider/modelId` keys in `modelThinkingLevels` (supports `off`/`minimal`/`low`/`medium`/`high`/`xhigh`/`max` subject to model support). Do not invent a universal `ultra` level.
- **Compaction and context caps:** `compaction.modelOverrides` sets per-model `reserveTokens` and `keepRecentTokens`; `models.json` `modelOverrides` can adjust `contextWindow` and `maxTokens`. Subscription setups match each native client's auto-compaction threshold rather than API pricing cliffs.
- **Prefix stability and caching:** `cacheWarming` (`"idle"` default), `notices.cacheMisses`, `notices.reasoningDrops`, and `notices.compactionCosts` surface prefix-mismatch reasoning drops (GPT-6.2 and Claude 5) and cache re-bills.
- **Tool exposure:** Built-in `codemode` (`defaultTools: ["+codemode"]`) and `mcp.json` default `codemode` exposure keep MCP schemas out of direct declarations. Package object filters (`"extensions": []`) can disable rarely used tool packages without uninstalling them.
- **Delegation (`rex-agents` CLI):** Spawns `claude`, `codex`, `pi`, `agy`, `opencode`, or `copilot` workers inside Rex drawers, splits, or tabs via `rex-agents run`. Pass `--model` and `--effort` explicitly; `read` restricts tools and `inspect` retains shell access (neither is an OS sandbox).
- **Continuation (`goal.ts`):** Registers zero tools when idle, evaluates completion with an optional deterministic `--check` command and an independent evaluator model, and pauses on stalls, limits, or errors. Reload or reopen restores branch state without relaunching a dead process.
- **Extra callers:** `btw`, `answer`, compaction, cache warming, and `pi-claude-agent-sdk` (Claude Code Agent SDK bridge) have distinct call patterns; inspect active settings before inventing separate helper selectors.

## Routing changes

Pi/Codex pstack choices live in `~/.agents/routing.md`. Claude Code owns its separate native-format role file (`~/.claude/rules/pstack-models.md`). Change only the requested client's native binding and verify effective metadata without inference.
