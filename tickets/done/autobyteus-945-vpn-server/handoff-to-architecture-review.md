# Handoff: architecture review, round 8 — autobyteus-945, SR-015

**Outcome:** Architecture Design Complete. `task_size=Large`, `architectural_risk=High`. Answers ARCH-REV-007: AR-019 accepted. The changes: the commit "try the old address at the present port" on the branch.

**Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`. Finalization target: `personal`. Ticket folder: `tickets/in-progress/autobyteus-945-vpn-server/`. Extensions: `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-945-vpn-server`. Program: `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server`.

| Point | Answer | Where |
| --- | --- | --- |
| AR-019, order to try | `address`, `localAddress`, the last answered address, all at the present port; then `lastAnswered` with its own port | `data-contract.md`, C1, a member's file |
| AR-019, when written | at every answer over a public address, before a new one is taken; not over the local address | the same |
| AR-019, walk and test | wrong name and new port in one Save; the test drops packets as a home router does | Design Walk; AC-016 |
| Suggestion: fallback name | the launcher's node name, also for `localhost` | D-16; Launcher |
| Suggestion: macOS after an update | tried once before the release; in the owner's guide | Risks |

**Proven and not:** the added try is measured by your probe (`evidence/ARCH-REV-007-probes.txt`). Nothing of SR-014 and SR-015 is built yet.

**After a Pass:** the implementation engineer builds this with the two bugs, then one code review round, then API/E2E again.

**Limits that hold for every role:** nothing on the user's computers, router, DNS or phone changes without his yes; the VPN on the friend's computer keeps working; none of his domains, addresses or accounts in the repository.
