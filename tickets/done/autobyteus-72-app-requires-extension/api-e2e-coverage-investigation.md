# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-002)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-002)
- Supplemental Task Artifacts: `ui/configuration-page-mock.png`, `handoff.md`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (Pass, ARCH-REV-002)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md` (CRR-001, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, CRR-001 Pass; source at `fa83edf982`, head `d93e3a7f34`, base `1ef51a4a18`
- Prior Investigation Reviewed: `N/A`
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

`application.json` may name `requiredExtensions`. Each configuration surface (configuration page, in-application
Configure panel, phone Configure) says which one is missing and why, in one of five problem states; the desktop links to
the extension's card (or to updating AutoByteus), the phone has no link; the application's page reads the same list
through the SDK. Nothing is ever blocked, nothing is stored, and a failed read shows nothing (REQ-001 to REQ-007,
AC-001 to AC-011).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-008.
- Real-use scenarios added: the node is offline with no cached catalog (API-08); the other node of a desktop window is an
  older released AutoByteus (API-15); the user looks at the page while an install is running (API-08, API-12).
- Scenarios that fit no listed use case: `None`
- Rejected as contrived by the designer (not tested): requiring a version; installing from the application's page;
  requiring other things.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 manifest key | `New` | design DS-001 | accept, refuse by field name at `validate`, `pack` and import |
| UC-002, UC-004 notice on page and panel | `New` | DS-002, DS-003 | the whole user path, desktop |
| UC-003 nothing blocked | `New` | DEC-001 | Enter and launch unaffected |
| UC-005 phone | `New` | DS-002 | phone bundle, paired phone, no link |
| UC-006 page read | `New` | DS-004 | real page, both hosts |
| UC-007 applications without the key | `Passing through` | design | unchanged screens; existing suites and probes |
| UC-008 existing `extension=` links | `Passing through` (`ExtensionsManager.vue` changed) | DS-003 | installed settings and Shared folders still come into view |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | `Yes` | state rule, ready rule | unit on the real Extension Manager | real engine's own states | real Computer Engine journey |
| API / transport / contract | `Yes` | manifest key, three routes, phone list, SDK method | unit route tests with a fake host | no built node has answered them over HTTP except standalone (IMP-14) and the implementer's temporary runs | server E2E on a built node |
| Frontend component / state | `Yes` | notice, composable, panel, phone Configure, Extensions page scroll | component tests, mocked node | real routing, scrolling, return from Settings | browser probe |
| Browser integration / user journey | `Yes` | notice → Settings → install → back | temporary script only | no durable case | durable desktop probe and phone case |
| Authentication / session / permissions | `Yes` | two routes on the phone list | unit and phone-list E2E | a paired phone really reading them | server E2E, phone case |
| Desktop renderer / web-equivalent UI | `Yes` | as above | — | packaged `file://` renderer | isolated desktop instance |
| Desktop shell / Electron | `No` file changed; window of another node is shell behavior | node name and link targets in a second node's window | stand-in for `window.electronAPI` only | real second window | isolated desktop instance with two nodes |
| Process / lifecycle | `Yes` (composition) | both composition roots take the extensions host | unit compositions | built server start | startup E2E, every built-node run |
| Persisted-data transition | `No` | nothing stored | — | — | — |
| Worker / queue / distributed | `No` | — | — | — | — |
| External integration | `Yes` (read) | the published extension catalog and Computer Engine | stand-in only | the real package's states | real Computer Engine journey |

## Project Execution Discovery

