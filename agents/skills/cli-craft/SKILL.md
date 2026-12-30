---
name: cli-craft
description: Design, build, and review command-line tools, daemons, and TUIs in Rust, Go, TypeScript, or Python. Use for stdout/stderr contracts, flags, exit codes, piping, XDG config, signals, and calm terminal UX.
---

# CLI and TUI craft

Apply to the change at hand; repo instructions win.

## Streams, piping, and machine output

- Keep `stdout` strictly for primary command output and `stderr` for logs, progress, warnings, and errors so piping (`| jq`, `| grep`, command substitution) never breaks.
- Detect TTYs explicitly: disable spinners, colors, interactive prompts, and TUI layouts automatically when `!isatty(stdout)` or `!isatty(stdin)` (or when `CI` / `TERM=dumb` is set). Never block waiting on an interactive prompt when stdin is not a TTY; require a flag or fail fast with exit code 2.
- Support `--json` (or `--format json`) on inspection and query commands, with a stable schema and line-delimited JSON for streaming records.

## Calm UX, flags, and errors

- Default to calm, high-signal output: show only what the user asked for, suppress chatter and decorative chrome, surface warnings only on exceptions, and offer `-q`/`--quiet` and `-v`/`--verbose` when needed.
- Follow standard flag and subcommand grammar: `-h`/`--help` and `-V`/`--version`, `--` to end option parsing, long names for clarity, short aliases only for frequent flags, and consistent `noun verb` or `verb noun` hierarchy across subcommands.
- Respect `NO_COLOR`, `FORCE_COLOR`, and `TERM=dumb`. Never require color alone to convey pass, fail, or severity.
- Write actionable errors to `stderr`: state what failed, why, and the smallest next step or flag to fix it. Use meaningful exit codes (`0` success, `1` runtime failure, `2` usage/argument error, `130` interrupted by `SIGINT`).

## Config, state, and signals

- Follow XDG Base Directory conventions (`$XDG_CONFIG_HOME`, `$XDG_DATA_HOME`, `$XDG_STATE_HOME`, `$XDG_CACHE_HOME`) with safe defaults rather than littering `$HOME` with dotfiles. Document precedence clearly: flags > environment > project config > user config > defaults.
- Write config, cache, and state files atomically (write to a sibling temp file, fsync when durability matters, rename into place) and set `0600` permissions on files containing tokens or credentials.
- Handle `SIGINT` and `SIGTERM` cleanly so child processes, temp files, locks, and network connections are torn down before exit.
- **For TUIs:** always install a panic/error cleanup hook that restores cooked terminal mode, leaves the alternate screen, disables mouse capture, and shows the cursor before printing any error.

## Verification

- Test the built binary as a subprocess (rather than internal functions), verifying exit codes, `stdout` vs `stderr` separation, `--json` parsing, piped non-TTY behavior, `NO_COLOR=1`, and temp-dir XDG isolation.
- For changed commands, start from `--help` in a clean test environment. Trigger a likely error and follow the advice exactly. Verify the next step works without guessing a flag, losing work or repeating a side effect.
- For interactive changes, use a real terminal. Resize during the task, interrupt it and return. Check selection by identity, keyboard focus and terminal restoration where applicable.
- Run the repo's relevant checks for the language and report exact commands and outcomes.

## Related

- [Command Line Interface Guidelines](https://clig.dev/) · [NO_COLOR](https://no-color.org/) · [XDG Base Directory](https://specifications.freedesktop.org/basedir-spec/latest/)
- Pair with `rust-craft`, `go-craft`, `python-craft`, or `ts-backend-craft` for language idioms.
