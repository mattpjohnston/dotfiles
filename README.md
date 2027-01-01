# dotfiles

Configuration for my two Macs and for ws, my Fedora desktop.

## Setup

Clone the repo and link the configs. Move any existing config aside first. Zed keeps its prompt library in `~/.config/zed`, so only its config files are linked.

```sh
git clone https://github.com/mattpjohnston/dotfiles.git ~/repos/dotfiles
mkdir -p ~/.config/zed
for d in ghostty nvim; do
  [ -e "$HOME/.config/$d" ] && [ ! -L "$HOME/.config/$d" ] && { echo "move ~/.config/$d aside first"; break; }
  ln -sfn "$HOME/repos/dotfiles/$d" "$HOME/.config/$d"
done
for f in settings.json keymap.json themes; do
  ln -s "$HOME/repos/dotfiles/zed/$f" "$HOME/.config/zed/$f"
done
ln -s ~/repos/dotfiles/starship.toml ~/.config/starship.toml
ln -s ~/repos/dotfiles/Brewfile ~/.Brewfile
```

On a Mac, also link the Rex config and apply the Rectangle config. Rectangle ignores a symlinked config file, so the script imports it.

```sh
mkdir -p ~/.config/rex
ln -s ~/repos/dotfiles/rex/init.lua ~/.config/rex/init.lua
./scripts/apply-rectangle
```

To make the prompt colours follow the terminal's light or dark mode, add this line to `~/.zshrc` or `~/.bashrc`, after the `starship init` line:

```sh
source "$HOME/repos/dotfiles/shell/prompt-mode.sh"
```

## Coding agents on another Mac

Start with the [tools and PATH](#tools) below. On an existing checkout use
`git pull --ff-only` instead of cloning again. The two companion repos are
optional: repo-seed supplies `project-check` (requires GitHub access), and
Rex Agents supplies the delegation CLI, skill and Pi extension.

```sh
gh repo clone mattpjohnston/repo-seed ~/repos/repo-seed
gh repo clone mattpjohnston/rex-agents ~/Code/rex-agents
pnpm --dir ~/Code/rex-agents install --frozen-lockfile

cd ~/repos/dotfiles
./scripts/setup-skills
./scripts/setup-agents
bash agents/skills/agent-setup-audit/scripts/audit.sh
```

`setup-skills` installs the named upstream skills globally with the skills CLI.
Review the list first: it replaces matching third-party installs. Rerunning it
doesn't remove skills dropped from the list. `setup-agents` works offline.
It links shared instructions, owned skills, Claude and Codex roles, and local
commands. It copies missing Pi settings only. On an existing Mac compare
`pi/templates/` with `~/.pi/agent/` and keep local providers, credentials
and trust decisions. Check any `skip` messages before restarting clients.

### Optional Rex integration

With Rex installed, Node 26+ and the clone above, run `rex whoami --json`,
`rex skill setup` and `pi install ~/Code/rex-agents`. Review
`rex-agents setup --apply --dry-run` before `rex-agents setup --apply`.
In Codex, review the Stop hook with `/hooks`. Sign in separately on each
Mac. Don't copy another machine's hook paths or trust files.

The CLI works without MCP. If the parent agent needs delegation tools over
MCP, register the local server:

```sh
codex mcp add rex-agents -- rex-agents mcp
agy mcp add rex-agents rex-agents mcp
```

In Pi, merge the local entry into `~/.pi/agent/mcp.json`:

```json
{
  "mcpServers": {
    "rex-agents": { "command": "rex-agents", "args": ["mcp"] }
  }
}
```

For Rex community feedback, docs or changelogs, add `superlogical` separately
and sign in on that machine:

```sh
codex mcp add superlogical --url https://www.superlogical.com/rex/community-mcp
agy mcp add superlogical https://www.superlogical.com/rex/community-mcp
```

In Pi, add `superlogical` under `mcpServers` with the same `url`. Check the
connection with `pi mcp list`.

## Project checks

If you keep `mattpjohnston/repo-seed` at `~/repos/repo-seed`, `scripts/setup-agents`
links `project-check` into `~/.local/bin`. Run `project-check --plan` in a repo.
Review the commands before using `project-check --run`. The plan does not
replace the repo's own instructions or prove that its CI ran. Use
`project-check --run --fast` or `--changed` for iteration only, and `--probe` to isolate `TMPDIR`/`TZ` and export `PROJECT_CHECK_PROBE_DATES` for temporal-boundary checks. For a high-risk change,
`project-qa AGENT MODEL "user journey" [EFFORT]` runs the full local check
on a clean commit and starts a fresh Rex worker. Choose an independent worker for the journey. Inspect the transcript in the returned private
directory before sharing a redacted excerpt. See `agents/ci-and-verification.md`
for staging prerequisites and what still needs human or reviewer judgement.

## Daily check

`agent-scorecard` counts the PRs you merged in the last 24 hours, reports PR delivery cycle time (p50/p90 open to merge), estimates how many messages
you sent per PR, and suggests a few PRs to read. `scripts/setup-agents` links it into
`~/.local/bin`. Use `--days 7` for the week or `--json` for scripts. Message
counts are estimates because agents also type into sessions on this machine.

## Tools

Install [Homebrew](https://brew.sh), then the shared packages and the editor tools:

```sh
brew bundle --file="$HOME/.Brewfile" --no-upgrade
./scripts/setup-editor-tools
```

Each tool has one installer. Homebrew installs pnpm, uv and rustup. pnpm installs Node LTS, TypeScript 7, Pi, `agent-browser` and `agent-desktop`. uv installs Python, Ruff and ty. rustup installs the Rust toolchain. Don't install a second copy through another manager.

Add these directories to `PATH`:

- Homebrew's `bin` and `sbin`
- `~/.local/bin`
- `$(brew --prefix rustup)/bin`
- `PNPM_HOME/bin`, which is `~/Library/pnpm/bin` on the Mac and `~/.local/share/pnpm/bin` on ws
- `~/repos/dotfiles/editor-tools/node_modules/.bin`, after `PNPM_HOME/bin`. The Astro language server needs TypeScript 6, and this order stops its `tsc` from replacing TypeScript 7.

On ws, desktop apps and user services don't read shell startup files. Set the same directories in `~/.config/environment.d/60-pnpm.conf` and run `systemctl --user daemon-reload`.

## Neovim

Install the syntax parsers once on each machine:

```vim
:TSInstall c cpp rust python typescript tsx javascript astro html css json yaml toml markdown markdown_inline bash lua vim vimdoc query diff gitcommit
```

Update plugins and parsers by hand:

```vim
:lua vim.pack.update()
:TSUpdate
:checkhealth vim.lsp vim.provider
```

## Updates

Run `update` in a new shell. It runs `scripts/update-tools`, which updates Homebrew packages, pnpm global packages, the editor tools, Pi extensions, uv's Python and tools, Rust, and agent skills. On ws, `update` also upgrades Fedora and Flatpak packages. Firmware and Neovim plugins are updated separately.

Run `update skills` on each machine to refresh globally installed skills, including pstack and Cursor Team Kit. It reports new skills in tracked sources without installing them. Updates do not run on a schedule.

To check one source without installing anything, run `pnpm dlx skills@latest check -g --source emilkowalski/skills`. Review new skills before adding them to `scripts/setup-skills` and installing them on each machine.
