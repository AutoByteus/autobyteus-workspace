# Design Spec: autobyteus-827, five failing tests

## Solution And Approval Basis

- Current solution revision ID: `SR-003`
- Approved requirements: `requirements-doc.md` at `SR-003`: DEC-002 by the user, the rest by the Solution Designer within the direction, 2026-12-29
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (evidence IDs `INV-*` below are its rows)
- Authorities read: `references/design-principles.md`, repository `DESIGN.md`, `TESTING.md`, 2026-12-29
- Conflicts with the project's principles: none

## Current-State Read

A Team that is stopping refuses a message; once it has stopped, a message starts it again. That is intended (DEC-002). Story §5.1 marks a Task DONE on node A and lets the lead speak at once, while node B may still be stopping its Team. On a slow computer the message is refused, or it gets in before the stop.

The other four items are tests that no longer fit what they test (item 5 is already repaired on `personal`).

**No product file changes in this ticket.** SR-002's D-1 to D-3 (a message waits for the stop) are withdrawn; the numbers are not used again.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: test and probe files only.
- Architectural risk: `Low`
- Risk rationale: no product source, contract or stored shape changes.
- Escalation trigger: any need to change a product file.

## Architecture Investigation Evidence

| Source | Observation | Decision supported |
| --- | --- | --- |
| INV-14 | With a CLI that ends slowly, S19 fails on this Mac as it does on Linux: the message lands during the stop | D-4 |
| INV-25, INV-26 | The 912 rewrite and the mock removal work on current code | D-5 |
| INV-23, IMP-14 | 18, 18 and 11 findings of three kinds | D-6 |
| INV-41 to INV-44 | Only Chromium 145 lays the box out too low | D-7 |
| INV-20 | Item 5 passes | D-8 |

## Intended Change

| ID | Decision |
| --- | --- |
| D-4 | The story's S19 waits until node B's history shows the Team's end, then the lead speaks. |
| D-5 | The message-history suite takes the 912 rewrite; the two stale mocks go. |
| D-6 | The demo check leaves out one exact quoted sentence, and accepts a short screen only when it shows an activity row or Messages' own "No messages yet"; the crawl requires at least one run with messages. |
| D-7 | The message box check uses the installed Chrome by default and refuses a Chromium older than 147. |
| D-8 | Item 5: no change. |

## Change Scope (Mandatory)

- In scope: the tests of UC-003 to UC-006; the files in Target Subsystem / Folder / File Mapping.
- Derived consumers: `N/A`, no stored or shared structure changes.
- Deliberately left alone: all product source, so what a Team, an Agent and an Org do with a message while they stop; the demo's content; `agent-chat-view.ts` and `agent-chat-styles.ts` (autobyteus-930 works there); the Playwright version; three sibling probes that also default to Playwright's browser and pass; TESTING.md.
- Follow-ups: FU-001.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Path |
| --- | --- | --- |
| UC-001, UC-002 | Passing through | A message -> `TeamRunService` -> the stopping root -> its gate refuses. Unchanged |
| UC-003 | Passing through | Task DONE on A -> `DelegatedRunStateHandler` on B records the Team closed -> `stopForTaskClosure` -> `recordTeamRunTerminated`. Unchanged; the test waits for that last record |
| UC-004 to UC-007 | Passing through | Unchanged |

## Task Design Health Assessment (Mandatory)

- Change posture: test repairs. Design issue in the product: `No`. Refactor needed: `No`. Deviations and deferrals: none.

## Data, Ownership, Boundaries, Interfaces

`Not Affected`: no stored or exchanged shape, owner, import, method or pattern of the product changes. The demo's rule stays in the one support file that all demo checks use.

## Target Subsystem / Folder / File Mapping

Server paths are under `autobyteus-server-ts/`, web paths under `autobyteus-web/`.

| Path | Change | Edit |
| --- | --- | --- |
| `tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts` | Modify | D-4 |
| `../test-support/native-input-history/README.md`, `native-accepted-input-history.integration.test.ts` | Modify | D-5 |
| `components/runList/__tests__/RunListRow.agent.spec.ts`, `components/workspace/history/__tests__/AgentRunTaskRowsDisclosure.spec.ts` | Modify | D-5: only the mock of `agentRunCollaborationChildHydration` goes |
| `tests/e2e/helpers/mobile-demo-probe-support.mjs` | Modify | D-6 |
| `tests/e2e/phone/mobile-demo-crawl-probe.mjs` | Modify | D-6: some runs have messages |
| `tests/e2e/app-pages/application-chat-message-box-probe.mjs` | Modify | D-7 |

