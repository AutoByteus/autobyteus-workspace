# Solution Handoff

- Package: `autobyteus-944-pair-over-local-network` (Task autobyteus-944, delegated by `/project_task_manager` for the user)
- Result: `Architecture Design Complete`, SR-003 (answers ARCH-REV-001). `task_size=Medium`, `architectural_risk=High` (the access code carries owner access and is read by node, app, CLI and launcher; the route of peer pairing changes)
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network`, branch `codex/autobyteus-944-pair-over-local-network`, base and finalization target `origin/personal` (base `3060fe3960`). Nothing committed yet: this folder and Case 64 in `docs/design-cases.md`
- Approval: requirements SR-003 approved by the Solution Designer within the direction, user informed 2026-12-24. No decision waits for the user

## Request

The user keeps Tailscale on for his phone and wants to pair his two computers over their local network. His decision: "It should show on both. So it depends on me which one I want to use. Basically, which one I want to click."

## What the design does

1. A node found on both networks is in both lists, each with that network's address.
2. An access code also names the node's local addresses. Control on the local row connects there, and is refused when the code does not name that address.
3. One-click Pair goes over the local network when the entry's address is on this node's own network; the node itself says so, and whether connections from there are accepted. The way back prefers the same network.
4. The local list keeps asking for about 5 s: one 1.5 s look missed about 3 in 10 nodes on Wi-Fi.
5. One pair request per node: a click in the other row withdraws the first.
6. A node announces the local addresses it has now, also after they change.

## Look at first

- The access code's `otherAddresses` and the rule that the setup code goes only to a named address (Data Contract, DEC-002).
- `NetworkAdmission.localNetworkOf`, and the one question for all one-click controls (DS-004; AR-001, AR-003, AR-004).
- The TXT `addresses` field (DS-007, AR-005) and DEC-007 (AR-006).
- The local address first, others kept as fallback (DEC-004).

## Constraints

- No release without the user's word.
- His screenshot, addresses, account and machine names stay out of the repository.
- His nodes are not changed; no test announces the real service type on his network.

## Open risks

R-2 and R-3 in the investigation notes; none needs action. Follow-ups: none.

## Route

`/architecture_reviewer` (architectural risk High). Expected: architecture review round 2, then implementation.
