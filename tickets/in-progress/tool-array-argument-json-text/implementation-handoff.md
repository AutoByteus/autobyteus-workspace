# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: `Small` / `Low` after design: direct implementation, no architecture review (handoff rule for Small/Medium with Low); the user asked for this fix ahead of autobyteus-83
- Requirements doc: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/requirements-doc.md` (SR-002, Approved)
- Investigation notes: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/investigation-notes.md`
- Solution revision record: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/solution-revision-record.md` (SR-001, SR-002)
- Design spec (required on every route): `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/design-spec.md` (SR-002, Ready)
- Supplemental task artifacts: `probes/prb-001-json-text-array.test.ts` (the reproduction this work started from); `handoff-implementation-sr-001.md`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial implementation; SR-002 arrived from the Solution Designer while SR-001 was being implemented, so one implementation covers both)

## Current Implementation Summary

On the native runtime, an array or object argument the model writes as JSON text is accepted as the value it spells (REQ-001), and when any native tool refuses its arguments the model reads one plain message instead of the internal one (REQ-002). `send_message_to`'s `reference_files` example is a JSON list (REQ-004). Nothing else is accepted that was refused before (REQ-003).

- `BaseTool.coerceValueRecursively` parses a string for an array/object parameter when its trimmed text is JSON of that type, then coerces the parsed value like one that arrived parsed. Text that does not parse, or parses to another type, stays text and validation refuses it.
- `BaseTool` collects the argument problems (`missing`, `type`, `enum`, `pattern`) and throws `ToolArgumentsError` carrying the plain message from the new `tool-argument-feedback.ts`. The old validation accept/refuse rules are unchanged.
- `ToolPhase.prepareToolExecution` answers a `ToolArgumentsError` with its message alone; a `call_tool` call still gets the tool's schema appended (`withArgumentsHelp`, unchanged); the tool log and the diagnostic event keep the `Error preparing tool …` text.
- Implementation cycle: `Initial`
- Implementation revision record: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

The message the model reads now (a failed tool result reaches the model as `Error: <text>`, which the prompt renderers add to every failed tool result, `native-tool-payload-format.ts:26` and `openai-chat-renderer.ts:189`; unchanged):

```
send_message_to was not run: its arguments do not fit.
- reference_files must be a list of strings, for example ["text"]; you sent a string "notes-….md". Send the list itself, not text.
Call send_message_to again with corrected arguments.
```

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk (Mandatory)" (SR-002)
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: five source files (four in `autobyteus-ts`, one description string in `autobyteus-server-ts`), none above 450 lines; no contract, persistence, security, concurrency or ownership change. The escalation trigger ("a caller or test that relies on a string reaching an array/object parameter, or on the message text") was checked: no string reached an array/object parameter before (validation refused every one); the message text had no reader in code (repository-wide search, tickets excluded, including skills, scripts, docs, web and the gateway); eight existing test files asserted it and were rewritten to the new wording (the ripple the design named). IMP-03, IMP-07, IMP-08 show no failure that the change causes.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E` (the returned handoff rule decides the recipient)
- Lightweight implementation self-review completed for the direct route: `Yes`. Read the full diff against the design's Ownership Map, Concrete Shape and Removal Plan: one coercion owner; the wording has one owner; no duplicate of a rule (the missing-required rule and the JSON-type-name mapping each have one home in `parameter-schema.ts`); the removed code (`try/catch`, `validateAgainstSchema`, `validateValue`, `mapJsonType`) leaves no dead code; no new indirection (no wrapper, no port); file sizes within the guardrails; tests assert exact messages for each refusal kind.
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | An array/object argument written as JSON text is accepted as that value (REQ-001; AC-001, AC-002) | model tool call (direct or through `call_tool`) → `ToolPhase.prepareToolExecution` → `BaseTool.prepareExecution` → `coerceValueRecursively` (JSON text → array/object, then recursion) → validation → `_execute`; `autobyteus-ts/src/tools/base-tool.ts` | PRB-001 red on base with the designer's exact error, green on the fix (IMP-01); unit tests for the recorded text, object text, nested object property, items of an array given as text (IMP-02) |
| UC-002 | Any native tool's refusal is one plain message (REQ-002; AC-003) | `BaseTool.findArgumentProblems` / `findValueProblem` → `toolArgumentsRefusal` (`autobyteus-ts/src/tools/tool-argument-feedback.ts`) → `ToolArgumentsError` → `ToolPhase.prepareToolExecution` answers `error.message` (`autobyteus-ts/src/agent/loop/tool-phase.ts`), `call_tool` still gets the schema | Exact message per kind in unit tests on `ToolPhase` with a real `BaseTool` subclass (list as text, `{}` for a list, `[1]` for an object, missing, enum, integer text, pattern, several problems); the tool does not run; log and diagnostic event keep the prefixed text (IMP-02); the model reads the same message on a built server, directly and through `call_tool` (IMP-09, AJT-E2E-003) |
| UC-003 | Every other argument is handled as before (REQ-003; AC-004) | unchanged branches of `coerceValueRecursively` and of validation | String parameter keeps `"[1,2]"`; integer/float/boolean coercion; real array and object; `""` for an array; the existing `base-tool.test.ts` cases pass (IMP-02); whole suites pass except failures that also fail on base (IMP-03, IMP-07, IMP-08) |
| UC-004 | `send_message_to` with `reference_files` as JSON text delivers its files, locally and to a peer node (REQ-001, REQ-004; AC-005, AC-006) | tool call → `BaseTool` coercion → `AutoByteusSendMessageToTool._execute` → dispatcher → delivery (copy to the peer as today); `autobyteus-server-ts/src/agent-communication/services/send-message-to-tool-contract.ts` (the example) | Built server, two paired nodes, scripted model, both call forms: accepted, the receiver's model reads the file under "Reference files:", the peer's copy holds the sender's bytes, each node's log line lists its own path (IMP-09, AJT-E2E-001/002); AC-006 unit test (IMP-02); AC-005 is red on the base source (IMP-09) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Source (commit `99b5d5457e`):
- `autobyteus-ts/src/tools/base-tool.ts`: JSON-text rule in `coerceValueRecursively`; `findArgumentProblems` / `findValueProblem` replace `validateAgainstSchema` / `validateValue`; the unreachable `try/catch` and the private `mapJsonType` are gone (350 lines).
- `autobyteus-ts/src/tools/tool-argument-feedback.ts` (new, 179 lines): the model-facing refusal wording for every native tool; `ArgumentProblem`.
- `autobyteus-ts/src/agent/loop/tool-phase.ts`: three lines in `prepareToolExecution` (449 lines).
- `autobyteus-ts/src/utils/parameter-schema.ts`: `ParameterSchema.getMissingRequiredParameters` (`validateConfig` uses it) and the exported `parameterTypeOfJsonType`.
- `autobyteus-server-ts/src/agent-communication/services/send-message-to-tool-contract.ts`: `reference_files` example as a JSON list.

