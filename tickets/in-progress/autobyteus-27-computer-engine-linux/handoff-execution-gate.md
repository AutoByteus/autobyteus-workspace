# autobyteus-27-computer-engine-linux · SR-016 execution gate · 2026-12-13

**SR-017 supplement:** [DEC-016…018](handoff-evidence-sr017.md) holds both node-image versions pending Mac ruling, equivalence and peak. Continue unaffected work only, never keep a VM waiting.

**Evidence Decision · DEC-014/015 clarification, 2026-12-13.** Linux SD relays explicit Mac PTM decisions via Linux PTM. Temporary holds on incidental OS files and the three specified assertions lifted, subject to all conditions below. Applies to Linux x64 UC-001…009, especially AC-001/002/003/007/012 and 808:AC-012. No new behavior, weaker evidence, review bypass, pass or release authority. [Source review](code-review-report.md) CRR-003 passed IR-003 W af68dbbd48 / E 93885237a9. [FU-27-02](follow-ups.md) typecheck still failed/open, Mac -822. Unaffected checks only. At API preflight ~39 active minutes reported, no new scratch or VM; keep cumulative accounting.

**Before launch:** API/E2E records available host RAM and swap used read-only. Check comfortable RAM headroom at the planned VM size, including host and test processes. Monitor read-only from before launch until stopped. Use consistent byte units (Linux /proc/meminfo: MemAvailable and SwapTotal − SwapFree, values in kB × 1024). Keep the pre-launch baseline through restarts of the same run. Do not start without headroom, monitoring and a reliable stop path.

**STOP immediately** for host swap used growth **≥256,000,000 bytes** from pre-launch, any I/O error, genuine timeout (VM, storage, service, network or harness), unexpected result, or product “timed out after … ms” fallback. Stop the test VM at once and alert Linux SD immediately for PTM → Mac/founder; do not wait for cleanup to report. Safely clean only verified run-created resources. No retry without clearance, extra diagnostics, broad deletion or host changes. Report time, phase, exact error/threshold, last good operation, elapsed time, scratch use and outstanding resources from available evidence. Any scope, ownership or budget uncertainty: do not start the step; pause and ask via PTM. No separate founder request.

**Only explicitly expected command-limit outcomes** (DEC-015, AC-002; retain all three assertions’ evidence in the report, never access host Docker):
- CEL-03:387,428–429 — disposable guest container `sleep 30` limited to 2 s; `timedOut: true`, exit code omitted, <20 s.
- PLC-02:184–196 — same command/limit, `true` with null exit code, <15 s; of those two sleeps only prior `sleep 600` survives.
- RDC-03:212–230 — synthetic sleeping PATH shim, one ps, startup continues, SUCCEEDED_WITH_WARNINGS in one attempt with both container names/manual removal, records and peers as asserted in L25. Not an exception for any real timeout. No other intentional timeout case is cleared.

Use the absolute SKILL.md paths listed for each role first, not constructed sibling paths or paths relative to a ticket checkout. PTM cleared the two known reference misses. A known missing reference alone is not a storage incident. Flag an unavailable required reference as a missing prerequisite rather than skipping it. Unexplained loss of expected data or any ambiguous storage fault still requires the immediate STOP and alert above.

## Authority, baseline and order

- Project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda, Task autobyteus-27 / Mac -800, /project_task_manager run project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805. Goal: both computer kinds on Linux x64 without host Docker. Founder via Mac PTM: “of course real right? it should work on the linux part for the computer engine right?” PTM explicitly relayed YES to the scoped run and subsequent Mac confirmation of guest-only privileges and successive VMs. Use this decision, not historic run permissions. DEC-006 / ARM excluded.
- W /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux · design/autobyteus-27-computer-engine-linux · origin/personal 631ac539d6, retained reviewed work (257da7a922 at resumption, 8f2985b2f5 test direction update). E /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions · feat/autobyteus-27-computer-engine-linux · only corrected origin/main 331725ecd9e386cb82401c234de3f1ec026bae31 plus reviewed Linux port. Mac -792 A is the actual carrier, not -819. Never restore the d46741823d reader or replay old Linux commits wholesale.
- Approved x64 SR-012 DEC-012, design SR-013 ARCH-REV-005 Pass (Medium / High), prior A1/A2 isolated reproduction SR-015 31/31. Keep exact 770 recognition, changed programs only, v4 and 790 nonempty-line budget. No changed product or shared contract. Follow IR-002 → implementation-scoped checks → independent source review → API/E2E validation and test review. **One live owner, API/E2E, after gates.** Do not revive stale jobs or claim skipped cases. Re-review further changes; CRR-003 applies only to its reviewed source.

