# API/E2E Coverage Investigation: autobyteus-782 (what a paired phone may do)

> Do not push this folder before the fix is on `personal`: the repository is public (QR-002).

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-006; SR-005 adds DEC-008, SR-006 makes the log clause of QR-001 and AC-006 exact, DEC-009)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `follow-ups.md`; the Solution Designer's probes in `evidence/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-005)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-003, no code change; IR-002 is the code)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-004)
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001` when round 2 started
- Current Investigation Round: 2
- Trigger: round 2, code review `Pass` CRR-004 on SR-006, API-13 to adjust and rerun; HEAD `c59f07026c`, source unchanged (`4c7de0e943`). Round 1: code review pass CRR-002; branch `codex/autobyteus-782-phone-owner-boundary`, code `4c7de0e943`, HEAD `40e3d50efb` (documents only), merge base with `origin/personal` `5d5d110536`
- Prior Investigation Reviewed: round 1 (this file)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

- A phone's credential may use only the REST routes, WebSocket routes and GraphQL root fields on one list (`phone-permissions.ts`); everything else is refused `NODE_ROUTE_NOT_PERMITTED` (REQ-001, REQ-002).
- A phone reads no file of the data folder outside its content folders, none of the system's process information, none of a Docker or WSL node's server packages: `NODE_FILE_CLOSED_TO_PHONE` (REQ-003, REQ-004, REQ-008).
- Every phone screen works as before; the owner is unchanged (REQ-006, AC-005).
- A refusal answers no path or content and writes no log line of its own that holds them; the node's request log writes its usual line, with the address sent and never the content (QR-001, AC-006, DEC-009).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-009 (UC-007 by reused owner suites).
- Real-use scenarios added: the phone screens the probe answers itself or does not have (node desktop, dictation, an application's conversation); a Docker node as the node the phone is paired with.
- Scenarios that fit no listed use case: None.
- Rejected by the designer, not tested: a link swapped between the check and the read; an old phone page against a new node.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 phone screens | Passing through | list equality test; probe IMP-16/19 | prove the screens the probe does not reach |
| UC-002, UC-003 refusals | Changed | E2E over the served schema and routes | reused (macOS), repeated on Linux |
| UC-004, UC-008 data folder closed | Changed | E2E on macOS | Linux and Docker node |
| UC-005, UC-006 content and outside files open | Passing through | E2E on macOS | Linux and Docker node; phone screens |
| UC-007 desktop | Passing through | existing suites | reused |
| UC-009 process information, server packages | Changed | gated Docker suite | rerun on my own build; WSL |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `phone-file-access.ts` | unit, E2E (macOS), Docker suite | the data folder rule on Linux | Linux run, Docker node |
| API / transport / contract | Yes | gate, GraphQL field check, WebSocket | E2E over every unlisted operation and route | a phone screen whose call is not listed | phone on a node |
| Frontend component / state | No | no screen changes | — | — | — |
| Browser integration / user journey | Yes | every phone call | probe (176 cases) | calls the browser stubbed; node desktop screen | phone journeys |
| Authentication / session / permissions | Yes | phone credential | E2E | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell | No | — | — | — | — |
| Process / lifecycle | No | — | — | — | — |
| Persisted-data transition | No | none | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | Yes | Docker node image layout | Docker suite (server packages, `/proc`) | default workspace and content folders there | Docker node |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-782-phone-owner-boundary`
- Execution clone: `/private/tmp/782e` (shallow clone of the branch at `40e3d50efb`, nothing built before)
- Project type: pnpm monorepo; Node server (vitest), Nuxt web and phone page, Electron desktop, Docker server image.
- Testing guideline: `TESTING.md`; test catalog `TEST-CATALOG.md`.
- Conflicting or unclear instructions: none.
- Changed build-input paths (`git diff --name-only 5d5d110536..HEAD`): `autobyteus-web/scripts/mobile-build-checks.mjs`, which the phone page build runs. The server Docker release runs it in the image's builder stage, the desktop release through `prepare-server.sh`: cases API-01 and API-10.
- Secrets: no real key is needed except the live-model cases (API-09), which use the test vault only.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project rules | `env -i`; one heavy run at a time; test-owned containers bound to `127.0.0.1` with fresh volumes; the worktree's server package mounted read-only over `/opt/autobyteus/server-package`; never the Docker launcher |
| `TESTING.md`, Fresh-start build | release inputs | fresh clone, frozen install, the job's commands in order |
| header of `phone-closed-system-files-docker.e2e.test.ts` | gated Docker suite | environment variables naming the image and the server package |
| `mobile-shell-probe.mjs` header | phone probe | `--cases=`, live flags, scripted AGY, built server and phone page |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Linux build | `/private/tmp/782e` | `docker buildx build --builder desktop-linux ... --target builder` and `--target server-package` | Docker Desktop's own builder, not the user's buildkit container | exit 0 | remove my image by its tag |
| Docker test node | container `autobyteus-782e-*` | the server image with my server package mounted | loopback port, fresh volumes | `/rest/health` | `docker rm -f -v` by exact name |
| Server image | — | the local `autobyteus/autobyteus-server:beta` image, read only | a new container from it changes nothing of the user's | — | image stays |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Phone identity | Phone Access pairing on the test node | test node only | gone with the node |
| Agent | scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`) | no model, no key | gone with the node |
| Voice Input | the extension packed from the extensions repository, test-signed catalog, "another server" provider pointing at a stand-in | no real speech service | gone with the node |
| Provider key for live cases | test vault (`~/.autobyteus-test`, sharing node) | never printed; test grant only | copy removed with the probe's temp home |

Safety: never Ryan's containers (`autobyteus-server-0/1/2`), their volumes, his buildkit container, his AutoByteus or a real key.

## Independent Group Pick

Note: I had read the whole implementation handoff, its Test Impact Plan included, before writing this pick, so it is not blind to that plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| node-access | the gate, the list, the file rule | — |
| remote-access | what a phone reaches | — |
| phone | every phone screen (AC-005) | — |
| file-explorer, workspaces, user-files, context-files | file reads that ask the rule | 3 |
| app-pages, app-catalog, app-runtime | application routes on the list | 3 |
| extensions, remote-collaboration | resolver refusals moved; dictation routes | 3 |
| others | always | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| node-access, remote-access, phone, file-explorer, workspaces, user-files, context-files, app-catalog, app-runtime, app-pages, extensions, remote-collaboration, others | Both | macOS results reused (IMP-03, IMP-11, IMP-16, IMP-19); Linux run of node-access; new phone and Docker cases |
| settings, agent-definitions, collaboration | Implementation only | avatar routes and one integration test: covered by IMP-03/IMP-11, reused |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/e2e/node-access/phone-owner-boundary.e2e.test.ts` | keys, settings, runtimes, file and skill writes refused; data folder closed, content folders open | AC-002, AC-006, AC-008 | Still Valid | read; IMP-11 passed it at `4c7de0e943` | Reuse on macOS; run on Linux (API-02) |
| `phone-list-surface.e2e.test.ts` | every unlisted operation and route refused | AC-001, AC-003 | Still Valid | read | Run on Linux (API-02) |
| `phone-closed-system-files-docker.e2e.test.ts` | `/proc` and server packages closed on two node kinds | AC-011, AC-012 | Needs Update: a Docker node's data folder is not in it (AC-007) | read | Add data folder cases (API-03) |
| `tests/e2e/applications/app-pages/application-agent-conversation.e2e.test.ts` | a phone reads, interrupts and reopens an application's conversation | AC-005 | Needs Update: continue, model change and switch options are never called by a phone | read | Add phone calls (API-08) |
| `autobyteus-web/tests/e2e/phone` probe | phone screens on built nodes | AC-005 | Still Valid; does not reach the node desktop, and answers dictation and two application calls in the browser | IMP-16, IMP-19, handoff | Reuse; add journeys (API-05 to API-07); run the live cases (API-09) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | release build; REQ-006 | No user sequence | fresh-start build, server Docker path, Linux arm64 | Existing Test | clean clone; `docker buildx build` of `builder` and `server-package` | a build input changed |
| API-02 | UC-002 to UC-006; AC-001, AC-003, AC-006, AC-008 | UC-004, as written | the server on Linux | Existing Test | the `node-access` tests in the builder image, as a non-root user | AC-006 asks for Linux |
| API-03 | UC-004, UC-005, UC-006; AC-007, AC-006 | UC-004, as written | Docker node, phone credential | Durable | data folder, workspace in, at and above it, direct, link, `..`; content folders and an outside file open | never run on a Docker node |
| API-04 | UC-009; AC-011, AC-012 | No user sequence | Docker node | Existing Test | the gated Docker suite against my build (same run as API-03) | my own build of the reviewed code |
| API-05 | UC-001, UC-005, UC-006; AC-005 | UC-005, as written | phone page on a Docker node | Journey | a paired phone: run, chat, Files tree, search, open file, Artifacts, an agent-named file, attachment upload and view; every answer the phone gets is checked | the file rule runs on Linux folders there |
| API-06 | UC-001; AC-005 | UC-001, as written | node desktop screen | Journey | on the phone, open the node's desktop and see its picture | no probe case; unavailable on macOS |
| API-07 | UC-001; AC-005 | UC-001, as written | dictation | Journey | phone in the app shell (bridge scripted): record, stop, text appears; the node runs Voice Input | the probe answers these calls in the browser |
| API-08 | UC-001; AC-005 | UC-001, as written | application conversation routes | Durable | a paired phone calls switch options, changes the model, sends a message | the probe answers these calls in the browser |
| API-13 | UC-004; AC-006, QR-001 | UC-004, as written | Docker node's logs, default logging | Durable | closed files refused on every way in: their content is in no log line, their path in no line but the request log's own | QR-001 as of SR-006 (DEC-009); round 1 checked the earlier words |
| API-09 | UC-001; AC-005 | UC-001, as written | phone probe live cases | Existing Test | MSP-98, MSP-106, MSP-107 with the test vault, with the refusal tap | need a real model |
| API-10 | release build; REQ-006 | No user sequence | fresh-start build, desktop macOS arm64 | Existing Test | the desktop job's steps in the clean clone | a build input changed |
| API-14 | release build (RELEASE.md); REQ-006 | No user sequence | demo phone build, iOS demo assets | Existing Test | `node scripts/build-mobile-web.mjs --demo` in the clean clone; its coverage check | the branch changed `demo/graphql/unreachable-operations.json` and `mobile-build-checks.mjs` |
| API-12 | gates | No user sequence | repository | Existing Test | typecheck, `check:test-catalog`, `git diff --check`, secret scan | new test code |
| R-01 | AC-001 to AC-012 | No user sequence | macOS suites, phone probe, Docker suite, gates | Reused | IMP-10, IMP-11, IMP-13, IMP-14, IMP-16, IMP-19 | they ran at `4c7de0e943`, or (IMP-16) before a change that alters no answer |

