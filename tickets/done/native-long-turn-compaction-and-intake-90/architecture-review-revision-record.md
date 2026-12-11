# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Large / High) | SR-001, SR-002 | N/A | Fail (Design Impact) | 8.6; 7 (categories 1, 2, 11) | AR-001..AR-009 |
| ARCH-REV-002 | Round 2 / SR-003 revision for ARCH-REV-001 | SR-003 | Fail (Design Impact) | Fail (Design Impact) | 9.8; 8 (category 11) | AR-001..AR-009 resolved; AR-010 (new), AR-011 (new, Low) |
| ARCH-REV-003 | Round 3 / SR-004 revision for ARCH-REV-002 | SR-004 | Fail (Design Impact) | Pass | 10; 10 (all) | AR-010, AR-011 resolved |
| ARCH-REV-004 | Round 4 / SR-005 (IR-001) and SR-006 (83 paused) revisions | SR-005, SR-006 | Pass | Pass | 9.95; 9.5 (category 3) | AR-012 (new, Low) |

## Revision Entries

### ARCH-REV-001 — Initial review of the native long-turn compaction and intake design

- Canonical design review report: `design-review-report.md` (this folder)
- Review round and trigger: round 1; Solution Designer's handoff (`handoff.md`), design-spec at `06588967f0` (the step-5 media clarification sent during the review is included)
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`; N/A
- Relevant solution revision IDs: `SR-001`, `SR-002`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail` — Design Impact
- What changed in the review result or what baseline was established: baseline. Module graph of `autobyteus-ts/src` at base `0d5ff8db68` built with `/tmp/ar90/graph.cjs` (TypeScript AST, two folder levels); later rounds reuse it while the base is unchanged.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High, offer lifecycle), AR-002 (High, termination with a pending offer), AR-003 (High, no-recent plan vs validator), AR-004 (Medium, estimate census), AR-005 (Medium, resend rule two owners), AR-006 (Medium, planned graph), AR-007 (Medium, next_turn removal census), AR-008 (Medium, failure policy per site), AR-009 (Medium, step 4 and 83, resend media)
- Material classification changes: None (Large / High confirmed)
- Score change and the resolved or new findings behind it: baseline 8.6
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: autobyteus-83 still unmerged; RISK-001 live checks limited to Anthropic.

### ARCH-REV-002 — Round 2: SR-003 revision

- Canonical design review report: `design-review-report.md` (this folder)
- Review round and trigger: round 2; Solution Designer's SR-003 revision, design-spec at `f226831449`
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`, `solution-revision-record.md` (SR-003); AR-001..AR-009
- Relevant solution revision IDs: `SR-003` (requirements unchanged at SR-002)
- Prior authoritative decision: `Fail` — Design Impact (ARCH-REV-001, 8.6)
- Current authoritative decision: `Fail` — Design Impact
- What changed in the review result: every round-1 finding is resolved and verified against the code (termination and admission-state fence, runtime stop, memory-ingest trace recording, coordinator and executor, module graph, `next_turn` census rerun). One new Medium from the AR-009 fix (the second refusal's media rule conflicts with AR-005's single owner and does not reach the media it names) and one Low on the executor's interface. Module graph reused (base `0d5ff8db68` unchanged).

#### Prior Finding Resolution

| Finding ID | Prior Severity | Resolution | Evidence In Current Artifacts |
| --- | --- | --- | --- |
| AR-001 | High | Resolved | `design-spec.md:142-148,211,226,389`; `memory-ingest-input-processor.ts:66-103`, `agent-factory.ts:122-123`, `agent-runtime.ts:159-169` |
| AR-002 | High | Resolved | `:149,166,481`; `agent-run-manager.ts:279-280,306`, `agent-run-input-admission-state.ts:76,416`, `agent-run-termination.ts:149` |
| AR-003 | High | Resolved | `:214-217,468-469` |
| AR-004 | Medium | Resolved | `:325,343` |
| AR-005 | Medium | Resolved | `:202` (see AR-010 for the conflicting restore rule) |
| AR-006 | Medium | Resolved | `:317-318,375-377`; graph check in the report |
| AR-007 | Medium | Resolved | `:475-482,504-517`; census rerun |
| AR-008 | Medium | Resolved | `:218-225,586` |
| AR-009 | Medium | Resolved | `:203-205,541` |

- New or remaining finding IDs: AR-010 (Medium, category 11: second size refusal's media rule; MP-004), AR-011 (Low, category 7: executor's projection input and `abandonAttempt` on the `MemoryManager` facade)
- Material classification changes: None (Large / High confirmed)
- Score change and the resolved or new findings behind it: 8.6 → 9.8; categories 1, 2, 5, 6, 10 to 10 (AR-001, AR-002, AR-004..AR-007 resolved); category 7 to 9.5 (AR-011); category 11 from 7 to 8 (AR-003, AR-008, AR-009 resolved; AR-010 new)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: autobyteus-83 still unmerged (steps 4-5 wait for it); RISK-001 live checks limited to Anthropic.

### ARCH-REV-003 — Round 3: SR-004 revision

- Canonical design review report: `design-review-report.md` (this folder)
- Review round and trigger: round 3; Solution Designer's SR-004 revision, design-spec at `dba0d30f8d`
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`, `solution-revision-record.md` (SR-004); AR-010, AR-011
- Relevant solution revision IDs: `SR-004` (requirements unchanged at SR-002)
- Prior authoritative decision: `Fail` — Design Impact (ARCH-REV-002, 9.8)
- Current authoritative decision: `Pass`
- What changed in the review result: the SR-004 diff takes the proposed AR-010 fix and the AR-011 interface corrections. The second-refusal path was walked again against `retireTurn` (no block, so the hard-cap request stays pending into the next turn as requests do today). No new findings.

