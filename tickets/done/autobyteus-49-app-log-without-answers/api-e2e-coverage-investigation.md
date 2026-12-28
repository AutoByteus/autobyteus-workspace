# API/E2E Coverage Investigation: autobyteus-49

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (SR-004)
- Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec (required on every route): [design-spec.md](design-spec.md)
- Supplemental Task Artifacts: `N/A — none`
- Design Review Report: [design-review-report.md](design-review-report.md) (ARCH-REV-002 Pass)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record: [implementation-revision-record.md](implementation-revision-record.md) (IR-001)
- Code Review Report: `N/A — not applicable` (direct route, Medium / Low)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Current API/E2E Revision ID: `N/A` (first round)
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001, direct route
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this document

Code under test: `abfd399c50` (branch HEAD `70ed8c3173` adds only ticket documents). Base `0b243f0d3e`.

## Current Requirement And Design Basis

An application backend's messages to AutoByteus (answers, notifications, WebSocket frames, its calls into AutoByteus)
travel on a pipe of their own (descriptor 3). Standard output carries only what the application prints. So
`applications/<folder>/logs/worker.stdout.log` holds console output and nothing AutoByteus was sent, errors stay in
`worker.stderr.log` and in the standalone terminal, large and multi-byte answers arrive unchanged, secrets stay redacted,
and a host that ends without stopping the application does not cut its `onStop` off. No migration: old logs stay (DEC-004).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001, UC-002, UC-004, UC-005.
- Real-use scenarios added from investigating the implemented behavior: stopping paths of a loaded application (package
  reload, AutoByteus quit, AutoByteus killed; API-04) and the desktop app, whose server and workers run on Electron's
  Node, where a fourth descriptor has not been run (API-07). Both fall under UC-001/UC-002.
- Scenarios that fit no listed use case: none.
- Scenarios the designer rejected (not tested): an application writing to the message pipe itself.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 page asks, backend notifies or calls AutoByteus | Changed | requirements, design | Prove each arrives and no log holds it, on both hosts |
| UC-002 developer reads the app's logs | Passing through | requirements | Prove console output, child output and error stacks are still where they were; `onStop` still ends |
| UC-004 secrets redacted | Passing through | requirements | Existing redaction tests stay green |
| UC-005 long or multi-byte answers, output without a line break | Changed | P1 | Prove identical arrival through a real server |
| Engine's worker process (stdio layout) | Changed | design | Prove it under every runtime that starts workers here: Node (Studio, standalone) and Electron's Node (desktop) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | Yes | Worker-to-host frames move from fd 1 to fd 3; host-to-worker stays on fd 0 | Unit tests (fake process), real-worker integration tests | The built server's own logging and the page routes | Built Studio server run |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | No | Page routes and SDK unchanged | — | — | — |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | Yes | The embedded server spawns workers with Electron's Node | None | Whether fd 3 is free and usable in an Electron-as-Node child | Isolated desktop instance of a worktree build |
| Process / lifecycle | Yes | Worker exit, host death, stop | Real-worker integration tests | Stop paths of the built server | Built Studio server run |
| Persisted-data transition | No | Not Affected | — | — | — |
| Worker / queue / distributed coordination | Yes | The engine's host/worker channel | As above | As above | As above |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-49-app-log-without-answers`
- Project type and runtime stack: pnpm workspace; TypeScript server (Fastify, GraphQL), Nuxt/Electron web; Node 22.23.2
- Project testing guideline path(s): `TESTING.md`, `TEST-CATALOG.md` (repository root)
- Conflicting, missing, or unclear project instructions: none met
- Changed build-input paths: `None`. The diff touches `autobyteus-server-ts/src/application-engine/`, its tests and fixtures,
  and two module docs; no listed build input and no new import of another workspace package. No fresh-start build case.
