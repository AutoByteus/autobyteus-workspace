# Handoff — autobyteus-27 to architecture review (SR-005)

- **Ticket:** Project Task autobyteus-27: the Computer Engine on Linux hosts, the Linux part of autobyteus-770.
- **Ticket folder:** `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux`
- **Worktree, branch and base:** `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux`, branch `design/autobyteus-27-computer-engine-linux` (ticket documents only), base `origin/personal` @ `a8d348cd22`.
- **Package code:** `AutoByteus/autobyteus-extensions` `computer-engine/` @ `ac4ed3d`. A read-only clone is at `/tmp/ab27-ro/ext`.
- **Classification:** Architecture Design Complete; `task_size=Medium`, `architectural_risk=High`. The reasons are in `design-spec.md` § Task Size And Architectural Risk.

## What to review

- `design-spec.md` is the Linux build of the package: the `BUILDS` table, `hostCheck` (KVM, QEMU, ssh, with the step per distribution) and the VM description (QEMU, SeaBIOS, 9p with `cache: mmap`).
- In core, only the live-suite gates and the docs change.
- Requirements: `requirements-doc.md` SR-004/SR-005, approved for linux-x64. linux-arm64 (DEC-006) is still open with the founder.
- Evidence:
  - `evidence/P-2b/summary.md`: real VM, 26 PASS.
  - `evidence/P-2c/summary.md`: 9p freshness and DEC-009.
  - `investigation-notes.md`.
- History: `solution-revision-record.md`.

## Dependencies and constraints the review should know

- **autobyteus-808 (Mac team) merges first** (the founder decided). It owns `computer-folders.ts`, the folder mechanism, contract C-2's folder change, the Mac package's `hostFolders` and `mountPointOf`.
  - This design uses 808's proposed `/host<path>` rule through `mountPointOf` and adds no Linux roots.
  - The final rule comes through the PTM once the founder approves 808's design. If it changes more than each folder's mount point, the design comes back here.
- **No merge into `personal`:**
  - not before 808;
  - not before the PTM has checked with the Mac PTM;
  - not before the Mac has rerun CEL-03, CMP and install on the final package, with the founder's word.
- **No release** without the founder's word. The order is app, then package, then catalog.
- **No change** to TESTING.md, RELEASE.md, DESIGN.md or `scripts/public/docker/` without the founder's yes. This design changes none of them.
- **Phase 2 rules:**
  - data on the HDD under `/home/ryan-ai/hdd_drive/ab27/`;
  - one heavy run at a time;
  - never touch the founder's nodes (29695, docker-8001/8002) or the host's Docker;
  - keys only through the test vault.
- **The Mac delta list** is at the end of `design-spec.md`.
