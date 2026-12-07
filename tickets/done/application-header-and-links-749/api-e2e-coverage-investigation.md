# API/E2E Coverage Investigation — autobyteus-749

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence
scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-006; REQ-001…REQ-008, AC-001…AC-007, DEC-001…DEC-004)
- Investigation Notes: `investigation-notes.md` (S-01…S-09, R1, P1, A-01…A-15)
- Solution Revision Record: `solution-revision-record.md` (SR-001…SR-009)
- Design Spec (required on every route): `design-spec.md` (SR-009; Link Opening Rules, Owner-Only Application Actions, L, L-IPC, T, T-API, DS-001…DS-003)
- Supplemental Task Artifacts: Product UI specs (normative) `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-header-and-links-749/ui-ux-spec.md` (VIS-001…020) and `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-link-confirmation-749/ui-ux-spec.md` (VIS-021…030); `evidence/repro/header-and-links-repro.mjs` (R1); `evidence/premise*/`; `evidence/probe/header-and-links-browser-probe.mjs` (the implementation's probe, run 2 only)
- Design Review Report: `design-review-report.md` (ARCH-REV-004, ARCH-REV-005 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001` (round 1 result: Fail, HL-09)
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, CRR-002 Pass, "ready for API/E2E (Medium / High)"
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file, round 1
- Commit under validation: `cc8e571e53` (head; product code as of `e6c941f45a`; base `032c69e8e1`)

## Current Requirement And Design Basis

- **Header (REQ-001, REQ-002; AC-001, AC-002).** An entered application shows only its own page beside the navigation:
  no AutoByteus bar and nothing over the page. The controls (Full screen │ Agent activity · Configure · Reload page │
  Stop application, per the spec's Menu Items By State) are one ⋯ menu on the shown application's running row, or on its
  strip tile (collapsed panel, narrow window), headed there by its name. Full screen is the document's own full screen,
  left with Esc, focus back on ⋯ or the tile; in the desktop app a 3 s "Press Esc to exit full screen" note. The
  couldn't-start card reads "Nothing was changed. Check its setup, then try again." with Configure and Try again.
- **Links (REQ-003…REQ-007; AC-003…AC-006).** An app built with the new SDK turns a click on an outside `http(s)` link
  (new-tab or plain) and `openExternalLink(url)` into event L. The host refuses (no box, nothing opens) when a menu,
  panel, the Stop question, the drawer or a box is open; when the request is not from the shown, running app's frame;
  when the URL is not `http:`/`https:` or is the window's or the node's origin; without transient activation; during the
  3 s after a Cancel; for the rest of the visit after two Cancels. Otherwise: for an app that asks, the AutoByteus box
  (Open after 500 ms; a key held from before ignored; "Don't ask again" stored only with Open); for a trusted app, open
  at once, one per click (activation consumed). Desktop: `application-page:open-url` → main re-checks the scheme →
  `shell.openExternal`, log line without the URL. Browser: `window.open(url,'_blank','noopener,noreferrer')`. Link trust
  T on the node (GET/PUT `/rest/applications/:id/link-settings`), the Links switch in Configure, forgotten on package
  removal. An app built with an older SDK loads and works; its links stay blocked (AC-005).
- **Owner-only actions (REQ-008; AC-007).** A phone credential gets 403 `NODE_ROUTE_NOT_PERMITTED` on POST
  ensure-ready, stop, reload; PUT configuration; PUT/DELETE execution-resource-configurations/:slotKey; GET/PUT
  link-settings; nothing changes. Reads and `POST …/selection-preview` stay open to phones. The owner works as before.
- **Preserved:** page isolation (sandbox, opaque origin, no popups or top navigation); every bar control reachable;
  Full screen per visit; leaving keeps the app running (732); contract version stays "4" (S-06); in-app links stay in
  the app.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (use an entered app beside AutoByteus and in Full screen), SCN-002
  (open a lead's source: new-tab link), SCN-003 (a plain web link), SCN-004 (untrusted page: timer, scheme, own address,
  repeat, hidden page, panel open), SCN-005 (paired phone calls an application action).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - **RS-01 an app built with the previous SDK** (AC-005): the founder's Lead Radar and Proofline today; the page is
    bundled against the base commit's SDK source and loaded through the real host.
  - **RS-02 an in-app link** (preserved, design "Links within the app keep working inside it"): a link under the
    page's own path is clicked; the page navigates inside its frame, no request L.
  - **RS-03 a link to AutoByteus's own address from the page** (REQ-004): the page asks for the node's origin (a
    real page can know it from its launch hints) and for a `javascript:`/`file:` URL through `openExternalLink`.
  - **RS-04 trust survives a node restart and is forgotten on package removal** (REQ-007): the owner trusts an app,
    the node restarts (desktop quit and start), the package is removed and imported again.
  - **RS-05 the desktop link journey in the packaged app** (AC-003, AC-006 desktop): the real main process and its
    `application-page:open-url` channel, the OS opener replaced by a recorder in the test-owned app process (the AC's
    "test seam in the isolated instance"). Input: clicks inside the app's page through Chromium's input routing
    (Playwright's mouse), the box's buttons through Electron's native input (`sendInputEvent`); see the Desktop plan.
  - **RS-06 the existing journeys that crossed the removed bar** (732 FM-*, configuration, setup-without-default-runtime,
    responsive probes): the same user journeys now go through the row's ⋯.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): the reviewer's S-03
  (a trusted app above 1 request per second; superseded by consumption, CRR-001 C-03) and C-04 (trust kept across an
  update that drops and re-adds an app ID).

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 bar and floating control → row ⋯ / strip tile; document full screen | Changed / Removed | REQ-001, REQ-002; design Removal Plan | Four existing browser probes assert the removed bar (stale, this ticket's); browser journey of the new controls; desktop journey of the controls |
| BEH-002, BEH-003 outside links reach the user's browser | Added | REQ-003, REQ-005; DS-003 | Browser probe (new tab), packaged desktop probe (main channel, OS opener seam) |
| BEH-004 refusals, box, quiet, visit, 500 ms guard | Added | REQ-004, REQ-006; Link Opening Rules | Unit tests (reused); browser probe for real activation and timers; desktop for native input consumption |
| REQ-007 link trust T | Added | T, T-API | Server unit tests (reused); built-server E2E (restart, removal); browser and desktop journeys |
| REQ-008 owner-only application actions | Changed (permission) | SR-009; NAS-63 | Route unit tests (reused); built-server E2E with a real paired phone credential |
| Older-SDK apps load, links blocked | Preserved | REQ-005, AC-005 | Browser probe with a base-SDK page |
| Page isolation (sandbox) | Preserved | Preserved Behavior | Browser probe reads the iframe's sandbox attribute; durable `application-page-isolation-probe` (unchanged by the diff) |
| Contract version "4" | Preserved | S-06 | Contract tests (reused); RS-01 |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | T store/service; removal finalizer | IMP-01 (real sqlite) | Restart and removal through the real node | Built-server E2E |
| API / transport / contract | Yes | link-settings REST; event L (contract "4"); L-IPC | IMP-01, IMP-02, IMP-03, IMP-05, IMP-08b | Real page → host → server across processes | Browser probe; built-server E2E |
| Frontend component / state | Yes | menus, rows, strip, host store, opener, box, Links section | IMP-04, IMP-12 (happy-dom) | Real layout, focus, full screen, activation | Browser probe |
| Browser integration / user journey | Yes | real iframe clicks, activation, `window.open`, document full screen | IMP-11 (HL-01…04, run 2, pre-fix tree) | HL-05…12 never ran; the fix commit never ran in a browser | Browser probe (whole) |
| Authentication / session / permissions | Yes | route permissions for phones | IMP-01 (route tests behind the real gate) | A real paired phone credential on a built node | Built-server E2E |
| Desktop renderer / web-equivalent UI | Yes | same renderer in the packaged window | none | Packaged `file://` renderer, preload bridge | Packaged desktop probe |
| Desktop shell / Electron-specific integration | Yes | preload `openApplicationLink`, main channel, `shell.openExternal`, HTML full screen, Esc note | IMP-05 (main channel unit), IMP-10 (bare Electron premise) | Packaged main wiring end to end; native-input consumption in the real app; real full screen | Packaged desktop probe (Playwright `_electron` on the worktree build, OS opener recorded in the app process) |
| Process / lifecycle | Yes (light) | node restart keeps T | IMP-01 | Restart of the built node | Built-server E2E |
| Persisted-data transition | Yes (new table) | `__autobyteus_application_link_trust`, `CREATE TABLE IF NOT EXISTS` | IMP-01 | A node with existing global db gains the table at start | Built-server E2E (start on a data root created before the table existed is the normal upgrade path; see below) |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | the OS default browser | none | — (AC: never the founder's browser) | OS opener recorder (seam) |

## Project Execution Discovery

- Assigned task worktree / workspace: ticket worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749` (read only for me); my own `git clone --no-local` at `/private/tmp/api749/wt`, branch `codex/autobyteus-749-api-e2e-r1` from `cc8e571e53`.
- Project type and runtime stack: pnpm 10.28.2 monorepo; Node 22.23.1; Nuxt 3 web + Electron 42 desktop; Fastify/GraphQL server (`autobyteus-server-ts`); application SDK packages.
- Project testing guideline path(s): `TESTING.md` (repository root, at `cc8e571e53`). No closer `TESTING*.md` under the changed folders.
- Conflicting, missing, or unclear project instructions: the implementation's probe command uses `corepack pnpm dev` under a scratch HOME; corepack fetches a newer pnpm there (my lesson from 732): I put a pnpm 10.28.2 wrapper first on `PATH`.
- Changed build-input paths: `autobyteus-application-frontend-sdk/package.json`, `autobyteus-application-sdk-contracts/**` (src), `autobyteus-application-frontend-sdk/**` (an application SDK package) → **F-01** (desktop fresh-start build, macOS ARM64) and **F-02** (the application SDK workflow's `verify` job steps, from a fresh clone).
- Required environment variables or secrets available: N/A (no provider; scripted AGY only; no key).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` Test layers, Choosing the path | layers per change | Web unit + browser probe for renderer; Electron tests + desktop instance for shell; server E2E for API journeys; both typechecks |
| `TESTING.md` Cheap gates and whole suites | once per ticket | server source → whole server unit, `test:integration` (implementation; not run in IR-001/002) and whole server E2E (API/E2E); web source → `test:nuxt`, `test:electron`, the whole phone probe if the phone bundle includes changed renderer code; contract package → `pnpm check:contract-dist` |
| `TESTING.md` Fresh-start build | build inputs | fresh clone, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64` with the job's env, then "Verify bundled Prisma" and "Verify packaged terminal runtime"; SDK `verify` job steps |
| `TESTING.md` Browser probes | probe rules | probe owns its stack; allowed origin; owner credential through the dev proxy; fail on browser errors; fresh `--output-dir`; warm the cold Nuxt server |
| `TESTING.md` Machine load | one heavy run at a time | above load 20: narrower checks now, never a waiting loop |
| `TESTING.md` Rules 2, 5, 9, 12 | safety, cleanup, failures, waits | never the user's app or data; stop what I start; bounded labelled waits |
| `autobyteus-web/scripts/electron-e2e/*` | packaged harness | `prepareElectronE2ELaunch` + `launchPreparedElectronWithPlaywright` (owned data root, scratch-HOME safety, process-group cleanup) |
| `.github/workflows/release-desktop.yml`, `release-application-sdk.yml` | fresh-start steps | as above |
| `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts` | built-server harness | `Studio.start`, `pairPhone`, `rest`, `restart` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Clean environment runner | `/private/tmp/api749` | `envrun.sh` = `env -i PATH=<pnpm 10 wrapper, node> HOME=/private/tmp/api749/home TMPDIR USER LANG CI=true PLAYWRIGHT_BROWSERS_PATH` | resolved paths only | — | `rm -rf /private/tmp/api749` at the end |
| Built server (probes, E2E) | clone | `pnpm -C autobyteus-server-ts build` | after F-01 (the fresh-start case needs the clone untouched) | `dist/app.js` exists | — |
| Probe stacks | clone | each probe starts its node, Nuxt dev, Chromium, link server | test-owned temp roots | probe's own waits | probe's cleanup receipt |
| Packaged app | clone `autobyteus-web/electron-dist` | from F-01 | test-owned data root, scratch HOME | first window | harness cleanup; `ps` check |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A test application with links | `buildConfigurationProbePackage` + a page bundled with esbuild against the SDK `dist` (implementation's pattern) | probe-owned temp root | removed by the probe |
| An older-SDK application page | the same page bundled from the base commit's SDK and contracts source (`git show 032c69e8e1:…`) with esbuild | no install | removed |
| Link target | probe-owned loopback HTTP server that logs method and path | never the founder's browser | closed |
| Owner credential | `probe-node-access.mjs` (launch owner credential) | never printed | process memory only |
| Phone credential | `Studio.pairPhone()` (phone access on, pairing session, exchange) | test node only | node removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected` (new empty table T, `CREATE TABLE IF NOT EXISTS`; absent row = ask).
- Design-spec and implementation-handoff references: design "Persisted Data / State Transition Decision"; handoff "Persisted Data Transition Check".
- Representative existing-data setup and required behavior: a node whose global database was created before T existed starts and serves link settings ("ask") with no migration.
- Evidence planned: API-30 starts the built node on a data root whose `applications/_global/db/orchestration.sqlite` was first created by the base commit's server, then reads link settings for an app imported on the base (expects `askBeforeOpening: true`) and trusts it. If a base-built server is too heavy for the load window, the same table check is done by creating the global db with the base's store schema (sqlite) before the start; the report says which.
- Migration-specific scenarios: N/A.
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` (732 FM-01…FM-11) | Bar with name, Full screen toggle, ⋯ menu; floating Full screen control with "Back to AutoByteus"; zh-CN bar; 390 px bar | 732 REQ-001/003, changed by REQ-001/REQ-002 | `Needs Update` | selectors `application-full-mode-bar`, `application-full-screen-*`, `application-full-mode-menu*`, `application-full-mode-working`, `application-full-mode-stop` (lines 213–461) no longer exist | Rewrite FM-02, FM-05, FM-06, FM-09, FM-10, FM-11 to the row ⋯ / strip tile and the document full screen (API-20) |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs` | Opens Configure from the bar menu (line 283) | REQ-002 | `Needs Update` | `application-full-mode-bar`, `application-full-mode-menu-button` | Open Configure from the row ⋯ (API-21) |
| `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | Opens Configure from the bar menu (line 522); AC-031 (autobyteus-55) "room for the row" = `part.top + row height` | REQ-002; 55 AC-031 | `Needs Update` (round 1: also the AC-031 geometry) | bar selectors; round 1 try 1: AC-031 failed at scroll 0 only, rows at exactly the sticky limit (part top + border + padding + the row's margin), after 749 moved the parts a few pixels into that band | Configure from the row ⋯; "room for the row" measured from the DOM (the containing block's content top plus the row's margin) (API-22) |
| `autobyteus-web/tests/e2e/workspace-responsive-probe.mjs` (the application section, lines 1170–1230) | The bar at narrow widths, its menu, Esc closes it, the bar gone after leaving | REQ-001, REQ-002 | `Needs Update` | same | Assert no bar and the row's ⋯ / strip tile at each width; Esc closes the controls menu; leaving keeps the running row (API-23) |
| `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` | sandbox attribute, opaque origin, no credentials | Preserved page isolation | `Still Valid` | the diff does not touch the sandbox or the iframe attributes; no bar selectors | Run once (API-24): it enters an app (the host changed) |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | listing journey | — | `Out Of Scope` (no bar selector; enters no app) | grep | none |
| `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts` (ARC-01…06) | ensure-ready/stop/status through the owner | REQ-008 (owner works as today) | `Still Valid` | owner credential is attached by the test process | Runs in the whole server E2E (W-05) |
| `autobyteus-server-ts/tests/e2e/applications/application-listing-lifecycle.e2e.test.ts` API-46-10 | phone refused on package/listing operations | NAS-61 | `Still Valid` | unchanged | W-05 |
| Server unit tests changed by the ticket (link trust, link-settings route, owner actions, route permissions, package command, catalog transition, composition) | T, T-API, NAS-63 | REQ-007, REQ-008 | `Still Valid` | IMP-01, IMP-08b | Reused |
| Web specs changed by the ticket (opener, box, menu, host, rows, strip, surface, iframe host, setup panel, stores) | BEH-001…004 | REQ-001…007 | `Still Valid` | IMP-04, IMP-12 | Whole `test:nuxt` (W-01) |
| `electron/links/__tests__/externalLinkIpc.spec.ts` | L-IPC scheme check, log line | REQ-004 | `Still Valid` | IMP-05 | Whole `test:electron` (W-02) |
| SDK and contract tests | router, `openExternalLink`, L validators | REQ-003…005 | `Still Valid` | IMP-02, IMP-03 | Reused; F-02 reruns them from a fresh clone |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| R-01 | REQ-007, REQ-008, AC-007 | server units | Reused | IMP-01, IMP-08b | No server file changed after `0fab85e3af` (`git diff --name-only 0fab85e3af cc8e571e53` has no server path) |
| R-02 | REQ-003…005 | contracts, frontend SDK | Reused | IMP-02, IMP-03 | No SDK or contract file changed after `1619dc6c7c` |
| R-03 | REQ-004 | Electron main channel | Reused | IMP-05 | No `electron/` file changed after `1619dc6c7c`; W-02 runs the whole layer |
| R-04 | — | typechecks, guards | Reused | IMP-08 (server, `0fab85e3af`), IMP-13 (web, `e6c941f45a`), IMP-07 | Code unchanged since; my own durable test edits get their own typecheck run (G-02) |
| R-05 | REQ-004, REQ-006 | box keys, visit, native activation | Reused | IMP-10, IMP-12, IMP-14 | Ran on `e6c941f45a` |
| G-01 | — | contract dist | Existing Test | `pnpm check:contract-dist` | Cheap gate: a contract package changed |
| G-02 | — | typechecks after my test edits | Existing Test | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | My durable test changes (vitest does not type-check) |
| W-01 | REQ-001…007 | whole web suite | Existing Test | `pnpm -C autobyteus-web test:nuxt` (maxWorkers 2) | Once per ticket (web source); not run in IR-001/002 |
| W-02 | REQ-004 | whole Electron suite | Existing Test | `pnpm -C autobyteus-web test:electron` | Once per ticket (`electron/` changed) |
| W-03 | REQ-007, REQ-008 | whole server unit | Existing Test | `pnpm -C autobyteus-server-ts test:unit` | Once per ticket; a new required constructor input (`linkSettings`, `linkTrust`) |
| W-04 | REQ-007 | whole server integration | Existing Test | `test:integration:prepare`, `test:integration` | Same; two integration files were edited and not run |
| W-05 | REQ-007, REQ-008 | whole server E2E | Existing Test | `pnpm test:e2e` under `env -i` | Once per ticket (API/E2E) |
| W-06 | — | whole phone probe | Existing Test | `pnpm -C autobyteus-web test:e2e:mobile-shell` | Only if the phone bundle contains changed renderer code: decided by building `build:mobile-web` and searching the bundle for the changed components' identifiers (`application-controls-menu`, `strip-shown-application`, `running-application-row`) |
| F-01 | build inputs | desktop release build | Existing Test | fresh clone, frozen install, `build:electron:mac -- --arm64` with the job's env, the two verify steps | Fresh-start build proof |
| F-02 | build inputs, REQ-005 | SDK `verify` job | Existing Test | second fresh clone; the job's steps in order | SDK packages and contracts changed; the SDK release is in scope after finalization |
| API-10 | AC-001, AC-002, AC-003 (browser), AC-004, AC-006, REQ-003…007 | browser journey | Durable | `pnpm -C autobyteus-web test:e2e:application-header-and-links` (HL-01…HL-12 from the implementation's probe, made durable) | The browser half of every link AC; never ran HL-05…12 or on the fix commit |
| API-11 | AC-005, REQ-005 | browser journey, older SDK | Durable | same probe, HL-13: a page bundled from the base commit's SDK | AC-005 |
| API-12 | AC-004, REQ-004 | browser journey, refusals | Durable | same probe, HL-14: `openExternalLink` with `javascript:`, `file:`, the node's origin, the window's origin, from a click; HL-15 in-app link stays in the frame | RS-02, RS-03 |
| API-20 | AC-001, AC-002 (732 journeys) | browser | Durable (update) | `test:e2e:application-full-mode` | Stale probe rewritten |
| API-21 | REQ-002 | browser | Durable (update) | `test:e2e:application-configuration` | Stale probe rewritten |
| API-22 | REQ-002 | browser | Durable (update) | `test:e2e:application-setup-without-default-runtime` | Stale probe rewritten |
| API-23 | AC-002 (390 px etc.) | browser | Durable (update) | `workspace-responsive-probe.mjs` application section | Stale probe rewritten |
| API-24 | preserved isolation | browser | Existing Test | `test:e2e:application-page-isolation` | Host changed around the iframe |
| API-30 | AC-007, REQ-008, REQ-007, NAS-63 | built server, real phone credential | Durable | `tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` | Unit tests use the real gate but not a paired phone on a built node; T across restart and removal |
| API-40 | AC-001, AC-003, AC-006 (desktop), REQ-004 | packaged desktop app | Durable | `autobyteus-web/tests/e2e/application-links-desktop-probe.mjs` (Playwright `_electron` on the F-01 build; `shell.openExternal` replaced by a recorder in the test-owned main process; clicks through `webContents.sendInputEvent`) | Shell-specific path end to end; the AC's test seam without a product change |
| API-41 | AC-001 (desktop Full screen, Esc, 3 s note) | packaged desktop app | Journey | **Not run: DEC-005** (Accepted Unverified Risk; FU-749-04, the founder checks it in the beta) | Real HTML full screen on macOS takes over the founder's display |

- Test progress log needed: `Yes`.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-10…12 | `autobyteus-web/tests/e2e/application-header-and-links-probe.mjs`, script `test:e2e:application-header-and-links` | A security boundary from untrusted content; the next change to the iframe host, opener or SDK router must run it |
| API-30 | `autobyteus-server-ts/tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` | NAS-63 on a real node with a real phone credential; T lifecycle |
| API-40 | `autobyteus-web/tests/e2e/application-links-desktop-probe.mjs`, script `test:e2e:application-links-desktop` | The only check of the preload → main → OS opener path in the packaged app |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-20 | `application-full-mode-probe.mjs` | FM-02 row ⋯ (no bar; name in the row; "N working" in the menu), FM-05 Full screen = document full screen, Esc → back beside the navigation, focus on ⋯ (no "Back to AutoByteus"), FM-06 Reload from the row ⋯, FM-09 zh-CN row menu, FM-10 390 px strip tile and drawer row ⋯, FM-11 Stop from the row ⋯ | Header updated |
| API-21 | `application-configuration-probe.mjs` | Configure from the row ⋯ | — |
| API-22 | `application-setup-without-default-runtime-probe.mjs` | Configure from the row ⋯ | — |
| API-23 | `workspace-responsive-probe.mjs` | No bar at any width; the row ⋯ or strip tile menu fits and Esc closes it | — |

## Durable Coverage To Remove

| Existing Path / Test | Obsolete Assertion And Why | Requirement / AC / Design Evidence | Replacement Coverage Or No-Replacement Rationale |
| --- | --- | --- | --- |
| FM-05 "Back to AutoByteus" in `application-full-mode-probe.mjs` | The control is removed; leaving is by navigation | REQ-001; design Removal Plan; 732 REQ-003 changed by the founder | FM-05 asserts Esc and the navigation instead |
| FM-10 "the bar is one line with ● 1" | No bar | REQ-001 | FM-10 asserts the strip tile and the drawer row ⋯ at 390 px |

## Desktop Application Validation Plan

- Desktop framework / shell: Electron 42 (packaged `AutoByteus.app`, worktree build).
- Testing guideline, README, or development instructions used: TESTING.md (Choosing the path, Rules 1, 2, 5), `docs/isolated-app-instances.md`, `autobyteus-web/scripts/electron-e2e/*`.
- Web-equivalent behavior: menus, box, Links section, opener rules → browser probe.
- Shell-specific or lifecycle behavior: preload `openApplicationLink`, `application-page:open-url`, `shell.openExternal`, the denied `window.open('about:blank')` that consumes activation, native input, HTML full screen and its Esc, the desktop Esc note.
- Chosen validation approach: the packaged harness's Playwright adapter (`prepareElectronE2ELaunch`, `launchPreparedElectronWithPlaywright`) on the F-01 build: an owned data root and scratch HOME, `electronApplication.evaluate` to replace `shell.openExternal` with a recorder in that app process only (the test seam the AC names; no product change), the main log read for the line without the URL.
- Input (changed in round 1): the packaged window's page is `file:` and the app's page `http:`, a different site, so the app's page is an out-of-process frame. `webContents.sendInputEvent` delivers only to the main frame: measured in API-40 try 1 (`API-40/diag.log`: the point is the IFRAME, the frame's document received 0 clicks). P6's premise frame was same-site (two loopback ports), so it did not show this. Clicks inside the app's page therefore go through Chromium's own input routing (Playwright's mouse, CDP), as a real mouse's clicks are routed; the box's buttons (main frame) stay on `sendInputEvent`. P6 consequence: a CDP click's activation can return about 5 ms after consumption, so DL-03's one-open-per-click is read on the two requests one click makes at once.
- How the run avoids disturbing the running desktop application: a separate app bundle, data root and HOME; no credential storage (no keychain prompt: no node is added, the embedded node uses its launch credential); the founder's `/Applications/AutoByteus.app` and `~/.autobyteus` are never touched; nothing opens in the founder's browser (recorder).

## Live Environment And Fixture Plan

- Startup order and commands: F-01 first in the untouched clone (fresh start), then server build, SDK `dist` builds, `nuxt prepare`, then probes one at a time, then the server E2E file, then the whole suites, each under `envrun.sh` and the load rule.
- Environment choices that materially affect the run: Node 22.23.1; headless Chromium (playwright-core's); scripted AGY CLI; `AUTOBYTEUS_ALLOWED_ORIGINS` = the probe's frontend origin.
- Health / readiness checks: `/rest/health`, Nuxt route answer, `data-ready` in the app page.
- Seed data / fixtures: configuration probe package with the links page.
- Test identities: launch owner credential; a paired phone credential (API-30).
- Journeys: as Planned Cases.
- Evidence: probe `result.json`, screenshots, link-server logs, the packaged app's main log lines, E2E receipts.
- Owned processes and temporary state to clean up: probe stacks (self-cleaning), packaged app (harness cleanup), `/private/tmp/api749`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| API-41 desktop Full screen, Esc and the 3 s note in the packaged app | The window's real HTML full screen on macOS moves the packaged window into its own Space on the founder's display (A-01) for the case's duration, and his key presses would reach it (A-12). Evidence available: component tests (IMP-04: store, Esc note), A-01…A-03 (bare Electron 42: `requestFullscreen` → window full screen; native Esc leaves it), the browser probe's document full screen and focus return | Low–medium: the packaged wiring of `fullscreenchange` → layout and the note's desktop detection | No (an agent could run it with the founder's leave) | Decided: DEC-005 (b), `Accepted Unverified Risk`; FU-749-04 (founder's check in the beta, not a delivery gate). Do not run API-41 |
| A click inside the app's page through the OS's own mouse path in the packaged app | Electron's `sendInputEvent` cannot reach the out-of-process app frame; OS-level input would drive the founder's screen (A-12). API-40 uses Chromium's input routing (CDP), which routes into the frame as a real mouse is routed | Low: the routing into the frame is Chromium's; the activation and consumption logic is the same | No | none |
| Real hardware input in a remote browser (P6) | Headless Chromium input is CDP; consumption is read at the moment of `window.open` (P6); native-input consumption is measured in Electron (IMP-10) and in API-40 | Low | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| AC-003 says the desktop open is "observed through a test seam in the isolated instance, not the founder's browser"; the design's step 6 says the desktop probe opens one tab in the default browser. The AC (approved) wins: API-40 records the OS opener in the test-owned app process and asserts the URL reaches it once | Unclear → resolved by the AC | requirements-doc AC-003; design-spec step 6 | none (recorded) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (3 added, 4 updated)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: heavy runs follow TESTING.md's load rule (the 1-minute load was 96–137 at the start).

## Round 1 Changes To The Plan

- HL-09 now asserts that the focus stays in the Configure panel after the Links switch saves (so Esc closes the panel as 732's panel does, REQ-001 "side panels ... stay as in 732"); it failed as a timeout on "panel closed" before.
- Probe defects found and fixed in the durable probes (each a test-validity decision, not product behavior): HL-10 / FM-10 read the icon tile's initials as the strip menu's head; HL-13's sandbox report ("Blocked opening … allow-popups") was counted as an unexpected error and as the host logging a link address; API-22's AC-031 geometry (above); API-40's input path and its log check (main logs the id cut to 120 characters by design, `externalLinkIpc.ts`); the `setApplicationsEnabled` mutation in the two new probes had no selection set (a 400 hidden by `.catch`).
- API-23 needs a running app: a temporary harness (`evidence/api-e2e/round-1/API-23/run-workspace-responsive.mjs`) starts an owned node with the configuration probe app imported and an owned Nuxt dev server, then runs the probe with Playwright's Chromium.
- RS-01 uses the latest released SDK tag (`application-sdk-v0.1.1`) rather than the base commit's SDK source: that is what the founder's apps are built with; the probe takes `--released-sdk-ref`.
- Persisted data: API-30 LT-02 drops table T and restarts the built node (the "created before T existed" state, emulated with sqlite) instead of a base-built server, per the plan's fallback.
- FU-749-05 (devkit tests found the machine's installed AutoByteus) was moved into this ticket by the PM and fixed by me as baseline-fix commit `d9e09e49d8`; F-02's devkit step passes with it.
- Whole server suites W-03…W-05 and W-06 move to round 2: the HL-09 fix is expected in web code; they run against the fixed commit and are not affected by a web-only fix.


## Round 2 Changes To The Plan

Round 2 validates `48f3c1124e`: my round-1 branch with two merges of the implementation branch. The first brings CR-003's fix (`857cece85c`, the Links switch stays focusable while it saves). The second brings CR-004's fix (`56effce537`, SR-010: the catalog transition forgets link trust).

- What the two fixes touch (`git diff --name-only 6d53e6e6a0 48f3c1124e`, without tickets):
  - Web: only `ApplicationLinksSection.vue` and one spec.
  - Server:
    - `application-catalog-transition-service.ts` gains a `linkTrust` dependency. After a committed transition of any kind, and after a committed whole-catalog reload, it forgets the trust of gone applications next to their secrets. A forget failure logs a warning and is never thrown.
    - The command service, compositions and runtime contracts are rewired back to base.
    - `application-link-trust-service.ts` changes only its comments; the read and write paths are unchanged.
- Reruns, because the fixes touch what these cases exercise:
  - API-10 (whole header-and-links probe; HL-09 is CR-003's case);
  - W-01a (the two specs that render `ApplicationLinksSection`);
  - API-30 (LT-01 now goes through the transition);
  - W-03 and W-04 (CR-004 asked for them; the transition service sits under both).
- Carried over unchanged:
  - API-11 and API-12 (the same probe file; API-10's run on the fix includes HL-13…15);
  - API-20…24 and API-40: no other probe touches the Links switch (`grep ask-switch`). They reach the changed server code only where an import commits a transition with nothing gone (an empty forget);
  - W-01 and W-02: no web code outside the one component changed, and no `electron/` file changed;
  - F-01, F-02, G-01, R-02…R-05: no build input, SDK, contract or Electron file changed;
  - R-01 is superseded by W-03.
- Added: LT-03 in the API-30 file, for SR-010's widened REQ-007. A reload that finds one of a package's two applications gone forgets that application's trust, keeps the other's, and the gone one's settings answer 404. LT-01 covers removal; update shares the same committed-transition line as reload (`forgetGoneApplications`, every kind), so LT-03 does not repeat it for update.
- W-05 (the whole server E2E suite) and W-06 (the phone probe) have never completed on any commit of this ticket. Round 1 deferred them, and round 2's first W-05 start was stopped after 3 minutes when CR-004 arrived. So this is their one run for this ticket, as TESTING.md (lines 187, 190) places it for server source and for renderer code in the phone bundle. It is not a rerun caused by CR-004. The user confirmed: follow the plan. W-06 was later stopped on the founder's decision, on my recommendation: checking reach showed the phone shell does not reach 749's code (`pages/mobile.vue` has `layout: false`; `MobileRemoteAccessShell.vue:47` keeps application surfaces off the phone). The built bundle loading with 749's code is the evidence kept. I should have checked reach before planning W-06 (FU-749-08).
- G-02 reruns the server typecheck for the LT-03 edit.