- Required environment variables or secrets available: `N/A` (no real provider key: the model is a scripted endpoint)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Test layers, rules | Server e2e under `env -i` with a temporary HOME; `pnpm check:module-cycles --ticket` on clean commits; never the user's running AutoByteus or `~/.autobyteus`; isolated desktop instance for desktop-shell behavior |
| `TEST-CATALOG.md` | Test groups | Pick below |
| `AGENTS.md`, `autobyteus-server-ts/AGENTS.md`, `DESIGN.md` | Repository rules | No real keys outside the test vault |
| `autobyteus-application-devkit/README.md` | Standalone host for developers | `autobyteus-app start --package-root --data-dir --autobyteus <built autobyteus-server-ts>`; on Windows the devkit accepts only a built server folder |
| `docs/isolated-app-instances.md` | Desktop instance | `pnpm --silent isolated-app start --build`, `stop <id>`; own display on headless Linux |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built Studio server | worktree | `startBuiltTestServer` (`test-support/live-e2e/`) | about 65 s to start on this disk; own data folder | its health wait | `stop()`; `removeOwnedTestRuntime` |
| Standalone host | a temporary devkit project | `autobyteus-app create`, then `start` | same engine | "Standalone application ready" | Ctrl-C (SIGINT) |
| Scripted model endpoint | the probe | own HTTP server on 127.0.0.1, announced as an LM Studio host | OpenAI-compatible | answers `GET /models` | closed by the probe |
| Electron runtime | scratch folder | unpack `electron-v42.11.16-linux-x64.zip` from the download cache, checksum compared with the package's `checksums.json` | no display needed as Node | prints its versions | folder removed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Test application | `tests/fixtures/application-configuration/build-package.mjs`, its backend wrapped to add marked queries, an echo socket and a printing `onStop` | Invented marks only (the repository is public) | Temporary folders removed |
| Data folders | Fresh temporary folder per host (the task asks for one: old logs hold old answers) | Never `~/.autobyteus` | Removed; log excerpts kept as evidence |
| Owner credential | Created by the helpers per run | Never written to evidence | Dies with the process |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected` (SR-004, DEC-004). Old logs stay; nothing to prove beyond new output going to the same files.

## Independent Group Pick

**Deviation:** I had already read the implementation handoff, its Test Impact Plan included, before writing this pick. The
pick below is derived from the catalog and the diff, but it was not made blind.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-runtime` | The diff is in `application-engine` | — |
| `app-config` | Its tests read the worker logs and assert the redaction marker | — |
| `app-pages` | Its server e2e run real application backends through the built server, so every answer, notification and socket frame in them crosses the new pipe; `application-reload-repair` also names the changed owners | Search hit |
| `others` | Every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-runtime` | Both | Reuse IMP-03 |
| `app-config` | Both | Reuse IMP-03, IMP-04, IMP-05 |
| `others` | Both | Reuse IMP-03, IMP-05 |
| `app-pages` | API/E2E only | Run its server e2e (C-05). Implementation listed it unaffected with one search hit that it did not run. Finding resolved by running it. Its web tests and probes read no changed code: not run |

Not picked: `app-catalog` (its lifecycle e2e only checks files), `app-sdks` (no SDK or devkit source changed; the devkit's
`start` is exercised by API-05), all other groups (no changed code, no changed behavior).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/integration/application-backend/application-worker-message-channel.integration.test.ts` (new, implementation) | Real worker: marks arrive and are in no log; printed lines and stack in the logs; large and unterminated-output answers; `onStop` ends when the host is killed | AC-001, 002, 006, 007 | Still Valid | read; fails 3/3 on base (IMP-01) | Reuse IMP-03 |
| `tests/unit/application-engine/application-engine-client.test.ts`, `application-worker-output-redactor.test.ts` | Frames read from fd 3; redaction of frames and output | AC-005 | Still Valid | diff read | Reuse IMP-03 |
| `tests/integration/application-backend/` others | Real-worker behavior of routes, sockets, tools, stacks, configuration | UC-001, 002 | Still Valid | — | Reuse IMP-03 |
| `tests/e2e/applications/app-config/`, `tests/e2e/runtime/app-config/` | Built server: configuration, launch, redaction in worker logs | AC-005 | Still Valid | — | Reuse IMP-04 |
| `tests/e2e/applications/app-pages/`, `tests/e2e/runtime/app-pages/` | Built server: pages, conversations, run control, reload of an application | UC-001, preserved behavior | Still Valid | not run since the change | C-05 |
| `tests/architecture/others/node-access-boundaries.test.ts` | Names every node-access scenario | — | Out Of Scope | Red on the base (`NAS-86`, FU-002) | Left red on purpose |

## Planned Cases

