# P-2 read-only probes on ryan-ai-linux (2026-12-12, Solution Designer)

Nothing was installed, started or written outside `/tmp/ab27-ro` (read-only clones of the extensions repository at
`ac4ed3d` and Lima at `v2.3.1`) and this ticket folder. No `sudo`. The founder's desktop node (port 29695, pid 456859,
data `/home/ryan-ai/.autobyteus/server-data`) and docker-8001/8002 were only listed with `ps`/`ss`, never contacted.

## Host

```
Linux ryan-ai-linux 7.0.0-44-generic #44-Ubuntu SMP PREEMPT_DYNAMIC x86_64; Ubuntu 26.04 LTS (Resolute Raccoon)
uid=1000(ryan-ai) groups=ryan-ai,adm,cdrom,sudo,dip,plugdev,users,lpadmin,lxd,docker   (not kvm)
nproc 8; RAM 30 GiB (22 available); load 1.03 0.92 0.61
CPU flags vmx present; kvm_intel loaded; nested=Y
ssh: OpenSSH_10.2p1 (/usr/bin/ssh); docker /usr/bin/docker; no qemu-system-x86_64, qemu-img, limactl, virtiofsd
```

## /dev/kvm (item 1)

```
crw-rw----+ 1 root kvm 10, 232 /dev/kvm
getfacl: user::rw- user:ryan-ai:rw- group::rw- mask::rw- other::---
/usr/lib/udev/rules.d/50-udev-default.rules: KERNEL=="kvm", GROUP="kvm", MODE="0660", OPTIONS+="static_node=kvm"
/usr/lib/udev/rules.d/70-uaccess.rules:      SUBSYSTEM=="misc", KERNEL=="kvm", TAG+="uaccess"
loginctl: session 3 ryan-ai seat0 tty2 active; Linger=no
python3: os.open('/dev/kvm', O_RDWR); ioctl KVM_GET_API_VERSION -> 12        (from this shell)
systemd-run --user (no seat): same open + ioctl -> 12                         (ACL is per uid, not per process)
```

The ACL comes from systemd-logind's `uaccess` tag: it belongs to the user of the **active local seat session** and moves
when another user takes the seat; a host with no local session (server, SSH only) has no ACL and needs group `kvm`.

## QEMU from Ubuntu 26.04 (item 2), `apt-get -s` and `apt-cache` only

```
qemu-system-x86 / qemu-utils / qemu-system-arm  1:10.2.1+ds-1ubuntu3.4 (candidate, not installed)
ovmf / qemu-efi-aarch64                         2025.11-3ubuntu7.4
virtiofsd                                       1.13.2-6ubuntu0.1
--no-install-recommends qemu-system-x86 qemu-utils               : 19 packages, download 18 MiB, installed 109 MiB
--no-install-recommends ... + ovmf                               : 23 packages, 25 MiB, 129 MiB
--no-install-recommends ... + ovmf virtiofsd                     : 24 packages, 26 MiB, 132 MiB
with recommends (qemu-system-x86 qemu-utils)                     : 42 packages (GUI, SPICE, OpenGL, ovmf variants)
qemu-system-x86 Depends: ... libslirp0, seabios, ipxe-qemu, qemu-system-data ...; Recommends: ovmf, qemu-utils ...
qemu-system-arm Recommends: qemu-efi-aarch64, qemu-utils ...
```

## Lima 2.3.1 on Linux (source read at tag v2.3.1, commit f869091)

- `pkg/driver/qemu/qemu.go:1285`: `/dev/kvm` missing → warning "Disabling KVM. Expect very poor performance" (falls back to
  TCG emulation, no error).
- `qemu.go:1370-1446`: x86_64 UEFI firmware searched in `~/.local/share/qemu`, `/usr/share/OVMF/OVMF_CODE_4M.fd` (Debian
  `ovmf`), Fedora/Arch/openSUSE paths; none → error with hint "try setting `firmware.legacyBIOS` to `true`". aarch64:
  `/usr/share/AAVMF/AAVMF_CODE.fd` (Debian `qemu-efi-aarch64`), others.
- `qemu_driver.go:232-238, 320-329`: mount types on Linux/QEMU: `reverse-sshfs`, `9p` (default since Lima 1.0),
  `virtiofs`. `limayaml/defaults.go:42-48`: 9p defaults `securityModel: none`, `9p2000.L`, `msize 128KiB`,
  cache `fscache` (read-only) / `mmap` (writable).
