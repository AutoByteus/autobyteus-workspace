# Implementation revision record · autobyteus-133

| Revision | Trigger | Triggering findings | Classification | Related revisions | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design review](design-review-report.md) round 1 | N/A | Initial Baseline | SR-001–003, ARCH-REV-001; CRR / API-REV / DR N/A | Design Impact DI-001 |
| IR-002 | Solution Designer SR-004 and [architecture re-review](design-review-report.md) round 2 | DI-001; AR-001, AR-002 Low (records) | Design Impact resolved | SR-001–005, ARCH-REV-001/002; CRR / API-REV / DR N/A | Ready for independent Code Review |

## IR-001 · Check all five importers before the move

- Prior: N/A → **Design Impact DI-001** to Solution Designer. Small/Low retained for reviewed scope. ARCH-REV-001 passed without findings.
- UC-001–003 / REQ-001–003: the exact diff and ES-module proof in AC-002 conflict with Principle 17 in the importers. No requested behavior change.
- Delta: [test impact plan and handoff](implementation-handoff.md), IMP-00/01 evidence only; no source, test or feature-doc edits.
- Offline frozen setup passed. [IMP-01](evidence/IMP-01-exports.log) found two runtime and seven type export modifiers without importers. Removing just the runtime modifiers would change each output by seven bytes. Two further test-only reset hooks have callers and need an explicit isolation decision.
- Limit: revised removal plan and scope needed before implementation, AC-001–003 validation and independent code review.

## IR-002 · Move the Host rule, then narrow unused exports

- Prior: IR-001 Design Impact DI-001 → **ready for Code Review** under DEC-005. [SR-004/005](solution-revision-record.md), [ARCH-REV-002](architecture-review-revision-record.md). Small/Low unchanged. SR-005 resolved AR-001 and AR-002 through DEC-007 and FU-002/003, not wider source edits.
- UC-001–003 / REQ-001–004: `1996a82c1b` moves `request-host-name.ts` from api/security into node-access/domain, updates its five callers, one test import and the remote-access doc. `2eecbdee03` removes nine unused export modifiers from four of those callers only. No behavior changes.
- [Proofs](implementation-handoff.md): R100, exact ES module and declaration checks (0 declaration errors each), 80/222/256 cycle totals with no new pairs or findings. 244 tests passed including all 6 E9 unit files. Server diagnostics byte-identical to base.
- Limitations: FU-001 NAS-80 fails unchanged before/after. Code Reviewer next, then API/E2E completes the 4 E9 integrations, 3 E2E files (one gated) and broader validation. No release.
