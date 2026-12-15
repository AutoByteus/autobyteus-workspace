# Investigation Notes · autobyteus-124 (Task 98 Round 24) · launch-signed-out-detail

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/launch-signed-out-detail`, branch `codex/launch-signed-out-detail`, created right after `git fetch origin personal` from origin/personal `f1128b47c524637d0e5337e44f4899bb0e3aea0d` (includes Round 23, autobyteus-122).
- S = `autobyteus-server-ts`.
- Authorities read (this conversation, 2026-12-15): solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md (whole), repository `DESIGN.md` (whole). Precedents: Rounds 21–23 (`tickets/done/launch-unusable-reason-owner/`, `tickets/done/collaboration-org-definition-type/`, `tickets/done/run-lifecycle-event-subject/`).

## Initial Request And Clarifications

- **User:** "Yesss let's only work on dependency ticket let's continue with the next round" (2026-12-15). Standing rule: I choose each round, one cut at a time. I proposed this cut to the Project Task Manager after autobyteus-122 was delivered.
- **Task autobyteus-124** (part of 98), IN_PROGRESS, depends on 122. My run cannot read part Tasks; the text is as the Project Task Manager pasted it (2026-12-15).
- **DIRECTION, as saved:** "The same approach as 106, 114, 115, 116, 121, 122, with one move. Your change is an idea for the worker to check; the worker verifies and decides the exact shape: `runtimeSignedOutDetail` moves, unchanged, into launch-usability-check.ts as a module-private const, and the import is removed. `runtimeNotSignedInText`, the code constant and `RuntimeNotSignedInStartError` stay in agent-execution. `LaunchUsabilityResult` and `invalidModelMessage` lose their `export` (unused outside), as in Rounds 22 and 23. The sentence must not change by one character (tests pin it, clients show it). Re-measure on the newest base."
- **CONSTRAINTS, as saved:** standing rules for 98 (architecture and code review, then finalization without asking, no release); re-fetch before the merge and tell the Project Task Manager the merge commit; no rule-file change without the user's yes on the exact wording; no publish, version or tag; no node touched; nothing against the user's node or real data; bounded testing; nobody pauses without the founder's permission; do not disturb `codex/user-file-stale-etag` or its worktree; autobyteus-117 and autobyteus-123 stay parked.
- **DONE WHEN, as saved:**
  1. launch-preferences/ no longer imports agent-execution/ (type imports included); the cycle check shows agent-execution <-> launch-preferences removed at depth 1 with 0 new pairs; depths 2 and 3 as they are unless a measured change is reported with its cause; the file-level cyclic group is not enlarged.
  2. Behaviour unchanged: a signed-out runtime's launch verdict carries exactly the same detail sentence for every runtime kind (existing tests pin Antigravity CLI and Codex App Server; a direct check for the rest if none pins it); the run-time signed-out text and start error unchanged; the emitted JavaScript differs only by the moved statement and the dropped `export`s; declaration emit has no errors.
  3. Server typecheck at its baseline; the affected suites pass.
  4. Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded, the Project Task Manager told the merge commit.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | launch-preferences' only import of agent-execution is `S/src/launch-preferences/launch-usability-check.ts:16` `import { runtimeSignedOutDetail } from "../agent-execution/domain/runtime-not-signed-in-error.js"`, used once, at :229 (the `signed_out` verdict in `runtimeVerdict`, :225–233). The ranking scan (statement regex over the folder, multi-line imports included) finds only this line. | grep, scan |
| E2 | `runtimeSignedOutDetail` (`S/src/agent-execution/domain/runtime-not-signed-in-error.ts:21–29`, the declaration at :26) is documented as "The launch check's detail for a signed-out runtime, before a run exists (SR-004, DEC-010)"; added by e59cd3e6b5 (autobyteus-22 SR-004). Its only user in the repository is launch-usability-check.ts:229 (`git grep -w`, outside `tickets/`). It needs `agentRuntimeName` and `RuntimeKind`, both already imported by the launch check (:2, :15). | git grep, git log, Read |
| E3 | The rest of the error file stays where its users are: `RUNTIME_NOT_SIGNED_IN` (11 other server files), `runtimeNotSignedInText` (2; the run-time text), `RuntimeNotSignedInStartError` (6; the start error), all in agent-execution's backends and tests. Its imports (`agentRuntimeName`, `RuntimeKind`, `AgentCreationError`) remain used after the move. | git grep (SD-01) |
| E4 | The other direction is the main line: `S/src/agent-execution/runtime/process-run-supervisor.ts:83` builds `LaunchUsabilityCheck`. | grep |
| E5 | **The two texts are separate facts** (requirement-change test, design principle 10): the run-time text ("…isn't signed in on the node this agent runs on. Sign in to … for that node.") and the launch detail ("…isn't signed in on the node the agent would run on (sign in to … for that node).") are two sentences for two situations, a run and a launch before a run exists, decided apart (autobyteus-22 DEC-010; the doc comment says the launch detail's parentheses exist because its frames strip the period). A change to one situation's wording (e.g. the launch frames stop stripping the period) touches only one. The one shared part is the hint "Settings → Agent Runtimes", a UI location. Corrected by ARCH-REV-001 AR-001: of the 4 server src files that contain it, 3 have it only in comments (`api/graphql/types/agent-runtimes.ts:164`, `compositions/agent-runtime-status-composition.ts:36`, `compositions/studio-process-resources.ts:55`); its only user-facing server copies are these two sentences (`runtime-not-signed-in-error.ts:18, :28`). Its other user-facing copies are in the web localization (`autobyteus-web/localization/messages/en/applications.ts:172`, `updateNotifications.ts:106`). The location is one unowned UI fact; this change keeps it as it is (two copies stay two copies) and FU-001 records it. The two sentences themselves stay separate owners (the reviewer confirmed the requirement-change verdict). | Read, git grep |
| E6 | **Measured on this base** (evidence/SD-01-measure.log; throwaway worktree on `f1128b47c5`, removed): `check.mjs --ticket` → depth 1 84→83, only `agent-execution <-> launch-preferences` gone; depths 2/3 224/258; 0 new pairs; review **no finding**. | Run |
| E7 | Typecheck production 0, tests 848 in 275 files = baseline, PASS (with the move, and again with the two `export`s dropped). Declaration emit (`tsc -p tsconfig.build.json --declaration --emitDeclarationOnly`) with the export drops: 0 errors. | Run (SD-01) |
| E8 | **Emitted JavaScript** (`ts.transpileModule`, comments removed): the error file's output equals the base output with exactly the moved statement removed (1,093 → 847 bytes); the launch check's output, minus the moved (unexported) function, equals the base output minus the import (9,065 → 9,205 bytes); the moved function's text is identical apart from `export`. The two dropped `export`s change only the `export` keyword of `invalidModelMessage` (the type is erased). | Run (SD-01) |
| E9 | **Tests on this base:** the SD-01 run used the narrow set (11 files: 10 passed, 126 tests; 1 skipped by its own gate). The Project Task Manager's broader grep (the three file names, `LaunchUsabilityCheck`, or the phrase "isn't signed in on the node") finds **19** test files (list in design-spec, Change Sequence); of the four e2e files among them, three are gated and skip without their gates; `grok-build-runtime-replay.e2e.test.ts` has no gate and runs (it passes; ARCH-REV-001 AR-001). | Run, grep |
| E10 | **What pins the sentence:** `S/tests/unit/launch-preferences/launch-usability-check.test.ts:69` (Antigravity CLI, availability path, :71–92) and `:105` (Codex App Server, the node's facts path, :94–106); also `collaborator-launch-resolver-model-routing.test.ts:99` (Antigravity CLI) and `remote-delegation-receiver.test.ts:217` (Codex App Server). **Not pinned:** Claude Agent SDK, Grok Build, DeepSeek Harness. A prototype literal-table case over the five external runtimes, through the node's facts path, passes on the base files; changing one character of one sentence makes it fail (evidence/SD-02-test-prototype.log). | grep, Run |
| E11 | **Which runtimes can be signed out:** the node's facts collect `signedOutRuntimes` only for external runtimes (`S/src/available-agent-runtimes/available-agent-runtimes-service.ts:224–235`, `readExternalRuntime`; AutoByteus is read separately and never added); the availability path marks `signedOut` for Antigravity CLI (`runtime-availability-service.ts:117`). The external kinds are Claude Agent SDK, Codex App Server, Antigravity CLI, Grok Build, DeepSeek Harness (`runtime-kind-enum.ts:11–17`). AutoByteus has no sign-in, so "every runtime kind" in the Task means these five. Their names: `autobyteus-agent-presentation-contracts/src/agent-runtime-names.ts:5–12`. | Read |
| E12 | **Whole-file dead-code check** of both touched files (every export and import; `git grep -w` over S/src and S/tests, frozen copies excluded, and the repository outside `tickets/`): in launch-usability-check.ts, `LaunchUsabilityResult` (:41, used :137) and `invalidModelMessage` (:70, used :198, :218) are exported and imported nowhere; `LaunchUsabilityContext`, `LaunchVerdict`, `InheritedLaunchVerdict`, `LaunchModelCheckError`, `exhaustedDetail`, `formatBlockTime`, `blockedDetail`, `reportedModel`, `LaunchUsabilityCheck` have importers (counts in SD-01). The error file's three remaining exports are live (E3). | git grep (SD-01) |
| E13 | Docs: `S/docs/modules/agent_execution.md:893` names `runtime-not-signed-in-error.ts` for the run-time text, which stays there; no doc names `runtimeSignedOutDetail`. `S/docs/modules/model_routing.md:87` names the launch check for "Can run now", still true. | git grep |

## Persisted Data And State Facts

- Nothing stored changes. The detail sentence crosses to clients (delegation refusals, collaborator add, launch notes) and stays character-identical (E8, E10).

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Candidate diff, cycle check, typecheck, tests, emitted-JS comparison, whole-file export check, export drops with declaration emit | Evidence only |
| `evidence/SD-02-test-prototype.log` | REQ-003's literal-table case on the base files (passes) and with one character changed (fails) | Evidence only |

## Assumptions, Unknowns And Risks

- None. The function moves unchanged (E8); every sentence the five runtimes produce is pinned after REQ-003.

## Requirement Implications

- Two modified source files; one test case added to the launch check's tests (E10, E11).

## Notes For Architecture Design

- A piece in the wrong module (design principle 11): the launch check's own detail text lives in agent-execution's error file. Moving it to its only user removes the back edge.
