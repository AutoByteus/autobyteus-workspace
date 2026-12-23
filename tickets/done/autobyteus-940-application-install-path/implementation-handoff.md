# Implementation Handoff — autobyteus-940 Install an application by one absolute path

## Upstream Artifact Package

Paths are in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-940-application-install-path/tickets/in-progress/autobyteus-940-application-install-path/` unless absolute.

- Upstream review applicability and handoff-rule result: independent architecture review was selected (Medium / High) and passed, ARCH-REV-002 on SR-004, score 10, no open findings.
- Requirements doc: `requirements-doc.md` (baseline SR-002, approved by Ryan)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md` (SR-004)
- Supplemental task artifacts: `evidence/contract-prototype.patch` (a sketch, not used as code), `evidence/contract-prototype-output.txt`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: N/A

## Current Implementation Summary

"Install from file or folder" takes one absolute path on the window's node, of an application folder or of a `.tar.gz` / `.tgz` file.

- **Node.** `importApplicationPackage` takes `source` as a path, with two optional answers, `acceptUncheckedFile` and `replace`. A new path check (`application-import-path.ts`) says whether a folder or a package file is there, or refuses with the reason; it opens the folder or file last, so an unreadable one is refused before anything is asked. A folder is linked in place as before. A file is not read until the owner accepted it as unchecked, and replacing an installed application needs `replace`.
- **Removed.** `POST /rest/application-package-files`, its web client, the file button, this dialog's Browse…, and the REST `status` branch of `isOwnerRefusal` that only that client reached.
- **Web.** One field that names the node; the node's two questions take its place; a refusal shows under the field, which keeps the path. The store returns a question as the result of the import, not as an error.
- **Docs.** The module, node-access, web and custom-application documents, the glossary, the two devkit READMEs, `DESIGN.md` line 150 and one `TEST-CATALOG.md` folder line.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

Branch `codex/autobyteus-940-application-install-path` in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-940-application-install-path`, base `959f3da568` (`origin/personal`), nothing pushed. Code commits: `0b04a77a55` (server, web, tests), `53f9462f62` (docs), `1a1db621d4` (test catalog), `ad6101fc44` (icon bundle).

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one server command, one dialog and its store, one removed route and client, within existing owners. High stays: a contract between the web app and the node changed, a route is gone, and the consent to install unchecked code is now the node's answer. The escalation trigger did not happen: no stored record changed, and the devkit's call (`sourceKind`, `source`) works as before.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

`S` = `autobyteus-server-ts`, `W` = `autobyteus-web`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | A `.tar.gz` by path installs after the warning | dialog → `applicationPackagesStore.importApplicationPackage` → GraphQL → `ApplicationPackageCommandService.importApplicationPackage` → `resolveApplicationImportPath` → `APPLICATION_FILE_NOT_CHECKED` → with `acceptUncheckedFile`, read and `installPackageFile` | Done; `FILE` record with the file's name, the file left where it was (unit, e2e API-46-08, probe P08) |
| UC-002 | Second version by path asks Replace; data and settings kept | the same path → `APPLICATION_ALREADY_INSTALLED` with `application { packageId, name }` → `replace: true` → the in-place update | Done (unit, API-46-08, probe P08 "Replaced") |
| UC-003 | A wrong path keeps the dialog open with its reason | the path check (rows 1 to 6), `validateApplicationPackageRoot` for a folder, the installer for a broken file | Done; one unit case per row |
| UC-004 | A folder installs in place, Reload later | the path check → `importFolderPackage` → linked in place | Unchanged behavior; only the folder refusal's words are new (probe P09, API-46-15) |
| UC-005 | File button, Browse… and upload are gone | route, client, dialog parts removed | Done |
| UC-006 | Reinstall of a file install opens at the path field | card → `ApplicationInstallDialog` with `reinstallPackageId` → focus on the field | Done (web specs) |
| UC-007 | The devkit imports a folder through the same mutation | missing answers are `false`; a folder ignores both | Unchanged; the devkit's code is not touched. `autobyteus-app dev` itself was not run |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`
- REQ-008 (beta release) is delivery's, after the merge. No stable release.

