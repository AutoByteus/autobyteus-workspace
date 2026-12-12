# P-2b on linux-x64 (ryan-ai-linux), 2026-12-12 — the /host/<dir> layout

Lima 2.3.1 + QEMU 10.2.1/KVM (Ubuntu packages, installed by the founder), Ubuntu 26.04 amd64 cloud image release-20261129 with SeaBIOS
(`firmware.legacyBIOS: true`), Docker 29.10.2 static, rootful in the VM, 9p mounts. VM: 8 vCPUs, 15 GiB. Everything on the HDD
(`/home/ryan-ai/hdd_drive/ab27/p2b`; the founder: the SSD may be failing). Probe: `probes/p2b/engine-part-linux.mjs`, `walk-linux.mjs`.
Log: `walk.log`; data: `walk.json`. Run 1 (`walk-run1-system-path.log`): same-path roots `/home`, `/tmp` refused by Lima (validate.go:186).

Result: **26 PASS, 0 FAIL** (8 INFO).
- Install 190.7 s (pins checked, VM created, Docker provisioned offline, VM stopped); 2.2 GiB after install.
- Cold start 20.2 s; start while running 0.03 s; warm start 22.5 s; stop 14.6 s (graceful); node-stop budget 3.07 s.
- Layout: host top-level folders `etc home media mnt opt snap srv tmp usr var` at `/host/<dir>`, 9p **ro**; the computers folder 9p **rw** at
  `/host<path>`, nested inside the read-only `/host/home`. Excluded: `/proc /sys /dev /run /boot /lost+found /root /cdrom`:
  `ls /host/proc` → No such file.
- Read-only enforced by QEMU: the VM's root cannot write into `/host/home`, also after `mount -o remount,rw`.
- A file on the SSD file system and one on the HDD mount below `/home` read correctly through the `/host/home` export.
- Container (CEL-03 terms): only `/home/autobyteus/workspace` (rw) and `/home/autobyteus/shared/{inputs,scratch}` (ro); no host
  `/home`, `/mnt`, `/media`, `/srv`, `/home/ryan-ai` visible; bind sources given as `/host<path>`.
- ownedByNodeUser: the container's root writes a file → uid 1000 on the host (the node's user). INFO: a container user uid 1000
  writes too; uid 1234 is refused (the workspace is the node user's, mode 755).
- Shared folders read-only; readable from the HDD and from `/tmp` (tmpfs).
- `host.docker.internal` reaches a server on the host's 127.0.0.1; a port published on the VM's 127.0.0.1 reaches the host's.
- `memory.max` 6442450944, `cpu.max` 400000 100000; `docker cp`, `ps` by label, pull with the user's `~/.docker` ignored.
- After stop no QEMU or limactl process; the left container `exited` and removed at the next start.
- Remove: nothing in `~/.lima` or `~/.cache/lima`. QEMU RSS with one busybox computer: 1.5 GiB.
- Afterwards: test folders deleted by exact name; the pinned downloads kept in `/home/ryan-ai/hdd_drive/ab27/downloads` for the build.
