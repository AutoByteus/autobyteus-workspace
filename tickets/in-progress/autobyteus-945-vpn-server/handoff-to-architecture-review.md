# Handoff: architecture review, round 5 — autobyteus-945, SR-012

**Outcome:** Architecture Design Complete. `task_size=Large`, `architectural_risk=High`. A small addition to the design you passed (ARCH-REV-004 on SR-009). Everything else is built and passed code review (CRR-004); API/E2E is running.

**Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`. Finalization target: `personal`. Ticket folder: `tickets/in-progress/autobyteus-945-vpn-server/`. Extensions: `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-945-vpn-server`. Program: `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server`.

**The gap (API/E2E):** the Windows app's node runs in WSL. Other devices usually can't reach it, so a VPN started there would look fine and no device could connect. No document mentioned it.

**The answer (DEC-012, D-13):**
1. `host()` gains `inWindowsApp`. The program answers `canStart: false` and refuses `start` with `CANNOT_START`. The page shows one sentence in place of Start; Join and the cloud link stay.
2. Phone Setup on a Windows computer shows the VPN's setup above the WSL card, because a phone on the VPN does reach a joined Windows computer.

**Where:** `requirements-doc.md` UC-002, REQ-017, AC-001, AC-014, DEC-012; `data-contract.md` C5 `host()`, C8 `page`, `start` and "In the Windows app"; `design-spec.md` D-13, "Phone Setup on a Windows computer", Design Walk; `investigation-notes.md`, Windows.

**Approval:** by the Solution Designer within the user's direction; the user is told and can reverse it.

**Look hardest at:** point 2 (does anything else in the app take the WSL card's place for granted?), and whether any other way to start or show the VPN misses `canStart`.

**Not proven:** no run on a real Windows PC. Joining needs outgoing connections only.

**After a Pass:** the implementation engineer builds it, with the owner's guide; then code review of the change, then API/E2E.

**Limits that hold for every role:** nothing on the user's computers, router, DNS or phone changes without his yes; the VPN on the friend's computer keeps working; none of his domains, addresses or accounts in the repository.
