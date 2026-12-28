# Shell tools, clipboard, and test VMs (ws)

Read this file when choosing CLI tools, copying to the clipboard inside Rex, or using disposable test VMs on `ws`.

## Shell tools and resource use

- Use `rg` for text search, `rg --files` or `fd` to find files, `jq` for JSON, and Mike Farah's `yq` for YAML. Use `eza` for browsing trees, `bat` for human-readable file views, `delta` for human-readable Git diffs, and `fzf` or `zoxide` for interactive navigation.
- Prefer `procs` or `btop` for interactive process inspection, `duf` for filesystem capacity, and `dust` for a named directory's footprint. Use `sd` for simple text replacements, `xh` for ad hoc HTTP, `doggo` for DNS lookups, `ouch` for archives, `watchexec` for repo-scoped watches, and `hyperfine` for controlled CLI timings.
- Keep standard tools for portable scripts and their specific features. These tools aren't flag- or output-compatible replacements; don't alias over standard commands or parse human-formatted output.
- Start searches in the current repo or a named subdirectory; never recursively search an entire home directory or filesystem to find a project file. Keep ignore rules enabled. If ignored files are needed, target their specific directory instead of enabling `--no-ignore` or `--hidden` across a broad tree. Cap output and use a low thread count (`rg -j 2` or `fd -j 2`) for large searches on shared hosts. A pipe to `head` is not a runtime limit for a search that finds nothing.
- Keep disk- or memory-heavy jobs bounded: check what is already running, don't overlap broad scans or builds with other heavy work unless needed, and give background jobs a time limit and a clear owner. Use the host's workload limits when available; a tool preference alone does not isolate resources.

## Clipboard inside Rex

- When asked to copy text to the user's clipboard inside Rex and a remote client is attached (`rex client ls`), emit `OSC 52` inside a transient non-focus-stealing Rex PTY (`rex run --focus=false --wait -- sh -c 'printf "\033]52;c;%s\007" "$1"; sleep 0.5' _ "$B64"`) alongside local `wl-copy` (redirecting `wl-copy` stdout/stderr to `/dev/null` and verifying with `wl-paste -n`).

## Disposable Test VMs (`ws`)

`ws` has two disposable VMs for testing, repros, and anything you wouldn't run on the host. Use them freely, including as admin.

- `ssh linux-vm` (Ubuntu 26.04, Xfce, Docker, Node, Rust, Go, uv) and `ssh windows-vm` (Windows 11 Pro, PowerShell, winget). Connecting starts the VM. `scp` works too.
- `vm list`, `vm stop <linux|windows>`, `vm reset <linux|windows>`, and `vm screenshot <linux|windows> <file.png>`. A reset discards everything in that VM, so check with `vm list` that no other agent is using it.
- Linux GUI apps start normally over SSH. On Windows, SSH can't reach the desktop, so launch GUI apps with `schtasks /create /tn gui /tr <exe> /sc once /st 00:00 /it /f; schtasks /run /tn gui`.
- Keep nothing important in them. Stop a VM when you finish, because each holds 6 to 8 GiB of memory.