- Assigned worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-72-app-requires-extension`
- Stack: Node 22 (`~/.nvm/versions/node/v22.23.2/bin`), pnpm 10, Fastify server, Nuxt web, Electron desktop, vitest, Playwright
- Testing guideline: `TESTING.md`, `TEST-CATALOG.md` (repository root)
- Conflicting or unclear instructions: `None`
- Changed build-input paths: `autobyteus-application-sdk-contracts/**`, `autobyteus-application-frontend-sdk/**`,
  `autobyteus-application-devkit/**` (contract and SDK packages) → fresh-start case API-13
- Secrets needed: `N/A` (no model, no provider key)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, environments, rules | E2E and probes under `env -i` with a temp HOME; one heavy run at a time; never the user's AutoByteus; probes own their stack; phone behavior proven on the phone bundle with a `MSP-<ticket>-<n>` case; catalog and module-cycle checks |
| `TEST-CATALOG.md` | groups | new tests go into their group's folder |
| `RELEASE.md` "Secret Gate" | evidence | `scripts/check_secrets.sh` after committing evidence |
| implementation handoff | environment | `umask 022` for server tests and nodes (the vault refuses a group-writable database) |

| Component | Working Directory | Start / Setup | Readiness | Stop / Cleanup |
| --- | --- | --- | --- | --- |
| Built server | worktree | `pnpm -C autobyteus-server-ts build`; suites and probes start `dist/app.js` | suite's own wait | suite stops it |
| Nuxt dev server, headless Chrome | worktree | started by each probe | probe's own wait | probe's cleanup receipt |
| Fresh clone and Linux desktop build | scratch `scratch-72-api-e2e/`, `ubuntu:22.04` container (the host has no compiler) | `pnpm install --frozen-lockfile`, job steps | exit codes | delete clone, container, image I built |
| Isolated desktop instance | that build, on my own Xvnc | `autobyteus-web/scripts/isolated-app/cli.mjs start --app …` under `env -i` | control port answers | `stop`; kill my Xvnc |

| Data / Fixture Need | Creation Method | Data Safety | Cleanup |
| --- | --- | --- | --- |
| Signed test catalog and stand-in extensions | throwaway ed25519 key, loopback server | test-owned | with the run |
| Real Computer Engine | the published catalog, installed by the test node into its own data root (short path: sockets) | virtual machine lives under that root; `HOME` is the run's | Remove, then delete the root |
| Applications | `applications/computer-desk`, the configuration fixture | invented data | with the node |

## Independent Group Pick

Written from `TEST-CATALOG.md`, the requirements, the design spec and the changed files of `1ef51a4a18..fa83edf982`,
before reading the implementation handoff's Test Impact Plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-sdks` | contracts parser, devkit validator, frontend SDK `requiredExtensions.list()`, sample `computer-desk` | — |
| `app-catalog` | the manifest reader and bundle carry the new key; import refusal | — |
| `app-runtime` | new service, runtime builder and contracts, standalone host route | rule 1 (new required input `extensions`), rule 9 |
| `app-pages` | notice on the application's pages, page route, `joinNames`, update link; holds `unit/api/security` | — |
| `app-config` | the configuration page and Configure panel | — |
| `extensions` | `isExtensionReady`, settings card scroll (`ExtensionsManager.vue`) | — |
| `node-access` | two new routes and phone permissions | — |
| `phone` | the phone's Configure | — |
| `server-lifecycle` | server composition changed (both composition roots) | rule 9 |
| `migrations`, `projects`, `remote-collaboration` | only their startup E2E, by rule 9 | rule 9 |
| `computers` | unchanged caller of the settings link (Computers panel, Shared folders) | UC-008 |
| `web-shell` | new texts in two languages | — |
| `others` | always | — |

Not picked, one line each: runtime groups, `agent-*`, `teams`, `orgs`, `collaboration`, `run-*`, `streaming`,
`conversation-view`, `composer`, files, `memory*`, `terminal`, `llm-providers`, `message-gateway`, `ts-*`, native app
wrappers, `build-release`: no changed owner, route or screen of theirs; `updates`: only the link's target string moved
(tested with the Applications page); `remote-access`: pairing unchanged; `desktop-shell`: no Electron file changed.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-sdks`, `app-catalog`, `app-runtime`, `app-pages`, `app-config`, `extensions`, `node-access`, `phone`, `web-shell`, `server-lifecycle`, `others` | `Both` | reuse the implementer's unit, component and gate results (API-01 to API-06); add server E2E on a built node, browser probes, phone case (API-07 to API-11) |
| `migrations`, `projects`, `remote-collaboration` | `Both` | composition-building unit tests are in IMP-04; the startup E2E run in API-07 starts both compositions; no data or startup order changed |
| `remote-access` | `Implementation only` | run its server unit and E2E folders (API-07): the phone list is what a paired phone may reach |
| `computers` | `API/E2E only` | nothing run: the Computers panel only builds the link and is unchanged; what the link shows is `ExtensionsManager.vue`, run in API-10 and API-12 (Shared folders) |

## Existing Durable Coverage Inventory

| Path / Test | Current Intent | Criteria | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| contracts, devkit, frontend SDK tests (`…application-required-extensions.test.mjs`, devkit test) | parser, `validate`, SDK read | AC-001, 002, 009 | `Still Valid` | IMP-01 | reuse |
| `server/tests/unit/…/application-required-extension-service.test.ts` | six states on the real manager | AC-004, 009, QR-001 | `Still Valid` | IMP-04 | reuse |
| `server/tests/unit/api/rest/app-pages/application-required-extensions.test.ts` | three routes, fake host | AC-009, 010, QR-002 | `Still Valid` | IMP-04 | reuse |
| web component, util, composable, panel, phone and settings specs | notice, words, late answers, scroll | AC-003 to 006, 010 | `Still Valid` | IMP-06 | reuse |
| server E2E `extensions/`, `applications/{app-catalog,app-config,app-pages}/`, `node-access/`, `remote-access/`, `startup/` | built-node journeys | UC-007 | `Still Valid` to be seen | not run since the change | run (API-07) |
| browser probes `app-config/` (2), `app-pages/` (full-mode, header-and-links, voice-input, page-isolation), `app-catalog/application-listing-probe.mjs` | application screens on a built node | UC-007 | `Still Valid` to be seen: the panel now makes one more request | not run | run (API-09) |
| `extensions/computer-engine-extensions-page-probe.mjs` | the engine's card | — | `Out Of Scope` | it opens Extensions without `extension=`; the changed watcher does not act | none |
| `extensions/extensions-page-probe.mjs` | voice input card | — | `Out Of Scope` | macOS only; no `extension=` link | none |
| `app-pages/application-chat-message-box-probe.mjs`, `application-links-desktop-probe.mjs` | SDK chat box; Electron link handling | — | `Out Of Scope` | neither shows a configuration surface | none |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, 006; AC-001, 002, 009 | `Passed` | SDK packages | `Reused` | `IMP-01` | ran on the source commit; only ticket files changed since |
| API-02 | UC-001 to 007 | `Passed` | server unit, architecture, integration; phone list | `Reused` | `IMP-04`, `IMP-05` | same |
| API-03 | UC-002, 004, 005, 007, 008 | `Passed` | web specs | `Reused` | `IMP-06` | same |
| API-04 | gates, sample package | `Passed` | repository | `Reused` | `IMP-03`, `IMP-07` to `IMP-10` | same |
| API-05 | UC-006; AC-009 (standalone) | `Passed` | standalone host and sample page | `Reused` | `IMP-14` | same |
| API-06 | UC-005, 007 | `Passed` | existing phone application cases | `Reused` | `IMP-12` | same |
| API-07 | UC-007 | `Passed` | built server | `Existing Test` | `vitest run` of the E2E folders above and `unit/remote-access` under `env -i` | not run since the change |
| API-08 | UC-001, 002, 003, 005, 006; AC-002, 004, 005, 008, 009, 010; QR-002 | `Passed` | built server over HTTP | `Durable` | new `server/tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts` | no built-node proof of the routes, states and refusals |
| API-09 | UC-007 | `Passed` | browser, built node | `Existing Test` | the seven probes above | a new request on the panel could break them |
| API-10 | UC-002, 003, 004, 008; AC-003 to 007, 010 | `Passed` | browser, built node, desktop window | `Durable` | new `web/tests/e2e/app-config/application-required-extensions-probe.mjs` | the user's path has no durable case |
| API-11 | UC-005; AC-008 | `Passed` | phone bundle, paired phone | `Durable` | new phone case `MSP-72-1` (the needs-newer wording, AC-004 (c), added in execution) | TESTING.md requires it |
| API-12 | UC-002, 006, 008; AC-004 (b), 005, 006, 009 | `Passed` | published catalog, real Computer Engine, sample application | `Journey` | install the real engine on a test node, watch the page, the sample's Send and the link through not installed → installing → ready → off → removed | the implementer used a stand-in only; needs a live system, not suited to CI |
| API-13 | build | `Passed` | fresh clone | `Temporary Probe` | SDK workflow `verify` steps; Linux x64 desktop build | build inputs changed |
| API-14 | UC-002, 004, 008; AC-003, 004 (c, e), 006 | `Passed` | packaged desktop app, two nodes | `Journey` | isolated instance of the API-13 build; configuration page, panel, link; a second node's own window | real shell; not suited to CI |
| API-15 | UC-002; AC-010 | `Passed` | released older node | `Journey` | that node's window in the new app; import of a package with the key | the upgrade order users really have |
| API-16 | catalog, cycles, typecheck, secrets | `Passed` | repository | `Existing Test` | `check:test-catalog`, `check:module-cycles --ticket`, server typecheck, `check_secrets.sh` | my tests are new files |
| API-17 | UC-001, 006; AC-011 | `Passed` | developer documentation | `Temporary Probe` | read the "Required extensions" section (added in execution) | AC-011 had no case |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result |
| --- | --- | --- | --- | --- | --- |
| API-08 installing state | user presses Install, opens the application page while it downloads | any user; real installs take minutes | none | the stand-in's install waits on a file (real: minutes) | `Passed` |
| API-08 offline | node without network, never fetched the catalog, opens the page | laptop offline at first start | one: offline | catalog server not reachable | `Passed` |
| API-10 | open the application, read the notice, click the link, install, come back | the user the feature is for | none | stand-in extensions | `Passed` |
| API-12 | the same with the real engine; then ask the sample to use it | same | none | nothing | `Passed` |
| API-15 | desktop updated, Docker or second computer not yet | owners with two nodes | none | nothing | `Passed` |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-08 | `autobyteus-server-ts/tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts` | manifest, routes, states, phone and page access on a built node |
| API-10 | `autobyteus-web/tests/e2e/app-config/application-required-extensions-probe.mjs` (+ `test:e2e:application-required-extensions`; cases a to g, g added in execution) | notice → Settings → back, which unit tests cannot drive |
| API-11 | `autobyteus-web/tests/e2e/phone/…` case `MSP-72-1` | phone behavior on the phone bundle |

## Durable Coverage To Update

None planned; a failure in API-07 or API-09 would be decided here first.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron 42. Instructions: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent: notice, texts, links, scrolling (API-10). Shell-specific: the packaged renderer and a second node's
  window (API-14, API-15).
- Server setup: the app's own embedded server with the signed test catalog through its developer overrides; second
  node is a built server of this worktree, then a released older one.
- No disturbance: isolated instance with its own data and ports on my own Xvnc with a clean environment.

## Live Environment And Fixture Plan

- Real Computer Engine: `/dev/kvm` readable by this user, QEMU present, 345 GB free. Node data root under
  `/var/tmp/ar72/` (SSD; planned on the HDD, moved because it was saturated; data root at most 69 bytes). One heavy run at a time.
- Evidence: state per route, DOM and screenshots, node log excerpts; no credentials or pairing values.
- Owned: processes, virtual machine, Xvnc, scratch folders; removed afterwards.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| Real phone or iPad | emulation covers a text notice without links | negligible | `No` | none |
| macOS, Windows and Linux arm64 desktop; the workflows' publish steps | not available; no platform-specific code changed | low: same renderer | `No` | release CI builds them |
| Live model run of the sample | the sample's agent is unchanged; only its Send guard is new | negligible | `No` | none |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
