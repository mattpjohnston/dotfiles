# Pi runtime guidance

Read for Pi-specific delegation, continuation, compaction, images, and web or browser work, not as general methodology.

## Tools, compaction, and prefix stability

- Built-in `codemode` is enabled globally (`defaultTools: ["+codemode"]`). MCP servers in `~/.pi/agent/mcp.json` default to `codemode` exposure so their schemas stay out of direct tool declarations. Call them through `codemode` scripts and inspect `api("<namespace>")` first.
- Personal extensions, curated skills, and prompts live in `~/repos/dotfiles/pi`.
- `notices.cacheMisses`, `notices.reasoningDrops`, and `notices.compactionCosts` are enabled, with `cacheWarming` set to `"idle"`. Watch for reasoning-drop or cache-miss notices if an extension mutates prompts or tools mid-session, because GPT-6.2 and Claude 5 drop reasoning blocks after prefix edits.
- Compaction overrides in `~/.pi/agent/settings.json` and `~/.pi/agent/models.json` match each native client's auto-compaction threshold on subscriptions: 367K for Claude Opus and Fable, 450K for `openai/gpt-6.2-sol`, 244.8K for `openai/gpt-6.2-astra`, 512K for Gemini 4 Neon and Carbon, and 217.6K for `xai/grok-4.7`.
- `defaultProjectTrust` is `"ask"`, with personal roots in `~/.pi/agent/trust.json` and `trust-github-repos.ts` active for owned GitHub repositories.

## Continuation and delegation

- The `/goal` command in `~/repos/dotfiles/pi/extensions/goal.ts` registers zero tools and injects goal context only while a goal is active. It supports optional `--check "<cmd>"` shell gates, evaluates completion with an independent model, pauses on stalls or usage limits, and defers while `rex-agents` has active workers for this Rex pane. Reopening restores state on the current branch without relaunching a dead process.
- Cross-harness delegation uses the `rex-agents` CLI (`rex-agents run <claude|codex|pi|agy|opencode|copilot>`) via the `rex-agents` skill, spawning real interactive sessions in minimized Rex drawers by default (with `--layout split|tab`, `--persistent` + `send`, `--worktree`, `--bg`, `--host`, and `--access read|inspect|write`). Pass `--model` and `--effort` explicitly when selecting a route from `~/.agents/routing.md`.
- `read` and `inspect` restrict worker tool access (`inspect` keeps shell access, `read` limits to read-only inspection); neither mode is an OS security boundary.
- Check live workers with `rex-agents list` or `rex-agents inspect <worker>` before retrying after a crash or reload. Use `rex-agents cancel <worker>` or `rex-agents close <worker>` to clean up; taken-over panes remain under manual control.
- No external crash-restarting supervisor, protected-checker boundary, or automatic subscription failover exists on this machine. On a terminal limit or dead process, save and reconcile the handoff and require an authorized resume.

## Pi images

- Pi retains every read image in session history, so stored images resend on every subsequent turn and can hit strict per-request image caps on some providers. Keep image `read` calls minimal.
- Judge images without storing them in conversation history: read the file inside `codemode` and pass the image block to `models.classify()` with an image-capable classifier (`models.getAvailableOfType("classifier")`). Only text answers return to context.
- Calibrate classifier quality verdicts against a known-good image and take a second opinion. Inspect finalists directly with `read`. Use a contact sheet (`uv run --with pillow`) to inspect many candidates in one slot.

## Web, browser, and desktop work

- Use `web_search` for discovery and `fetch_content` (or `curl` via `bash` for directly fetchable pages) to read sources. Omit `provider` so `~/.pi/agent/web-search.json` routing applies automatically. Do not repeatedly retry a rate-limited provider.
- When work needs JavaScript or browser interaction, use the `agent-browser` skill (`agent-browser`). Attach with `agent-browser --auto-connect` when live Chrome logins and cookies are needed, or use an isolated `--session <name>` otherwise.
- For native desktop apps without a CLI, API, or browser interface, use the manual `agent-desktop` skill (`agent-desktop` CLI).
