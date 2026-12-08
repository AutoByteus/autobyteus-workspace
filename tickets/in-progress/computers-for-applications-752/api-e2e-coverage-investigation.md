# API/E2E Coverage Investigation: Computers for applications (autobyteus-752)

## Investigation Meta

- Requirements Doc: `tickets/in-progress/computers-for-applications-752/requirements-doc.md` (Approved, SR-001; DEC-001..DEC-008)
- Investigation Notes: `…/investigation-notes.md` (prototype in `prototype/`)
- Solution Revision Record: `…/solution-revision-record.md` (SR-003)
- Design Spec: `…/design-spec.md` (C1–C5, DS-001..DS-010, the lifecycle rule AR-001)
- Supplemental Task Artifacts: `…/follow-ups.md` (FU-752-01..03), `…/handoff-implementation.md`
- Design Review Report: `…/design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Implementation Handoff: `…/implementation-handoff.md` (IR-002)
- Implementation Revision Record: `…/implementation-revision-record.md`
- Code Review Report: `…/code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `…/code-review-revision-record.md`
- Delivery Revision Record: N/A
- API/E2E Revision Record: `…/api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `API-REV-001` (on completion)
- Current Investigation Round: 1
- Trigger: `/code_reviewer` CRR-002 Pass. Code `c92cc8895d`, `aca4dc3851`, `3457dcf130`, `623b7706bb`; docs `82e3f147aa`. Base `origin/personal` `7d7e6b621d`.
- Prior Investigation Reviewed: none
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

## Ambiguities Or Reroute Triggers

None at investigation time.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added: Yes
- Reroute Required Before Validation Execution: No
