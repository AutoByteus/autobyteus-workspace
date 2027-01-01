# Implementation Handoff · autobyteus-162 · application-folder-reinstall

## Upstream Artifact Package

All in `tickets/in-progress/application-folder-reinstall/`.

- Upstream review applicability and handoff-rule result: architecture review passed (ARCH-REV-002, 10, no open finding), under Ryan's standing rule that every design is reviewed. The same rule asks for an independent code review after implementation.
- Requirements doc: `requirements-doc.md` (Approved, SR-001). Line 7 now names the evidence as E1–E13, as asked; nothing else changed.
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001 to SR-003)
- Design spec: `design-spec.md`
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01` to `SD-05`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report (IR-003): `release-deployment-report.md` and `delivery-revision-record.md` (DR-001, `Local Fix`), `evidence/DEL-01-trial-merge.log`

## Current Implementation Summary

Installing a folder that is already installed now asks "Replace …?" and, agreed, takes that package from its folder again under the same identity. Reload of a package folder that is gone or cannot be read is refused before anything is stopped. Remove works without the folder and also forgets the applications the node only has stored. The container suite runs in a container.

**IR-003 (delivery DR-001): `origin/personal` `02fd3a1d79` is merged.** Three things to know:

- The one conflict (the `commitAndRecover` call in the transition service) keeps both sides: `oldUnlistedApplicationIds` and the base's `recoverPreviouslyInactive`.
- The base's terminal install (`installOrReloadFolder`, autobyteus-1028) called `importFolderPackage`, which this branch had replaced. It now asks the registry **by folder** (`findRegistryEntryByRootPath`) whether the folder is installed: an installed one is reloaded without a question, any other goes through `installFolder(path, false)`. It does not use `installFolder(…, true)`, which validates first and would change autobyteus-1028 AC-018 and AC-023.
- Asking by folder, not by the ID built from the path, differs only for a folder that a list or file install keeps: that package is now reloaded (1028 REQ-011, "reload it when that folder is installed already"). By ID it would have been refused as already installed. A root set only by `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` takes its ID from its path, so both questions find it. AutoByteus's own package folder is still refused.

Commits on `codex/application-folder-reinstall`, on top of `e45450d061` (not pushed):

| Commit | What |
| --- | --- |
| `ad3d86e312` | The Test Impact Plan, before any code |
| `1a57177326` | `evidence/SD-01-trial.diff`, applied unchanged. Outside `tickets/` the tree equals your `trial-162-local` |
| `b55fc6459c` | **Beyond SD-01:** dead code in touched files (below) |
| `1be30567c7` | The design's "Docs" list, and E1–E13 |
| `c9f1a8447d` | **Beyond SD-01:** one more unused `export` (the package list's query fragment) |
| `7dc482e741` | **Beyond SD-01:** a long path in the card's refusal wraps inside its box (one class in `ApplicationCard.vue`) |
| `52eb9d7ce4` | **IR-002, CR-001:** `generated/graphql.ts` regenerated for the smaller fragment |
| `2a28f4c8a8` | **IR-003:** merge of `origin/personal` `02fd3a1d79`, with the conflict resolved, the terminal path adapted and the base test's stand-in updated |
| `a3a70e7606` | **IR-003:** two unit cases for the terminal path, one for Replace recovering, one integration step, two sentences in the server's module doc |
| the others | This handoff, the revision record and the evidence (IR-003's are the commits above `a3a70e7606`) |

**From IR-001: `b55fc6459c`, `c9f1a8447d` and `7dc482e741`; they were not in the design or its review.** The first two remove what nothing reads, found by `unused-scan` and a search of the repository:

- the transition plan's `oldApplicationIds` and `addedApplicationIds` (built, never read);
- the web package list's `applicationCount` and `isPlatformOwned`: asked for by the web's own query fragment and interface (and so in the generated types), read by nothing in the web app. The server's GraphQL type still offers both;
- `export` on five types and one query fragment no other file imports.

The third was found by looking at the page: the Reload refusal now puts a folder path on the card, and it ran past the red box (`IMP-24-reload-path-overflows.png`, after: `IMP-26-reload-path-wraps.png`).

- Implementation cycle: `Rework` (IR-003, after delivery DR-001)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: SR-001 to SR-003
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: DR-001
- Triggering finding IDs: DR-001 blockers 1 and 2 (`release-deployment-report.md`)

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section / evidence reference: design-spec.md, "Classification"; design-review-report.md, "Routing Classification Review"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: no stored shape, no new contract field, no new module, the same owners. One new dependency edge inside an existing cyclic group, as the design states; cycle totals are unchanged. The removal in `b55fc6459c` takes away fields with no reader.
- Selected route: independent code review, then API/E2E, by Ryan's standing rule (as IR-001). The team's rule for a delivery-requested `Local Fix` of this size would go straight to API/E2E; IR-003 holds a source change no reviewer has seen.
- Lightweight implementation self-review completed for the direct route (IR-003): `Completed`. The merge adds no new contract, stored shape, owner or dependency edge; `installOrReloadFolder` is the only source line of this ticket's that the merge changed beyond the conflict.
- New design impact or escalation trigger: `None`. The folder check did not move into the catalog scan, and the identity of a folder install is unchanged.

## Reviewed Behavior Implementation Trace

S = `autobyteus-server-ts/src`, W = `autobyteus-web`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Install again asks, then replaces | `W/components/applications/ApplicationInstallDialog.vue` → `W/stores/applicationPackagesStore.ts` → `S/application-packages/services/application-package-command-service.ts` `installFolder` (`findRegistryEntryByRootPath` → question, or `reload(installed)`) | ALL-162-01; rendered check below |
| UC-002 | A broken folder is refused, the install stays | `installFolder`: `validatePackageRoot` before busy | ALL-162-01; rendered check |
| UC-003 | Reload of a gone folder changes nothing | `S/application-orchestration/services/application-catalog-transition-service.ts` (kind `reload`) → `application-bundle-service.ts` `requirePackageFolder` → `application-import-path.ts` `requireApplicationPackageFolder` | ALL-162-02; rendered check |
| UC-004 | The same for one application's reload: 409 | `reloadAndReenter` → `requirePackageFolder`; `S/api/rest/application-route-error.ts` | ALL-162-02, API-31 |
| UC-005 | Remove without the folder forgets all | transition `remove`: no folder check; `storedApplicationIdsOf(packageId)` added to the unlisted ones | ALL-162-02, API-31 |
| UC-006 | An application taken out is gone | unchanged plan rule (`goneApplicationIds`) | API-31 |
| UC-007 | Other installs as before | `installFolder` import path; `rootAdded` guards its rollback | Picked groups' suites |
| autobyteus-1028 UC-014, UC-018 (preserved, on the merged tree) | `autobyteus-app install` installs, or reloads without a question; a build AutoByteus cannot use comes back as `problem`, a corrected one recovers | local control socket → `LocalApplicationInstall` → `installOrReloadFolder` (`findRegistryEntryByRootPath` → `reloadApplicationPackage`, else `installFolder`) → `packageProblem` | `local-application-install.integration.test.ts` on a real node |
| UC-003 on the terminal path | A rebuilt folder with no `applications/` is refused by name; the application and its data stay | the same, refused at `requirePackageFolder`; the answer is `error: REFUSED` with the reason | new step in that integration test |
| UC-008 | The container suite runs in a container | `autobyteus-server-ts/tests/fixtures/outside-container-node.mjs`, preloaded by the suite | 4 of 4; no production code |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Server: `application-packages/` (command service, import path, registry service, error, types), `application-orchestration/` (transition service and plan), `application-bundles/services/application-bundle-service.ts`, `api/rest/application-route-error.ts`
- Web: `ApplicationInstallDialog.vue`, `ApplicationCard.vue`, `applicationPackagesStore.ts`, `graphql/applicationPackages.ts`, `generated/graphql.ts`, `localization/messages/{en,zh-CN}/applicationsPage.ts`
- Docs: `GLOSSARY.md`, server modules `applications.md`, `application_listing.md`, `application_orchestration.md`, `application_backend_api_gateway.md`, `autobyteus-web/docs/applications.md`, `docs/custom-application-development.md`

## Important Assumptions

- A standalone host's fixed registry entry has a `packageRootPath` that holds `applications/`, so the new check passes there (read in the code).

## Known Risks

- The Replace question says "Its data and settings are kept." An application that the folder no longer holds still loses its keys, as with Reload (autobyteus-39). The design's reviewer named this too.
- A transition whose rollback also fails still shows only "transition and rollback failed" (FU-001, E3).
- **A change of behaviour where the two tickets meet:** on the base, `install:app` over a build that left no `applications/` was a reload that found no applications (and so forgot them and their keys). It is now refused (REQ-004).
- Replace now recovers a blocked application too, because it shares `reload` with Reload (autobyteus-1028 DEC-013: every reload brings a corrected application back; this ticket's DEC-003: Replace is a reload).
- FU-005 (a package Reload left a quarantined application quarantined): the base's option is on that reload now, and the base's integration test shows a package Reload recovering a blocked application. FU-005's own way in (a failed transition) was not reproduced. FU-004 re-read on the merged tree: unchanged (the readiness file only renamed a field).
- The base changed the Applications page (it reads the lists again on focus). This ticket's web code is unchanged by the merge; what was seen in a browser before is listed under IMP-44 and "Reused".
- A restore that fails once at node start can still mark a conversation `ORPHANED` (FU-003, E13). I did not run `application-update-reaches-agents.e2e.test.ts` (its SD-04 result is reused), so I have nothing new on it.
- Windows and macOS were not tried: the unreadable-folder reasons come from the file system.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: a fix of three faults in existing owners
- Reviewed root-cause classification: the owners of the install and reload paths were never asked whether the folder is installed or readable (E1, E2, E10)
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (`b55fc6459c`, `c9f1a8447d`, `52eb9d7ce4`; SD-01 had already removed `resolveUiAsset`'s unread `relativePath`)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes` (no source file taken over 500 lines; the largest delta is far under 220)
- Notes: the scan's other leads are wire or stored shapes that are passed whole (the refusal's `application`, the registry upsert inputs and `updatedAt`, the web's GraphQL input and question types), values read through `.vue` files or an interface the scan does not follow (`getApplicationOwnedTeamSourceById`, `recoverPreviouslyInactive`, the store), or test stand-ins shaped like the product's types. The scan reads no `.vue` file; those uses were checked by search.

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: requirements-doc.md, "Data Continuity"
- Implementation follows the approved decision: `Yes`. `registry.json`, the settings key and the vault entries keep their shape; the change keeps entries that were deleted before.
- Migration: none

