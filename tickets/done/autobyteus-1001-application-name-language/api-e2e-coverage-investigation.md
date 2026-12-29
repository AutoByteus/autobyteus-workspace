# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md`
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-003)
- Design Spec (required on every route): `design-spec.md`
- Supplemental Task Artifacts: `follow-ups.md` (FU-001), `probes/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-003)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-002)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-002)
- Delivery Revision Record (delivery re-entry only): `N/A — not applicable`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: round 1, source review passed (CRR-002); round 2, test-code review failed with `Local Fix` (CRR-003, TR-001 and TR-002), sent by `/code_reviewer`
- Prior Investigation Reviewed: round 1 of this file and `api-e2e-test-review-report.md`
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

`application.json` may carry `translations` (name and description by language tag). The devkit and the node refuse a wrong declaration by one rule; `release` copies it into the listing entry; the node sends it in GraphQL. Every AutoByteus screen that names an application shows the name in AutoByteus's language (English or Chinese, `zh-CN`), and a language switch changes it at once. A text without a translation, a removed application and an unreadable list show the manifest's or recorded name. The application's own page still gets the manifest's name. Server-written English sentences that contain a name are out of scope.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-009.
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): a user on a Chinese system who never set the language (NL-12); a newer version with a Chinese name installed over an English-only one (NL-13); the restart question of a computer an application opened (COMP-01).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): none.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): the page receiving the language or a translated name; translated agent, team, slot or field names; one package for AutoByteus versions before and after this change.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 manifest field, checks, node list, `release` | New | requirements AC-001, AC-002, AC-009, AC-011 | Real node accepts, refuses and lists; documented example through the real CLI |
| UC-002 Chinese names on every screen | New | AC-003 | Real app in both languages |
| UC-003 language switch | New | AC-004 | Switch in Settings with a page open |
| UC-004 names by work (run folder, notice, computer, agent and team owners, replace question, Key Vault) | New | AC-005 | Each as the first screen of a fresh Chinese window |
| UC-005 search by both names | New | AC-006 | Search on the real Agents and Teams pages |
| UC-006 refused application | New | AC-007 | Card and phone row on a real node |
| UC-007 phone | New | AC-008 | Production phone bundle (TESTING.md requires it) |
| UC-008 without translations | Passing through | AC-001, REQ-008 | Same names as today |
| UC-009 page start data | Passing through | AC-010 | Real page reads the manifest's name |
| GraphQL `Application` lost `writable`, `bundleResources` | Removed | code review round 2; no query selects them | Existing probes and server E2E still pass |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Manifest parser, bundle provider and service | Unit and integration tests (IMP-02) | Real import of a package into a built node | Live API |
| API / transport / contract | Yes | GraphQL `Application.translations`; `application.json`; listing entry | Resolver and contract tests | Real GraphQL answer for real packages; real CLI | Live API, CLI |
| Frontend component / state | Yes | `applicationStore` computed shown names; `nameOf` in eight places | Component tests with the real store (IMP-05) | Real list load order on a fresh window | Browser |
| Browser integration / user journey | Yes | Language switch, first load per screen, second window | None durable | All of it | Browser |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | Same renderer as the web app | Component tests | As above | Browser |
| Desktop shell / Electron-specific integration | No | The shell never shows an application's name (searched `electron/`) | — | — | — |
| Process / lifecycle | Yes | Manifest read at each scan | Provider tests | Replace an installed application | Live API, Browser |
| Persisted-data transition | No | Nothing stored (requirements) | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | Signed listing contract unchanged | — | — | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language` (branch `codex/autobyteus-1001-application-name-language`, HEAD `b0404a0b01`; source complete at `cbdb48faef`; base `df4dd6b941`; `origin/personal` has nothing newer than the base). Tests and probes run in my own `git clone --no-local` of that commit, never building in the ticket worktree.
- Project type and runtime stack: pnpm monorepo; Node 22; Fastify + GraphQL server; Nuxt web app; Electron desktop; application SDK packages.
- Project testing guideline path(s): `TESTING.md` (root). No closer `TESTING*.md`.
- Conflicting, missing, or unclear project instructions: the requirements accept a component test for AC-008; `TESTING.md` also requires a case on the phone bundle for renderer behavior the phone offers. The guideline adds to the evidence, so a phone case is planned.
- Changed build-input paths: contracts `package.json` and source, devkit source, `autobyteus-web/generated/**`, root or package manifests → fresh-start build case API-01.
- Required environment variables or secrets available: `N/A` (no live provider is needed; scripted runtimes only).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Testing guideline | `env -i PATH HOME=<fresh> TMPDIR` for E2E and probes; one heavy run at a time, `--maxWorkers=2`; phone proof on `/mobile` with `MSP-<ticket>-<n>`; new probe gets a `test:e2e:*` script; suite purpose goes in the file header |
| `TEST-CATALOG.md` | Test groups | Folders per group; "Changes that reach other features" kinds |
| `AGENTS.md`, `autobyteus-web/AGENTS.md` | Repository rules | Read `DESIGN.md`, `TESTING.md`; no real keys from `.env` |
| `autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs` | Probe access to a built node | `probeNodeEnvironment`, `ownerHeaders`, `attachToBrowserContext` |
| `evidence/IMP-07-rendered-check.mjs` | Implementation self-check | Reusable set-up: invented packages, built node, Nuxt dev server |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built node | clone `autobyteus-server-ts` | `node dist/app.js` with its own data root | Free port; scripted Antigravity CLI | `/rest/health` | Probe stops its own process |
| Web app | clone `autobyteus-web` | `pnpm dev --host --port` with `BACKEND_NODE_BASE_URL` | Free port | HTTP 200 | Probe stops its own process |
| Phone bundle | clone | `pnpm build:mobile-web` then `test:e2e:mobile-shell` | Production bundle | Probe's own | Probe stops its own processes |
| Chromium | — | Playwright headless | Fresh profile | — | Closed by the probe |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Invented applications with and without translations | `tests/fixtures/application-configuration/build-package.mjs`, edited per application | Public repository: invented names only | Temporary folder removed |
| Agent and team runs, a stored secret | Public GraphQL/REST of the probe's node | Own data root; never `~/.autobyteus` | Temporary folder removed |
| Paired phone | The phone probe's own pairing | No codes in evidence | With the probe |

