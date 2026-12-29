# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/requirements-doc.md`
- Investigation Notes Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/investigation-notes.md`
- Solution Revision Record Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/solution-revision-record.md`
- Design Spec Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/probes/`, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/evidence/`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`, `SR-003`
- Design Review Report Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-003`
- Implementation Handoff Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): `N/A`
- Trigger: implementation handoff of IR-001
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: `1`
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The change adds a key to the public package contract and a GraphQL field; it stores nothing.

## Review Scope

- Changed implementation and behavior reviewed: the whole diff `df4dd6b941..86cc9c0b53` (77 files, +1298/-286). HEAD `1a22aa9a49` adds ticket documents only.
- Files / areas reviewed: contracts parser, devkit validator and `release`, server manifest reader, provider, service and GraphQL types, web store, host, every place that names an application, docs, tests, test catalog.
- Explicit exclusions: `autobyteus-web/generated/graphql.ts` was compared with its query and schema, not reviewed as source.
- Base: `origin/personal` has nothing newer than the branch's base.

## Use Cases And Behavior Basis

- Approved requirements basis understood: an application may give its name and description in other languages; AutoByteus shows them in its own language everywhere it names an application; without them nothing changes; the application's page keeps the manifest's name.
- Design spec's use cases and production paths verified against the implementation: `Yes`, DS-001 to DS-003
- Design review report and round confirmed: ARCH-REV-003
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | `Confirmed` | `parseApplicationTranslations` (contracts) is called by the devkit's `application-root-validator.ts` and the server's `application-manifest.ts`; `listing-entry.ts` copies the object. Each refusal names the language and field. `''`, `zh_CN`, `zh-cn` and `__proto__` are refused | — |
| UC-002 | `Confirmed` | Bundle → `api/graphql/types/application.ts` → store records → shown applications by `applicationTextOf`; each text falls back alone; lists sorted by the shown name in the locale | — |
| UC-003 | `Confirmed` | The shown lists are computed from `localizationRuntime.resolvedLocale`. The page's reload depends on ids only; IMP-07 shows the same document and no new list read | — |
| UC-004 | `Confirmed` | `applicationStore.nameOf(id, recordedName)` in the run notice, run-list folder, computer row, restart question, agent and team owners, Key Vault → Others; `namesOfInstall` in the replace question; the list is read by one watch in `ApplicationFullModeHost.vue` | — |
| UC-005 | `Confirmed` | `AgentList.vue`, `AgentTeamList.vue` match the shown and the recorded name | — |
| UC-006 | `Confirmed` | `readApplicationManifestTexts` never throws; wrong translations give `null` and the manifest's name | — |
| UC-007 | `Confirmed` | The phone's screens read the same store | — |
| UC-008 | `Confirmed` | `translations` is `null`; every text falls back | — |
| UC-009 | `Confirmed` | `ApplicationSurface.vue` sends `manifestName` | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | UC-001 | `Contract` | Application developer | Give a Chinese name | `application.json`; `validate`, `pack`, `dev`, `release` | `Normal` | DS-001 | Accepted, or refused with language and field | Requirements REQ-001, REQ-002 | `Supported Normal Scenario` | `Use` |
| SC-02 | UC-002 to UC-007 | `User` | User with AutoByteus in Chinese | Recognise his applications | Desktop and phone screens; Settings → Language | `Normal` | DS-002, DS-003 | Shown names everywhere, at once | Requirements REQ-003 to REQ-006 | `Supported Normal Scenario` | `Use` |
| SC-03 | UC-008, MP-001, MP-002 | `System` | The node's running list | Names are right without a visit to Applications | Running stream | `Normal` | One watch in `ApplicationFullModeHost.vue` | One read, again for a missing application | AC-012 | `Supported Normal Scenario` | `Use` |
| CT-01 | Core Principle 17; `DESIGN.md` rule 11 | `Contract` | — | No dead code in touched files; tests do not hold code back | — | `Normal` | — | — | Team and project design rules | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Code that nothing in the product reaches stays in four touched places | CT-01 | N/A, structure | Readers and tests keep serving members that no screen uses | Findings, CR-001 | `Promote` | `This ticket` | Touched files; removal only |
| C-02 | Four new spec files or cases name the wrong requirement IDs | CT-01, naming and readability | N/A, structure | Whoever checks coverage by ID is misled | Findings, CR-002 | `Promote` | `This ticket` | The change adds these comments; text only |
| C-03 | The host's unforced read answers the former node's list from Apollo's cache after a node switch | SC-03 | Nobody: a desktop window binds its node once, at its start (`autobyteus-web/plugins/20.windowNodeBootstrap.client.ts`). Only the phone binds later, and it does not mount this host | — | Code read | `Reject` | — | Not reachable |
| C-04 | After a package change the host may read the cached old list before the package store's own read | SC-03 | A user who updates an application while one runs | The package store's forced read replaces it at once; no lasting effect | `autobyteus-web/stores/applicationPackagesStore.ts:76,81` | `Reject` | — | No consequence |
| C-05 | `getCatalogEntryById` prefers a held detail record to a newer list entry, so a running row can keep an old name after the package changed outside this window (for example `autobyteus-app dev`) | SC-02 | An application developer who adds a translation while the application runs | The next opening of the application reads the detail again (`ApplicationShell.vue:153`, forced). The lookup is the same on the base, where a changed `name` behaves alike | Code read on both commits | `Reject` | — | Not introduced here and heals by itself; named under Residual Risks |
| C-06 | The run list's folder tile shows one Chinese character while cards show two | SC-02 | — | The tile's own rule, as on the base; its test pins it | Code read | `Reject` | — | A preference |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | Table above; IMP-07 agrees with the trace | — |
| Implementation matches approved behavior-defining supplements | 1 | `Pass` | The refusal texts are those of the design; the list-load rule is that of `probes/list-load-rule.diff.txt` | — |
| Data contract followed | 2 | `Pass` | One parser; the same object from manifest to GraphQL to store, and into the listing entry | — |
| Persisted-data transition decision followed | 2 | `N/A` | Nothing is stored | — |
| Reusable owned structures | 2 | `Pass` | One text function, `applicationTextOf`, for listed and installed applications | — |
| Shared-structure tightness | 2 | `Pass` | `NodeRecord<Shown>` adds `translations` once; shown types do not carry it | — |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-003 run through the designed owners in order | — |
| Off-spine concern clarity | 3 | `Pass` | The list read is one watch in the host | — |
| Task design health assessment preserved | 4 | `Pass` | The one refactor it asked for is done | — |
| Ownership boundary preservation | 4 | `Pass` | Validity: contracts parser. Shown name: application store | — |
| Existing capability reuse | 4 | `Pass` | The replace question uses `namesOfInstall` | — |
| Repeated coordination ownership | 4 | `Pass` | One reader of the list for the names | — |
| No unjustified duplication | 4 | `Pass` | No second lookup or fallback rule found | — |
| Empty indirection | 4 | `Pass` | No forwarding layer added | — |
| Authoritative Boundary Rule | 4 | `Pass` | The records with `translations` stay in the store; no screen reads them | — |
| Dependency graph | 5 | `Pass` | `node scripts/module-cycles/check.mjs --base df4dd6b941`: 0 new reciprocal folder pairs, exit 0; pairs 75/217/248 at depths 1/2/3, unchanged. Contracts files 19 → 20, web 1739 → 1740 | — |
| Visible dependencies | 5 | `Pass` | `definitionOwnership.ts` and `agentDefinitionOriginGroups.ts` take `nameOf` and the locale as arguments | — |
| Interface clarity | 6 | `Pass` | `nameOf(applicationId, recordedName)`: one subject, explicit id | — |
| Separation of concerns | 7 | `Pass` | — | — |
| File placement | 7 | `Pass` | `utils/application/applicationText.ts`, `application-translations.ts` | — |
| Flat-vs-over-split layout | 7 | `Pass` | — | — |
| Naming quality | 8 | `Fail` | Names are right (`manifestName`, shown `name`, `nameOf`). Comments in four specs cite wrong IDs | CR-002 |
| Patch-on-patch complexity | 9 | `Pass` | — | — |
| Test scenarios and assertions clear and requirement-aligned | 11 | `Pass` | The real store filled through the node's answer; asserted texts are the requirement's. The wrong IDs are CR-002 | — |
| Fixtures and helpers reusable | 11 | `Pass` | `test-support/applicationCatalogFixture.ts` | — |
| No stale or compatibility-only tests | 11 | `Pass` | The moved listing-text spec left nothing behind | — |
| Test Plan And Placement: tests outside the picked groups | 11 | `Pass` | None | — |
| Test Plan And Placement: folder and name | 11 | `Pass` | Added: `application-translations`, `application-resolver-translations`, `applications-language`, `applicationShownNames`, `ApplicationFullModeHost.catalogLoad`, `mobileApplicationsLanguage`; moved: `applicationText`. Each is in its group's folder with a name that says what it proves | — |
| Test Plan And Placement: catalog entries and check | 11 | `Pass` | The emptied `app-catalog` folder line is removed; IMP-06 exit 0 | — |
| Test Plan And Placement: Group Evaluation | 11 | `Pass` | An answer for each group with changed tests; the files bear it out | — |
| API/E2E readiness | 11 | `Pass` | Checks IMP-01 to IMP-09 recorded with evidence | — |