## Environment Or Dependency Notes

- Linux aarch64 container, Node v22.23.5, checks under `env -i` with an empty HOME. No real provider was called; no user node or user data was touched.

## Test Impact Plan

Written before the change. S = `autobyteus-server-ts`, W = `autobyteus-web`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | Folder install, Replace, Reload refusal, removal: command service, registry, bundle service | 3 |
| `app-runtime` | Catalog transition service and plan; `POST …/backend/reload` and the shared REST error mapping | 1 (the transition now requires `listApplicationIds` and `requirePackageFolder`), 3 (200 → 409) |
| `app-config` | Removal of a gone folder takes keys (API-31); the transition's secret integration suite | 1, 3 |
| `app-pages` | Install dialog text and name; `resolveUiAsset` loses `relativePath` | 3 |
| `extensions` | The container suite gets a preload | — |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked.

- No changed name, contract or owner reaches their tests (search below): every other group of `TEST-CATALOG.md`.

Search: `git grep -lE '<names>' -- '*.test.ts' '*.spec.ts' '*.test.mjs' S/tests test-support W/tests` (ticket folders are not test files).

| Name Or Owner | Tests Found outside the picked groups |
| --- | --- |
| `new ApplicationCatalogTransitionService(`, `new ApplicationPackageCommandService(`, `new ApplicationBundleService(` | None |
| `removeApplicationPackage`, `runPackageTransition` | `search-memory-owners.e2e.test.ts` (`memory`), `phone-list-surface.e2e.test.ts` (`node-access`), `application-memory-folders-*.e2e.test.ts` (`migrations`, need a released build) |
| `reloadApplicationPackage`, `backend/reload`, `reloadAndReenter` | `phone-list-surface.e2e.test.ts`, `node-route-permissions.test.ts` (route list), `application-devkit.test.mjs` (its own fake node) |
| "not an application package", `APPLICATION_ALREADY_INSTALLED`, `APPLICATION_PACKAGE_REFUSED`, `replaceText` | None |
| `resolveUiAsset`, `oldInvalidApplicationIds`, `removedApplicationIds`, `getCatalogSnapshot(<arg>)`, `findRegistryEntryBy*`, `sendApplicationRouteError` | None |
| Removed later as dead: the plan's `oldApplicationIds`, `addedApplicationIds`; the web list's `applicationCount`, `isPlatformOwned` | The two specs above; no other test reads them on these types (server and agent-package types with the same names are unchanged) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `ALL-162-01`, `ALL-162-02` (lifecycle E2E) | `app-catalog` | Add | AC-001, AC-002, AC-004 to AC-006, AC-008 | No case installed a folder twice or moved one |
| Unit cases of the folder install and of `requireApplicationPackageFolder` | `app-catalog` | Add | REQ-001 to REQ-004, AC-007 | Same |
| Three transition-service cases | `app-runtime` | Add | REQ-004, REQ-005 | Same |
| Install-dialog case | `app-pages` | Add | AC-003 | Same |
| `API-31` | `app-config` | Needs Update | AC-008 | Its last part asserted the deletion of keys on Reload (DEC-005) |
| Stand-ins that lack the new methods or still pass removed fields | `app-catalog`, `app-runtime`, `app-config`, `app-pages` | Needs Update | — | Required inputs |
| Container suite | `extensions` | Needs Update | AC-009 | Preload `tests/fixtures/outside-container-node.mjs` |
| `ApplicationCard.spec.ts`, `applicationPackagesStore.spec.ts` | `app-pages`, `app-catalog` | Needs Update | — | Their package fixtures carried `applicationCount` and `isPlatformOwned`, removed as dead (added while implementing) |
| All other tests of the picked groups and the search's hits | the groups above | Still Valid | UC-007 | Behaviour is unchanged |
| IR-003: the base's command-service unit test (stand-in) and its `local-application-install` integration test (one step) | `app-catalog` | Needs Update | autobyteus-1028 AC-018, AC-023; REQ-004 | The registry is asked by folder; a folder without `applications/` is refused |
| IR-003: three cases in the command-service archive unit file | `app-catalog` | Add | autobyteus-1028 REQ-011, DEC-013 | Nothing covered where the two tickets meet |

