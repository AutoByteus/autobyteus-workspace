# Code Review Report: autobyteus-72

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-002)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-002)
- Supplemental Task Artifacts Reviewed As Context: `ui/configuration-page-mock.png`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Design Review Report Reviewed As Context: `design-review-report.md` (Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: Implementation Engineer, IR-001 ready for source review
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: Medium
- Architectural risk: High
- Selected route: `Implementation Review`
- Independent source review required by the classification: Yes
- Classification evidence or correction required: none. The change adds a public package field, an SDK method, routes and phone permissions

## Review Scope

- Changed implementation and behavior reviewed: `1ef51a4a18..82fd6d9dfd` (source commits `3351f1485b`, `fa83edf982`)
- Files / areas reviewed: every changed source, document and test file in the SDK contracts, devkit, frontend SDK, server, web and the Computer Desk sample; four of the implementer's rendered pictures and the recorded observations
- Explicit exclusions: nothing was rendered or run again. My only own run is the module graph comparison

## Use Cases And Behavior Basis

- Approved requirements basis understood: an application names the extensions it needs; its configuration screens say what is missing and lead to the fix; its page can ask; nothing is ever blocked
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: ARCH-REV-002
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

Paths below: `S` = `autobyteus-server-ts/src`, `W` = `autobyteus-web`.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | One parser, `parseApplicationRequiredExtensions` (contracts, `application-required-extensions.ts:41`), used by the devkit (`application-root-validator.ts:148`) and the node (`S/application-bundles/utils/application-manifest.ts:266`); the bundle carries the ids (`file-application-bundle-provider.ts:237`, `:404`) | - |
| UC-002 | Confirmed | `ApplicationLaunchSetupPanel.vue:11` → `useApplicationRequiredExtensions.ts:19` → `GET /rest/applications/:id/required-extensions` → `ApplicationRequiredExtensionService.list` (`:49`) → words and link → `ExtensionsManager.vue:167`–`188` brings the card into view | - |
| UC-003 | Confirmed | Enter's gate and launch code read nothing of this. The graph has no edge from launch or run code to the service | - |
| UC-004 | Confirmed | The same panel component. After "Check again" the focus goes back to the button or the panel (`ApplicationRequiredExtensionsNotice.vue:69`), so Esc still closes it | - |
| UC-005 | Confirmed | `MobileApplicationConfigure.vue:22`: the node's name, no link. Both routes are on the phone list (`phone-permissions.ts:41`, `:49`) | - |
| UC-006 | Confirmed | `client.requiredExtensions.list()` → the page-token route (`S/api/rest/application-required-extensions.ts:40`) or the standalone route (`register-standalone-application-rest.ts:72`). A failed or malformed answer rejects | - |
| UC-007 | Confirmed | No declared id: `[]` without asking the node (`application-required-extension-service.ts:53`); nothing is shown | - |
| UC-008 | Confirmed | Shared folders still win for `computer-engine` when they are on the page (`ExtensionsManager.vue:179`); every other link now shows its own card | - |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | UC-001 | Contract | Application developer | Declare a needed extension | `application.json`; `validate`, `pack`, import | Normal | As UC-001 | Accepted, or refused naming the field | Requirements; IMP-01, IMP-04 | Supported Normal Scenario | Use |
| SCN-002 | UC-002, UC-004, UC-008 | User | Desktop user | See what is missing and fix it | Configuration page, Configure panel | Normal | As UC-002 | Notice, link, card in view, notice gone when ready | Requirements; IMP-11 | Supported Normal Scenario | Use |
| SCN-003 | UC-003, UC-007 | User | Desktop user | Use the rest of the application | Enter | Normal | Unchanged gate | Opens | Requirements; IMP-11 | Supported Normal Scenario | Use |
| SCN-004 | UC-005 | User | Paired phone user | Configure an application | Phone Configure | Normal | As UC-005 | Words only, no link | Requirements; IMP-12, IMP-13 | Supported Normal Scenario | Use |
| SCN-005 | UC-006 | Contract | The application's page | Ask what is ready | `requiredExtensions.list()` | Normal | As UC-006 | States in declared order, or a rejection | Requirements; IMP-01, IMP-14 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-001 | The devkit's minimum AutoByteus version (`1.5.21-beta.5`) is older than the first version that accepts the new field | SCN-001 | A developer uses the released devkit with an older AutoByteus | None: the SDK release computes the minimum from the AutoByteus release that carries the SDK sources, and refuses when none does | `scripts/application-sdk/application-sdk-release.mjs:208` | Reject | - | Release tooling owns it; the release order is AutoByteus first, then the SDK packages |
| CAND-002 | While "Check again" reads, the button is disabled and holds no focus, so Esc does not close the panel in that time | SCN-002 | A keyboard user presses Check again and then Esc at once; it is noticeable only when the read is slow (offline and an extension id that is not listed) | The focus returns when the read ends | `ApplicationRequiredExtensionsNotice.vue:18`, `:69` | Reject | - | Needs two coincidences and heals itself |
| CAND-003 | One catalog fetch whenever a declared id is not listed, so a misspelled id fetches at each opening of the screen | SCN-002 | A developer's typing error | Only the notice waits | `application-required-extension-service.ts:60` | Reject | - | The approved rule; it blocks nothing |
| CAND-004 | `list()` asks every installed extension for its status | SCN-002 | Every user with an installed extension | Each status call ends after 5 s at most; only the notice waits | `server-part-host.ts:9`, `:282` | Reject | - | Design RISK-001, accepted; the existing contract of `list()` |
| CAND-005 | The new folder joins the server's large cyclic folder group | DESIGN.md, dependency rules | N/A, structural | No back edge: nothing in `extensions/` or `application-bundles/` imports the new folder | `evidence/code-review/CRR-001-module-graph.txt`, `evidence/IMP-09-module-cycles.txt` | Reject | - | The edges are the planned ones; two-way folder pairs stay 62, the largest group stays 79 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Use-case table above. All six states follow the approved rule (`application-required-extension-service.ts:14`–`23`) | None |
| Matches approved behavior-defining supplemental artifacts | 1 | Pass | Words, order and button equal the page picture; checked in the page, other-node, phone and Settings pictures | None |
| Data contract followed | 2 | Pass | `{ id, name, nameTranslations, state }` written once by the service, read by SDK and web without a mapping | None |
| Persisted-data transition decision followed | 2 | Pass | `Not Affected`; no migration, no old-shape reader | None |
| Reusable owned structures | 2 | Pass | Type, state list and parser live in the contracts package | None |
| Shared-structure tightness | 2 | Pass | No `ExtensionItem` field leaves the service beyond the four | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-004 run through the designed owners | None |
| Off-spine concern clarity | 3 | Pass | Words builder, focus handling and card scroll each serve one owner | None |
| Task design health assessment preserved | 4 | Pass | `isExtensionReady`, `joinNames`, `autobyteusUpdateLink` extracted as designed, each with two users | None |
| Ownership boundaries | 4 | Pass | "Ready" is decided once (`extension-item.ts:76`); Voice Input and the service both ask it | None |
| Existing capability reuse | 4 | Pass | Extension Manager's list, the route error mapping, `fetchApplicationJson`, the page base URLs | None |
| Repeated coordination ownership | 4 | Pass | The single refetch lives in the service only | None |
| No unjustified duplication | 4 | Pass | One send function for three routes, one notice for three screens | None |
| Empty indirection | 4 | Pass | `ApplicationExtensionsHost` decides between two real hosts | None |
| Authoritative Boundary Rule | 4 | Pass | Routes know the runtime contract only; the service uses the manager's `list` only | None |
| Dependency graph | 5 | Pass | 12 new file edges, all planned; one new folder pair `application-platform -> extensions`, no way back; `CRR-001-module-graph.txt`, IMP-09 | None |
| Visible dependencies | 5 | Pass | `extensions` is a required input of `buildApplicationPlatformRuntime`; both roots pass it (`studio-application-services.ts:71`, `start-standalone-application-host.ts:336`) | None |
| Interface clarity | 6 | Pass | One subject and one identity per route and method; words (`nodeName`) and links (`linksToSettings`) are separate facts | None |
| Separation of concerns | 7 | Pass | Reading, wording and showing are three files | None |
| File placement | 7 | Pass | As the design's file mapping | None |
| Flat-vs-over-split layout | 7 | Pass | Small files with one owner each | None |
| Naming | 8 | Pass | "Required extension" is one word in the manifest, server, SDK, web and glossary | None |
| Patch-on-patch complexity control | 9 | Pass | `fa83edf982` reshapes the handler, it wraps nothing | None |
| Test scenarios and assertions | 11 | Pass | The six states run on the real Extension Manager with a signed test catalog; late and failed answers, encoded ids, both languages | None |
| Fixtures and helpers | 11 | Pass | Existing fixtures reused (`fixtures/extension-packages`, `applicationSetupFixtures`) | None |
| No stale or compatibility-only tests | 11 | Pass | None kept | None |
| Tests changed outside the picked groups | 11 | Pass | None | None |
| New tests' folder and name | 11 | Pass | Eight new files, each in its group's folder, each name says what it proves | None |
| Catalog entries and check | 11 | Pass | `check:test-catalog` OK, 3763 files (IMP-08) | None |
| API/E2E readiness | 11 | Pass | Every AC has a runnable path; open points under Residual Risks | None |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/compositions/build-studio-server.ts` | 490 | 490 | Pass | Pass | Pass | Pass | - | None |
| `S/application-bundles/providers/file-application-bundle-provider.ts` | 449 | 451 | Pass | Pass | Pass | Pass | - | None |
| `S/application-platform/runtime/build-application-platform-runtime.ts` | 403 | 414 | Pass | Pass | Pass | Pass | - | None |
| `S/standalone-application-host/start-standalone-application-host.ts` | 425 | 426 | Pass | Pass | Pass | Pass | - | None |
| `autobyteus-application-frontend-sdk/src/create-application-backend-mount-transport.ts` | 391 | 399 | Pass | Pass | Pass | Pass | - | None |
| `applications/computer-desk/src/frontend/app.ts` | 198 | 223 | Pass | Pass | Pass | Pass | - | None |
| Largest new file, `W/utils/application/applicationRequiredExtensionsNotice.ts` | 0 | 79 | Pass | Pass | Pass | Pass | - | None |

Every other changed source file is below 270 lines, except the contracts `index.ts` (440 to 441, one export line).

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | An older node's missing route is a failed read, handled as any failure (REQ-006) |
| No legacy old-behavior retention in changed scope | Pass | - |
| Dead code removed in the touched files and modules | Pass | `joinApplicationNames` and its file are gone, with no use left |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change
- Why: public manifest field, SDK method and phone routes
- Files or areas likely affected: updated and consistent with the code: the three package READMEs, applications, extensions, settings, remote access and custom application development documents, glossary. The version table is written at release time

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| PRM-001 | Confirmed | Implemented as `needsNewerAutoByteus` |
| PRM-002 | Confirmed | Implemented: the node's name is in the words, and a missing name falls back to "this node", never to `null` |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | - |
| 2 | Data Contract And Data-Model Tightness | 10 | - |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | - |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | - |
| 5 | Dependency Graph And Direction | 10 | - |
| 6 | API / Interface / Query / Command Clarity | 10 | - |
| 7 | Separation Of Concerns And File Placement | 10 | - |
| 8 | Naming Quality And Local Readability | 10 | - |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | - |
| 10 | Cleanup Completeness | 10 | - |
| 11 | Tests And API/E2E Readiness | 10 | - |

Overall: 10

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-001 to FU-005 were already recorded.

## Classification

N/A (Pass)

## Recommended Recipient

`/api_e2e_engineer`

## Residual Risks

- Not proven yet: the real Computer Engine (a signed stand-in was used), the packaged desktop app, a real phone or iPad.
- No durable browser or phone case covers the notice; the rendered checks were temporary scripts. The Implementation Engineer suggests such cases to API/E2E.
- One devkit check, `test:engine-config`, fails 1 of 33. The implementer saw the same failure on the base; it is already filed (FU-003).
- For release: an AutoByteus version with this change must come out before the SDK packages.

## Latest Authoritative Result

- Review Decision: Pass
- Review Entry Point: Implementation Review
- Supported Product Scenario Gate: Pass
- Material-Premise Gate: Pass
- Score: 10/10; no category below 10
- Failure Origin (when applicable): N/A
- Recommended Recipient (when applicable): `/api_e2e_engineer`
- Notes: test, type and rendered results are the implementer's recorded ones; I read them and did not repeat them
