---
name: agent-setup-audit
description: Audit and align your coding-agent setup, shared instructions, skill budgets, Pi extensions, browser and desktop CLIs, and dotfiles with current vendor guidance and focus practices. Inspect first with scripts/audit.sh; modify files only when requested.
disable-model-invocation: true
---

# Agent setup audit

Keep your cross-client agent setup lean, calm, and aligned with current evidence. Stay read-only and report findings first unless the user asks you to apply changes.

Use `model-role-review` for model selection, thinking effort, subscription quotas, and native compaction thresholds. Use this skill for everything around the models: instructions, skills, tool surface, extensions, browser and desktop CLIs, focus ergonomics, and `~/repos/dotfiles/`.

## 1. Measure the current state

Run the read-only audit script before reading docs or making recommendations:

```bash
bash <skill-directory>/scripts/audit.sh
```

Do not guess counts, symlink health, tool totals, or lint results when the script measures them directly.

## 2. Research current practices and test premises

Fetch current vendor context-engineering guides, client release notes, and relevant open issues before proposing changes.

- Separate subscription workflows from metered API advice.
- Test tool claims against real GitHub issues or local CLI behavior before switching tools.
- Check installed client docs directly when local behavior may have changed.

## 3. Audit instructions, skills, and tool surface

- **Shared instructions (`~/.agents/AGENTS.md`).** Keep one canonical file symlinked across clients with no cross-client config generator. Cut generic coding basics, duplicated rules, and docs that mirror code.
- **Skill budgets (`~/.agents/skills/` and `~/repos/dotfiles/pi/skills/`).** Keep everyday auto-injected skills tight. Niche or workflow-only skills need both `disable-model-invocation: true` in `SKILL.md` and `allow_implicit_invocation: false` in `agents/openai.yaml` for Codex.
- **Structural drift guards.** Every manual-only skill managed by `pstack` or `skills.sh` must be enforced in `~/repos/dotfiles/scripts/sync-pstack` or `~/repos/dotfiles/scripts/update-tools` so updates do not re-enable it.
- **Craft skills (`~/.agents/skills/*-craft/`).** Verify `uv run ~/.agents/craft-skills/manage.py check` passes and keep each `SKILL.md` focused on real traps, not framework boilerplate.
- **Tool count and idle overhead.** Keep MCP servers behind `codemode` in `~/.pi/agent/mcp.json`. Keep idle extensions at zero extra tools and zero idle system-prompt tokens (verify `/goal` and `calm-footer`).
- **Browser and desktop CLIs.** Prefer token-efficient CLIs (`agent-browser`, `agent-desktop`) over always-on tool extensions. Do not confuse project-local `@playwright/test` in repos with a global agent browser CLI.

## 4. Audit focus, UI, and `~/repos/dotfiles/`

Inspect the dotfiles repository against calm-interface and single-installer principles:

- **Pi UI and prefix stability (`~/.pi/agent/settings.json`, `~/repos/dotfiles/pi/`).** Confirm `quietStartup`, `collapseChangelog`, `cacheWarming`, `notices.*`, and compaction-relative footer behavior.
- **Single-installer discipline (`Brewfile`, `scripts/setup-editor-tools`, `scripts/update-tools`, `README.md`).** Confirm each tool has one owner (for example, pnpm owns Node rather than Homebrew pulling in a second copy) and unused packages are removed.
- **Shell and editor ergonomics (`starship.toml`, `shell/prompt-mode.sh`, `~/.zshrc`, `ghostty/`, `nvim/`, `zed/`, `rex/`, `rectangle/`).** Confirm non-TTY shell guards stay fast for agent `bash` calls, prompts remain exception-only, and editor formatters and linters match `AGENTS.md`.
- **Code and doc hygiene.** Keep custom extensions free of `any`, non-null assertions, unvalidated `as` casts, narration comments, and version pins or dates in docs.

## 5. Deliver and verify

Report findings in a compact table grouped by impact (high-signal drift first, optional aesthetic notes clearly labeled). Apply changes only when authorized, leave `~/repos/dotfiles` uncommitted unless asked to commit, and rerun `scripts/audit.sh` to prove the final state is clean.