- Selected to run: the server files of `app-catalog`, `app-runtime`, `app-config`, `app-pages` and `others`, the container suite, the search's server hits, and the web specs of the same groups.

### Group Evaluation

No test file was added or moved by this ticket, so it changed no group's file list (IR-003 adds cases and a step to existing files; the counts below are the IR-001 ones, before the merge). `tests/fixtures/outside-container-node.mjs` is new; it is a preload, not a test file.

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `app-catalog` | 21 → 21 | Still one feature | New cases are about installing, replacing, reloading and removing a package |
| `app-runtime` | 119 → 119 | Still one feature | New cases are the catalog transition's |
| `app-config` | 16 → 16 | Still one feature | API-31 still asks what happens to an application's saved keys |
| `app-pages` | 88 → 88 | Still one feature | One dialog case; two files changed only in their stand-ins |
| `extensions` | 37 → 37 | Still one feature | The container suite's own preload |

## Checks Run

All under `env -i`, empty HOME, Linux aarch64, Node v22.23.5, uid 0 unless noted, one heavy job at a time, `--maxWorkers=2`. Evidence in `evidence/`. S = `autobyteus-server-ts`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | test catalog, licensing, artifact hygiene, secrets, web boundary, localization boundary and literals | `1a57177326` | the whole change | — | Pass | `IMP-01-*.log` | each `# exit 0`; repeated in IMP-27 |
| IMP-02, 15 | `pnpm check:module-cycles --ticket` | `1a57177326`, `1be30567c7` | S source | AC-010 | Pass | `IMP-02-cycles.log`, `IMP-15-cycles.log` | `depth 1 75; depth 2 217; depth 3 248`, `new reciprocal folder pairs: 0` |
| IMP-03, 13 | `pnpm -C autobyteus-server-ts typecheck` | `1a57177326`, `1be30567c7` | S source and tests | AC-010 | Pass | `IMP-03-*`, `IMP-13-*` | `production errors: 0; test-file errors: 711 in 242 files` (baseline) |
| IMP-04, 14, 20 | `pnpm -C autobyteus-web typecheck` | `1a57177326`, `1be30567c7`, `c9f1a8447d` | web source and tests | AC-010 | Pass | `IMP-04-*`, `IMP-14-*`, `IMP-20-*` | `production errors: 0; test-file errors: 84 in 34 files` (baseline). `7dc482e741` adds a static class only |
| IMP-05, 06, 16 | server build; integration prerequisites | `1a57177326`, `1be30567c7` | built server | — | Pass | `IMP-05-*`, `IMP-06-*`, `IMP-16-*` | `# exit 0` |
| IMP-07 | 192 server files: the picked groups' unit and integration, their E2E outside `tests/e2e/applications`, the lifecycle suite, the configuration suite, the container suite, the search's hits | `1a57177326` | S | AC-001, 002, 004–009 | Pass | `IMP-07-server-suites.log` | `191 passed \| 1 skipped (192)`, `1355 passed \| 6 skipped`; `ALL-162-01`, `ALL-162-02`, `API-31`, `EAA-01`–`04` |
| IMP-08 | web specs of the same groups; electron | `1a57177326` | web | AC-003 | Pass | `IMP-08-*.log` | `505 passed`, `5 passed` |
| IMP-09 | conversation order, native input history, `others` scripts and `autobyteus-ts` files | `1a57177326` | `others` | — | Pass | `IMP-09-*.log` | `85 passed`, `2 passed`, `# pass 116`, `4 passed` |
| IMP-10, 19 | unused-name check; `unused-scan` over changed source and tests | `1a57177326`, `1be30567c7` | changed files | — | Pass (leads ruled above) | `IMP-10-*`, `IMP-19-*` | unused names: none in touched files |
| IMP-11 | `RUN_AGY_FAILURE_E2E=1` with the fake CLI: `tests/e2e/runtime/memory/search-memory-owners.e2e.test.ts` | `1a57177326` | removal of a package | — | Pass | `IMP-11-*.log` | `3 passed` (skipped in IMP-07 without the gate) |
| IMP-12 | `application-import-path.test.ts` as a user who is not root (`setpriv`, `getuid` replaced) | `1a57177326` | `application-import-path.ts` | AC-007 | Pass | `IMP-12-*.log` | `12 passed`; 3 of them skip as root |
| IMP-17 | `tests/unit/application-{orchestration,bundles,packages}`, `tests/integration/application-configuration`, the lifecycle suite | `1be30567c7` | what `b55fc6459c` reaches | AC-001, 002, 004–006, 008 | Pass | `IMP-17-server-reached.log` | `573 passed \| 3 skipped` (the three of IMP-12) |
| IMP-18, 21 | web specs `components/applications`, `stores/__tests__/app-catalog`, `app-pages`; then `app-catalog` again | `1be30567c7`, `c9f1a8447d` | web store and query | AC-003 | Pass | `IMP-18-*`, `IMP-21-*` | `325 passed`, `18 passed` |
| IMP-22 | `pnpm -C autobyteus-web test:e2e:application-listing` (built server, nuxt dev, Chromium) | `c9f1a8447d` | page, dialog, packages | AC-003, UC-007 | Pass | `IMP-22-*.log` | `Pass: …/result.json` |
| IMP-23 | `pnpm -C autobyteus-web test:e2e:application-name-language` | `c9f1a8447d` | page, Replace question | UC-007 | Pass | `IMP-23-*.log` | `Pass NL-01` … `NL-15`, among them `NL-09` |
| IMP-25 | web specs `components/applications` | `7dc482e741` | `ApplicationCard.vue` | — | Pass | `IMP-25-*.log` | `264 passed` |
| IMP-26 | temporary probe made from the listing probe (deleted after the run, not committed): the states below | `7dc482e741` | dialog, card | AC-001–AC-006 as seen on the page | Pass | `IMP-26-*` | `IMP-26-recorded-texts.json`; six screenshots (`IMP-26-*.png`, `IMP-24-*.png`) |
| IMP-27 | the gates of IMP-01 and IMP-02 again, after the documents and evidence | `9f186ad211` | the whole branch | AC-010 | Pass | `IMP-27-*.log` | each `# exit 0`; `secret gate: PASS`; `new reciprocal folder pairs: 0` |
| IMP-28 | `pnpm -C autobyteus-web codegen:local` | `7dc482e741` + review documents | server schema, web operations | CR-001 | Pass | `IMP-28-*.log` | seven lines differ in `generated/graphql.ts` |
| IMP-29 | all of `tests/architecture` (several read web sources) | `52eb9d7ce4` | generated types, web components, boundaries | CR-001 | Pass | `IMP-29-*.log` | `20 passed (20)`, with `web-generated-graphql-current` and `application-framework-boundaries` |
| IMP-30, 31 | both typechecks | `52eb9d7ce4` | web and server source and tests | AC-010 | Pass | `IMP-30-*`, `IMP-31-*` | `84 in 34 files`, `711 in 242 files` (baselines), production 0 |
| IMP-32 | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts` | `52eb9d7ce4` | the iOS demo's operation coverage | — | Pass | `IMP-32-*.log` | `10 passed` |
| IMP-33 | `autobyteus-ios/scripts/prepare-demo-web.sh --build` (output removed afterwards) | `52eb9d7ce4` | the demo build | — | Pass | `IMP-33-demo-build.log` | `The demo answers all 285 compiled operations` |
| IMP-34 | test catalog, licensing, artifact hygiene, secrets, module cycles | `52eb9d7ce4` | the whole branch | AC-010 | Pass | `IMP-34-*.log` | each `# exit 0`; `secret gate: PASS`; `new reciprocal folder pairs: 0` |
| IMP-35 | `pnpm check:contract-dist` | `a3a70e7606` | the three contract packages | — | Pass | `IMP-35-contract-dist.log` | `tracked dist/ of 3 contract packages matches their source` |
| IMP-36 | `pnpm -C autobyteus-web codegen:check` (builds the server) | `a3a70e7606` | server schema, web operations, built server | CR-001 | Pass | `IMP-36-codegen-check-and-server-build.log` | `generated/graphql.ts is current` |
| IMP-37 | web `prepare:shared-types`, `nuxt prepare` | `a3a70e7606` | prerequisites | — | Pass | `IMP-37-web-nuxt-prepare.log` | `# exit 0` |
| IMP-38 | server typecheck (`node ./scripts/typecheck.mjs` in S) | `a3a70e7606` | server source and tests | AC-010 | Pass | `IMP-38-server-typecheck.log` | `production errors: 0; test-file errors: 711 in 242 files` (baseline) |
| IMP-39 | web typecheck (the same script in `autobyteus-web`) | `a3a70e7606` | web source and tests | AC-010 | Pass | `IMP-39-web-typecheck.log` | `production errors: 0; test-file errors: 84 in 34 files` (baseline) |
| IMP-40 | test catalog, licensing, artifact hygiene, Secret Gate, web boundary, localization boundary and literals, `pnpm check:module-cycles` (integrated, against `origin/personal`) | `a3a70e7606` | the merged tree | AC-010 | Pass | `IMP-40-gate-*.log` | each `# exit 0`; `secret gate: PASS`; `3837 test files in 83 groups`; `new reciprocal folder pairs: 0` (`depth 1 75; depth 2 217; depth 3 248`) |
| IMP-41 | S vitest, `--testTimeout=120000`: `tests/unit/application-{orchestration,packages}`, `local-control-socket`, the local-install and transition-secrets integration tests, the listing-lifecycle, configuration and container E2E suites, `application-framework-boundaries` | `a3a70e7606` | rerun plan groups 2 to 4, and the container suite | AC-001, 002, 004–006, 008, 009; 1028 AC-018, AC-023 | Pass | `IMP-41-server-tests.log` | `Test Files  52 passed (52)`, `Tests  547 passed \| 3 skipped (550)` (the three unreadable-folder cases of IMP-12 skip as root) |
| IMP-42 | `node --test tests/local-application-install.test.mjs` in `autobyteus-application-devkit` | `a3a70e7606` | the tool's side of the local install | 1028 UC-014, UC-018 | Pass | `IMP-42-devkit-local-install.log` | `# pass 3`, `# fail 0` |
| IMP-43 | web specs `components/applications`, `applicationsPageStore.spec.ts`, `applicationPackagesStore.spec.ts` | `a3a70e7606` | Applications page and stores | AC-003, UC-007 | Pass | `IMP-43-web-specs.log` | `Test Files  30 passed (30)`, `Tests  288 passed (288)` |
| IMP-44 | temporary browser probe of this ticket's states on the merged page (built server, `nuxt dev`, Chromium); deleted after the run, not committed | `a3a70e7606` | dialog, card, the base's changed page | AC-001–AC-006 as seen on the page | Pass | `IMP-44-folder-reinstall.log`, `IMP-44-recorded-texts.json`, `IMP-44-*.png` | `Replace Folder Probe? Folder Probe is already installed.`; the refusal wraps inside the red box (`IMP-44-reload-gone-on-merged-page.png`); `Replaced` and Open (`IMP-44-replaced-on-merged-page.png`) |
| IMP-45 | `unused-scan` over the 15 changed source and 16 changed test files; `tsc --noUnusedLocals` on S source | `a3a70e7606` | this ticket's changed files | — | Pass (on this ticket's added lines, source leads only in generated `graphql.ts`; test leads are stand-ins taken whole) | `IMP-45-unused-scan-*.log` | no unused name in a touched source file |
| IMP-46 | artifact hygiene, Secret Gate, test catalog again, after the IR-003 documents and evidence | `b2c45e1b2c` | the whole branch | AC-010 | Pass | `IMP-46-gate-*.log` | each `# exit 0`; `scanning 22 commit(s)`, `secret gate: PASS` |

