# API/E2E revision record · autobyteus-882

|Revision|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|Implementation handoff, direct Medium / Low, round 1|SR-003/004 + delivery addendum SR-005; IR-002; no independent reviews|N/A|Pass 97%|
|API-REV-002|Code Reviewer CRR-003, part two|SR-010–013, ARCH-REV-003, IR-003/004; SR-014 pending|Pass 97% (part one)|Fail 86%|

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
