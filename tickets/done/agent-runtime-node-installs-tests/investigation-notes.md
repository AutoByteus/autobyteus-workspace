# Investigation Notes · autobyteus-108 (Task 98 Round 13) · agent-runtime-node-installs-tests

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests`, branch `codex/agent-runtime-node-installs-tests`, created right after `git fetch origin personal` from origin/personal `e6a31694c938ad2eb11b6416fc85313342c0f71c` (Round 12's records commit).
- S = `autobyteus-server-ts`.

## Initial Request And Clarifications

- Standing user rule "urgent first": Round 12's implementer found 21 base-red cases in the server unit suite (Round 12 FU-001); the Project Task Manager split them into autobyteus-108…112 (part of 98, one at a time after 107). The user was told on 2026-12-14 and has not said no.
- **autobyteus-108**, IN_PROGRESS. Done-when as saved: "(1) The tests no longer depend on the machine they run on: they pass in the build container and on an ordinary machine, with the machine fact (the installed image copies) stood in by the tests. (2) The real case keeps a test of its own (the behaviour the stand-in replaces is still tested, by an existing or an added test). (3) No src file changes behaviour. (4) Merged on origin/personal, worktree and branches cleaned up, follow-ups recorded, and the Project Task Manager told so that autobyteus-16 can be updated." Constraints: as 107/105/103; only agent-runtime-node-installs.test.ts and the test support it uses; no src behaviour change; no rule-file change without the user's yes; no publish, version or tag; no node touched. Facts as saved: 14 of its 26 tests fail on the base in the isolated container; in no earlier follow-up and not in autobyteus-16.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | 14 of 26 cases in `tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts` fail here at the base; the state they read contains `codex 0.177.3` and `grok 1.0.106` with `source: "image"`, which no case created. | Run (evidence/SD-01) |
| E2 | Cause: the harness `tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts:78` sets `startPath: [imageBin, "/usr/bin", "/bin"]`. `AgentRuntimeNodeInstalls.open()` (src …/agent-runtime-node-installs.ts:96) records every agent runtime found on `startPath` as an image copy (`findCommandOnPath`). This machine is an AutoByteus image: `/usr/bin/codex`, `/usr/bin/claude`, `/usr/bin/grok`, `/bin/codex`, `/bin/grok` exist. So the real machine's runtimes enter the test's state. On a machine without them the cases pass. | Read, `ls -l` |
| E3 | `startPath` is used only for that lookup (`git grep startPath -- src`: agent-runtime-node-installs.ts:32, :96; prepare-agent-runtime-node-installs.ts:18–32 sets it from `process.env.PATH` in production). The fake programs and the fake Node use absolute `/bin/sh`, so the harness needs no system folder on `startPath`. | `git grep`, Read |
| E4 | The behaviour the stand-in replaces (finding image copies on a real, multi-folder PATH) keeps its tests: `node-installs-files.test.ts:~85–96` tests `findCommandOnPath` directly (first executable match across several folders, the store's `bin` excluded, relative folders and non-executable files skipped); `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (gated `RUN_NODE_INSTALLS_CONTAINER_E2E=1`) runs a real image node with its real image copies; `agent-runtime-node-policy.test.ts:51–55` covers the production PATH order (store `bin` first). | Read |
| E5 | **Feasibility measured**: with the harness's `startPath = [imageBin, <root>/system-bin]` (an empty test-owned folder in place of `/usr/bin` and `/bin`), the file passes 26/26 here; `node-installs-files.test.ts` (which imports only `fakeNodeTarball` and `script` from the fixtures) passes 12/12, as at the base. Fixtures file restored afterwards. | Run (evidence/SD-01) |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- None material: test support only.

## Requirement Implications

- Replace the real system folders on the harness's start PATH with a test-owned empty folder.

## Notes For Architecture Design

- Keep a second folder on the PATH (test-owned) so the harness keeps the multi-folder shape of a real PATH.