## Independent Group Pick

**Not blind:** I read the whole implementation handoff, its Test Impact Plan included, before writing this pick. The reasons below are derived from the diff and the catalog, but the pick cannot count as independent.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-sdks` | Contracts parser, devkit `validate`/`pack`/`release` | — |
| `app-catalog` | Bundle provider, manifest parser, bundle service | — |
| `app-pages` | Store, Applications page, full mode, notices, install dialog, surface, GraphQL field | 3, 5 |
| `app-config` | Launch panel and readiness notices name the application from the changed store | 5 |
| `app-runtime` | `ApplicationBundle` gained a field that its tests build | 1 |
| `agent-definitions` | Owner name, groups, search on Agents | — |
| `team-org-definitions` | Owner name and search on Agent Teams; admission test changed | — |
| `computers` | Computer owner line, restart question | — |
| `secrets` | Key Vault → Others | — |
| `run-list` | The run list's application folder | 5 |
| `phone` | Phone application screens read the store | 5 |
| `web-shell` | Language switch in Settings and the sidebar | — |
| `others` | Every ticket; holds the check that `generated/graphql.ts` is current | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-sdks`, `app-catalog`, `app-runtime`, `others` | Both | Reuse IMP-01, IMP-02; server application E2E (REPO-01) |
| `app-pages` | Both | Reuse IMP-02, IMP-05; new durable probe; existing probes; server E2E |
| `app-config` | Both | Configuration probe (REG-04); server E2E |
| `agent-definitions`, `team-org-definitions`, `secrets`, `run-list`, `web-shell` | Both | Reuse IMP-05; rendered in the new probe |
| `computers` | Both | Reuse IMP-05; rendered on a real node (COMP-01) |
| `phone` | Both | Reuse IMP-05, IMP-08; phone bundle case and the phone application cases |
| `agent-packages` | Implementation only | Its one spec mocks the application store; found by the implementer's search, no `agent-packages` file changed. Reuse IMP-05 |

### Group Evaluation

Judged from each group's files and from the runs. No group was split, merged, renamed or added.

