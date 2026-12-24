# Handoff Summary: autobyteus-944, pair and control a node over the network you pick

## What was delivered

A node reachable over both a private network (or Your VPN) and the local network is now listed in both Found lists, each row with that network's address. The row clicked decides which network Pair and Control use.

- Control on a local-network row connects at that address. The access code now also names the node's accepted local-network addresses; a code that does not name the row's address is refused and nothing is sent.
- One-click Pair follows the address the node is controlled at: on this node's own local network it pairs there, asking first when this node does not accept that network.
- Add node accepts any address the code names and keeps an address the user typed.
- The local list keeps looking for about 5 s and shows a changed local address within about a minute.

## Classification and route

`task_size=Medium`, `architectural_risk=High`, reviewed route (architecture review ARCH-REV-002, source review CRR-001, API/E2E API-REV-001, test-code review CRR-002 Not Applicable).

## Integrated state

`origin/personal` was still `3060fe3960`, the ticket's base, at delivery. Nothing to merge, no rerun needed; the recorded results stand. Source commit `fb94197a58`.

## Verification

From the evidence, sufficient; no user check held finalization. Every acceptance criterion is directly proven (table in the release/deployment report). Final confidence 94%, under the team's 95% target: the gap is the user's own computers, operating systems and real Tailscale, which no run here reaches.

No evidence decision was needed and no risk was accepted under a `DEC-*` row.

## What the user should know

- A node controlled or paired through its local-network row is saved at its local address and reached only where that address works. There is no fallback to the private network. For a node to be reached away from home, use its private-network row.
- A saved local address does not follow the computer: after a router hands it a new one, Change address is needed.
- Both computers need this version to find each other in the local list.
- Only he can check his two computers. The two-computer journeys ran with packaged Linux apps on separate network stacks in a VM, with a stand-in for the private network. The macOS app was built but not driven; no Windows app was built or run.

## Finalization

Merged into `origin/personal` as `6d361c38d9` (ticket tip `3b9b6f9455`). No pipeline ran. Ticket worktree and branches, local and remote, are removed; the user's checkout was fast-forwarded with its uncommitted work unchanged.

## Release

None. The user's word is needed; a release is available. Release notes for it: `release-notes.md`.

## Open items

- **CR-001** (Low, passed with by source review, owner implementation): in `autobyteus-web/types/remoteAccess.ts` the doc comment of `NodeNetwork` stands above the `LocalNetworkAnswer` type. No behavior depends on it. Delivery does not edit source.
- **Follow-ups** FU-001 to FU-003 (`follow-ups.md`), none urgent, all the same on the base commit.
- **Testing guideline gap** (proposal for its owner, not edited): `TESTING.md` has no recipe for behavior that needs two computers on one network; API/E2E used a throwaway VM with network namespaces (`evidence/lab/`).

## Documents

- `docs-sync-report.md`, `release-deployment-report.md`, `delivery-revision-record.md`, `release-notes.md` in this folder.
