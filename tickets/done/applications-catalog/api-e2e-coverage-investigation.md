# API/E2E Coverage Investigation — applications-catalog (autobyteus-46)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved; SR-006 applied)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-005 applied)
- Supplemental Task Artifacts: `probes/` (catalog-repository-contract.mjs, listing-contract-prototype.mjs, founder-setup-stub-validation.sh), `applications-repository/` (the content prepared for `AutoByteus/autobyteus-applications`), `follow-ups.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (round 3, IR-004; checks IMP-01…IMP-39)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-003, Pass; scores 9.6)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002` (round 2); `API-REV-001` is round 1
- Current Investigation Round: 2
- Trigger: Code Reviewer handoff "Code review for autobyteus-46: Pass, CRR-003" (Large, High risk, branch `autobyteus-46-applications-catalog`, head `2dc8260453`, review records in `8c81c0bd0e`)
- Prior Investigation Reviewed: round 1 (this file, report `api-e2e-execution-coverage-report.md` `API-REV-001`: Fail on F-1)
- Latest Authoritative Investigation: this file

- Round 2 trigger: Code Reviewer handoff "Pass (CRR-006, implementation review round 6)" after the failure-origin review of F-1 (CRR-004: implementation defect, `Local Fix`, CR-004; CR-005 the stale generated GraphQL types). Code head `3c29decadd`, repository head `2886454cfe`.

## Current Requirement And Design Basis

The change replaces Settings → Application Packages with **Settings → Applications**: a list of available applications read from a signed **application listing** (Ed25519, `applications-listing.json` + `.sig`, fixed release `listing` of `AutoByteus/autobyteus-applications`, public key built in), with Install, Update and Remove from the list; "Install it yourself": install from a **folder** (developers) and from a **file** (`POST /rest/application-package-files`, ≤ 100 MiB, `.tar.gz` holding exactly `applications/<id>/`); GitHub-link install is removed; all install/update/reload/remove actions and the listing are **owner-only** (`NODE_ROUTE_NOT_PERMITTED` for phone and others); one action per application at a time (busy); installs refuse unless the SHA-256 matches (list) and the archive holds plain files, one application, with the entry's id; a failed update keeps the previous version working; update keeps data, configuration and secrets; Remove deletes the vault secrets and keeps data; unreachable/unverified listing leaves installed applications and folder/file installs working; a developer override (`AUTOBYTEUS_APPLICATIONS_LISTING_URL`, `_PUBLIC_KEY`); the shared `src/distribution/` code is also used by Extensions (REQ-012: unchanged behavior). Persisted data: `registry.json` gains kinds `LISTING`/`FILE`, drops `source`/`normalizedSource`/`managedInstallPath`, no longer reads `GITHUB_REPOSITORY` → `Directly Usable — No Migration`.

