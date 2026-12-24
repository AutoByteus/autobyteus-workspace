# Handoff: architecture review, round 6 — autobyteus-945, SR-013

**Outcome:** Architecture Design Complete. `task_size=Large`, `architectural_risk=High`. Answers ARCH-REV-005: both findings accepted. The changes: the commit "design answers ARCH-REV-005" on the branch.

| Finding | Answer | Where |
| --- | --- | --- |
| AR-017 | In `nat` the panel selects `vpn` after every load, ready or not; the block has the VPN's name as heading and label; two cases | `design-spec.md`, "Phone Setup on a Windows computer"; Design Walk |
| AR-018 | 1: D-13, DEC-012. 2: the guide's row. 3: `docs/remote_access.md` in the web app's file mapping. 4: "Phone Setup on a Windows computer". 5: C5 `host()` | as named |

**Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`. Finalization target: `personal`. Ticket folder: `tickets/in-progress/autobyteus-945-vpn-server/`. Extensions: `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-945-vpn-server`. Program: `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server`.

**The gap (API/E2E):** the Windows app's node runs in WSL. Other devices usually can't reach it, so a VPN started there would look fine and no device could connect. No document mentioned it.

**The answer (DEC-012, D-13):**
1. `host()` gains `inWindowsApp`. The program answers `canStart: false` and refuses `start` with `CANNOT_START`. The page shows one sentence in place of Start; Join and the cloud link stay.
2. Phone Setup on a Windows computer shows the VPN's setup above the WSL card, because a phone on the VPN does reach a joined Windows computer.

**Where:** `requirements-doc.md` UC-002, REQ-017, AC-001, AC-014, DEC-012; `data-contract.md` C5 `host()`, C8 `page`, `start` and "In the Windows app"; `design-spec.md` D-13, "Phone Setup on a Windows computer", Design Walk; `investigation-notes.md`, Windows.

**Approval:** by the Solution Designer within the user's direction; the user is told and can reverse it.

**Not proven:** no run on a real Windows PC. Joining needs outgoing connections only.

**After a Pass:** the implementation engineer builds it, with the owner's guide; then code review of the change, then API/E2E.

**Limits that hold for every role:** nothing on the user's computers, router, DNS or phone changes without his yes; the VPN on the friend's computer keeps working; none of his domains, addresses or accounts in the repository.