Tests:
- `autobyteus-ts/tests/unit/tools/base-tool.test.ts` (AC-001, AC-002, AC-004, exact refusals), `tests/unit/tools/tool-argument-feedback.test.ts` (new: wording), `tests/unit/agent/loop/tool-phase-arguments-mismatch.test.ts` (AC-003 on `ToolPhase`; four old-text assertions rewritten).
- Old refusal text rewritten to the new wording in: `tests/unit/agent/tool-search/agent-tool-search.test.ts`, `tests/integration/tools/file/read-file.test.ts`, `tests/integration/tools/file/write-file.test.ts`, `tests/integration/agent/runtime/agent-runtime.test.ts`, `autobyteus-server-ts/tests/unit/agent-tools/published-artifacts/publish-artifacts-tool.test.ts`, `autobyteus-server-ts/tests/e2e/applications/native-application-tool-search.e2e.test.ts` (assertion (e) and its header).
- `autobyteus-server-ts/tests/unit/agent-tools/team-communication/send-message-to.test.ts` (AC-006).
- `autobyteus-server-ts/tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts` (new: AC-005 and AC-003 on built nodes).

## Important Assumptions

- The wording follows the design spec's Ownership Map literally, including the received-value words (`a number`, `true or false`, `a list`, `an object`, `null`) and the example values; where the spec was silent: a list of unknown items reads `a list of values` with example `[]`; list items given as a JSON Schema (as `GenericMcpTool` tools can have) are worded from their `type`, `properties`, `required` and `enum`; a required parameter that is `null` is a `type` problem (`you sent null`); text is cut at 60 characters with `…` inside the quotes, written on one line with its quotes and line breaks escaped.
- `JSON.parse(text.trim())` decides; the design's "starts with `[` / `{`" guard is not written separately: a JSON array or object always starts with one, so it changes no result.

