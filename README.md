# dotfiles

## Setup

Move existing configs aside before linking.

```sh
git clone https://github.com/mattpjohnston/dotfiles.git ~/repos/dotfiles
mkdir -p ~/.config
for d in ghostty zed nvim; do
  [ -e "$HOME/.config/$d" ] && [ ! -L "$HOME/.config/$d" ] && { echo "move ~/.config/$d aside first"; break; }
  ln -sfn "$HOME/repos/dotfiles/$d" "$HOME/.config/$d"
done
ln -s ~/repos/dotfiles/starship.toml ~/.config/starship.toml
ln -s ~/repos/dotfiles/Brewfile ~/.Brewfile
```

For prompt colours that follow the terminal's light/dark mode, add this line to
`~/.zshrc` or `~/.bashrc` after `eval "$(starship init …)"`:

```sh
source "$HOME/repos/dotfiles/shell/prompt-mode.sh"
```

On macOS, apply the Rectangle window-management config after installing via Brew Bundle (Rectangle refuses symlinked `RectangleConfig.json` files):

```sh
./scripts/apply-rectangle
```

## Homebrew

Install Homebrew using its [official installer](https://brew.sh), reviewing the
script before running it. The supported prefixes are `/opt/homebrew` on the Mac
and `/home/linuxbrew/.linuxbrew` on Atlas. Follow `brew shellenv` instructions
before installing the shared CLI/dev baseline:

```sh
brew bundle check --file="$HOME/.Brewfile" --no-upgrade
brew bundle --file="$HOME/.Brewfile" --no-upgrade
```

## Runtimes and editor tools

Homebrew owns pnpm, uv and rustup. pnpm owns Node LTS, npm/npx, native TypeScript
and Pi. uv owns Python interpreters/environments and the Ruff/ty tools. rustup
owns Rust toolchains, rust-analyzer, Clippy, rustfmt and rust-src. LLVM/clangd and
Tombi are Brew packages. Mason is not used.

After Brew Bundle, provision the ecosystem tools explicitly:

```sh
./scripts/setup-editor-tools
```

The setup script does not change application projects or their lockfiles. The
central web-tool manifest and lockfile are in `editor-tools/`. Its TypeScript 6
package is an Astro language-server SDK, while pnpm's separate global TypeScript
7 package supplies the native `tsc` language server. The pnpm workspace explicitly skips core-js's
funding-only postinstall script; it does not approve dependency builds broadly. Keep `PNPM_HOME/bin` before
`editor-tools/node_modules/.bin` so the SDK's compiler cannot shadow native TS7.
Astro's SDK is deliberately kept within the 6.x range during editor-tool updates.

Configure these executable directories in shell and desktop/service environments:

- Homebrew bin/sbin (`/opt/homebrew` on Mac; `/home/linuxbrew/.linuxbrew` on Atlas).
- `~/.local/bin` for uv tools and user scripts.
- `PNPM_HOME/bin`: `~/Library/pnpm/bin` on Mac; `~/.local/share/pnpm/bin` on Atlas.
- `$(brew --prefix rustup)/bin` for the rustup-managed Rust commands.
- `~/repos/dotfiles/editor-tools/node_modules/.bin` for the central web tools,
  after pnpm's global bin directory.

Use `pnpm bin -g` and `command -v` to verify actual ownership. Do not self-update
Brew-owned pnpm/uv/rustup or introduce a second Homebrew Node installation.
Retain npm/npx for compatibility; there are no npm-to-pnpm aliases.

Pi remains installed with pnpm. Set `"npmCommand": ["pnpm"]` in
`~/.pi/agent/settings.json` for its extension packages and retain `npm:` source
references. Codex, Claude, Copilot, Grok and Antigravity CLI retain their Brew
cask owners. Hermes is installed on Atlas only, with its upstream installer and
updater. Existing application settings, credentials and sessions remain in
place.

## Agent working method

`~/.agents/AGENTS.md` is the shared policy; `~/.agents/README.md` describes client
entry points. Start with the current model and native tools, adding handoffs or
delegation only when useful. Native settings retain their model/permission/auth
ownership. There is no new skill, routing generator or orchestration framework.
Research and implementation evidence live in `~/Documents/agent-methodology/`;
ordinary tasks do not need to read that report.

## Neovim

Neovim uses its built-in LSP client and nvim-lspconfig, without Mason. The active
configuration covers C/C++, Rust, Python, native TypeScript/JavaScript, Astro,
HTML/CSS, JSON, YAML and TOML. Svelte and Go language-server configuration are
excluded. Project-local tools are preferred by the upstream server configs where
supported; central installations provide fallbacks for loose files and projects
without their own tools. Central Ruff/ty use the project's configuration and
Python environment. Project dependencies are not automatically upgraded.

| Files | Language tools | Formatter |
| --- | --- | --- |
| C/C++ | Brew LLVM clangd with clang-tidy | clangd; automatic only with .clang-format |
| Rust | rustup rust-analyzer and Clippy | rustfmt |
| Python | uv ty and Ruff | Ruff |
| JS/TS | pnpm native TypeScript and Oxlint | Oxfmt |
| HTML/CSS/JSON | pnpm VS Code language servers | Oxfmt |
| YAML | pnpm YAML language server | Oxfmt |
| TOML / pyproject.toml | Brew Tombi | Tombi |
| Astro | pnpm Astro server and compatible SDK | Oxfmt with Astro support |
| Markdown | Existing syntax support | Oxfmt |

Only one formatter owns each filetype. LLVM's clangd path is explicit; native
compiler/debugger defaults remain unchanged. Oxfmt uses the project configuration
where present, or `editor-tools/oxfmt.json` (enabling Astro) otherwise. A project
Oxfmt configuration must enable Astro itself if it formats .astro files. The
central compiler companion is installed alongside Oxfmt; no global Prettier
installation or upstream source patches are required.

Install syntax parsers once on each machine, using Brew's tree-sitter CLI and
the native C compiler:

```vim
:TSInstall c cpp rust python typescript tsx javascript astro html css json yaml toml markdown markdown_inline bash lua vim vimdoc query diff gitcommit
```

Update Neovim plugins/parsers explicitly, reviewing the plugin lockfile diff:

```vim
:lua vim.pack.update()
:TSUpdate
:checkhealth vim.lsp vim.provider
```

## Updates

Run `update` in a fresh shell. It is the single routine for the shared CLI/editor
updates and each machine's additional update stages. The shared implementation
is `scripts/update-tools`:

1. Brew update, Bundle upgrade for the CLI manifest, then upgrade all installed
   Homebrew packages, including casks marked as auto-updating.
2. pnpm Node LTS, then `pnpm update -g --latest` for every global package
   other than runtimes (`node`, `deno`, `bun`, `pnpm`), so Node stays on LTS.
3. pnpm editor-tool updates, preserving the Astro SDK's TypeScript 6 constraint.
4. Pi extension updates (`pi update --extensions`); Pi itself updates in step 2.
5. uv Python patch upgrades, `uv python install --default` so `python`/`python3`
   follow the newest release, then uv tool updates, including Ruff/ty.
6. rustup toolchain/component updates without rustup self-update.

The explicit pnpm `--latest` steps deliberately advance ordinary tools across
major versions. The editor SDK is excluded and updated within its declared range.
This changes the central editor lockfile; it does not scan application repositories
or change their manifests/lockfiles. Copilot's cask uses `greedy: true` so Bundle
includes it despite upstream auto-update support. Keep Brew-owned agent updates
under Brew rather than invoking separate downloaders.

The machine-wide Brew upgrade includes packages outside the shared Brewfile.
Pinned formulae stay pinned. Casks with an unversioned `latest` release are not
forcibly reinstalled on every run; use `brew upgrade --cask --greedy <name>` when
you want to refresh one explicitly.

Test the update stages with `node --test scripts/test-update-tools.mjs`.
These integration tests need registry access and use temporary projects and an
isolated `PNPM_HOME`; they do not update your installed tools.

Atlas's `update` also updates Fedora and system Flatpak packages, then runs
Podman's service auto-update and Hermes's updater. The Mac runs the shared
CLI/editor updater. Firmware, reboots and Neovim plugin/parser updates are
separate operations. The overlapping `updateall` and tool/service update helpers
have been removed.

Shell startup files do not configure Atlas desktop/user-service launches. Keep
`~/.config/environment.d/60-pnpm.conf` aligned with the directories above, run
`systemctl --user daemon-reload`, and inspect `systemctl --user show-environment`.
An already imported PATH can override the generator in a running session. From
a fresh configured shell, refresh it with
`systemctl --user import-environment PATH PNPM_HOME` and verify the result again.
For a live tmux server, refresh its global environment from a fresh shell; do not
restart attached sessions simply to change PATH. Existing graphical applications
may need reopening to inherit an updated environment.

Keep Fedora OS components, native build tools and required integration dependencies.
Do not force-remove dependency packages or run broad Bundle cleanup/autoremove.
Syncthing is explicitly outside this migration: do not change its installation,
configuration or service. Desktop applications/fonts remain outside the shared
CLI baseline. No backups or automatic commits/pushes are made by the setup/update
scripts.
