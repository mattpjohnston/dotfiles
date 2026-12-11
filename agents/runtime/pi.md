# Pi runtime guidance

Read for Pi-specific delegation, continuation, compaction, images, and web or browser work, not as general methodology.

## Tools, compaction, and prefix stability

- Built-in `codemode` is enabled globally (`defaultTools: ["+codemode"]`). MCP servers in `~/.pi/agent/mcp.json` default to `codemode` exposure so their schemas stay out of direct tool declarations. Call them through `codemode` scripts and inspect `api("<namespace>")` first.
- Personal extensions, curated skills, and prompts live in `~/repos/dotfiles/pi`.
- `notices.cacheMisses`, `notices.reasoningDrops`, and `notices.compactionCosts` are enabled, with `cacheWarming` set to `"idle"`. Watch for reasoning-drop or cache-miss notices if an extension mutates prompts or tools mid-session, because GPT-6.2 and Claude 5 drop reasoning blocks after prefix edits.
- Compaction overrides in `~/.pi/agent/settings.json` and `~/.pi/agent/models.json` match each native client's auto-compaction threshold on subscriptions: 367K for Claude Opus and Fable, 450K for `openai/gpt-6.2-sol`, 244.8K for `openai/gpt-6.2-astra`, 512K for Gemini 4 Neon and Carbon, and 217.6K for `xai/grok-4.7`.
- `defaultProjectTrust` is `"ask"`, with personal roots in `~/.pi/agent/trust.json` and `trust-github-repos.ts` active for owned GitHub repositories.

## Continuation and delegation

- The `/goal` command in `~/repos/dotfiles/pi/extensions/goal.ts` registers zero tools and injects goal context only while a goal is active. It supports optional `--check "<cmd>"` shell gates, evaluates completion with an independent model, pauses on stalls or usage limits, and defers while `pi-rex-subagents` has active background runs. Reopening restores state on the current branch without relaunching a dead process.
- Rex subagents (`pi-rex-subagents`) spawn fresh Pi processes in unfocused Rex tabs at flat depth 1. Pass `provider`, `model`, and `thinking` explicitly when selecting a route from `~/.agents/routing.md`. Use `worktree: true` for parallel writers in the same repository, and `access: "inspect"` or `"read"` for non-editing work.
- `read` restricts tools to `read`, `grep`, `find`, and `ls` with `--no-mcp` while keeping custom extension providers. `inspect` excludes `edit` and `write` while keeping `bash` and MCP. Neither mode is an OS security boundary.
- `/reload`, `/resume`, and startup reattach live background child watches. A parent crash does not restart or cancel live children; check liveness with `subagent_control list` or the `rex` skill before retrying.
- Cancellation stops owned live children except taken-over tabs, and Pi terminates tracked shell groups. Detached processes and remote jobs need separate checks.
- No external crash-restarting supervisor, protected-checker boundary, or automatic subscription failover exists on this machine. On a terminal limit or dead process, save and reconcile the handoff and require an authorized resume.
- User subagent preferences (`maxConcurrent`, `placement`, `keepOpen`, `keepRunsForDays`) live in optional `~/.pi/agent/subagents/config.json`.

## Pi images

- Pi retains every read image in session history, so stored images resend on every subsequent turn and can hit strict per-request image caps on some providers. Keep image `read` calls minimal.
- Judge images without storing them in conversation history: read the file inside `codemode` and pass the image block to `models.classify()` with an image-capable classifier (`models.getAvailableOfType("classifier")`). Only text answers return to context.
- Calibrate classifier quality verdicts against a known-good image and take a second opinion. Inspect finalists directly with `read`. Use a contact sheet (`uv run --with pillow`) to inspect many candidates in one slot.

## Web, browser, and desktop work

- Use `web_search` for discovery and `fetch_content` (or `curl` via `bash` for directly fetchable pages) to read sources. Omit `provider` so `~/.pi/agent/web-search.json` routing applies automatically. Do not repeatedly retry a rate-limited provider.
- When work needs JavaScript or browser interaction, use the `agent-browser` skill (`agent-browser`). Attach with `agent-browser --auto-connect` when live Chrome logins and cookies are needed, or use an isolated `--session <name>` otherwise.
- For native desktop apps without a CLI, API, or browser interface, use the manual `agent-desktop` skill (`agent-desktop` CLI).
