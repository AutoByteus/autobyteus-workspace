# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected and passed (ARCH-REV-003 of SR-003); implementation follows.
- Requirements doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/requirements-doc.md`
- Investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/investigation-notes.md`
- Solution revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/solution-revision-record.md`
- Design spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/design-spec.md`
- Supplemental task artifacts: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/probes/` (both list-load probes are now tests, see Coverage decisions), `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/evidence/translations-contract-probe.txt`
- Design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/design-review-report.md`
- Architecture review revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `code-review-report.md`, `code-review-revision-record.md` (CRR-001, same folder)

## Current Implementation Summary

`application.json` may carry `translations` (name, description or both, by language tag). One parser in the contracts package decides what is valid; the devkit's `validate` and `pack` and the node use it, and `release` copies the object into the listing entry. The node sends it, or `null`, on both application lists. The web's application store keeps the node's records to itself and returns shown applications, computed from the records and AutoByteus's language, so every screen that reads the store follows the language at once. Records that kept a name (runs, folders, computers, agents, teams, secrets) are shown through `applicationStore.nameOf`. An application's page still starts with the manifest's own name. The window reads the list once the node sent its first running list, and again when a running or shown application is missing from it.

- Implementation cycle: `Rework` (`Local Fix`)
- Implementation revision record: `implementation-revision-record.md` (same folder)
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001`, `CR-002`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, "Task size", "Architectural risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: a new key in the public package contract and a new GraphQL field, as designed; nothing is stored. IR-002 only removes code: two GraphQL fields of `Application` that no client in the repository asked for except the web's own query, which asked and never used them.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Declare the texts; a wrong declaration is refused, naming language and field; `release` keeps them | `application-sdk-contracts/src/application-translations.ts` ← `devkit/src/validation/application-root-validator.ts`, `server/src/application-bundles/utils/application-manifest.ts`; `devkit/src/release/listing-entry.ts` | IMP-01, IMP-02 |
| UC-002 | Every Applications screen shows the texts; lists in the order of the shown names | Bundle → `api/graphql/types/application.ts` → `stores/applicationStore.ts` (`applicationTextOf`) → screens unchanged; order: store, `applicationsPageStore.ts`, `pages/applications/index.vue`, `VaultOtherSecretsTab.vue`, `agentDefinitionOriginGroups.ts` | IMP-05, IMP-07 |
| UC-003 | A switch changes all names at once; an open application page stays | The store's lists are computed from `localizationRuntime.resolvedLocale` | IMP-07: same page load, text kept, no request for the page or the list |
| UC-004 | Records that kept a name show the shown one, without visiting Applications | `applicationStore.nameOf` in the run notice, run-list folder, computer row, restart question, agent and team owners, Key Vault → Others; `namesOfInstall` in the replace question; list read in `ApplicationFullModeHost.vue` | IMP-05 (every place), IMP-07 (all but the two computer places) |
| UC-005 | Search by shown and by manifest name | `AgentList.vue`, `AgentTeamList.vue` | IMP-05, IMP-07 |
| UC-006 | A refused application's translated name; the manifest's when its translations are wrong | `readApplicationManifestTexts` → diagnostic → `UnavailableApplication.translations` → store | IMP-02, IMP-05, IMP-07 |
| UC-007 | The phone's Applications screens | They read the same store; no phone code changed | IMP-05 only: component test with the real store (AC-008 accepts it), no rendered phone |
| UC-008 | Without translations nothing changes | `translations` is `null`; texts fall back | IMP-02, IMP-05, IMP-07 (Plain Probe) |
| UC-009 | The page's start data keeps the manifest's name | `ApplicationSurface.vue` uses `manifestName` of the detail record | IMP-05, IMP-07 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-application-sdk-contracts/src/application-translations.ts`: the one rule for valid translations.
- `autobyteus-web/stores/applicationStore.ts`: records inside, shown applications and `nameOf` outside.
- `autobyteus-web/components/applications/fullMode/ApplicationFullModeHost.vue`: the one watch that loads the list.
- `autobyteus-web/utils/{definitionOwnership,catalog/agentDefinitionOriginGroups}.ts`: `nameOf` and the locale come from the callers.
- `docs/custom-application-development.md`, "Name and description in other languages": the developer's document.

## Important Assumptions