- Test progress log needed: Yes

### Reality Checks

None: every case above follows one listed use case as written, or has no user sequence.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-03 | `autobyteus-server-ts/tests/e2e/node-access/phone-closed-system-files-docker.e2e.test.ts` (or a sibling in the same folder) | a Docker node's folders differ; a change there would not show on macOS |
| API-08 | `autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation.e2e.test.ts` | three listed routes have no phone caller in any test |

## Durable Coverage To Update

As above.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- One Linux build (API-01) feeds API-02 (builder image) and API-03 to API-07 (server package mounted into the server image).
- Phone journeys: Google Chrome through `playwright-core` with phone emulation against the Docker node's loopback port; scripts in scratch, evidence in the ticket.
- Owned state to clean up: containers and volumes named `autobyteus-782e-*`, image `autobyteus-782e-builder:local`, `/private/tmp/782e`, `/private/tmp/782e-mine`, the sharing node if I start it.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| WSL node (planned as API-11, not run) | the Windows PC is off; DEC-008 (2026-12-23): do not run it, do not wait; evidence is IMP-09/IMP-13 and Microsoft's kernel source (`PROC_SUPER_MAGIC 0x9fa0`, `linux-msft-wsl-6.6.y`) | very low; if wrong, WSL is as in every release today | No | Accepted Unverified Risk (DEC-008); delivery names it |
| Linux x64, Windows desktop, Intel Mac | no such host | the rule has no CPU-specific code | No | — |
| Android app itself | the change is in the node; the phone page is the same in the app | low | No | — |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added: Yes
- Reroute Required Before Validation Execution: No
- Notes: known base failures (FU-782-02, autobyteus-894) are not investigated again.

## Round 2 (SR-006, DEC-009)

- What changed: the words of QR-001 and AC-006 only. No source file changed since round 1 (`git diff 4c7de0e943..HEAD` outside the ticket holds only this round's and round 1's test files).
- Rerun: API-13, adjusted in its suite; the whole gated Docker suite runs, so API-03 and API-04 run again with it. Every other round 1 result stands.
- Where the node logs, read for this round (`logging/runtime-logger-bootstrap.ts`, `docker/supervisor-autobyteus-server.conf`): the console and `<data>/logs/server.log`; in the image the supervisor keeps output and errors in two files. Round 1's case read `docker logs` only; the adjusted case reads all of them.
- Expected, from the code: the request log writes `http request completed` with the address for each answer of 400 or more (`http-access-log-policy.ts`); a closed file's REST refusal returns from `sendUserFile` without throwing (`user-file-reply.ts`); the workspace routes' own warnings need a thrown error (`workspaces.ts`), as for a file that is not there, which the case uses as its control.
- Check of the check: the case against copies of the built server whose refusal writes its own line, one with the path and one with the content.
- Reroute Required Before Validation Execution: No
