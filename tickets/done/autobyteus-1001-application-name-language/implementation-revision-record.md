# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 3 | N/A | `Initial Baseline` | SR-001, SR-002, SR-003; ARCH-REV-003 | Implementation complete |
| IR-002 | Code Reviewer, `code-review-report.md`, round 1 | CR-001, CR-002 | `Local Fix` | CRR-001; ARCH-REV-003 | Both settled |

## Revision Entries

### IR-001 — `Name and description of an application in AutoByteus's language`

- Triggering role, report path, and round: Architecture Reviewer, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/design-review-report.md`, ARCH-REV-003 (Pass)
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implementation complete, ready for code review
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: first implementation of the approved design
- Approved behavior or requirement IDs affected: REQ-001 to REQ-009; UC-001 to UC-009
- Implementation delta: `translations` in `application.json` with one parser, on both GraphQL application types and in the listing entry `release` prints; the web's application store returns shown applications for AutoByteus's language and `nameOf`; ten places with a recorded name use it; one watch loads the list; the page's start data keeps the manifest's name
- Changed files or areas: `autobyteus-application-sdk-contracts`, `autobyteus-application-devkit`, `autobyteus-server-ts/src/{application-bundles,api/graphql/types/application.ts}`, `autobyteus-web/{stores,utils,components,pages,graphql,generated}`, documents, `GLOSSARY.md`, `TEST-CATALOG.md`
- Local validation and result: IMP-01 to IMP-09, all Pass, in `implementation-handoff.md`
- Next recipient or routing: Code Review (Medium, High)
- Remaining limitations or risks: the two computer places and the phone are proved by component tests, not on a rendered page

### IR-002 — `Dead code removed, requirement IDs corrected`

- Triggering role, report path, and round: Code Reviewer, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/code-review-report.md`, round 1 (CRR-001, Fail)
- Triggering finding IDs: `CR-001`, `CR-002`
- Classification: `Local Fix`
- Prior authoritative result: IR-001, complete; source review failed on cleanup only
- Current authoritative result: both findings settled, ready for source review
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: source review found code in touched files that nothing in the product reads
- Approved behavior or requirement IDs affected: none; no behavior changes
- Implementation delta:
  - CR-001.1, .2: `clearError` is gone from `applicationStore`; `applicationDetails` stays inside, the spec reads `getApplicationById`.
  - CR-001.3: `listBundles` is gone; the two tests read `getCatalogSnapshot(...).applications`.
  - CR-001.4: `writable` and `bundleResources` are gone from the web types, the mapping, the query, the GraphQL type and its resource type and enum. `technicalDetails` then held one field, so the detail record has `localApplicationId` itself, and the fragment of the two fields is merged into `ApplicationDetailFields`. `generated/graphql.ts` regenerated.
  - Beyond the report, the same kind in touched files: `applicationIdOfPackage`, `applicationsPageStore.opened`, the bundle provider's constructor with ignored arguments (three tests passed them).
  - CR-002: the IDs of the report's table, in the four specs.
- Changed files or areas: `autobyteus-web/{stores,graphql,generated,components/applications,test-support,docs}`, `autobyteus-server-ts/{src/api/graphql/types/application.ts,src/application-bundles/providers,docs/modules/applications.md}`, tests
- Local validation and result: IMP-02 to IMP-08 again, all Pass; IMP-01 and IMP-09 stand (`implementation-handoff.md`, Checks Run, Round 2)
- Next recipient or routing: Code Review (Medium, High)
- Remaining limitations or risks: as in IR-001
