# autobyteus-27 · SR-036 · Architecture review request · 2026-12-14

**Architecture Design Complete: DI-27-pair. task_size Small, inside the Medium / High package; independent review requested.**

- Project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda, Task autobyteus-27, for the founder via /project_task_manager. The founder directed Linux SD (2026-12-14, conversation) to design until a computer With AutoByteus pairs on Linux and to send the design for review.
- Approved requirements: SR-012 x64 (AC-002 With AutoByteus), unchanged. No new behavior decision; the user-visible change is a refusal message that names reasons.
- W /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux · design/autobyteus-27-computer-engine-linux. E (extensions) unchanged by this revision.

## Re-review after ARCH-REV-008 Fail (2026-12-14)

AR27-009, AR27-010 and AR27-011 are addressed in [design-spec.md § SR-036](design-spec.md) under "Revision for ARCH-REV-008": signal ownership and the temporary-path rule, the closed `PairAddressFailure` contract with a fallback and examples per source (including relay-unavailable and peer-input validation), the four-file list and the dependency edges. Everything else is unchanged.

## What to review

[design-spec.md § SR-036 · DI-27-pair](design-spec.md), with the evidence in [investigation-notes.md L49–L51](investigation-notes.md):
1. Per-address failure reasons in the answering node's `PAIR_ADDRESS_UNREACHABLE` 409 (additive field and message).
2. `refusalOf` keeps the answering node's code and addresses in `details` (additive).
3. `ComputerPairing.pair` retries only `PAIR_ADDRESS_UNREACHABLE`: 3 attempts, 2 s pause, same unconsumed grant, cancellation honored, each attempt logged with reasons. No retry for user pairing or other refusals.

Questions for the reviewer:
- Is the retry correctly owned by `ComputerPairing`, rather than by `PeerPairing` or the probe timeout?
- Does reusing the grant across 409 answers hold under concurrent requests? The grant is deleted only after a reachable address (peer-pairing.ts:252–254).
- Is the additive answer and details shape safe for older nodes in both directions and for the Mac?

## Classification and route

Small: two source files plus tests. Architectural risk: it is the shared cross-platform pairing path inside a High-risk package, so it goes to independent review per the package classification, as SR-027 did. After a Pass, the route is implementation → code review → API/E2E: node images rebuilt, RLY-02 at least five times, then RLY-03…07 and item 5.

No live execution, merge or release is authorized by this handoff.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

Route: 2026-12-14 get_handoff_rules → /architecture_reviewer (Architecture Design Complete, High-risk package).

## References
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-architecture-sr036.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-evidence-sr035.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md