- AutoByteus's Chinese is `zh-CN`, exactly; `zh` and `zh-Hans` pass the check and are not shown (design, documented).
- An older window or phone cannot read an application's details from a newer node, whose `Application` no longer has `writable` and `bundleResources`; an older node already could not answer a newer window (DESIGN.md rule 9: both run the same version).
- An older AutoByteus refuses a package with the key; the developer document says so and names no version, because no release has it yet.

## Known Risks

- A place that names an application and was missed would stay in the manifest's language. I searched the web for every use of a recorded application name (`ownerApplicationName`, `application.name`, `owner.application`, `namesOfInstall`) and found none beyond the designed ones.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: `Refactor Needed Now`, local (one text function for listed and installed applications)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `applicationListingTextOf` moved and became `applicationTextOf`; the replace question uses `namesOfInstall`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`. IR-001: `readApplicationManifestName`, `applicationListingTextOf`, `ApplicationListingTranslations`, the catalog entry's unread `__typename`. IR-002: the four items of CR-001, and three more that the same search found in the touched files: `applicationStore.applicationIdOfPackage` (only its spec called it), `applicationsPageStore.opened` (written, never read), and the bundle provider's constructor, which took and ignored arguments. How I searched: every store and provider member and every export of the touched files for a reader outside tests; then both compilers with `--noUnusedLocals --noUnusedParameters` (web 94 and server 230 reports elsewhere, none in a touched file)
- Dead code found elsewhere, added to `follow-ups.md`: None (`follow-ups.md` has FU-001, fixed English words in an owner line)
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (largest touched: the server's `file-application-bundle-provider.ts`, 453 non-empty lines)
- Notes: `test-support/applicationCatalogFixture.ts` is new: it fills the real store through the node's mocked answer, as the design asks of tests.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result: nothing is stored
- Migration implementation and focused checks: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Build the contracts package before server or web tests, and the frontend SDK before the rendered check. The SDK packages' `dist` is not ignored by git: never commit it.
- A fresh worktree also needs `npx nuxt prepare` in `autobyteus-web` and one `pnpm -C autobyteus-server-ts typecheck` (it generates the Prisma client).
- The specs' global `$t` is a stand-in without parameters; a spec that checks a name shown through `$t` needs the real `localizationRuntime.translate` (see `applicationShownNames.spec.ts`).

## Test Impact Plan

Written before the first code change; `team-org-definitions` was corrected from `teams` (the catalog's group of the Agent Teams page) and the search and decisions filled in with the implementation.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-sdks` | The manifest key, its parser, `validate`, `pack`, `release` | — |
| `app-catalog` | The node reads the key and a refused application's texts; the text function shared with the listing card | — |
| `app-pages` | The store, the Applications page, full mode, run notice, install dialog, surface, GraphQL field | Kind 5, shared GraphQL types |
| `app-config` | Probes that might answer `ListApplications` themselves | Kind 5 |
| `app-runtime` | Tests that build an `ApplicationBundle` or a manifest | Kind 1 |
| `agent-definitions` | Owner's name, groups and search on the Agents page | — |
| `team-org-definitions` | Owner's name and search on the Agent Teams page | — |
| `computers` | A computer's owner, the restart dialog | — |
| `secrets` | Key Vault → Others | — |
| `run-list` | The run list's application folder | Kind 5 |
| `phone` | The phone's Applications screens read the store | Kind 5 |
| `web-shell` | The sidebar strip reads the store | — |
| `agent-packages` | `agentPackagesStore.spec.ts` mocks the application store (found by the search) | — |
| `others` | Always; holds the check that `generated/graphql.ts` is current | — |

Unaffected areas:

- No code of theirs names an application or reads the application list: runtimes, streaming, orgs, projects, memory, extensions, voice, nodes, desktop shell, native phone wrappers.
- They read a run's recorded application, which is unchanged: `run-history`, `conversation-view`.

Search (`git grep -lP <name>` over `*.test.ts`, `*.spec.ts`, `*.mjs`):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `applicationListingTextOf`, `ApplicationListingTranslations` | `git grep -lP applicationListingTextOf` | `types/__tests__/app-catalog/applicationListing.spec.ts` (moved) |
| `readApplicationManifestName` | `git grep -lP readApplicationManifestName` | None (tested through the provider) |
| `formatApplicationOwnershipName/Label`, `buildAgentDefinitionOriginSections` | `git grep -lP "formatApplicationOwnership\|buildAgentDefinitionOriginSections"` | `agentDefinitionOriginGroups.spec.ts`; the components that use them |
| `applicationStore` (its state is computed now) | `git grep -lP stores/applicationStore` | 23 web specs; four assigned its lists: `applicationStore`, `ApplicationInstallDialog`, `applications-recovery` (changed) and `applicationsPageStore` (a mock, stays) |
| `ApplicationBundle`, the refused application's diagnostic (new required field) | `git grep -lP "ApplicationBundle\b"`; server typecheck | Three `application-backend` integration tests, `application-availability-service.test.ts` |
| Answers to `ListApplications`, `GetApplicationById` | `git grep -nP "listApplications\|ListApplications"` over `tests`, `demo`, `scripts` | The probes and phone cases only query a real node; none answers the query itself. `demo/graphql/unreachable-operations.json` names the operations: unchanged |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `autobyteus-application-sdk-contracts/tests/application-translations.test.mjs` | `app-sdks` | `Add` | AC-001, AC-002 | The parser's accepted and refused forms |
| `autobyteus-application-devkit/tests/application-devkit.test.mjs` | `app-sdks` | `Needs Update` | AC-001, AC-002 | `validate` and `pack` accept and refuse |
| `autobyteus-application-devkit/tests/application-release.test.mjs` | `app-sdks` | `Needs Update` | AC-009 | The entry with translations; the existing equality case shows no key without |
| `autobyteus-server-ts/tests/unit/application-bundles/file-application-bundle-provider.test.ts` | `app-catalog` | `Needs Update` | AC-001, AC-002, AC-007 | Reads, refuses, and reads a refused application's texts |
| `autobyteus-server-ts/tests/unit/application-bundles/application-bundle-service-unavailable.test.ts` | `app-catalog` | `Needs Update` | AC-007 | The diagnostic's translations reach the list |
| `autobyteus-server-ts/tests/unit/api/graphql/types/app-pages/application-resolver-translations.test.ts` | `app-pages` | `Add` | AC-001 | The field, or `null`, on the list and by id |
| `autobyteus-server-ts/tests/unit/api/graphql/types/app-pages/application-resolver-unavailable.test.ts` | `app-pages` | `Needs Update` | AC-007 | The refused application's field |
| `application-configuration-worker.integration.test.ts`, `application-worker-message-channel.integration.test.ts`, `application-worker-stack-report.integration.test.ts`, `application-availability-service.test.ts` | `app-runtime` | `Needs Update` | — | Their fixtures build the changed types |
| `autobyteus-web/utils/application/__tests__/applicationText.spec.ts` | `app-pages` | `Replace` (moved from `types/__tests__/app-catalog/applicationListing.spec.ts`) | AC-003 | The text function moved; two cases added |
| `autobyteus-web/stores/__tests__/app-pages/applicationStore.spec.ts` | `app-pages` | `Needs Update` | AC-003, AC-004, AC-005, AC-010 | Fills the store through the node's answer; language, order, `nameOf`, `manifestName` |
| `autobyteus-web/stores/__tests__/app-pages/applicationsPageStore.spec.ts` | `app-pages` | `Needs Update` | — | The mocked runtime needs a language for the order |
| `autobyteus-web/pages/__tests__/app-pages/applications-language.spec.ts` | `app-pages` | `Add` | AC-003, AC-004, AC-007 | The page's cards, runnable and refused, through a switch |
| `autobyteus-web/pages/__tests__/app-pages/applications-recovery.spec.ts` | `app-pages` | `Needs Update` | — | Fills the store through the node's answer |
| `autobyteus-web/components/applications/__tests__/applicationShownNames.spec.ts` | `app-pages` | `Add` | AC-005, AC-007 | Eight places with a recorded name: shown, refused, removed, switched |
| `autobyteus-web/components/applications/__tests__/ApplicationInstallDialog.spec.ts` | `app-pages` | `Needs Update` | AC-005 | The replace question |
| `autobyteus-web/components/applications/__tests__/ApplicationSurface.spec.ts` | `app-pages` | `Needs Update` | AC-010 | Shown name `示例应用`; the page gets `Sample App` |
| `autobyteus-web/components/applications/__tests__/applicationRunOwnership.spec.ts` | `app-pages` | `Needs Update` | — | Its mocked store needs `nameOf` |
| `autobyteus-web/components/applications/fullMode/__tests__/ApplicationFullModeHost.catalogLoad.spec.ts` | `app-pages` | `Add` | AC-005, AC-012 | The three cases of `list-load-probe` and the four of `review-failed-read-probe` (their first is the same), and the read with nothing running |
| `autobyteus-web/utils/catalog/__tests__/agent-definitions/agentDefinitionOriginGroups.spec.ts` | `agent-definitions` | `Needs Update` | AC-003, AC-005 | Labels and order in the language; keys unchanged |
| `autobyteus-web/components/agents/__tests__/AgentList.spec.ts` | `agent-definitions` | `Needs Update` | AC-005, AC-006 | Group label; search by either name |
| `autobyteus-web/components/agentTeams/__tests__/AgentTeamList.spec.ts` | `team-org-definitions` | `Needs Update` | AC-006 | Search by either name |
| `autobyteus-web/components/settings/__tests__/secrets/KeyVault.spec.ts` | `secrets` | `Needs Update` | AC-003, AC-005 | Names, order, first choice, detail; the write is unchanged |
| `autobyteus-web/components/workspace/history/__tests__/WorkspaceHistoryWorkspaceSection.spec.ts` | `run-list` | `Needs Update` | AC-005 | Folder name and initials |
| `autobyteus-web/components/mobile/applications/__tests__/mobileApplicationsLanguage.spec.ts` | `phone` | `Add` | AC-008 | The phone's list, and an application's header and busy line, with the real store |
| `autobyteus-web/test-support/applicationCatalogFixture.ts` | — (helper) | `Add` | — | The node's answers in one place |
| The other specs of the picked groups' folders named in IMP-02 and IMP-05 | — | `Still Valid` | AC-001 (UC-008) | They run unchanged and pass |
| `ApplicationFullModeHost.spec.ts`, `EngineRestartDialog.spec.ts`, `AgentCard`, `AgentDetail`, `AgentTeamCard` specs | — | `Still Valid` | — | Behavior without translations |

- Selected to run: IMP-01 to IMP-09 (round 2: IMP-02 to IMP-08)

### Round 2 (IR-002: CR-001, CR-002)

Removal only: `clearError`, `applicationDetails` in the store's return, `applicationIdOfPackage`, `writable` and `bundleResources` on the detail path, `listBundles`, the provider's constructor that took and ignored arguments. Picked groups: `app-pages`, `app-catalog`, `app-runtime`, `phone`, `team-org-definitions` (they read the store or the provider) and `others` (the generated file). No test file is added, moved or removed, so the Group Evaluation below stands. Search: `git grep -nP` for each removed name and for `new FileApplicationBundleProvider(` over the whole repository.

| Test Path Or Case | Group | Decision | Reason |
| --- | --- | --- | --- |
| `applicationStore.spec.ts` | `app-pages` | `Needs Update` | Reads the detail record by `getApplicationById`; the case of `applicationIdOfPackage` goes with it (nothing in the product called it); the IDs of CR-002 |
| `ApplicationSurface.spec.ts`, `test-support/applicationCatalogFixture.ts` | `app-pages` | `Needs Update` | The detail record's shape |
| `applicationShownNames.spec.ts`, `ApplicationFullModeHost.catalogLoad.spec.ts`, `applications-language.spec.ts` | `app-pages` | `Needs Update` | The IDs of CR-002, comments only |
| `file-application-bundle-provider.test.ts` | `app-catalog` | `Needs Update` | Reads `getCatalogSnapshot(...).applications` |
| `application-team-start-admission.test.ts` | `team-org-definitions` | `Needs Update` | The same |
| `brief-studio-agent-tool-mcp.integration.test.ts`, `brief-studio-imported-package.integration.test.ts` | `app-runtime` | `Needs Update` | Construct the provider without the ignored arguments |
| `web-generated-graphql-current.test.ts` | `others` | `Still Valid` | The committed `generated/graphql.ts` equals the schema and the queries |

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `app-sdks` | 42 → 43 | Still one feature | The contracts and tools an application is built with |
| `app-catalog` | 22 → 21 | Still one feature; one file moved out, its folder line removed | The text function serves installed applications too and lives in `utils/application/`, a folder of `app-pages` |
| `app-pages` | 84 → 89 | Still one feature | How an application is shown and used; the language of its name belongs there |
| `app-runtime` | 116 → 116 | Still one feature | Fixtures only |
| `agent-definitions` | 55 → 55 | Still one feature | One case added in two files |
| `team-org-definitions` | unchanged | Still one feature | One case added |
| `secrets` | 26 → 26 | Still one feature | One case added |
| `run-list` | 57 → 57 | Still one feature | One case extended |
| `phone` | 108 → 109 | Still one feature | The language of its Applications screens |

## Checks Run

macOS arm64, Node v22.23.1, pnpm 10.28. This table is round 1 (IR-001: `0dbf7a05df`, and `86cc9c0b53`, which adds one web spec case). **Round 2 below replaces every row it lists**; IMP-01 and IMP-09 stand. The builds the checks need were made before them in this worktree and are removed now; IMP-09 builds everything from a clean clone.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-application-sdk-contracts test`; `pnpm -C autobyteus-application-devkit test` | `0dbf7a05df` | As above | The two packages | AC-001, AC-002, AC-009 | Pass | `evidence/IMP-01-sdk-packages.txt` | `# pass 32`, `# pass 129`, `# fail 0` twice |
| IMP-02 | Server unit and integration files of the picked groups, and `tests/architecture/others` (exact commands in the file) | `0dbf7a05df` | As above | `application-bundles`, `application-packages`, `api/graphql/types/application.ts`, committed `generated/graphql.ts` | AC-001, AC-002, AC-007 | Pass | `evidence/IMP-02-server-tests.txt` | Unit: 89 files; integration: `Tests  11 passed (11)` |
| IMP-03 | `pnpm -C autobyteus-server-ts typecheck` | `0dbf7a05df` | As above | Server | — | Pass | `evidence/IMP-03-04-typechecks.txt` | `production errors: 0; test-file errors: 712 in 242 files (baseline 712 in 242 files)` |
| IMP-04 | `pnpm -C autobyteus-web typecheck` | `0dbf7a05df`, `86cc9c0b53` | As above | Web | — | Pass | `evidence/IMP-03-04-typechecks.txt` | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-05 | `pnpm test:nuxt` over the picked groups' web folders (exact command in the file) | `0dbf7a05df`; `components/mobile/applications` again on `86cc9c0b53` | As above | Web store, utilities, components, pages | AC-003 to AC-008, AC-010, AC-012 | Pass | `evidence/IMP-05-web-specs.txt` | `Test Files  234 passed (234)`, `Tests  2017 passed (2017)`; the rerun `Tests  33 passed (33)` |
| IMP-06 | Test catalog, contract dist, module cycles, web boundary, localization boundary and literals, icons, licensing, artifact hygiene | `0dbf7a05df` | As above | Whole repository | — | Pass | `evidence/IMP-06-gates.txt` | Every `exit 0`. In the first excerpt `check:module-cycles` ended with 2 because the devkit tests had left `.tmp-tests/`; without that folder the second excerpt says `no new reciprocal folder pair (exit 0)` |
| IMP-07 | `node evidence/IMP-07-rendered-check.mjs --output-dir=<new folder>`: a built node with its own data, seven invented applications, the real web app in Chromium | `0dbf7a05df` | Headless Chromium, 1440x900 | Manifest to screen | AC-003 to AC-007, AC-010, AC-012 | Pass | `evidence/IMP-07-rendered-result.txt`, `evidence/IMP-07-AC-*.png` | `"result": "Pass"`; under `switch`: `sameLoad` true twice, `before` equal to `after`; `"pageStartName": "Garden Planner"` |
| IMP-08 | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts` | `0dbf7a05df` | As above | The phone demo's operation coverage | — | Pass | `evidence/IMP-08-demo-operations.txt` | `Tests  10 passed (10)` |
| IMP-09 | Fresh-start build from a clean clone: frozen install, the four SDK packages built and tested, `application-sdk:verify`, `verify-packed`, the macOS arm64 desktop build, the phone demo build | `0dbf7a05df` | A new folder and `HOME` | The build inputs this change touches | — | Pass | `evidence/IMP-09-fresh-build.txt` | Every step `exit 0`; `The demo answers all 285 compiled operations` |

### Round 2 (IR-002), on `fa5ab5dd72`

`cbdb48faef` after it changes one sentence of a server document. The files are in `evidence/`.

| Check ID | What Ran | Result | Evidence File | Look For |
| --- | --- | --- | --- | --- |
| IMP-02 | The same server unit folders and `collaboration-definition-admission`; after `test:integration:prepare`, all of `tests/integration/application-backend` and `application-packages` | Pass | `IMP-02-server-tests-round-2.txt` | Unit `Test Files  98 passed (98)`, `Tests  898 passed (898)`, with `web-generated-graphql-current.test.ts`; integration `18 passed (18)`, `48 passed (48)`, both Brief Studio files |
| IMP-03, IMP-04 | Both typechecks | Pass | `IMP-03-04-typechecks-round-2.txt` | `baseline 712 in 242 files`, `baseline 84 in 34 files`: no count fell, so no baseline changed |
| IMP-05 | The same web folders | Pass | `IMP-05-web-specs-round-2.txt` | `Test Files  234 passed (234)`, `Tests  2017 passed (2017)` |
| IMP-06 | The same gates | Pass | `IMP-06-gates-round-2.txt` | Every `exit 0`; the module check first refused (exit 2) because I was editing that document meanwhile, and says `no new reciprocal folder pair (exit 0)` on `cbdb48faef` |
| IMP-07 | The same rendered check | Pass | `IMP-07-rendered-result-round-2.txt` | `"result": "Pass"`, `"pageStartName": "Garden Planner"`, `before` equal to `after` |
| IMP-08 | The phone demo's operations, since a query changed | Pass | `IMP-08-demo-operations-round-2.txt` | `Tests  10 passed (10)` |

Not run again: IMP-01 (no SDK package changed) and IMP-09, the clean-clone build (no build input, dependency or package changed; both typechecks and the server build ran here).

- Base merged this round: `No` (`origin/personal` had nothing newer when I fetched before the handoff)

- Not run, and why:
  - The two computer places (a computer's owner, the restart question) on a rendered page: they need a computer that an application started. `applicationShownNames.spec.ts` shows both with the real store.
  - A rendered phone: AC-008 accepts a component test.
  - The long E2E probes of `app-pages`, `app-catalog` and `phone`: API/E2E's.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: run list, the notice on a run, Agents, Agent Teams, Key Vault → Others, Applications page, application page, replace question, running rows, an entered application; the switch in Settings → Language.
- Approved UI/UX, interaction, requirement, or design references: `requirements-doc.md` AC-003 to AC-012; no new screen or control.
- Existing design system, shared components, and adjacent product surfaces reviewed: only texts changed; the cards, rows and dialogs are as before.
- Testing guideline or development / preview instructions and rendered surface used: `TESTING.md`; a built node with a Nuxt dev server, set up as `tests/e2e/app-pages/application-full-mode-probe.mjs` does it.
- States, layouts, viewports, and interactions inspected: Chinese and English, 1440x900; translated name and description, name only, no translations, refused with right and with wrong translations, running and stopped. Every place with a recorded name was the first screen of a new window. Search in Chinese and in English. English → Chinese → English with an application's page open and text typed in it.
- Visual or interaction issues found and corrected: none in the product.
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-07. Not rendered: the phone and the two computer places. The words around the name in an agent's or team's owner line (`Application:`, `Application-owned`) are fixed English, as on the base: FU-001 in `follow-ups.md`.

## Downstream Coverage Hints / Suggested Scenarios

- The phone in Chinese with a paired device: list, application header and sheet (`mobile-applications-*-cases.mjs` have the setup). It is the one rendered surface of the requirements I did not open.
- A computer that an application started, in Chinese: its owner in the list and the restart question.
- An application updated or reinstalled from a version without translations to one with them, while a window is open: the names should follow without a reload.
- A user who sets AutoByteus's language to "system" with a Chinese system: the same names as with Chinese chosen.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- All of the API/E2E coverage: the investigation, the permanent probes for AC-003 to AC-012, and the runs of the picked groups' existing probes. `evidence/IMP-07-rendered-check.mjs` is a self-check, not a permanent probe; its set-up can be reused.
