# autobyteus-27 / Mac -800 → -792 Part A · 2026-12-13

**Design Impact for Mac: setup recovery still misclassifies incomplete v4.** Independent Linux investigation on AutoByteus/autobyteus-extensions main d46741823de5342f2dc45d77b7072347654e91a3, fix 9784eb741cf048fd11589029e6c7c284486cfa9d. Not a Linux build, VM result, release candidate or acceptance evidence. The problem is in the shared reader, not QEMU.

## A1 — reproduced with the public hooks

I used the exact landed module, not a copy of the reader. Each case had a disposable directory at ctx.shortDir/c containing inert diffdisk and kept-marker files, no limactl, and an empty local source directory. Called status, actions.start and the shared Install/Update install hook. Any fresh setup stopped at its first attempted local download. No real computer, VM or user data involved.

| Setup record | Expected and observed |
| --- | --- |
| Missing file (ENOENT); genuine 770 control | Expected fresh path: status/start not set up; install cleared the synthetic machine before transfer. At ac4ed3d server/index.mjs:31–52,232,431 the writer made {pins:{lima,image,engine,cli}} with **four** SHA-256 values, no top-level image. Control uses those digests. |
| Real EACCES, injected EIO on that record only, invalid JSON, null, image:null, missing program with image present, array pins | All seven refused. Same reason for status (not ready), start and install. No download/cleanup. Record bytes and markers intact. Restoring a coherent stamp permitted no-op install without transfer. |
| Incomplete v4: {pins:{lima,cli,engine}} **without** top-level image, once with all hashes and once with engine="replacing" | Both wrongly behaved as disposable. No unreadable warning. A subsequent install cleared the synthetic machine before transfer, **even though the record file still existed**. Neither record could have been written by 770. |
| Other no-image records: empty pins, wrong fourth key, pins.image=null, extra pin | Same destructive path in all four. |

Source: computer-engine/server/index.mjs:224–237, especially :233 (any non-array pins object and absent top-level image) → :498–499 → :368–374 → :356–364. Upstream tests/computer-engine.test.mjs:371–380 covers genuine 770, not the incomplete-v4 case. Preserve the genuine legacy exception only for a recognized record from that writer. Require unknown/no-image shapes to refuse before cleanup, with unchanged bytes/markers and no download. Do not repair by deleting the stamp. No Linux fork.

## A2 — changed-program selection confirmed in isolation

All **16/16** selection cases matched. Initial downloads directory had only the original image, **no program archives**. Each candidate had four distinct locally supplied files. Observed the real download loop, digest check, request log and resulting cached filenames. Tested all eight subsets of differing hashes with a different candidate image, and all eight subsets of replacing markers with the same image. Only the selected programs transferred, never the candidate image; no-op and image-only succeeded with zero requests. On nonempty deltas the probe deliberately blocked engine.json.tmp with EISDIR **after** selection and transfer, before program placement. The stamp and machine markers stayed intact. This does not test replacement, a real Docker swap, Linux shared-file grouping, labelled volumes or a running VM.

## Reproduction for the owner

- Adjacent record-probe.mjs and d46741823d.txt. Linux Node 22.23.2, unprivileged user, test context darwin-arm64 (the only supported package build at this SHA). Exit 1 intentionally reports 6 A1 gaps out of 31 total cases. Not an upstream test suite run. No dependency install, subprocess, live environment, credentials, real download or package edit. Fetch disabled. Only test-generated scratch /home/ryan-ai/hdd_drive/ab27/p-SL09EZ, removed and absence checked. The existing downloads directory was not a source.
- Run in this evidence directory on the authorized Linux HDD only. For a corrected base, inspect it and supply its hash rather than weakening the guard. On a different node the owner must use an authorized short disposable path, never a real data directory.

```sh
env -i PATH=/usr/bin:/bin HOME=/home/ryan-ai/hdd_drive/ab27 TMPDIR=/home/ryan-ai/hdd_drive/ab27 /home/ryan-ai/.nvm/versions/node/v22.23.2/bin/node --permission --allow-fs-read='*' --allow-fs-write=/home/ryan-ai/hdd_drive/ab27 record-probe.mjs /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions f2cbc79d632f2f56a4fb173442b82cad144d6a465ff2a0598f7c9fd2d5583289
```

## Linux coordination receipt · autobyteus-27-computer-engine-linux · SR-014

Blocked — external prerequisite. Project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda, Task autobyteus-27, requested by /project_task_manager run project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805. Goal: both computer kinds on isolated Linux x64 in a VM without host Docker. Current request: verify/rebase the -792 A landing, independently establish A1 safety and A2 missing-cache selection, report gaps for Mac. X64 SR-012 approved by Linux SD within founder direction (DEC-012); SR-013 ARCH-REV-005 Pass, Medium/High, not clearance for this base. IR-002 open. SR-014 changes evidence only (UC-001/005/009). No approval for arm64.

- W /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux · design/autobyteus-27-computer-engine-linux at 361adc3aa0 before this record; target origin/personal 631ac539d6 unchanged. E /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions · feat/autobyteus-27-computer-engine-linux · origin/main d46741823de5342f2dc45d77b7072347654e91a3, verified and clean after rebase. No incompatible replay.
- Ticket /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux. Canonical authorities:
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/architecture-review-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-handoff.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-revision-record.md
- Investigation files:
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/finding.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/record-probe.mjs
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/d46741823d.txt

PTM to relay evidence to the Mac owner and return the **corrected** landing and clearance. All roles advised. No E edits, Linux port/build or acceptance on this base. Recheck both findings on the approved replacement before proceeding. No new install, heavy run or privilege requested. Continue HDD-only test isolation, DEC-010/011, DEC-013 real two-start proof and device identity when authorized. Never substitute this probe for AC-012. No merge, tag, publication, catalog change or release without explicit founder authorization via Mac PTM and Mac gates.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

Route: get_handoff_rules 2026-12-13 — no matching internal route for this external blocker. Return to requesting Linux PTM for Mac coordination, not a Linux review or execution request.
