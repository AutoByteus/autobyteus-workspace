# API/E2E Coverage Investigation: Computers for applications (autobyteus-752)

## Investigation Meta

- Requirements Doc: `tickets/in-progress/computers-for-applications-752/requirements-doc.md` (Approved; round 2: SR-004/SR-005, DEC-010, AC-012)
- Investigation Notes: `…/investigation-notes.md` (prototype in `prototype/`)
- Solution Revision Record: `…/solution-revision-record.md` (round 1: SR-003; round 2: SR-005)
- Design Spec: `…/design-spec.md` (C1–C5, DS-001..DS-011, the lifecycle rule AR-001; round 2 adds DS-011 and AR-006)
- Supplemental Task Artifacts: `…/follow-ups.md` (FU-752-01..07), `…/handoff-implementation.md`, delivery's base-refresh sets `evidence/delivery/DEL-09-base-refresh-2026-12-09.txt`
- Design Review Report: `…/design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Implementation Handoff: `…/implementation-handoff.md` (round 1: IR-002; round 2: IR-004, checks IMP-13..IMP-29)
- Implementation Revision Record: `…/implementation-revision-record.md`
- Code Review Report: `…/code-review-report.md` (round 1: CRR-002 Pass; round 2: CRR-005 Pass); test-code review `…/api-e2e-test-review-report.md` (TR-001, since corrected in the suite)
- Code Review Revision Record: `…/code-review-revision-record.md`
- Delivery Revision Record: N/A
- API/E2E Revision Record: `…/api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `API-REV-003` (on completion; rounds 1–2 were `API-REV-001`, `API-REV-002`)
- Current Investigation Round: 3
- Trigger (round 3): `/code_reviewer` CRR-007 Pass of IR-006 (SR-006: the `ApplicationComputerRemoval` port, `269868385a`, records `c70ce4ea18`) and CRR-008 Pass of API-REV-002's test code; head `ecbbd3384f`.
- Trigger (round 2): `/code_reviewer` CRR-005 Pass, review commit `314d2e498a`: the merge `45a8905c9a` of `origin/personal` `098398976e` (autobyteus-80, v1.5.16-beta.2, SDK 0.1.3), SR-004/SR-005 (`ef8bee5dbf`), IR-004 cleanup (`0fe9f0888c`).
- Trigger (round 1): `/code_reviewer` CRR-002 Pass. Code `c92cc8895d`, `aca4dc3851`, `3457dcf130`, `623b7706bb`; docs `82e3f147aa`. Base `origin/personal` `7d7e6b621d`.
- Prior Investigation Reviewed: round 1 of this file (API-REV-001)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

