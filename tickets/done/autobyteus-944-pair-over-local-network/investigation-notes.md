# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-944-pair-over-local-network`
- Request: Task autobyteus-944
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network`
- Repository mode: Git; branch `codex/autobyteus-944-pair-over-local-network`
- Resolved base: `origin/personal` at `3060fe3960`
- Finalization target: `origin/personal`
- Bootstrap result: worktree and branch recreated from the base on 2026-12-24 (an earlier team had removed its empty one)
- Current solution revision ID: SR-003
- Authorities read (2026-12-24): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`, `reality-check.md`, `design-principles.md`; the project's `DESIGN.md`, `TESTING.md` (layers, path choice, catalog)
- Investigation status: complete

## Initial Request And Clarifications

- The user, condensed: the Linux computer is on Tailscale and shows on the private network, not on the local one. Tailscale is on for his phone; for pairing he wants the local address.
- His decision (2026-12-24): "It could happen in both. It should show on both. So it depends on me which one I want to use. Basically, which one I want to click."
- An earlier team left three leads in the Task's comments. Each was read or measured again here.

## Findings

Paths are under `autobyteus-server-ts/src` (S) or `autobyteus-web` (W). Established: Read = from the code, Measured = run here.

| ID | Finding | Evidence | Established |
| --- | --- | --- | --- |
| F-1 | The node announces itself on the local network and is found there. Two places then drop it because it is on the private list | S `private-network/found-nodes.ts` `list()` (`onPrivate`); W `stores/privateNetworkNodesStore.ts` `localShown`. The announcement was seen with one local IPv4 address and the node's port | Read, Measured |
| F-2 | Pair phases and requests on the page are keyed by node ID, so two rows of one node would share one state. The asked node keeps one request per asking node | W `privateNetworkNodesStore.ts` `phases`, `requestOf`; S `remote-collaboration/pairing/peer-pairing.ts` L331 | Read |
| F-3 | An access code names one address, the private one first. Control uses that address whatever row it came from. Add node accepts only that address. "Join first" is judged by the code's address, although a "Needs connecting" row exchanges the code at the row's own address | S `compositions/node-access-composition.ts` `reachableAddressFor`; W `composables/useAddWithAccessCode.ts`, `components/settings/nodes/{AddNodePanel,NodeAccessNotice}.vue`. The Docker launcher formats its own code from the socket's parts (`scripts/public/docker/autobyteus-docker.d/bash/commands.sh` L163) | Read |
| F-4 | One-click Pair goes over the private network whenever both nodes are on it, whatever address the node is controlled at. This was the fix PC-F2; its failing case was a node controlled at its private address | W `services/nodeCollaboration/nodeCollaborationConnector.ts` `perform('pair')`, `utils/privateNetworkMachines.ts`; `tickets/done/autobyteus-661-private-network/poc-report.md` check 6 and PC-F2 | Read |
| F-5 | For a pair by address, the asking node offers its addresses in the operating system's interface order; the asked node keeps the first that answers. With a Tailscale interface listed first, the way back would use Tailscale | S `remote-collaboration/remote-collaboration-services.ts` `ownAddresses`, `server-addressing/server-address-candidate-service.ts`, `peer-pairing.ts` `receivePair` | Read |
| F-6 | The first look sends one question and waits 1.5 s. On the user's Wi-Fi, answers are often lost. The result also waits for the private network and the other way round (one query) | S `private-network/local-network-browser.ts`; measurements below | Read, Measured |
| F-7 | An access code with an extra `otherAddresses` field is read by today's web and server readers (the field is ignored). Length 223 characters without, 273 with one address, 301 with two | Both reader files run with Node's type stripping | Measured |
| F-8 | The local list already offers Pair and Control on every row | W `components/settings/nodes/LocalNetworkFoundCard.vue` | Read |
| F-9 | "Accepts its local network" has two sources: the owner's stored answer and `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`. `NetworkAdmission.acceptsNetworkOf` answers for both; `reachableAddressFor` reads only the stored one and picks the first private-range interface, which can be a container bridge | S `node-access/services/network-admission.ts` L108-121; `docs/design-cases.md` Case 62; `network-interface-classifier.ts` leaves bridges out | Read |
| F-11 | A node keeps announcing the address it had when it published: the announcer's key is name, port and node ID, and `bonjour-service` 1.4.4 builds the address records once. The library's browser replaces a known service only when its name, host, port or TXT record changes. It announces every interface address with a hardware address, container bridges included | S `private-network/local-network-announcer.ts` `sync`; library `service.js`, `browser.js`; `evidence/arch-review-announced-address.cjs` | Read, Measured (by the architecture reviewer) |
| F-12 | One-click Pair is started by Pair, Pair again (own node) and the row's fix button (`finish` through the plan dialog, also Try again) | W `NodeRow.vue` `pairRow`, `pairAgainRow`, `runFix`; `stores/nodeChangeDialogStore.ts` | Read |
| F-13 | Admission holds what "is this address on my local network, and is it accepted" needs: each local subnet is kept with this computer's own address in it, and `matches` decides for a client address | S `network-admission.ts` | Read |
| F-10 | `AccessCodeService.create(address)`'s argument and `checkAccessCode`'s `listedNodeIds`/`alreadyListed` have no production caller | Search of both packages: only tests | Read |

