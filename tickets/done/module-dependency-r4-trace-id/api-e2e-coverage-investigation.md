# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (UC-001..004, REQ-001..004, AC-001..004)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (Small / Low, direct route; escalation trigger A2: the built server must resolve the core import)
- Supplemental Task Artifacts: `solution-handoff.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-001 Pass, selected by the user's standing rule DEC-004 although the route is direct)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (product commit **P = `4cd43dd36b`**, evidence IMP-01..IMP-22)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001 Pass 10/10, no findings, at `4a37360bcd`)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A — not applicable` (first validation, no delivery re-entry)
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001` (written when the result is complete)
- Current Investigation Round: 1 (first validation of this ticket's Round 4 candidate; autobyteus-98 Rounds 1–3 were validated in their own tickets)
- Trigger: implementation handoff of the Round 4 candidate from `/implementation_engineer` (19:26 UTC 2026-12-13) and CRR-001 Pass from `/code_reviewer` (19:28 UTC), which said API/E2E validation continues in parallel
- Prior Investigation Reviewed: the autobyteus-98 Round 3 investigation, report and progress log (another ticket, `module-dependency-r3-trace`) for the method only. No Round 4 case of mine existed before this file.
- Latest Authoritative Investigation: this file

Candidate under validation: branch `codex/module-dependency-r4-trace-id`, base `origin/personal` `fba99dbaf6`, HEAD `4a37360bcd0f309c04b4ea1ca38fe3866da95d3f`. The product delta base..HEAD is three paths, all in P (`git diff --name-only 4cd43dd36b HEAD` outside this ticket folder is empty, checked 2026-12-13T19:40Z):

- `autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer.ts` (the import line joins core's existing import and `id: input.id ?? createRawTraceId()`; the `node:crypto` import is gone)
- `autobyteus-server-ts/tests/unit/agent-memory/external-runtime-memory-writer.test.ts` (+2 cases)
- `autobyteus-server-ts/docs/modules/agent_memory.md` (one clause in item 4)

## Current Requirement And Design Basis

Task 98 group C asks for one production definition of the generic raw-trace ID `rt_<Date.now() ms>_<uuid>`. Core's `createRawTraceId` (`autobyteus-ts/src/memory/models/raw-trace-item.ts:54`) already built it and the server writer kept a second copy of the template. `ExternalRuntimeMemoryWriter.buildRawTrace` now calls the core function; behavior is meant to stay the same.

- AC-001 (UC-001): the generic format is built only in core; the server writer has no `randomUUID` import; the ticket module-cycles check shows no added pair; core and server typecheck; **the built server resolves the import** (design A2, DESIGN.md rule 12).
- AC-002 (UC-002, UC-003): with the clock fixed, records appended in the same millisecond get different IDs, each `^rt_<ms>_<uuid>$`; Codex/Claude-style and native turn-failure records both get such IDs.
- AC-003 (UC-004): a supplied ID (the `rt_runtime_switch_<hash>` marker) is kept as given.
- AC-004 (UC-002–004): stored JSONL equals today's apart from the random part of a generated ID; existing stored records read as before.
- Persisted data: `Not Affected` (design-spec and implementation-handoff). No compatibility or legacy code was added.
- Other `rt_` ID formats (core tool `_call`/`_result`, `rt_recovery_`, the server's `rt_runtime_switch_`) are intentionally untouched (DEC-003) and need only pass-through proof.
- Classification Small / Low, direct route: no test-code review of my work; the test-review decision will be `Not Required — direct low-risk route`.
- Because the change is a pure move of one expression, a black-box test cannot tell the two code paths apart (implementation handoff, and IMP-04 shows the new cases pass on the base writer too). The single-owner fact needs the source search and the built-file check; behavior needs the downstream consumers and the stored bytes.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003, UC-004.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - A Codex run on the built server answers a turn: the real `AgentRunMemoryRecorder` sidecar records user, assistant and boundary traces into the run's memory folder (UC-002). Trigger: a real GraphQL/WebSocket session against the built `dist/app.js` with a scripted Codex app-server (TFC suite).
  - A Codex run hits its usage limit: the failure record is appended (UC-002 failure path). Same trigger.
  - A native AutoByteus run's model call fails with HTTP 500 and the recorder's failure listener appends the turn-failure record into the native raw-trace file (UC-003). Trigger: TFC-09 (scripted loopback model).
  - Switch and continue to another runtime: the `RuntimeSwitchRecorder` builds the marker with the supplied ID `rt_runtime_switch_<hash>` while the records around it get generated IDs (UC-004 beside UC-002). Trigger: TFC-03/TFC-13.
  - A server restart: a new writer opens an existing memory folder and appends (existing stored data read and extended; AC-004). Trigger: TFC-02/03 (restart) plus the differential probe.
  - A compaction boundary rotates active raw traces (UC-002). Trigger: `run-projection-toolcalls-graphql` and `grok-build-compaction-replay`.
  - The shipped server package (`pnpm deploy --prod`) loads the built writer against the deployed `autobyteus-ts` (UC-001 in the layout users run).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded for this ticket.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 one owner of the generic ID format | Changed | requirements UC-001/REQ-001/AC-001; design-spec; IMP-01/05/06/14/15/20 | Prove with an independent source search on the committed tree, the graph check, both typechecks, and a **fresh-clone built-path proof** (including the shipped layout). |
| UC-002 Codex/Claude records, compaction marker | Refactored | REQ-002, AC-002; IMP-09/15/16/22 | Prove behavior is unchanged: downstream consumers' tests, an independent differential of stored bytes against the base writer, and real flows through the built server. |
| UC-003 native turn-failure record | Refactored | REQ-002, AC-002; writer test; IMP-09 | Same, with the native provider-500 flow on the built server (TFC-09, derived probe). |
| UC-004 supplied ID kept | Passing through | REQ-003, AC-003; runtime-switch-recorder tests | Prove it is unchanged, including the marker through a real Switch and continue. |
| Stored records and readers (AC-004) | Passing through | REQ-004 | Prove the stored line is the same apart from the uuid and that stored records written by the base are read and extended by the candidate. |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `ExternalRuntimeMemoryWriter.buildRawTrace` id expression and one import | writer unit cases, 26 mapped unit files (IMP-09), core unit (IMP-10) | Built server must resolve core's export (a source-aliased test cannot show it) | Fresh-clone build plus built-writer probe and deployed-package probe |
| API / transport / contract | No (no GraphQL, REST or WebSocket shape changed; only the value of a stored id) | none | run-projection GraphQL e2e, TFC e2e read ids through the API | none | Built-server e2e reads (TFC) as a pass-through check |
| Frontend component / state | No | none | IMP-21 web typecheck, IMP-22 conversation order (web handlers over the real writer) | none | Not needed |
| Browser integration / user journey | No | none | none | none | Not Required: no browser surface changed; the id is not rendered |
| Authentication / session / permissions | No | none | none | none | N/A |
| Desktop renderer / web-equivalent UI | No | none | none | none | N/A |
| Desktop shell / Electron-specific integration | No | none (no build input path changed) | none | the desktop bundle uses the same server package; shipped-layout probe stands in | Server deploy probe; desktop packaging `Not Tested` (no build-input change) |
| Process / lifecycle | Yes (indirect) | run recorder sidecar start, restart of a server over an existing memory folder | TFC-02/03 restart cases | none beyond the cases above | Built-server e2e with restart |
| Persisted-data transition | No (`Not Affected`) | none | writer and stored-record tests | existing records must read as before | Differential probe against base-written stored data |
| Worker / queue / distributed coordination | No | none | none | none | N/A |
| External integration | No | none (providers are scripted) | none | live provider runs give no more proof of id origin | Live gated suites `Not Tested`, see below |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r4-trace-id` (candidate HEAD `4a37360bcd`). Validation runs in a fresh clone of that commit under `/tmp/api98r4/gate/clone`, so the worktree and its untracked `dist/` folders are not part of the evidence.
- Project type and runtime stack: pnpm monorepo (`autobyteus-ts` core, `autobyteus-server-ts` Fastify/GraphQL/Prisma, `autobyteus-web` Nuxt, contract and SDK packages), TypeScript, Node v22.23.5, pnpm 10.28.2, vitest. Linux aarch64 (the release builder image is `node:22-bookworm`).
- Project testing guideline path(s): `/home/autobyteus/workspace/autobyteus-workspace/TESTING.md` (worktree copy at repo root; no closer `TESTING*.md` for the changed code). Also read: root `AGENTS.md`, `DESIGN.md` (rule 12), `RELEASE.md`, `autobyteus-server-ts/package.json`, `autobyteus-server-ts/docker/Dockerfile.monorepo`, `autobyteus-server-ts/docs/modules/agent_memory.md`.
- Conflicting, missing, or unclear project instructions:
  - TESTING.md requires the fresh-start build proof only when a build-input path changed; none did, but the design (A2) and the implementation handoff ask for it, so it is run and recorded.
  - The tracked `dist/` folders of `autobyteus-agent-presentation-contracts`, `autobyteus-collaboration-stream-contracts` and `autobyteus-team-stream-contracts` (44/36/40 files, same on the base) mean a fresh clone is not free of all build output. The clone check allows exactly these three and asserts no other untracked or ignored output.
  - A clean-tree `pnpm -C autobyteus-server-ts typecheck` before the frontend SDK build stops on the known FU-001 (IMP-11); the release builder never runs that typecheck. See Ambiguities.
