# Implementation Handoff

Part 1 of autobyteus-927: the tools `start_evaluation_instance` and `stop_evaluation_instance`. Ready for source review
of IR-002 (SR-053) and IR-003 (SR-054) together. SR-054 takes out the deleting of test chats that IR-001 built and IR-002
trimmed; IR-002 never went to source review.

## Upstream Artifact Package

All paths are in this ticket folder.

- Upstream review applicability and handoff-rule result: independent architecture review was selected (architecture risk
  `High`) and passed; the handoff rule for a `Large` or `High` package returns `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (part 1 approved, SR-047; parts 2 and 3 are not, so it says Draft as a whole)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md` (SR-054)
- Supplemental task artifacts: `probes/instance/`, `probes/revision/` (the designer's trials; not code)
- Design review report: `design-review-report.md` (ARCH-REV-006, round 6, `Pass`, 9.95/10)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `code-review-report.md` (CRR-002, and CRR-001's three Lows),
  `api-e2e-execution-coverage-report.md` (API-22), then SR-053, then SR-054 (the user's decision, DEC-040)

## Current Implementation Summary

A new server area `autobyteus-server-ts/src/evaluation-instances/` starts this node's own server a second time with an
empty private folder, gives it the model access the node uses now, loads the caller's agent packages, and removes all of
it (process, folder) on a stop, a failed start, the end of the conversation, 60 idle minutes, app close, or at
the next start after a kill. Two built-in tools expose it to agents on every runtime. `ServerProcessShutdown` now treats a
broken parent channel as a stop. No page, no stored data of the node, no API of the node changes. The app deletes nothing in
the folders of Claude, Codex, Grok and Antigravity: the chats of test runs stay there, as every chat does.

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-047`, `SR-049`, `SR-053`, `SR-054` (`SR-051`, `SR-052` withdrawn; nothing built from them)
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-005`, `ARCH-REV-006`
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: CR-001, CR-002, CR-003, CR-004 (API-22), AR-017, AR-018
- Code: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch
  `codex/autobyteus-927-agent-evaluation-place`, not pushed. IR-001 commits `8c5c6bb348` to
  `6d5ade92b9`; IR-002 commits `6a9c931d61` (the change) and `562f897c63` (type-only, API/E2E's test); IR-003 commit
  `556e7b04d2`.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one new area (9 files) and 6 more new files (tools, MCP adapter, composition, journal lines),
  about 1,250 added source lines and 1,300 test lines; keys go to a second server, and processes are started and ended. No
  file outside an instance's folder is deleted any more. No change in Key Vault, node access rules or runtime accounts
  (the design's escalation trigger).
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-014 | First test on a node: start, use, remove, no sign-in | tool → `EvaluationInstances.start` → folder and credential → `EvaluationInstanceModelAccess.environment` → `EvaluationInstanceProcess` → `fillInstance` (keys, packages, definitions) → answer; `stop` → one `remove()` path | Built app on macOS: Claude subscription with no key answers without asking; Codex, Antigravity, Grok too (IMP-11, before SR-054). After a stop no program and no folder of the instance is left (IMP-29, IMP-30); the chats stay (DEC-040) |
| UC-008 | A test that is not possible says what is missing | Refusals in `evaluation-instance-calls.ts`, `UNAVAILABLE` with its reason (IMP-18); a key that can't be put in: `keysNotCopied`; a missing login shows at the tested agent's first message, from the runtime itself | Seen for Claude (`RUNTIME_NOT_SIGNED_IN`, IMP-15); other runtimes not tried signed out |
| UC-007 | Several at once, up to 6 | limit checked and the entry registered in one synchronous step | unit (7th refused); two at once with real instances (IMP-03) |
| UC-009 | App closed or killed during a test | `close()` at app close; broken parent channel ends the instance; `sweepAtStart()` deletes what a killed app left | Built app: quit, kill, and crash of app and server (IMP-11); a killed node and its next start (IMP-29, IMP-30) |
| UC-011 | Conversation stopped, deleted, archived | minute sweep: `EvaluationInstanceCaller.hasEnded` (`RootHistory.stateOf`), twice in a row | Stop seen with a real run (IMP-03); delete and archive by unit test of the same answer |
| UC-012 | Normal chats unchanged | tools only for agents that list them | Picked groups' tests pass (IMP-04, IMP-05) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-server-ts/`.

- `src/evaluation-instances/`: `evaluation-instances.ts` (the owner and its one removal path, start here),
  `evaluation-instance-model-access.ts` (environment table and keys), `evaluation-instance-contents.ts` (what a new
  instance is given), `evaluation-instance-process.ts`, `evaluation-instance-folder.ts`, `evaluation-instance-client.ts`,
  `evaluation-instance-caller.ts`, `evaluation-instance-run-records.ts`,
  `evaluation-instance-calls.ts` (limits, refusals, answer types)
- `src/agent-tools/evaluation-instances/`, `src/agent-tools/mcp/providers/evaluation-instance-tools-mcp-adapter-provider.ts`
- `src/compositions/evaluation-instance-composition.ts`, `build-studio-server.ts`, `src/startup/agent-tool-loader.ts`
- `src/shutdown/server-process-shutdown.ts`
- Documents: `docs/modules/evaluation_instances.md` (new), `docs/design/node_access_model.md`, `agent_execution.md`,
  `agent_tools.md`, the modules `README.md`, `GLOSSARY.md`, `TEST-CATALOG.md`

## Choices Made Beyond The Design

For the reviewer to judge; none changes approved behavior.

1. `evaluation-instance-contents.ts` is one more file than the design's mapping: the owner would have carried two subjects.
2. Work-journal lines for both tools (`evaluation-instance-tool-converters.ts`): an existing completeness test requires them.
3. `close()` waits at most 7 s (`closeMs`) and runs beside `closeStudioProcessResources`, so the app's own end is not
   delayed by the sum of both.
4. The composition waits for the node ID first, so it does not race the creation of the node's identity, and sits after
   the computer manager's start (an architecture test guards the lines before it).
5. `RunningAgents.rootOf` answering nothing for a caller that is not an application's refuses the start with
   `EVALUATION_INSTANCE_UNAVAILABLE`, as the reviewer asked.
6. IR-002: the design's three reasons are four texts, without a new code or field. The application's agent shares one
   with "no live root runs the caller", which the caller answers the same way ("your run has no conversation that could
   be stopped or deleted, as an application's agent has none"); a closing app has its own.
7. IR-002: one line of API/E2E's `evaluation-instance-lifecycle.e2e.test.ts` changed. Its two type errors failed the
   server typecheck gate (714 test errors, baseline 712); API/E2E had reused IMP-06, from before the file existed.
   Types only, so what the test does is the same.

## Important Assumptions

- The caller passes copies of package folders it does not change during a test (design).
- An instance gets its node's environment. What the node's own process lacks, the instance lacks too: on macOS `claude`
  needs `USER` to reach its sign-in. The installed app has it; a test app started under `env -i` without `USER` does not.

## Known Risks

- **Socket paths in an instance.** The instance's folder makes its local control socket path 144 bytes (limit 103 on
  macOS), so the instance logs that the control socket and the private network caller socket were not opened. Nothing in
  part 1 needs them (the caller uses the credential). The design did not note it; the module doc does.
- **What stays after removal (decided, DEC-040):** everything the runtimes keep in their own folders, the chats of test
  runs included. They can hold content of the test and show in those runtimes' lists.
- An agent inside an instance that lists the tools can start an instance of its own; the middle one's close removes it.
- A future setting that must not reach an instance needs the prefix `AUTOBYTEUS_` (design).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `Missing Invariant` (a server started by another process outlived it)
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the fix is one reaction in `ServerProcessShutdown`; no watcher was added.

### Module cycle findings (`check:module-cycles --ticket`, exit 0, IMP-09)

No new reciprocal folder pair (IMP-09; after IR-003 IMP-31). Three review findings, at folder depths 1, 2 and 3: the new area (and at depths 2 and 3
`agent-tools/evaluation-instances`) joins the server's existing cyclic group. Disposition: **accepted, same reason for all
three.** The area is called by `agent-tools` and `compositions` and reads the existing public owners (the run memory
layout, Key Vault catalog, runtime accounts, settings names), all of which are already in that group. Staying outside it
would mean a port for each of them with one implementation, which forwards only.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (ten exports nothing imports; no unused
  declaration in a changed file, IMP-16, IMP-22, IMP-28)
- Dead code found elsewhere, added to `follow-ups.md`: FU-003
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes`. `build-studio-server.ts` is at 500 non-empty
  lines (the reviewer foresaw it); `evaluation-instances.ts` is new with 231 non-empty lines, one owner of one lifecycle, its
  contents step already in its own file (IMP-28).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Direct-use evidence or discard/rebuild result: `N/A`; the instance's folder is temporary and new. `instance.json` is
  `{pid}` now; a left folder of an earlier build still carries `vendorFolders`, which nothing reads
- Migration implementation and focused checks: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- **Web type gate (FU-002).** Inside this worktree `pnpm -C autobyteus-web typecheck`, and with it
  `pnpm isolated-app start --build`, runs out of memory, because the worktree lies inside another pnpm workspace
  (Solution Designer's analysis in `follow-ups.md`). The app used for IMP-11 was built by the build script's other steps,
  without the gate step; the gate ran separately (IMP-17, IMP-23, IMP-32).
- Start a test app with `USER` in the environment, or `claude` in it is not signed in.
- No real key is put into a test instance (DEC-037).

## Test Impact Plan

### Part 3, the page Agent Builder (IR-004)

Written 2026-12-31 before the first source change of part 3, at `d32360cd5f`, from the worktree's `TEST-CATALOG.md`.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-builder` (new) | The feature: the stored fact, the page, its stores and rows | — |
| `agent-runs`, `teams` | Run creation records the fact; a Team run takes a title; the web run stores carry the mark | 3, 5 |
| `run-history`, `run-list` | A new row field, the listing limit, "Archive all", two projections, a stored Team title wins | 3, 5, 6 |
| `composer`, `run-settings`, `model-routing` | New chat's draft rules and field are taken apart; its types move | 3 |
| `conversation-view` | The launch service changes; a missing builder shows in place of the field | 3 |
| `web-shell`, `agent-packages`, `user-action-requests`, `workspaces` | Menu item, rows, right side, tab row, `?source=`, the hand's marks, ＋ | — |
| `projects`, `server-lifecycle`, `migrations`, `nodes`, `remote-collaboration`, `app-runtime` | One more call in the server composition | 9 |
| `collaboration`, `team-org-definitions`, `user-files`, `orgs` | Their tests construct a changed server owner or ask the changed history queries | 5 |
| `streaming`, `compaction`, `restart-resume`, `settings`, `person-profile`, `phone` | Their specs import a changed store, query or view; the phone must list as before | — |
| `build-release` | A new icon name, if one is added, and the demo's row shape (demo operation coverage) | — |
| `others` | Always | — |

Unaffected areas: the other groups. The runtime, tool, skill, memory, account, node-access, Key Vault, app and library groups
build no run with the two new optional inputs, assert no changed list, menu or field, and none of their code changes.

Because the changed web stores are imported by specs of most web groups, the whole web unit suite runs once rather than only
the picked folders.

Search (names that move or go, and owners whose behavior changes; `git grep -lP` over tracked tests):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `markStarting`, `clearStarting` (leave the store) | `\b(markStarting\|clearStarting)\b` | `ChatDraftRows.spec.ts`, `chatDraftStore.spec.ts`, `chatLaunchService.spec.ts` |
| `launchAgentChat`, `launchTeamChat` (new deps) | `\blaunch(Agent\|Team)Chat\b` | `chatLaunchService.spec.ts`, `tests/integration/run-history/workspace-history-draft-send.integration.test.ts` |
| Moved draft types | `ChatDraft`, `ChatTarget`, project-choice names | `chatDraftStore.spec.ts`, `chatLaunchService.spec.ts`, `chatDraftProjectChoice.spec.ts` |
| `topLevelRunSources` (answers two sets) | by name | a comment in one browser probe only |
| `patchTeamMember`, `buildTeamNodes` | by name | none |
| Create inputs | `PrepareAgentRun\b\|CreateAgentTeamRun\b` | `agentRunStore.spec.ts`, `TeamCanonicalPlus.spec.ts`, two live probes |
| Changed server owners | `new (TeamRunService\|AgentRunProvisioningService\|AgentRunService)\(`, history services, `composeCollaboration` | 40 files of `agent-runs`, `teams`, `run-history`, `app-runtime`, `collaboration`, `remote-collaboration`, `server-lifecycle`, `team-org-definitions`, `user-action-requests`, `user-files` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| Server: the store and service of the fact | agent-builder | Add | REQ-010, AC-014 | Missing file, unreadable file moved aside, invalid entry, repeated record, not composed |
| `agent-run-provisioning-service.test.ts` | agent-runs | Needs Update | UC-002 | Recorded before the run's records; a failed record refuses the start; not recorded without the field |
| `team-run-service.test.ts` | teams | Needs Update | UC-002 | The same, and the given title |
| `agent-run-history-service.test.ts`, `team-run-history-service.test.ts` | run-history | Needs Update | AC-014, AC-019 | The flag; page runs neither use up nor suffer the limit; "Archive all" skips them |
| `waiting-runs-stay-listed.test.ts`, the other history tests | run-history, user-action-requests | Still Valid | — | Nothing is recorded there, so every run is ordinary |
| `chatDraftStore.spec.ts`: members of a team draft he left | composer | Add | UC-012 (MP-007) | Written and seen green before the extraction |
| `chatDraftStore.spec.ts`, `ChatDraftRows.spec.ts` (the two marks) | composer | Needs Update | — | They call the functions; same expectations |
| `chatLaunchService.spec.ts` | conversation-view | Needs Update | UC-012 | The replaced store loses the marks; the deps are passed in |
| `workspace-history-draft-send.integration.test.ts` | run-history | Needs Update | — | Passes the deps |
| `chatDraftProjectChoice.spec.ts` | projects | Still Valid | — | Calls the same functions; only type names move |
| `agentRunStore.spec.ts`, `TeamCanonicalPlus.spec.ts` | agent-runs, teams | Still Valid | — | No field is sent without the mark |
| Page: order text, store (builder found, subject, first model, send), membership, rows shown, delete | agent-builder | Add | AC-001, 003, 007, 008, 011, 015, 016, 021, 022 | New owners |
| Lists: both reads tell membership; two projections; a stored Team title stays | run-history, run-list, agent-builder | Add | AC-014, AC-019 | New behavior of existing owners |
| Menu, strip, right-side tab, tools open state, tab pinned, `?source=`, ＋, missing builder, phone | web-shell, agent-packages, conversation-view, workspaces, teams, phone, user-action-requests | Needs Update / Add | AC-001, 016 | One case where each behavior is added |
| the rest of the picked groups | as picked | Still Valid | — | Guard that New chat, lists and views behave as before |

- Selected to run: from IMP-34.

Added with SR-087 (DEC-065, a full node tells the builder to wait), before its source edit:

| Group | Reason | Test And Decision |
| --- | --- | --- |
| `evaluation-instances` | The refusal's text counts the calling conversation's instances; the start tool's description changes | `evaluation-instances.test.ts`: Add, instances of two conversations and a third with none, the whole sentence (AC-007, UC-007). `evaluation-instance-tools.test.ts`: Still Valid, its own stand-in text moves off the old words. The `e2e/evaluation-instances` suites assert no text of this refusal |

Added after the module-cycle check of the whole part failed at `b0a69cf9ee` (two shared pieces moved, no behavior change):
`run-list`, the spec of the run-row status readers moves with them to `stores/__tests__/run-list/runRowStatus.spec.ts`
(Needs Update, imports only); `agent-builder` and `teams` specs stub the package notice by name (Still Valid).

Group Evaluation: filled when the tests are in place.

### Part 1, the evaluation instance tools (IR-001 to IR-003)

Written 2026-12-29 before the first code change, from `TEST-CATALOG.md` at `91535cd232`.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `evaluation-instances` (new) | The feature: the owner of the instances and its two tools | — |
| `server-lifecycle` | `ServerProcessShutdown` gets the broken channel; a new composition; the tool unit list | 9 |
| `migrations`, `projects`, `nodes`, `remote-collaboration`, `app-runtime` | The server composition changes; the catalog names them for it | 9, 2 |
| `agent-tools`, `mcp-and-tool-lists`, `running-agent-updates`, `collaboration` | Two new tools in the registry and the MCP adapter list; tests assert tool lists | 2 |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `grok-runtime`, `deepseek-runtime`, `acp-runtime` | The same new tools reach every runtime | 2 |
| `work-journal` | Every platform tool needs a journal line; an existing test refuses one without | — |
| `others` | Always | — |

Unaffected areas: the other groups. The change adds no field, event, schema or stored record of this node that their
tests build or read, and changes no existing screen: `computers`, `node-access`, `secrets`, `llm-providers`,
`runtime-accounts` (read through their existing public calls, unchanged), and the web, phone and app-SDK groups.

Search (names and owners the change touches; nothing is removed or renamed):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `ServerProcessShutdown` | `git grep -l -E "ServerProcessShutdown\|server-process-shutdown" -- tests` | `unit/shutdown/server-process-shutdown.test.ts`, `e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` |
| Tool unit list (`agent-tool-loader.ts`) | `git grep -n -E "registerRequiredGroups\|agent-tool-loader" -- tests` | `unit/startup/server-lifecycle/agent-tool-loader.test.ts`, `architecture/others/application-framework-boundaries.test.ts`, two e2e that only call it |
| MCP adapter list | `git grep -n buildDefaultAgentToolMcpAdapterProviders -- tests` | `agent-tools-mcp-host`, `-session-service`, `-routes`, `platform-completeness`, three tool tests |
| Studio composition | `git grep -l -E "buildStudioServer\|build-studio-server" -- tests` | composition unit tests, three architecture tests, the migration gate test, the Studio e2e helper |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/shutdown/server-process-shutdown.test.ts` | server-lifecycle | Needs Update | AC-013 | Add the broken-channel cases |
| `e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` | server-lifecycle | Needs Update | AC-013 | Add: a built server whose channel breaks after it listens stops and exits 0 |
| `unit/startup/server-lifecycle/agent-tool-loader.test.ts` | server-lifecycle | Needs Update | REQ-016 | Asserts the exact unit list |
| `architecture/others/application-framework-boundaries.test.ts` | others | Needs Update | REQ-016 | Asserts the exact unit list |
| `agent-work-journal/rendering/work-journal/platform-completeness.test.ts` | work-journal | Still Valid | — | Fails until both tools have a line |
| `agent-tools-mcp-host` and the other adapter-list tests | agent-tools | Still Valid | — | They derive the list from the providers |
| `unit/evaluation-instances/*` | evaluation-instances | Add | AC-012, AC-013, AC-023, AC-025 | Owner, process, keys and environment, records, chat removal, folder, caller |
| `unit/agent-tools/evaluation-instances/*` | evaluation-instances | Add | REQ-016 | Both tool forms: answers, refusals, who is calling |
| the rest of the picked groups | as picked | Still Valid | — | Guard against a changed tool list or composition |

- Selected to run: IMP-01 to IMP-17.

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `evaluation-instances` | 0 → 7 | new group | A new feature: the instances and their tools, nothing else |
| `server-lifecycle` | 51 → 51 | Still one feature | The three changed tests are about the server's stop and its tool registration |
| `others` | 59 → 59 | Still one feature | Its one changed test is the server-wide boundary guard it already held |

### IR-002 (rework)

Written 2026-12-30 before the first source change, at `f707d33dde`.

- Changes: take Grok's prompt-history step out of chat removal (SR-053); name the reason in
  `EVALUATION_INSTANCE_UNAVAILABLE` (CR-001); two documents (CR-002, CR-003, AR-017).
- Picked groups: `evaluation-instances` (all changed source and tests are its own), `others` (every ticket). The groups
  picked in IR-001 for the tool list, the composition and the lifecycle are not reached: none of that changes.
- Search: `git grep -E "removeGrokPrompts|chatIdOf|prompt_history"`, `git grep -F "Evaluation instances are not available
  here"` and `git grep -F EVALUATION_INSTANCE_UNAVAILABLE` over everything but `tickets/`. Hits: the three tests below,
  `docs/modules/evaluation_instances.md`, the two source files with the text. The API/E2E test
  `e2e/evaluation-instances/` has no hit.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `vendor-chat-removal.test.ts`, the Grok prompt-history case and its two helpers | evaluation-instances | Stale / Remove | AC-012 | The step is taken out |
| `vendor-chat-removal.test.ts`, what else a runtime saved stays | evaluation-instances | Add | AC-012 | Proves the rule of DEC-040 |
| `evaluation-instances.test.ts`, the refusals | evaluation-instances | Needs Update | REQ-012 | Each asserts that its reason is named |
| `evaluation-instance-tools.test.ts`, no node composed them | evaluation-instances | Needs Update | REQ-012 | Asserts the reason |
| `e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` | evaluation-instances | Still Valid | — | No vendor chat and no refusal of this code in it |

Group evaluation: `evaluation-instances` keeps its 8 test files (7 unit, 1 E2E) and is still one feature. No file was
added or moved.

### IR-003 (rework)

Written 2026-12-30 before the first source change, at `096cb39bbf`.

- Changes: the deleting of test chats goes, with what served only it (SR-054): `vendor-chat-removal.ts`,
  `RunRecords.chats`, `vendorFolders` in `instance.json`, `antigravityHome`, the Codex client in the composition; the
  stop tool's description (AR-018), comments, documents, the catalog's line.
- Picked groups: `evaluation-instances` (all changed source and tests are its own), `others` (every ticket). Also run: the
  group's E2E and `probes/implementation/joined-run.mjs` on a built server, because the removal they drive changes.
- Search: `git grep -P "VendorChat|vendor-chat|vendorFolders?|vendorFoldersOf|antigravityHome|runRecords\.chats|\.chats\(|vendorChats"`
  and `git grep -E "test runs made|STOP_EVALUATION_INSTANCE_TOOL_DESCRIPTION|composeEvaluationInstances"`. Test hits: the
  four unit files below; none for the tool text or the composition, none in the web.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `vendor-chat-removal.test.ts` | evaluation-instances | Stale / Remove | AC-012 | Its subject goes |
| `evaluation-instance-run-records.test.ts`, the three cases on vendor chats | evaluation-instances | Stale / Remove | AC-012 | `chats` goes; the cases on the newest change stay |
| `evaluation-instances.test.ts`, the fakes, the stop, the record and the start sweep | evaluation-instances | Needs Update | AC-012, AC-013 | No chats; the record is `{pid}` |
| `evaluation-instance-model-access.test.ts`, the two Antigravity cases | evaluation-instances | Needs Update | — | `antigravityHome` goes |
| `e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` | evaluation-instances | Still Valid | AC-012, AC-013 | Reads only `pid` of the record; run it |

Group evaluation: `evaluation-instances` goes from 8 to 7 test files (6 unit, 1 E2E) with its subject, and is still one
feature. No file was added or moved.

## Checks Run

"Mac" = this Mac, macOS 25.6.0 arm64, Node 22.23.1, load 29 to 39 on 10 cores (IMP-18 to IMP-33: 18 to 59). Evidence
files are in `evidence/`.
Later commits and what each reached: `ccc818a459` removes `export` keywords (typecheck and the feature's tests rerun);
`6d5ade92b9` changes `vendor-chat-removal.ts` (its tests, typecheck, feature group and real chat data rerun). Neither
reaches a row that stands on an earlier commit.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `vitest run tests/unit/shutdown/server-process-shutdown.test.ts`, then with the base's source file | `6d5ade92b9` | Mac | `shutdown/` | AC-013 | Pass | `IMP-01-shutdown-unit.log` | 18 passed; control: 3 failed, 15 passed |
| IMP-02 | built server; `tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` under `env -i` | `8c5c6bb348` | Mac | `shutdown/`, `app.ts` | AC-013 | Pass | `IMP-02-shutdown-e2e.log` | 3 passed |
| IMP-03 | `probes/implementation/joined-run.mjs` on the built server: real tool calls of a run, fake model | `f1a080e2b8` | Mac | the whole area without vendor runtimes | AC-013, AC-023 | Pass | `IMP-03-joined-run.log` | 28 PASS, "all checks passed" |
| IMP-04 | `vitest run` on the 599 unit, migration, architecture and journal files of the picked groups | `f1a080e2b8` | Mac, `env -i` | server unit layer | REQ-016 | Pass | `IMP-04-server-unit-picked-groups.log` | 593 files passed, 6 skipped (live gates); 5752 tests passed |
| IMP-05 | `test:integration:prepare`; `vitest run` on their 62 integration files | `f1a080e2b8` | Mac, `env -i` | server integration layer | REQ-016 | Pass | `IMP-05-server-integration-picked-groups.log` | 44 files passed, 18 skipped (live gates) |
| IMP-06 | `pnpm -C autobyteus-server-ts typecheck` | tree of `6d5ade92b9` | Mac | server src and tests | — | Pass | `IMP-06-server-typecheck.log` | 0 production errors; test errors 712, the baseline |
| IMP-07 | `pnpm test:conversation-order` | `f1a080e2b8` | Mac, `env -i` | server converters the web's order test imports | — | Pass | `IMP-07-conversation-order.log` | 85 passed |
| IMP-08 | `pnpm -C autobyteus-web typecheck` inside the worktree; its Nuxt program alone with 8192 MB | `f1a080e2b8` | Mac | web (no web file changed) | — | Fail (FU-002) | `IMP-08-web-typecheck.log` | out of memory; alone: no error above baseline |
| IMP-09 | `pnpm check:module-cycles --ticket` (target `origin/personal` `6d2bf0d5a1`) | `f1a080e2b8` | Mac | server folder edges | — | Pass | `IMP-09-module-cycles.log` | new reciprocal pairs: 0; review findings: 3 (above) |
| IMP-10 | `check:test-catalog`; licensing and artifact hygiene scripts | `f1a080e2b8` | Mac | catalog, repository | — | Pass | `IMP-10-catalog-licensing-hygiene.log` | 81 groups OK; both pass |
| IMP-11 | isolated desktop app of this build; `probes/implementation/built-app.mjs` with one turn each on Claude, Codex, Antigravity, Grok; quit, kill, crash | sources of `ccc818a459` | Mac, the app's own binary | the area in the packaged app | AC-012, AC-013, AC-023, AC-025 (macOS, default accounts) | Pass | `IMP-11-built-app.log` | "all checks passed"; each runtime answers; its chats found before the stop, none after (by file name) |
| IMP-12 | the built `VendorChatRemoval` on the chats IMP-11's controls and instances left, by exact ID | `6d5ade92b9` | Mac, real vendor data | `vendor-chat-removal.ts` | AC-012 | Superseded (SR-053) | `IMP-12-grok-prompt-history-removal.log` | 14 entries and 3 prompt histories → 0 |
| IMP-13 | `vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances` | `6d5ade92b9` | Mac, `env -i` | the area and tools | — | Pass | `IMP-13-feature-group.log` | 7 files, 58 passed |
| IMP-14 | the same joined probe on a server built from `git archive` in a container | `6d5ade92b9` | Ubuntu 24.04 aarch64, Node 22.23.5, root | the whole area without vendor runtimes, on Linux | AC-013, AC-023 | Pass | `IMP-14-linux-joined-run.log` | 28 PASS, 0 FAIL, "all checks passed" |
| IMP-15 | excerpt of the first built-app run (test app without `USER`) | sources of `ccc818a459` | Mac | a missing login is named | AC-025 | Pass | `IMP-15-missing-login-named.log` | `RUNTIME_NOT_SIGNED_IN`, "isn't signed in on the node this agent runs on" |
| IMP-16 | `tsc --noUnusedLocals --noUnusedParameters`; non-empty line counts of changed source files | `6d5ade92b9` | Mac | changed source files | — | Pass | `IMP-16-unused-and-sizes.log` | none in a changed file; largest 500 |
| IMP-17 | `pnpm -C autobyteus-web typecheck` in a checkout outside `/Users/normy/autobyteus_org` | `6d5ade92b9` | Mac | web | — | Pass | `IMP-17-web-typecheck-outside.log` | 0 production errors; test errors 84, the baseline |
| IMP-18 | `vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances` | tree of `6a9c931d61` | Mac, `env -i` | the area and tools | REQ-012, AC-012 | Pass | `IMP-18-feature-group.log` | 7 files, 58 passed |
| IMP-19 | the three changed test files against the old sources (control) | tests of `6a9c931d61`, sources of `4556f7bcd2` | Mac, `env -i` | the changed source | — | Pass (expected failures) | `IMP-19-old-source-control.log` | 5 failed, one per new or changed assertion; 30 passed |
| IMP-20 | `pnpm -C autobyteus-server-ts typecheck` | tree of `562f897c63` | Mac | server src and tests | — | Pass | `IMP-20-server-typecheck.log` | before the type fix: fail, 2 errors; after: 0 production, 712 test errors, the baseline |
| IMP-21 | `vitest run` on the server folders of `others` | tree of `562f897c63` | Mac, `env -i` | boundary and architecture checks | — | Pass | `IMP-21-others-group.log` | 38 files, 186 tests passed |
| IMP-22 | `tsc --noUnusedLocals --noUnusedParameters`; non-empty line counts | `562f897c63` | Mac | changed source files | — | Pass | `IMP-22-unused-and-sizes.log` | none unused in a changed file (42 elsewhere, FU-003); largest 245 |
| IMP-23 | `pnpm -C autobyteus-web typecheck` in a checkout outside `/Users/normy/autobyteus_org` | `562f897c63` | Mac | web and the server source it compiles | — | Pass | `IMP-23-web-typecheck-outside.log` | 0 production errors; test errors 84, the baseline |
| IMP-24 | `check:test-catalog`; licensing and artifact hygiene scripts | `c3bb9933ed` | Mac | catalog, repository | — | Pass | `IMP-24-catalog-licensing-hygiene.log` | 81 groups OK; both pass |
| IMP-25 | `vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances` | tree of `556e7b04d2` | Mac, `env -i` | the area and tools | REQ-012, AC-012 | Pass | `IMP-25-feature-group.log` | 6 files, 48 passed (58 less the 10 cases whose subject went) |
| IMP-26 | `pnpm -C autobyteus-server-ts typecheck` | tree of `556e7b04d2` | Mac | server src and tests | — | Pass | `IMP-26-server-typecheck.log` | 0 production errors; test errors 712, the baseline |
| IMP-27 | `vitest run` on the server folders of `others` | tree of `556e7b04d2` | Mac, `env -i` | boundary and architecture checks | — | Pass | `IMP-27-others-group.log` | 38 files, 186 tests passed |
| IMP-28 | unused declarations, sizes, unnamed exports, every file write and delete in the feature's source | tree of `556e7b04d2` | Mac | the feature's source | AC-012, design Guidance 5 | Pass | `IMP-28-unused-sizes-and-writes.log` | nothing unused; writes and deletes only in `EvaluationInstanceFolder`, all under the instance's folder |
| IMP-29 | built server; `probes/implementation/joined-run.mjs`: real tool calls of a run, fake model | tree of `556e7b04d2` | Mac, `env -i` | the whole area without vendor runtimes | AC-012, AC-013, AC-023 | Pass | `IMP-29-joined-run.log` | 28 PASS, "all checks passed" |
| IMP-30 | built server; `tests/e2e/evaluation-instances` (API/E2E's) | tree of `556e7b04d2` | Mac, `env -i` | the whole area without vendor runtimes | AC-012, AC-013, AC-023, AC-025 | Pass | `IMP-30-lifecycle-e2e.log` | 4 passed |
| IMP-31 | `pnpm check:module-cycles --ticket` (target `origin/personal` `952947ea34`) | `556e7b04d2` | Mac | server folder edges | — | Pass | `IMP-31-module-cycles.log` | new reciprocal pairs: 0; review findings: the same 3 |
| IMP-32 | `pnpm -C autobyteus-web typecheck` in a checkout outside `/Users/normy/autobyteus_org` | `556e7b04d2` | Mac | web and the server source it compiles | — | Pass | `IMP-32-web-typecheck-outside.log` | 0 production errors; test errors 84, the baseline |
| IMP-33 | `check:test-catalog`; licensing and artifact hygiene scripts | `556e7b04d2` | Mac | catalog, repository | — | Pass | `IMP-33-catalog-licensing-hygiene.log` | 81 groups OK; both pass |

IR-002 rerun plan (changed since IR-001's checks: the three source files, their three unit tests, one type line in the
E2E, two module documents):

- **Rerun:** IMP-13 → IMP-18, IMP-06 → IMP-20, `others` → IMP-21, IMP-16 → IMP-22, IMP-17 → IMP-23, IMP-10 → IMP-24.
- **Superseded:** IMP-12 (Grok's prompt history removal; the step is gone). The prompt-history check is out of
  `probes/implementation/built-app.mjs`; the edited probe was only syntax-checked.
- **Still valid:** IMP-01, 02, 07 (that code is unchanged); IMP-03, 14 (no vendor chat and no refusal in the joined run);
  IMP-04, 05 apart from the files rerun (tool lists and composition unchanged); IMP-09 (no import changed); IMP-11 and IMP-15 (the removal by complete ID is as it was).

IR-003 rerun plan (changed since IR-002's checks: the removal in the sources and their unit tests, the tool's
description, the module document, one catalog line):

- **Rerun:** IMP-18 → IMP-25, IMP-20 → IMP-26, IMP-21 → IMP-27, IMP-22 → IMP-28, IMP-03 → IMP-29, IMP-09 → IMP-31,
  IMP-23 → IMP-32, IMP-24 → IMP-33. New: IMP-30.
- **Superseded:** every result about removing chats (the chat part of IMP-11; IMP-12, IMP-19). The chat checks are out of
  `probes/implementation/built-app.mjs`; the edited probe was only syntax-checked.
- **Still valid:** IMP-01, 02, 07 (that code is unchanged); IMP-04, 05 apart from the files rerun (tool lists
  unchanged); IMP-14 (Linux: the start and the removal of process and folder, which lose a step only); the rest of IMP-11
  and IMP-15.

- Base merged this round: `No`. `origin/personal` `952947ea34` is 83 commits ahead; `git merge-tree` merges it without
  conflict, `build-studio-server.ts` stays at 500 non-empty lines merged, and the base changes nothing under the folders
  the instances read (`runtime-management`, `secret-management`, `llm-management`, `agent-tools`, `compositions`).

- Not run, and why (left to API/E2E, gated, needs a live system):
  - IR-003: no vendor runtime and no built desktop app. The change takes a step out of the removal; the built server ran
    it (IMP-29, IMP-30).
  - Windows (the server runs in WSL): needs the WSL image of this branch, which CI builds. **The design makes it a
    condition of delivery.**
  - Linux with vendor runtimes, and the desktop app on Linux.
  - Added accounts of any runtime in an instance; a DeepSeek Harness run; the AutoByteus runtime with a real API key;
    image, sound and search keys; a real key by copying (DEC-037).
  - Signed-out Codex, Antigravity, Grok; a Team run with a vendor runtime inside an instance.
  - The 60-minute rule with a real clock, a seventh real instance, an app update while an instance runs.
  - Other E2E suites; live-gated unit and integration files (listed in IMP-04 and IMP-05).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no frontend file changed; the calls show in the existing tool cards.

## Downstream Coverage Hints / Suggested Scenarios

- In place of API-22 (design Guidance 5): after a stop no program and no folder of the instance is left, and no code of
  this feature writes or deletes in a runtime's folder (the runtime accounts write in their own account folders).
- `probes/api-e2e/` still expects chats to go in places (`team-and-chats.mjs`, `long-output.mjs`, and chat wording in
  `journey.mjs`, `linux.mjs`, `added-account.mjs`); those expectations are now wrong.
- A refusal read by an agent on a node that uses a relay (a computer) names that reason.
- Windows and Linux: the folder, the sweep after a killed node, and `nodeJsProgram` running a script.
- An added Antigravity account: the `agy` wrapper file is only unit tested.

## API / E2E / Executable Coverage Investigation And Execution Still Required

`api_e2e_engineer` picks its own groups and validates AC-012, AC-013, AC-023 and AC-025 independently, for each runtime
and operating system the design names. `probes/implementation/built-app.mjs` and `joined-run.mjs` can be reused.
