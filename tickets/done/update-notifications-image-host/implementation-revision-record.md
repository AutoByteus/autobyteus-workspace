# Implementation Revision Record · autobyteus-149

| Revision | Trigger / findings | Classification | Related revisions | Result |
| --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [round 2](design-review-report.md); triggering implementation findings N/A | Initial Baseline · Small / Low | SR-001–004, ARCH-REV-001–002; CRR, API-REV, DR N/A | Ready for independent Code Review |
| IR-002 | Delivery Engineer, [DR-001](release-deployment-report.md) via Solution Designer | Rework after Design Impact · Small / Low | SR-001–006, ARCH-REV-001–003, IR-001, CRR-001, API-REV-001, DR-001 | Ready for independent re-review |

## IR-001 · Isolate node facts and finish runtime checks before moving fake time

- **Prior:** N/A. Current: [implementation handoff](implementation-handoff.md), based on `61c1561f6d`. Architecture AR-001 resolved upstream by SR-003. SR-004 is wording only.
- **UC-001–004, REQ-001–005:** image-host defaults led to unintended external requests; the runtime test also advanced time during a version read. Plan `4a95ed05a9`; `d479bdce43` adds `tests/helpers/user-install-node-facts.ts`, uses it from the two update-notifications suites and package-personal-settings, and waits in the runtime suite's `nextTick`. `285178c96a` replaces only a JSDoc example that the tracked-import guard interpreted as a real import. No production, case, assertion or timeout changes.
- **Validation:** IMP-01–05 reproduce the host issue, preserve the original tests, show 12/12, 7/7 and five consecutive 3/3 runs with only loopback fetches, and restore the image-control failures. IMP-06–10 cover server baseline, unused names, 45 unit checks, architecture and cycles. Both tracked-import checks pass. The architecture suite still lacks NAS-80 (autobyteus-827 B).
- **Limits:** image-control timing and cleanup vary; no physical desktop run. See IMP-05 and the [follow-ups](follow-ups.md). Next: Code Reviewer under the standing user rule, before independent API/E2E validation.

## IR-002 · Open a suite-owned vault before runtime auth reads

- **Trigger and prior result:** [Delivery DR-001](release-deployment-report.md) ([record](delivery-revision-record.md)), Design Impact after integrating `37759a4616` into `4414cd4cd7`. IR-001 had passed [CRR-001](code-review-revision-record.md) and [API-REV-001](api-e2e-revision-record.md); on the new base runtime API-21/22 failed with `SECRET_VAULT_UNAVAILABLE`. AC-003/005 blocked and AC-004 needed a distinct cause.
- **Basis:** SR-001–006, ARCH-REV-001–003. SR-005 addresses DR-001; ARCH-REV-003 passed. SR-006 corrects AR-002 and AR-003 (counts and settings control). Small / Low unchanged.
- **Delta:** plan `cdc0e6160f`, code `abaf056b48`. UC-003, REQ-005/006: 12 lines in `tests/e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts` only. Initialize the application vault on the fixture's migrated database before fake timers and server start. Close it and restore the shared test binding after server close. All three suites' original cases, assertions and time limits preserved. No production or shared harness edit.
- **Current result:** [IR-002 handoff](implementation-handoff.md) ready for independent Code Review. IMP-13 reproduces the blocker, IMP-14 checks SD-19, IMP-15 passes 3/3 five times with only loopback fetches, IMP-16 restores the image behavior without a vault error. The settings control uses recorded npm attempts, not the variable timeout count. See IMP-17–22 for gates. No live or physical desktop claim. FU-001–005 stay separate.