## Known Risks

- `BaseTool` is shared by every native tool (R-001). The set of accepted values grows only by JSON text of the declared type (a string that validation refused before); every other accepted value gets the same result. The refusal text changes for every native tool, including `GenericMcpTool`; no code reads it (searched), eight existing test files asserted it and were rewritten.
- A failed tool result still reaches the model as `Error: <text>`: the prompt renderers add `Error: ` to every failed tool result (`native-tool-payload-format.ts:26`, `openai-chat-renderer.ts:189`). It is a shared rendering of all tool errors, not the removed `Error preparing tool …` prefix, and was left alone; say if REQ-002's "no internal prefixes" is meant to cover it.
- The Agent Tools MCP surface of the other runtimes is untouched (FU-001).
- Environment failures that also fail on the base commit are in `follow-ups.md`: FU-002 (tests that rely on file modes fail as root), FU-003 (node-pty `spawn-helper`), FU-004 (private network tests in a container), FU-005 (two jsdom suites do not load), FU-006 (ETag test on Linux timestamp ticks). All marked urgent per the team rule (each fails on the base commit); the Solution Designer was told of them in two messages during the round.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix`
- Reviewed root-cause classification: `Missing Invariant` (the coercion owner did not apply "text that spells the declared type is that value" to arrays and objects)
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`, with the two deviations below
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: deviations decided during implementation, both without effect on behavior: (1) `parameter-schema.ts` is touched although the design's Change Scope does not list it: the missing-required rule (`validateConfig` and the new wording both need it) and the JSON-type-name mapping (`BaseTool` and the wording both need it) each have one owner there, instead of a second copy in `BaseTool` or the wording module (Core Principle 10); (2) `ToolArgumentsError` stays a plain message-carrying error: the design's Ownership Map says it carries the problems, but nothing reads them (the tool phase uses only the message; Principle 3, a field nothing reads stays out), so none are added.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (the `try/catch` around the integer/float/boolean coercion, `validateAgainstSchema`, `validateValue`, `BaseTool.mapJsonType`)
- Dead code found elsewhere, added to `follow-ups.md`: None (FU-002..FU-006 are tests that fail on the base commit, not dead code)
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (`ArgumentProblem` is a two-variant union: `missing` carries no received value)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes` (largest: `tool-phase.ts` 449, `base-tool.ts` 350; the largest changed-line delta is `base-tool.ts`, about 150 lines)
- Notes: none

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected`
- Design-spec decision reference: `design-spec.md`, Data Contract ("N/A: no stored or exchanged shape changes")
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: N/A
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Worktree `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text`, branch `codex/tool-array-argument-json-text` (push guarded, `pushRemote no_push`), code commit `99b5d5457e`; base `origin/personal` `0d5ff8db68`.
- Machine: Linux container, uid 0, Node v22.23.5, pnpm 10.28.2 through a corepack shim (no `pnpm` on `PATH`); `pnpm install --frozen-lockfile --offline` for the whole workspace, `pnpm -C autobyteus-server-ts build` and `test:integration:prepare` built `autobyteus-ts/dist`, `autobyteus-server-ts/dist` and the application packages; `nuxt prepare` for the web typecheck. Build output (`dist/`) and `node_modules` are untracked and not committed.
- During the work, the `autobyteus-ts` `dist` was rebuilt from the base source to run AC-005 and six server tests against base, and rebuilt from the commit afterwards; the worktree matches the commit (`git diff HEAD -- autobyteus-ts/src autobyteus-server-ts/src` is empty).

## Checks Run

