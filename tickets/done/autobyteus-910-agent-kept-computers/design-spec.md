# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-013
- Approved requirements baseline: SR-013; DEC-017 is Ryan's word ("If you have a solution, go ahead"), the rest approved by the Solution Designer within the direction, Ryan informed (2026-12-22)
- Behavior-defining supplements: none
- User approval of the design: Not required
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (same folder)
- Authorities read (2026-12-22): `references/design-principles.md`; repository `DESIGN.md`
- Conflicts or discrepancies: none

## Current-State Read

`ComputerManager` is the one entry for the tools and routes. Behind it, `TemporaryComputers` owns an agent's computers and `KeptComputers` the user's. All record changes run in one queue (`ComputerRecordSteps`). Agents can already list and use kept computers. Missing: an agent's stop, an agent's creation of a kept computer, and any knowledge of running commands.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. About 9 production files in the server and 5 in the web app, all with existing owners, plus tests and docs.
- Architectural risk: `High`. The agent tool contract changes (new input, new tool, new refusal), and a stop by one agent can now meet another agent's command (AC-003). There is no migration, route, permission or deployment change.
- Escalation trigger: a new stored field, a new record state, or a second place that decides whether a computer is in use.

## Architecture Investigation Evidence

The Source Log and Architecture Investigation Findings in `investigation-notes.md`. No open uncertainty.

## Intended Change

A computer that an agent creates with a name is a kept computer: the same record, owner and lifecycle as one made in Settings. Agents get `stop_computer`, which is the kept computers' existing Stop with one extra admission rule. That Stop, whoever asks for it, now closes the computer's browser before it stops the container, so a login made just before is kept (DS-006).

## Change Scope (Mandatory)

- In scope: UC-002 to UC-008 and UC-010; `src/computers`, `src/agent-tools/computers`, the work-journal lines of these tools, the web texts and the tab's refresh, tests, `docs/modules/computers.md`, `GLOSSARY.md`, `autobyteus-web/docs/workspace_layout.md`, `docs/custom-application-development.md`.
- Derived consumers of `CreatedComputer` (gains `name`): the tool result and the web's `computerIdOfCreateResult`, which reads only `computerId`: no change there.
- Deliberately left alone: `computers.json`'s shape, the REST routes, temporary computers' lifecycle, idle time, the Computer Engine package, `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- Also in scope (DEC-011, AC-010): `autobyteus-server-ts/tests/integration/application-orchestration/application-run-single-stop.integration.test.ts`, the test only; `application-orchestration` and `agent-execution` sources stay as they are.
- Also in scope (DEC-012, AC-011, AC-012): `tests/unit/e2e-helpers/team-stream-clients-wait-for-connected.test.ts`, and the tests that prove NAS-83 to NAS-89; no source and no row of `node_access_model.md` changes.
- Also in scope (DEC-013, AC-013): four text-size classes in `autobyteus-web/pages/settings.vue`, and the tests `app-font-size-fixed-px-audit.integration.test.ts` and `codex-turn-lifecycle-native-to-live-projection.integration.test.ts` of `autobyteus-web`.
- Also in scope (DEC-017, AC-001): the browser is closed in `KeptComputers.stop`. Deliberately left alone: the desktop image, the Computer Engine package, `restartEngine`, `engineStopping`, the start sweep, and a temporary computer's removal (nothing of it is kept).
- Left alone on Ryan's word (DEC-014): what a paired phone may do through GraphQL.
- Follow-ups: FU-910-01, FU-910-05, FU-910-06, FU-910-11.

## Terminology

`kept computer` and `temporary computer` as in `GLOSSARY.md`. Its entry changes: a kept computer is the user's, made in Settings or by an agent with `create_computer { name }`. Texts for people and agents say a computer "stays".

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Passing through | tool -> `ComputerManager.runIn` -> `KeptComputers.start` -> Docker | Same, with the command registered first | DS-003 |
| UC-002, 003, 004 | New | none | DS-002 | DS-002, DS-004, DS-006 |
| UC-005, 008 | New | none | DS-001 | DS-001 |
| UC-006, 007 | New | none | The kept computers' existing paths: the record is an ordinary kept one | - |
| UC-009 | Passing through | `TemporaryComputers.create` | Same | - |
| UC-010 | Changed | `requireUsable` | The same check in DS-002, one more in DS-001 | DS-001, DS-002 |
| UC-011 | Passing through; its Stop changed | routes -> `KeptComputers` | Same; Stop, Restart and the idle stop close the browser first | DS-006 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: Feature
- Current design issue found: Yes, one (SR-013, CR-002). The kept computers' owner has every rule a lasting computer needs, but its Stop ends the browser before a fresh login is on disk. SR-002 took "Stop keeps logins" from autobyteus-808 without measuring it; 808's live case waits 35 s after its login for this very reason (`computer-engine-shared-kept-live.e2e.test.ts:665`).
- Structural triggers that fire: Data contract (below). Several entry forms (named, unnamed; ID, name): each has its row. Capability reuse: `KeptComputers`, no new owner.
- Deliberate deviations: None
- Root cause classification: Missing step in an existing lifecycle (`KeptComputers.stop`); fixed at its owner, once for every Stop
- Refactor needed now: No, beyond one shared answer builder and moving a `mkdir` after the step that can refuse.
- Deferrals: None

## Data Contract

Contract location: here, then `docs/modules/computers.md`. Nothing stored changes shape.

| Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `create_computer` input | tool | `name?: string` | Present: a plain computer that stays, under this name | Agent | `parseCreateComputerInput` |
| `create_computer` answer | tool | `name: string or null` | The name it is used by later; `null` when temporary | `createdComputerOf` | Agent |
| `stop_computer` input | tool | `computerId?`, `computerName?` | Exactly one, as in `run_in_computer` | Agent | `parseStopComputerInput` |
| `stop_computer` answer | tool | one `UsableComputer` | The computer as `list_computers` shows it | `usableComputerOf` | Agent |
| Refusal | tool | code `COMPUTER_IN_USE` | It is starting, or a command runs or waits in it | `ComputerManager` | Agent |

```jsonc
create_computer { "name": "Marketing computer", "sharedFolders": [{ "name": "tax-2025" }] }
→ { "computerId": "cmp_1", "name": "Marketing computer", "workspaceFolder": "…",
    "sharedFolders": [{ "name": "tax-2025", "pathInComputer": "/home/autobyteus/shared/tax-2025", "access": "read" }], "node": null }