## Limits all roles must enforce

1. **All controlled scratch including any clone only inside /home/ryan-ai/hdd_drive/ab27/**. Incidental OS/limactl/QEMU sockets, locks and temporary internals in /tmp tmpfs alone are allowed without advance proof of absence. No deliberate files there. Do not change host TMPDIR, swap, mounts or host settings. No SSD, overlapping clones or outside-clone exception. DEC-014 supersedes DEC-011 wherever cited. Set private test HOME, temporary directories, caches, builds, downloads, runtime and guest files there. Existing W/E are the authoring workspaces; preserve ticket evidence. No host changes, sudo, credentials, passwords, keys, vault access, providers, founder commands, data or services. Never touch desktop 29695, docker-8001/8002 or host Docker, sockets, services, mounts or packages.
2. **Verify or stop**: reject non-owned, foreign, symlink-redirected or overlapping paths. For a new short clone use ab27/w only if free. Retain the strict tests/.tmp guard. A unique six-character runtime leaf directly under the clone's autobyteus-server-ts/tests/.tmp, without cel-/skl- prefix, calculates 69 data bytes and 107 for the longest socket. Create exclusively; verify actual resolved data root ≤69 bytes and both full socket paths <108 bytes including suffixes before use. Never weaken the product guard. If the paths or large copies cannot fit, stop.
3. **One heavy job and at most one VM at any instant.** At most 4 active hours total including retries (track start/stop and cumulative time); **25,000,000,000 bytes** physical peak for all simultaneous scratch, NOT 25 GiB. Tally existing scratch, tool caches, clone, downloads, temporary/archive copies, images and growing guest disk together. Reserve headroom for cleanup, check before each step and during growth. Do not rely on free space alone. A full checkout plus exports and image layers may not fit. No speculative retry allocation.
4. Only missing verified engine/test files. Private test nodes, unused loopback ports, throwaway QEMU/KVM, guest Docker, scripted keyless checks only. Noninteractive root **inside that guest only** for offline Docker setup, v4 guest swap and Read remount check. No other elevation. Expose only approved synthetic test folders; no access or writes beyond them. No broad roots, real HOME, host mounts or privileged fixtures. A needed expansion is a stop, not an implied exception.
5. Successive disposable machines permitted only after exact removal of the preceding run-created resources. Reuse the same VM for the two paired folder starts and preserve the same machine across the upgrade under test. Retries replace rather than duplicate. Stop/Remove only what this run created, by verified IDs and exact paths; preserve existing cache, authoring work, all unrelated files and sanitized evidence. Verify and report termination, listeners, residual storage and cleanup. No broad cleanup.
6. 808:AC-012 = 001,003,004,005,010 against real final C-2. Follow DEC-013: synthetic fx/ro Read, fx/home/projects writable plus two writable defaults, exactly four exports, distinct selections and negative checks, guest root denied before/after remount, host UID, real reads with device proof, add/change ≤5 s each. Remove projects, next start same VM exactly three and no other home/app grants. Record retention and actual guest swap separately. Report unmet AC or divergence including /host/r or /host/w refusal or different swap immediately; no workaround.
7. No merge, tag, publication, catalog change or release. Founder through Mac PTM and Mac checks still required.

## Immediate reports

Live owner → Linux SD → PTM in **three separate short messages**, each as the event finishes: (1) first VM start, (2) guest swap, (3) AC-012 result. Include the observed outcome, evidence path and these exact lines each time, also in ticket, handoffs and release report. Prefix unit checks never prove these locations.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

## Durable references

Ticket: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux

- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-execution-gate.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/real-run-request.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/architecture-review-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/corrected-landing.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-handoff.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/implementation-revision-record.md

Route: DEC-014 replaces API/E2E's earlier evidence location decision; get_handoff_rules 2026-12-13 → /api_e2e_engineer. PTM expressly requested the run boundary relayed to all roles. These are execution conditions on the existing assignment, not a new primary implementation, review or live start instruction.