All on commit `99b5d5457e` of the ticket branch unless the row says otherwise; environment: Linux container, uid 0, Node v22.23.5. Evidence files are in `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | PRB-001: `cd autobyteus-ts && ABTS_SRC=<src> node_modules/.bin/vitest run --root tickets/in-progress/tool-array-argument-json-text/probes`, on the base source and on the fix | base source `0d5ff8db68` (exported with `git archive`) and `99b5d5457e` | Linux, Node v22.23.5 | `BaseTool` coercion | REQ-001, AC-001 | Pass (red on base, green on the fix) | `IMP-01-prb-001-base.log`, `IMP-01-prb-001-fixed.log` | base: `ERROR Invalid arguments for tool 'send_message_to': Invalid value for parameter 'reference_files': '["/home/autobyteus/workspace/autobyteus-web-protot...'. Expected type compatible with array.` and `Tests  1 failed \| 1 passed (2)`; fix: `Tests  2 passed (2)` |
| IMP-02 | `autobyteus-ts`: `vitest run tests/unit/tools/base-tool.test.ts tests/unit/tools/tool-argument-feedback.test.ts tests/unit/agent/loop/tool-phase-arguments-mismatch.test.ts tests/unit/agent/tool-search/agent-tool-search.test.ts tests/integration/tools/file tests/integration/agent/runtime/agent-runtime.test.ts`; `autobyteus-server-ts`: `vitest run tests/unit/agent-tools/team-communication/send-message-to.test.ts tests/unit/agent-tools/published-artifacts/publish-artifacts-tool.test.ts tests/unit/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.test.ts` | `99b5d5457e` | Linux, `env -i` | `base-tool.ts`, `tool-argument-feedback.ts`, `tool-phase.ts`, `parameter-schema.ts`, `send-message-to-tool-contract.ts` | AC-001..AC-004, AC-006 | Pass | `IMP-02-unit-tests.log` | `Tests  183 passed (183)` (12 files) and `Tests  35 passed (35)` (3 files) |
| IMP-03 | `cd autobyteus-ts && env -i PATH=$PATH HOME=<temp> node_modules/.bin/vitest run` (whole suite) | `99b5d5457e`; the 2 failing files also on base `0d5ff8db68` | Linux, uid 0 | every `autobyteus-ts` module | REQ-001..REQ-003 | Fail: 3 tests, none caused by this change; the same 3 fail on the base commit (FU-002, FU-003) | `IMP-03-autobyteus-ts-whole-suite.log` | `Test Files  2 failed \| 404 passed \| 28 skipped (434)`, `Tests  3 failed \| 2583 passed`; failures `rejects an existing inaccessible absolute cwd …` (2) and `repairs non-executable node-pty spawn-helper …` |
| IMP-04 | `cd autobyteus-ts && node_modules/.bin/tsc -p tsconfig.build.json --noEmit`; `node_modules/.bin/tsc -p tsconfig.json --noEmit` | `99b5d5457e` | Linux | the `autobyteus-ts` build and its tests | all | Pass | `IMP-04-autobyteus-ts-typecheck.log` | build config exit 0; `tsconfig.json` 204 errors, equal to base 204, none in the changed files |
| IMP-05 | `pnpm -C autobyteus-server-ts typecheck` | `99b5d5457e` | Linux | server `src` and tests against `autobyteus-ts` | all | Pass | `IMP-05-server-typecheck.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`, `[typecheck] PASS` |
| IMP-06 | `pnpm -C autobyteus-web exec nuxt prepare`; `pnpm -C autobyteus-web typecheck`; `guard:web-boundary`; `guard:localization-boundary`; `audit:localization-literals` | `99b5d5457e` | Linux | the web typecheck compiles server source and fixtures | all | Pass | `IMP-06-web-typecheck-and-guards.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `[typecheck] PASS`; both guards `Passed.` |
| IMP-07 | `pnpm -C autobyteus-server-ts test:unit` (whole suite); then the six failing files on the base source: `pnpm exec vitest run <the six files> --no-watch` | `99b5d5457e`; the six files also on base source `0d5ff8db68` (checked out into the worktree, `autobyteus-ts` rebuilt, restored afterwards) | Linux, uid 0, container | every server module | REQ-001..REQ-004 | Fail: 6 tests in 4 files and 2 files that do not load, none caused by this change; the same files fail on the base source (FU-002, FU-004, FU-005, FU-006) | `IMP-07-server-unit-suite.log`, `IMP-07-base-six-files.log` | `Test Files  6 failed \| 1205 passed \| 5 skipped (1216)`, `Tests  6 failed \| 10212 passed \| 15 skipped`; base: `Test Files  6 failed (6)`, `Tests  6 failed \| 71 passed (77)` |
| IMP-08 | `pnpm -C autobyteus-server-ts test:integration:prepare`; `pnpm -C autobyteus-server-ts test:integration` | `99b5d5457e` | Linux | server integration with `autobyteus-ts` | all | Pass | `IMP-08-server-integration-suite.log` | `Test Files  101 passed \| 21 skipped (122)`, `Tests  595 passed \| 73 skipped (668)`, `exit 0` |
| IMP-09 | `env -i PATH=$PATH HOME=<temp> TMPDIR=/tmp SEND_MESSAGE_JSON_TEXT_E2E_EVIDENCE_DIR=<ticket>/evidence pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts --no-watch` (built `dist/app.js`, two paired nodes, scripted LM Studio endpoint); the same file with `autobyteus-ts/src` at the base source and `dist` rebuilt from it | `99b5d5457e`; red run: `autobyteus-ts/src` from `0d5ff8db68`, everything else as the commit | Linux, uid 0 | the built server: tool call → `BaseTool` → `send_message_to` → dispatcher → delivery (local and to a peer), refusal text as the model reads it | AC-005, AC-003, REQ-001, REQ-002, UC-004 | Pass (red on the base source) | `IMP-09-ac005-built-server.log`, `send-message-json-text-reference-files-built-server.json` | `Tests  3 passed (3)`; receipt: `"result": {"accepted": true, … "files_sent": 1}` for the peer, `Reference files:\n- <data-root>/beta/memory/agents/<run>/received_files/<sender>/peer-notes-AJT-PEER-DIRECT-….md`; refused: `send_message_to was not run: its arguments do not fit.\n- reference_files must be a list of strings, for example ["text"]; you sent a string "notes-…". Send the list itself, not text.`; base: `Tests  3 failed (3)` and `Error preparing tool 'send_message_to' … Expected type compatible with array.` |
| IMP-10 | `env -i PATH=$PATH HOME=<temp> TMPDIR=/tmp RUN_NATIVE_APP_TOOL_SEARCH_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/native-application-tool-search.e2e.test.ts --no-watch` | `99b5d5457e` | Linux | native runtime refusals of a listed tool and of application tools through a real host | UC-002, REQ-003 | Pass | `IMP-10-native-application-tool-search-e2e.log` | `Tests  4 passed (4)` |

