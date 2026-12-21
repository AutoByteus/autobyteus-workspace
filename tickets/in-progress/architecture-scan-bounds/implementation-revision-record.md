# Implementation revision record · autobyteus-144

| Revision | Trigger | Triggering findings | Classification | Related records | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [round 2](design-review-report.md) | N/A | Initial Baseline · Small / Low | [SR-001–003](solution-revision-record.md), [ARCH-REV-001–002](architecture-review-revision-record.md); CRR/API-REV/DR N/A | Design Impact DI-001 → Solution Designer |
| IR-002 | Architecture Reviewer, [round 3](design-review-report.md) after SR-004 | DI-001 | Design Impact resolved · Small / Low | [SR-001–005](solution-revision-record.md), [ARCH-REV-001–003](architecture-review-revision-record.md); CRR/API-REV/DR N/A | Ready for independent Code Review |

## IR-001 · Shared bound applied; generated baseline change needed

Prior N/A. [Current handoff](implementation-handoff.md), plan `7a6b65aab0`, tests `6f0988be1b` on `2e9eb4e7d2`. UC-001/002 and REQ-001–005: shared 60 s timeout on 27 cases, 30 uncalled declarations removed. IMP-03 confirms all 86 case bodies are unchanged. IMP-04: AC-004's expected drop of 5 errors trips the baseline gate. Scope and fresh-start obligations need updating before the separate generated baseline shrink; no baseline edit made.

## IR-002 · Shrink only the two stale error counts

Prior DI-001 `63bac03b7f`. SR-004 `26a3b2d4eb` and ARCH-REV-003 `864ffeeed5` approved a separate generated shrink for REQ-005, AC-004 and AC-006. SR-005 `b5336d420f` corrected AR-004 (wording). [Current handoff](implementation-handoff.md) and `4bb7fc5d66`: only the APC and AFB entries removed; no other change to the tested patch. The gate passed with 0 production errors; the remaining 840 test errors are identical. Fresh frozen install and both typechecks passed.

AC-001–005: 27 shared limits, all 86 case bodies intact. No timeouts with 1 s architecture default or in the full unit suite. Failures match the base: NAS-80 and seven migration-order assertions (827 B/C). See FU-001/002 for the cache and proposed wording. No rule change. Independent Code Review next under the standing rule.