- IR-001 missed a gate: IMP-07 ran the generated-types test before `b55fc6459c` changed the fragment, and no later rerun included it, so it failed on the head handed to review (CR-001). IMP-29 and IMP-32 to IMP-33 are the checks `TESTING.md` names for a changed fragment.
- Base merged in IR-001 and IR-002: `No`. In IR-003: `Yes`, the rerun plan below. After that merge `origin/personal` moved 20 commits more (`1f362658e1`: phone composer fold, a beta version bump); not merged. No file is shared with this ticket and a trial merge is clean.
- Reused in IR-001, not rerun: SD-04 round 2 for the other 23 files under `tests/e2e/applications` (same source as `1a57177326`; `b55fc6459c` removes only values with no reader, which the typecheck confirms). SD-03 for the failures on the old source (the base source is unchanged since). SD-05 for the injected faults.
- Not run in IR-001 and IR-002, and why: `application-agent-conversation-claude-background-task` (real Claude, `RUN_CLAUDE_E2E`) and `…-codex-failure` (real Codex provider and network, `RUN_CODEX_E2E`); computers live (Docker); the released-build upgrade suites `application-memory-folders-*`; web probes other than the three above; Windows and macOS.

### Rerun plan after the merge (IR-003)

Merged commit: `a3a70e7606` (merge `2a28f4c8a8`, `origin/personal` `02fd3a1d79`, merge base `9e355bd872`). Validated before it: `df63240059` (API-REV-001). `pnpm install --frozen-lockfile` and `test:integration:prepare` first.