## Measurements

Read-only browsing for `_autobyteus._tcp` from one computer on the user's Wi-Fi, two visible nodes (N1, N2), each run a new browser.

| Schedule | Runs | N1 found | N2 found |
| --- | --- | --- | --- |
| Today: one question, 1.5 s | 20 | 14 | 14 |
| Questions at 0, 1 and 3 s, 5 s in all | 20 | 19 | 20 |
| A question every 0.8 s, 4.8 s in all | 60 | 60 | 59 |
| A question every 1 s, 5 s in all | 60 | 60 | 59 |

With a question every second, N1 was first listed in look 1: 44, look 2: 8, look 3: 4, look 4: 2, look 5: 2. The misses are lost multicast answers, not a slow node: a plain HTTP request to N1's local address answered in 0.1 s.

Temporary diagnostics: small probe scripts outside the repository, removed after this round. Nothing was changed on either node.

## Persisted Data And State Facts

None affected. An access code lives 30 minutes and is not stored. Peer records already hold an address with or without a machine.

## Structural Surfaces

- Access code format: written by S `node-access/domain/access-code.ts` (service, CLI, kept computers) and by the Docker launcher; read by W `utils/accessCode.ts` and S `readAccessCode`.
- Local control socket's `access-code` answer: read by the CLI and the Docker launcher.
- GraphQL `foundNodes`: read by W `privateNetworkNodesStore`, `ownVpnStore`; server test helper; `demo/graphql/unreachable-operations.json`; the phone-surface test's list of closed operations.
- Pairing messages: unchanged shape; only the order of `addresses` changes.

## Test Environment Facts

- `autobyteus-server-ts/tests/e2e/helpers/private-network-test-network.ts` starts two built servers on a stand-in private network with recording relays. The nodes listen on 127.0.0.1 only; reaching them at a local address needs `--host 0.0.0.0` as an option.
- `autobyteus-web/tests/integration/remote-collaboration/private-network-one-click-pair.integration.test.ts` runs the app's connector against it (loopback address).
- A connection from a computer to its own local address counts as this computer (`network-admission.ts` `matches`), so these tests do not prove admission of another computer; the existing admission tests do.
- `tests/integration/private-network/local-network-mdns.integration.test.ts` runs real multicast with a test-only type.

## Supplemental Artifact Inventory

None.

## Risks And Unknowns

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| R-1 | Risk | Closed in SR-003: a node announces only IPv4 local addresses; admission accepts no local IPv6 network, so an IPv6 row never worked | - | Closed |
| R-3 | Risk | The window's node is in another home whose network uses the same numbers as the entry's. One-click Pair then tries the local address and fails with the address named | Rare; nothing is saved. Adding the node at its private address pairs it | Accepted |
| R-2 | Risk | Wi-Fi that blocks multicast shows nothing | Pair by address, as the empty text says | Non-goal |