| Case ID | UC / AC / Requirement | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| C-01 | UC-001, 002, 004, 005; AC-001, 002, 005, 006, 007 | UC-*, as written | Unit, architecture, real-worker integration | Reused | IMP-03 | Same code commit `abfd399c50`; header and counts readable |
| C-02 | all (static) | No user sequence | Typechecks, gates | Reused | IMP-02, IMP-06 | Code unchanged since |
| C-03 | UC-004; AC-005 | UC-*, as written | Built server, app-config e2e | Reused | IMP-04 | `abfd399c50`, 33/33 |
| C-04 | every ticket | No user sequence | Script, web, harness, core tests of `others` | Reused | IMP-05 | Ran on `b3ab3ab142`; `abfd399c50` only removes unused engine members, which these do not load |
| C-05 | UC-001; preserved "packages run unchanged" | UC-*, as written | Built server, application pages e2e | Existing Test | `vitest run tests/e2e/applications/app-pages tests/e2e/runtime/app-pages` under `env -i` | Not run since the change |
| C-06 | every ticket | No user sequence | Module cycles | Existing Test | `pnpm check:module-cycles --ticket` | TESTING.md asks API/E2E for it |
| API-01 | UC-001; REQ-001; AC-001 | UC-*, as written | Built Studio server: page routes, notification and application sockets, a call into AutoByteus | Temporary Probe | Probe script: import the test app, open the page's sockets, send marked query, notification, frame, run input; search every `logs` folder and the server's output | The boundary is guarded durably by the new real-worker test; this proves it once through the real server |
| API-02 | UC-002; REQ-002; AC-002 | UC-*, as written | Same server: `worker.stdout.log`, `worker.stderr.log` | Temporary Probe | Same script: print, child print, failing request | Same |
| API-03 | UC-005; REQ-005; AC-006 | UC-*, as written | Same server: several-MB multi-byte answer; answer after unterminated output | Temporary Probe | Same script | Same |
| API-04 | UC-002; REQ-002; AC-007 | Passed | Same server: package reload, AutoByteus quit, AutoByteus killed while the app is loaded | Temporary Probe | Same script: reload, SIGTERM, SIGKILL; read `onStop` steps, exit code and logs | Same |
| API-05 | UC-001, 005; AC-001, 006 | UC-*, as written | Standalone host started by the devkit's `start` | Temporary Probe | Devkit project, `start`, the same marked requests; search `logs` folders and the terminal | The developer's real entry; the durable test uses no host |
| API-06 | UC-002; AC-002 | Passed | Same standalone host: logs, terminal, Ctrl-C | Temporary Probe | Print, child print, failing request, then Ctrl-C | Same |
| API-07 | UC-001, 002 | UC-*, as written | The desktop app's runtime: built server and workers on Electron 42.11.16's Node | Temporary Probe | The API-01..04 run with the server started as the desktop starts it (`ELECTRON_RUN_AS_NODE=1 <electron> dist/app.js`) | No repository surface runs workers under Electron |

- Test progress log needed: `Yes` ([api-e2e-test-progress.md](api-e2e-test-progress.md))

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-04 | An application is loaded. (a) Its developer updates the package and reloads it; (b) the user quits AutoByteus; (c) AutoByteus ends without stopping the application | (a) a developer shipping a new build; (b) any user at the end of the day; (c) a crash or force-quit, the outcome UC-002 names | (a), (b): none; (c): one, the force-quit or crash | Nothing is held. The app's `onStop` prints five times with 50 ms between (250 ms in all), well within what flushing state takes | Passed | — |
| API-06 | The developer runs `autobyteus-app start`, uses the app, then presses Ctrl-C | An application developer testing the standalone build | None | Nothing is held; the model endpoint is scripted and answers at once | Passed | — |

## Durable Coverage To Add

None. The new boundary (frames on fd 3, output on fd 1) is guarded by the implementation's real-worker test, which fails on
the base. The built-server and standalone runs would add minutes of server start per run and guard no code this change
touches.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron
- Testing guideline used: `TESTING.md` (isolated desktop instance), `docs/isolated-app-instances.md`
- Web-equivalent behavior: none changed
- Shell-specific or lifecycle behavior: the embedded server spawns the application worker with Electron's Node
- Chosen validation approach: the built server under the Electron binary as Node, which is how the desktop starts it, with
  the same journey and log searches. **Changed during execution** from a packaged isolated instance: this host has no C
  toolchain (`make`, `gcc`), which the desktop build's native rebuild needs, and the only shell-specific part of this
  change is which Node the server and its workers run on. The packaged app itself is not launched (Not Tested below).
- How the run avoids disturbing an already-running desktop application: its own HOME, data folder and ports; no window

## Live Environment And Fixture Plan

- Startup order: scripted model endpoint; built Studio server on a fresh data folder; then the standalone host on another
  fresh folder; then the Electron runtime run. One heavy run at a time.
- Added during execution: API-06 control, the standalone run with the base's engine files put into the built server
  (and restored), to tell whether the observed Ctrl-C behaviour is old. All file runs under `umask 022` (C-05).
- Environment choices: no real provider or CLI; `OLLAMA_HOSTS` points at a closed port, `LMSTUDIO_HOSTS` at the scripted model.
- Seed data: the test app package only. Marks are invented words with a per-run random suffix.
- Evidence: the probe's assertion output, log excerpts, the list of searched files, the terminal output.
- Cleanup: servers, the instance, temporary folders and the model endpoint that this run started.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A server run natively on Windows (devkit with a built server folder; desktop on Windows runs its server in its own Linux) | No Windows machine or emulator here; a CI run needs a push, which this ticket does not do | Reasoned, not observed: Node writes synchronously on Windows only for descriptors 1 and 2 (`lib/net.js`, Node 22), so what the worker writes to descriptor 3 just before `process.exit(0)` (the stop reply, a notification sent in `onStop`) may be lost there. `stopEngine` still ends in the stopped state | No | FU-003 in `follow-ups.md` |
| Packaged desktop app launch (Linux, macOS, Windows) | No C toolchain for the Linux desktop build; no Mac or Windows | The shell only starts the server with piped output; the server and worker runtime is API-07 | No | none |
| macOS | No Mac | POSIX descriptors, as on Linux; not observed | No | none |
| Installed Windows desktop app (its WSL server) | No Windows | Same Linux code as tested here | No | none |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: none
