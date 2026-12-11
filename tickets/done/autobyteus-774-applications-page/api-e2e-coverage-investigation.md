# API/E2E Coverage Investigation — autobyteus-774

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence
scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved SR-004; QR-003 added at `01d0276b97`)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-006)
- Supplemental Task Artifacts: Product UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md` (VIS-001..VIS-032)
- Design Review Report: `design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-003 Pass, Targeted Delta Review; CR-001..CR-005 resolved)
- Code Review Revision Record: `code-review-revision-record.md`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001` (round 1, Fail); this round writes `API-REV-002`
- Current Investigation Round: 2
- Trigger: round 1 — code review CRR-001 Pass, range `f527ea0a18..01d0276b97`; code last changed at `19d767ec23`. Round 2 — CRR-003 Pass (Targeted Delta Review), range `b710b3f65c..bfa2dfe0d6`, code last changed at `a8db055ba1` (CR-005 fix `030d00ebc7`; CR-001..CR-004 `a8db055ba1`), review documents at `8702f3694a`; my clone is rebased onto `11080024f2`
- Prior Investigation Reviewed: this file, round 1 (AF-API-01)
- Latest Authoritative Investigation: this file, round 2

## Current Requirement And Design Basis

- One Applications page on every node (Installed for every window; Available, install from list / file / folder,
  Update, Remove, Reload, Info for the owner), Settings → Applications and the on/off switch gone, `ENABLE_APPLICATIONS`
  retired (removed from `.env` at start, writes refused), the list read only when an owner opens the page and at
  Install/Update (UC-001..UC-013).
- The Configure panel rebuilt on the run settings card (UC-014): one entry per agent/team by its own name; Model,
  Thinking/options, Folder, Members; every row offered (no `supportedLaunchConfig` restriction); old package keys
  ignored; saved member settings realigned to a changed team; an old saved other-team choice falls back to the app's
  own team. Web saving rules W1–W6 decide what is stored; the node's overlay decides what launches.
- Persisted data: `.env` line Discard; saved rows and installed manifests Directly Usable (no migration).
- Code review: four Low findings (CR-001..CR-004) left for a later implementation round; the reviewer asks for the
  probe rewrites (three, including `projects-feature-probe.mjs`), QR-003 environments, and real-launch proof of
  AC-013/AC-017 (walks a–c), the non-owner window, and the retired `.env` line.
- Round 2 (SR-008/SR-009, ARCH-REV-004, IR-002, CRR-003): CR-005 resolves AF-API-01. Credential readiness reads Claude,
  Antigravity and Grok through the node's sign-in reader (authority `runtime_sign_in`); `unsupported` remains only for an
  AutoByteus model whose runtime has no credential owner. A runtime that reads signed out is a sign-in issue
  (`RUNTIME_AUTHENTICATION_UNAVAILABLE`, cause `SIGN_IN_REQUIRED`), not "unavailable". Accepted risks R-006 (one more
  `agy models` run per check) and R-007 (Antigravity on a relayed node reads signed out) stand. The reviewer asks for
  API-06 again, the Next Round cases, and one real run of an application set to Antigravity or Grok, signed in and out,
  through Configure and the entry gate.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001..UC-014 (UC-008 passing through by its unchanged gate).
- Real-use scenarios added from investigating the implemented behavior:
  - UC-011: every desktop window now opens the running-applications socket (`/ws/applications/running`) from the
    default layout for its whole life (`ApplicationFullModeHost.vue`, DEC-006), where before it opened only while
    Applications was on. Every desktop page and every browser probe that renders the default layout now reaches that
    socket. Real trigger: any desktop window opening any page.
  - UC-014 + UC-003/UC-006: the app's team changes through the real triggers that change a package: a folder
    install's Reload after the developer edits the team, and a listing Update (AC-017's "the app's team now has A, C").
  - UC-014: the saved settings take effect when the app's own backend starts its team run
    (`requireRunnable(slotKey)` → `effectiveConfiguration` → `startAgentTeam`); the launched members' runtime, model and
    `llmConfig` are what a user's run actually gets.
  - UC-007: a window that holds a paired phone's credential (the node refuses owner reads) and a window whose node is
    `needs_connecting`; both are real.
- Scenarios that fit no listed use case: None.
- Rejected by the designer or reviewer as contrived (not tested): S-06 (a remove failure after an update failure), S-07
  (an old saved row of the other kind).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 page with Installed + Available | Changed | design DS-001; handoff trace | Prove on a real node with a signed list in a browser (owner) |
| UC-002 Install from the list | Changed (moved) | DS-002 | Browser journey: Installing → Installed mark → Open; failure reason |
| UC-003 Update | Changed (moved) | DS-002 | Browser journey: Update to x.y; failure keeps the still-installed line |
| UC-004 Remove (asks, data kept) | Changed (moved) | DS-003 | Browser journey + data folder still on disk; built-in has no ⋯ |
| UC-005/UC-006 File / folder, Reload | Changed (moved) | DS-004 | Browser journey: warning, Replace, refused file; folder, Reload, bad path |
| UC-007 non-owner window | Changed | DS-001 | Browser with a phone credential: owner note naming the node, no owner controls, no owner-only request sent |
| UC-008 phone | Passing through | `useShellPrimaryNavigation.ts:127` | Existing gate spec (in the whole web suite, IMP-03); phone bundle unchanged |
| UC-009 `ENABLE_APPLICATIONS` retired | Changed | DS-005 | Real node started with `false`, `true` and none: line gone, nav entry, page opens, write refused |
| UC-010 no Settings section; Basics keeps Show application runs | Removed / Changed | DS-006 | Browser: nav has no entry, `?section=applications` → first section, Basics card toggles |
| UC-011 host, full mode, strip, socket always | Passing through (gate removed) | DS-009 | Probes that render the default layout (13 edited ones) still pass; server E2E app-run files |
| UC-012 nothing at start | Passing through | DS-001 | Listing request count on the publisher: 0 before an owner opens the page, 1 on open |
| UC-013 rebinding | Passing through | page watch | Spec only (`applicationsPageStore.spec.ts`); no new risk beyond the moved watch |
| UC-014 Configure on the run settings card | New | DS-007, DS-008, DS-010, DS-011 | Browser panel on a real node; server E2E reading the launched runs' configuration for walks (a)–(c), AC-015, AC-016, AC-017 |
| Removed GraphQL `applicationsCapability` / `setApplicationsEnabled`; REST preview and available routes | Removed | Data Contract | Tests that used them rewritten (three probes); server E2E whole suite finds any other user |
| Published SDK contract and devkit | Changed | SDK `manifests.ts`, `execution-resources.ts` | Fresh-start: the application SDK workflow's `verify` job from a fresh clone |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | manifest entry reader, normalizer realign, baseline, stored reader, retired setting | IMP-05 unit, IMP-08/09 integration | The overlay's launched result with saved member rows on a real node | Built/in-process server E2E reading launched run records |
| API / transport / contract | Yes | REST GET/PUT/DELETE (two routes removed, PUT body), GraphQL removals, SDK types | unit route tests, IMP-07 | Other E2E suites and probes still using removed shapes | Whole server E2E; probe rewrites |
| Frontend component / state | Yes | page store, cards, dialogs, Configure editors, W1–W6 | IMP-02/03/13 specs | Specs mock the node and the stores' transports | Browser probes on a real node |
| Browser integration / user journey | Yes | the whole page and panel | IMP-10 self-check (no assertions on most states) | Owner journey, non-owner, zh-CN, AC-008/AC-010 | Browser probes |
| Authentication / session / permissions | Yes | owner-only reads skipped for a non-owner window | spec | Real node refusing a phone credential | Browser probe with a paired phone's credential |
| Desktop renderer / web-equivalent UI | Yes | same as frontend | — | — | Browser probes (web-equivalent) |
| Desktop shell / Electron-specific integration | No (`autobyteus-web/electron/` unchanged) | Browse… uses the existing folder picker | — | Packaging of the changed renderer | Fresh-start desktop build |
| Process / lifecycle | Yes | `.env` line removed at node start | `app-config.test.ts` | On a real start | Built node started on a test data root |
| Persisted-data transition | Yes | `.env` line; saved rows; installed manifests | unit (reader, normalizer) | A row on disk in an app's real database; old-key packages installed | Server E2E with a synthesized old row and an old-key package |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | signed listing fetch timing | listing E2E (server) | Fetch count from page opens | Publisher request count in the browser probe |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page` (implementation's; not used for runs). My validation clone: `/private/tmp/api774/wt` (`git clone --no-local`, branch `codex/autobyteus-774-api-e2e` from `1c7177b39f`; code = `19d767ec23`).
- Project type: pnpm monorepo; Node 22 server (`autobyteus-server-ts`), Nuxt web (`autobyteus-web`), Electron shell, application SDK packages.
- Project testing guideline: `TESTING.md` (root). No closer `TESTING*.md` under `autobyteus-web/` or `autobyteus-server-ts/`.
- Conflicting, missing, or unclear project instructions: none found so far.
- Changed build-input paths (`git diff --name-only f527ea0a18 19d767ec23` against TESTING.md › Fresh-start build): `autobyteus-web/generated/graphql.ts`; `autobyteus-application-sdk-contracts/src/{execution-resources,manifests}.ts` and README; `autobyteus-application-devkit/tests/application-devkit.test.mjs`, README, `templates/basic/README.md`; `autobyteus-application-backend-sdk/README.md`. → Fresh-start desktop build (API-07) and the application SDK workflow's `verify` job (API-08).
- Required environment variables or secrets available: N/A (no real provider is needed; scripted runtimes).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` › Choosing the path | Layers per change | Renderer + client/server → web specs + browser probe; removed behavior → find every test asserting it in every layer and run their whole folders |
| `TESTING.md` › Cheap gates and whole suites | Once-per-ticket suites | Server source changed → whole server E2E `pnpm test:e2e` under `env -i` (API/E2E). Web source → `test:nuxt` (IMP-03, reused); whole phone probe only when renderer code the phone bundle includes changed |
| `TESTING.md` › Fresh-start build | Build inputs | Fresh `--no-local` clone, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64` + verify steps; SDK workflow `verify` job steps |
| `TESTING.md` › Environments › Clean environment, Machine load | Safety, load | `env -i PATH HOME=<resolved temp> TMPDIR`; one heavy run at a time; `--maxWorkers=2`; above load 20 run narrower checks, never wait loops |
| `TESTING.md` › A node that reads a signed list | Listing harness | `tests/e2e/applications/helpers/listing-harness.ts`; developer overrides `AUTOBYTEUS_APPLICATIONS_LISTING_URL` / `_PUBLIC_KEY`, `NODE_EXTRA_CA_CERTS` |
| `TESTING.md` › Browser probes | Probe rules | Probe owns its stack; `AUTOBYTEUS_ALLOWED_ORIGINS`; credentials via `probe-node-access.mjs`; probes fail on browser errors; fresh `--output-dir` |
| `TESTING.md` Rules 2, 9, 12 | Safety, failures, waits | Never the user's AutoByteus; fix/diagnose every failure; bounded labelled waits |
| `requirements-doc.md` QR-003 | Ticket test safety | Every node/probe: inherited `AUTOBYTEUS_*`, `DB_NAME`, `ENABLE_*`, provider keys removed; own HOME; never the founder's live nodes; state each run's environment |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Validation clone | `/private/tmp/api774/wt` | `CI=true pnpm install --frozen-lockfile`; server `prepare:source`, `build`, `test:integration:prepare`; `nuxi prepare` | Node 22 | exit codes in `logs/setup.log` | `rm -rf /private/tmp/api774` at the end (after evidence is copied) |
| Probe node | clone | `dist/app.js --data-dir <probe root>` spawned by the probe under a clean env | own data root, loopback ports | `/rest/health` | probe `finally` stops it and removes its root |
| Nuxt dev | `autobyteus-web` | spawned by the probe | one at a time | page answers | probe stops it |
| Headless Chrome | — | system Chrome (`/Applications/Google Chrome.app/...`) | Chrome for Testing drops the extra header on WebSocket upgrades (lesson) | — | probe closes it |
| Whole server E2E | clone root | `env -i PATH HOME=<resolved temp> TMPDIR pnpm test:e2e` | ~30–100 min, alone | summary | temp HOME removed |
| Fresh-start clone | `/private/tmp/api774/fresh` | `git clone --no-local` + frozen install + build job | ~20 min, alone | job exit codes | removed after |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Signed listing with installable packages | Probe's loopback HTTPS publisher (as the old probe and IMP-10) | throwaway key and certificate | removed with the probe root |
| Fixture applications | `tests/fixtures/application-configuration/build-package.mjs`; a test-written multi-member package for AC-017 | test-owned folders | removed |
| Owner credential | `probe-node-access.mjs` / `startBuiltTestServer` | never printed | process memory only |
| Non-owner window | a paired phone's credential through the node's own pairing routes | never printed or stored | dropped with the context |
| Old saved row (AC-016) | written into the app's own platform database with the released row shape (synthesized) | test-owned data root only | removed |
| Runtime | scripted AGY CLI `tests/fixtures/agy-failure-cli.mjs` | no provider, no key | — |

## Persisted Data Transition Coverage Basis

- Approved decision: `.env` line — Discard or Rebuild; saved rows and installed manifests — Directly Usable — No Migration.
- Design-spec and implementation-handoff references: design › Persisted Data / State Transition Decision 1–3; handoff › Persisted Data Transition Check.
- Representative existing-data setup and required behavior:
  - a node data root whose `.env` holds `ENABLE_APPLICATIONS=false` (also `true`, and none): the node starts, the line is gone, Applications shows;
  - a package whose entries carry `name`, `description`, `required`, `allowedExecutionResourceKinds`, `allowedExecutionResourceSources`, `supportedLaunchConfig` (Lead Radar's shape, one flag `false`): installs, Configure accepts any field, the run uses it;
  - a saved row with `resource_ref_json` naming another (shared) team and member profiles: read as the own team, matching members kept;
  - saved member profiles for A and B, then the app's team becomes A, C: A kept, B dropped, C follows.
- Evidence planned: server E2E reading the view and the launched team run's member records; browser probe for the `.env` line.
- Upstream ambiguity: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Settings → Applications journey; `setApplicationsEnabled`; off note; old test IDs | AC-001..AC-009 | Replace | lines 176, 198, 207, 213, 467, 480 | Rewrite as the Applications page journey (API-02) |
| `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | Configure panel of the chooser era (stubbed view with `selectedResourceBaseline`, `SAVED_RESOURCE_UNAVAILABLE`, preview error) | AC-013..AC-018 | Replace | lines 14, 131, 240–243, 470 | Rewrite on the run settings card (API-03) |
| `autobyteus-web/tests/e2e/projects-feature-probe.mjs` | Projects feature; queries `applicationsCapability`; waits for `applications-feature-toggle` as "Basics rendered" | Projects (other ticket); removed capability | Needs Update | lines 151, 627, 633, 639 | Replace the removed query and the wait with what Basics renders now (API-01) |
| 11 other probes edited by `ff42dd316c` (dead `applicationsCapability` mocks removed), not run | Their own tickets' journeys on fixture routes | UC-011 (socket now always opens) | Unclear until run | `git diff f527ea0a18 19d767ec23 -- autobyteus-web/tests/e2e` | Run each once (API-05) |
| `application-header-and-links-probe.mjs`, `application-links-desktop-probe.mjs` | Application header and links; `setApplicationsEnabled` setup line removed (`19d767ec23`) | UC-011 | Unclear until run | handoff Known Risks | Included in API-05 |
| Server `tests/e2e/applications/*`, `tests/e2e/runtime/application-*`, `tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` (PUT with `executionResourceRef`, now an ignored body key) | App listing, configuration, runs, upgrades | UC-002..UC-014 | Still Valid (expected); unproven at this commit | not run by implementation | Whole server E2E (API-06) |
| `application-setup-without-default-runtime-import.e2e.test.ts` SI-04 | A save naming another team keeps the own team (AC-016) | AC-016 | Still Valid (updated by implementation) | diff | API-06 |
| Web specs (`applicationsPageStore.spec.ts`, `applicationRunSettings` walks, editors) | Page store and W1–W6 | AC-007, AC-013, AC-017 | Still Valid | IMP-02/03/13 | Reused |
| Server unit (`app-config.test.ts:408-425`, normalizer realign, parser Lead-Radar entry, service old row) | AC-008, AC-015..AC-017 at unit level | as named | Still Valid | IMP-05 | Reused |
| `autobyteus-web/tests/stores/serverSettingsStore.test.ts:388` | treats a stored retired `ENABLE_APPLICATIONS` key as an ordinary setting in the list | UC-009 | Still Valid (the node no longer reports it; the store's rule is generic) | IMP-03 | Reused |
| Mobile gate spec (`useShellPrimaryNavigation.capabilities.spec.ts`) | Phone has no Applications | AC-012 | Still Valid | IMP-03 | Reused |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R01 | all | web typecheck, web specs, whole web suite, guards, server unit, server typecheck, contracts, server integration (narrow and whole), devkit, R-004 grep | Reused | IMP-01, IMP-02, IMP-03, IMP-04, IMP-05, IMP-06, IMP-07, IMP-08, IMP-09, IMP-11, IMP-12, IMP-13 | Ran on `ff42dd316c`..`19d767ec23`; the only later code commit (`2b1e2aa870`) is covered by IMP-13, and `19d767ec23` changed probe scripts only (no suite runs them). Evidence logs have headers and summary lines |
| API-01 | Removed capability (other ticket's probe) | browser probe on a real node | Durable (update) | `projects-feature-probe.mjs` rewritten; run once with a fresh output dir | Stale after the removal; named by CRR-001 C-05 |
| API-02 | UC-001..UC-007, UC-009, UC-010, UC-012; AC-001..AC-010; QR-001..QR-003 | browser on a real built node + signed loopback list | Durable (replace) | `application-listing-probe.mjs` rewritten: node started with `ENABLE_APPLICATIONS=false` in `.env`; owner page (Installed/Available, Install, Open, Update, failed update, needs newer, unreachable/unverified, Remove with data kept, file warning/Replace/refused, folder/Reload/bad path, built-in no ⋯, Info); Settings; phone-credential window; zh-CN; publisher fetch count; restarts with `true` and none | The old probe drove Settings → Applications |
| API-03 | UC-014; AC-013, AC-014, AC-015 (UI), AC-017 (UI), AC-018; CR-005 (round 2) | browser on a real built node with the scripted Codex CLI (`agent-runtimes-fake-cli.mjs` as `codex`; as `agy` and `grok` from round 2) | Durable (replace) | `application-setup-without-default-runtime-probe.mjs` rewritten (S01–S04; S05 added in round 2: the team on Antigravity, then Grok, signed out → the notice's sign-in fix (`agy`; Grok's button or `grok login --oauth`) and the entry gate "isn't signed in", never unavailable/unsupported/not installed, Enter off; Grok signed in + Check again → Enter on): names only, no chooser, nothing locked, Folder row; the readiness notice names what cannot run (Codex signed out) and goes after Check again; walk (a) in the UI → stored row → the next run's record; walk (c) after an app update, Model Reset on the team and on `/writer`; AC-017 realignment shown in the panel. "Not available for this model" stays with `RunSettingsCard.spec` (every scripted Codex model has Thinking) | The old probe drove the chooser era |
| API-04 | UC-014; AC-013, AC-015, AC-016, AC-017; walks (a)–(c); CR-005 (round 2, LS-06) | built server, app backend starts its team, scripted Codex app-server; from round 2 the same script as `agy` and `grok` for LS-06 | Durable (new) | `autobyteus-server-ts/tests/e2e/applications/application-launch-settings.e2e.test.ts` under `env -i`; LS-06: team defaults on `antigravity_cli` / `grok_build`, signed in → `RUNNABLE`; signed out → `HOST_REQUIREMENT_MISSING`, every issue `SIGN_IN_REQUIRED` with the runtime's signed-out answer, none unsupported/not installed; the app's backend cannot start the team | The launched configuration after realignment and saved member rows is proven only by unit specs today |
| API-05 | UC-011 (socket always on) | 11 edited fixture-route probes + 2 header/links probes | Existing Test | each probe once, fresh output dir, one at a time; round 2: the ones that fail are run again at the base commit `f527ea0a18` (same runner) to tell this ticket's failures from earlier ones | Edited by the ticket and never run; the default layout now opens `/ws/applications/running` in every window. Round 2: `standalone-agent-error-stop` passes at base and fails at head only on that socket (Needs Update, below); six others fail at base the same way (FU-005, urgent); header-and-links HL-03+ can't run in headless Chrome 158 (FU-006); `application-links-desktop` runs on API-07's packaged app |
| API-06 | all server behavior | whole server E2E | Existing Test (whole suite) | `env -i PATH HOME=<resolved temp> TMPDIR pnpm test:e2e`; round 2: the six round-1 failing files first, then the whole suite | TESTING.md: once per ticket for server source (API/E2E). Round 2: `standalone-application-configuration.e2e.test.ts` needs its host to read a signed-in Antigravity (Needs Update, below) |
| API-07 | packaging | fresh clone + frozen install + desktop build job | Existing Test (fresh-start) | `build:electron:mac -- --arm64` + Verify Prisma / terminal runtime steps | Build inputs changed (generated GraphQL, SDK contracts) |
| API-08 | SDK/devkit contract | fresh clone + SDK workflow `verify` job | Existing Test (fresh-start) | the job's steps in order | SDK contracts changed |
| API-09 | AC-011 | docs and localization | Temporary Probe | `git grep` of the switch and Settings → Applications wording at `19d767ec23`; rerun in round 2 (CR-004 changed `applications.md`) | Cheap direct check of the AC's own verification |
| API-10 | — | my test edits | Existing Test | `node --check` of probes; `pnpm -C autobyteus-server-ts typecheck` (test baseline) | Gate for durable test edits |

- Test progress log needed: Yes (`api-e2e-test-progress.md`).

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-04 | `autobyteus-server-ts/tests/e2e/applications/application-launch-settings.e2e.test.ts` | The node's launched configuration for saved team/member settings (walk results, realignment, old rows, old-key packages) has no E2E; a future overlay change would otherwise drift from the web rule unseen (code review residual risk) |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-01 | `autobyteus-web/tests/e2e/projects-feature-probe.mjs` | Drop the removed `applicationsCapability` query; wait for what Basics renders now | Probe of another ticket; behavior it checks unchanged |
| API-02 | `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Rewritten for the Applications page (same harness, clean env) | The package script `test:e2e:application-listing` keeps its name |
| API-03 | `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | Rewritten for the run settings card; S05 (round 2) | Its package script keeps its name |
| API-06 | `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` | The host's environment gets `ANTIGRAVITY_CLI_COMMAND` = the scripted AGY (`tests/fixtures/agy-failure-cli.mjs`, answers `agy models` as signed in) | Its team runs on Antigravity; since every listed agent/team is readiness-checked, the host read the real `agy` on PATH, which reads signed out in the test's empty HOME (round-2 narrow rerun). Fixture work, not a product change |
| API-04 | `application-launch-settings.e2e.test.ts` | LS-06 added; header comment no longer says the scripted AGY is refused | Round 2 |
| API-05 | `autobyteus-web/tests/e2e/standalone-agent-error-stop-probe.mjs` | Its stub answers `/ws/applications/running` as a node with no running apps (`RUNNING_APPLICATIONS`, empty list) | Made untrue by this ticket: the feed is open in every window now (base passes, head 404) |
| API-02 | `application-listing-probe.mjs` | Round-2 first runs: refusal wording, warm-up on `/` until the navigation shows, the expanded panel's Applications item, P06 waits for the app page, P14 restart sockets allowed; P08 records product findings and goes on | Probe errors found on its first runs (`evidence/api-e2e/API-02/probe-runs.txt`) |
| API-03 | `application-setup-without-default-runtime-probe.mjs` | Round-2 first runs: chooser check excludes Folder rows and configuration fields; packageId from `listApplications`; S05 stops the running app first; same warm-up | `evidence/api-e2e/API-03/probe-runs.txt` |

## Durable Coverage To Remove

| Existing Path / Test | Obsolete Assertion And Why | Requirement / AC / Design Evidence | Replacement Coverage Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `application-listing-probe.mjs` LST-01 / BRW-04a (Applications off note and its link to Basics) | The switch is gone | REQ-006, REQ-007 | API-02 checks Applications shows with `ENABLE_APPLICATIONS=false` |
| `application-setup-without-default-runtime-probe.mjs` stubbed `SAVED_RESOURCE_UNAVAILABLE` view, preview-error count | Codes, field and route removed | Data Contract (removed codes, `selectedResourceBaseline`, preview route) | API-03 (the panel on the real view); API-04 (old shared row → own team) |

## Desktop Application Validation Plan

- Desktop framework / shell: Electron (`autobyteus-web/electron/`), unchanged by this ticket.
- Web-equivalent behavior: the whole page, Settings and the Configure panel (renderer).
- Shell-specific behavior: Browse… calls the existing folder picker (unchanged shell code, moved button).
- Chosen approach: browser probes on a real node for the renderer; the fresh-start desktop build for packaging. No isolated desktop instance: no shell code changed, and the moved Browse button calls the same bridge.
- How the run avoids disturbing the running desktop app: no isolated instance; probes use their own ports, data roots and HOME.

## Live Environment And Fixture Plan

- Startup order: built server (`pnpm -C autobyteus-server-ts build` in the clone) → probe spawns its node, then Nuxt dev, then headless system Chrome.
- Environment: every probe process is started under `env -i` with `PATH`, `HOME=<resolved temp>`, `TMPDIR`, `USER`, `LANG` and the probe's own variables (QR-003); the probe's node children get an allowlisted environment, not `...process.env`.
- Health: `/rest/health`, page answers, bounded labelled waits.
- Seed data: fixture packages built per run; a loopback signed list.
- Identities: owner credential (`probe-node-access.mjs`); a paired phone's credential for the non-owner window.
- Journeys: as API-02 / API-03 above.
- Evidence: `result.json` per probe (DOM facts, publisher request log, `.env` contents before/after, browser errors), screenshots, backend/frontend logs.
- Cleanup: each probe removes its root and stops its children; my clone and temp folders are removed at the end by exact name.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Whole phone probe (`test:e2e:mobile-shell`) | Not reached: `components/mobile` and `pages/mobile*` import none of the changed renderer code (grep); only new icons were added to the phone icon bundle | None for this ticket | No | — |
| Browse… folder picker in the packaged app | Shell code unchanged; the button calls the existing bridge | Low | No | — |
| Signing / notarization / other OS builds | Need the release runner | Release risk only | No | Delivery's build-only release run if RELEASE.md requires it |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| F-1, F-2 (round 2, API-02 P08): after a file Replace the card stays "Installed" (UXJ-003/TR-007 want "Replaced"); after a refused file Esc does not close the install dialog (focus falls to `<body>`) | Local Fix (Low), web | `evidence/api-e2e/API-02/result-r2-before-fix.json` | sent straight to `implementation_engineer` at the founder's request; fixed in IR-003 `2183723713`; API-02 rerun Pass |
| AF-API-01 (round 1; **resolved in round 2** by CR-005 `030d00ebc7`, proven by API-04 LS-06, API-06 and API-03 S05): with `required` retired, readiness now checks every slot (`application-launch-configuration-service.ts:109-122`; base checked `view.slot.required` slots only, and a slot without `required` was `null`, so skipped). Credential readiness answers `unsupported` for `antigravity_cli` and `grok_build` (`application-provider-credential-readiness-adapter.ts:104-106,151-155`, unchanged since autobyteus-55), so an application whose own agent or team runs on Antigravity or Grok can never start. Six server E2E files that launch the configuration fixture on the scripted AGY CLI fail (API-06); the standalone host refuses to start the same way. Shipped apps declared `required: true`, so they were already checked | Design Impact (preliminary; failure-origin review decides) | API-06 log; control `control-required-skip.log` (the old skip in dist: 5/5 pass) | `code_reviewer` (failure-origin review) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (API-01..API-04)
- Reroute Required Before Validation Execution: `No` (round 1: AF-API-01 found during execution, round ended Fail; round 2: none)
- Recommended Owner If Reroute Required: N/A
- Notes: Round 2 order: API-06's six files (narrow), the standalone fixture fix, API-04 with LS-06, the whole server E2E alone, then probes one at a time (API-01, API-02, API-03, API-05), then the fresh-start builds (API-07, API-08), API-09/API-10. Heavy runs are sequenced one at a time under TESTING.md › Machine load (load about 35–60 at the start): the whole server E2E first (alone), then the fresh-start builds, then the probes one by one. Test writing happens while heavy runs go.