- `qemu.go:1078-1106`: 9p → `-virtfs local,…,security_model=none[,readonly=on]` (read-only enforced by QEMU on the
  host); virtiofs → "Note that read-only mode is not supported on the QEMU/virtiofsd side yet"
  (gitlab virtio-fs/virtiofsd#97): read-only only by the guest's mount option. `qemu.go:1080`: `os.MkdirAll(location)`
  (a missing host folder is created, as P-3 found for vz).
- `qemu_driver.go:385-420`: virtiofs needs a Rust `virtiofsd` (a host package).
- `qemuimgutil.go`, `qemu.go:137`: `qemu-img` from PATH; `sshutil.go:71`: the host's `ssh` from PATH.
- `qemu.go:55-92`: minimum QEMU on Linux: hard 4.0.0, recommended 6.2.0 (Ubuntu 22.04's).
- `qemu.go:394`: QEMU's working directory is the instance folder.

## Pins (item 3), upstream checksums; Docker streamed through sha256sum, nothing saved

```
lima-2.3.1-Linux-x86_64.tar.gz    37.5 MiB  7689effbf7725295236084c620d8f6c53e3a5a8d262f14c92fd2e19459e51f13  (Lima SHA256SUMS)
lima-2.3.1-Linux-aarch64.tar.gz   33.5 MiB  95860913c46c8e6be92c56fa12e878fd81d37f072edae4456bde10433146e1fc  (Lima SHA256SUMS)
ubuntu-26.04-server-cloudimg-amd64.img (release-20261129)  806.4 MiB  28e6cfe70a195c262710462f8047639f7948b48adcb4a3f1417fe1a53850ab6d  (Ubuntu SHA256SUMS)
ubuntu-26.04-server-cloudimg-arm64.img (release-20261129)  885.4 MiB  acb311a9343b123eab094ffd2bc21ba29dea96a39d40f24f0aff3feef1492a89  (= the Mac pin)
docker-29.10.2.tgz linux x86_64   75.2 MiB  6813af07af22b513006ef8c5a06ce9de8e19342274fdd300999ebd11ef5501d9  (hashed here)
docker-29.10.2.tgz linux aarch64  67.5 MiB  99b00c61e432feedd1c723fb95c9d8b639e7d46948d527346764f467611d205f  (= the Mac engine pin)
```

The Linux Docker tarball holds both `dockerd` (for the VM) and `docker` (the CLI for the host): one file per platform.

## Socket paths and folders (item 7)

```
default app data on Linux: /home/<name>/.autobyteus/server-data (desktop node: --data-dir /home/ryan-ai/.autobyteus/server-data)
longest Lima socket <app data>/vm/<6 hex>/c/ssh.sock.<16 digits>: 75 bytes for ryan-ai (68 + name length); Linux limit 108
/ and /home: /dev/sdc2 SSD, 126 GB free; /home/ryan-ai/hdd_drive: /dev/sdb1 HDD (ext4 mount inside /home), 396 GB free
/tmp: tmpfs, 16 GiB (RAM-backed: not for VM disks); /var/tmp: on / (SSD)
/mnt: Storage (a folder, not a mount); /media: empty; /srv: empty
```

## Core and tests (items 8 and scope)

- `autobyteus-server-ts/src/computers/computer-folders.ts:70-72`: `SHARED_FOLDER_ROOTS = { darwin: [/Users, /Volumes, /private] }`;
  no other platform branch in `src/computers`, `src/application-computers`, `src/extensions` (grep `darwin|process.platform`).
- `src/extensions/domain/extension-description.ts:134`: `thisPlatform()` = `${process.platform}-${process.arch}` →
  `linux-x64`, `linux-arm64`. `ExtensionCard.vue:206` already labels `linux-x64`, `linux-arm64`.
- Live suites gate on macOS: `computer-engine-live.e2e.test.ts:103,336,477,594,624`, `plain-computer-live…:48`,
  `remove-docker-desktop-computers-live…:45`, `computer-live…:90`, `application-computers-live…:80`.
- Package `computer-engine/server/index.mjs` (ac4ed3d): `PLATFORM = 'darwin-arm64'`, pins darwin only, `vmType: vz`,
  `arch: aarch64`, `mountType: virtiofs`, `UNIX_PATH_MAX = 104`, text "macOS allows…"; limactl's environment is only
  `PATH=/usr/bin:/bin:/usr/sbin:/sbin`, `HOME`, `LIMA_HOME` (so an AppImage's `LD_LIBRARY_PATH` never reaches QEMU).
