# Investigation Notes · autobyteus-142 · node-access-e2e-container-host

## Investigation Meta

- Date: 2026-12-20 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/node-access-e2e-container-host`, branch `codex/node-access-e2e-container-host`, created right after `git fetch origin personal` from origin/personal `1b4121f8d3233d59e9ac5a3583717741a30ada62`. S = `autobyteus-server-ts`.
- The measuring host is a container (`/.dockerenv` exists). No computer (non-container) host is available to this team.
- Authorities: solution-designer SKILL.md, ticket-scope.md, `DESIGN.md` (rule 11), `TESTING.md`, the node access model `S/docs/design/node_access_model.md` (NA-3, NA-4).

## Initial Request And Clarifications

- **Task autobyteus-142** (own Task, not part of 98), IN_PROGRESS, delegated by /project_task_manager 2026-12-20 (text pasted; I cannot read the Task). Origin: Round 31 (autobyteus-141) FU-001 (urgent) and FU-002; first seen by autobyteus-47 (CANCELLED 2026-12-04: the gate is not broken) and parked as autobyteus-16 FU-011, now moved here. Copy of the Round 31 follow-ups: `evidence/r31-follow-ups-FU-001-002.md`.
- **Direction:** make the suite pass on a container host and on a computer without weakening what it asserts; NA-4's container case stays covered by a test; correct the doc comment. **Constraints:** test setup and one doc comment only; no change to the admission rule or to NA-4 (that would be a security design change: stop and tell the Project Task Manager); rule files only with the user's yes. **Done when:** merged on personal; the suite green on a container host and on a computer, or the recorded reason if only one is available; typecheck at baseline; related unit and integration tests green; cleaned up; follow-ups recorded.
- **User's standing word (2026-12-15):** a defect found is fixed along the way.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | **The failure.** `S/tests/e2e/node-access/node-access-model.e2e.test.ts` on a container host: NAS-07/NAS-11 (`:302`, a request from `203.0.113.9` expects 403 `NODE_NETWORK_REFUSED`, gets 200) and NAS-29 (`:492–497`, that refusal's log line missing) fail; 21 others pass. Also in the clean environment the suite's header prescribes. Same on origin/personal `4452aedf72` (Round 31 SD-01). | run (Round 31 SD-01) |
| E2 | **The cause.** By NA-4 (`S/docs/design/node_access_model.md:118`) a node in a container admits every arrival: `S/src/node-access/services/network-admission.ts:111` `return snapshot.runsInContainer;`, the fact read by `S/src/remote-access/services/node-network-service.ts:176–178` (`readAdmissionFacts`) from `S/src/server-addressing/runs-in-container.ts` (`fs.existsSync("/.dockerenv")`). The suite starts the real studio server in its process (`startStudioE2eRuntimeServer`, `S/tests/e2e/helpers/studio-runtime-test-server.ts`), so its node reads the host's `/.dockerenv`. The suite's subject is NA-3 (its header: "203.0.113.9 (a café Wi-Fi) is not" admitted), a node on a computer. | Read |
| E3 | **Readers of the fact** (`runsInContainer()`): `node-network-service.ts:121, 170, 177` (network facts, Tailscale serve status, admission facts), `compositions/node-access-composition.ts:37` (the access code's reachable address), `compositions/extensions-composition.ts:59` (extension availability), `compositions/private-network-composition.ts:136` (the private-network role), `remote-collaboration/settings/peer-directory.ts:26` (the loopback peer-address hint). | grep |
| E4 | **Precedent for pinning the fact in a test:** `S/tests/unit/private-network/private-network-resolver.test.ts:17` `vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));`. No architecture test restricts `vi.mock` in e2e suites. | grep |
| E5 | **NA-4 stays covered without this suite:** `S/tests/unit/node-access/network-admission.test.ts:78–81` "NA-4 admits every arrival in a container (the published port decides)"; `S/tests/integration/api/server-lifecycle/studio-server-http-contract.integration.test.ts:121–130` asserts 200 for a not-admitted network when `runsInContainer()` (the container branch, run on this team's hosts) and 403 `NODE_NETWORK_REFUSED` otherwise. | Read |
| E6 | **Trial** (evidence/SD-01-trial.log; reverted after measuring): the suite with that one `vi.mock` line (plus a comment) passes 23/23 on this container host in the clean environment; with the inherited environment, the suite, the NA-4 unit test, the HTTP-contract integration test and the private-network resolver test pass 44/44 (4 files); typecheck at baseline (production 0; tests 845 in 274). | run (SD-01) |
| E7 | **Mutation check** (SD-01): with the trial and `network-admission.ts:111` changed to `return true` (admit every network), the suite fails NAS-07/NAS-11 and NAS-29 (2 failed, 21 passed); restored after. On a container host the suite now detects a refusal regression, which it could not before. | run (SD-01) |
| E8 | **On a computer** the fact is already `false` (no `/.dockerenv`), so pinning it to `false` gives the node under test the same fact it reads there: the suite's behaviour on a computer is unchanged (it was green there, autobyteus-47). No computer host is available to this team to run it (Done-when's recorded reason). | Read, reasoning |
| E9 | **The doc comment** (`S/src/server-addressing/runs-in-container.ts:5–8`): "It decides only the loopback hint, never a request." False since NA-4's admission reads it (E2), and it shapes the readers of E3. | Read |
| E10 | **No rule file and no build input** is touched: a test file and a comment in a source file. DESIGN.md rule 12 not triggered. | — |

## Persisted Data And State Facts

- Nothing stored changes.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-trial.log` | Trial diff, runs (clean and inherited environment), typecheck, mutation check | Evidence only |
| `evidence/r31-follow-ups-FU-001-002.md` | The originating follow-ups (copy) | Evidence only |

## Assumptions, Unknowns And Risks

- A computer host run is not available (E8); the reasoning stands in for it, as Done-when allows.

## Notes For Architecture Design

- A test that reads a host fact its subject does not depend on. Pin the fact in the test, as an existing unit test does (E4); production code and the contract do not change.