## Key Files Or Areas

- `S/src/application-packages/services/application-import-path.ts` (new; kept here, not in `utils/`, which would close a module cycle)
- `S/src/application-packages/services/application-package-command-service.ts`
- `S/src/application-packages/application-package-error.ts`, `S/src/api/graphql/application-package-refusals.ts`, `S/src/api/graphql/types/application-packages.ts`
- `W/components/applications/ApplicationInstallDialog.vue`, `W/stores/applicationPackagesStore.ts`, `W/utils/ownerRefusal.ts`
- Removed: `S/src/api/rest/application-package-files.ts`, `W/services/applications/applicationPackageFileClient.ts`

## Important Assumptions

- The name kept on the `FILE` record and shown in the warning is the last part of the path as given; for a link, the link's name.
- `APPLICATION_ALREADY_INSTALLED` without `application` (the listing's installs) is an ordinary error for the store.
- On a Windows node the app's node runs in Linux, so the field takes its Linux path; a `C:\…` path is refused as not absolute. Ryan was told the Windows consequence and chose removal (DEC-001).

## Known Risks

- A file on the user's own computer must first be on the node's machine (DEC-001).
- The file is read after consent, twice when a replace is asked.
- The path is read with the node's rights; only the owner may call the mutation.
- A question reaches the client as a GraphQL error, so the Apollo error link also records it in `uiErrorStore`. That panel shows only with `SHOW_DEBUG_ERROR_PANEL=true`; users do not see it.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: feature, with the removal of the path it replaces
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the command service already owned both installs; the change only moved the choice between them behind one path check.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (also `closeInstallDialog`, an unused helper in the listing probe)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`
- Notes: non-empty lines after the change: command service 322, path check 53, dialog 177, packages store 144. `build-studio-server.ts` stays at 473 (one line changed). The dialog's delta is above 220 (+90 / −174): a rewrite that makes the file smaller, so no split.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence: a file installed by path writes the existing `FILE` record (`fileName`, `rootPath`); e2e API-46-12 and API-46-19 (registry fields unchanged, a released version's registry read as it is)
- Migration implementation: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No new dependency.
- The worktree holds untracked build output, written by the builds and not committed: `dist/` under `applications/brief-studio/` and the four `autobyteus-application-*` packages (SDK contracts, frontend SDK, backend SDK, devkit).
- Full check logs stay on this machine in `/tmp/940-logs/`, named by check ID; the committed files are excerpts.

## Test Impact Plan

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | Installing an application: command service, path check, refusals, packages store, listing e2e, listing probe | — |
| `app-pages` | The Applications page's install dialog, its page prop, the upload client and the upload route's test | — |
| `node-access` | A route is removed; route permission table test; `ownerRefusal.ts` loses its REST branch | 3 (behavior removed) |
| `workspaces` | `nativeFolderConsumers.spec.ts` lists this dialog's Browse… | 3 (behavior removed) |
| `others` | Always | — |

Cross-cutting kinds checked: 3 (behavior removed: route, file button, Browse…, refusal field) applies. 5 (shared GraphQL types): `ImportApplicationPackageInput` only gains optional fields and only the import mutation reads it; its users are the dialog, the devkit and e2e folder imports, which keep sending today's shape. 7 (shared test infrastructure): `listing-harness.ts` changes only its file-install helper; its callers are the two listing e2e files.

Unaffected areas: the groups not picked, gathered under one reason each.

- No code, contract or stored data they read changes (no run, agent, team, memory, runtime, project or migration code is touched): every other group.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `application-package-files`, `registerApplicationPackageFileRoutes`, `uploadFile` | `git grep` over tests and `test-support/` | route test; `node-route-permissions.test.ts`; `listing-harness.ts` and both `application-listing*.e2e.test.ts` |
| `installPackageFile`, `InstalledPackageFile`, `applicationName` (error field) | `grep -rn` in server tests | `application-package-command-service-archive.test.ts`, route test |
| `validateApplicationPackageRoot` messages | `git grep` for its four old messages | none assert them |
| `installFile`, `applicationPackageFileClient`, `ApplicationPackageFileError`, `application-file-*` / `application-folder-*` test IDs, `applicationsPage.file.*` / `.folder.*` keys | `grep -rn` over `autobyteus-web` | dialog spec, `applicationPackagesStore.spec.ts`, client spec, `applications-recovery.spec.ts`, `nativeFolderConsumers.spec.ts`, `application-listing-probe.mjs` P08/P09 |
| `isOwnerRefusal` `status` branch | `grep -rn isOwnerRefusal` | `ownerRefusal.spec.ts` |
| Owner: `registerRestRoutes` loses `applicationPackages` | `grep -rn registerRestRoutes` in tests | none |

Coverage decisions: the picked groups' tests and the search's hits. A new test goes into its group's folder.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `S/tests/unit/application-packages/application-import-path.test.ts` | app-catalog | Add | REQ-003, AC-004 | One case per row of the path check, and an unreadable folder |
| `S/tests/unit/application-packages/application-package-command-service-archive.test.ts` | app-catalog | Needs Update | AC-001, AC-002 | `installPackageFile` becomes private: drive it through `importApplicationPackage` (consent, replace, busy, folder) |
| `S/tests/unit/application-packages/application-package-command-service.test.ts` | app-catalog | Needs Update only if it fails | UC-004 | Folder branch, mocks the registry; same input |
| `S/tests/unit/api/graphql/types/app-catalog/application-packages-resolver.test.ts` | app-catalog | Needs Update | AC-001, AC-002 | Two new fields and the `application` extension |
| `S/tests/unit/application-packages/application-listing-service.test.ts` | app-catalog | Needs Update (added during implementation) | — | `APPLICATION_ALREADY_INSTALLED` and its neighbours lose the name argument the search missed; the typecheck gate found it |
| `S/tests/unit/api/rest/app-pages/application-package-files-route.test.ts` | app-pages | Stale / Remove | AC-008 | The route is removed |
| `S/tests/unit/node-access/node-route-permissions.test.ts` | node-access | Needs Update | AC-008 | Drop the removed route's row |
| `S/tests/e2e/applications/helpers/listing-harness.ts` and `application-listing.e2e.test.ts`, `application-listing-lifecycle.e2e.test.ts` | app-catalog | Replace (file cases) | AC-001, AC-002, AC-004, AC-006, AC-008 | Files installed by path; over-100 MiB file at a path; phone refusal of a file import; route gone |
| `W/components/applications/__tests__/ApplicationInstallDialog.spec.ts` | app-pages | Replace | AC-001, AC-002, AC-004, AC-007, AC-008 | New dialog |
| `W/stores/__tests__/app-catalog/applicationPackagesStore.spec.ts` | app-catalog | Needs Update | AC-001, AC-002 | Import returns an outcome; `installFile` goes |
| `W/services/applications/__tests__/applicationPackageFileClient.spec.ts` | app-pages | Stale / Remove | AC-008 | Client removed |
| `W/pages/__tests__/app-pages/applications-recovery.spec.ts` | app-pages | Needs Update | AC-007 | Reinstall focuses the path field |
| `W/components/folderPicker/__tests__/workspaces/nativeFolderConsumers.spec.ts` | workspaces | Needs Update | AC-008 | Its row for this dialog goes |
| `W/utils/__tests__/node-access/ownerRefusal.spec.ts` | node-access | Needs Update | — | The REST cases go |
| `W/tests/e2e/app-catalog/application-listing-probe.mjs` P08, P09 | app-catalog | Needs Update | AC-001..AC-004, AC-008 | Type the path; assert no file button and no Browse… |
| `S/tests/e2e/**` suites that import a folder through the mutation | several | Still Valid | UC-004, UC-007 | Same required fields, same folder branch |

| `W/scripts/__tests__/build-release/buildIconBundle.spec.ts` | not picked | Still Valid (added during implementation) | — | The phone icon bundle was rebuilt: the removed file button's icon left it |

The plan also grew by `TEST-CATALOG.md`: the `app-pages` folder line `autobyteus-web/services/applications/` went with the folder.

- Selected to run: IMP-01 to IMP-15 (see Checks Run).

## Checks Run

Evidence is in `evidence/implementation/`, named by check ID. `env` = macOS 25.6 arm64, `env -i` with PATH, HOME (empty, temporary), TMPDIR and COREPACK_HOME; Node 22.23.1.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | `1a1db621d4` | env | server `src`, `tests` | all | Pass | `IMP-01-server-typecheck.txt` | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)` |
| IMP-02 | `pnpm -C autobyteus-web typecheck` | `1a1db621d4` | env | web app, Electron, build scripts, specs | all | Pass | `IMP-02-web-typecheck.txt` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-03 | `pnpm -C autobyteus-web codegen:check` | `1a1db621d4` | env | server schema, `generated/graphql.ts` | AC-001 | Pass | `IMP-03-codegen-check.txt` | `exit 0` |
| IMP-04 | web guards, localization audit, `icons:check`; `buildIconBundle.spec.ts` | `ad6101fc44` | env | web sources, icon bundle | AC-008 | Pass | `IMP-04-web-guards.txt` | `[icons] the bundle is current.`; 3 tests passed. On `1a1db621d4` `icons:check` failed (the removed button's icon was still bundled); fixed by `ad6101fc44` |
| IMP-05 | `web-nuxt` and `web-electron` files of the picked groups | `1a1db621d4` | env | web specs of the five groups | AC-001, AC-002, AC-004, AC-007, AC-008 | Pass | `IMP-05-web-specs.txt` | `Tests 576 passed (576)` (76 files); `Tests 27 passed (27)` |
| IMP-06 | `server-unit` and `scripts-node` files of the picked groups | `1a1db621d4` | env | server unit tests, module-cycle, tracked-import and generated-types checks | AC-001, AC-002, AC-004, AC-008 | Pass | `IMP-06-server-unit.txt` | `Test Files 107 passed (107)`, `Tests 803 passed (803)`; `# pass 116`, `# fail 0` |
| IMP-07 | `pnpm -C autobyteus-server-ts build` | `ad6101fc44` | env | the built server of IMP-08 to IMP-10 | — | Pass | `IMP-07-server-build.txt` | `exit 0` |
| IMP-08 | both listing e2e files; `phone-list-surface` and `application-owner-actions-and-link-trust` e2e | `ad6101fc44` | env, built server | the mutation on a real node: file and folder installs, refusals, phone gate | AC-001 to AC-004, AC-006, AC-008 | Pass | `IMP-08-e2e.txt` | `Tests 19 passed (19)`; `Tests 10 passed (10)` |
| IMP-09 | `test:integration:prepare`, then the picked groups' integration files | `ad6101fc44` | env | package reinstall, node access | — | Pass | `IMP-09-integration.txt` | `Test Files 8 passed (8)`, `Tests 58 passed (58)` |
| IMP-10 | `pnpm -C autobyteus-web test:e2e:application-listing` | `ad6101fc44` | env, built server, Nuxt dev, headless Chrome | dialog, store, mutation, path check | AC-001 to AC-004, AC-008 | Pass | `IMP-10-listing-probe.json.txt`, `IMP-10-P08-*.png`, `IMP-10-P09-bad-path.png`, `IMP-10-P13-zh-cn-install.png` | `"result": "Pass"`, `"productFindings": []`, `"unexpectedBrowserErrors": []` |
| IMP-11 | `check:test-catalog`, licensing, artifact hygiene, `git diff --check` | `ad6101fc44` | env | tracked files | — | Pass, one note | `IMP-11-repo-checks.txt` | catalog `OK`, `Licensing is consistent.`, `hygiene check passed`. `git diff --check` exits 2 only on the designer's `evidence/contract-prototype.patch` (blank context lines of a patch); no other file |
| IMP-12 | `pnpm check:module-cycles --ticket` | `ad6101fc44` | env | import graph | — | Pass | `IMP-12-module-cycles.txt` | `no new reciprocal folder pair (exit 0)`, `review: no finding` |
| IMP-13 | Fresh start: the `verify` job of `release-application-sdk.yml` from a fresh clone | `ad6101fc44` | env, pnpm 10.28.2 | the SDK packages and the devkit template | — | Pass | `IMP-13-fresh-sdk.txt` | every `== STEP` with `== exit 0`; publish only as `--dry-run` |
| IMP-14 | Fresh start: unsigned macOS ARM64 desktop job from a fresh clone | `ad6101fc44` | env, pnpm 10.28.2 | frozen install, typecheck, packaging, Prisma, terminal runtime | — | Pass | `IMP-14-fresh-desktop.txt` | `building target=DMG arch=arm64`; `[terminal-runtime] ok: node-pty spawn probe`; `exit 0` |
| IMP-15 | Rendered pass with a throwaway copy of the probe (deleted after): 390x800, long paths, Tab and Enter, the other path reasons | `ad6101fc44` | as IMP-10 | dialog layout, focus, the node's reasons | AC-004 | Pass | `IMP-15-narrow-keyboard-pass.txt`, `IMP-15-*.png` | `"overflowX": 0`; `"order": ["Close", "application-file-cancel", "application-file-install"]` |

- Base merged this round: `No`
- Also tried: with the path check's open step removed and the file read moved before consent, two unit tests fail; with the dialog's refocus removed, three dialog specs fail. Sources restored both times.
- Not run, and why:
  - **AC-005** (a node in a Linux container, the file only there): left to API/E2E. Use a throwaway container built from this branch, never one of Ryan's nodes.
  - The packaged desktop app's window, and the dialog in a connected node's window (the probe uses headless Chrome as the node's own window).
  - `autobyteus-app dev` against a node of this branch (UC-007): the devkit's code is unchanged.
  - The whole server and web suites, the other web probes and the other folder-import e2e suites: they send the same two fields into the same folder branch.
  - Signing, notarization, Windows and Linux desktop builds, the Server Docker release (no `docker/**` or workflow change).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the Applications page's "Install from file or folder" dialog; Reinstall on a file install's card.
- References: `design-spec.md` "The Dialog"; requirements UC-001 to UC-006. No separate UI specification.
- Reviewed for consistency: the former dialog (same shell, buttons, warning and Replace panels) and the Skills Sources dialog it follows.
- Surface used: the listing probe (built server, Nuxt dev server, headless Chrome), as `TESTING.md` names for this page.
- Inspected: the empty field with Install disabled; warning; Cancel back to the path; Replace; refusals for a missing path, a relative path, a wrong ending, an unreadable file, a folder without `applications/` and a broken archive; installed and replaced marks; 1280x1000 and 390x800; keyboard Enter, Tab and Esc; focus after a question and after a refusal; zh-CN of the field view.
- Found and handled: a browser drops focus from a disabled field, which would stop Esc and leave the person outside the field after a refusal. The dialog returns focus to the field after a refusal and to itself when a question takes the field's place. No visual defect seen in the rendered pass.
- Limitations: Reinstall and the busy spinner are covered by web specs only, not seen in a browser; zh-CN warning, Replace and refusal states were not rendered (their keys are unchanged, and the node's reasons are English as before). After a question, the re-created field shows the start of a long path while the caret is at its end; typing scrolls to it, as any browser field does.

## Downstream Coverage Hints / Suggested Scenarios

- AC-005: a window on a throwaway Linux container node installs a file and a folder that exist only in the container, and the label names that node. This is the case the change exists for on another machine.
- AC-008: the dialog in a connected node's window names that node and has no file button and no Browse….
- UC-007: `autobyteus-app dev` imports and reloads a folder against a node of this branch; the published devkit sends neither new field.
- Note for AC-004 in a container: if the node runs as root it may read everything, so the "not allowed to read" reason cannot be produced there.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes: independent group pick, coverage investigation and execution, including AC-005. It follows code review.
