# Implementation revision record — autobyteus-778

## Revision index

| ID | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design review](design-review-report.md), ARCH-REV-004 | N/A | Initial Baseline | SR-007 / ARCH-REV-004; CRR, API-REV, DR N/A | Ready for independent source review |
| IR-002 | Code Reviewer, CRR-001 | CR-001..004 | Local Fix | SR-007 / ARCH-REV-004 / CRR-001; API-REV, DR N/A | Ready for targeted source review |
| IR-003 | Code Reviewer, CRR-003 failure-origin review | API-F01, CR-005 | Local Fix | SR-007 / ARCH-REV-004 / CRR-003 / API-REV-001; DR N/A | Ready for targeted source review |
| IR-004 | Code Reviewer, CRR-005 failure-origin review | API-F02, CR-006 | Local Fix | SR-007 / ARCH-REV-004 / CRR-005 / API-REV-002; DR N/A | Server typecheck Pass; targeted review requested |
| IR-005 | Code Reviewer, CRR-007 failure-origin review | API-F03, CR-007 | Local Fix | SR-007 / ARCH-REV-004 / CRR-007 / API-REV-003; DR N/A | Local asset checks passed; ready for targeted review |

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

## IR-003 — Read completed Antigravity tool receipts

- Trigger: [CRR-003](code-review-report.md) ([review history](code-review-revision-record.md), 23f3cd52d6) classified [API-F01](api-e2e-execution-coverage-report.md) from [API-REV-001](api-e2e-revision-record.md) as implementation-owned CR-005. Prior IR-002 passed CRR-002 (CR-001..004 resolved), then API-08W failed. Current Local Fix at 89bbac4d37; targeted independent review required. SR-007, ARCH-REV-004, DR N/A. Large / High confirmed.
- UC-009/013, REQ-008/009, AC-008, DS-007: the card missed the AGY success wrapper captured in API-08S. In autobyteus-web/utils/toolResultRecord.ts unwrap a completed provider result once, decoding its output before the usual MCP/native handling. No server, schema, delegation parser, or component changes. Added toolCardPresentation and computerToolResult unit cases.
- Evidence ba51fafad0, IMP-23–26: reproduced zero rows before the fix, 43 tests passed including the original three-row assertion, two narrow rendered layouts checked, web guards and changed-file diagnostics clean. Next: Code Review for CR-005, then API/E2E reruns API-08W and continues under DEC-011. No package or live-client claims.

## IR-004 — Shrink the server typecheck baseline

- Trigger: [CRR-005](code-review-report.md) ([review history](code-review-revision-record.md), b1b62956c6), [API-REV-002](api-e2e-revision-record.md) / [API-F02](api-e2e-execution-coverage-report.md). Prior: IR-003 passed CRR-004 and API-08W, but API-10B/C exposed five stale counts. Local Fix CR-006: earlier scope checks screened only for growth; a lower count fails too. SR-007, ARCH-REV-004, DR N/A.
- Delta 528da999bf: only autobyteus-server-ts/typecheck-baseline.json, generated by the full package updater, no manual counts. Two entries reduced to 1 and three removed. No behavior changes to UC-001–013; required package gate across AC-001–009. No base merge.
- Current result: full server typecheck passed after the baseline commit. Evidence f0b3ce4b49 (IMP-27–29); under amended DEC-011, serialized update at 1-minute load 28.61 and typecheck at 38.32. Zero production errors and exact test baseline 857 in 280 files (was 869 in 283). No additional or increased entries.
- Remains Large / High. Targeted review of CR-006 next, then API/E2E reruns API-10B/C and continues the outstanding DEC-011 checks. No independent sign-off claimed.

## IR-005 — Bundle the expanded-state chevron

- Trigger: [CRR-007](code-review-report.md) ([review history](code-review-revision-record.md), f2549f7b7b), API-F03 from [API-REV-003](api-e2e-revision-record.md). Local Fix CR-007; SR-007 / ARCH-REV-004; DR N/A. Prior: IR-004 passed CRR-006, but API-05NR/IC/IX exposed the missing local icon. UC-009/013, REQ-009, AC-008, DS-007.
- Delta 0c4216d01b: regenerated only autobyteus-web/assets/icons/phone-icon-bundle.json using icons:build. The one addition is heroicons:chevron-up. The previous fixture used a full upstream collection, so it did not catch that the production local-only registry lacked this icon.
- Evidence 6ec63dfd5c, IMP-30–34: reproduced stale asset, verified exact JSON delta, icons:check and all three bundle assertions passed, 25 tests green with ToolCallIndicator. The actual local icon plugin rendered both SVGs using keyboard and touch in a narrow Chrome fixture with no network or console errors.
- Large / High confirmed. Targeted review of CR-007 next; API/E2E still owns independent verification and the fresh unsigned package and packaged desktop and whole phone checks under amended DEC-011.

## IR-006 — Integrate personal and resolve the phone conflicts

- Trigger: [Delivery DR-001](delivery-revision-record.md), [integration report](release-deployment-report.md), Local Fix (two UU paths; no numbered CR finding). Prior: IR-005 passed CRR-008, CRR-009 separated FU-005, [API-REV-004](api-e2e-revision-record.md) and [CRR-010](api-e2e-test-review-report.md) passed before integration; delivery blocked. ARCH-REV-004 / design SR-007 unchanged; requirements SR-008 adds only delivery's beta obligation (REQ-011 / AC-010).
- Delta: bfaeb3a7cc completes the open merge of 441b6f8666 into 2bfccf8753. Regenerated phone-icon-bundle.json for AC-008 and Configure. One scoped holdContinue gate in mobile-turn-failure-cases.mjs preserves both phone orders, action checks and turn-specific replies. The incoming module-cycles gate failed on a type-only reverse import at two depths; ddab42d541 isolates the input of choiceTargetOfPlan in runtime-choice-matching.ts without changing object identity or DS-002/003/006 behavior (catalog selection and team read).
- Current: integrated implementation checks pass (0c96ccafd5, IMP-35–45; [four-group plan and dependency dispositions](implementation-handoff.md)). Server 586 tests, web 68, zero production type errors, no new reciprocal pairs. Large / High confirmed. Targeted review next, then reached API, desktop and phone cases. No post-merge E2E or delivery verdict here.