| Group | Tests Added, Changed Or Moved There | Still Exactly One Feature? | Reason | Plan (Test Impact Plan) And Difference |
| --- | --- | --- | --- | --- |
| `app-sdks` | Contracts translations test (new); two devkit tests | Yes | All prove the SDK packages and devkit | Same |
| `app-catalog` | Two bundle unit tests; one web types spec removed | Yes | Packages and listing | Same |
| `app-runtime` | Five backend integration tests and one availability test (fixtures gain the field) | Yes | Engine and backend; no assertion moved here | Same |
| `app-pages` | Resolver translation specs; Applications page, store, full mode, dialog, surface and shown-name specs; the new desktop probe | Yes | How applications appear to the user. `applicationShownNames.spec.ts` mounts agent, team and computer components, but proves one thing: the application's shown name on them | Same |
| `agent-definitions` | Agents list and origin-group specs | Yes | Owner names and groups of the Agents page | Same |
| `team-org-definitions` | Teams list spec; application team-start admission test | Yes | Team and org definitions and their admission | Same |
| `secrets` | Key Vault spec | Yes | Key Vault | Same |
| `run-list` | Run list folder spec | Yes | Run list | Same |
| `phone` | Phone language spec; new case module `MSP-1001-1` | Yes | The phone app | Same |

