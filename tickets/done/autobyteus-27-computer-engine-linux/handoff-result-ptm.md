# autobyteus-27 · Result for the Project Task Manager (2026-12-15)

- **Package:** Project Task autobyteus-27, "Computer Engine extension on Linux hosts", the Linux part of the Mac's autobyteus-770 / -800. Project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda. Requested by /project_task_manager for the founder.
- **Founder's direction (2026-12-15, in the SD conversation):** "You are responsible for that it works on current machine; if it works on current machine then work is done; you report project task manager."
- **Status:** the work is **complete and verified on this machine** (Linux x64, Ubuntu 26.04, KVM, VM data on the HDD).
- **Not finalized:**
  - Nothing is pushed, merged, tagged or released.
  - Task constraint 5 requires the founder's word through the Mac PTM, and the Mac checks, before any merge. That is the PTM's to arrange.
  - Delivery (/delivery_engineer, DR-002) has the branch ready and waits for that word.

## Where it is

- **W (workspace):** /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux, branch `design/autobyteus-27-computer-engine-linux`.
  - Contains origin/personal 81bc988980 (merge 65525fdc41). Product code head 65525fdc41; records after it.
  - Not pushed.
- **E (extensions):** /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions, branch `feat/autobyteus-27-computer-engine-linux` at b837020e3c, current with origin/main. Not pushed.

## Proven on this machine (API-REV-003, code review CRR-010 Pass; delivery DR-002 checked it)

11 of 13 acceptance criteria are proven on real Linux x64. The 12th, AC-008 (linux-arm64), is outside the approved scope (DEC-006). The 13th, AC-006, is accepted with a bounded risk (DEC-041, below).
- **Install:** the signed package installs Lima and the guest Docker Engine in its own folders, with the KVM and QEMU checks before Install. Host Docker is never used.
- **Both kinds of computer:** plain, and With AutoByteus (paired, relayed, keyless).
- **Shared folders:** Read/Write access enforced from the host, the 808 per-folder paths, and the restart flows.
- **Lifecycle:** stop, idle, the node's restart, sweep and delete.
- **Update:** a real update from Lima 2.3.0 / Docker 29.10.1 to 2.3.1 / 29.10.2 that keeps the VM and the kept computers.
- **The card:** its states.
- **Relay suite RLY-01…07** at the merged base, including five consecutive creations of a computer With AutoByteus.
- **Pairing fix (SR-036/037):** computer pairing retries a transient miss (3 attempts, same grant) and says why each address failed. Only a grant holder gets the reasons (CR27-003). Architecture review ARCH-REV-010 and code review passed.

## Decisions to note

- **QR-001 (start time), decided by the founder:** accepted as measured on this machine. First computer from a stopped engine took 34.3 s and 31.9 s (VM boot 24–26 s on the HDD); with the engine running, 5.6 s. The 770 limit is 30 s.
- **DEC-041 (SD):**
  - AC-006: the real host probe's negative outcomes (no /dev/kvm, a missing program) were not run on a real host; this bounded risk is accepted.
  - QR-003: Install takes about 87 s with downloads cached, plus 963.7 MB to download. That is under 5 minutes at about 36 Mbit/s or faster.
- **Unproven on real Linux, as the reviewers list it:**
  - folders under /mnt or /media (writable), /opt and /tmp;
  - the release-pipeline linux-x64 server package and Docker image;
  - the packaged Linux desktop app (Electron);
  - SDK 0.4.1 metadata.

## For the PTM

1. **The finish line.** Bring the founder's merge (and any release) decision through the Mac PTM, as constraint 5 requires. Before a merge the Mac side wants:
   - its parity check on the shared pairing code (peer-pairing.ts, computer-pairing.ts, computer-kept.ts, remote-collaboration-settings-error.ts);
   - the branch pushed, after delivery's Secret Gate.

   When the founder's word arrives, tell /delivery_engineer. It refreshes the base, re-verifies and finalizes.
2. **The follow-ups not sent before (follow-ups.md).** Each needs a home. FU-27-01…03 and 08…11 were already sent earlier.

| ID | What | Owner | Urgency |
| --- | --- | --- | --- |
| FU-27-04 | A first `create_computer` over 300 s sends no bytes until it returns. A caller whose HTTP client gives up at 300 s errors while the node keeps creating. Not checked against Claude's and Codex's clients. | Shared computers / Agent Tools MCP, with FU-770-07 | Low |
| FU-27-05 | After a shared folder is removed or its access changed, and on an update boot, the guest logs `[FAILED] Failed to mount …` (nofail) from its stale `/etc/fstab` before cloud-init rewrites it. The start ends correctly. A possible fix shared with the Mac is an explicit empty mount config on the update boot. | Computer Engine owner | Low |
| FU-27-06 | The Extensions card does not follow a provider's Running/Stopped change while the page stays open. It polls only while installing, updating or starting (stores/extensionsStore.ts). | Extensions UI | Low |
| FU-27-07 | On the open request-ID form of `POST /rest/remote/pair`, an unauthenticated caller can make a node probe up to 8 chosen addresses, and the timing tells filtered from closed. Pre-existing; SR-037 removed only the new reason text. | Remote collaboration (661 contract) | Low |
| FU-27-12 | A kept computer keeps the host address from its first pairing. If the host's address changes later (a configured port changed), its relayed and peer calls go to the old address until it is created again. Whether that relay refusal reaches the user is unknown. | Computers (kept computers, 752/770) | Low |
| FU-27-13 | The web probes write to `autobyteus-web/test-results/`, which git does not ignore, and `pnpm check:module-cycles` then refuses to run. | Web test tooling | Low |

## Records

- requirements-doc.md: DEC-034…041, with DEC-040 decided by the founder.
- solution-revision-record.md: SR-034…041.
- design-spec.md: SR-036/037.
- investigation-notes.md: L43–L54.
- follow-ups.md; api-e2e-execution-coverage-report.md (API-REV-003); release-deployment-report.md (DR-002).

All are in W/tickets/in-progress/autobyteus-27-computer-engine-linux/.
