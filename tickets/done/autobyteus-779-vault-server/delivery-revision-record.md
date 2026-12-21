# Delivery revisions — Key Vault part 2 (autobyteus-779)

| Revision | Trigger | Prior | Result | Record |
| --- | --- | --- | --- | --- |
| DR-001 | CRR-010 at 270bf036a7; Large / High, reviewed | N/A | Blocked: Local Fix | [Release/deployment report](release-deployment-report.md) |
| DR-002 | IR-007 and CRR-012 | Blocked DR-001 | Verified; merged, published and checked v1.5.20-beta.5 | [Release/deployment report](release-deployment-report.md) |

## DR-001 — Initial refresh

- CRR-008, API-REV-006 and CRR-010 cover the pre-merge candidate. Saved confirmed architecture review changes at 025f67cc5c.
- Merge of 150b52b217 stopped in provider-relay-access.ts; see report for the four impact groups. Implementation to resolve, verify, and return via the reviewed route.
- No integrated tree to audit yet. Docs sync, handoff summary, release notes, verification, finalization and beta pending. No user check, push, migration or release action. DEC-043/044/045 remain beta-only evidence limits.
- Terminal return: Blocked; no terminal message. Append the next delivery result after re-entry.

## DR-002 — Verified after the relay merge

IR-007 resolved DR-001. CRR-011/012 and API-REV-007 on the reviewed route, followed by docs-only merge 5bbd16bd20 and green integrated gates. [Evidence audit](release-deployment-report.md), [docs](docs-sync-report.md), [summary](handoff-summary.md) and [notes](release-notes.md) ready. No user recheck; DEC-043/044/045 still untested. Next: finalize and publish one beta under AC-022. Terminal return not yet eligible.

### DR-002 outcome

Ticket f5001aa506 merged into personal at 459c27f0f4. AC-022 passed: saved-key upgrade, release checks, tag 60e7d2903e, all four workflows, 30 assets in the required order, both Docker architectures, TestFlight upload and published notes verified. No stable or hosted deployment. DEC-043/044/045 remain Not Tested. See the [release report](release-deployment-report.md) for proof and cleanup scope. Terminal receipt after pushing this record, updating the main checkout and finishing safe cleanup.
