# Test VMs

`linux-vm` (Ubuntu 26.04, Cloud Hypervisor, default 4 vCPUs / 4 GiB) has an `agent` SSH account with guest `sudo`. `windows-vm` (Windows 11 Pro, QEMU `q35` + OVMF Secure Boot + `swtpm`, default 4 vCPUs / 4 GiB, 1280×720 virtual display) has an `agent` SSH account and a separate standard (non-administrator) auto-signed-in local desktop account for Session 1 GUI custody. Both run on `ws` through `gantryd` for agents to break. `scripts/vm` manages them; run `vm help`.

Templates live in `/var/tmp/gantry/templates/{linux,windows}` (overridable via `GANTRY_STATE_DIR` and `GANTRY_TEMPLATES_DIR`). Starting an off VM boots a disposable clone with no external guest NICs; subsequent `vm start` or `ssh` calls reuse the active lease until `vm stop`, `vm reset`, or lease expiry discards the disposable disk so the next start returns to the clean base template.

## Set up ws

```sh
ssh-keygen -t ed25519 -N '' -f ~/.ssh/vm_ed25519
./scripts/setup-agents   # links the vm command
```

Install `gantry` at `~/.local/bin/gantry` (or set `GANTRY_BIN`), then add `Include ~/repos/dotfiles/vms/ssh_config` as the first line of `~/.ssh/config`.

## Rebuild templates

Use the template preparation scripts in the `gantry` repository:

- Linux: `scripts/images/prepare-linux-template.sh`
- Windows: `scripts/images/prepare-windows-template.sh`, then install the Windows Session 0 service and Session 1 desktop helper inside a writable clone with `scripts/images/windows-install-agent.ps1` (targeting a standard local desktop account — the installer rejects administrator desktop accounts)

Then run `vm reset linux` or `vm reset windows`.

## See the screen

```sh
vm screenshot windows /var/tmp/windows.png
```

Captures the desktop via guest DXGI with host QMP `screendump` fallback.
