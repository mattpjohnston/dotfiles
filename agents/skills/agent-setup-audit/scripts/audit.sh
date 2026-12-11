#!/usr/bin/env bash
# Read-only baseline audit for ~/.agents, ~/.pi/agent, and ~/repos/dotfiles.
set -euo pipefail

DOTFILES="${DOTFILES_DIR:-$HOME/repos/dotfiles}"
AGENTS_DIR="$HOME/.agents"
PI_DIR="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
FAILURES=0

section() { printf '\n=== %s ===\n' "$1"; }
warn() { printf 'WARN: %s\n' "$1"; FAILURES=$((FAILURES + 1)); }

section "1. Shared AGENTS.md and client symlinks"
if [ -f "$AGENTS_DIR/AGENTS.md" ]; then
  printf 'AGENTS.md: %s bytes, %s lines\n' "$(wc -c < "$AGENTS_DIR/AGENTS.md" | tr -d ' ')" "$(wc -l < "$AGENTS_DIR/AGENTS.md" | tr -d ' ')"
else
  warn "Missing $AGENTS_DIR/AGENTS.md"
fi

for link in \
  "$HOME/.claude/CLAUDE.md" \
  "$HOME/.codex/AGENTS.md" \
  "$HOME/.pi/agent/AGENTS.md" \
  "$HOME/.config/opencode/AGENTS.md" \
  "$HOME/.gemini/GEMINI.md" \
  "$HOME/.copilot/copilot-instructions.md"; do
  if [ -L "$link" ]; then
    target=$(readlink "$link")
    printf '  OK  %s -> %s\n' "$link" "$target"
  elif [ -e "$link" ]; then
    warn "$link exists but is not a symlink"
  else
    printf '  --  %s (not present)\n' "$link"
  fi
done

section "2. Skill budgets and manual-only drift"
auto_count=0
manual_count=0
missing_codex_yaml=0
for skill_md in "$AGENTS_DIR"/skills/*/SKILL.md; do
  [ -f "$skill_md" ] || continue
  skill_dir=$(dirname "$skill_md")
  skill_name=$(basename "$skill_dir")
  if grep -q '^disable-model-invocation: true$' "$skill_md"; then
    manual_count=$((manual_count + 1))
    if [ ! -f "$skill_dir/agents/openai.yaml" ] || ! grep -q 'allow_implicit_invocation: false' "$skill_dir/agents/openai.yaml"; then
      warn "Manual-only skill missing Codex agents/openai.yaml: $skill_name"
      missing_codex_yaml=$((missing_codex_yaml + 1))
    fi
  else
    auto_count=$((auto_count + 1))
  fi
done
printf 'Shared skills (~/.agents/skills): %d total (%d auto, %d manual-only, %d missing Codex yaml)\n' \
  "$((auto_count + manual_count))" "$auto_count" "$manual_count" "$missing_codex_yaml"

if [ -f "$AGENTS_DIR/.skill-lock.json" ] && [ -f "$DOTFILES/scripts/update-tools" ] && command -v jq >/dev/null 2>&1; then
  untracked_manual=0
  for s in $(jq -r '.skills | keys[]' "$AGENTS_DIR/.skill-lock.json"); do
    if grep -q '^disable-model-invocation: true$' "$AGENTS_DIR/skills/$s/SKILL.md" 2>/dev/null; then
      if ! grep -qw "$s" "$DOTFILES/scripts/update-tools"; then
        warn "skills.sh manual-only skill not guarded in update-tools: $s"
        untracked_manual=$((untracked_manual + 1))
      fi
    fi
  done
  [ "$untracked_manual" -eq 0 ] && echo "skills.sh manual-only guards in update-tools: OK"
fi

section "3. Single-installer CLI hygiene"
node_path=$(command -v node || true)
printf 'node: %s\n' "${node_path:-missing}"
case "$node_path" in
  /opt/homebrew/*|/home/linuxbrew/*) warn "node resolves to Homebrew instead of pnpm ($node_path)" ;;
esac
for bin in pi agent-browser agent-desktop oxlint oxfmt shellcheck jq uv; do
  p=$(command -v "$bin" 2>/dev/null || true)
  if [ -n "$p" ]; then
    printf '  OK  %-14s %s\n' "$bin" "$p"
  else
    printf '  --  %-14s not on PATH\n' "$bin"
  fi
done
if pgrep -f 'pi-computer-use' >/dev/null 2>&1; then
  printf 'NOTE: pi-computer-use background process is still running\n'
fi

section "4. Static checks (JSON, shellcheck, oxlint, oxfmt, craft-skills)"
if command -v jq >/dev/null 2>&1; then
  for jf in \
    "$PI_DIR/settings.json" \
    "$PI_DIR/models.json" \
    "$PI_DIR/mcp.json" \
    "$DOTFILES/pi/package.json" \
    "$DOTFILES/pi/templates/settings.json" \
    "$DOTFILES/pi/templates/models.json" \
    "$DOTFILES/zed/settings.json" \
    "$DOTFILES/zed/keymap.json" \
    "$DOTFILES/rectangle/RectangleConfig.json"; do
    [ -f "$jf" ] || continue
    if ! jq empty "$jf" 2>/dev/null; then
      warn "Invalid JSON: $jf"
    fi
  done
  echo "JSON validation: done"
fi

if command -v shellcheck >/dev/null 2>&1; then
  if shellcheck "$DOTFILES/scripts/setup-agents" "$DOTFILES/scripts/setup-editor-tools" "$DOTFILES/scripts/update-tools" "$DOTFILES/scripts/sync-pstack" "$DOTFILES/scripts/apply-rectangle"; then
    echo "shellcheck: PASS"
  else
    warn "shellcheck reported issues"
  fi
fi

OX_BIN="$DOTFILES/editor-tools/node_modules/.bin"
if [ -x "$OX_BIN/oxlint" ] && [ -x "$OX_BIN/oxfmt" ]; then
  if "$OX_BIN/oxlint" --deny-warnings "$DOTFILES/pi/extensions/calm-footer.ts" "$DOTFILES/pi/extensions/goal.ts" >/dev/null \
     && "$OX_BIN/oxfmt" -c "$DOTFILES/editor-tools/oxfmt.json" --check "$DOTFILES/pi/extensions/calm-footer.ts" "$DOTFILES/pi/extensions/goal.ts" >/dev/null; then
    echo "oxlint + oxfmt (dotfiles/pi): PASS"
  else
    warn "oxlint or oxfmt failed on dotfiles/pi extensions"
  fi
fi

if [ -f "$AGENTS_DIR/craft-skills/manage.py" ] && command -v uv >/dev/null 2>&1; then
  if uv run "$AGENTS_DIR/craft-skills/manage.py" check >/dev/null; then
    echo "craft-skills manage.py check: PASS"
  else
    warn "craft-skills manage.py check failed"
  fi
fi

section "5. Pi live resource loader and idle footprint"
PI_INDEX=""
for candidate in \
  "$HOME/Library/pnpm/store/v11/links/@earendil-works/pi-coding-agent"/*/*/node_modules/@earendil-works/pi-coding-agent/dist/index.js \
  "$HOME/.local/share/pnpm/store/v11/links/@earendil-works/pi-coding-agent"/*/*/node_modules/@earendil-works/pi-coding-agent/dist/index.js; do
  if [ -f "$candidate" ]; then
    PI_INDEX="$candidate"
  fi