| Group | Rerun | Result |
| --- | --- | --- |
| 1. Cheap whole-tree gates | both typechecks, `codegen:check`, `check:contract-dist`, licensing, hygiene, test catalog, module cycles, Secret Gate, boundary checks (IMP-35 to IMP-40) | Pass |
| 2. Files resolved or adapted by hand | transition-service and both command-service unit files, the local-install unit and integration tests, `local-control-socket` (IMP-41) | Pass |
| 3. This ticket's tests on code the base changed | listing-lifecycle and configuration E2E, transition-secrets integration, the transition-plan and journal-recovery units (IMP-41) | Pass |
| 4. Base tests on code this ticket changed | devkit `local-application-install`, `application-framework-boundaries`, `applicationsPageStore.spec.ts` (IMP-41 to IMP-43) | Pass |
| Beyond the delivery list | the rest of the orchestration and package units, the container suite, the ticket's web specs, a browser look at the merged page, unused names (IMP-41, 43 to 45) | Pass |

- Mutation check of the new cases (source restored afterwards): asking by the path-built ID fails 1, no platform-owned exclusion fails 1, no `recoverPreviouslyInactive` fails 2.
- Stands, not reached by the merge: electron, conversation-order, native-input-history, `others` scripts, the iOS demo checks, `search-memory-owners`.
- Still not run: real Claude and Codex suites; computers live (Docker); the released-build upgrade suites; the listing and name-language web probes on the merged tree (IMP-22, 23 stand on the earlier one); Windows and macOS.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: Applications page, "Install from file or folder" dialog (Replace question for a folder); the card's refusal after Reload
- Approved references: requirements-doc.md UC-001 to UC-003, AC-003, DEC-002
- Existing design system and adjacent surfaces reviewed: the dialog's Replace question for a file, and its error box, which wraps with `min-w-0 break-words`
- Testing guideline / rendered surface used: `TESTING.md` web probes: the built server, `nuxt dev`, system Chromium driven by playwright-core
- States inspected, by looking at each: the question (not running; running, with the stop sentence, also at 760 px); Cancel back to the field with its path; "Replaced" on the card; a broken folder refused in the dialog; Reload of a moved folder on the card and again with the folder back; a folder with two applications ("Replace my-apps?", both cards "Replaced"); the question in zh-CN. At the question the focus is on the dialog.
- IR-003, on the merged page (IMP-44): the Replace question (also zh-CN), the refusals for a broken and a missing folder, Reload of a moved folder, and "Replaced". Nothing to correct.
- Issue found and corrected: the long path overflowed the card's red box (fixed in `7dc482e741`)
- Limitations: keyboard-only operation was not walked beyond focus staying in the dialog; the server's refusal texts are English in every language, as before

## Downstream Coverage Hints / Suggested Scenarios

- AC-003 in a browser: the question for a folder install, as above. I saw it, but it is yours to verify.
- AC-007 on a built server as a user who is not root: `chmod 000` on the package folder's `applications/`, then Reload. A user can lose read access to a folder; my check is at unit level only.
- Replace while the application runs with a conversation open: its agents stop, and the conversation continues after entering again. This is what an owner does after rebuilding.
- IR-003: `autobyteus-app install` over a folder that the Applications page installed, and the reverse; a rebuilt folder with no `applications/` through the tool (refused by name, data kept); Replace of a blocked application with a corrected build.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it: independent group pick, coverage and pass/fail. Nothing above is API/E2E sign-off.