#### Prior Finding Resolution

| Finding ID | Prior Severity | Resolution | Evidence In Current Artifacts |
| --- | --- | --- | --- |
| AR-010 | Medium | Resolved | `design-spec.md:203` (keep media on every classified size refusal; no count in `LlmPhase`); walk rows `:574`, `:587` |
| AR-011 | Low | Resolved | `:391-392` (`projectedNextRequestTokens` input, `null` after final; `abandonCompactionAttempt`); `:213`, `:219`, `:266` through `memoryManager.*` |

- New or remaining finding IDs: None
- Material classification changes: None (Large / High confirmed)
- Score change and the resolved or new findings behind it: 9.8 → 10; category 7 to 10 (AR-011), category 11 to 10 (AR-010)
- Recommended recipient: Implementation Engineer (informational notice to the Solution Designer)
- Remaining risks or uncertainty: autobyteus-83 still unmerged (steps 4-5 wait for it, RISK-003); RISK-001 live checks limited to Anthropic.

### ARCH-REV-004 — Round 4: SR-005 (summary input bound) and SR-006 (failed-call input rule)

- Canonical design review report: `design-review-report.md` (this folder)
- Review round and trigger: round 4; Solution Designer's SR-005 revision from the implementation's IR-001 report and SR-006 after the user paused autobyteus-83, reviewed together at `0f54c60f8a` (a first draft of this entry, committed as `fabfa482df` against `7206efb11c` before SR-006 arrived, was never handed off)
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`, `solution-revision-record.md` (SR-005, SR-006), `requirements-doc.md` (SR-006: REQ-013, AC-012, DEC-012); implementation engineer, `implementation-handoff.md` (IR-001 Known Risks); no prior open findings
- Relevant solution revision IDs: `SR-005`, `SR-006` (requirements SR-006)
- Prior authoritative decision: `Pass` (ARCH-REV-003, 10)
- Current authoritative decision: `Pass`
- What changed in the review result: the `partial` plan shape (planner-owned transcript capacity, validator acceptance < pre-compaction size, `cannot_fit` for a single oversized oldest unit) and the finalized-size correction pass against the implemented summary port, summarizer and transcript renderer. The three accepted implementation decisions need no design change. SR-006's step 4a (append and persist each accepted input before the recovery snapshot; the restore removes media unless `keep`) passes against the branch's assembler, recovery boundary and `LlmPhase` settle paths; steps 4 and 5 no longer wait for 83. One Low (AR-012): the "cached attempt skipped by construction" line is not always true; leave it to the existing fit check.

#### Prior Finding Resolution

| Finding ID | Prior Severity | Resolution | Evidence In Current Artifacts |
| --- | --- | --- | --- |
| AR-001..AR-011 | — | Remain resolved | SR-005 changes DS-003, the planner and validator rows and two walk rows; SR-006 changes the assembler rule, DS-005's ordering note, the Change Sequence and RISK-003. AR-001 (taken offers on a failed call) and AR-009/AR-010 (media on the resend) were rechecked against the new rule and hold |

- New or remaining finding IDs: AR-012 (Low, category 3)
- Material classification changes: None (Large / High confirmed)
- Score change and the resolved or new findings behind it: 10 → 9.95; category 3 to 9.5 (AR-012)
- Recommended recipient: Implementation Engineer (informational notice to the Solution Designer)
- Remaining risks or uncertainty: the `partial` capacity bound is an estimate (residual risk in the report); autobyteus-83 paused (its rule is carried here; RISK-003 if it resumes).
