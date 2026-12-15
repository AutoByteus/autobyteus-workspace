# autobyteus-27 / Mac -800 · SR-019 · Architecture Design Complete · 2026-12-13

**Independent architecture re-review now.** task_size=Medium, architectural_risk=High. The narrow boot fix is within the existing platform work, but crosses the shared VM writer, grants, retained disk, installation and update. This is a changed design, **not** an evidence substitution, a request to review unlanded Mac code, or permission to resume old tests.

## Authority and basis

- Project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda, Task autobyteus-27, from /project_task_manager run project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805. Make Computer Engine work and prove it on this real Linux x64 host, both kinds, isolation in a VM without host Docker. Founder delegated in-scope technical decisions to Linux SD. SR-012 DEC-012 x64 Approved 2026-12-12 within founder direction; unchanged merged 808 basis, flow, ACs, DEC-013 split and v4. No new approval, no ARM (DEC-006), no release authority.
- W /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux · design/autobyteus-27-computer-engine-linux on origin/personal 631ac539d6. API-11b W 83ff948238; paused evidence ebd7337685. Preserve unstaged SKL-11 and reviewer work and untracked SDK output. E /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions · feat/autobyteus-27-computer-engine-linux on origin/main 331725ecd9e386cb82401c234de3f1ec026bae31, Linux E19 93885237a9. No change to either target branch.
- ARCH-REV-005 Pass (SR-013), IR-003 / CRR-003 Pass prior basis only. No final API-REV or DR. FU-27-02 base typecheck unresolved, Mac -822, not waived. No installs or workaround. Earlier -819 name superseded by Mac -792 A. **Part A2** below means the new boot fix, not SR-014's cache finding.

## DI-27-boot · scope and handoff order

1. Reassess design §SR-019, L28 and DEC-020 against real dependencies. Two Linux SKL-L1 stops in the guest; the second showed the configured NIC failing the initial rename and the online service failing after 120.159 s. Both machines removed. No final Install result, paired grant proof or swap. The pinned image template sets a quoted string omitted from custom YAML. P-19 proved validator acceptance and unchanged mount parsing only. Review exactly-once root setting, cidata recovery vs true readiness, all three generation paths, no expanded exports, unchanged stop/retention/failure behavior, test inventory and verification order. No change to deadlines.
2. Mac 808/792 SD owns **main's vmYaml**, A2 package regression test and Mac real first/update boots. This addresses the same package functionality. No parallel edit or stale build. Linux SD requested exact landing via PTM and will verify/rebase/reconcile before advancing Linux package work. Do not rebase independently. If review passes use normal route with the explicit hold: implementation must have both Pass **and** Linux SD's exact reconciled A2 notice before work. Hold idle without polling; forward this gate intact. Preserve the incoming Mac output, test and corrected stamp/cache behavior; use the same setting for the x64 output exactly once. Escalate divergence or >790 nonempty lines, no silent changes.
3. After both gates: implement/recheck Linux writer, E tests, validator and packed result using existing dependencies under the execution gate; **fresh independent code review**. API/E2E only after routed source Pass: update plan, one changed-build fresh monitored attempt under DEC-020, then only if healthy continue authorized work. Require real Install and working guest network, exact 808:AC-012 paired starts, retention and separate real DS-015 swap. No different mount policy, skipping a failed service, unproven image or broadening. DEC-016…018 still bind. Do not treat successful syntax or Mac results as a Linux pass.
4. **83/240 active minutes carried into review** (75 API + 8 conservative SD); track and hand on each increment. No overlapping clones, 25,000,000,000 bytes aggregate physical, one job/VM, HDD ab27 only, private synthetic keyless fixtures, no host changes, no real data or founder services. Apply all gate details. STOP immediately and alert Linux SD on any actual I/O issue, ambiguous storage, genuine timeout, failed unit, unexpected result, fallback or swap growth ≥256,000,000 B. Preserve and verify exact cleanup. Immediate design alert on refused mount, divergent swap, unmet criterion or changed scope. Separate first start, swap and 808:AC-012 milestone reports. No automatic retry. No merge, tag, publication, catalog change or release without explicit founder authorization via Mac PTM and required checks.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## Ticket and references

/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-architecture-sr019.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-execution-gate.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-19-lima-validation.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-11b-stop.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-11b-watch.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-11b-supervisor.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/architecture-review-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/api-e2e-execution-coverage-report.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-11-stop.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/docs/design-cases.md

Route: 2026-12-13 get_handoff_rules → /architecture_reviewer (Architecture Design Complete, Medium / High). Independent review only; implementation still subject to the landing and reconciliation gate.
