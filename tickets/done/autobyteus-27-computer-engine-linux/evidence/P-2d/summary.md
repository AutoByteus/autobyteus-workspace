# P-2d — a mount point with a space on Linux 9p (808's `~/AutoByteus Shared`)

- **Question:** 808's mechanism always shares `~/AutoByteus Shared`, and its place in the VM is `/host<path>`, which contains a space. Lima 2.3.1 repairs fstab lines with spaces only for vz + virtiofs (`pkg/cidata/cidata.TEMPLATE.d/boot.Linux/05-lima-mounts.sh`, `util/escape_fstab.sh`, lima#5136; cloud-init#3603: "cc_mounts does not escape"). Read alone, this suggested that on QEMU 9p such a folder would be silently skipped through `nofail`, leaving an empty folder in the VM.
- **Run:** real VM on this machine (2026-12-12), draft part `probes/p2b/engine-part-linux.mjs`, probe `probes/p2b/space-linux.mjs`, data on the HDD, deleted afterwards.
  - Folders: `AutoByteus Shared` (read-only), `rw folder` (writable), and two controls without a space (`plain` read-only, `computers` writable).
  - Two boots.
- **Result (Measured): no problem.**
  - On both boots every folder was mounted 9p at `/host<path>` with the right `ro`/`rw` and was readable in the VM.
  - The guest's `/etc/fstab` held the mount point escaped (`AutoByteus\040Shared`). The Ubuntu 26.04 image's cloud-init escapes it itself (the upstream fix, cloud-init#6911).
  - Evidence: `space.json`, `space.log`.
- **Limit:** proven for the pinned image (Ubuntu 26.04 cloud image 20261129). A change of the image pin should rerun this check. The package test cannot see it (no VM).
