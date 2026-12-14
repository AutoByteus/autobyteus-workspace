# Delivery Handoff Summary: autobyteus-27 Computer Engine on Linux x64

**Result: Blocked (DR-002).** The newest base is integrated, the checks on it pass, the docs are synced and the evidence now covers 11 of the 13 acceptance criteria. Delivery still cannot finalize: one requirement is measured as failed and waits for the founder, two items are only partly proven with no recorded decision, and merge and release are not authorized.

## State

| Item | Value |
| --- | --- |
| Classification / route | Medium / High, reviewed (not reclassified) |
| Worktree W | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux`, `design/autobyteus-27-computer-engine-linux` |
| Base | `origin/personal` `81bc988980`, merged as `65525fdc41` (33 commits, no conflicts, no file changed by both sides). DR-002 records are committed locally on top. |
| Extensions E | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions`, `feat/autobyteus-27-computer-engine-linux` `b837020e3c`, 5 ahead and 0 behind `origin/main` |
| Pushed / merged / released | Nothing |

## What changed for users

The Computer Engine runs on Linux x86_64 hosts with KVM and QEMU: plain computers and computers with AutoByteus, shared folders, kept computers and in-place engine update. In the server core the product change is small: computer pairing retries an unreachable miss (3 attempts) and a grant holder sees why each address failed.

## Open items, in the order they block

1. **QR-001 failed, waiting for the founder (DEC-040, `Needs user`).** First computer from a stopped engine was ready in 34.3 s and 31.9 s; the limit is 30 s. Another stopped-engine start took 24.8 s, and with the engine running 5.6 s. The API/E2E ticket-wide result (API-REV-003) is `Fail` for this alone. Options in the requirements doc: A keep 30 s and record the result on a spinning disk (Solution Designer's recommendation), B allow 40 s on Linux from a stopped engine, C design round on VM boot.
2. **Two items partly proven, no decision recorded for either.**
   - AC-006: missing tools, lost KVM access and similar are proven only against the scripted host. The isolated missing-tool environment its evidence method names was never run.
   - QR-003: Install took 86.7 and 87.7 s with cached inputs (limit 5 minutes); the download time on a normal connection was never measured.
3. **Merge and release are not authorized.** Required: the founder's explicit authorization through the Mac PTM, the Mac parity check on the merged head (the pairing path is shared), and notice to the PTM before either merge. Order once approved: app reading contract v4, then one package 1.0.0, then the catalog.

## Closed since DR-001

- One final ticket-wide validation result exists (API-REV-003), with a new Acceptance-Criteria Proof at the merged base.
- The relay suite RLY-01…07 was rerun with the autobyteus-344 changes in the node images: 7 of 7 passed.
- The criterion parts with no cited proof (AC-005, AC-010, AC-011, AC-012) are now cited or newly tested.
- The API-15 card evidence and the relay logs are copied into the ticket, so worktree cleanup no longer risks them.
- The test code of that round passed code review (CRR-010, no findings).

## Also for the decision

- The relay suite ran on `dc9a0fcbaf`, before base `81bc988980` was merged. The new base changes the native agent's memory and prompt rendering, one Memory Sync exclusion and one type-only server file; none meets this ticket's pairing or computer code, so the result stands and was not rerun.
- A kept computer's node installs its own agent runtimes (about 2 GB, from autobyteus-344, already on `personal`). RLY-06 saw no install started at any of its three samples over about 92 s (first start, after stop/start, after the node's restart). Relayed turns worked meanwhile. The install itself is unexercised on this engine.
- Follow-ups in [follow-ups.md](follow-ups.md) (FU-27-01…13) are not yet sent.

## Required residual lines

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
