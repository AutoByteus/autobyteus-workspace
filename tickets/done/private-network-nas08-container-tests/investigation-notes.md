# Investigation Notes · autobyteus-107 (Task 98 Round 12) · private-network-nas08-container-tests

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests`, branch `codex/private-network-nas08-container-tests`, created right after `git fetch origin personal` from origin/personal `81bc988980ce46447d3f459b7851a5b041da470b` (Round 11's records commit).
- S = `autobyteus-server-ts`.

## Initial Request And Clarifications

- Standing user rule (2026-12-14): "for urgent you should work on the urgent first … put the urgent in the tickets". Round 11's implementer reported two tests red on the base (Round 11 FU-001). They were earlier sent as autobyteus-88 FU-004 and autobyteus-90 FU-002 and kept only as comments on autobyteus-16 (TODO, not dispatched). The Project Task Manager confirmed nobody works on them and created **autobyteus-107** (part of 98), now IN_PROGRESS. The user is told he may say no.
- Done-when as saved: "(1) The two NAS-08 tests no longer depend on the machine they run on: they pass in the build container and on an ordinary machine, with the container detection stood in by the tests. (2) The "container" state of the VPN overview still has a test of its own (existing, or one added), so the stand-in does not hide the case. (3) No src file changes behaviour; the rest of the server unit suite is unchanged by this Task. (4) Merged on origin/personal, worktree and branches cleaned up, follow-ups recorded (also: tell the Project Task Manager so that autobyteus-16 can mark the item as done)." Constraints: as 101/103/105; no rule-file change without the user's yes (so autobyteus-83 FU-014's TESTING.md idea is not part of this Task); only these two tests and the test support they use; no src behaviour change.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | The two failing tests: `tests/unit/private-network/private-network-resolver.test.ts:65` ("NAS-08 the private network's overview is the owner's…") and `:76` ("NAS-08 REQ-017 joined…"). Both expect `vpn: NOT_ROUTED` (`:16`, `{ state: "notRouted", vpns: [], inUse: null, previous: null }`). | Read |
| E2 | Cause: `composePrivateNetwork` (src/compositions/private-network-composition.ts:136) gives `PrivateNetworkRole` the real `runsInContainer` from `src/server-addressing/runs-in-container.ts`, which returns `fs.existsSync("/.dockerenv")` (cached per process). `PrivateNetworkRole.vpnOverview()` (private-network-role.ts:229) returns `overview("container")` first when it says so. `/.dockerenv` exists in this container (`ls -la /.dockerenv`), so the two tests read `container`. Round 11 recorded 6 of 6 passing with the marker hidden (Task 107 comment). | Read, `ls` |
| E3 | The other tests in the same file do not depend on the container state: :28 (switches, spies `visibility`), :47 (Found, spies `found.list`), :100 (C-5, spies `role.vpnOverview`), :123 (NAS-65, removal). | Read |
| E4 | The "container" state has its own test: `tests/unit/private-network/private-network-role.test.ts:93–95` ("the card's VPN state, in the rule order container → …"), constructing `PrivateNetworkRole` with `runsInContainer: () => true` and asserting `{ state: "container", vpns: [], inUse: null, previous: null }`. Done-when (2) is met by this existing test. | Read |
| E5 | Other test files import `runs-in-container.js` (tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts:26, tests/integration/api/server-lifecycle/studio-server-http-contract.integration.test.ts:22); they are not unit tests and are out of scope. | `git grep` |
| E6 | The unit suite runs with `pnpm test:unit` (`vitest run tests/unit …`); vitest's `vi.mock` of a module is per test file, so a stand-in in the resolver test file affects no other file. | package.json:25; vitest semantics |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- None material: a test-only change in one file.

## Requirement Implications

- Stand in `runsInContainer` (returning false) for the resolver test file; no src change; no new container case needed (E4).

## Notes For Architecture Design

- Module stand-in with `vi.mock` at the top of the file, so the composition's real wiring stays under test except for the one machine fact.
