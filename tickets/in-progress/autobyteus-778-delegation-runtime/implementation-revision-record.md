# Implementation revision record — autobyteus-778

## Revision index

| ID | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design review](design-review-report.md), ARCH-REV-004 | N/A | Initial Baseline | SR-007 / ARCH-REV-004; CRR, API-REV, DR N/A | Ready for independent source review |
| IR-002 | Code Reviewer, CRR-001 | CR-001..004 | Local Fix | SR-007 / ARCH-REV-004 / CRR-001; API-REV, DR N/A | Ready for targeted source review |

## IR-001 — Explicit local launch choices

- Initial implementation; prior result and triggering findings N/A. ARCH-REV-003 allowed the transport-first work; ARCH-REV-004 approved DEC-010 before launch logic. Requirements REQ-001–010; UC-006 intentionally removed. No later review or validation revision yet.
- Current authority: code through 2504a5f503 and [implementation handoff](implementation-handoff.md). Establishes the baseline for review. Server discovery, delegation admission, runtime facts, routing bypass, source persistence and results; rebuilt contracts; Settings and conversation UI; tools, glossary, docs and focused tests.
- [Evidence](evidence/) 1cb54e745b: native and scripted MCP transport first, resolver/peer/strict-choice checks, source and DTO tests, Nuxt and rendered browser interactions, guards and narrow type checks. Earlier assertion and fixture failures corrected. Full package typecheck after corrections, full suites and integrated validation still pending under the machine-load rule. No provider or release run.
- Large / High confirmed. Code Review next. Residual risk: external client behavior, facts latency, delayed/restore and real conversation journeys. No launch choice where the report service is absent.

## IR-002 — Consistent member source, multi-field refusals and tool text pins

- Trigger: Code Reviewer [report](code-review-report.md), [record](code-review-revision-record.md), CRR-001 (fc9e88a1e3). Local Fix CR-001/002/003/004. Prior: IR-001 failed review. Current: corrected in d954513e5a; independent targeted review required. SR-007 / ARCH-REV-004; API-REV and DR N/A.
- Why: non-following configured members could appear unrecorded in the result only, two pins retained old list text, multi-setting errors omitted keys and the error exposed an unused field. REQ-004/006/008/009/010; AC-001/005/007–009.
- CR-001: shared effectiveMemberLaunchSource in launch-configuration-source.ts, used by delegated-launch-list.ts, run-tree-records.ts and remote-delegation-receiver.ts. A configured non-follower regression checks the actual result.
- CR-002: updated discovery unit and remote two-server text expectations and optional-parameter assertion. Wider search found the delegation description's SHA and vocabulary rule too. Preserved that rule, clarified model id vs display name, refreshed SHA. No E2E scenario authored or run.
- CR-003: explainSettingErrors in model-config-schema-validation.ts reuses the value validator against public constraints after rejection. RuntimeChoiceCheck names invalid paths and allowed values; multi-setting regression checks one and two errors. No extra usability calls. CR-004: problems is constructor-local.
- Evidence f29d520ce5, IMP-17–22. Reproduced failures then focused regression and complete agent-tools folder passed. Narrow type checks within baseline. Machine load prevented the full unit suite at the run decision; package gates and actual two-server E2E still downstream. Large/High remains; return to Code Review.
