# Test VMs

`linux-vm` (Ubuntu 26.04, 4 vCPUs, 6 GiB, 60 GiB) and `windows-vm` (Windows 11 Pro, 4 vCPUs, 8 GiB, 128 GiB) run on ws for agents to break. Each has an auto-signed-in `agent` user with admin rights. `scripts/vm` manages them; run `vm help`.

Everything lives in `/var/lib/libvirt/images/<name>/`. `base.qcow2` is the clean state, and `disk.qcow2` holds changes since the last reset.

## Set up ws

```sh
ssh-keygen -t ed25519 -N '' -f ~/.ssh/vm_ed25519
./scripts/setup-agents   # links the vm command
```

Then add `Include ~/repos/dotfiles/vms/ssh_config` as the first line of `~/.ssh/config`.

## Rebuild Linux

```sh
vm stop linux
sudo virsh undefine linux-vm
./vms/build-linux
```

## Rebuild Windows

This isn't automated. Install Windows from the ISO in `windows-vm/media`, then run `windows-setup.cmd` as an administrator from a disc that also holds `windows-setup.ps1` (as `setup.ps1`, with `@SSH_KEY@` filled in) and `virtio-win-guest-tools.exe`. Shut down, then:

1. Run `qemu-img convert -O qcow2 disk.qcow2 new-base.qcow2` and rename the result to `base.qcow2`. A plain copy of `disk.qcow2` would still point at the old base.
2. Copy `nvram.qcow2` to `base-nvram.qcow2`, and the `/var/lib/libvirt/swtpm/<uuid>` directory to `base-tpm`.
3. Run `vm reset windows` and `ssh-keygen -R windows-vm -f ~/.ssh/known_hosts.vms`.

`windows-vm/clean-install-20261219` is an untouched install with none of these changes.

## See the screen

`sudo virsh vncdisplay windows-vm` prints the display number. Display `:0` is port 5900 on ws, reachable only from ws, so tunnel it from another machine: `ssh -L 5901:127.0.0.1:5900 ws`.