I read the recorded evidence of IMP-01 to IMP-09 and did not rerun it. I ran only the module graph comparison and searches.

## Source File Size And Structure Audit

Effective non-empty lines by `grep -c '[^[:space:]]'`. No changed source file is over 500 and none changes by more than 220 lines. Every row: SoC `Pass`, placement `Pass`, no action.

| Source File | Before | After | `>500` | `>220` Delta |
| --- | --- | --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/application-translations.ts` | 0 | 58 | `Pass` | `Pass` |
| contracts `src/index.ts`; `src/manifests.ts` | 442; 31 | 443; 34 | `Pass` | `Pass` |
| devkit `application-root-validator.ts`; `listing-entry.ts` | 162; 82 | 172; 86 | `Pass` | `Pass` |
| server `file-application-bundle-provider.ts` | 451 | 453 | `Pass` | `Pass` |
| server `application-bundle-service.ts`; `application-manifest.ts` | 373; 262 | 374; 278 | `Pass` | `Pass` |
| server `api/graphql/types/application.ts`; `models.ts` | 133; 79 | 143; 83 | `Pass` | `Pass` |
| server `application-catalog-snapshot.ts`; `unavailable-application.ts` | 23; 24 | 26; 27 | `Pass` | `Pass` |
| web `stores/applicationStore.ts` | 291 | 319 | `Pass` | `Pass` (+70/-36) |
| web `ApplicationSurface.vue`; `pages/applications/index.vue` | 370; 247 | 370; 247 | `Pass` | `Pass` |
| web `ApplicationFullModeHost.vue`; `AgentList.vue` | 215; 284 | 221; 290 | `Pass` | `Pass` |
| web `VaultOtherSecretsTab.vue`; `utils/application/applicationText.ts` | 49; 0 | 60; 14 | `Pass` | `Pass` |
| Other changed web files (largest `AgentDetail.vue`) | up to 201 | up to 203 | `Pass` | `Pass` |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | — |
| No legacy old-behavior retention in changed scope | `Pass` | `applicationListingTextOf`, `ApplicationListingTranslations`, `readApplicationManifestName`: 0 hits outside tickets |
| Dead code removed in the touched files and modules (Core Principle 17) | `Fail` | CR-001 |

## Dead / Obsolete / Legacy Items Requiring Removal

All four were already dead on the base; the change edits their files. Lines are at `86cc9c0b53`.

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `clearError`, `autobyteus-web/stores/applicationStore.ts:329`, returned at `:373` | `DeadCode` | `git grep -nP "\bclearError\b" -- autobyteus-web`: callers use the package, skill and tool stores' own; none uses this one | Nothing calls it | Remove |
| `applicationDetails` in the store's return, `applicationStore.ts:363` | `DeadCode` | Outside the store only `applicationStore.spec.ts` reads it | Exposed for tests only (`DESIGN.md` rule 11) | Keep it inside; the spec reads `getApplicationById` |
| `listBundles`, `autobyteus-server-ts/src/application-bundles/providers/file-application-bundle-provider.ts:438` | `DeadCode` | Only `file-application-bundle-provider.test.ts` and `application-team-start-admission.test.ts:51` call it | Production code held for tests | Remove; the tests read `getCatalogSnapshot(...).applications` |
| `writable` and `bundleResources` on the detail path: `applicationStore.ts` types `ApplicationExecutionResourceKind`, `ApplicationBundleResource`, `ApplicationTechnicalDetails`, the query record and `toDetailRecord`; `graphql/queries/applicationQueries.ts`; `autobyteus-server-ts/src/api/graphql/types/application.ts:55,58,126-127,164-165` | `DeadCode` | The product reads only `technicalDetails.localApplicationId` (`ApplicationSurface.vue:311`). No query of the devkit, the samples or the E2E tests selects the two fields | Data sent and mapped for no reader | Remove from the web types, mapping, query and GraphQL type, with resource types that then have no use. The server's domain fields stay: the server reads them |

## Docs-Impact Verdict

- Docs impact: `Yes`, for CR-001 only
- Why: the ticket's own documents are complete and match the code; two pages name the fields to remove.
- Files or areas likely affected: `autobyteus-web/docs/applications.md` (the detail fetch's list), `autobyteus-server-ts/docs/modules/applications.md:235`

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | `Confirmed` | — |
| MP-002 | `Confirmed` | — |

New or reclassified premises: `None`

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | `10` | — |
| 2 | `Data Contract And Data-Model Tightness` | `10` | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | `10` | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | `10` | — |
| 5 | `Dependency Graph And Direction` | `10` | — |
| 6 | `API / Interface / Query / Command Clarity` | `10` | — |
| 7 | `Separation Of Concerns And File Placement` | `10` | — |
| 8 | `Naming Quality And Local Readability` | `9.5` | CR-002 |
| 9 | `No Backward-Compatibility / No Legacy Retention` | `10` | — |
| 10 | `Cleanup Completeness` | `8` | CR-001 |
| 11 | `Tests And API/E2E Readiness` | `10` | — |

- Overall: `9.8`

## Findings

### CR-001 — Dead code stays in touched files

- Severity and category: `Medium`, category 10
- Protects: Core Principle 17 and `DESIGN.md` rule 11 (CT-01); candidate C-01
- Problem: the four items in the table above have no reader in the product. The store and the server keep types, mapping, query fields and methods that only tests use. The handoff says the dead code in touched files is removed.
- Required action: remove the four items as the table says, regenerate `autobyteus-web/generated/graphql.ts`, update the two docs, the web fixture and the touched tests, and run the two typechecks (update a baseline whose count falls), the touched specs and the check of the generated file. It is removal only; no behavior changes.
- Classification and owner: `Local Fix`, implementation engineer

### CR-002 — Four specs cite the wrong requirement IDs

- Severity and category: `Low`, category 8
- Protects: the requirements' traceability; candidate C-02
- Problem: a reader who looks for a criterion's test by its ID is misled.
- Classification and owner: `Local Fix`, implementation engineer. By itself it would not fail the review.

| Place (`autobyteus-web/`) | Says | The case covers |
| --- | --- | --- |
| `components/applications/__tests__/applicationShownNames.spec.ts:27` | REQ-004, UC-005, UC-006; AC-005, AC-006 | REQ-003, REQ-004, UC-004, UC-006; AC-005, AC-007 |
| `components/applications/fullMode/__tests__/ApplicationFullModeHost.catalogLoad.spec.ts:29` | DS-003, UC-005 | DS-003, UC-004, UC-008; AC-005, AC-012 |
| `pages/__tests__/app-pages/applications-language.spec.ts:21` | UC-002, UC-003, UC-007; AC-002, AC-004, AC-007 | UC-002, UC-003, UC-006; AC-003, AC-004, AC-007 |
| `stores/__tests__/app-pages/applicationStore.spec.ts:255` and `:295` | AC-002, AC-004; AC-005, AC-006 | AC-003, AC-004; AC-005, AC-007 |

## Follow-ups

- Follow-ups this review added: None (FU-001 was there and is right)

## Classification

`Local Fix`, owned by implementation.

## Recommended Recipient

- `/implementation_engineer`. The fix returns through this review, then API/E2E.

## Residual Risks

- Not shown on a rendered page yet: the phone, a computer's owner and the restart question. Component tests with the real store cover them; API/E2E decides on the rendered checks.
- When a package changes outside a window, for example by `autobyteus-app dev`, a running row can keep the old name until the application is opened again, as on the base (C-05).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.8/10`; category 8 `9.5` (CR-002), category 10 `8` (CR-001)
- Failure Origin: `N/A`
- Recommended Recipient: `/implementation_engineer`
- Notes: behavior, contract, ownership, dependencies and tests hold. Only cleanup keeps this round from passing.
