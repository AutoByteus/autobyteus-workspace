# P-2c — 9p freshness and read speed on Linux (`/host/<dir>` layout)

Asked by autobyteus-808 (Mac Solution Designer), for its REQ-010 ("live": a host change in a shared folder shows in a running computer within 5 s).

- **Where:** this machine (Ubuntu 26.04 host, kernel 7.0, QEMU 10.2.1/KVM), Lima 2.3.1, Ubuntu 26.04 amd64 guest, Docker 29.10.2.
  - Draft part: `probes/p2b/engine-part-linux.mjs`, with the read-only mounts' 9p cache taken from `AB27_9P_RO_CACHE` (unset: Lima's default, `fscache`).
  - Script: `probes/p2b/fresh-linux.mjs`.
  - Data on the HDD under `/home/ryan-ai/hdd_drive/ab27/p2c`, deleted afterwards.
- **What a case does:**
  1. Share a folder (on the HDD mount below `/home`, so it is reached through the read-only `/host/home` export) into a busybox container at `shared/inputs`, read-only.
  2. Warm the caches: `ls` the folder and `cat` every file.
  3. Change the folder on the host.
  4. Poll inside the container every 0.5 s, for up to 30 s.
  - Each case also has the 100 MB read (`cat big.bin > /dev/null`, twice; the exec itself costs about 0.07 s) and a SHA-256 check of that file.
- **Runs:**
  - Run 1 (`fresh.json`, `fresh.log`): one fresh install, then modes fscache, mmap, none.
  - Run 2 (`fresh-run2.json`, `fresh-run2.log`): a new fresh install, then mmap, mmap, none, none, fscache, fscache, to test a finding of run 1.
  - Both installs took 188 s.
  - Both runs cleaned up: no `qemu-system`/`limactl` process left, and the test folder is gone.

## Results (in force means the cache the VM's mount really had; see finding 2)

| Cache in force (`/proc/mounts`) | New file listed / read | File deleted | Contents changed in place | Same size rewritten | Replaced by rename (editor save) | 100 MB read, 1st / 2nd | Checksum |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `fscache` (`cache=0x8f`, Lima's default for read-only) | 0.09 s / 0.07 s | 0.08 s | **never within 30 s (kept `v1`)** | **never (kept `AAAA`)** | **never (kept `old`)** | 0.16 s / 0.08 s | match |
| `mmap` (`cache=0x5`) | 0.08–0.09 s | 0.08 s | 0.08 s | 0.08–0.10 s | 0.08–0.09 s | 0.17 s / 0.17 s | match |
| `none` (no `cache=` flag) | 0.08–0.09 s | 0.08 s | 0.08 s | 0.08–0.11 s | 0.08 s | 1.09 s / 1.10 s | match |

- Every "0.08 s" is the first poll, so the change was already visible; most of that time is `docker exec` itself.
- The workspace (the computers folder, read-write, Lima's default `mmap`): a file the node writes shows in 0.08 s in every case.
- The 100 MB file was in the host's page cache (written just before), so the read times compare the 9p paths, not the disk. A cold read from the HDD adds the disk's time to every mode alike.

## Findings

1. **`fscache` (Lima's default for read-only 9p) fails REQ-010.**
   - New and deleted files show at once.
   - A changed file keeps serving its old contents for as long as it stays cached (more than 30 s here). This holds for in-place writes, same-size rewrites and editor-style replacement by rename.
2. **Lima applies a changed 9p cache option one boot late.** The mount in force at each boot was the cache requested at the boot before:
   - run 1: mmap requested, fscache in force; then none requested, mmap in force;
   - run 2: none, none, then fscache requested; in force mmap, none, none.
   - The first start after Install takes its cache at once, because the mounts are new then (run 1's fscache, run 2's first mmap).
   - So the product gets its setting from the first start if the VM description has it from 1.0.0. A later version that changes a mount option on a kept VM takes effect only from the second boot after that Update.
3. **`mmap` gives live contents at near-cached read speed:** 100 MB in about 0.17 s, against about 1.1 s with `none`.

## Decision taken here (autobyteus-27 DEC-009)

- The Linux build sets `9p: { cache: mmap }` on its read-only mounts.
- The read-write computers folder already gets `mmap` by Lima's default; the build sets it explicitly too, so neither depends on Lima's defaults.
- The Mac (vz, virtiofs) is not affected by this setting.
