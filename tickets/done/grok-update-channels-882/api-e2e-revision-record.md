# API/E2E revision record · autobyteus-882

|Revision|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|Implementation handoff, direct Medium / Low, round 1|SR-003/004 + delivery addendum SR-005; IR-002; no independent reviews|N/A|Pass 97%|
|API-REV-002|Code Reviewer CRR-003, part two|SR-010–013, ARCH-REV-003, IR-003/004; SR-014 pending|Pass 97% (part one)|Fail 86%|
|API-REV-003|CRR-006, APIF-001 rerun|SR-014–017, IR-005/006, CRR-005/006|Fail 86%|Fail 87%|

### API-REV-001 — Explicit local Switch, remote instruction
- First result. IR-001 work was paused, not a result. IR-002 supersedes it: AC-001…014. See implementation-handoff.md and solution-revision-record.md. Only ticket docs changed after the final test commit, for the downstream beta.
- Durable paths and reasons in api-e2e-execution-coverage-report.md, Scope: e838c652e2 server harness, fake CLI, HTTP and Settings probe; e256b0f2db regular data files only; 3487477c00 separate success text from probe verdict. No deleted tests.
- API-01b uses IR-002 evidence in place of superseded 01; 02–07 cover project, HTTP, demo, type gates, two-node browser, real signed-out installations and clean unsigned desktop build. Commands and markers in Cases; selection, inventory and validity decisions in api-e2e-coverage-investigation.md. Progress log includes interrupted work.
- Prior failure resolution: none. Within round: corrected two probe reporting/setup issues (05a/b → 05c) and canonicalized temporary server path (06b → 06c). No outstanding change-related failures. Existing unrelated exclusions named in Cases.
- Next: Delivery Engineer. AC-015/016 only after merge; unsigned build does not verify a published release. No signed-in real switch (FU-002), paid invocation or changes to node-installed Grok distribution (FU-001).

### API-REV-002 — Real agent runs on both Grok lines
- Medium / High. CRR-003 in code-review-report.md triggered part-two validation. Unchanged earlier Switch evidence, no prior API failure. CR-001 first tool and CR-002 early exit verified on real versions.
- API-08/09 pre-fix reproduction/isolation and API-10–15, paths and receipts in the execution report, part two. Added real lifecycle, usage and relay checks, limits fallback and separately gated signed-in turn. No coverage removed. Official installers, disposable homes, Studio HTTP and streams, local model, no real account.
- APIF-001: AC-022 real 2.x background reply never ends, unlike 1.x; 12e/f, 13b. Recommend focused failure-origin review, then implementation rework. Fail 86%. SR-014 replaced the earlier evidence waiver during reporting; AC-025 and the single signed-in turn are open. Rerun plan and confidence in the report. Release hold unchanged.

### API-REV-003 — command wakes, joined messages, goals and real account decision
- Medium / High, CRR-006 handoff. APIF-001 resolved, CR-001/002/004 confirmed on both real versions. API-12i 41 passed unfiltered. Changes in 22f7e061bf, e3c241d30f, 5a5f5f731b and interim API-15b f3b87475f0: see Changes and controls in the execution report, plus the API-REV-002 and interim paths. No test removed. No production changes.
- API-13d/e setup and scripted client failures corrected and rerun. EX-01 baseline fix under Rule 9, FU-009 withdrawn. API-13i interrupted by host sleep, 13i2 full repeat green. Gates, clean clone and unsigned desktop 16 pass.
- **New APIF-002**. One signed-in attempt under revised DEC-016: marker mismatch. Do not retry. Plan read successful but U-3 still indistinguishable. Tool and U-4 not verified on real account. See API-15c-signed.txt and Acceptance-Criteria Proof. Fail 87%, focused failure-origin review. Return to Solution Designer before any further live work. No release.

### API-REV-004 — DEC-019 local controls, awaiting user decision
- Medium / High. SR-018 after CRR-007. Correction: DEC-013 permitted only reading limits, not API-15c. That case stays failed. APIF-002 origin remains unclear. No account or session access this round.
- CR-006 Local Fix: 5a625fef26, 7856706ec3. Paths and evidence in the execution report API-REV-004. API-15d3: all seven requested controls plus two negatives and the ordinary first case passed against real Grok 2.0.25 with a local model. API-14j green after narrowing the query variable type. Reuse earlier unchanged coverage. No product changes.
- Blocked 88%. API-15e Not Tested, U-4/U-6 and signed-in tool proof open pending explicit user decision via Solution Designer. U-3 remains before tag. No handoff, merge or release.

### API-REV-005 — DEC-019 signed-in proof
- Medium / High, SR-018 approval d3e4092c83. Reopened API-15e only. No software changes; reuse API-REV-003/004 as in the final report. One authorized signed-in turn passed all three predicates, with other text before the marker. Nonzero plain usage matched raw only; U-3 settled. U-4/U-6 proven. On-demand unchanged. Evidence API-15e-signed.txt.
- CR-006 fixed, APIF-002 evidence gap closed, original API-15c remains Fail without attribution. No repeat. Pass 98%, broader validation Required and complete. Proportional cumulative test review next. Release hold unchanged; Delivery owns integrated checks and AC-030, AC-015/016.
