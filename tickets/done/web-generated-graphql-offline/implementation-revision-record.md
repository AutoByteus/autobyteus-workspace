# Implementation Revision Record · autobyteus-112 / Round 17

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer · [pass](design-review-report.md) · Round 17 | N/A | Initial Baseline | SR-001, SR-002, ARCH-REV-001 | Ready for independent code review |

## Revision Entries

### IR-001 — Allow the isolated generated-GraphQL check to see cached pnpm

- Trigger: Architecture Reviewer, [design-review-report.md](design-review-report.md), ARCH-REV-001 pass, no findings. Initial Baseline, prior result and triggering finding IDs N/A. Basis: SR-001 and SR-002. CRR, API-REV and DR: N/A.
- Why: on the base, even a primed machine tried to download the web pin offline because the test gave Corepack a fresh HOME (IMP-01).
- Delta: `1f9b6e0392`, `autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts` (+17/−2). REQ-001, UC-001/002: resolve the caller's cache in a local helper and forward it with the optional network policy. REQ-002/003, UC-003/004: retain scratch HOME and TMPDIR, both schema checks, all existing assertions, and the child output on error. No skip or change to the developer command.
- Validation: [implementation-handoff.md](implementation-handoff.md) records the offline and online passes, stale and missing-cache failures as required, typechecks, full suite comparison, scope and cycle checks. No new failures outside the changed case.
- Current result: Small / Low confirmed, ready for independent Code Reviewer (DEC-004), not API/E2E sign-off. The runner must cache pnpm 10.28.1 for offline use. The root pin differs (FU-001). Linux only; no native Windows verification.
