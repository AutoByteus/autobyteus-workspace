# autobyteus-27 / Mac -800 · SR-018 · Evidence Decision · 2026-12-13

**Current: Linux SD releases the API-11 stop for one monitored diagnostic retry by API/E2E.** Original request: make both computer kinds work on isolated Linux x64 and verify them on real QEMU/KVM without host Docker. Founder directly assigned in-scope retry/diagnosis decisions here to Linux SD; PTM confirmed Mac closed the question. No PM technical sign-off loop. All safety, isolation and reporting controls in [DEC-014/015](handoff-execution-gate.md) remain. This is not permission to ignore a service failure or extend a timeout.

Basis: W design/autobyteus-27-computer-engine-linux on personal 631ac539d6, W API-11 83ff948238, E feat/autobyteus-27-computer-engine-linux on main 331725ecd9 with reviewed Linux 93885237a9. SR-012 x64 approved, SR-013 ARCH-REV-005, IR-003 CRR-003; no design/source change. FU-27-02 open. No merge, tag, publication, catalog edit, release, install of dependencies, host change, secrets, founder services or real data.

## DEC-019 · AC-001,003,007 and 808:AC-012

1. API-11 stopped on the guest serial event before Install returned. [L27](investigation-notes.md) puts this **before** historical completion times, not proof this service can be ignored. Verify clean slate and recheck all path, RAM, swap and space conditions. 59/240 active minutes charged through first teardown; account for all additional active work and cleanup, not wall-clock waiting. Recompute the supervisor time reserve, not a stale absolute cutoff. Same one job/VM, 25,000,000,000 bytes peak, all controlled scratch under ab27. Existing dependencies only, one isolated short checkout; no host Docker or install. Use the same reviewed build and verified local pins. No change to network configuration, units, product or timeouts.
2. **Capture better evidence before the failure**, not after a stopped VM. From the first boot preserve only sanitized time-correlated milestones from test-owned serial, Lima agent, extension and runner logs: interface setup, network configuration/DHCP or routes if logged, cloud-init stages, SSH/guest agent readiness, precise failed unit and time, and whether Install returns. If safely visible without extra privileges, compare intended guest NIC configuration and guest-reported link/lease state. No external network probes, secrets, host network diagnostics or broad scans. Do not retain raw credentials or unrelated output. Distinguish an observed unit failure from a limactl/harness deadline.
3. One fresh API-11 attempt. If clean and ready within the original gates, continue the authorized paired folder checks on that machine and report with evidence; no bypass of the 300 s assertion. On the same failure or any other STOP condition, **stop immediately**, alert SD without waiting for cleanup, preserve sanitized evidence, safely tear down exact resources only, no automatic retry. Alert on any I/O or timeout, unexpected result, ambiguous storage, swap growth ≥256,000,000 B, unmet AC or design divergence. Send first start, swap and 808:AC-012 as separate milestones when reached, plus teardown/time/peak. No live VM while awaiting others.

## DEC-018 · AC-002/011/012 and DEC-010 — later only, not part of this attempt

Mac 808 SD directly ACCEPTS guest-only overlay as equivalent input for AC-002/011/012 and DEC-010 only after first-start issue resolved and gates met. Require beta.9 linux/amd64 image pinned by digest + signed server archive SHA; exact 631ac539d6 dist build command/exit, SHA-256/path lists and empty per-image diff vs worktree, no other changes beyond enumerated overlay and identities; identical e1d9516c3e vs 631ac539d6 lock hashes; replace SDK packages with hashed worktree 0.4.1 versions; two private identities reported by running nodes, no push, exact removal. Corrected 331725ecd9 + Linux package only. Every result names digest, overlay hashes and package hash. UNPROVEN: final packaged linux-x64 release-pipeline server/image, packaged Linux desktop, SDK 0.4.1 metadata and unused mobile UI. Mac PTM signed-manifest archive SHA-256 `bb0ed04f393fb76b7c76b92bda7f10ee43199e17891658689dbe69fc90508cbf` (level 3, not an image digest). Resolve network first; demonstrate headroom and equivalence before use. Account separately for the two intended release identity files. No bare beta.9 or :beta, no host image build, export, install or push. Prior DEC-016/017 still apply.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## References

- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-execution-gate.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-evidence-sr017.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-11-stop.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-11-first-start.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-11-paths.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-16-supervisor.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/code-review-report.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/api-e2e-execution-coverage-report.md

Route: 2026-12-13 get_handoff_rules → /api_e2e_engineer, Evidence Decision. No design reroute.
