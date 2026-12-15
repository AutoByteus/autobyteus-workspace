# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/anthropic-thinking-prefix-binding/requirements-doc.md` (SR-004; REQ-001..REQ-008 and AC-001..AC-009 are unchanged since SR-002; SR-004 adds REQ-009 / AC-010 / DEC-006, a beta release, which is delivery's and needs no API/E2E check; DEC-007 is the evidence decision for AC-009)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-003)
- Supplemental Task Artifacts: `probes/turn-replay-probe.ts`, `evidence/probe-run2-no-overwrite-green.json`, `evidence/probe-run3-overwrite-red.json`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-002 `Pass`)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-001; code commit `4f386fb71d`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001 `Pass`, 9.95/10; CR-001 Low, docs only)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002` (round 2, test-code review `CRR-002` finding `TR-001`); `API-REV-001` is the round-1 baseline
- Current Investigation Round: 2
- Trigger: round 1 was the code review `Pass` (CRR-001) sent by `/code_reviewer`; route `Code Review` (Medium + High). Round 2: the proportional test-code review of the new durable file (`CRR-002`, `Fail`, one Local Fix `TR-001`, owner API/E2E): the live cases did not skip with a reason when the vault lacks `provider.anthropic.api-key` (TESTING.md, Test vault)
- Prior Investigation Reviewed: round 1 (`API-REV-001`, `Pass`, 95.2%)
- Latest Authoritative Investigation: this file
- Code under test: commit `4f386fb71d`. Worktree HEAD `99e6201a5e` differs from it only in `tickets/` (`git diff --name-only 4f386fb71d HEAD -- . ':!tickets'` is empty), so every implementation check that ran on `4f386fb71d` still holds (see Reused cases).

## Current Requirement And Design Basis

The native runtime kept images in its history as paths and re-read them on every request. A file overwritten after the model saw it changed the prefix of every kept Anthropic thinking block, and Anthropic refused every later request ("Invalid `signature` in `thinking` block … bound to a different conversation"); Continue failed the same way. The approved change does two things:

1. Pinning (REQ-001): `MemoryManagerWorkingContextController.append` copies each local image/audio/video file (≤ 25 MB, readable, a real media file by `isValidMediaPath`) into `<run working-context folder>/working_context_media/<sha256><ext>` before the message enters the history; every later request, also after a restore, reads the pinned bytes. Unused pinned files are removed at every snapshot write (`WorkingContextSnapshotStore.write(…, mediaInUse)`: the controller's persist and the compaction commit), by name; the folder goes with the run; memory sync does not export it (`working_context_media` excluded).
2. Recovery (REQ-003/REQ-004): `LlmPhase.settleFailed` classifies the binding refusal by error text, restores the request keeping its media, removes all prefix-bound reasoning once (persisted), records an `llm_request_recovery` trace (`LlmPhase.reasoningRefused`) and the runner resends in the same turn; a refusal with nothing left to remove ends the turn with the provider's error. The code reviewer's CR-001 (Low) notes the trace is written even when nothing was removed; a `reasoningRefused` trace next to a turn error is therefore expected.

Preserved: UC-004..UC-008 (restore with its first-request strip, compaction, failed-request rollback, in-turn intake, runtime switch), old snapshots with original paths (REQ-007, `Directly Usable — No Migration`).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003, UC-004, UC-005, UC-006, UC-007, UC-008, UC-009.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - RS-1 (UC-001): a computer-use-like agent copies a new panel onto one path and reads it each step (the founder's workflow). Entry: a user message to a native run on a built server; the model calls `run_bash` and `read_file`.
  - RS-2 (UC-004, UC-001): the node restarts in the middle of such a run's life; the user sends the next message to the restored run. Entry: server restart, then a user message.
  - RS-3 (UC-003, UC-002, REQ-007): a run whose history was written before the upgrade (image paths outside the media folder) is restored by the upgrade restart; the agent then overwrites that old path under fresh thinking. Entry: restart on a history that names original paths, then a user message. This is the founder's run after the upgrade (investigation notes, UC-003: "Any later refusal from its unpinned old paths takes UC-002").
  - RS-4 (UC-001, REQ-005): the user deletes a run that holds pinned images. Entry: `deleteStoredRun`.
  - RS-5 (REQ-006): memory sync scans the node's memory folder that a real run produced. Entry: the sync's own export scanner over the real folder.
  - RS-6 (UC-009): a native run on a non-Anthropic provider (OpenAI chat format) reads an overwritten screenshot path. Entry as RS-1, against an OpenAI-compatible endpoint (DEC-007).
  - RS-7 (UC-003): the founder presses Continue/sends a message on a run that failed before the upgrade (AC-004), a copy on a scratch node (DEC-005).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): a remote `http(s)` image whose content changes (Unclear, FU candidate); the model wanting the current content of an old path.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | requirements, design DS-001, code review S-1, IMP-01/02/10 | Prove new behavior at the built-server boundary: API-01, API-02 (reused: IMP-01 red-on-base, IMP-02, IMP-10) |
| UC-002 | New | design DS-002, code review S-2, IMP-11 | Prove on the real API: API-03 (reused: IMP-02 loop tests, IMP-11) |
| UC-003 | Changed | design UC-003 | API-03 (synthetic pre-upgrade history), API-04 (copy of the founder's run) |
| UC-004 | Passing through | design DS-001 read side | Restore with pinned images: API-01 (restart); reused IMP-02/IMP-03 restore flows |
| UC-005 | Passing through | compaction committer passes `mediaSourcesOf` | Neighbour e2e `LT90-E2E-001` (compaction inside a running turn on the built server; the changed committer writer runs); reused IMP-02/IMP-03 unit proof of the removal |
| UC-006 | Passing through | recovery boundary `restore` + persist | Reused IMP-02/IMP-03 (rollback cases); no media-failure E2E (the rollback drop is a unit boundary) |
| UC-007 | Passing through | same `append` | `LT90-E2E-002/004` (in-turn intake through the changed `append`) |
| UC-008 | Passing through | switch builds a new history | Server `runtime-switch` e2e (native in/out, picked group) and IMP-04 |
| UC-009 | Changed (by UC-001) | renderers read the pinned path | API-01 on an OpenAI-compatible endpoint (DEC-007); live other provider `Accepted Unverified Risk (DEC-007)` |
| memory sync exclusion | Changed | REQ-006 / AC-007 | API-01 runs the real scanner over the real run folder; reused IMP-02 unit test (red on base) |
| Run deletion | Passing through (REQ-005) | the run folder is removed recursively | API-01 (`deleteStoredRun` removes the media folder) |
| Docs (CR-001 wording) | Changed | code review | No executable check; docs sync is delivery's |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | autobyteus-ts memory controller/store, loop, classifier | IMP-02/03 (unit + one in-process integration with a scripted LLM) | The server's real composition: real tools, real stream, real restart, real run folder, real provider wire format | Live API on a built server (API-01..03) |
| API / transport / contract | Yes (provider wire) | Anthropic and OpenAI-format request bodies carry pinned bytes | Unit fake-SDK flow test | The real Anthropic API's reaction to the new history and to the refusal-recovery resend | Live API (API-02, API-03) |
| Frontend component / state | No | No web contract changed (no GraphQL/stream change) | IMP-07 web typecheck | None | None |
| Browser integration / user journey | No | — | — | None | None |
| Authentication / session / permissions | No | Node credential unchanged | — | None | None |
| Desktop renderer / web-equivalent UI | No | The memory view does not show the new folder | — | None | None |
| Desktop shell / Electron-specific integration | No | — | — | None | None |
| Process / lifecycle | Yes | Restart-restore of a run with pinned images; run deletion | Unit restore flows | A real process restart with real files | Lifecycle on a built server (API-01, API-03) |
| Persisted-data transition | Yes | New folder per native run; old snapshots load unchanged | Unit "old snapshot" test (AC-008) | The founder's real snapshot shape (326 messages, provider-native turns) | API-04 (copy on a scratch node) |
| Worker / queue / distributed coordination | No | Memory sync reads local files only | Scanner unit test | A real folder from a real run | API-01 (scanner over the real folder) |
| External integration | Yes | Anthropic API (binding, refusal wording); non-Anthropic providers | IMP-10 live probe, IMP-11 recorded wording | Live refusal on the built path; non-Anthropic acceptance (no key) | API-02/03 live; DEC-007 emulation |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/anthropic-thinking-prefix-binding`, branch `codex/anthropic-thinking-prefix-binding`, base `2a697882e3`.
- Project type and runtime stack: pnpm monorepo, TypeScript (autobyteus-ts, autobyteus-server-ts built to `dist/`, autobyteus-web Nuxt/Electron); vitest; Node 22.23.5; Linux container, root.
- Project testing guideline path(s): `TESTING.md` (repository root); `AGENTS.md` (repository root); `autobyteus-server-ts/README.md#tests`; `TEST-CATALOG.md`. No closer `TESTING*.md` between the root and the changed code.
- Conflicting, missing, or unclear project instructions: none blocking. Two observations: (1) `TESTING.md` says to run server e2e under `env -i`; the shell has `NODE_ENV=production`, so every pnpm/vitest command here sets `NODE_ENV=development` explicitly (as IR-001 did). (2) `pnpm` is on the host only through corepack; a shim at `/root/.autobyteus-e2e/a102/bin/pnpm` is put first on `PATH`.
- Changed build-input paths (the guideline's list compared with `git diff --name-only 2a697882e3...HEAD -- . ':!tickets'`): `None`. The changed paths are `autobyteus-ts/src/**`, `autobyteus-ts/tests/**`, `autobyteus-server-ts/src/memory-sync/shared/memory-sync-path-policy.ts`, one server unit test, five docs files and `GLOSSARY.md`: no manifest, lockfile, tsconfig, `scripts/**`, workflow, contract/SDK package or Prisma path. The one new cross-package import (the server's path policy reads a constant from `autobyteus-ts/memory/store/memory-file-names.js`) is a subpath of a package the server already imports; the server build and the built-server runs resolve it. No fresh-start build case is required; the new test file added by this round is under `autobyteus-server-ts/tests/e2e/` and is not imported by the web typecheck.
- Required environment variables or secrets available: `Yes` for the Anthropic key (test vault `~/.autobyteus-test/vault`, `provider.anthropic.api-key` CONFIGURED, never read, only passed as the vault setting); `No` for any non-Anthropic key (DEC-007 covers it).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Test layers", "Choosing the path", "Using the test catalog" | Which layer proves what; groups | Independent Group Pick below; server e2e through `vitest run <file>` under `env -i` with an explicit allowlist; built-server suites need `pnpm -C autobyteus-server-ts build` |
| `TESTING.md` "Environments, credentials and data" | Isolation, node credentials, gates | `startBuiltTestServer` (test-support/live-e2e) with its own runtime root; the server attaches its owner credential; evidence never holds a credential; one heavy run at a time; machine load below 20 |
| `TESTING.md` "Test vault" | Real provider keys | `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` with the suite's live gate; a built server given the vault has a READ-ONLY node vault, so a custom provider's key cannot be stored: the OpenAI-compatible emulation runs on a server WITHOUT the vault |
| `TESTING.md` Rule 2, Rule 9, Rule 12 | Never the user's node; failure diagnosis; waits | The live node on port 8000 (`/home/autobyteus/data`) is the user's and stays untouched; every wait is bounded and reads what the assertion reads |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | The pattern for native built-server cases | Provider-call recorder (`tests/fixtures/provider-call-recorder.mjs`), `openStream`, `createAgent`, `until`; LT90-E2E-003 shows the OpenAI-compatible custom provider |
| `DESIGN.md`, `AGENTS.md` | Repository rules | Real provider keys only through the vault |
| `RELEASE.md` | Release rules | Not used by API/E2E (REQ-009 is delivery's) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server (`dist/app.js`) | `autobyteus-server-ts` | `startBuiltTestServer({ runtimeRoot, … })` inside the test | Own runtime root under `autobyteus-server-ts/tests/.tmp/`, loopback port, owner credential | the helper's `waitForServer` | the test's `afterAll`: every server the describe started is stopped (a leak of the live describe's first server was found in round 1 and fixed: the suite now keeps a `started` list), then `removeOwnedTestRuntime` |
| Scripted OpenAI-compatible endpoint | test process | `http.createServer` on 127.0.0.1:0 inside the test | Streams SSE chat completions with scripted tool calls | `GET /v1/models` | `endpoint.close()` in `afterAll` |
| Live Anthropic | the built server | vault setting passed to the server | `claude-haiku-5-5` (default; `PM102_E2E_ANTHROPIC_MODEL` selects another), thinking on, effort high; a few cents. Revised in round 1: `claude-sonnet-5-5` kept no thinking on this workload in four runs, so the case would skip there; Haiku 5.5 and Opus 5.5 keep it | the model catalog mutation lists the model | the run ends with the test |
| Scratch node for the founder's-run copy (API-04) | `autobyteus-server-ts/tests/.tmp/api04-scratch/` (the bootstrap helper accepts only a runtime root under `tests/.tmp/`; the folder is git-ignored and was deleted after the journey) | built `dist/app.js` with `--data-dir <scratch>` on a free loopback port through `startBuiltTestServer`, `HOME=<scratch>/home`, no tool approval granted | Reads the vault read-only; copies of the operator member's folder, the team record and the definitions it needs | server log line + GraphQL | kill by recorded PID; delete the scratch dir; evidence holds status, ids, counts only |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| 8 small distinct PNG panels | generated by the test with Node `zlib` (solid colour, distinct size) | Synthetic, no personal data | in the test's own runtime root, removed in `afterAll` |
| Pre-upgrade-shaped history (API-03) | A real run's snapshot after phase 1, with its pinned paths rewritten to the original workspace paths by the test | Test-owned run; models "history written before the upgrade" (REQ-007) | removed with the runtime root |
| Founder's run copy (API-04) | `cp -a` of the operator member folder and the team tree from the live data dir (read-only on the source), into a scratch data dir | Personal content: never printed, never committed; evidence = status, ids, counts, error codes | scratch dir deleted at the end |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`.
- Design-spec and implementation-handoff references: design-spec `Persisted Data / State Transition Decision`; handoff `Persisted Data Transition Check`; REQ-007; code review "Persisted-data decision followed: Pass".
- Representative existing-data setup and required behavior: (a) the unit "old snapshot" test (AC-008, reused); (b) API-03's history whose image strings name original workspace paths, restored by a real restart and continued; (c) API-04's copy of the founder's real operator snapshot, restored and continued on a scratch node. Required: loads, runs, strings unchanged, nothing outside the media folder removed.
- Evidence planned for the approved direct-use outcome: API-03 and API-04 (snapshot strings compared before/after the run: unchanged for the old messages; counts only for API-04).
- Migration-specific completion/recovery scenarios: `N/A` (no migration).
- Upstream ambiguity or reroute required: none.