Behavior to prove, by criterion: AC-001…AC-015 and QR-001…QR-004 of `requirements-doc.md`; critical ones (security, data safety, install/update/remove, owner gate, offline, file install): AC-002, AC-003, AC-004, AC-005, AC-006, AC-008, AC-009, AC-010, AC-013, AC-015. Residuals the code reviewer handed over: (1) no node has verified a real signed listing (no `listing` release before OA-002 at delivery); (2) a phone credential on every listing/package operation and on the upload route against a real node (NAS-61); (3) FU-004, FU-005, FU-007 fail identically on the base; (4) `origin/personal` is 173 commits ahead (delivery's merge).

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (install), SCN-002 (update), SCN-003 (remove), SCN-004 (no internet), SCN-005 (developer folder), SCN-006 (needs newer AutoByteus), SCN-007 (add an entry / test a list: release workflow and override), SCN-008 (file install).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - **RS-1** A person pairs a phone (settings → pairing code → exchange) and the phone's own credential tries each listing/package/upload operation. Trigger: the phone credential on the real HTTP/GraphQL routes of a running node.
  - **RS-2** The owner restarts the node (app restart) after installing from the list and a file, then updates/removes. Trigger: stop and start the built server on the same data root.
  - **RS-3** A node with no internet: owner opens the section, installs from a folder and from a file, opens the installed app. Trigger: publisher answering 503 / hanging.
  - **RS-4** Update of an application with saved data (app database rows written through the app's own backend), then Remove, then Install again: data comes back (REQ-007, DEC-013). Trigger: the app's own query/command route.
  - **RS-5** A developer packs a real application with the devkit (`autobyteus-app pack`), tars it as the README documents, checks and signs it with the repository's scripts, and a node shows and installs it (AC-014, SCN-007). Trigger: the repository's own scripts and the node override.
  - **RS-6** The maintainer's release run: `release-listing.yml` steps (`check-listing`, `sign-listing`, `gh release create listing` / `upload --clobber`) producing the two assets the node fetches (residual 1: the real signed listing cannot exist before OA-002; the mechanism is proven with a throwaway key and a loopback publisher, the post-release check is handed to delivery).
  - **RS-7** The desktop owner picks a file in the desktop window (Electron attaches the owner credential to the window's own node requests); a second window bound to another node installs there (AC-015 "a Docker node window").
  - **RS-8** An owner who still has data from the released version starts this build (upgrade): LOCAL_PATH row with the old extra fields keeps working; a GitHub-era row is not read and does not break the node.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): `None` recorded. Not tested because unsupported: a phone installing anything (it is refused, tested), two owner clients racing the same endpoint for real use is not asserted as a scenario beyond the busy case the requirements name (AC-013).

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| Signed listing fetch/verify (`distribution/signed-list.ts`, `listing/*`) | Added | REQ-002, 003, 008, 009, 013; design SP-1 | Real node + loopback publisher (exists); post-release real listing (delivery) |
| Install/Update from list (`ApplicationPackageCommandService`, archive installer) | Added | REQ-004, 005, 006, 014; AC-002…004, 013 | Existing API-46-01…07, plus data, restart, busy, refusal-leaves-nothing cases |
| Install from file (`POST /rest/application-package-files`) | Added | REQ-016; AC-015; QR-004 | API-46-08/09 exist; add 413 over 100 MiB, owner gate, browser + desktop |
| Folder install / Reload / Remove, GitHub link removed | Changed/Removed | REQ-011; AC-009 | Add folder install with secret + Remove on a real node; check schema has no GitHub option |
| Owner-only gate on all application package operations | Changed | REQ-010, DEC-019; AC-008; NAS-60/61 | Only unit/spec coverage exists → real-node phone credential case (residual 2) |
| Settings → Applications UI (cards, states, install-it-yourself, off note, banners) | Added (replaces Application Packages) | REQ-001, 007, 008, 009, 011, 016; AC-001, 006, 007, 009, 011, 013, 015 | Browser probe (exists); add Open/setup path, large file, owner note, zh-CN |
| Extensions use shared `distribution/` | Changed (refactor) | REQ-012; AC-010 | Extension unit tests + real catalog fetch on a built node + extensions page probe if runnable |
| `registry.json` kinds | Changed | design "Persisted Data / State Transition Decision" | Upgrade case on synthesized data |
| Built-in listing key | Added | OA-001 closed (CRR-003) | Reuse IMP-34/35/39; real published listing is delivery's (residual 1) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | command service, listing service, archive installer, signed-list, registry store | 204 server unit tests (IMP-35), mutation checks IMP-14/26 | Behavior across a node restart, real vault/data survival, busy over real time | Live API (built server) |
| API / transport / contract | Yes | GraphQL listing + package operations, REST upload route (413/409/400), contract of the repository scripts | resolver/route unit tests; API-46-01…09; IMP-15 contract probe | 413 at the real body limit; error shapes over real HTTP | Live API |
| Frontend component / state | Yes | ApplicationsManager, ListingCard, SelfInstallPanel, stores, file client, localization | whole web suite (IMP-27), specs | Open action; real fetch failure for an over-limit upload | Browser |
| Browser integration / user journey | Yes | Settings → Applications on a real node | browser probe LST-01…08c (IMP-25) | Setup page after install; owner note on a real refusal; a large file; zh-CN | Browser |
| Authentication / session / permissions | Yes | `requireOwner` on GraphQL, REST upload via `node-route-permissions` | resolver/route unit tests (NAS-60/61) | A real phone credential on a real node | Live API |
| Desktop renderer / web-equivalent UI | Yes | same web build | probe | — | Browser |
| Desktop shell / Electron-specific integration | Yes (credential attachment for the window's node requests, file chooser, remote-node window) | desktop window → node requests incl. upload | none (handoff: not run) | Upload with the desktop's credential from Electron; another node's window | Project Desktop Validation (isolated instance) |
| Process / lifecycle | Yes | restart keeps LISTING/FILE records; busy lock in process; stale staging | unit | Real restart | Lifecycle (built server restart) |
| Persisted-data transition | Yes | `registry.json` | store unit tests | A registry written by the released version read by this build | Upgrade on synthesized data |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | GitHub release assets (`listing` release), repository workflows | published repo read-only (IMP-37), no release yet | Real verified listing after OA-002 | Release emulation now; delivery after OA-002 |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog` (branch `autobyteus-46-applications-catalog`)
- Project type and runtime stack: pnpm monorepo, Node 22 (v22.23.5); `autobyteus-server-ts` (Fastify, type-graphql, vitest, built `dist/app.js`), `autobyteus-web` (Nuxt 3, Vue, Pinia, Electron, vitest, playwright-core probes), devkit and SDK packages
- Project testing guideline path(s): `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/TESTING.md` (root); `AGENTS.md`; `DESIGN.md`; `RELEASE.md`. No closer `TESTING*.md` between the root and the changed code (checked `autobyteus-server-ts`, `autobyteus-web`)
- Conflicting, missing, or unclear project instructions: TESTING.md's Fresh-start build text names `build:electron:mac`; this machine is Linux arm64 → the runner's `build-linux-arm64` job is the parity target (see memory recipe). The extensions page probe is macOS-only (`say`, `ffmpeg`).
- Changed build-input paths (`git diff --name-only 5dd41fbd33...HEAD`): `autobyteus-web/package.json` (a new `test:e2e:application-listing` script), `autobyteus-web/generated/graphql.ts` → **the fresh-start build case applies** (case FSB-01).
- Required environment variables or secrets available: No provider key is needed (no model is called; `AUTOBYTEUS_TEST_VAULT` unused). The listing tests use their own throwaway Ed25519 keys and a loopback HTTPS publisher with a test-owned self-signed certificate.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | testing guideline | Rerun by impact; one heavy run at a time; Node 22; built-server suites need a current `pnpm -C autobyteus-server-ts build`; clean env (`env -i PATH HOME=<resolved temp> TMPDIR`); browser probes own their stack and a fresh `--output-dir`; Electron journey = isolated instance (`autobyteus-web/scripts/isolated-app`); both typechecks for any TS change; never touch `~/.autobyteus`, the user's running server (`/home/autobyteus/server-packages/…`, port 8000) or display `:99`; no credentials in evidence |
| `AGENTS.md` (repo, `autobyteus-server-ts`, `autobyteus-web`) | repository rules | Stage explicit paths, never `git add -A` |
| `autobyteus-server-ts/test-support/live-e2e/test-runtime-bootstrap.mjs` | built-server harness | `startBuiltTestServer`, `createSanitizedTestEnvironment`, `reserveLoopbackPort`, `removeOwnedTestRuntime` |
| `autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs` | owner credential for probes | `withNodeCredential(env)`, `attachToBrowserContext(context)` |
| `autobyteus-web/scripts/isolated-app/cli.mjs` | isolated desktop instance | `start --from-worktree --data-root <dir>`; recipe in my memory (`autobyteus-e2e-techniques.md`) |
| `.github/workflows/release-desktop.yml` | release build parity (fresh start) | `build-linux-arm64` job steps in order from a fresh clone |
| `applications-repository/` (published: `AutoByteus/autobyteus-applications`) | repository scripts | `node --test "tests/*.test.mjs"`, `node scripts/check-listing.mjs --listing applications-listing.json`, `node scripts/sign-listing.mjs --listing … --public-key … --out …`; workflow `release-listing.yml` (workflow_dispatch release job: `gh release view listing || gh release create listing`, `gh release upload listing … --clobber`) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built Studio server (child process of the suite) | worktree | `pnpm -C autobyteus-server-ts build` once; the suite starts `dist/app.js` through `startBuiltTestServer` | own runtime root under `testRuntimeRoot`, own database, `HOME` temp, loopback only | harness waits for readiness | harness `stop()`; `removeOwnedTestRuntime` in `afterAll` |
| Loopback HTTPS publisher (`Publisher` class) | n/a | in-suite | self-signed cert by `openssl` (present), `NODE_EXTRA_CA_CERTS` | listing fetch `VERIFIED` | `stop()` in `afterAll` |
| Browser probe stack (node + Nuxt dev + chromium) | `autobyteus-web` | `pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=<new folder>` | probe starts and stops its own node, Nuxt dev server and `/usr/bin/chromium`; ports free-picked | probe's own checks | probe's `finally` |
| Isolated Electron instance | `/tmp/api46-desktop/` (test UID 20391) | build `pnpm -C autobyteus-web build:electron:linux` (fresh-start clone, see FSB-01), then `setpriv … node autobyteus-web/scripts/isolated-app/cli.mjs start --from-worktree --data-root <dir>` under an own `Xvnc :187` | ~7 min build; own data root | CDP endpoint | `cli.mjs stop`, kill own Xvnc, remove dirs |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Application package fixture | `tests/fixtures/application-configuration/build-package.mjs` (`buildConfigurationProbePackage`) | dummy values only; query/command wrapper writes app data in the app's own database | temp folders removed in `afterAll` |
| Real devkit-built application | `applications/brief-studio` + `autobyteus-app pack` (devkit `dist/`) | no model call is needed for install/list/open of the setup page | test-owned copy in a temp folder |
| Phone credential | owner `PUT /rest/remote-access/settings`, `POST /rest/remote-access/pairing-sessions`, `POST /rest/remote-access/pairing-exchanges` (as `node-access-model` e2e) | credentials are never printed or stored in evidence; redacted | the node is deleted |
| Throwaway signing keys / certs | generated per run | never reuse the real listing key; the real private key is Ryan's alone ("no agent opens it") | in temp folders |
| Synthesized upgrade data | hand-written `registry.json` + folders per the base store's writer (`git show 5dd41fbd33:autobyteus-server-ts/src/application-packages/stores/application-package-registry-store.ts`) | test-owned data root | removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`
- Design-spec and implementation-handoff references: design spec "Persisted Data / State Transition Decision" (line 201 ff.), implementation handoff "Persisted Data Transition Check" (decision repeated, line 81, 113 ff.)
- Representative existing-data setup and required behavior: a `registry.json` as the released version writes it (`LOCAL_PATH` row with `source`, `normalizedSource`, `managedInstallPath: null`), a folder-installed application with a saved configuration value and secret, plus one `GITHUB_REPOSITORY` row with its managed folder. Required: the LOCAL_PATH application is listed, opens and keeps its configuration/secret; the GitHub-era row is not read, a warning `APPLICATION_PACKAGE_RECORD_NOT_READ` names it, the node starts; its folder stays on disk; a later write drops the row; Remove of the folder install still works.
- Evidence planned: case UPG-01 (built HEAD server on the synthesized data root).
- Migration-specific completion/recovery scenarios: not applicable (no migration).
- Upstream ambiguity or reroute required: none. (Note for the report: an owner who had installed from GitHub would see that application disappear; the requirements record that none are expected and Ryan's DEC-015; not a finding.)

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-listing.e2e.test.ts` (API-46-01…09) | listing → install → update (identity, value, secret) → refusal cases → Remove → unreachable/unverified → unknown contract → file install/replace/refusals | AC-001…007, 012, 015 | `Needs Update` (harness must be shared; header says the owner gate is proved by unit tests, which stops being true; new cases) | read in full | extract harness into a helper; add cases API-46-10… |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` (LST-01…08c) | Settings → Applications on a real node: off, list, install/update/remove, failed update, needs newer, unreachable/unverified, folder + file flows, narrow width, Remove dialog | AC-001, 004…007, 009, 011, 013, 015 | `Needs Update` (LST-01 records `opensBasics` without asserting it; no check that an installed application opens or has an Open action; no >100 MiB case; the owner note is not driven by a real refusal) | read | add BRW cases to the probe |
| `autobyteus-server-ts/tests/unit/api/rest/application-package-files-route.test.ts`, `…/graphql/types/application-packages-resolver.test.ts`, `…/application-listing-resolver.test.ts` (NAS-60/61, 413) | gate and limit with fakes | AC-008, QR-004 | `Still Valid` (mocked gate: proves the resolvers call it, not a real node) | read | reuse; real-node case added |
| `tests/unit/application-packages/*`, `tests/unit/distribution/*`, `tests/unit/compositions/application-packages-composition.test.ts` | archive checks, signed list, busy lock, source reading | QR-001, QR-002, AC-003, 012, 013 | `Still Valid` | IMP-23/35 | reuse |
| `tests/unit/extensions/*` | Extensions with shared distribution code | AC-010 | `Still Valid` | IMP-09/23 | reuse |
| `autobyteus-web` specs (`ApplicationsManager`, `ApplicationListingCard`, `ApplicationSelfInstallPanel`, stores, client, `ownerRefusal`) | rendering and behavior with fakes | AC-001, 004, 006…009, 011, 013, 015 | `Still Valid`; `ApplicationsManager.spec.ts` changed after IMP-22 (94ca435779) → rerun | read | rerun the listing specs |
| `tests/e2e/applications/application-configuration.e2e.test.ts`, `application-page-isolation`, `runtime/application-reload-repair`, `runtime/application-import-codex-launch` | Applications runtime, folder import/reload | AC-009 (folder), AC-010 neighbours | `Still Valid` | IMP-24/28 | reuse (IMP-28 whole E2E) |
| `autobyteus-server-ts/tests/unit/node-access/node-route-permissions.test.ts` | route table | AC-008 | `Still Valid` | read | reuse |
| `applications-repository/tests/*.test.mjs`; `probes/catalog-repository-contract.mjs` | repository scripts and contract with the node's code | AC-014, SCN-007 | `Still Valid` | IMP-15 | reuse + rerun against the packed real package (RS-5) |
| Extensions web probe `autobyteus-web/tests/e2e/extensions-page-probe.mjs` | Voice Input install/update/transcribe on Mac | AC-010 | `Out Of Scope` here (macOS-only: `say`, `ffmpeg`, 2 GB model) | header read | record `Not Tested`; replace with a Linux real-catalog extension case (EXT-01) |

## Planned Cases

Test progress log needed (more than one case, long cases): **Yes** (`api-e2e-test-progress.md`).

Reuse analysis (`git diff --name-only 0d5a69ced4 HEAD -- . ':!tickets'` is empty; `6114ffe9ae..HEAD` changed `.gitleaks.toml`, `application-listing-source.ts`, `application-listing-entry.test.ts`, `ApplicationsManager.spec.ts`): the implementation checks below still hold; the web typecheck and the listing web specs rerun because `ApplicationsManager.spec.ts` changed after them.

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps (for `Reused`: the implementation check ID) | Why |
| --- | --- | --- | --- | --- | --- |
| RU-01 | all (server) | server typecheck | Reused | IMP-33 (0d5a69ced4; no non-ticket change since) | server code identical to HEAD |
| RU-02 | all (server unit) | 204 unit tests of the reached folders | Reused | IMP-35 | same |
| RU-03 | AC-010, REQ-012 | whole server integration | Reused | IMP-29 (`Test Files 96 passed`); later changes touch only the constant (reran in IMP-36) | the changed files are not imported by these tests |
| RU-04 | AC-010 | whole server E2E | Reused | IMP-28 (four files fail as on the base: FU-004/FU-005) + IMP-36; I rerun the listing e2e (below) | |
| RU-05 | AC-001…015 web | whole web suite | Reused | IMP-27 (`1 failed | 854 passed`: FU-007, same on base) | only `ApplicationsManager.spec.ts` changed, rerun in WEB-02 |
| RU-06 | demo/mobile | mobile build checks | Reused | IMP-12 | no GraphQL operation changed since |
| RU-07 | AC-014, SCN-007 | repository scripts against the node's code | Reused | IMP-15 (`catalog-repository-contract.mjs`, `node --test`) | code it exercises unchanged |
| RU-08 | AC-001, 004…007, 009, 011, 013, 015 | browser probe LST-01…08c on a real node | Reused | IMP-25 (the probe sets its own listing URL and key; no web/server file reached since but the constant) | the probe stays; BRW cases below add what it lacks |
| RU-09 | REQ-002, 013 | built-in key | Reused | IMP-34/35/39 and CRR-003's own key comparison | |
| WEB-01 | all web | web typecheck | Durable (existing script) | `pnpm -C autobyteus-web typecheck` | IMP-20 predates `ApplicationsManager.spec.ts` change |
| WEB-02 | AC-001, 006, 009, 011, 013, 015, CR-001 | web specs of the section | Reused (decided during execution) | IMP-22: it ran at 94ca435779, the commit that changed `ApplicationsManager.spec.ts`; no web file changed since | IMP-22's evidence names the spec files and counts, so a second identical run adds nothing |
| SRV-01 | AC-001…007, 012, 015 | built server, listing + file | Existing Test | `application-listing.e2e.test.ts` (API-46-01…09) on the current build | confirms the harness before extension |
| API-46-10 | AC-008, REQ-010, NAS-60/61 | real node + real phone pairing | Durable | phone credential and a made-up bearer on each listing/package GraphQL operation and on `POST /rest/application-package-files`; nothing changed; the owner still works (`NODE_ROUTE_NOT_PERMITTED`) | residual 2 |
| API-46-11 | AC-004, AC-005, REQ-006, 007 | data survival | Durable | write app data via the app's backend, save configuration + secret, Update → data, value and secret remain; Remove → app gone, vault entry gone, data kept; Install again → data and `NOT_SET` secret | the one place no existing test reads app data |
| API-46-12 | REQ-006, 007, RS-2 | restart | Durable | install from list and file; stop/start server on the same root; both rows remain; Update and Remove then work | persisted records |
| API-46-13 | AC-013, REQ-014, QR-002 | busy over real time | Durable | publisher holds the package download; view shows `busy`; a second Install/Update/Remove → `APPLICATION_BUSY`; release → completes; then `APPLICATION_ALREADY_INSTALLED`, `APPLICATION_NOT_INSTALLED`, "already up to date", `NOT_LISTED` | busy lock only unit-tested |
| API-46-14 | AC-003, QR-001 | first install refusals leave nothing | Durable | checksum mismatch, wrong application id inside, invalid bundle, `..` and absolute entry paths on first install; `.staging` empty, no package folder, no record | existing cases only cover update and file |
| API-46-15 | AC-009, AC-005 | folder install | Durable | `importApplicationPackage(LOCAL_PATH)` with secret saved; Reload re-reads; Remove clears vault, folder untouched; the GraphQL enum has no GitHub value | REQ-011 |
| API-46-16 | AC-006, QR-003, QR-002 | no internet | Durable | listing 503 and then hanging: view returns `UNREACHABLE` in ≤ ~12 s; installed list-app opens (backend query); folder and file installs still work | |
| API-46-18 | DEC-010, REQ-016 | same application from the list and from a file | Durable | the same application installed from the list and from a file is two installs, each with its own configuration | added during execution (DEC-010 had no real-node case) |
| API-46-19 | persisted data (`Directly Usable — No Migration`), REQ-006, REQ-011 | registry as the released version wrote it | Durable | rows with the released extra fields and a GitHub-era row, written while the node is stopped: the folder install, its configuration, secret and data are used as they are; the GitHub row is not read, named in the log (`APPLICATION_PACKAGE_RECORD_NOT_READ`) and dropped by the next write | replaces the planned UPG-01 journey |
| API-46-17 | QR-004, REQ-016 | upload limit | Durable | > 100 MiB body → 413 `APPLICATION_PACKAGE_REFUSED` with the size message; nothing installed; the node still answers | |
| BRW-01 | AC-002, SCN-001 | browser | Durable (probe extension) | after Install the application is in Applications and its setup page opens; the installed card offers Open | F-1 candidate (see Ambiguities) |
| BRW-02 | AC-015, QR-004 | browser | Durable (probe extension) | file of > 100 MiB is chosen: the section shows the refusal reason, not a generic network failure | hypothesis from reading the client |
| BRW-03 | AC-008, REQ-010 | browser | Durable (probe extension) | the window holds a phone credential: the section shows the owner note for list, folder, file | handoff "Not run" |
| BRW-04 | REQ-001, 008 | browser | Durable (probe extension) | zh-CN locale: cards/states/dialog in Chinese, no raw keys; off link opens Server Settings → Basics | LST-01 `opensBasics` not asserted |
| DSK-01 | AC-015, SCN-008 | isolated Electron | Journey | install a file from the desktop window, replace, Remove; data kept; credential attached by the shell | handoff "Not run": file picker in Electron |
| DSK-02 | AC-015 "Docker node window" | isolated Electron + second node | Journey | a second test-owned node as the window's node; upload and listing there | time-boxed |
| UPG-01 | persisted data | built server on synthesized released data | Journey, merged into API-46-19 | see Persisted Data section | the durable case replaces the journey |
| REL-01 | AC-014, AC-012, SCN-007, RS-5/6 | devkit pack → repository scripts → node | Journey | `autobyteus-app pack` of `applications/brief-studio`, documented tar command, `check-listing`, `sign-listing` (throwaway key), serve assets exactly as `gh release upload` names them; node with override lists, installs; same package as a file; then the built-in source on a node without override = `UNREACHABLE` (HTTP 404 today) | residual 1 |
| EXT-01 | AC-010, REQ-012 | built node + dev extension catalog over loopback HTTPS | Durable (approach changed) | `tests/e2e/extensions/extension-signed-catalog.e2e.test.ts`: unreachable and unverifiable catalogs, a verified list with platform and contract markers, Install, Update, restart, checksum and `..` refusals with the messages the page shows, Remove | shared distribution code; the real published catalog's only Linux-arm64 extension (private-network) changes the machine's networking, so it is not installed here; the dev-catalog override (REQ-013) takes the same code path without side effects |
| FSB-01 | build parity | release job in a fresh clone | Journey | clone `--no-local` the commit, `pnpm install --frozen-lockfile`, job steps in order (`build-linux-arm64`) | web `package.json` and `generated/graphql.ts` changed |
| BASE-01 | FU-004, FU-005, FU-007 | environment failures | Existing Test | classify their cause (root, `chmod`, missing `sqlite3`…) and confirm identical on the base commit | residual 3 |
| DOC-01 | AC-014, REQ-015 | docs | Journey | read `docs/custom-application-development.md`, the repository README and `applications-repository/README.md` against the commands actually run | |
| GATE-01 | repository gates | licensing, secrets, hygiene | Existing Test | `check_licensing.py`, `check_secrets.sh`, `check_repository_artifact_hygiene.py` on the commit I produce | evidence and test code I add |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-46-10…19 | `autobyteus-server-ts/tests/e2e/applications/application-listing-lifecycle.e2e.test.ts` (new) with the shared harness in `tests/e2e/applications/helpers/listing-harness.ts` | real-node owner gate, data survival, restart, busy, refusals, offline, upload limit, two installs of one application, a registry as the released version wrote it: none exists against a real node |
| EXT-01 | `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` (new) | no extension test reaches the shared distribution code on a built node |
| BRW-01…04 | `autobyteus-web/tests/e2e/application-listing-probe.mjs` (cases added) | rendered paths the probe lacks |
| REL-01 | `tickets/in-progress/applications-catalog/probes/api-release-emulation.mjs` (a ticket probe, not repository coverage) | the release path of the applications repository, run once for this ticket; `applications-repository/tests/` already holds its durable checks |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| SRV-01 | `application-listing.e2e.test.ts` | import the shared harness instead of its own copy; header: the owner gate is also proved on a real node in the new file | pure move, no assertion changes |
| BRW-01 | `application-listing-probe.mjs` LST-01 | assert the off note's link opens Server Settings → Basics | recorded but unasserted today |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron (autobyteus-web), embedded server, isolated-app harness
- Testing guideline, README, or development instructions used: TESTING.md ("Desktop-shell behavior … an isolated desktop instance"), my recipe (memory), `autobyteus-web/scripts/isolated-app`
- Web-equivalent behavior: Settings → Applications rendering and flows (browser probe)
- Shell-specific or lifecycle behavior: the window's node requests carry the owner credential the shell attaches (upload route included); the file chooser; a window bound to a remote node
- Chosen validation approach and why it fits the project: the Linux AppImage-free `--from-worktree` isolated instance, as TESTING.md names; built from the fresh clone of FSB-01 when its build succeeds, otherwise from the worktree (recorded)
- Server/frontend setup when browser validation is used: probe-owned node + Nuxt dev + chromium (BRW)
- How the run avoids disturbing an already-running desktop application: own UID, own data root, own display (`Xvnc :187`), no use of `~/.autobyteus` or `:99`

## Live Environment And Fixture Plan

- Startup order and commands: server build → server E2E (one heavy run at a time) → browser probe → build for Electron → isolated instance → journeys; each case's progress row precedes its run
- Environment choices that materially affect the run: clean env for server suites; loopback only; `NODE_EXTRA_CA_CERTS` for the publisher; probe `--output-dir` fresh each run
- Health / readiness checks: harness readiness; probe's own; CDP endpoint
- Seed data / fixtures: above
- Test identities, authentication, permissions, or session state: owner credential (harness attaches), phone credential by real pairing, made-up bearer for "no credential"
- Requirement-linked journeys or scenarios: SCN-001…008
- DOM, screenshot, log, API, process, or other evidence to capture: probe `result.json` + screenshots; server test output; node log excerpts (`APPLICATIONS_LISTING_*`); registry/vault listing (ids only)
- Owned processes and temporary state to clean up: all servers, Nuxt, chromium, Electron, Xvnc, temp roots; `*/dist/` untracked folders already present are not mine

## Investigation Updates During Execution

- WEB-02 became `Reused` (IMP-22); UPG-01 merged into API-46-19; EXT-01 changed from the real published catalog to a built node with the dev-catalog override (reason in its row); API-46-18 and -19 added.
- `rawArchive` (a hand-made tar that can hold the entry names a tar tool refuses to write) moved from the lifecycle test into the shared harness so the extension test uses it too.
- REL-01 found one documentation mismatch, no defect: the documented command `tar -C dist/importable-package -czf <id>-<version>.tar.gz .` on real devkit output also packs `./README.md` at the package root, while `docs/custom-application-development.md` says the file "holds exactly one folder". The node and `check-listing` both accept it (REL-01a/b/e/f). Reported to delivery as a wording check (DOC-01).
- FSB-01 is triggered by the changed build inputs `autobyteus-web/generated/graphql.ts` and `autobyteus-web/package.json` (TESTING.md, Fresh-start build).

## Round 2: Delta, Reuse And Planned Cases

Delta since my round 1 (`git diff --name-only e00f3e9d9e HEAD -- . ':!tickets'`): web only: `ApplicationListingCard.vue` (an **Open** button on every installed card: enabled when the catalog holds the installed package's application and the card is not working; goes to `/applications/<encoded id>`), `ApplicationsManager.vue` (reads the application catalog when the section opens), `applicationStore.ts` (`packageId` moved from the detail fragment to the catalog fragment; `applicationIdOfPackage`), `ApplicationShell.vue` and `ApplicationSurface.vue` (read `application.packageId`), the two GraphQL fragments and the regenerated `generated/graphql.ts`, the en and zh-CN `applicationsSettings.card.open` strings, `docs/applications.md`, six web specs. `git diff --name-only 2dc8260453 HEAD -- autobyteus-server-ts/src autobyteus-server-ts/package.json` is empty: the server is unchanged, so every built-node case of round 1 (SRV-01, API-46-10…19, EXT-01, REL-01, KEY-01, MUT-01) still exercises the same code and is kept as it is.

| Case ID | Kind | Why / How |
| --- | --- | --- |
| BRW-01a | Rerun (the failing case) | the probe now also requires `application-open-<listingId>` to be enabled and clicks it: `/applications/<id>` and the setup page open (the implementation's `cr4-open-click-step.patch` merged into my probe, as the review advised; a disabled Open passes the old check) |
| BRW-05a | New (probe) | a fresh page load: the application catalog starts empty, the section reads it when it opens, and Open becomes enabled (the `ApplicationsManager` change) |
| BRW-05b | New (probe) | while the list cannot be reached the installed card (record-only) has an enabled Open (AC-006 "installed applications open normally") |
| BRW-05c | New (probe) | a listing that no longer holds the installed application: its card is rebuilt from the node's record and keeps Open and Remove (docs/applications.md says so) |
| ARCH-01 | New (existing test) | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture/web-generated-graphql-current.test.ts --no-watch` with `pnpm` shimmed: the committed generated types equal the server schema (CR-005's check; TESTING.md row) |
| WEB-01 | Reused: IMP-47 and FSB-01 | IMP-47 ran at `3c29decadd` (the code head); the fresh-start job runs the same typecheck gate on the repository head |
| WEB-02 | Rerun (touched specs) | the six touched specs (`ApplicationListingCard`, `ApplicationsManager`, `applicationStore`, `ApplicationShell`, `ApplicationSurface`, `ApplicationCard`) rerun by me; the whole web suite is Reused: IMP-41 (ran at `3cd635773a`; only `generated/graphql.ts` changed after it and no web source imports the six changed generated types) |
| FSB-01 | Rerun | `autobyteus-web/generated/graphql.ts` is a build input and changed again |
| DSK-01 | Rerun | on the rebuilt desktop: the file journey again, and Open on a listed install if a list can reach the embedded node (the launcher passes the caller's environment on; whether the embedded server's environment policy lets the listing override through is tried) |
| DSK-02 | Planned in round 1 | a second test-owned node (own publisher listing) as the desktop window's node: install from the list, Open, file install, credential attached by node origin |
| GATE-01 | Rerun | licensing, hygiene and the pattern scan on the new commits |
| TESTING.md | Update | the review's request: the "GraphQL operations" row names `codegen:check` / the architecture test, and the `pnpm` shim |
| DOC-01 | Rerun on the changed lines | `autobyteus-web/docs/applications.md`: the Open sentences against BRW-01a/05 |
| BASE-01, RU-01…09, EXT-01, REL-01, KEY-01, MUT-01, API-46-10…19, SRV-01 | Reused (round 1) | server and its tests unchanged (see the delta); BASE-01's three files are not touched by the delta |

### Round 2: Investigation Updates During Execution

- The embedded node's list cannot be given the listing override through the launcher in a way I could rely on (the built-in source is what the user's node uses, and its list is unreachable before OA-002); so Open on a listed install is proven in the desktop only through DSK-02's second node, and in a browser through BRW-01a/05. Not a deviation from the plan: the plan said "if".
- Added MOB-01 (the web guards and the mobile demo's operation coverage on the source): the delta changed strings in both languages and a fragment, and TESTING.md's GraphQL row asks for the demo coverage; the demo build itself is reused from IMP-44 because only generated types changed after it.
- DSK-02 needed a second node run by root (`probes/api-second-node.mjs`): the repository's test roots are the worktree's, which the unprivileged user cannot write. The probe is handed the node's address and owner credential in a mode-600 file the node deletes when it stops.
- DEC-010 (the same application from the list and from a file is two installs) governs what Remove does in a window that has installed both; my first DSK-02 attempt expected otherwise (my mistake, kept as evidence in `evidence/API-DSK-r2-run1-probe-defects/`).

## Round 3: The Merged State (After Delivery's Base Refresh And The DR-001 Fix)

Trigger: Code Reviewer CRR-008 (`Pass`, DR-001) asks for MUT-01, REL-01, DSK-01 and DSK-02 on the merged state, "as delivery planned". Ticket head `376a181b35` (= code of `65664eb1c3`: `git diff --name-only 65664eb1c3 376a181b35 -- . ':!tickets'` is empty); base merge `e1434a8883` (`origin/personal` `d05a365fff`, 412 incoming non-ticket files); the fix changes only `listing-harness.ts`, the browser probe, two docs, and my two probes (`api-release-emulation.mjs`, `api-second-node.mjs`: the three-line change to the base's `testRuntimeDatabase` API; they had only a syntax check, so REL-01 and DSK-02 are their first real run).

What the incoming change reaches of my cases (read from `git diff --name-only e389447f84 e1434a8883`):

- the whole server (`src/config/app-config.ts`, `server-settings-service.ts`: 38 server source files) and the shared test runtime (`test-support/live-e2e/test-runtime-bootstrap.mjs`: a built test node's database is `<runtimeRoot>/db/test.db`, no `DATABASE_URL`): every built-node case; the built `dist/` I used before the merge is stale, so it is rebuilt;
- `autobyteus-web/electron/*` (`nodeConnectService.ts`, `nodeRegistryTypes.ts`: `upsertNodeRegistry` now answers `{ snapshot, revocation? }`, `electronApplication.ts`, `main.ts`, the embedded server's environment `serverRuntimeEnv.ts`, `launchEnvironment.mjs`: the isolated launch passes only a baseline of the caller's environment, `e2eDataRootSafety.ts`: protected production paths) and `package.json` (1.5.15-beta.8): the desktop cases and the fresh-start build;
- the application devkit (engine, `cli`, `start`, `validate`, the starter template) and the SDK packages: the real devkit output that REL-01 packs;
- `pnpm-lock.yaml`, `scripts/**`, `.github/workflows/**`: build inputs, so FSB-01 runs again on the merged state.

| Case ID | Kind | Why / How |
| --- | --- | --- |
| FSB-01 | Rerun (build inputs changed on both sides) | the generated `build-linux-arm64` job in a fresh clone of `376a181b35`; its app is the one DSK-01/02 use |
| MUT-01 | Rerun (asked) | the three mutations of the built `dist/` (built from the merged source): the patterns must still exist in the merged `dist/` (`assert` in the script), and API-46-10 / API-46-13 through the changed harness must fail for each |
| REL-01 | Rerun (asked) | the real devkit output of the merged devkit: rebuild the SDK packages and the devkit `dist/`, pack brief-studio, then the published repository's own steps, the stand-in `gh`, the publisher and built nodes of the new bootstrap API |
| DSK-01 | Rerun (asked) | the rebuilt desktop of the merged state: the file journey, the credential attached to the uploads |
| DSK-02 | Rerun (asked; first real run of the second-node helper after the API change) | the second node and the window bound to it on the merged state |
| GATE-01 | Rerun (cheap) | licensing and artifact hygiene on the merged repository |
| API-46-10…19, SRV-01, EXT-01, EXT-02 | Reused: IMP-50, IMP-51, IMP-52, IMP-54 (at `65664eb1c3`, on a rebuilt `dist/`) | no non-ticket path changed since; the reviewer said not to rerun |
| BRW-01…05 | Reused: IMP-53 (13 of 13 at `65664eb1c3`), and DEL-19 (delivery, at the merge) | the probe file changed (the database settings removed) and its checks are unchanged; both runs pass all 13 |
| ARCH-01, ARCH-01b, MOB-01, WEB-01/02, RU-05 | Reused: DEL-05, DEL-06, DEL-17, DEL-18, DEL-03 (delivery, at `e1434a8883`, same code) | the delivery rerun plan ran them on the merged state |
| REL-01's neighbors RU-07, KEY-01 | Reused / rechecked | RU-07's check-listing against the node's code ran in DEL-11 (the own integration files); KEY-01 is a public-file comparison and is repeated in REL-01 and in the post-release check |

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A node verifying the real signed listing | no `listing` release before OA-002 (Ryan's word, at delivery); I must not create a release or touch the key | built-in key equals the published `listing-public-key.pem` (CRR-003 and IMP-37; I re-check); mechanism proven in REL-01 | No (delivery runs it after the release) | hand delivery the exact post-release check (script) |
| macOS/Windows desktop | machine is Linux | platform differences in the file chooser | No | Not Tested |
| Real Docker node container | no Docker here | the node-in-container is the same server; DSK-02 uses a second loopback node | No | Not Tested if DSK-02 is not run |
| Extensions Voice Input real transcription | macOS-only probe, 2 GB model | not this change (REQ-012 is install/update/catalog code) | No | `Not Tested` with EXT-01 as the Linux evidence |
| Signing/notarization steps of the desktop release | need the runner's secrets/OS | none for this change | No | Not Tested |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| **F-1 (candidate)**: requirements' "Required screens and states" lists card actions "Install / Update / Remove / **Open**" and SCN-001 ends "installed → Open/setup"; `ApplicationListingCard.vue` has no Open action (no `card.open` key in either locale) and the implementation handoff states "installed with Open"; `evidence/IMP-11-sr005-browser-probe/LST-03-installed.png` shows only Remove | to be classified after BRW-01: `Local Fix` (implementation), or `Requirement Gap` if the designer's intent was only "the application appears in Applications" | handoff line, requirements line 156, card source | decided by the failure-origin review |
| Hypothesis H-2: a file over 100 MiB in a real browser shows a fetch failure instead of the 413 reason | decided by BRW-02 | `applicationPackageFileClient.ts` maps fetch failure to `NODE_UNREACHABLE` | Implementation Engineer if confirmed |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added and updated; none removed)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: F-1 and H-2 are tested first-hand; all other findings are collected before the round's single result.
