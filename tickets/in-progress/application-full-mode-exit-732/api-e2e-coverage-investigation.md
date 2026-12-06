# API/E2E Coverage Investigation — autobyteus-732 (application full-mode exit)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence and the
broader-validation decision are in `api-e2e-execution-coverage-report.md` (same folder).

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-002, approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001…SR-009)
- Design Spec: `design-spec.md` (SR-003…SR-009)
- Supplemental Task Artifacts: approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md` (VIS-001…VIS-025); `evidence/repro/`, `evidence/data-contract/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-003…007)
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002, Pass 9.5)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: N/A (first API/E2E entry)
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/code_reviewer` CRR-002 pass (run `code_reviewer_8a908cfc93bc440c934ed8fcd38360a6`), 2026-12-06
- Commit under validation: `df2572c0b9` (code `69b27699f2`), branch `codex/autobyteus-732-application-full-mode-exit`; base merged
  at `890ce40213` (`origin/personal` @ `b441ecbb5c`, still the tip of `origin/personal` on 2026-12-06)
- Validation checkout (own, per the own-worktree rule): `git clone --no-local` of the ticket worktree at `df2572c0b9` in
  `/private/tmp/api732/wt`, branch `codex/autobyteus-732-api-e2e`; my test and document commits go there and reach the ticket
  branch by fast-forward (`git merge --ff-only codex/autobyteus-732-api-e2e`).

## Current Requirement And Design Basis

REQ-001…REQ-013 / AC-001…AC-011. Server: Stop route and stop mark (record C) held across restarts, one start gate, event
hold, tool refusal, running feed `/ws/applications/running` (F), Agent activity GraphQL (E) with record D `ended_as`, run
owners (G/H), run visibility and delete refusal, setting I, record L (`defaultWorkspaceRootPath`), short folders (record A),
new runs in `workspace/`, startup migration `20261204_application_short_folders`. Web: kept pages in the default layout's
host, bar, Full screen, running rows/strip dot/chips, Stop dialog, simplified application page, read-only run view, settings
switch, en/zh-CN texts. ASM-001 (a hidden iframe keeps running in Electron) is open and is this stage's to prove (AC-008).

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-001…SCN-009 (all supported normal scenarios).
- Real-use scenarios added from the implemented behavior:
  - RU-1 the user upgrades from the released build: data the RELEASED server wrote (an installed app with settings, a saved
    folder choice, an app-started team run in `runtime/`) is started by this build (trigger: AutoByteus start after update).
    The implementation proved the migration on unit fixtures only (IMP-01).
  - RU-2 the app's backend is stopped while one of its runs is still working (a held scripted turn), from the real REST
    route the Stop dialog calls; the feed, Agent activity and the page route are read through their real transports.
  - RU-3 the node restarts with the stop mark set (an AutoByteus restart): the app stays stopped until Enter.
  - RU-4 two windows of one node (a second desktop window / a second feed connection): marks agree; Stop in one closes the
    other's kept page.
  - RU-5 the desktop app (Electron) keeps a hidden app page alive while the user works elsewhere for a while (ASM-001).
  - RU-6 the founder's "Show application runs" switch flipped on and off through the real settings mutation.
- Contrived scenarios: none recorded by the designer.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 bar, Full screen | Changed | REQ-001 | Web specs (reused) + browser journey + Electron journey |
| BEH-002/003 leave keeps running | Changed/Preserved | REQ-002/003 | Browser and Electron journeys; server: nothing sent on leave |
| BEH-004 running marks from the node | Added | REQ-005 | Server E2E on the feed (connect, change, second connection); browser journey |
| BEH-005 same page on re-entry | Added | REQ-004/006 | Browser (IMP-30) + Electron (ASM-001) |
| BEH-006 Reload page | Changed (label) | REQ-008 | Browser journey: new page, same worker |
| BEH-007/008 Stop and hold | Added | REQ-007 | Server E2E (REST stop, feed, activity, 409, restart, Enter); browser/Electron journeys |
| BEH-009 simplified page | Changed/Removed | REQ-009/010 | Web specs (reused); browser screenshots; stale probes updated |
| BEH-011 app runs out of run history | Added | REQ-011 | Server E2E through GraphQL (list, owners, delete refusal, switch, removal); browser read-only view |
| BEH-012 short folders, `workspace/`, migration | Added | REQ-012/013 | Server E2E on a fresh install (AC-009) and an upgrade of data a released build wrote (AC-010) |
| Removed: immersive panel, setup header, loaded-workspaces mode | Removed | REQ-009, design Removal plan | Stale web probes rewritten or removed |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | run control, marks, observer working, activity, owners, visibility, folders | unit + integration (IMP-01…07, 18, 19, 21, 22) | real composition in a built server, restart persistence | built-server E2E |
| API / transport / contract | Yes | REST stop, 409, WS feed, GraphQL activity/owner fields, setting, record L (REST) | unit route tests | real HTTP/WS/GraphQL on a built node | built-server E2E |
| Frontend component / state | Yes | host store, feed store, components | web suite (IMP-16, 24, 25) | — | — |
| Browser integration / user journey | Yes | whole entered-app journey | IMP-15/IMP-30 render check (no working agent, no job) | Stop with a working agent, Reload page, window reload, second window, Back to AutoByteus, zh-CN | durable browser probe |
| Authentication / session | Yes (new WS route) | feed route needs the owner credential | — | an unauthenticated feed connection | server E2E |
| Desktop renderer / web-equivalent UI | Yes | same renderer | browser probe | — | — |
| Desktop shell / Electron | Yes (premise) | hidden iframe in Electron's Chromium (ASM-001) | none | timers/state of a hidden page in Electron | isolated desktop instance of the fresh-start build |
| Process / lifecycle | Yes | worker stop/start, restart with mark | unit | real worker process ids across stop/enter/restart | built-server E2E |
| Persisted-data transition | Yes | migration, record D column, record A | unit fixtures (IMP-01, IMP-21) | data a released build actually wrote | gated upgrade E2E (base build) |
| Worker / queue | Yes | event hold after Stop | unit | — | server E2E (page route 409) |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732` (implementation's); validation runs in my own clone `/private/tmp/api732/wt`.
- Project type: pnpm monorepo; Node 22.23.1; Fastify server (`autobyteus-server-ts`), Nuxt/Electron web (`autobyteus-web`).
- Testing guideline: `TESTING.md` (repository root); no closer `TESTING*.md`.
- Conflicts: none.
- Changed build-input paths (`git diff --name-only b441ecbb5c...df2572c0b9`): `autobyteus-application-sdk-contracts/src/execution-resources.ts`, `autobyteus-application-devkit/tests/application-config-export.test.mjs`, `autobyteus-server-ts/typecheck-baseline.json`, `autobyteus-web/generated/graphql.ts` → fresh-start desktop build (F-01) and the application SDK workflow's `verify` steps (F-02).
- Secrets: none needed (scripted AGY CLI; no provider key, no test vault).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Test layers, Choosing the path, Cheap gates and whole suites | layers, once-per-ticket suites | server source → whole `pnpm test:e2e` under `env -i` (API/E2E); web source in phone bundle → whole phone probe; contract source → package test + server suites; devkit change → devkit `test`, `test:engine-config` |
| `TESTING.md` § Fresh-start build | build inputs | fresh clone, frozen install, `build:electron:mac -- --arm64`, verify steps from `release-desktop.yml`; SDK `verify` job steps |
| `TESTING.md` § Environments (machine load, clean env, migrations on synthesized data, faithful ledger) | safety | `env -i` allowlist; one heavy run; migrations only on test-made data |
| `TESTING.md` § Browser probes; `autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs` | probe stacks | own node + Nuxt dev with `AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL`, `AUTOBYTEUS_ALLOWED_ORIGINS` |
| `docs/isolated-app-instances.md`, `TESTING.md` § Rules 1–5 | Electron | `pnpm --silent isolated-app start --from-worktree --data-root <own>`; CDP via `controlEndpoint`; `stop` |
| `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` | built-server app pattern | `startBuiltTestServer`, configuration-probe package, `launchProbeRun`, scripted AGY |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts` | released-build upgrade pattern | gate `…_BASE_APP=<base dist/app.js>` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Own clone | `/private/tmp/api732/wt` | `git clone --no-local`, `CI=true pnpm install --frozen-lockfile` (shared store) | ~10 GB | install exit 0 | `rm -rf /private/tmp/api732` at the end |
| Base clone (released-build stand-in) | `/private/tmp/api732/base` | clone at `b441ecbb5c`, frozen install, server build | base of the ticket = tip of `origin/personal` | build exit 0 | same |
| Built test nodes | per test runtime roots under `tests/.tmp` | `startBuiltTestServer` | scripted AGY | `/rest/health` | the suites' own cleanup |
| Nuxt dev + Chromium | probe-owned | probe | one probe at a time | probe waits | probe cleanup receipt |
| Isolated desktop instance | fresh-start clone | `isolated-app start --from-worktree --data-root /private/tmp/api732/desk` | fresh HOME: never a credential-storing action (keychain prompt) | `start` JSON | `isolated-app stop <id>` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| An app with a page, backend and an agent team | `tests/fixtures/application-configuration/build-package.mjs` (`launchProbeRun`) | test-made package | test roots removed |
| A working app run | scripted AGY `CALL_TOOLS` with `untilFile` (holds the turn) | no provider | released at test end |
| Released-layout data | the base build writes it through its own GraphQL/REST | never the founder's data | removed |

## Persisted Data Transition Coverage Basis

- Approved decisions: `Migration Required` (folders and references), `Discard or Rebuild` (run lookup), `Directly Usable — No Migration` (record D `ended_as`), `Not Affected` (C, I, new tables).
- References: design-spec "Persisted Data / State Transition Decision", "Migration Plan"; handoff "Persisted Data Transition Check".
- Representative existing data: what the base build (`b441ecbb5c`, the released layout) writes on its own: two packages with the same local app ID, saved settings, a saved custom folder inside the app's folder, an app-started team run whose workspace is `runtime/`.
- Evidence planned: API-12 — after this build starts: short folders `configuration-probe` and `configuration-probe-2`, A rows, `workspace/` created, `runtime/` files in place, run metadata/team tree/indexes/`workspaces.json`/launch overrides rewritten, settings and saved values read back, the past run listed and its files readable, ended runs hidden (lookup rebuilt), the app enters and works; a second start changes nothing (bytes); a failed rename keeps the old folder working with a warning.
- Record D direct use: binding tables written by the base build read `DONE` for ended bindings (API-12 reads Agent activity of the base-built run).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| server `tests/e2e/applications/*.e2e.test.ts` (configuration, listing, listing-lifecycle, page-isolation, native tool search, standalone configuration) | app import, settings, listing, page isolation | preserved behavior | Still Valid (to confirm in the whole run) | no assertion on folder names (grep) | run in API-20 |
| server `tests/e2e/runtime/application-import-codex-launch`, `application-reload-repair` | Brief Studio import, reload, repair | preserved | Still Valid (to confirm) | — | run in API-20 |
| server `tests/e2e/helpers/studio-application-api-services.ts` | E2E helper (changed by the ticket) | — | Still Valid | changed shared helper → whole E2E | API-20 |
| web `tests/e2e/application-setup-header-probe.mjs` (+ script) | DEC-006 setup header pill/heading/description, entry gate title, "Enter application" | autobyteus-39 header, removed by REQ-009 | Stale / Remove | `utils/application/applicationSetupHeader.ts` removed in this ticket; REQ-009 "Removed: … the separate entry box" | remove (below) |
| web `tests/e2e/application-configuration-probe.mjs` | settings fields, Enter gate, secret journey, Configure | REQ-009 settings (preserved values) | Needs Update | entry and Configure moved (bar ⋯ menu), secret texts changed | API-31 |
| web `tests/e2e/application-page-isolation-probe.mjs` | sandbox, handshake, refusals | preserved (autobyteus-39) | Needs Update | entry path changed | API-32 |
| web `tests/e2e/application-listing-probe.mjs` | Settings → Applications listing; BRW-01 opens an app | preserved; BRW-01 entry | Needs Update if it asserts the old entry (to check) | — | API-33 |
| web `tests/e2e/workspace-responsive-probe.mjs` `validateApplicationImmersiveBoundary` | setup phase, "Enter application", immersive phase | removed immersive phase | Needs Update (rewrite the application part to the bar layout at 700×700) | selectors `application-setup-phase`, `application-immersive-phase` gone | API-34 |
| `evidence/IMP-15-render-check/render-check-probe.mjs` (ticket evidence, not repository) | the entered-app journey in Chromium | REQ-001…009 | Replace by a durable repository probe | — | API-30 |
| server `tests/setup/prisma-env.ts` (round 2) | setup for in-process servers and stores in every server test | the `application_storage` capability this ticket holds back until its migration ran | Needs Update | API-20: `application-reload-repair` 0/5 on the branch, 5/5 on base; in-process servers answered `APPLICATION_STORAGE_NOT_MIGRATED` because no test startup applies readiness | set the capability ready in the setup; the 2 unit tests of the held-back state set it themselves |
| server `tests/e2e/runtime/agent-runtimes-running-agents.e2e.test.ts` RA-04 (round 2) | the studio's `terminateAgentTeamRun` of an app's team run answers "Agent team run not found." | SR-007 (the studio's Stop of an app's run goes to the app's host) | Needs Update | branch: `success: true`; base 4/4 | the check moves to the end of RA-04 and asserts SR-007: success, and the runtime's running count drops to 0 |
| server `tests/e2e/app-data-migrations/remove-built-in-project-task-manager-startup` E-004, `tests/e2e/projects/projects-startup-migration` standalone cases (round 2) | a standalone app host on the same data, then the Studio starts | preserved (both starts work) | Still Valid | base 4/4 and 6/6; branch red because the Studio exits at startup | their red is AF-002, not a stale assertion |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | all | web/server units, guards, typechecks, codegen, render check | Reused | IMP-16…IMP-30 (and IMP-01…IMP-15 as the handoff's rerun plan keeps them) | ran on `69b27699f2` or on code IR-002 did not change (handoff rerun plan; `git diff 69b27699f2 df2572c0b9` touches only `tickets/`) |
| API-02 | REQ-009 (record L) | server integration reached by record L | Existing Test | `vitest run tests/integration/application-backend tests/integration/application-configuration tests/integration/run-history` | record L resolves a layout for every view; IMP-22 ran orchestration/platform/api only |
| F-01 | build | fresh-start desktop build | Existing Test | fresh clone, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64`, verify Prisma + terminal runtime | contracts src, `generated/graphql.ts`, baseline changed |
| F-02 | build | application SDK workflow verify | Existing Test | `release-application-sdk.yml` verify steps from the clone | contracts package changed |
| API-03 | REQ-012, SR-006 | devkit `config` | Existing Test | `pnpm -C autobyteus-application-devkit test`, `test:engine-config` | devkit test and `standalone-application-configuration.ts` changed; no IMP check ran them |
| API-10 | AC-009 | built server: import, storage, app-started team run | Durable | new `tests/e2e/applications/application-run-control.e2e.test.ts` case ARC-01 | first proof on a real node |
| API-11 | AC-005, AC-003, REQ-007 | built server: REST stop, feed, activity, 409, restart, Enter | Durable | same file ARC-02…ARC-05 | real transports and real worker/restart |
| API-13 | AC-011 | built server: run history, owners, delete refusal, switch, removal | Durable | same file ARC-06…ARC-07 | GraphQL list paths on a real node |
| API-12 | AC-010, REQ-013 | upgrade of data the base build wrote | Durable (gated: base build) | new `tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` with `APPLICATION_FOLDERS_UPGRADE_BASE_APP` | only unit fixtures so far |
| API-20 | all server | whole server E2E | Existing Test | `env -i … pnpm test:e2e` | once per ticket (TESTING.md) |
| API-22 (round 2) | REQ-013, AC-010 (folders), preserved node start | built server started twice on the same data | Durable | new `tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts`: import → never enter → remove the package → restart | AF-002: this build records a folder at import, before the app has a platform database |
| API-21 | regression | whole phone probe | Existing Test | `pnpm -C autobyteus-web test:e2e:mobile-shell` | if the changed renderer code is in the phone bundle (checked by grep of `dist-mobile`) |
| API-30 | AC-001…AC-007, AC-011 | browser journey on a built node | Durable | new `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` (`test:e2e:application-full-mode`) | the journey with a working agent, Reload page, window reload, second window, Back to AutoByteus, zh-CN, 390 px |
| API-31…34 | preserved | stale probes | Durable (update/remove) | rewrite the entry steps; remove the setup-header probe | stale after REQ-009 |
| API-40 | AC-008, ASM-001 | isolated Electron instance of the F-01 build | Journey (temporary CDP driver in ticket evidence) | start instance, import package, enter, type, leave for > 60 s, return, Reload page, Stop, restart, still stopped, Enter | Electron shell premise; a repository harness for app journeys in Electron does not exist and the driver is specific to this ticket |

- Test progress log needed: Yes (`api-e2e-test-progress.md`).

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-10, 11, 13 | `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts` | Stop/Enter/feed/activity/visibility have no E2E through real transports |
| API-12 | `autobyteus-server-ts/tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` | the upgrade of the founder's own app folders |
| API-30 | `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` + `package.json` script | the product journey ("enter → use AutoByteus → enter again → Stop") |
| API-22 | `autobyteus-server-ts/tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts` | the node must start after a never-opened app's package was removed (AF-002); no test removed a package before its app started and then restarted |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-31 | `application-configuration-probe.mjs` | enter through the page Enter, Configure through the bar ⋯ menu, new secret texts | keep the secret byte checks |
| API-32 | `application-page-isolation-probe.mjs` | enter through the page Enter / running row | keep every isolation check |
| API-33 | `application-listing-probe.mjs` | only if it asserts the removed entry | — |
| API-34 | `workspace-responsive-probe.mjs` | the application part: page and entered app beside the strip at 700×700 | — |
| API-11 | `application-run-control.e2e.test.ts` ARC-03 | the `request` check becomes a hard assertion (SR-010 fills it) | round 2 |
| API-20 | `tests/setup/prisma-env.ts` | in-process servers and stores get the `application_storage` capability ready | round 2, above |
| API-20 | `agent-runtimes-running-agents.e2e.test.ts` RA-04 | the studio's terminate of an app's run asserts SR-007 at the end of the case | round 2, above |

## Durable Coverage To Remove

| Existing Path / Test | Obsolete Assertion And Why | Evidence | Replacement Coverage Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` and `test:e2e:application-setup-header` | the setup page's kind pill, heading and description (DEC-006 of autobyteus-39), the entry gate title, "Enter application" | REQ-009 removes the separate entry box and technical/developer sections; `applicationSetupHeader.ts` removed (handoff Legacy check) | API-30 asserts the new header (icon, name, own description, chip, Enter/Stop, the plain reason) in en and zh-CN; `ApplicationShell.spec.ts` covers its states |

## Desktop Application Validation Plan

- Shell: Electron 42 packaged app (`build:electron:mac`), from the fresh-start clone (F-01).
- Web-equivalent behavior: everything but ASM-001 — proven by API-30 in Chromium.
- Shell-specific: a hidden, `inert` iframe in Electron's renderer keeps its JS timers and state while the user is elsewhere for a while; the packaged renderer (`file://`) talks to its embedded node (feed WebSocket, REST stop).
- Approach: `isolated-app start --from-worktree --data-root /private/tmp/api732/desk-…` with a fresh HOME; drive the window over CDP (Playwright `connectOverCDP`), attaching before the app frame exists; import the probe package through the window's own credential (read from its requests, never written).
- No disturbance: own data root, own ports; the founder's running AutoByteus (pid seen in `ps`) is not touched; no credential-storing action (no node add, no Connect) in the fresh-HOME instance.

## Live Environment And Fixture Plan

- Order: own clone install → base clone + server build → server build in own clone → API-02/API-03 → API-10…13 → API-20 (background, alone) → web probes API-30…34 → phone bundle check, API-21 → F-01 (its own clone) → API-40.
- Machine load: `uptime` before each heavy run; one heavy run at a time; `--maxWorkers=2`.
- Evidence: per case under `tickets/in-progress/application-full-mode-exit-732/evidence/api-e2e/<case>/`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Lead Radar / Proofline on the founder's node | constraint: leave them untouched | their own wording after Stop (out of scope) | Yes (his own apps and data) | delivery |
| Signing, notarization, other OS builds | need the release runner | release-only | No | RELEASE.md |

## Ambiguities Or Reroute Triggers

None at planning time. A hidden page that loses state or stops its timers in Electron is the design's escalation trigger (Design Impact).

Found during execution (round 1): **AF-001**: Agent activity's `request` ("what it was asked", REQ-011; design record E sources it from the run history row `summary`) is empty for every run an application started. The app input path (`application-execution-scope.ts` `postAgentInput` → `run.postUserMessage`, `postTeamInput` → `run.postMessage`) never records the run's first-message summary; the only recorders are the Studio's own paths (`agent-run-command-coordinator.ts:110`, `agent-team-stream-handler.ts:213`, `agent-org-stream-handler.ts:188`, remote collaboration). The base build `b441ecbb5c` leaves the same summary empty, so the data gap is older. It becomes visible in this ticket because the new Agent activity rows are where users read it. The round ended on this product Fail (ARC-03); see the execution report.

Found during execution (round 2): **AF-002**: the Studio exits at startup when an application has a folder record but no platform database and is not in the catalog: "Startup presence 'PERSISTED_ONLY' for '<id>' cannot produce NO_PERSISTED_STATE." This build records the folder at import (`ensureWorkingDirectoriesPrepared` from the catalog transition and from startup), and `listKnownApplicationIds` now returns every folder record (`folderStore.listApplicationIds()`), while `getExistingStatePresence` still answers `ABSENT` without `db/`. The base build listed only folders with a platform database. The design sets both halves ("The known apps are the A rows", A rows allocated at install) without defining recovery for an A row without a platform database, so the preliminary classification is `Design Impact`. User path: import an app, never open it, remove its package, restart → the node does not start. Also reached by a standalone app host on the same data (two existing E2E files). The round ended on this product Fail; see the execution report.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Notes: plan follows the founder's cumulative-evidence rule: implementation's IMP-01…IMP-30 are reused; nothing they ran is repeated. Round 1 ended at the product Fail AF-001; the cases not reached stay planned for the next round on the fixed commit. Round 2 (on `d4e9a525c8`) ended at the product Fail AF-002; API-03, API-21, the API-34 rerun, F-01 and API-40 stay planned for round 3. Round 3 (on `47ec00244b`, code `aef781e599`, SR-011): AF-002 is confirmed fixed first (API-22 and the two startup files), API-20 reruns only where SR-011 reaches (the application startup, recovery and reconciliation E2E files, API-12), and the open cases run: API-03, API-21 (the phone bundle includes changed renderer code: the icon bundle, demo GraphQL, `layouts/default.vue`, workspace history), API-34, F-01, API-40. Round-2 results for code SR-011 does not touch are reused (API-02, F-02, API-30…33, ARC). API-34's leave step is updated for the 700 px drawer mode (`open-drawer`), which this ticket did not change.