## Independent Group Pick (TESTING.md "Using the test catalog")

Picked from the catalog's feature list and "Changes that reach other features", then compared with the handoff's Test Impact Plan. Deviation to record: I had already read the implementation handoff (which holds its plan) before making this pick, so the pick is not independent of it; I made it from the catalog and the diff.

| Group | Picked? | Reason |
| --- | --- | --- |
| `autobyteus-runtime` | Yes | the native runtime and its server backend use the changed controller/loop |
| `ts-llm`, `ts-agent`, `ts-memory` | Yes | the changed autobyteus-ts code |
| `memory` | Yes | the run folder gains a subfolder; the memory views and explorer read run folders |
| `memory-sync` | Yes | REQ-006 |
| `compaction` | Yes | the compaction committer is a changed writer |
| `restart-resume`, `run-history` | Yes | restore, reopening runs and run folders |
| `runtime-switch` | Yes | UC-008 (history builds); native in/out |
| `context-files` | Yes | attachments are an intake of local media |
| `llm-providers` | Yes (narrow) | the custom OpenAI-compatible provider path used by DEC-007's emulation; model catalog |
| `agent-runs` | Yes (narrow) | lifecycle of native runs (errors, stop) |
| `others` | Yes | always |
| `teams`, `orgs`, `collaboration` | Covered through members | a Team member's native run has its own folder; `LT90-E2E-002/004` (Team with a native worker) and API-04 (a Team member's run) cover it; no Team/Org contract changed |
| `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | No | external runtimes keep their history in the provider's client; no working context |
| web groups (`conversation-view`, `composer`, `run-settings`, `web-shell`, `phone`, …), `desktop-shell`, `ios-app`, `android-app` | No | no web, GraphQL, stream or shell contract changed; IMP-07 web typecheck at baseline |
| `migrations` | No | no migration; the frozen copies are untouched |
| `app-*`, `computers`, `node-access`, `remote-*`, `extensions`, `settings`, `updates`, `server-lifecycle`, `build-release`, `message-gateway` | No | no relation to the changed paths |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/tests/unit/memory/{working-context-snapshot-store-media,pinned-media-history,retained-reasoning-discard}.test.ts`, `tests/unit/llm/api/anthropic-pinned-media-flow.test.ts`, `tests/unit/llm/errors/prefix-bound-reasoning-refusal.test.ts`, `tests/integration/agent/reasoning-refusal-recovery.test.ts`, `autobyteus-server-ts/tests/unit/memory-sync/local-memory-export-scanner-working-context-media.test.ts` | AC-001..AC-003, AC-005..AC-008 on the units | REQ-001..REQ-007 | Still Valid (new in IR-001; red on base IMP-01) | IMP-01, IMP-02 | Keep; reuse results (code unchanged) |
| `autobyteus-ts/tests/unit/memory/{working-context-snapshot-store,durable-file-replace,run-memory-file-store,run-memory-file-store-damaged-end,system-instruction-trace,working-context-snapshot-bootstrapper}.test.ts`, `tests/unit/llm/errors/{provider-error,context-length-refusal}.test.ts`, `tests/unit/llm/utils/media-payload-formatter.test.ts`, `tests/unit/agent/loop/agent-turn-runner.test.ts`, `tests/integration/agent/{working-context-snapshot-restore-flow,incomplete-tool-call-resume-recovery}.test.ts` | Updated by IR-001 for the one snapshot writer, sync `isValidMediaPath`, the new outcome | AC-009 | Still Valid (updated) | IMP-02/IMP-03 | Keep; reuse |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | Mid-turn compaction, in-turn intake, size refusal on a built server | UC-005, UC-007, AC-009 | Still Valid (not changed by the ticket); its writers are changed code | handoff: not run by IR-001 | Run API-05 |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-prompt-caching-live.e2e.test.ts`, `autobyteus-anthropic-stored-config-resume.e2e.test.ts` | Anthropic prefix guard/caching, resume of a native run | UC-004, AC-009 | Still Valid | not run by IR-001 | Run API-05 |
| `autobyteus-server-ts/tests/e2e/memory-sync/*.e2e.test.ts`, `tests/e2e/memory/memory/*.e2e.test.ts`, `tests/e2e/run-history/*.e2e.test.ts`, `tests/e2e/restart-resume/*`, `tests/e2e/runtime/runtime-switch/*` | Memory sync, memory views, run history and restore, switch | AC-007, AC-009 | Still Valid (selected by the pick; each is run or excluded with a reason in API-05..API-07) | not run by IR-001 | Run the selected ones |
| Searched for stale assertions of what the ticket removed or renamed: `writeWorkingContextSnapshot`, `writeWorkingContextSnapshotState`, `WorkingContextSnapshotWriteOptions`, `textsOf`, `await isValidMediaPath`, `LlmPhaseOutcome` import from `llm-phase`, 2-argument `snapshotStore.write(` | none remain | handoff Test Impact Plan step 2; code review "git grep finds no straggler" | I repeat the grep in API-00 | — | `API-00` below |

## Planned Cases

Narrowest first; the order follows the behaviour (the ticket's point is that an overwritten screenshot no longer strands a run): the live behaviour cases come before the surrounding neighbours.

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps (`Reused`: the implementation check ID) | Why (Temporary Probe: why not durable; `Reused`: why it still holds) |
| --- | --- | --- | --- | --- | --- |
| API-00 | all (stale-test search) | repository | Existing Test | `git grep` for the removed/renamed names over `autobyteus-ts`, `autobyteus-server-ts` (frozen migration copies excluded) and `test-support`; `git diff --name-only 4f386fb71d HEAD -- . ':!tickets'` | Tests this ticket's change made untrue are this ticket's work |
| R-IMP-01 | AC-001, AC-003, AC-005..AC-008 | unit, red on base | Reused | IMP-01 | Code unchanged since `4f386fb71d`; its log shows `Tests  86 failed \| 74 passed (160)` |
| R-IMP-02 | AC-001..AC-003, AC-005..AC-008 | unit/in-process integration | Reused | IMP-02 | Same commit; `18 files, 160 tests, 160 passed` |
| R-IMP-03 | AC-009 | full `autobyteus-ts` suite | Reused | IMP-03 | Same commit; compared with base: equal failing list (environmental) |
| R-IMP-04 | AC-007, AC-009 | full server unit | Reused | IMP-04 | Same commit; five failing files fail identically on the base (cause by the log; root container / same-mtime ETag race) |
| R-IMP-05..09 | all | typechecks, module cycles, catalog, licensing, hygiene | Reused | IMP-05, IMP-06, IMP-07, IMP-08, IMP-09 | Code unchanged; `HEAD` adds only `tickets/` files. IMP-08 was `--ticket` mode on `4f386fb71d`; the integration-time `check:module-cycles` against the fetched `origin/personal` is delivery's |
| R-IMP-10 | AC-001 (live), REQ-001 | in-process probe on the real API | Reused | IMP-10 | Same commit; 9 requests `"ok":true`, no string names the overwritten path. API-02 repeats the same on the built server |
| R-IMP-11 | AC-003 | classifier on the recorded real 400 | Reused | IMP-11 | Same commit; API-03 reproduces the live wording on the built path |
| API-01 | AC-001, AC-002, AC-006, AC-007, UC-001, UC-004, UC-009, REQ-005, REQ-006 | Built server, scripted OpenAI-compatible provider, no key | Durable (new, no gate) | `vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts -t PM102-E2E-001` under `env -i` | DEC-007 emulation of UC-009; the overwrite flow through the real server, the real tools, the real stream, a real restart, a real run deletion and the real memory-sync scanner over the real folder |
| API-02 | AC-001 (live on the built server), UC-001 | Built server, live Anthropic `claude-haiku-5-5` (revised from `claude-sonnet-5-5`, which keeps no thinking on this workload; Opus 5.5 also run), thinking on, effort high | Durable (new, gated `RUN_NATIVE_PINNED_MEDIA_LIVE_E2E=1` + vault) | `vitest run … -t PM102-E2E-002` | The founder's workflow end to end on the real API, with kept thinking |
| API-03 | AC-003 (live), AC-008 (real restart), REQ-004, REQ-007, UC-002, UC-003 | Built server, live Anthropic; history written "before the upgrade" (original paths), real restart, then an overwrite of the old path under fresh thinking | Durable (new, gated, same gate) | `vitest run … -t PM102-E2E-003` | The real refusal on the real API, the classifier on the real wording on the built path, one strip, a same-turn resend, the turn completing, one `LlmPhase.reasoningRefused` trace, snapshot persisted without thinking. A temporary mutation (pin off) would test the same code with less realism, so the synthetic pre-upgrade history is used instead; if the model produces no thinking in several attempts, fall back to the temporary pin-off run |
| API-04 | AC-004, REQ-004, UC-003 | Scratch node built from the fix, a COPY of the founder's operator run (operator member folder, the team record and the team's message log; every member set to `autoExecuteTools=false` in the copy; a scratch workspace; the definitions copied into a scratch package root), the real `CONTINUE_TURN` on the stored failure, every tool-approval request DENIED (DEC-005) | Journey (temporary; contains personal data) | `/root/.autobyteus-e2e/a102/scripts/api04-prepare.mjs` then `api04-journey.mjs` (copies attached as evidence); evidence: status, ids, counts | DEC-005: personal content must not reach evidence, so a durable repository test is impossible |
| API-05 | UC-005, UC-007, AC-009 | Built server, live Anthropic: `LT90-E2E-001` (compaction inside a running turn), `LT90-E2E-002`, `LT90-E2E-004` (Team, native worker, in-turn intake), `LT90-E2E-003` (no gate); and `autobyteus-anthropic-prompt-caching-live`, `autobyteus-anthropic-stored-config-resume` | Existing Test | each file under `env -i`, gate `RUN_NATIVE_LONG_TURN_LIVE_E2E=1` for LT90 and the vault; the other files' own gates | The compaction commit and the intake use the changed writers; the prefix guard shares `stripAll` with `discard` |
| API-06 | AC-007, AC-009 | Server e2e of picked groups: `memory-sync` (`memory-sync-api`, `memory-sync-large-files`, `memory-sync-multiprocess`), `memory` (`memory-view-graphql`, `memory-explorer-graphql`, `memory-collaboration-graphql`), `run-history` (`stopped-run-model-config-graphql`, `removed-remote-provider-saved-selection-graphql`), `restart-resume` (the folder's files), `runtime-switch` (native in/out) | Existing Test | `vitest run <file>` under `env -i`, one file at a time; the exact list is fixed in the report after `pnpm test-catalog:files` and a grep for files that read run folders | Run folders and the scanner/loader are where a new subfolder can surface |
| API-07 | AC-009 | Server integration folders of the picked groups, not already run by IMP-12 | Existing Test | `pnpm -C autobyteus-server-ts test:integration:prepare`, then `vitest run <files>` | `TESTING.md`: `test:integration` is a kept-green suite; IMP-12 ran only four files |
| API-08 | UC-009, AC-009 | Renderers of other providers | Reused | IMP-03 (renderer suites) plus API-01 | The sync `await` change in four renderers and the sanitizer |
| API-10 | round 2, `TR-001`: a missing Anthropic key in the test vault is a skip with its reason (strict mode: a failure) in the live describe; the live acceptance proof is unchanged | the live describe of the durable file; test vault selection (`live-server-vault`); no provider call for the skip | Existing Test (gated, edited) plus Temporary Probe (a throwaway key-less vault) | Edit the live describe (open and close the vault, `requireLiveCapability` before each case). Run the gated file under `env -i` with a throwaway test vault that holds only a synthetic `provider.openai.api-key`: 002 and 003 must skip with `missing capability provider.anthropic.api-key (test vault <dir>)`, 001 passes; once more with `AUTOBYTEUS_LIVE_STRICT=1`: they fail with `LIVE_PROVIDER_UNAVAILABLE`. Then one run with the real vault to see the key-present path unchanged | The reviewer's required action; the acceptance runs of round 1 ran with the key present, so they are not repeated for the acceptance proof; the key-present run only shows the edit did not break the live path |
| API-09 | repository hygiene for the new durable file | typecheck, catalog placement, licensing, artifact hygiene (added in round 1: the new test file is new code) | Existing Test (gates) | `pnpm -C autobyteus-server-ts typecheck` (no built-server run active), `pnpm check:test-catalog`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | IMP-05..IMP-09 ran before the new file existed |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-01, API-02, API-03 | `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts` (group `autobyteus-runtime`; folder already in the catalog) | The unit and in-process tests stop at the in-process memory manager. Nothing exercised pinning, the restart-restore, run deletion, the sync scanner and the refusal recovery through the built server, with real tools and real provider wire formats. The file carries a header with prerequisites, gates and commands (TESTING.md "Do not add") |

## Durable Coverage To Update

| Case ID | Test Path | Update | Why |
| --- | --- | --- | --- |
| API-10 | `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts` (live describe) | Open the vault in `beforeAll`, call `requireLiveCapability(context, "provider.anthropic.api-key")` in `beforeEach`, close the vault in `afterAll` (the sibling `autobyteus-anthropic-prompt-caching-live` pattern). In PM102-E2E-003, replace the model-dependent counts ("exactly one refused request", "only the new image is pinned", "one trace") with per-refusal assertions (see the report's Round 2 deviation 2) | `TR-001`; and the live reruns of round 2 showed that 003 failed in 2 of 7 runs because the model sometimes takes extra steps |

## Durable Coverage To Remove

None. No stale test found by the removed-name search (API-00 repeats it).

## Live Environment And Fixture Plan

- Startup order and commands: `pnpm -C autobyteus-server-ts build` (done, exit 0, `logs/build1.log`); each case starts its own built server through `startBuiltTestServer` on its own runtime root; the live cases pass the vault setting; the OpenAI-compatible case starts without the vault.
- Environment choices that materially affect the run: `env -i PATH HOME=<temp> TMPDIR` plus the gate; `NODE_ENV=development`; Node 22.23.5; the provider-call recorder preloaded with `NODE_OPTIONS=--import` for the live cases (request bodies, never headers).
- Health / readiness checks: the helper's server wait; `CONNECTED` frame on the run's stream.
- Seed data / fixtures: generated PNG panels; created through public GraphQL (agent definition, run, provider).
- Test identities, authentication, permissions, or session state: the helper's owner credential (never printed).
- Requirement-linked journeys or scenarios: RS-1..RS-7.
- DOM, screenshot, log, API, process, or other evidence to capture: the recorder's request summaries (shapes and image digests, not the base64 payloads), the stream frames' digest, the stored snapshot's media strings (counts, folder names, no content), the raw trace row types, the media folder's file list; for API-04 only status, ids, counts.
- Owned processes and temporary state to clean up: servers, the endpoint, runtime roots, the scratch dir, background processes by recorded PID only.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real non-Anthropic provider accepting a pinned-image request (AC-009's "one live non-Anthropic image request") | The test vault holds only `provider.anthropic.api-key` | Low (the provider-facing request shape is unchanged) | No (a key in the vault would settle it) | Evidence decision DEC-007: emulation on a built server (API-01); the live part is `Accepted Unverified Risk (DEC-007)` |
| AC-010 (beta release) | Delivery's work after the merge (SR-004) | — | No | Delivery |
| Whole server `e2e` and `test:integration` suites | `TESTING.md` "Expand only for a stated reason": the change does not span a shared bootstrap | Low | No | Picked-group files only (API-05..API-07) |
| `pnpm check:module-cycles` against the fetched `origin/personal` | Integration-time gate (delivery's) | Low | No | Delivery |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (round 1: added one built-server e2e file; round 2: updated that file for `TR-001` and the 003 hardening; no removal)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the plan is revised in place if a case's evidence changes a decision. Revisions made during round 1 (each is in the tables above and in the execution report's Deviations): the live default model is `claude-haiku-5-5` (Sonnet 5.5 keeps no thinking on the synthetic overwrite workload); the API-04 scratch folder is under `tests/.tmp/` and its copy includes the team message log; API-05 gained three same-group neighbours (`autobyteus-native-output-limit-live`, `autobyteus-native-output-limit-recovery-live`, `autobyteus-claude-5-5-live`); API-06's list is fixed at 22 files and its 7 gated files are run with their documented gates; API-07's list is fixed at 6 files; API-09 (the new file's typecheck, catalog, licensing, hygiene gates) was added. Existing tests that fail the same way on the base commit are follow-ups (`follow-ups.md`), not failures of this ticket.
  Round 2 (`TR-001`): added API-10 above; the plan otherwise stands. The fix is the vault open/close plus the per-case key check; a second change to the same file (003's count-free assertions) came from the live reruns, not from the review (report, Round 2 deviation 2).
