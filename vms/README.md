# Test VMs

`linux-vm` (Ubuntu 26.04, Cloud Hypervisor, default 4 vCPUs / 4 GiB) and `windows-vm` (Windows 11 Pro, QEMU `q35` + OVMF Secure Boot + `swtpm`, default 4 vCPUs / 4 GiB, 1280×720 virtual display) run on `ws` through `gantryd` for agents to break. Each has an auto-signed-in `agent` user with admin rights. `scripts/vm` manages them; run `vm help`.

Templates live in `/var/tmp/gantry/templates/{linux,windows}` (overridable via `GANTRY_STATE_DIR` and `GANTRY_TEMPLATES_DIR`). Each start boots a disposable clone with no external guest NICs; `vm stop` and `vm reset` discard the disposable disk and return to the clean base template.

## Set up ws

```sh
ssh-keygen -t ed25519 -N '' -f ~/.ssh/vm_ed25519
./scripts/setup-agents   # links the vm command
```

Install `gantry` at `~/.local/bin/gantry` (or set `GANTRY_BIN`), then add `Include ~/repos/dotfiles/vms/ssh_config` as the first line of `~/.ssh/config`.

## Rebuild templates

Use the template preparation scripts in the `gantry` repository:

- Linux: `scripts/images/prepare-linux-template.sh`
- Windows: `scripts/images/prepare-windows-template.sh`

Then run `vm reset linux` or `vm reset windows`.

## See the screen

```sh
vm screenshot windows /var/tmp/windows.png
```

Captures the desktop via guest DXGI with host QMP `screendump` fallback.