- Changed build-input paths (the guideline's list compared with `git diff --name-only fba99dbaf6 HEAD`): `None`. Fresh-start build case: API-03, run by design A2.
- Required environment variables or secrets available: `No` and not needed. No real provider, key, vault, node or user data is used. `AUTOBYTEUS_TEST_VAULT` is unset on purpose.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project testing guideline | Run servers and e2e under `env -i` with an allowlist and a disposable HOME; one heavy run at a time with `uptime` checked first; `pnpm check:module-cycles --ticket` for the committed-tree graph; server unit tests with `pnpm -C autobyteus-server-ts exec vitest run <path> --no-watch`; gated suites need their gate variable |
| `DESIGN.md` rule 12 and design-spec A2 | built-path proof | The built server must resolve core's export; proof comes from a built output, not a source alias |
| `autobyteus-server-ts/docker/Dockerfile.monorepo` (builder stage) | release build order | `pnpm install --frozen-lockfile` → `pnpm -C autobyteus-agent-presentation-contracts build` → `-C autobyteus-collaboration-stream-contracts build` → `-C autobyteus-team-stream-contracts build` → `pnpm -C autobyteus-server-ts exec prisma generate --schema prisma/schema.prisma` → `pnpm -C autobyteus-server-ts build` → `pnpm -C autobyteus-web build:mobile-web` → `pnpm --filter autobyteus-server-ts deploy /out/server-package --legacy --prod`. `build:mobile-web` is unrelated to the writer and is not run (`Not Tested`, below). |
| `autobyteus-server-ts/package.json` | script map | `build` → `prebuild` (`prepare:source`: builds core, SDK contracts and backend SDK, then `prisma generate`) → `build:full` (clean, `tsc`, copy assets, release identity, sanitized built-in-agents bootstrap smoke) |
| `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` | scripted built-server e2e | Gate `RUN_TURN_FAILURE_CONTINUE_E2E=1`; needs a built `dist/app.js`; "Nothing real is called" (scripted Codex app-server through `CODEX_APP_SERVER_COMMAND`, scripted LM Studio-compatible native model). TFC-14 (live Claude) and TFC-15 (measurement) have their own gates and skip. |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | native refusal on the built server | `describe.runIf(BUILT)` block LT90-E2E-003 uses a loopback fake OpenAI-compatible endpoint, no key. LT90-001/002/004 need `RUN_NATIVE_LONG_TURN_LIVE_E2E=1` and a vault key and are not run. |
| `scripts/check_licensing.py`, `scripts/check_repository_artifact_hygiene.py`, `scripts/check_secrets.sh` | repository gates | licensing and hygiene run in the clone; `check_secrets.sh origin/personal..HEAD` needs `gitleaks` on `PATH` (`/root/.local/bin`) and runs on the final range |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Isolated runner | `/tmp/api98r4/gate/clone` | `/tmp/api98r4/bin/fresh gate <command>`: `setpriv` to uid 65534, `env -i` allowlist (HOME, TMPDIR, PATH, `CI=true`, `npm_config_offline=true`, corepack offline), `unshare --user --map-current-user --net --keep-caps`, `lo` brought up, the script asserts `lo` is the only interface and no route exists | no network, so installs are offline from copied pnpm store, pnpm metadata, corepack and Prisma engine caches | first line of every log: `Private net: lo UNKNOWN …`, `uid=65534 cwd=… HEAD=4a37360bcd` | namespace ends with the process; `rm -rf /tmp/api98r4` at the end (evidence kept in the ticket) |
| Fresh clone | `/tmp/api98r4/gate/clone` | `git -c pack.threads=1 clone --no-local --single-branch <worktree> …; checkout --detach 4a37360bcd` (`/tmp/api98r4/bin/clone`) | ~11 GB on disk (3.2 GB `.git`), no `node_modules`, no build output apart from the three tracked contract `dist` folders | `git status --porcelain --ignored` empty; no `node_modules`, `autobyteus-ts/dist`, `autobyteus-server-ts/dist`, `autobyteus-application-frontend-sdk/dist`, `.nuxt` | removed with `/tmp/api98r4` |
| Built server and scripted e2e dependencies (TFC, LT90-E2E-003) | `/tmp/api98r4/gate/clone/autobyteus-server-ts` | started by the test files themselves on private loopback with a temp data folder under the disposable HOME | each test starts and stops its own child servers and scripted app-server/model | the tests' own readiness polls | the tests' own teardown; I check for leftover processes afterwards |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Run memory folders with stored raw traces | created by the tests and probes under the disposable HOME / `TMPDIR`; stored `rt_<ms>_<uuid>` records exist in `tests/app-data-migrations/message-sender-marks/fixtures/` | no user data, no port 8001, no real provider; ids are random and compared masked | removed with the temp roots |
| Base (pre-change) writer for the differential probe | `git show fba99dbaf6:autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer.ts` copied into a temporary probe path in the clone | read-only copy of a committed file | temporary probe deleted from the clone; copy kept in the evidence folder |
| Prisma engines for an empty HOME | copy of the cached revision `605197351a3c8bdd595af2d2a9bc3025bca48ea2`, every engine checked by its cache sha256 (as IMP-03) | offline only | removed with the HOME |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected`.
- Design-spec and implementation-handoff references: design-spec data section and `implementation-handoff.md` Persisted Data Transition Check (no stored shape or id format change).
- Representative existing-data setup and required behavior: a memory folder written by the **base** writer must read and extend through the candidate writer with unchanged lines; stored `rt_<ms>_<uuid>` records in existing fixtures pass through unchanged readers.
- Evidence planned: API-09 (differential, base-written folder opened by the candidate writer), API-08 (migration and journal tests over stored ids), API-10/API-12 (history projection and restart over stored traces).
- Migration-specific completion/recovery scenarios: none, because the outcome is not `Migration Required`.
- Upstream ambiguity or reroute required: `None`.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/agent-memory/external-runtime-memory-writer.test.ts` (4 original `it` blocks on the base + 2 new; vitest reports 8 tests in the file, parameterized cases included) | seq numbers, failure record shape, rotation, same-millisecond uniqueness with a fixed clock (`^rt_1720000000123_<uuid>$`), supplied ID kept, build writes nothing | AC-002, AC-003, AC-004 | Still Valid (the new cases are accurate; as the handoff states, they guard behavior and pass on the base writer too, IMP-04/IMP-19) | read in the diff; assertions match the requirements | Run in API-08; no change |
| `…/unit/agent-memory/agent-run-memory-recorder.test.ts`, `runtime-memory-event-accumulator.test.ts`, `runtime-tool-trace-sequencer.test.ts`, `runtime-switch-recorder.test.ts`, `external-runtime-user-message-identity.test.ts`, `message-sender-recording.test.ts`, `runtime-memory-system-task-notification.test.ts` | downstream use of generated and supplied ids as opaque strings | AC-002, AC-003 | Still Valid | IMP-09 (26 files) | Rerun in API-08 on the fresh clone |
| `…/unit/agent-execution/**` (event time, preface, switch attempts, claude session and turn race, codex/grok/antigravity compaction), `…/unit/run-history/projection/**`, `…/unit/restart-resume/restart-notice.test.ts`, `…/unit/agent-collaboration/execution/services/failed-turn-continuation.test.ts`, `…/unit/runtime-handover-notices/**`, `tests/agent-work-journal/services/work-journal-run-updater.test.ts`, `tests/app-data-migrations/remove-external-runtime-working-context-snapshots/**` | readers and consumers of recorded traces | AC-004 | Still Valid | IMP-09 | Rerun in API-08 |
| `autobyteus-ts/tests/unit/memory/raw-trace-id.test.ts` (3 cases) | the owner `createRawTraceId` keeps its shape | AC-001 | Still Valid | IMP-10 | Rerun in API-08 |
| `autobyteus-server-ts/tests/e2e/run-history/run-projection-toolcalls-graphql.e2e.test.ts` (6 tests, ungated) | the real writer and accumulator write the real store; `getRunProjection` reads it back; includes a compaction boundary | AC-002, AC-004 | Still Valid | read the file; no hard-coded id | Run in API-10 |
| `…/e2e/runtime/grok-build-compaction-replay.e2e.test.ts` (ungated) | in-process Studio server with a fake Grok CLI replaying recorded compaction traffic through the memory recorder and projection | AC-002 | Still Valid | read the file | Run in API-10 |
| `…/integration/run-history/codex-mcp-tool-args-projection.integration.test.ts` | writer to history projection | AC-002 | Still Valid | IMP-16 | Run in API-10 |
| `…/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` (TFC-01..13, 16..18; gate `RUN_TURN_FAILURE_CONTINUE_E2E=1`) | built-server failure/continue/switch flows over the real recorder with scripted Codex app-server and native model | AC-002, AC-003, UC-002..004 | Still Valid (no assertion on an id; they read cards and run state) | read the file | Run in API-11 |
| `…/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` LT90-E2E-003 (ungated block) | a native refusal on the built server ends with ERROR and `error`/`last_turn_failed` | AC-002 (UC-003) | Still Valid | read the file | Run in API-13 |
| same file, LT90-001/002/004 (line 341 pins `^rt_\d+_[0-9a-f-]{36}$` on **user** traces from core) | live native long-turn behavior | out of scope, ids come from core's own memory path, not the server writer | Out Of Scope | n/a | Not run, see Not Tested |
| `…/e2e/runtime/claude-agent-compaction-rotation`, `claude-self-started-turn-lifecycle` (gate `RUN_CLAUDE_E2E=1`), `codex-interrupted-compaction`, `memory/codex-live-memory-persistence` (gate `RUN_CODEX_E2E=1`; line 383 pins the id shape) | live provider flows | AC-002 | Still Valid, cannot run safely here | need signed-in provider CLIs and quota under the real HOME | `Not Tested`, see below |
| `test-support/conversation-order/*` (`pnpm test:conversation-order`) | web handlers and feed builder over the real writer and recorders | AC-002 | Still Valid | IMP-22 | Reused (API-14) |

Decision rules: as the template defines them. No test is stale: nothing in the change removes or renames behavior.

## Planned Cases

Narrowest first. The cases marked fresh clone run in `/tmp/api98r4/gate/clone` through `bin/fresh`, one heavy run at a time with `uptime` checked first.

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 · AC-001, REQ-001 | Source of the committed tree | Temporary Probe | `git diff --name-only 4cd43dd36b HEAD` outside the ticket (applicability of IMP results); `git grep` for `rt_\${` and for `randomUUID` over `autobyteus-ts/src` and `autobyteus-server-ts/src`; `git grep createRawTraceId`; the writer's first line | A source search is not durable coverage: a test could not tell the two code paths apart; this is the proof the handoff names |
| API-02 | Gate | Repository gates | Existing Test | fresh clone: `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | Ticket documents changed after P; seconds to run |
| API-03 | UC-001 · AC-001 (A2) | Fresh-start build | Journey | fresh clone: `pnpm install --frozen-lockfile` alone; assert no `dist` besides the three tracked ones; then the Dockerfile builder order: three contract builds, `prisma generate`, `pnpm -C autobyteus-server-ts build` (its prebuild builds core first; `build:full` includes the sanitized bootstrap smoke); `git status` afterwards | The release builder starts with nothing; a local build can pass only because an earlier step built core |
| API-04 | UC-001 · AC-001 | Module graph | Existing Test | fresh clone: `pnpm check:module-cycles --ticket` | Ticket evidence says 94/231/265 pairs, 0 new |
| API-05 | UC-001 · AC-001 | Types | Existing Test | fresh clone after API-03: `pnpm -C autobyteus-server-ts typecheck` first on the clean tree (the FU-001 control), then after `pnpm -C autobyteus-application-frontend-sdk build`. Core has no typecheck script: the `tsc` of its `build` (API-03b) is its typecheck | AC-001 asks for both typechecks; the server typecheck needs the FU-001 SDK build first (`pnpm -C autobyteus-application-frontend-sdk build`, IMP-12), recorded as setup |
| API-06 | UC-001–004 · AC-001–004 | Built writer in the built server tree | Temporary Probe | fresh clone: adapted IMP-15 script from `autobyteus-server-ts`: the built writer resolves core's built `raw-trace-item.js` (`import.meta.resolve`); compiled text has no `node:crypto`, `randomUUID`, template; fixed clock, three records, one ms: three distinct `^rt_<ms>_<uuid>$`; stored line vs the base template with the uuid masked; supplied `rt_runtime_switch_` ID kept; recreated writer adds another | Direct proof the built output imports and uses the owner; a unit test through a source alias cannot show it |
| API-06b | UC-001 · AC-001 | Control for API-06 | Temporary Probe | the API-06 sentinel probe run against a copy of the built writer that has the base's own template and `node:crypto` import: it must fail; the same copy must pass the behavior checks 2–6 | Added while building API-06: shows the sentinel check can fail and why a black-box check cannot prove single ownership |
| API-07 | UC-001 · AC-001 | Shipped server package | Temporary Probe | fresh clone: `pnpm --filter autobyteus-server-ts deploy <out> --legacy --prod` (offline, builder step 8), then the API-06 probe against the deployed package's `dist` and `node_modules/autobyteus-ts` | The desktop and Docker server runs the deployed package, where core is `autobyteus-ts@file+…`, not the workspace link |
| API-08 | UC-002–004 · AC-002–004 | Writer and its consumers | Existing Test | fresh clone: `pnpm -C autobyteus-server-ts exec vitest run <the 26 IMP-09 files> --no-watch`; `pnpm -C autobyteus-ts exec vitest run tests/unit/memory/raw-trace-id.test.ts --no-watch` | Same files as IMP-09 on a clean checkout: environment independence |
| API-09 | UC-002–004 · AC-004 | Stored bytes, existing stored data | Temporary Probe | derived vitest file in the clone: base writer (copied from `fba99dbaf6`) and candidate write the same canonical event stream through the real `RuntimeMemoryEventAccumulator` and `RuntimeToolTraceSequencer` (user, assistant, reasoning, tool call/result, compaction boundary, turn failure) with a fixed clock; stored JSONL compared byte for byte with `<uuid>` masked; the candidate writer then reopens the base-written folder and appends; ids unique, sequences continue | The check that AC-004 asks for, independent of the implementer's unit cases; not durable because it embeds the base writer |
| API-09b | AC-004 | Control for API-09 | Temporary Probe | two mutations of the candidate writer (clock shifted by 1 ms; prefix `rt-`) run through the API-09 probe, each must fail; writer restored by `git checkout` | Added while building API-09: shows the differential can fail |
| API-10 | UC-002 · AC-002, AC-004 | Writer through GraphQL read-back; compaction | Existing Test | fresh clone: `vitest run tests/e2e/run-history/run-projection-toolcalls-graphql.e2e.test.ts tests/e2e/runtime/grok-build-compaction-replay.e2e.test.ts tests/integration/run-history/codex-mcp-tool-args-projection.integration.test.ts` | The real store and projection over the real writer; no gate needed |
| API-11 | UC-002–004 | Built server, scripted Codex and native providers | Existing Test | fresh clone: `RUN_TURN_FAILURE_CONTINUE_E2E=1 pnpm exec vitest run tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts --no-watch` | Real built `dist/app.js`, real recorder sidecar, restart and switch flows |
| API-12 | UC-002–004 · AC-002, AC-003, AC-004 | Stored ids written by real built-server flows | Temporary Probe | derived sibling of the TFC file with one added case that reads the stored `raw_traces_active.jsonl` (and rotated files) after a Codex ok turn, a Codex failure, a native provider-500 failure and a Switch-and-continue; every non-marker id must match `^rt_\d+_<uuid>$` and be unique; the marker id must match `^rt_runtime_switch_`; the file is selected with `-t` | The TFC tests do not assert ids; this proves the ids a user's run actually stores |
| API-13 | UC-003 · AC-002 | Native refusal on the built server | Existing Test | fresh clone: `vitest run tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts -t LT90-E2E-003` | Second native failure path, no key needed |
| API-14 | UC-002, UC-003 · AC-002 | Web handlers over the real writer | Reused | IMP-22 `pnpm test:conversation-order` (85 passed on P) | `git diff --name-only 4cd43dd36b HEAD` is only ticket documents; its header and `# exit 0` line are in the evidence; the code it exercises did not change after P |
| API-15 | Gate | Web typecheck | Reused | IMP-21 `pnpm -C autobyteus-web typecheck` (production 0, tests 85/35 = baseline) | same reason as API-14 |
| API-16 | AC-002, AC-003 | Whether the writer cases would catch a regression | Reused | IMP-19 four scratch mutations, all killed | same reason as API-14; shows what the new cases do and do not detect |
| API-17 | Gate | Secrets | Existing Test | `PATH=/root/.local/bin:$PATH scripts/check_secrets.sh origin/personal..HEAD` on the final range (reports and evidence included) | My reports and logs must carry no secret |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

None. The implementer already added the two writer cases. The temporary probes (API-06, API-07, API-09, API-12) are not durable: they embed the base writer, scratch fixtures or a path outside the repository layout, and the shipped guards are the writer unit cases and the TFC suite.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

`N/A — not applicable`: the desktop shell, preload, renderer and packaging are not part of the change, and no build-input path changed. The server package the desktop embeds is covered by API-07.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: the test files start their own built-server children from the fresh clone's `dist/app.js` (API-11, API-12, API-13); no long-lived service of mine.
- Environment choices that materially affect the run: unprivileged user, loopback-only namespace, disposable HOME and `TMPDIR`, `CI=true`, offline; `RUN_TURN_FAILURE_CONTINUE_E2E=1` only for API-11/12; no provider keys, no vault.
- Health / readiness checks: the tests' own readiness polls; first lines of each log show the namespace and HEAD.
- Seed data / fixtures: the TFC fixtures (`tests/fixtures/codex-usage-limit-app-server.mjs`, the scripted native model); the base writer copy for API-09.
- Test identities, authentication, permissions, or session state: none.
- Requirement-linked journeys or scenarios: see Planned Cases.
- DOM, screenshot, log, API, process, or other evidence to capture: command logs with a header line (`# <case> | <sha> | <time> | <platform>`), the probe files, and the stored-id listing from API-12.
- Owned processes and temporary state to clean up: the namespace, child servers (checked with `ps` after each e2e), `/tmp/api98r4`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Live Codex and Claude runs (`claude-agent-compaction-rotation`, `claude-self-started-turn-lifecycle`, `codex-interrupted-compaction`, `codex-live-memory-persistence`, TFC-14) | need signed-in provider CLIs and quota under the user's real HOME; no safe isolated equivalent | Low: the ID is made inside the server writer from the clock and `randomUUID`, independent of any provider payload, and API-11/12 drive the same writer through scripted providers | No | None unless the confidence gate fails; then ask the Solution Designer for an evidence decision |
| LT90-001/002/004 live native long-turn, TFC-15 measurement | need `RUN_NATIVE_LONG_TURN_LIVE_E2E=1`, a vault key and real model calls; line 341 pins ids of **user** traces made by core, not by the server writer | Low | No | None |
| `pnpm -C autobyteus-web build:mobile-web` (builder step 7) | unrelated to the writer; no web file changed | Negligible | No | None |
| Docker image build and the runtime image | no Docker engine in this environment | Low: the builder stage is replayed step by step (API-03, API-07) | No | None |
| Desktop packaging (Electron, AppImage) | no build input changed; the packaged server is the deployed package of API-07 | Low | No | None |
| Strict `pnpm check:module-cycles` on the integrated commit | the integrated commit does not exist yet | Low | No | Delivery runs it, as TESTING.md says |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| A clean-tree `pnpm -C autobyteus-server-ts typecheck` stops on one production error TS2307 in `applications/brief-studio/frontend-src/generated/graphql-client.ts` (the frontend SDK's declarations are not built). Known Round 2/3 **FU-001**; it fails the same on the base (IMP-11 on P, and Round 3's base clone) and the file is not touched by this change. | Out-of-scope pre-existing; not a Round 4 failure | IMP-11; Round 3 code review CRR-001 | Solution Designer (`follow-ups.md` entry in this ticket citing FU-001; recurrence noted at handoff) |
| Tracked `dist/` folders in three contract packages | Not a defect for this ticket; a fact the clone check records | `git ls-files` (44/36/40 files, same on base) | None; if the build leaves them changed, I will report that as an observation only |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the design says no black-box test separates the old and new code, so the proof of UC-001 rests on API-01, API-03, API-06 and API-07 (source and built-output facts) and the proof of UC-002–004 on API-08..API-13 (consumers, stored bytes and real flows). The checks reuse IMP-19/21/22 where `git diff` shows only ticket documents after P.
