# Implementation Handoff

Part 1 of autobyteus-927: the tools `start_evaluation_instance` and `stop_evaluation_instance`. Ready for source review.

## Upstream Artifact Package

All paths are in this ticket folder.

- Upstream review applicability and handoff-rule result: independent architecture review was selected (architecture risk
  `High`) and passed; the handoff rule for a `Large` or `High` package returns `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (part 1 approved, SR-047; parts 2 and 3 are not, so it says Draft as a whole)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md` (SR-049)
- Supplemental task artifacts: `probes/instance/`, `probes/revision/` (the designer's trials; not code)
- Design review report: `design-review-report.md` (ARCH-REV-003, round 3, `Pass`, 9.95/10)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `N/A`

## Current Implementation Summary

A new server area `autobyteus-server-ts/src/evaluation-instances/` starts this node's own server a second time with an
empty private folder, gives it the model access the node uses now, loads the caller's agent packages, and removes all of
it (process, test chats, folder) on a stop, a failed start, the end of the conversation, 60 idle minutes, app close, or at
the next start after a kill. Two built-in tools expose it to agents on every runtime. `ServerProcessShutdown` now treats a
broken parent channel as a stop. No page, no stored data of the node, no API of the node changes.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-047`, `SR-049`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Code: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch
  `codex/autobyteus-927-agent-evaluation-place`, not pushed. Implementation commits from `8c5c6bb348` to
  `6d5ade92b9` (the reviewed design ends at `91535cd232`).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one new area (10 files) and 6 more new files (tools, MCP adapter, composition, journal
  lines), about 1,400 added source lines and 1,100 test lines; keys go to a second server, processes are started and ended, and files in the user's home are
  deleted. No change in Key Vault, node access rules or runtime accounts (the design's escalation trigger).
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-014 | First test on a node: start, use, remove, no sign-in | tool → `EvaluationInstances.start` → folder and credential → `EvaluationInstanceModelAccess.environment` → `EvaluationInstanceProcess` → `fillInstance` (keys, packages, definitions) → answer; `stop` → one `remove()` path | Built app on macOS: Claude subscription with no key answers without asking; Codex, Antigravity, Grok too; nothing of their chats left (IMP-11, IMP-12) |
| UC-008 | A test that is not possible says what is missing | Refusals in `evaluation-instance-calls.ts`; a key that can't be put in: `keysNotCopied`; a missing login shows at the tested agent's first message, from the runtime itself | Seen for Claude (`RUNTIME_NOT_SIGNED_IN`, IMP-15); other runtimes not tried signed out |
| UC-007 | Several at once, up to 6 | limit checked and the entry registered in one synchronous step | unit (7th refused); two at once with real instances (IMP-03) |
| UC-009 | App closed or killed during a test | `close()` at app close; broken parent channel ends the instance; `sweepAtStart()` deletes what a killed app left | Built app: quit, kill, and crash of app and server (IMP-11) |
| UC-011 | Conversation stopped, deleted, archived | minute sweep: `EvaluationInstanceCaller.hasEnded` (`RootHistory.stateOf`), twice in a row | Stop seen with a real run (IMP-03); delete and archive by unit test of the same answer |
| UC-012 | Normal chats unchanged | tools only for agents that list them | Picked groups' tests pass (IMP-04, IMP-05) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-server-ts/`.

- `src/evaluation-instances/`: `evaluation-instances.ts` (the owner and its one removal path, start here),
  `evaluation-instance-model-access.ts` (environment table and keys), `evaluation-instance-contents.ts` (what a new
  instance is given), `evaluation-instance-process.ts`, `evaluation-instance-folder.ts`, `evaluation-instance-client.ts`,
  `evaluation-instance-caller.ts`, `evaluation-instance-run-records.ts`, `vendor-chat-removal.ts`,
  `evaluation-instance-calls.ts` (limits, refusals, answer types)
- `src/agent-tools/evaluation-instances/`, `src/agent-tools/mcp/providers/evaluation-instance-tools-mcp-adapter-provider.ts`
- `src/compositions/evaluation-instance-composition.ts`, `build-studio-server.ts`, `src/startup/agent-tool-loader.ts`
- `src/shutdown/server-process-shutdown.ts`
- Documents: `docs/modules/evaluation_instances.md` (new), `docs/design/node_access_model.md`, `agent_execution.md`,
  `agent_tools.md`, the modules `README.md`, `GLOSSARY.md`, `TEST-CATALOG.md`

## Choices Made Beyond The Design

For the reviewer to judge; none changes approved behavior.

1. `evaluation-instance-contents.ts` is one more file than the design's mapping: the owner would have carried two subjects.
2. Test chats: `~/.grok/sessions/*/<id>` entries are removed too (not in E-43's list), and the lines of a test chat are
   taken out of Grok's per-folder `prompt_history.jsonl`. The second **rewrites a file that may hold the user's own
   lines**: they are kept byte for byte, the file is replaced in one rename with its mode, and it is deleted only when
   nothing else is in it. A line Grok appends at exactly that moment would be lost. Without it the test's prompts stayed
   in the user's home (found by searching contents after the built-app run; AC-012).
3. Work-journal lines for both tools (`evaluation-instance-tool-converters.ts`): an existing completeness test requires them.
4. `close()` waits at most 7 s (`closeMs`) and runs beside `closeStudioProcessResources`, so the app's own end is not
   delayed by the sum of both.
5. The composition waits for the node ID first, so it does not race the creation of the node's identity, and sits after
   the computer manager's start (an architecture test guards the lines before it).
6. `RunningAgents.rootOf` answering nothing for a caller that is not an application's refuses the start with
   `EVALUATION_INSTANCE_UNAVAILABLE`, as the reviewer asked.

## Important Assumptions

- The caller passes copies of package folders it does not change during a test (design).
- An instance gets its node's environment. What the node's own process lacks, the instance lacks too: on macOS `claude`
  needs `USER` to reach its sign-in. The installed app has it; a test app started under `env -i` without `USER` does not.

## Known Risks

- **Socket paths in an instance.** The instance's folder makes its local control socket path 144 bytes (limit 103 on
  macOS), so the instance logs that the control socket and the private network caller socket were not opened. Nothing in
  part 1 needs them (the caller uses the credential). The design did not note it; the module doc does.
- **What stays after removal:** a vendor's own logs and databases that mention a folder path, empty project folders in
  `~/.claude` and `~/.grok`, and the design's "Limits To Tell The User".
- An agent or team member whose runtime is switched inside an instance keeps only its newest chat ID in the records; the
  earlier chat stays.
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

No new reciprocal folder pair. Three review findings, at folder depths 1, 2 and 3: the new area (and at depths 2 and 3
`agent-tools/evaluation-instances`) joins the server's existing cyclic group. Disposition: **accepted, same reason for all
three.** The area is called by `agent-tools` and `compositions` and reads the existing public owners (run records, Key
Vault catalog, runtime accounts, Codex client, settings names), all of which are already in that group. Staying outside it
would mean a port for each of them with one implementation, which forwards only.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (ten exports nothing imports; no unused
  declaration in a changed file, IMP-16)
- Dead code found elsewhere, added to `follow-ups.md`: FU-003
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes`. `build-studio-server.ts` is at 500 non-empty
  lines (the reviewer foresaw it); `evaluation-instances.ts` is new with 240 non-empty lines (263 added), one owner of one
  lifecycle, its contents step already in its own file (IMP-16).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Direct-use evidence or discard/rebuild result: `N/A`; the instance's folder is temporary and new
- Migration implementation and focused checks: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- **Web type gate (FU-002).** Inside this worktree `pnpm -C autobyteus-web typecheck`, and with it
  `pnpm isolated-app start --build`, runs out of memory, because the worktree lies inside another pnpm workspace
  (Solution Designer's analysis in `follow-ups.md`). The app used for IMP-11 was built by the build script's other steps,
  without the gate step; the gate ran separately (IMP-17).
- Start a test app with `USER` in the environment, or `claude` in it is not signed in.
- TESTING.md rule 4 says real keys are never imported into test instances; the design asks for a proof that a real key is
  copied into an evaluation instance, which is the feature itself. Not tried; API/E2E needs an evidence decision.

## Test Impact Plan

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

## Checks Run

"Mac" = this Mac, macOS 25.6.0 arm64, Node 22.23.1, load 29 to 39 on 10 cores. Evidence files are in `evidence/`.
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
| IMP-12 | the built `VendorChatRemoval` on the chats IMP-11's controls and instances left, by exact ID | `6d5ade92b9` | Mac, real vendor data | `vendor-chat-removal.ts` | AC-012 | Pass | `IMP-12-grok-prompt-history-removal.log` | 14 entries and 3 prompt histories → 0 |
| IMP-13 | `vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances` | `6d5ade92b9` | Mac, `env -i` | the area and tools | — | Pass | `IMP-13-feature-group.log` | 7 files, 58 passed |
| IMP-14 | the same joined probe on a server built from `git archive` in a container | `6d5ade92b9` | Ubuntu 24.04 aarch64, Node 22.23.5, root | the whole area without vendor runtimes, on Linux | AC-013, AC-023 | Pass | `IMP-14-linux-joined-run.log` | 28 PASS, 0 FAIL, "all checks passed" |
| IMP-15 | excerpt of the first built-app run (test app without `USER`) | sources of `ccc818a459` | Mac | a missing login is named | AC-025 | Pass | `IMP-15-missing-login-named.log` | `RUNTIME_NOT_SIGNED_IN`, "isn't signed in on the node this agent runs on" |
| IMP-16 | `tsc --noUnusedLocals --noUnusedParameters`; non-empty line counts of changed source files | `6d5ade92b9` | Mac | changed source files | — | Pass | `IMP-16-unused-and-sizes.log` | none in a changed file; largest 500 |
| IMP-17 | `pnpm -C autobyteus-web typecheck` in a checkout outside `/Users/normy/autobyteus_org` | `6d5ade92b9` | Mac | web | — | Pass | `IMP-17-web-typecheck-outside.log` | 0 production errors; test errors 84, the baseline |

- Base merged this round: `No`. `origin/personal` `6d2bf0d5a1` is 67 commits ahead; `git merge-tree` merges it without
  conflict (`GLOSSARY.md` changed on both sides).

- Not run, and why (left to API/E2E, gated, needs a live system):
  - Windows (the server runs in WSL): needs the WSL image of this branch, which CI builds. **The design makes it a
    condition of delivery.**
  - Linux with vendor runtimes, and the desktop app on Linux.
  - Added accounts of any runtime in an instance; a DeepSeek Harness run; the AutoByteus runtime with a real API key;
    image, sound and search keys; a real key by copying (see Environment notes).
  - Signed-out Codex, Antigravity, Grok; a Team run with a vendor runtime inside an instance (member chats: unit only).
  - The 60-minute rule with a real clock, a seventh real instance, an app update while an instance runs.
  - Other E2E suites; live-gated unit and integration files (listed in IMP-04 and IMP-05).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no frontend file changed; the calls show in the existing tool cards.

## Downstream Coverage Hints / Suggested Scenarios

- A Team tested in an instance with vendor runtimes, then removed: the designer's review found members' chats missed once
  (AR-002), and only a unit test covers it now.
- Old and new version tested at the same time from the same workspace folder on Grok: both instances' prompt lines go.
- Windows and Linux: the folder, the sweep after a killed node, and `nodeJsProgram` running a script.
- An added Antigravity account: the `agy` wrapper file is only unit tested.

## API / E2E / Executable Coverage Investigation And Execution Still Required

`api_e2e_engineer` picks its own groups and validates AC-012, AC-013, AC-023 and AC-025 independently, for each runtime
and operating system the design names. `probes/implementation/built-app.mjs` and `joined-run.mjs` can be reused.
