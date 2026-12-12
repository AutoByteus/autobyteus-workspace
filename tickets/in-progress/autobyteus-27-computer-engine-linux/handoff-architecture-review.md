# autobyteus-27-computer-engine-linux · SR-012 · 2026-12-12

**Architecture Design Complete — renewed review only. HOLD remains in force.** `task_size=Medium`, `architectural_risk=High`. Existing package + Linux test adapters/docs, not a second implementation of 808; high isolation, data continuity, shared lifecycle and deployment risk. Supersedes earlier Linux review handoff (old copy in 1fff89dc1a).

## Request, authority and workspace

- Project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda, Task autobyteus-27 / Mac -800, from /project_task_manager run project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805. Founder requested the computer feature working on this Linux system. Install, Linux x64, Plain and With AutoByteus in a VM without host Docker, one named admin step, 770 AC-002…004/007 as revised by Mac 808. PTM required immediate old-contract hold, technical delta and fresh design/review scope. All five roles confirmed no local jobs running/queued, past results quarantined. PTM received delta. No remote queue claim.
- Linux x64 requirements **Approved** SR-012 by Linux SD within Task direction (DEC-012, 2026-12-12 notice; founder SR-002 and move to Mac SR-004); design Ready. No change of Mac policy; DEC-006 / AC-008 arm64 open, no approval or implementation for it.
- W: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux branch design/autobyteus-27-computer-engine-linux, original origin/personal a8d348cd22, inspected HEAD 6a4ba6a4cc (IR-001 source 44e7c5be51/4be598cbff), target origin/personal. Existing SDK dist folders untracked; leave alone.
- E: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions branch feat/autobyteus-27-computer-engine-linux based on origin/main ac4ed3d, IR-001 4230519, target main. Both workspaces **pre-808**. Ticket folder /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux. Only ticket documents edited in this round.

## Read and review

- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-architecture-review.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/ir-001-delta-for-808.md

Prior reviews: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md and /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/architecture-review-revision-record.md (Linux ARCH-REV-001 failed; -002 SR-007 pass; -003 SR-008 pass, AR27-003 citation fixed). Preserve AR27-001 step examples and AR27-002 live inventory, reassess new area. /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-handoff.md and /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-revision-record.md + /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/code-review-report.md cover IR-001 only. API records including /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/api-e2e-test-progress.md are historical.

Mac sources (distinct from same-named local files; read here):

- /home/ryan-ai/.autobyteus/server-data/memory/agents/project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805/received_files/project_task_manager_7c8dce0c4a8b44f88e776a83809dee03/linux-handoff-note.md
- /home/ryan-ai/.autobyteus/server-data/memory/agents/project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805/received_files/project_task_manager_7c8dce0c4a8b44f88e776a83809dee03/design-spec.md
- /home/ryan-ai/.autobyteus/server-data/memory/agents/project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805/received_files/project_task_manager_7c8dce0c4a8b44f88e776a83809dee03/requirements-doc.md
- /home/ryan-ai/.autobyteus/server-data/memory/agents/project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805/received_files/project_task_manager_7c8dce0c4a8b44f88e776a83809dee03/shared-folders-flow.md

Mac 808 ARCH-REV-002 passed SR-018 (design header SR-020, size SR-019) plus CR-6 d2bf61e. Requirements approved SR-016, clarified through 1232126e22; approved flow SR-016 copy 507a322ab2. Additional direct 808 SD correction SR-023 fd8519f495 **overrides two rows**: AC-004 two added + writable AutoByteus-Shared and computers = exactly four exports; AC-005 no other host folders or app data. See Linux crosswalk and investigation. Supersedes drafts.

### Required output: independent architecture review, all UC-001…009

- Recheck C-C validation and access-specific targets, bind sources, mmap, listed vs applied and authorization to close, CR-6 running/different-list restart, every-boot KVM guard and cancellation. C-D program hashes vs retained base image, verified downloads shared by two Docker roles, DS-015 in-place swap, maintenance grants, stop/commit/retry boundaries. Named volumes, keep set, owner-specific cleanup, successful Remove only, status/resize. Review combined single-module ceiling 740 as **new** exception, not measured merged size. Read Linux design for reader/test inventory, exact size rationale and follow-up FU-27-01.
- Recheck 808:AC-012/DEC-041 against all five exact rows (001,003,004,005,010) plus linked conditions, real QEMU evidence plan and safe HDD fixtures. No VM result on final C-2. Report any unmet AC or required difference, especially /host/r or /host/w refusal or divergent guest swap, immediately via Linux SD → PTM → 808 SD. No test substitutions. If unable to stage /opt, /tmp or a genuine other disk safely, evidence decision required; no host mutation.
- No builds, tests, probes or keyless work against old contract. Neither 808 landing SHA confirmed. **Do not rebase now**; cd5720b8f0, ac4ed3ddee, d2bf61e and document commits are not signals. Review the design now. Even on Pass, carry HOLD forward: await both PTM-confirmed landings, both rebases and reconciliation of actual landed sources before integrated runs; re-review substantive differences. No old pass applies.
- DEC-007/011: HDD-only isolated roots, ≤25 GiB, one heavy run at a time, no host Docker or founder nodes (29695, 8001/8002), no secrets. DEC-010 keyless proof only after gates; real provider checks require authorized test vault. No rule file or public Docker script change. No merge or release without founder, 808 and Mac checks; PTM before either merge. 801 order app reading v3 → single 1.0.0 package → catalog.

## Route

get_handoff_rules, 2026-12-12: Architecture Design Complete, architectural_risk=High, approved x64 requirements with user informed → `/architecture_reviewer` for independent architecture review. No direct implementation route.