done

if [ -n "$PI_INDEX" ] && command -v node >/dev/null 2>&1; then
  if ! PI_INDEX="$PI_INDEX" PI_DIR="$PI_DIR" node --input-type=module -e '
    const { SettingsManager, DefaultResourceLoader } = await import(process.env.PI_INDEX);
    const sm = SettingsManager.create(process.env.HOME, process.env.PI_DIR);
    const smErrs = sm.drainErrors();
    const rl = new DefaultResourceLoader({ cwd: process.env.HOME, agentDir: process.env.PI_DIR, settingsManager: sm });
    await rl.reload();
    const exts = rl.getExtensions();
    const skills = rl.getSkills();
    const extTools = exts.extensions.flatMap((e) => [...e.tools.keys()]);
    const autoSkills = skills.skills.filter((s) => !s.disableModelInvocation).length;
    const manualSkills = skills.skills.length - autoSkills;
    const goalExt = exts.extensions.find((e) => e.path.endsWith("/extensions/goal.ts"));
    let idlePromptMutated = false;
    if (goalExt) {
      for (const h of goalExt.handlers.get("before_agent_start") ?? []) {
        if ((await h({ systemPrompt: "BASE" }, {})) !== undefined) idlePromptMutated = true;
      }
    }
    console.log(JSON.stringify({
      settingsErrors: smErrs.length,
      extensionErrors: exts.errors.length,
      skillDiagnostics: skills.diagnostics.length,
      extensionsLoaded: exts.extensions.length,
      extensionTools: extTools,
      skillsTotal: skills.skills.length,
      skillsAuto: autoSkills,
      skillsManual: manualSkills,
      goalTools: goalExt ? goalExt.tools.size : null,
      goalIdlePromptMutated: idlePromptMutated
    }, null, 2));
    if (smErrs.length || exts.errors.length || skills.diagnostics.length || idlePromptMutated) {
      process.exit(1);
    }
  '; then
    warn "Pi DefaultResourceLoader check failed"
  fi
else
  printf 'Skipping Pi DefaultResourceLoader check (dist/index.js not located)\n'
fi

section "6. Summary"
if [ "$FAILURES" -eq 0 ]; then
  echo "AUDIT PASS (0 warnings)"
else
  printf 'AUDIT FINISHED WITH %d WARNING(S)\n' "$FAILURES"
  exit 1
fi
