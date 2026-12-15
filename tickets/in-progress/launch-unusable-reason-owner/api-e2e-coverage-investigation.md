# Coverage investigation · autobyteus-118 / Task 98 Round 21
2026-12-15 · SR-001/002 revised by SR-003 (DI-001), E1–12, ARCH-REV-001/002, IR-001/002, CRR-001. Small / Low; AR-001 resolved. Review tip 890ff292bb vs 95ab764bdb. git diff --name-only 4c3f8e80a1 HEAD -- ':!tickets' empty. No merge. Reuse 4c3f8e80a1 checks, and b94d7beae3 only per IR-002 impact: only an unused export removed, affected runtime record consumers retested in IMP-14. No double-counting.

## Boundary and supported scenarios
S = autobyteus-server-ts. Changed UC-001: verdict reason type in an import-free leaf, collaboration extends it with router-only values. Preserved UC-002/003: unusable launch, skipped configured layer or router, notes and recorded launch reasons. Include runtime-only missing model per AR-001. UC-004: current record reader accepts existing reasons and layer values. SR-003 allows deletion of the unused current constant only, not a frozen export or active list. No persisted data transition or compatibility layer. No renderer, provider or shell changes. No fresh-build trigger: no new cross-package import, contract package, generated file, operation or build input.

## Execution discovery
Root AGENTS.md, TESTING.md (clean environment, scripted AGY fixture, case selection, gates and fresh start), S/AGENTS.md and TEST-CATALOG.md. No closer testing guide. Root and S/package.json; S/vitest.config.ts serialized forks, test setup isolation, Prisma reset and test launch credentials. Use env -i, scratch HOME/TMPDIR, both pnpm pins in offline Corepack, private loopback, one worker. No live CLI, credentials or user node. IMP-02 prepares source only; build final server for dist/app.js. Both gated files document RUN_AGY_FAILURE_E2E=1 with ANTIGRAVITY_CLI_COMMAND pointing at S/tests/fixtures/agy-failure-cli.mjs. Use only this scripted gate per TESTING.md; no inference. Test harnesses allocate ports, disposable data and own teardown. Remove scratch wrapper, logs and caches after recording.

## Planned cases and durable coverage
| Case | Scenario and criteria | Evidence choice |
|---|---|---|
| API-01 | UC-001/003/004 REQ-001/002/004 AC-001/003 | Reused IMP-10/13/18 for dead references, exact union and negative control, import/emit comparisons and storage exclusions |
| API-02 | UC-002–004 REQ-002/003 AC-002/004 | Reused IMP-03/04/14: launch-usability-check, resolver variants, notes, router, membership, collaboration and record/readback cases Still Valid. IMP-14 supersedes four overlapping cases. Verify coverage of all values |
| API-03 | UC-003/004 AC-003/004 | Project server build on final code, required for scripted contract stories |
| API-04 | UC-004 REQ-002/004 AC-003 | Temporary Node probe only: parse each known fallback in current built reader, check exact active list and absence of removed export. Existing record and static equality coverage sufficient durably |
| API-05 | UC-002–004 AC-002/004 | Existing delegated-launch-config-defaults E2E Still Valid: fallback notes and stored launches after restore, isolated scripted CLI |
| API-06 | UC-002/003 AC-004 | Existing collaboration-contract-stories E2E Still Valid: real built studio and peer delegation with scripted CLI |
| API-07 | All REQ-003 AC-004 | Reused IMP-15/16/17a–c final typechecks and cheap gates |
| API-08 | UC-001 REQ-001/003 AC-001 | Review-tip ticket graph with explicit DEC-003 dispositions and three web guards |

No new durable tests per DEC-004. No test imports the removed constant. No stale tests or unresolved ambiguities. No broader suite or live provider requirement.

## New evidence and origin control
API-06 §5.1 S1 rejected an extra result[0].launches field. This exact-key assertion is now **Unclear** as an oracle for new delegation results: the base schema allows launches, and its serializer emits the field when supplied. No in-scope change to either. Keep the failing file unmodified; no broad sweep. Add API-09, failure-origin diagnostic only: build the server package archived from 95ab764bdb in a private mount using the same installed dependencies. Repeat the failing stories under the same scripted CLI gate, compare unexpected fields and state IDs. Then request independent failure-origin review. Do not mask failures with a disabled gate.

API-09 reproduced both unexpected differences (S1 and U3) on the base. The story names launch-usability-check.ts in its explanation for a known llmConfig difference at line 224; the observed unexpected difference is instead the set of fields in a successful delegate_task result. Suspect pre-existing stale fixture, not a launch-reason regression. Preserve the oracle until independent origin and scope review, including whether AC-004 needs a prerequisite.

## CRR-002 disposition · API-REV-002
The review traced both failures to stale expected delegation results after ad23a1cde5. Classify that oracle as stale, outside the ticket (urgent FU-001). Keep both failures and their control evidence. The ordinary AC-004 selection excludes this file by its own gate (E7, SD-01-measure.log:134–136, unchanged test lines 34–35); line 224 is an explanation, not a launch-reason assertion. The reason-specific tests remain valid. No change outside tickets from 890ff292bb to 7bc566a526; reuse the executions. No need to turn off a gate or repeat a deterministic failure.