To take out again (built at SR-002), so each equals the base `f547dadce7`:
- `src/agent-team-execution/services/team-run-service.ts`, `src/agent-org-execution/container/compose-agent-org-containers.ts`
- `tests/unit/agent-collaboration/execution/services/root-restore-admission.test.ts`
- the case added to `tests/e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts`

## Legacy Removal Policy And Plan (Mandatory)

- Compatibility wrappers or fallbacks kept: `None`

| Item to remove | Why | Replaced by |
| --- | --- | --- |
| The suite's old fixture and hydration use, and its `NATIVE_INPUT_CAPTURE_DIR` output | They drive removed modules | The run's stream |
| Two mocks of a removed module | Dead: the module does not exist | Nothing |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision |
| --- | --- |
| Allow 1 px in the message box check | `Rejected`: 1 px is the fault it looks for, and where scrollbars take no width nothing else shows it |

## Concrete Examples / Shape Guidance

D-4: after `update_task`, poll node B's `memory/team_run_history_index.json` until the row of `research_team_77aa` has a `terminatedAt`, at most 30 s, failing with a sentence that names the Team. That row is the last thing the stop writes. No known difference is added.

D-6 (`mobile-demo-probe-support.mjs`):
- The one sentence is written out whole in the support file, with its source: "When you finish, or need something you can't get yourself, tell that agent using send_message_to". It is taken out of the text before the words are looked for. `can't` stays in `BAD`. If the sentence changes, the check reports it again.
- A text under 40 characters is a finding unless the page shows `[data-testid="mobile-run-activity-row"]` or `[data-testid="mobile-messages-empty"]`.
- The crawl counts runs whose Messages view shows `[data-testid="mobile-team-message-row"]` and expects at least one, so the demo cannot lose all its messages unseen.

D-7: the default is the installed Chrome, found as `mobile-demo-probe-support.mjs` finds it; `--browser-executable` and `PLAYWRIGHT_CHROME_EXECUTABLE_PATH` still come first and Playwright's browser last. After the launch the probe reads `browser.version()`; below 147 it stops with "needs Chromium 147 or newer (found …): older ones draw the box one device pixel too low at 0.91; the desktop app ships 148". The header's Prerequisites say so.

## Tests

- AC-003: story §5.1 passes with the ordinary CLI and with `probes/slow-stop-agy.sh`, **on the unchanged product**. The slow run is the proof of D-4: without it, S19 fails there (INV-14).
- D-6: plant the three faults of AC-006 once and record that each is reported; do not commit them.
- Results already recorded for items 2 to 5 stay valid; no product file they use differs from the base.
- Group Evaluation (TESTING.md) for each group the remaining files belong to.

## Change Sequence

1. Take out the product part and its tests; confirm `git diff f547dadce7 -- '*/src/*'` is empty. 2. Rebuild the server, then the story both ways. 3. Anything of items 2 to 5 not yet run.

## Risks

- The story was not run on the Linux computer; the slow CLI stands in for it (RSK-001).

## Design Walk (Mandatory)

| Walk | Result | Notes |
| --- | --- | --- |
| UC-003, slow stop | `Pass` | The end is recorded only after the manager's stop has finished (`team-run-service.ts`, `terminateTeamRunAsOwner`), so the lead's message then restores the Team and its report is refused |
| UC-001, UC-002 | `Pass` | No product change |
| UC-004 to UC-007 | `Pass` | INV-25, INV-26, INV-44, INV-20; D-6 by its planted faults |

## Guidance For Implementation

- Reproduction of S19: `ANTIGRAVITY_CLI_COMMAND=probes/slow-stop-agy.sh`.
- Item 2: apply only the `test-support/native-input-history/` part: `git apply --include='test-support/native-input-history/*' <patch>`, the Task attachment `ctx_9a110359b730__baseline-fixes-not-in-912.patch`. The patch's other parts belong to other tickets.
- Run server-starting checks through `probes/check.sh`. `pnpm build:mobile-web --demo` precedes the demo command.
- The build leaves untracked `dist/` folders and `autobyteus-web/test-results/`; do not commit them.
