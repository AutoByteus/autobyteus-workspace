# autobyteus-27-computer-engine-linux · SR-013 · 2026-12-13

**Architecture Design Complete — renewed independent review requested.** `task_size=Medium`, `architectural_risk=High`. Bounded Linux delta to an existing package and test adapters, but real writable grants, shutdown, retained data, upgrade across owners and a shared release surface. Linux ARCH-REV-004 rejected SR-012. PTM resumed design and review after 808 merged. The former package hold and grant references below are historical only. This is not a build, validation or release instruction.

> Historical review handoff, ARCH-REV-005 complete. Current gate, 2026-12-13: [SR-016](handoff-execution-gate.md) supersedes package hold and previous scratch guidance. Only the current execution gate governs live validation.

## Request and authority

Project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda, Task autobyteus-27 / Mac -800, from /project_task_manager run project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805. Founder wants Computer Engine on this Linux host without host Docker: Install and both Plain and With AutoByteus ready, browser and commands in containers inside a VM, at most one named administrator step. Apply 770 AC-002…004/007 as revised by 808. Phase 1 recommendation completed. Founder authorized x64, installed QEMU; no arm64 approval (DEC-006/AC-008 open, outside this work). Phase 2 now requires the merged contract and fresh independent Linux review.

Linux x64 intent **Approved** SR-012 by Linux SD within founder direction (SR-002, SR-004 move, DEC-012 user notice 2026-12-12). SR-013 is design recovery and a Linux evidence decision, not a scope change. DEC-013 below confirmed by 808 SD and PTMs; no renewed approval required. No separate Product change. Supersedes the full pause on design/review, not the new package hold. All five roles were notified. No old jobs or old passes apply.

## Workspaces and current records

- W /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux · design/autobyteus-27-computer-engine-linux · target origin/personal. Verified 631ac539d6 (code merge e57ac88c86), rebased code tip ff34f2395a before this solution record. Existing untracked SDK dist files are not ours. Reviewer working files preserved.
- E /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions · feat/autobyteus-27-computer-engine-linux · target origin/main. Verified and rebased tip 43c5911aff, **Mac only**. Skills origin/main a3a68369a0 verified only.
- L10: backup/autobyteus-27-pre-808 in W 2e77051eda and E 4230519; W refs/autobyteus-27/paused-808 = 16f8298869, tracked work restored. Conflicts reported to PTM. W retained upstream documents and CEL/helper on conflict, six clean gate changes replayed. E c661d70 + 4230519 preserved on backup, not merged into v4. Do not recover entire files. IR-001, CRR-001 and all old runtime evidence are historical.
- Ticket /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux. Canonical Linux documents:
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-architecture-review.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md

Prior Linux review (ARCH-REV-004 Fail, 9.2, three High findings on SR-012 2e77051eda; -002/-003 were earlier passes only):
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/architecture-review-revision-record.md

Sources for 808 (M, **not** Linux documents). Final PTM note and design verified identical to merged copies. M approved requirements SR-016, current header SR-028, clarified SR-023 and DEC-041/043/045/046; approved flow SR-016 and mock 0ef290c6. Architecture -002/SR-018, -003/SR-025, -004/SR-027 and CR-6. See investigation supplement inventory and L10–18 for prior inputs, merged sources and limits.
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/done/autobyteus-808-share-any-folder/linux-handoff-note.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/done/autobyteus-808-share-any-folder/design-spec.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/done/autobyteus-808-share-any-folder/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/done/autobyteus-808-share-any-folder/shared-folders-flow.md

## Independent review needed now

Review **all UC-001…009** on actual W/E, following Linux design paths, not the withdrawn draft. Return a fresh report and revision record; notify Linux SD of outcome for PTM. On failure identify evidence and impacted IDs. On pass carry all holds and evidence conditions to next role per routing.

