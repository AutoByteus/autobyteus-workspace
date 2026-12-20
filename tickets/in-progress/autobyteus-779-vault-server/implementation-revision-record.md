# Implementation Revision Record — Key Vault

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design review](design-review-report.md), round 3 | N/A | Initial Baseline | SR-029–031, ARCH-REV-003; CRR/API-REV/DR N/A | Implemented; source review required, downstream checks open |
| IR-002 | Code Reviewer, CRR-001 round 1 | CR-001, CR-002, CR-003, CR-004 | Local Fix | SR-029–031, ARCH-REV-003, CRR-001; API-REV/DR N/A | Targeted source re-review requested |

## Revision Entries

### IR-001 — Keys and Sharing

- Trigger: ARCH-REV-003 Pass for SR-029, followed by SR-030 release decision and SR-031 separation of live provisioning (DEC-042). No implementation rework or triggering finding. Prior result: N/A. Current: initial Large / High implementation at `3419d9633f`, for independent Code Review.
- Scope: UC-001–010 and UC-013–020; REQ-001–010,012,013,015–021. Removed cases not restored. REQ-022 is Delivery's gate after merge.
- Delta: `2435819d10` migration-order fixture baseline repair. **Step 1 `deafd36340`** (snapshot for the Solution Designer's separate operator action): TS provider handling, server keyrings, run access and relay, migration, settings and failure UI. Catalog/style cleanup `f5015d4289`, `7772becce3`. **Step 2** `da871dfc91` verified sharing, admission, connected choice and UI; `942a2393e1` address-based test selection and legacy removal. `28a8486a23` rename persistence and same-tick invalidation; `4059af41a8`, `3419d9633f` affected fixtures and desktop contract resource.
- Validation: [handoff](implementation-handoff.md) IMP-01–14. Builds, focused units and in-process checks, two-node visual loop with throwaway credentials, web type gate, catalog and module check. Red: server +20 E2E-only diagnostics and six stale imports; three desktop marker source checks passed but a pre-existing packaged artifact still advertises the old capability.
- Next: independent Code Review, then API/E2E investigation and E2E changes. No real vault read/copy, live keys, release or merged-base validation here. Step 2 live checks, fresh packaging, platform and real runtime cases remain open.

### IR-002 — Case-safe protected paths, regression fixtures and current guidance

- Trigger: Code Reviewer [report](code-review-report.md) and [record](code-review-revision-record.md), CRR-001 (`f362e96c8e`) after IR-001. Prior result Fail (9.5). **Local Fix**, CR-001/002/003/004. Related SR-029–031, ARCH-REV-003, CRR-001; API-REV and DR N/A.
- Current result: rework complete through `306d6d04e7`, Large / High unchanged. No revised requirement or contract. Return to Code Reviewer for targeted source review.
- **CR-001 / CR-004** (`80655e0a32`, AC-013, REQ-001/012). `autobyteus-ts/src/tools/file/workspace-path-utils.ts` uses native realpath on the longest existing ancestor and folds the full comparison on macOS/Windows, including a not-yet-created suffix. Output path and sibling handling unchanged. `tools/search/vertex-ai-search-strategy.ts` directs invalid serving configs to Key Vault. Both have focused ts-tools tests; IMP-15 red then green.
- **CR-002** (`5798316a1d`, REQ-003/017, C8, NA-3). Updated server tests `provider-relay.integration` (RunKeys shares the management double; held run vs missing current key), `server-runtime-app-data-migration-gate` (both C8 paths) and `studio-preclose-order` (pending handovers last). All 8 reported failures pass. Separate test-name-only baseline fix `306d6d04e7`: NAS-80 now named explicitly in the existing NAS-79/80 voice-input case; no change to voice behavior or assertions.
- **CR-003** (`5798316a1d` and handoff). Updated Test Impact Plan for all five missing groups plus catalog search hits. `TEST-CATALOG.md` now calls out app-pages for Settings section renames and skills for Codex thread config.
- Validation and limits: [Checks Run](implementation-handoff.md#checks-run) IMP-15–20. Selected unit and in-process integration layers, prepared dependencies, no enabled live gates. No new UI. Real Windows case behavior, live tests, packaging and cross-system API/E2E remain open. No baseline changes; old E2E/harness errors still require API/E2E action after source review.