Notes: the new `autobyteus-web/test-support/applicationCatalogFixture.ts` is a fixture, not a test file; it is used only by specs this ticket added or changed, all of which are in the reused web run. `computers` has no changed test file: its owner line and restart question are asserted in `applicationShownNames.spec.ts` (`app-pages`), which a search for the changed components finds, as the catalog's "How to use" asks.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Specs and server tests the implementation added or changed (31 files) | Shown names, parser, resolver, store | AC-001 to AC-012 | `Still Valid` | Reviewed (CRR-002) | Reuse IMP-01, 02, 05 |
| `autobyteus-web/tests/e2e/app-pages/application-full-mode-probe.mjs` | Full mode, page start, zh-CN | UC-002, UC-003 | `Still Valid` | Runs the changed host and surface | Rerun (REG-01) |
| `.../app-pages/application-header-and-links-probe.mjs` | Header names and links | UC-002 | `Still Valid` | Names come from the changed store | Rerun (REG-02) |
| `.../app-catalog/application-listing-probe.mjs` | Listing cards, replace question, zh-CN | UC-002, UC-004 | `Still Valid` | Changed install dialog and page | Rerun (REG-03) |
| `.../app-config/application-configuration-probe.mjs` | Configure and launch | UC-008 | `Still Valid` | Launch panel reads the store | Rerun (REG-04) |
| Phone application cases (`MSP-72`, `98`, `781`, `789`, `816`, `986`, `39`) | Phone list, header, refused rows, zh-CN | UC-006, UC-007 | `Still Valid` | Phone screens read the store | Rerun (REG-05) |
| Server E2E `tests/e2e/applications/{app-catalog,app-config,app-pages,app-runtime}`, `tests/e2e/runtime/{app-config,app-pages}` | Install, list, launch, pages | UC-001, UC-008 | `Still Valid` | No query selects the removed fields (searched) | Run (REPO-01) |
| Other `app-pages` probes (chat box, computer viewer, voice, page isolation, desktop links) | Page behavior inside the frame | — | `Out Of Scope` | No changed code on their path except the unchanged start data, which REG-01 and NL-10 cover | None |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | Build inputs | No user sequence | Fresh clone, release build commands | Temporary Probe | Frozen install, hygiene, licensing, desktop macOS arm64 build, packaged runtime checks, phone demo build | Release-job proof |
| REU-01 | AC-001, AC-002, AC-009 | No user sequence | Contracts, devkit | Reused | IMP-01 | The SDK packages are unchanged since `0dbf7a05df` |
| REU-02 | AC-001, AC-002, AC-007 | No user sequence | Server | Reused | IMP-02 (round 2, `fa5ab5dd72`) | After it only a server doc sentence changed |
| REU-03 | — | No user sequence | Typechecks | Reused | IMP-03, IMP-04 (round 2) | Same source |
| REU-04 | AC-003 to AC-008, AC-010, AC-012 | No user sequence | Web components and store | Reused | IMP-05 (round 2) | Same source |
| REU-05 | Phone demo | No user sequence | Demo operations | Reused | IMP-08 (round 2) | Same queries |
| REPO-01 | UC-001, UC-008 | No user sequence | Server E2E | Existing Test | `vitest run` over the six application E2E folders, clean environment | Kinds 3 and 5 |
| DOC-01 | AC-011, UC-001 | UC-001, as written | Doc, devkit CLI | Temporary Probe | Read the doc; run its example and a `zh-cn` variant through `autobyteus-app validate` | A doc read; the parser has its own durable tests |
| NL-01 | AC-001, AC-002, AC-007; UC-001 | UC-001, as written | Real node, GraphQL | Durable | New desktop probe | No durable test imports these packages into a built node |
| NL-02 | AC-003, AC-007; UC-002, UC-006 | UC-002, as written | Applications page (installed, listed and refused cards), info, menus, both languages | Durable | Same probe, with a signed stand-in public list it serves | Only an application from the list has an info dialog and an available card |
| NL-03 | AC-003, AC-004; UC-003 | UC-003, as written | Page open, sidebar row, Settings switch | Durable | Same probe | |
| NL-04 | AC-005; UC-004 | UC-004, as written | Run list folder, first screen | Durable | Same probe | |
| NL-05 | AC-005 | UC-004, as written | Run notice, first screen | Durable | Same probe | |
| NL-06 | AC-005, AC-006; UC-004, UC-005 | UC-005, as written | Agents page: owner, groups, search by 花园 and by `Garden Planner` | Durable | Same probe | Round 2 (TR-001): `Garden` also matched the package ID; each search now starts from the full list |
| NL-07 | AC-005, AC-006 | UC-005, as written | Teams page: owner, search by 花园 and by `Garden Planner` | Durable | Same probe | Round 2 (TR-001), as NL-06 |
| NL-08 | AC-003, AC-005 | UC-004, as written | Key Vault → Others, first screen, order | Durable | Same probe | |
| NL-09 | AC-005 | UC-004, as written | Replace question, first action | Durable | Same probe | |
| NL-10 | AC-010; UC-009 | UC-009, as written | Real page's start data | Durable | Same probe | |
| NL-11 | AC-012 | Passed | Two windows of one node | Durable | Same probe | |
| NL-12 | AC-003; UC-002 | Passed | Language "system" on a Chinese system | Durable | Same probe | |
| NL-13 | AC-001, AC-003; UC-001, UC-002 | Passed | Replace with a translated version | Durable | Same probe | |
| NL-14 | AC-005 alternate | Passed | A removed application's runs are ordinary runs again: no stale name, no error | Durable | Same probe | Changed after the first run, see Notes. Round 2 (TR-002): the run `count the stripes` must be listed in the ordinary folder with the removed application's workspace root; no toast or alert |
| NL-15 | QR-001, AC-005 alternate; UC-004 | Passed | A window whose application list read fails: recorded names on the run list, run notice and Agents page, no error shown | Durable | Same probe; the list request is aborted in that window only | The requirement's own failure case; the component tests mock the read |
| COMP-01 | AC-005; UC-004 | Passed | Computer list owner and restart question on a real node | Temporary Probe | Stand-in computer engine (its own create tool, which calls the node's `computers.create`) and a script as `docker`; an application's agent calls the tool | Heavy stand-ins; the naming logic has durable specs (`applicationShownNames.spec.ts`) |
| MSP-1001-1 | AC-008, AC-007; UC-006, UC-007 | UC-007, as written | Production phone bundle, paired, Chinese | Durable | `test:e2e:mobile-shell --cases=MSP-1001-1` | Required by `TESTING.md` |
| REG-01 to REG-04 | UC-002, UC-008 | No user sequence | Existing probes | Existing Test | The four probes above | Regression on the changed store and host |
| REG-05 | UC-006, UC-007 | No user sequence | Existing phone cases | Existing Test | `test:e2e:mobile-shell --cases=…` | Regression on the phone |
| CTRL-01 | AC-006 | No user sequence | The two search checks themselves | Temporary Probe | In a scratch clone only, take the manifest's name out of the Agents and Teams search, run the probe: NL-06 and NL-07 must fail | Round 2: shows the corrected searches can fail |
| GATE-01 | — | No user sequence | Repository gates | Existing Test | `check:test-catalog`, `scripts/check_secrets.sh` after my files are committed | I add test files |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| NL-11 | A window is open; an application is installed and entered in another window of the same node | A user with two windows on one node sets up an application in one of them. AC-012 names it | 0 | Nothing held | Passed | |
| NL-12 | A user whose system is Chinese never set AutoByteus's language and opens Applications | Every new user on a Chinese system: "system" is the default | 0 | The browser's locale | Passed | |
| NL-13 | An English-only application is installed; a newer version with a Chinese name is installed over it | A developer who added the name, or a user taking the update | 0 | Nothing held | Passed | |
| COMP-01 | A user's application opened a computer; he shares a new folder and clicks "Restart now"; the question lists the computers that will end | A user who wants the folder in his computers | 0 | A stand-in engine and Docker answer at once; no timing is involved | Passed | |
| NL-15 | A user opens a window while the node is slow or briefly unreachable, so the application list read fails while the run list and definitions arrive, and he looks at his work | Any user on a bad connection; QR-001 names it | 1: that read fails while the others succeed | The probe aborts the `ListApplications` request of that window | Passed | |
| NL-14 | A window has shown an application's name; the user removes the application and looks at its earlier runs | A user who removes an application he no longer wants | 0 | Nothing held | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| NL-01 to NL-15 | `autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs` (script `test:e2e:application-name-language`) | The only check from manifest to screen on a built node; component tests double the node |
| MSP-1001-1 | `autobyteus-web/tests/e2e/phone/mobile-applications-1001-cases.mjs`, run by `mobile-shell-probe.mjs` | The phone's production bundle in Chinese |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| MSP-1001-1 | `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | Import and run the new case module | |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron.
- Testing guideline, README, or development instructions used: `TESTING.md`.
- Web-equivalent behavior: everything this ticket changes on screens.
- Shell-specific or lifecycle behavior: none changed; the packaged build is proven by API-01.
- Chosen validation approach and why it fits the project: the real web app in Chromium against a built node, and the phone's production bundle.
- Server/frontend setup when browser validation is used: the probe's own node and dev server on free ports.
- How the run avoids disturbing an already-running desktop application: own data root, own ports, clean environment, own browser profile.

## Live Environment And Fixture Plan

- Startup order and commands: build server and SDKs in my clone → probe starts node, imports packages, starts the dev server, opens fresh windows.
- Environment choices that materially affect the run: browser locale and the stored language preference per window.
- Health / readiness checks: node `/rest/health`; dev server answers.
- Seed data / fixtures: invented applications built from the project's package fixture.
- Test identities, authentication, permissions, or session state: the probe's owner credential (`probe-node-access.mjs`).
- Requirement-linked journeys or scenarios: NL-01 to NL-15, MSP-1001-1, COMP-01.
- DOM, screenshot, log, API, process, or other evidence to capture: a result file with the texts read per screen, screenshots per criterion, node and dev server logs.
- Owned processes and temporary state to clean up: node, dev server, browser, temporary data roots, my clone.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Release builds for Windows, Linux, x64 macOS and the signed pipeline | Other platforms and runner secrets | Low: no platform code changed | No | The release pipeline |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: reused results are judged from their evidence files before they count.
- NL-14 was first planned as "the removed application's runs show the recorded name". The first probe run disproved my expectation, not the product: on the base and unchanged by this ticket, a removed application owns nothing and its runs become ordinary runs (`application-run-owners.ts`). The case now proves that the window shows no stale application name and no error. AC-005's "recorded name" is proven where an application is named from a record without being listed: the unreadable-list component tests (reused).
- Round 2: both test-review findings are valid (`AgentList.vue` and `AgentTeamList.vue` also match the package ID; the run list was recorded with the ordinary folder closed). The fix is in the desktop probe only; no source, phone case or other test changes, and no group changes. One run of the whole desktop probe re-proves it; the other round-1 results stand (no file they exercise changed).
- AC-008 on the phone: the open application's bar visibly reads "Applications" by design; the name there is the screen-reader heading. The visible header that names the application is the Configure screen's.