1. AR27-004, DS-004: preserve six fresh examples. Check installed status/start and retained hook guidance without guessing Update vs Install or advising an unavailable button. Include KVM loss before every required Linux boot, cancellation, unchanged Running vs changed-list CR-6, lifecycle stop during setup and five-second shutdown.
2. AR27-005, C-D/DS-007: marked changing hashes before mutation, atomic commit last, old and new readers after partial replacement and restart, retained base image, retry with changed programs only. Check actual versions, stopped maintenance, VM identity, labelled kept volumes, successful Remove only. AR27-006, C-J: check rejected publish, restore/double failure, committed cleanup warning, installed reader → card actions, Install clearing stale failure and convergence. Consume merged 808; no Linux core fork. See also /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/docs/design-cases.md Cases 2 and 24.
3. **Known upstream dependency, not a pass:** L12 at E 43c5911aff can treat a stamp read error as fresh and risk deletion, and fetch unchanged missing archives. Static, not observed loss or QEMU divergence. Reported to PTM; Mac -819 owns both fixes without planned contract change. Review the required outcomes and checks now, including retention on failed read and absent unchanged caches. **No E edits, package port, tests or manifest changes in parallel.** Wait for PTM-coordinated fixed hash, verify landing, safely refresh base, compare with design before port or integration; report conflicts, ownership or contract changes and re-review material differences.
4. Check single 1.0.0 package, manifest and packed contractVersion 4, Mac defaults and Linux x64 build, exact C-C triples, per-mount mmap, /host/r and /host/w validation, VM paths in binds, kept/temporary isolation, status/resize and DS-015 in-place guest swap. Reassess sole 790 nonempty-line ceiling as a budget, not measured integrated size. Preserve earlier AR27-001…003 corrections; inspect CEL/SKL, shared helpers, cross-suite and release inventory.

## Evidence and continuing gates

- No v4 Linux result. No build, test, probe, keyless or integrated work authorized by this handoff. No stale jobs. Fresh architecture approval before implementation/build/checks; integrated work additionally requires reconciled fixed package. Preserve existing founder permissions for installs/heavy runs; no new authority. Respect project and package instructions. Never edit rule files or scripts/public/docker/.
- 808:AC-012 under DEC-041 requires **real Linux final C-2** AC-001,003,004,005,010 before release (distinct from Linux AC-012 update). Linux DEC-013 is an accepted method, **not a pass**. See exact crosswalk and design. HDD-only synthetic test-owned fx/ro Read outside test HOME, fx/home/projects Read, write inside; ≤4 KiB per sentinel/output. Real reads by name and actual device proof (findmnt, HDD distinct from OS) before claiming home/second-disk passes. Different selections, exact four exports incl. writable defaults, root denied before/after remount,rw, host UID, next start on same VM without projects shows no extra HOME/app grants, no broad binds/exports on either start, host add/change visible ≤5 s. No sudo, mount, privilege, real data or system-path fixtures. No founder question or waiver.
- Distinguish server eligibility checks from real Linux evidence. **Every downstream handoff and the release report must carry these exact plain lines** for Mac PTM:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

- DEC-007/014 supersedes DEC-011. All test scratch, HOME, temporary files, caches, build/test outputs and any test clone must be inside `/home/ryan-ai/hdd_drive/ab27/`. No outside clone, symlink shortcut or external fixture. Optional dedicated clone `/home/ryan-ai/hdd_drive/ab27/w` only if free. Verify ownership and resolved containment, refuse pre-existing/foreign paths, and verify actual Linux data root ≤69 bytes and both full socket paths <108 bytes before any live use; otherwise stop and report. Isolated nodes, ≤25,000,000,000 bytes for all simultaneous scratch, no overlapping clones, one heavy run at a time, exact cleanup and report. Never touch founder desktop 29695, docker-8001/8002, host Docker, user data or ports. DEC-010 mandatory gated keyless pairing/relay after clearance; real provider checks only with authorized test vault and live gates. No keys in files, chat or logs.
- Escalate an unmet AC, /host/r or /host/w refusal or different in-place Docker swap immediately as **Design Impact** to Linux SD → PTM → Mac. Never weaken isolation. Mac delta in design step 9: PTM coordinates Mac Install, CEL-03/CMP and required checks on final shared changes. Tell PTM before either merge. **No merge, tag, publication, catalog change or release without explicit founder authorization via Mac PTM and Mac gates.** 801 order: app reading v4 → one package → catalog.

## Route

2026-12-13 get_handoff_rules: Architecture Design Complete, Medium / High, approved x64 requirements and supplements with user informed → /architecture_reviewer for independent architecture review. No direct implementation route.