stop_computer { "computerName": "marketing computer" }
→ { "computerId": "cmp_1", "name": "Marketing computer", "kind": "plain", "state": "stopped", "temporary": false, "folders": ["Tax 2025"] }
→ { "error": { "code": "COMPUTER_IN_USE", "message": "A command is running in Marketing computer: nothing was stopped. Try again when it has ended." } }
```

Stored record after the named creation: `{ "owner": { "kind": "user", "name": "Marketing computer", "folders": ["Tax 2025"] }, … }`, as Settings writes it.

### Data Contract Validation

| UC ID | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-005 | Create | list names of the folders | an ordinary kept record | Yes |
| UC-006 | Another run lists and uses it | `owner.name` | `lastUsedAt` | Yes |
| UC-002, 003 | Stop | record state; commands in memory | `stopping`, `stopped` | Yes |
| UC-007 | App's list | `owner.kind` | - | Yes |
| UC-004, 010 | Refusals | `owner.kind`, `owner.runId`, application lookup | - | Yes |

- Checks: `ComputerRecordsStore` parses this record today. Using a kept computer by name on the real engine is proved by 808 SKL-09. No prototype is needed, because no stored shape and no dependency's behavior is new.

## Persisted Data / State Transition Decision

`Not Affected`: `computers.json` gets no new field, value or state.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-005, 008, 010 | - | `create_computer { name }` | Ready kept computer, or nothing left | `KeptComputers` | The new way in |
| DS-002 | Primary | UC-002, 003, 004, 010 | - | `stop_computer` | Stopped, or refused | `KeptComputers.stop`; admission by `ComputerManager` | The new tool |
| DS-003 | Primary | UC-001, 009 | - | `run_in_computer` | The command's result | `ComputerManager` | Registers the command |
| DS-006 | Bounded local | UC-002, 006, 011 | DS-002 and every other Stop, at `KeptComputers.stop` | The record is `stopping` | The browser has ended, or 10 s | `KeptComputers` | Logins are on disk before the container stops |
| DS-004 | Bounded local | UC-003 | DS-002 and DS-003 at `ComputerManager` | A command arrives | It ended | `ComputerManager` | Orders commands against an agent's stop |

**Area:** the files in the mapping below.

## Primary Execution Spine(s)

- **DS-001:** `create_computer` -> `ComputerManager.create` (named; refuses an application's run) -> `SharedFolders.listNamesFor` -> `KeptComputers.createForRun` -> record step (run active, below 4 running, below 8 kept, name free) -> `start(wait)` -> `createdComputerOf` -> tool result
- **DS-002:** `stop_computer` -> `ComputerManager.stopIn` -> `requireUsable` -> refuse a temporary one -> `KeptComputers.stop(id, "agent", admit)` -> record step: `admit`, then `stopping` -> `closeBrowser` (DS-006) -> Docker stop -> `stopped` -> `usableComputerOf` -> tool result
- **DS-003:** `run_in_computer` -> `ComputerManager.runIn` -> `requireUsable` -> register the command -> read the record **in a step** -> start when stopped -> Docker exec -> unregister in `finally` -> result

## Bounded Local / Internal Spines

**DS-004**, `private readonly commands = new Map<string, number>()` in `ComputerManager`: `register(id) -> step reads the record -> start or exec -> unregister(id)`. The stop's `admit` runs inside the stop's own step.

- Stop's step after the registration: it sees the command and refuses.
- Stop's step before the registration: the command's step then reads `stopping` (refused `COMPUTER_NOT_READY`, as today) or `stopped` (it starts the computer).
- So an agent's stop never ends a command. The user's Stop, idle stop and engine stops pass no `admit` and behave as today.

**DS-006**, in `KeptComputers.stop` (SR-013). (DS-005 left this ticket with SR-011; the number is not used again.) After the start in flight has settled, inside the one `engine.whenRunning` call that stops the container today:

1. When the record was `ready` before the step (`claimed.state`; `update` answers the record as it was), `await closeBrowser(docker, computerId)`. One that was `starting` has no login to keep, and its start already stopped the container.
2. Its failure is logged as a warning, and the stop goes on.
3. `docker.stop(computerId)`, as today.

`closeBrowser(docker, computerId): Promise<void>` (new file `computer-browser-close.ts`) is one `docker.exec` of `["node", "--input-type=module", "-e", SCRIPT]` with `timeoutMs: 10_000`. It throws when the exit code is not 0, with the last 300 characters of the error. The script runs in the computer, where DevTools listens (`127.0.0.1:9222`, not published):

- read `CDP_VERSION_URL` (exported by `computer-readiness.ts`, its owner) and open `webSocketDebuggerUrl`;
- ask `SystemInfo.getProcessInfo` for the process ID of the entry of type `browser`, reading only the first message;
- send `Browser.close`;
- wait until `/proc/<pid>` is gone, then exit 0. The connection ends earlier than Chromium's last writes, so the process is what counts.

Both images have Node 22 (its `WebSocket` and `fetch` are built in); nothing is installed. The tested script is `evidence/DES-01-close-browser-before-stop/close-browser-probe.mjs.txt`. `supervisord` may start Chromium again before the container stops; `docker stop` ends that one, which holds nothing new. In all 10 measured stops the login was there afterwards.

| Case | What happens |
| --- | --- |
| Browser answers | Closed in about 0.5 s, then stopped |
| Browser does not run, or DevTools does not answer | The script fails at once (measured: 0.1 s) or after 10 s at most; a warning; stopped as today |
| An agent's own command still uses the browser during the user's Stop | As today: the stop ends both |
| Two stops at once | As today: only one claims the record |

## Spine Narratives (Mandatory)

**DS-001.** The name decides the kind. `ComputerManager.create` sends an unnamed request to `TemporaryComputers` unchanged. For a named one it refuses an application's run (`COMPUTER_NOT_YOURS`), turns the folder requests into list names, and asks `KeptComputers.createForRun(input, { isRunActive })`, where `isRunActive: () => boolean` is bound to the caller's run.

`create` (Settings) and `createForRun` share private `add(input, admit)`: the checks of name, kind, engine and image; the record; the step with the kept limit and the name check; then the folders on disk (moved after the step, so a refusal leaves none; `run-memory` too for With AutoByteus). They differ only in:

| | `create` (Settings) | `createForRun` (agent) |
| --- | --- | --- |
| In the step | nothing more | refuse `COMPUTER_RUN_ENDED`, and `COMPUTER_LIMIT_REACHED` when 4 run |
| 4 running | made stopped, with its note | refused, nothing written |
| Start | not awaited | `start(id, { wait: true })` |
| Its folders cannot be made | `takeBack`, the error is thrown | the same |
| Start fails | stays stopped, with its note | `takeBack`, the refusal is thrown |
| Start ended by the user's Stop or the engine's stop | as today | `COMPUTER_START_INTERRUPTED`; the computer stays, stopped; the message says so |
| Start ended by the user's Delete | as today | `COMPUTER_START_INTERRUPTED`; it is gone; the message says so |
| AutoByteus closes during the start | the start sweep makes it `stopped` | the same; there is no answer, the run ended too |

Private `takeBack(record)` is the one cleanup of a creation: `delete(id)` (it ends and awaits a start, whatever the state), then the computer's new folder. Its own failure is logged, and the first error is thrown. After `COMPUTER_START_INTERRUPTED`, `createForRun` asks `KeptComputers.remaining(id)`: a record or `null` decides the sentence it adds (Texts). `remaining(id)` is the one read for an answer after a wait: it returns `null` when there is no record **or it is `removing`**, because `delete` writes `removing` before it ends the start and drops the record last. The answer of a finished creation uses it too; `null` there refuses `COMPUTER_NOT_FOUND`. A computer ended from outside is kept because a repeated creation would otherwise race with it, and because the user may have stopped it on purpose.

**DS-002.** `requireUsable` already refuses unknown, another run's and, for an application's run, the user's computers. A temporary one of the caller refuses `COMPUTER_ARGUMENT_INVALID`. `admit(record)` throws `COMPUTER_IN_USE` when the record is `starting` or `commands` has the computer. `KeptComputers.stop` calls it only for a `starting` or `ready` record, so an already stopped one succeeds. `stopIn` answers from `KeptComputers.remaining(id)`; when the user deleted the computer while the stop ran, that is `null` and `stopIn` refuses `COMPUTER_NOT_FOUND`. In the same way, a command whose step finds no record, or one `removing`, refuses `COMPUTER_NOT_FOUND`.

**Folders.** `SharedFolders.listNamesFor(requests, applied)` returns list names. A request with `path` refuses `COMPUTER_SHARED_FOLDER_INVALID`. A name is matched with `nameInComputer` against the listed names. When none matches, a folder directly inside AutoByteus-Shared with that name refuses `COMPUTER_SHARED_FOLDER_INVALID` (the lookup `byName` has today, extracted into one private function for both), and anything else refuses `COMPUTER_SHARED_FOLDER_NOT_LISTED` with today's text. The texts are under Texts. It then passes each match to the existing `resolveForComputer` (an added folder as `{ path, name }`, AutoByteus-Shared by name), whose refusals for waiting, missing and doubled folders apply unchanged. The answer's `sharedFolders` come from the record's `applied` after the start, which is what the container really got.

## Spine Actors / Main-Line Nodes

Computer tools, `ComputerManager`, `KeptComputers`, `SharedFolders`, `ComputerDocker`.

## Ownership Map

```text
ComputerManager (src/computers/computer-manager.ts; existing, modified)
- Decides: Now: who may use a computer; command limits; idle. After: also which creation a request is, and whether an agent's stop is admitted
- Holds or writes: Now: use times. After: also the number of commands per computer (memory only)
- Creates: none. Starts: the idle sweep. Publishes to: none itself
- Used by: DS-001, DS-002, DS-003
- Does not own: a kept computer's lifecycle (KeptComputers); folder rules (SharedFolders)

