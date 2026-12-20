# Implementation Revision Record — Key Vault

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design review](design-review-report.md), round 3 | N/A | Initial Baseline | SR-029–031, ARCH-REV-003; CRR/API-REV/DR N/A | Implemented; source review required, downstream checks open |

## Revision Entries

### IR-001 — Keys and Sharing

- Trigger: ARCH-REV-003 Pass for SR-029, followed by SR-030 release decision and SR-031 separation of live provisioning (DEC-042). No implementation rework or triggering finding. Prior result: N/A. Current: initial Large / High implementation at `3419d9633f`, for independent Code Review.
- Scope: UC-001–010 and UC-013–020; REQ-001–010,012,013,015–021. Removed cases not restored. REQ-022 is Delivery's gate after merge.
- Delta: `2435819d10` migration-order fixture baseline repair. **Step 1 `deafd36340`** (snapshot for the Solution Designer's separate operator action): TS provider handling, server keyrings, run access and relay, migration, settings and failure UI. Catalog/style cleanup `f5015d4289`, `7772becce3`. **Step 2** `da871dfc91` verified sharing, admission, connected choice and UI; `942a2393e1` address-based test selection and legacy removal. `28a8486a23` rename persistence and same-tick invalidation; `4059af41a8`, `3419d9633f` affected fixtures and desktop contract resource.
- Validation: [handoff](implementation-handoff.md) IMP-01–14. Builds, focused units and in-process checks, two-node visual loop with throwaway credentials, web type gate, catalog and module check. Red: server +20 E2E-only diagnostics and six stale imports; three desktop marker source checks passed but a pre-existing packaged artifact still advertises the old capability.
- Next: independent Code Review, then API/E2E investigation and E2E changes. No real vault read/copy, live keys, release or merged-base validation here. Step 2 live checks, fresh packaging, platform and real runtime cases remain open.
