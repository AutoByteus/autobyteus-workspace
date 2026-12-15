# Delivery Handoff Summary: autobyteus-27 Computer Engine on Linux x64

**Verified; finalization authorized by the founder (DEC-042).** The push and merge results are in [release-deployment-report.md](release-deployment-report.md#repository-finalization). No release, tag or catalog change.

## State

| Item | Value |
| --- | --- |
| Classification / route | Medium / High, reviewed (not reclassified) |
| Workspace W | branch `design/autobyteus-27-computer-engine-linux`, target `origin/personal` |
| Base | `origin/personal` `6e736a7a8a`, merged as `a853e7a533` (26 commits, no conflicts, no file changed by both sides) |
| Extensions E | branch `feat/autobyteus-27-computer-engine-linux` `b837020e3c`, target `origin/main` `c279b6aa56` |

## What changed for users

The Computer Engine runs on Linux x86_64 hosts with KVM and QEMU: plain computers and computers with AutoByteus, shared folders, kept computers and in-place engine update. In the server core the product change is small: computer pairing retries an unreachable miss (3 attempts) and a grant holder sees why each address failed.

Linux users see it only once an app release with this merge, the `computer-engine` package 1.0.0 and the catalog are published. None of those is authorized yet.

## Verification

Evidence judged sufficient. Table in [release-deployment-report.md](release-deployment-report.md#verification).

Accepted, with their decisions:

- **QR-001** (first computer from a stopped engine within 30 s): measured 34.3 s and 31.9 s, so the figure is missed. The founder accepted it as measured on this machine (DEC-040).
- **AC-006** (DEC-041): the real host check's negative outcomes (no `/dev/kvm`, a missing program) were not run on a real host.
- **QR-003** (DEC-041): no timed Install over a real connection; about 87 s with downloads cached, plus 963.7 MB to download.

## Open after this merge

- **AC-008, linux-arm64:** not validated and not offered. The founder asked for the Mac to test it in a VM, arranged by the Project Task Manager (DEC-042).
- **No Mac parity check ran before the merge.** The requirements asked for Mac checks; the founder's direction to finalize (DEC-042) is that it works on this machine. Shared code to check on a Mac: `computer-pairing.ts`, `computer-kept.ts`, `peer-pairing.ts`, `remote-collaboration-settings-error.ts`, and `computer-engine/server/index.mjs` in E.
- **Releases** (app reading contract v4, then package 1.0.0, then the catalog) each need the founder's word.
- A kept computer's node installs its own agent runtimes (about 2 GB, autobyteus-344). RLY-06 saw no install started at any of its three samples; the install itself is unexercised on this engine.
- Follow-ups: [follow-ups.md](follow-ups.md). The Solution Designer sends them.

## Required residual lines

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