KeptComputers (src/computers/computer-kept.ts; existing, modified)
- Decides: Now: names, the kept limit, start, stop, edit, delete. After: also what a run's named creation leaves behind
- Holds or writes: starts, notes; kept records through the steps
- Creates: kept computers' IDs and folders. Starts: start sequences. Publishes to: none
- Used by: DS-001, DS-002
- Does not own: who the caller is, running commands (ComputerManager)

SharedFolders (src/computers/shared-folders.ts; existing, modified)
- Decides: Now: the list and how a request resolves. After: also which list entry a request names
- Used by: DS-001. Does not own: computers

createdComputerOf (src/computers/computer-views.ts; planned function)
- Decides: the create answer's form, for both kinds. Holds, creates, starts, publishes: none
```

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility |
| --- | --- | --- | --- |
| Closing the browser | DS-006 | `KeptComputers.stop` | `closeBrowser` in `computer-browser-close.ts` |
| Work-journal lines | DS-001, DS-002 | Computer tools | `Create computer "<name>"`, `Stop computer <id or name>` |
| Tab refresh | DS-002 | `ComputersPanel` | `stop_computer` joins create and destroy |

## Existing Capability / Subsystem Reuse Check

| Need | Search | Found | Decision |
| --- | --- | --- | --- |
| Lasting computer | "kept", "volume", `owner.kind` | `KeptComputers` | Reuse |
| Stop | "stop(" in `src/computers` | `KeptComputers.stop` | Extend by `admit` and the browser's closing |
| Close the browser | "9222", "cdp", "devtools", "Browser.close" in `src` | `ComputerReadiness` asks DevTools whether it answers; nothing closes it | New function beside it; the address stays readiness's |
| "In use" | "lastUsedAt", "recordUse", "busy", "running command", "inUse" | Only times of last use; they cannot tell that a command runs now | Add to `ComputerManager`, which runs the commands |
| Folder request to list name | `nameInComputer`, `listedNames` | `computer-views.ts` maps back for display only | Extend `SharedFolders` |

## Main Domain Subject Naming Check

`stop_computer` pairs with `destroy_computer`; `COMPUTER_IN_USE` is new and unused elsewhere. The glossary entry is updated in the same change.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason Or Owner | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | The create answer | `computer-temporary.ts` `startTemporary`; a named creation | One owner | `createdComputerOf` | Extracted |
| 1 | 4 running refusal | `computer-temporary.ts` `create`, `computer-kept.ts` `start`, `createForRun` | Separate owners for the check: each runs in the step that writes its own record. One owner for the number (`COMPUTER_LIMITS`) and for the text an agent's creation gets | `runningFullForCreation()` in `computer-refusal.ts`, used by both creations | The temporary text changes too: it is outdated once agents can stop computers |
| 1 | Run still active | `computer-temporary.ts` `create`, `createForRun` | One owner | `deps.isRunActive`; each asks it in its own record step | - |
| 1 | Making a kept record | `create`, `createForRun` | One owner | private `add` | Shared |
| 1 | In use now, last use | `commands`, `lastUsedAt` | Separate owners | Different facts: a command may run for 10 minutes (`EXEC_MAX_SECONDS`), while `lastUsedAt` serves the idle rule. Changing the idle time touches only the second | - |
| 2 | Cleanup of a creation | `add`, `createForRun` | One owner | `takeBack` | Shared |
| 3 | All of the above | - | - | Nothing new | - |

## Ownership Boundaries

Tools and routes call only `ComputerManager`. `admit` is a question asked by `KeptComputers.stop` inside its step; the sequence stays its own.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass |
| --- | --- | --- | --- |
| `ComputerManager` | `KeptComputers`, `TemporaryComputers`, the steps | Computer tools, REST routes | A tool that imports `computer-kept.ts` |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `src/agent-tools/computers/*` | `src/computers/computer-process-binding.ts` | DS-001 to DS-003 | Allowed (exists) |
| `computer-manager.ts` | `shared-folders.ts` (type `SharedFolders`) | DS-001 | Allowed (exists) |
| `computer-kept.ts`, `computer-temporary.ts` | `computer-views.ts` | `createdComputerOf` | Allowed (exists) |
| `computer-views.ts` | `computer-calls.ts` (type), `computer-container-spec.ts` (`pathInComputerOf`) | `createdComputerOf` | Allowed (new) |
| `computer-calls.ts`, `computer-container-spec.ts` | `computer-views.ts` | - | Forbidden (cycle) |
| `computer-kept.ts` | `computer-browser-close.ts` | DS-006 | Allowed (new) |
| `computer-browser-close.ts` | `computer-docker.ts` (type), `computer-readiness.ts` (`CDP_VERSION_URL`) | DS-006 | Allowed (new) |
| `computer-kept.ts` | `computer-manager.ts` | - | Forbidden (back edge) |

Runtime contracts: None. New process-wide bindings: None; `isRunActive` is passed to `createForRun` by the manager, which already receives it.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `ComputerManager.create(caller, input)` | A new computer | Named or temporary | `CreateComputerInput`: `{ name: null, sharedFolders, autobyteus }` or `{ name, sharedFolders, autobyteus: null }` |
| `ComputerManager.stopIn(caller, selector)` | A kept computer | An agent's stop | `ComputerSelector` |
| `KeptComputers.createForRun(input, run)` | A kept computer | Create and wait until ready | `{ name, folders }`, `{ isRunActive }` |
| `closeBrowser(docker, computerId)` | A computer's Chromium | Close it and wait until it has ended | computer ID; `Pick<ComputerDocker, "exec">` |
| `KeptComputers.stop(id, reason, admit?)` | A kept computer | Stop | computer ID; `reason` gains `"agent"` (log only) |
| `SharedFolders.listNamesFor(requests, applied)` | List entries | Requests to list names | `FolderRequest` |

`parseCreateComputerInput` trims `name`, refuses an empty or non-text one, and refuses `name` together with `autobyteus`: "A computer with a name is a plain one: leave out autobyteus, or leave out name for a temporary computer with AutoByteus." The name's rules stay in `keptName`.

## Interface Boundary Check

All: one responsibility, explicit identity, low selector risk.

## Subsystem / Capability-Area Allocation

Everything extends `src/computers`, `src/agent-tools/computers` and the web's computer files. Nothing new.

## Reusable Owned Structures Check

`createdComputerOf(record, node)` replaces the object built in `startTemporary`. The selector parsing (exactly one of ID and name) moves into one private function in `computer-tool-contract.ts`, used by run and stop.

## Target Subsystem / Folder / File Mapping (final file responsibilities)

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-server-ts/src/computers/computer-manager.ts` | Modify | Route a creation; `stopIn`; `commands`; `runIn` registers and re-reads in a step |
| `…/computers/computer-kept.ts` | Modify | `add`, `takeBack`, `createForRun`, `remaining`, `stop`'s `admit` and `closeBrowser`; its `docker` dependency gains `exec`; neutral refusal texts |
| `…/computers/computer-browser-close.ts` | Add | `closeBrowser` and its script |
| `…/computers/computer-readiness.ts` | Modify | Export `CDP_VERSION_URL` |
| `…/computers/computer-temporary.ts` | Modify | Use `createdComputerOf` and `runningFullForCreation()` |
| `…/computers/computer-views.ts` | Modify | `createdComputerOf` |
| `…/computers/computer-calls.ts` | Modify | Input union; `name` in the answer |
| `…/computers/shared-folders.ts` | Modify | `listNamesFor` |
| `…/computers/computer-refusal.ts` | Modify | `COMPUTER_IN_USE`; `runningFullForCreation()` |
| `…/computers/computer-settings.ts` | Modify | `maxKept: 8` |
| `…/computers/computer-records-store.ts`, `computer-record-steps.ts`, `computer-container-spec.ts`, `src/api/rest/computers.ts`, `src/compositions/computer-composition.ts` | Keep | - |
| `…/agent-tools/computers/computer-tool-contract.ts`, `computer-tool-manifest.ts`, `computer-native-tools.ts` | Modify | `name`; `stop_computer`; texts |
| `…/agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts` | Modify | Its comment only; it maps the manifest |
| `…/agent-work-journal/rendering/platform/computer-tool-converters.ts` | Modify | The two lines |
| `autobyteus-web/utils/computerToolResult.ts` | Modify | `stop_computer` refreshes the tab |
| `autobyteus-web/stores/managedComputersStore.ts` | Modify | Fallback limit 8 |
| `autobyteus-web/components/workspace/tools/ComputersPanel.vue` | Modify | Its comment only |
| `autobyteus-web/localization/messages/{en,zh-CN}/sharedFolders.ts` | Modify | Four texts each |
| `GLOSSARY.md`, `autobyteus-server-ts/docs/modules/computers.md`, `autobyteus-web/docs/workspace_layout.md`, `docs/custom-application-development.md` | Modify | The new behavior; an application's agents cannot use `name` or stop the user's |
| Tests: `computer-browser-close.test.ts` (new), `computer-kept.test.ts`, `computer-manager.test.ts`, `shared-folders.test.ts`, `computer-tool-contract.test.ts`, the converters' and web tests of these files, `computer-engine-shared-kept-live.e2e.test.ts` | Modify | Below |

## Texts

**`create_computer`**: after the `autobyteus` lines, add: "name (optional): a computer that stays, for work to come back to or when the user asks for one: a plain computer in the user's list under this name, with its files and logins kept when it stops. Later, any of the user's agents uses it by name. Only the user deletes it, and at most 8 can stay: at the limit use one of them, or ask the user to delete one. sharedFolders are then whole listed folders ({name}, never path)." The lifetime sentence becomes: "Without a name it is temporary: removed after 30 minutes without use and when this node restarts; afterwards its computerId gives COMPUTER_NOT_FOUND: create a new one. Destroy it with destroy_computer when you are done. Before you create one with a name, look in list_computers: the user may already have it."

**`stop_computer`**: "Stop a computer that stays (one with a name in list_computers) when you are done: its files, logins and settings are kept, and run_in_computer starts it again. Programs still running in it end. Give computerId or computerName, exactly one. Refused (COMPUTER_IN_USE) while it starts or a command runs in it. Do not stop it while the user works on its screen or a run you delegated to it is still working. A temporary computer is not stopped: destroy it. Returns the computer as list_computers shows it."

**`run_in_computer`, `destroy_computer`, `list_computers`**: "a computer the user made" becomes "one of the user's computers". `list_computers` adds "whoever created them", and ends "never delete, rename or change one".

**Refusals**
- `COMPUTER_IN_USE`: "A command is running in <name>: nothing was stopped. Try again when it has ended." or "<name> is starting: nothing was stopped. Try again when it runs."
- Stop on a temporary one: "Computer <id> is temporary: destroy it with destroy_computer when you are done. Only a computer created with a name can be stopped and used again."
- `COMPUTER_KEPT_LIMIT_REACHED`, read by agents and in the New computer dialog: "8 computers stay on this node, the most there can be: one must be deleted first, in Settings → Extensions → Computer Engine." An agent knows from the tool text that this is the user's to do.
- `COMPUTER_NAME_TAKEN`, read by both: "A computer named <name> already exists: use that one, or choose another name."
- `COMPUTER_LIMIT_REACHED` for an agent's creation, named or temporary: "4 computers are running, the most at a time, so none was created. Stop one that is no longer needed (stop_computer; destroy_computer for a temporary one of yours), or ask the user to stop one."
- A folder inside AutoByteus-Shared, by name: "'<name>' is a folder inside AutoByteus-Shared, and a computer that stays gets whole listed folders only: give {name: \"autobyteus-shared\"} for all of it, or leave out the computer's name for a temporary computer."
- A folder by path: "A computer that stays gets whole listed folders by {name}, without path. For a folder inside a listed one, give the listed folder's name for all of it, or leave out the computer's name for a temporary computer."
- `COMPUTER_START_INTERRUPTED` for a named creation: today's sentence, then "It stays in the user's list, stopped: run_in_computer starts it when it is needed." or, when it is gone, "It no longer exists."
- Not found in the user's routes: "There is no computer <id> in the user's list on this node."
- Application's agent with a name: "An application's agents create only temporary computers: leave out name."

**App**

| Key | English | Chinese |
| --- | --- | --- |
| `computers.empty` | A computer is a Linux desktop with a browser, where agents browse and work. Agents make temporary ones when they need one. Make one here, or ask an agent to make one for you, and it stays, with its logins. | 电脑是带浏览器的 Linux 桌面，智能体在其中浏览网页和工作。智能体需要时会自己创建临时电脑。在这里新建一台，或让智能体为你创建一台，它就会保留下来，连同其中的登录。 |
| `computers.restartDialog.kept` | Your computers stop and keep everything. | 你的电脑会停止，其中的一切都会保留。 |
| `computerEngine.update.stops` | Running computers stop; agents' temporary computers close. Your computers stay. | 正在运行的电脑会停止；智能体的临时电脑会关闭。你的电脑会保留。 |
| `computerEngine.removeWithKept` | This removes its virtual machine from {{node}}, with your computers: | 这会从 {{node}} 移除它的虚拟机，连同你的电脑： |

## Legacy Removal Policy (Mandatory)

- Obsolete paths: none. Compatibility wrappers kept: None.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| The answer object in `startTemporary` | Second builder | `createdComputerOf` |
| `mkdir` before the step in `KeptComputers.create` | Leaves a folder after a refusal | `mkdir` after the step in `add` |

Dead code in the touched files: none found.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Replacement |
| --- | --- | --- |
| Close the browser by signal or `supervisorctl` | Rejected: AppArmor in the engine's VM blocks it, and with it off the login was still lost (API-13) | DevTools |
| Wait 30 s before a stop | Rejected: slow for every stop | DevTools |
| Close every tab over DevTools' HTTP address | Rejected: many calls, and it closes the browser only as a side effect | `Browser.close` |
| A `keep: true` flag beside `name` | Rejected: two fields for one fact | `name` alone |
| A third owner kind "kept by an agent" | Rejected: no rule differs | `owner.kind: "user"` |

## Change / Refactor Sequence

1. `computer-settings`, `computer-refusal`, `computer-calls`, `createdComputerOf`.
2. `SharedFolders.listNamesFor`; `KeptComputers`; `ComputerManager`; their unit tests.
3. Tools, journal lines, web, docs.
4. The real-engine case.
5. SR-013: `computer-browser-close.ts`, `KeptComputers.stop`, their tests, the "Kept across stops" lines of `docs/modules/computers.md`, and CR-001's two comments.

## Key Tradeoffs

- A named computer is fully the user's: simple and safe, but an agent cannot clean up one it made by mistake. Eight places and Settings cover that.
- Commands are counted in memory: after a node restart none runs, because every computer was stopped.

## Risks

- A login that a site keeps only for the browser's session ends with the stop, as when a browser is closed on any computer. It was lost before this change too (measured).
- A login made in the last half minute before AutoByteus quits, Restart now, or the engine's Off or Update is still lost (FU-910-11).
- An agent stops a computer while a person works on its screen, or while a delegated run works inside one with AutoByteus. Accepted (DEC-005, Non-Goals); the tool text asks the agent not to.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, UC-009 | Pass | - |
| UC-002 | Pass | - |
| UC-003 | Fixed | The first draft checked for commands before the stop's step, and a command could start in between. Both now meet in the steps' queue (DS-004) |
| UC-004, UC-010 | Pass | - |
| UC-005 | Fixed | `resolveKept` would silently leave out a waiting or missing folder: `listNamesFor` uses `resolveForComputer`'s refusals. The `mkdir` moved after the step |
| UC-006, UC-007, UC-011 | Pass | Ordinary kept record |
| UC-008 | Fixed | An interrupted start must not delete what the user stopped. SR-003: the engine's stop, AutoByteus closing and folders that cannot be made have their rows (AR-001) |
| Every refusal of UC-005 read as the agent, and as the user | Fixed | SR-003: each names a next step that works (AR-002) |
| UC-008, UC-002 with the user's Delete | Fixed | SR-004: a record being removed counts as gone in every answer (AR-004) |
| UC-002, UC-006, UC-011 with a fresh login | Fixed | SR-013: DS-006. Walked for the agent's, the user's and the idle stop, Restart, a stop during a start, a browser that does not answer, and both kinds of computer |
| Overlap, dependencies, inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: None (feature). For CR-002: MKC-02 and MKC-04 of the real-engine suite, red at `1f3d5ce406`.
- DS-006, unit tests: the exec comes before Docker's stop, for the reasons `agent`, `user` and `idle`; a failed or timed-out exec still ends `stopped`, with a warning; a computer stopped while `starting` gets no exec; `closeBrowser` throws on a non-zero exit. The harness records every `exec`, so tests that count or script the next `exec` across a stop need a look.
- DS-006, real engine: MKC-01 to MKC-04 as they are. In MKC-03 or a new short case, a login followed at once by the **user's** Stop is kept.
- Unit tests, with the existing harness and `deferred()`: every row of AC-002 to AC-007. For AC-006 (d) build a second harness on the same data folder, as the existing restart tests do. For a Delete during a creation and during an agent's stop, hold Docker's `remove`, so the record is still `removing`, and check the message of each. For AC-003 hold `docker.exec`; hold the start's `waitForBrowser`; and queue a stop and a command in both orders.
- Real engine (AC-001, AC-002): extend `computer-engine-shared-kept-live.e2e.test.ts` with one case that uses its login page: an agent creates "Marketing computer", writes a file, signs in, stops it; the node restarts; another run uses it by name. Run it only from a test-owned node with its own data folder and engine (`TESTING.md`, Computers). The user's node, his computer "Reseach" and his VM are never touched. One heavy run at a time.
- Every tool-list expectation gains `stop_computer`: `git grep -n "list_computers"`.
- The single-stop test (AC-010): `AgentRunService.terminateAgentRunAsOwner` now ends in `lifecycleService.terminateAsOwner`, which asks the manager's `getActiveRun` and answers `not_active`. The harness passes `{}` as `lifecycleService`. Give it the real `StandaloneAgentRunLifecycleService` with its transitions and the fake manager, as `08b4565549` did in `tests/unit/agent-execution/agent-runs/owner-and-routed-stop.test.ts`. Keep every assertion of the case.
- The stream check (AC-012): the two account-switch suites do wait. They open streams with `node.open` of `tests/e2e/helpers/runtime-accounts-e2e-node.ts`, which awaits `waitConnected`; the check reads only the suite's own text. Teach the check that a suite using `startRuntimeAccountsNode(` waits, and assert in the same file that this helper's source still calls `waitConnected(`. No exemption: they do not send early.
- The access scenarios (AC-011), without NAS-86 (DEC-014): for each row, find the existing Key Vault sharing test whose assertions prove it and put the ID in its name. Write the missing ones at the API. Never name an ID in a test that does not prove it.