An application's computers are those created by the agent runs it owns, team members included (REQ-001). Ownership is derived through the run lookup.
- **Page** (C1, C3, C4): lists them at `GET <page base>/computers`. Shows a ready computer's screen through `WS <page base>/computers/<id>/desktop?mode=view|control` with the SDK's `showComputerScreen`. Ended reasons: removed (4502), not-available (4404), too-many-screens (4429), connection-failed.
- **Backend** (C2, C5): receives `COMPUTER_READY` / `COMPUTER_REMOVED` (reason `destroyed_by_agent | idle | removed_by_application | application_stopped | node_restarted`) at least once, held while stopped. It can call `context.computers.list/remove` (`COMPUTER_NOT_FOUND` for an unknown or another's computer).
- **Stop and package removal** remove the computers. Package removal sends no event.
- **Isolation:** another application's or the user's computer is answered as unknown everywhere (REQ-011).
- **Use:** watching is not use; Control input and backend commands are (REQ-012).
- **Standalone hosts** answer `COMPUTERS_NEED_STUDIO`.
- **SDK 0.1.2 applications** keep working (QR-002).
- **Lifecycle (AR-001):** every removal goes through one claim. "Removed" is announced only if the claimed state was `ready`. A computer removed while it starts ends `create_computer` with `COMPUTER_REMOVED_WHILE_STARTING`.

The 739 release gate is cleared on this base: `docker/system-level.json` pins `autobyteus/chrome-vnc@sha256:665ba198…` (1.5.0, commit `bef09e1362`), which is on this Mac with that repo digest. So a built Studio host runs real plain computers.

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-001..SCN-009, and SCN-010 (the motivating journey, as a real-Studio journey).
- Real-use scenarios added from the implementation, each with its real trigger:
  - SCN-A1: a team member creates a computer (an application starting a team; `producer.displayName`).
  - SCN-A2: Stop while an agent's `create_computer` is starting.
  - SCN-A3: the user's own Studio run has a computer at the same time as two applications.
  - SCN-A4: the backend is stopped when the event happens; delivered at the next Enter (AC-005/AC-006 alternate).
- Technically possible but unsupported (not tested): computers on standalone hosts (DEC-001); remote computers (FU-739-02); per-app quotas (DEC-007).

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `ComputerManager` lifecycle claim, relay, `StudioApplicationComputerService` | unit (IMP-03, 27 lifecycle tests) | real Docker removals per reason; restart sweep | Live (built host) |
| API / transport / contract | Yes | two page routes, capability IPC, journal families | unit route tests | real page token and gate, real worker IPC | Live |
| Frontend component / state | Yes | SDK `computers.list`, `showComputerScreen` | SDK tests (IMP-07), render harness (IMP-11, fake host) | real Studio iframe, page token, real node route | Real Studio (packaged app) |
| Browser integration / user journey | Yes | the demo page in Studio | IMP-11 (fake host) | real Studio | Packaged app |
| Authentication / session / permissions | Yes | page token hook + owner gate; NAS-70/71 | unit | real phone credential | Live |
| Desktop renderer / web-equivalent UI | No (Studio unchanged) | — | — | — | — |
| Desktop shell | No | — | — | — | — |
| Process / lifecycle | Yes | Stop, package removal, restart sweep ordering (DS-009) | unit | real worker, real restart | Live |
| Persisted-data transition | Yes (journal families) | `Directly Usable — No Migration` | unit | — | Live journal read |
| Worker / queue / distributed coordination | Yes | the application worker, event dispatch | unit | real worker process, held events | Live |
| External integration | Yes | Docker, noVNC | IMP-11 | — | Live |

## Project Execution Discovery

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-for-applications-752`, branch `codex/computers-for-applications-752`.
- Testing guideline: `TESTING.md` (root). Its rules here:
  - Server source changed → the whole server E2E is API/E2E's.
  - SDK packages and `pnpm-lock.yaml` changed → both the desktop fresh-start build and the application SDK workflow's `verify` steps from a fresh clone.
  - Rules 13/14 (packed packages; the publish step with real npm, run by `application-sdk:verify-packed`).
  - "In-repository applications" (pack and validate).
  - "Computers" (test-owned host, exact names).
- No web or phone renderer source changed (only `autobyteus-web/docs`): no web suites or phone probe by the guideline.
- No tool unit changed (the tools are 739's): the tool-unit rule does not apply.
- Build inputs changed: `pnpm-lock.yaml`, the SDK packages' `package.json`/sources, the contracts, `applications/computer-desk/{package.json,tsconfig.json}`.
- Secrets: the test vault (anthropic, grok, deepseek, gemini, glm, kimi; OpenAI refused since 2026-12-07).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Cheap gates and whole suites | Whole suites | `env -i … pnpm test:e2e` |
| `TESTING.md` § Fresh-start build, SDK workflow | Build inputs | Fresh clone; desktop job; SDK `verify` job steps (`application-sdk:verify`, `verify-packed --keep`, `npm publish --dry-run`) |
| `TESTING.md` § Computers | Live computers | Test-owned host; one at a time where it can; exact names; `docker ps -a --filter label=autobyteus.computer` empty after |
| `tests/e2e/applications/application-run-control.e2e.test.ts` | Pattern | Built Studio host, `importApplicationPackage`, `/applications/<id>/page` → `pagePath`, backend queries/commands under it, `ensure-ready`, `stop`, scripted AGY |
| `tests/fixtures/application-configuration/build-package.mjs` | Pattern | A test package built in code |
| `docs/isolated-app-instances.md` | Packaged app | `isolated-app start --app … --data-root /tmp/<short>` (FU-739-06) |

## Persisted Data Transition Coverage Basis

- Computer records: `Not Affected`. Journal families: `Directly Usable — No Migration`.
- Evidence: events written and read back through the real journal (live), with existing run events beside them. The 739 records are read unchanged by the restart sweep (CFA-08).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Server unit (lifecycle, Studio service, relay, routes, engine, run control, catalog, permissions) | unit | all | Still Valid | IMP-03 | Reuse |
| Server integration | in-process integration | BEH-002/003/005 | Still Valid | IMP-05/06 | Reuse |
| SDK, contracts, backend SDK tests | units | BEH-002/003/006 | Still Valid | IMP-07/08 | Reuse |
| 739 live suites (`computer-desktop-live`, `computer-live`, `plain-computer-live`) | 739 behavior | BEH-001 (preserved) | Still Valid | — | Run `computer-desktop-live` DSK-01..05 (the manager's removal paths changed: AR-001) |
| `application-run-control.e2e.test.ts` etc. | application lifecycle | preserved | Still Valid | — | In the whole E2E suite |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R00 | all | implementation checks | Reused | IMP-01..IMP-12 | Code unchanged since |
| API-R01 | all | whole server E2E | Existing Test | `env -i PATH HOME=<temp> TMPDIR pnpm test:e2e` | API/E2E's whole suite |
| API-R02 | build | Fresh-start desktop build | Existing Test | fresh clone; frozen install; the macOS ARM64 job | Build inputs changed |
| API-R03 | QR-002, AC-011 | Application SDK workflow `verify` steps | Existing Test | fresh clone; the job's steps in order | SDK packages changed |
| API-R04 | AC-011 | the demo packs and validates | Existing Test | as TESTING.md § In-repository applications | Reuses IMP-10's command on the fresh clone |
| API-R05 | BEH-001 preserved, AR-001 | 739's `computer-desktop-live` DSK-01..05 | Existing Test | as 739 | The manager's removal paths changed |
| API-L01 | AC-001, AC-005, SCN-A1 | CFA-01: a scripted agent's and a team member's computer, the page list `starting` → `ready`, the ready event | Durable (gated) | new `tests/e2e/applications/application-computers-live.e2e.test.ts` on a built host with the fixture `tests/fixtures/application-computers/` | Real worker, real page token, real Docker |
| API-L02 | AC-002, AC-003, REQ-012 | CFA-02: page desktop route View/Control with a real RFB client | Durable | same | Real page route and gate |
| API-L03 | AC-004 | CFA-03: removed while shown 4502; 5th stream 4429; unknown 4404 | Durable | same | — |
| API-L04 | AC-007, AC-006 (`destroyed_by_agent`, `removed_by_application`) | CFA-04: backend list and remove; agent destroy | Durable | same | — |
| API-L05 | AC-008, REQ-011, SCN-A3 | CFA-05: two applications and a user run | Durable | same | — |
| API-L06 | AC-006 (`application_stopped`, held until Enter), SCN-A2, SCN-A4 | CFA-06: Stop with a ready computer, and Stop while starting | Durable | same | — |
| API-L07 | AC-006 (`idle`) | CFA-07: idle removal with a 2-minute limit (a test-only module hook on the built server) | Durable | same | Shortened limit, as the AC says |
| API-L08 | AC-006 (`node_restarted`), QR-004, DS-009 | CFA-08: host killed with a ready computer; at the next start the event arrives | Durable | same | — |
| API-L09 | REQ-010 (package removal) | CFA-09: removing the package removes its computers, no event | Durable | same | — |
| API-L10 | NAS-70/71, QR-001 | CFA-10: a paired phone refused on both page routes; a wrong page token refused | Durable | same | — |
| API-L11 | AC-009 | the demo on the real standalone host with an agent run | Temporary Probe | `autobyteus-app dev` in the demo with the repository's server; page list, backend call, an agent's `create_computer` | AC-009's agent part |
| API-L12 | AC-010, QR-002 | Brief Studio as built with SDK 0.1.2, on this node | Temporary Probe | build Brief Studio at the SDK 0.1.2 release's source, import into the built host, Enter, a page query | QR-002 |
| API-L13 | SCN-001, SCN-002, SCN-010, AC-001..AC-004 in real Studio | the demo in the packaged app: a real-model agent creates a computer; the page lists it; Show; View/Control typing into its Chromium; Remove; events list | Journey | the fresh-start build's `.app` in an isolated instance | The real iframe, page token and SDK screen view |
| API-R06 | AC-011 | docs and demo review against behavior | Review | read `docs/custom-application-development.md` § Computers, the SDK READMEs, `computers.md` | — |

- Test progress log needed: Yes.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-L01..L10 | `autobyteus-server-ts/tests/e2e/applications/application-computers-live.e2e.test.ts` + `tests/fixtures/application-computers/build-package.mjs` | The page routes, the worker IPC, the events through the real journal, Stop and restart had no live coverage |

## Durable Coverage To Update / Remove

None.

## Desktop Application Validation Plan

- The demo page in the packaged app (API-L13): the real Electron renderer, the application iframe with its page token, the SDK screen view over the embedded node's real routes.
- Isolated instance with a short `--data-root`; the user's AutoByteus is untouched.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| The SDK `publish` job's real publication | needs the npm credential and a tag (DEC-006) | as Rule 14 | No | delivery, with the founder's word |
| Signing/notarization of the desktop build | runner secrets | — | No | release |

## Round 2 (API-REV-002): the merged tree, SR-004 and SR-005

### Supported Scenarios And Real Usage (round 2)

- Designer use cases covered: UC-001..UC-009. UC-007 now also covers the backend's `agentExecution.delete(bindingId)`
  (DS-011, AC-012).
- Real-use scenarios added: SCN-A5 (UC-007): the backend deletes a binding while its agent's computer is ready. It
  then deletes it again, as a retry after an answer it did not see would.
- Scenarios that fit no listed use case: None.
- Not tested, as the reviewer decided: a live race for `COMPUTER_RUN_ENDED` (a run ending between the tool's start and
  its record write). Its proof is the integration test `run-binding-deletion-computers.integration.test.ts` (IMP-27).

### Changed Behavior Summary

The requirements doc lists UC-001..UC-009 without a status column. This ticket adds all nine, so each is `New`. Round 2
changed only UC-007, plus the merged base under all of them.

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 page lists | New | round 1 API-L01; SR-005 moved `listComputers` into the manager's queue | rerun CFA-01 on the merged tree (API-L01..L10) |
| UC-002 / UC-003 page screen | New | round 1 API-L02, L03, L13 | rerun CFA-02/03/10 (API-L01..L10). Run the packaged app again on a fresh build (API-L13), since the Studio composition was hand-merged |
| UC-004 / UC-005 backend events | New | round 1 API-L01, L04, L06..L08 | rerun CFA-01, 04, 06..08 (API-L01..L10) |
| UC-006 backend list/remove | New | round 1 API-L04, L05; the backend handler context changed on both sides | rerun CFA-04/05 (API-L01..L10) |
| UC-007 Stop, package removal, **binding delete** | New (extended in round 2 by SR-004) | IMP-27 (integration, real stores, fake Docker) | rerun CFA-06/09; new durable CFA-11 with a real computer (API-L14) |
| UC-008 standalone host | New | round 1 API-L11; `start-standalone-application-host.ts` changed on both sides | rerun the L11 probe (API-L11) |
| UC-009 isolation | New | round 1 API-L05 | rerun CFA-05 (API-L01..L10) |
| QR-002, SDK 0.1.2 apps on this node | Passing through | round 1 API-L12; 80 changed the protocol, handler and context factory, which 752 also changed | rerun the L12 probe (API-L12) |
| 739 plain computers (`ComputerManager.create` now checks the run is active, SR-005) | Passing through | IMP-24 unit/integration | 739's live DSK-01..05, plus `plain-computer-live` (its test file changed: `isRunActive`), with real Docker (API-R05) |
| Build inputs, SDK packages | Passing through | both sides changed the SDK `package.json`s and `autobyteus-application-sdk-contracts/src/index.ts` (DEL-09 "both" set) | fresh-start build and the SDK `verify` steps on `314d2e498a` (API-R02, API-R03); apps pack (API-R04) |

### Project Execution Discovery (round 2)

- Changed build-input paths (from the merge):
  - `autobyteus-application-*/package.json`;
  - `autobyteus-application-sdk-contracts/src/index.ts`;
  - `autobyteus-web/package.json`;
  - the devkit starter's `package.json`.

  They are in the "both" set, so the merged SDK (0.1.3 with `agentExecution.delete`, plus 752's computers) has never
  been packed. The fresh-start build and the SDK `verify` steps rerun. The lockfile did not change.
- Server source changed (merge, SR-004/005, IR-004), so the whole server E2E is API/E2E's (TESTING.md step 5).
- `verify-packed`'s corepack `pnpmAPI-latest` line still fails on every commit (FU-752-04, open). The round-1 substitute
  with three pnpm versions applies again.

### Planned Cases (round 2)

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R00 | all | implementation checks after the merge and SR-004/005 | Reused | IMP-13..IMP-29 | They ran on `45a8905c9a`, `ef8bee5dbf` and the IR-004 commit, as delivery's rerun plan (groups 1–4) says. Only `0fe9f0888c` (CR-002 constructor, CR-003 comment) and docs followed, and IMP-28/29 ran on it |
| API-R01 | all (preserved behavior) | whole server E2E | Existing Test | build, then `env -i … pnpm -C autobyteus-server-ts test:e2e` | server source changed |
| API-R02 | build | fresh-start desktop build at `e166880cf2` (CRR-006 head; the demo licence change included) | Existing Test | `evidence/API-R02-R04-fresh-clone.sh` | build inputs changed on both sides |
| API-R03, API-R04 | QR-002, AC-011 | SDK workflow `verify` steps; the three in-repository apps pack and validate | Existing Test | same script; FU-752-04 substitute | SDK packages changed on both sides |
| API-R05 | 739 preserved (SR-005) | 739's `computer-desktop-live` DSK-01..05 and `plain-computer-live` | Existing Test | the round-1 command; `PLAIN_COMPUTER_LIVE_E2E_IMAGE=autobyteus/chrome-vnc:1.5.0` | the manager's create changed |
| API-L01..L10 | UC-001..UC-007, UC-009; AC-001..AC-008, REQ-010, REQ-012 | CFA-01..CFA-10 on the merged tree | Durable (rerun) | the suite's command | the merge and SR-005 reach Stop, the list and create |
| API-L14 | UC-007; AC-012, REQ-010 (SR-004, DS-011) | CFA-11: the backend deletes its binding with a ready computer | Durable (new) | the same suite; fixture query `deleteBinding` | AC-012 had no live proof |
| API-L11 | UC-008; AC-009 | the standalone host | Temporary Probe (rerun) | `probes/api-l11-standalone-host.mjs` | the host file changed on both sides |
| API-L12 | QR-002; AC-010 | Brief Studio built with SDK 0.1.2 | Temporary Probe (rerun) | `probes/api-l12-brief-studio-sdk-012.mjs` | the protocol and handler context changed on both sides |
| API-L13 | UC-001..UC-003, UC-006; AC-001..AC-004 in real Studio | the demo in the packaged app | Journey (rerun) | `probes/api-l13-packaged-app-computer-desk.mjs` on API-R02's `.app` | the Studio composition was hand-merged |
| API-R06 | AC-011, AC-012 | docs against behavior (the doc lines from the merge and SR-004) | Review | `docs/custom-application-development.md`, `computers.md` | both changed |
| API-R07 | — | server typecheck with the suite change | Existing Test | `pnpm -C autobyteus-server-ts typecheck` | the suite and fixture changed |

- Case IDs: a rerun keeps its round-1 ID (API-R00..R06, API-L01..L13); round-2 evidence files end in `-r2`. New this
  round: API-L14 (CFA-11) and API-R07 (typecheck). The round-1 rows in the execution report are replaced by the round-2
  results; API-REV-001 keeps the round-1 record.
- Durable coverage to update:
  - `application-computers-live.e2e.test.ts` adds CFA-11;
  - `build-package.mjs` adds `deleteBinding`.

  Nothing is removed. No test was made untrue by this change: CFA-01..10 assert behavior that SR-004/005 keep.

## Round 3 (API-REV-003): IR-006, a type-only port

- Changed behavior: none. IR-006 adds the port type `application-orchestration/domain/application-computer-removal.ts`,
  which the computer services extend and the orchestration services import. It also adds an architecture guard test, one
  `AgentRunManager` unit case and docs. Every use case is `Refactored` in its module structure, with its behavior
  unchanged.
- Coverage consequence: prove that the runtime is unchanged, so that every API-REV-002 live result stands.
  - The emitted JavaScript before and after IR-006, compared file by file (API-R08). If it is identical, no live rerun
    is needed.
  - The architecture tests, which pin the new rule (API-R09).
  - Reused: IMP-32 (typecheck), IMP-33 (96 files, 600 tests) and IMP-34 (tracked imports), as API-R00.
- Durable coverage: no change.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R00 | all | implementation checks of IR-006 | Reused | IMP-32..IMP-34 | they ran on `c70ce4ea18`, the code under test |
| API-R08 | UC-001..UC-009 (unchanged behavior) | the built server's runtime code | Existing Test | build at head; `diff -rq` against the pre-IR-006 `dist/` the round-2 live runs used | decides whether the live results stand |
| API-R09 | — (SR-006 dependency rule) | `tests/architecture` | Existing Test | `vitest run tests/architecture` | the new guard and the composition pins |

## Ambiguities Or Reroute Triggers

None at investigation time (rounds 1–3).

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added: Yes
- Reroute Required Before Validation Execution: No
