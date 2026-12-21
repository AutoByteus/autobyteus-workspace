# Implementation Revision Record · autobyteus-149

| Revision | Trigger / findings | Classification | Related revisions | Result |
| --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [round 2](design-review-report.md); triggering implementation findings N/A | Initial Baseline · Small / Low | SR-001–004, ARCH-REV-001–002; CRR, API-REV, DR N/A | Ready for independent Code Review |

## IR-001 · Isolate node facts and finish runtime checks before moving fake time

- **Prior:** N/A. Current: [implementation handoff](implementation-handoff.md), based on `61c1561f6d`. Architecture AR-001 resolved upstream by SR-003. SR-004 is wording only.
- **UC-001–004, REQ-001–005:** image-host defaults led to unintended external requests; the runtime test also advanced time during a version read. Plan `4a95ed05a9`; `d479bdce43` adds `tests/helpers/user-install-node-facts.ts`, uses it from the two update-notifications suites and package-personal-settings, and waits in the runtime suite's `nextTick`. `285178c96a` replaces only a JSDoc example that the tracked-import guard interpreted as a real import. No production, case, assertion or timeout changes.
- **Validation:** IMP-01–05 reproduce the host issue, preserve the original tests, show 12/12, 7/7 and five consecutive 3/3 runs with only loopback fetches, and restore the image-control failures. IMP-06–10 cover server baseline, unused names, 45 unit checks, architecture and cycles. Both tracked-import checks pass. The architecture suite still lacks NAS-80 (autobyteus-827 B).
- **Limits:** image-control timing and cleanup vary; no physical desktop run. See IMP-05 and the [follow-ups](follow-ups.md). Next: Code Reviewer under the standing user rule, before independent API/E2E validation.