- Base merged this round: `No`
- Not run, and why (left to API/E2E, gated, needs a live system): the whole server E2E suite (`pnpm test:e2e`, API/E2E's per TESTING.md); gated live-provider suites and real-model runs (the model is scripted; no provider credit needed); the isolated desktop and packaged layers (no web or desktop source changed); the fresh-start build check (no build input changed: no `package.json`, lockfile, tsconfig, script or workflow path in the diff); a real model writing a stringified list (the scripted model replays the recorded shape).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no rendered frontend or web source changed. The web typecheck and the three web guards were run because TESTING.md requires them for any TypeScript change (IMP-06).

## Downstream Coverage Hints / Suggested Scenarios

- Rerun AC-005 as a real run if a live model is available: a native agent (`claude-sonnet-5-5` was the one that failed) asked to send a file; the message and its file arrive, directly and after `search_tools` through `call_tool`.
- A tool refusal as the user sees it in the app: the tool card's error for a refused call now holds the plain message (no `Error preparing tool …`); a tool with an enum, an integer and a required list is the best subject. The web code was not changed and no reader of the old text was found; a look at the card is cheap.
- A configured MCP server's tool on the native runtime (`GenericMcpTool`, whose array items can be JSON Schema): refusal wording with an object-item list.
- Team and Org members: tools there go through the same `BaseTool`; one refusal from a member run.
- Preserved: a listed tool with a missing argument, an application tool's own refusal (execution path, wording unchanged, IMP-10), `search_tools` with a missing `query`.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required from API/E2E, not done here: the whole server E2E suite (`pnpm test:e2e` under `env -i`, TESTING.md), and the coverage investigation of the acceptance criteria (AC-001..AC-006) on its own terms. FU-002..FU-006 are red on the base commit on this machine; a run on this machine meets them again.
