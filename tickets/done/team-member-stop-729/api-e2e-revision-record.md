# API/E2E Revision Record
## Revision Index
|Revision|Trigger|Upstream|Prior|Current|
|---|---|---|---|---|
|API-REV-001|code-review-report.md round 2|SR-017 → SR-018 / ARCH-REV-005 / IR-002 / CRR-002|N/A|Fail, 64.3%|
|API-REV-002|code-review-report.md CRR-005|SR-018 / ARCH-REV-005 / IR-004 / CRR-005|Fail, 64.3%|Fail, 78.6%|
|API-REV-003|code-review-report.md CRR-007|SR-019 → SR-020 / ARCH-REV-005 / IR-005 / CRR-007|Fail, 78.6%|Pass, 95.0%|
|API-REV-004|api-e2e-test-review-report.md CRR-008|SR-020 / ARCH-REV-005 / IR-005 / CRR-008|Pass, 95.0%; test review Fail|Pass, 95.0%|

## Revision Entries
### API-REV-001 — Studio stop/save paths and missing manager registration
- First validation. H preflight led to DEC-020, not risk acceptance. H1 failed REQ-021; actual AC-034 chat blocked. Code Reviewer to classify, recommended Implementation Engineer step 5d.
- Eight durable files (d7f22c4af6; execution report lists paths): real B, C and C2; browser/phone rewrites syntax-checked only. No removals. A and G1/G2 evidence available. Exact commands, build, cleanup and evidence under execution report Cases; investigation updated for the decision.
- Prior failure resolution: None. Recheck H1 first with the actual new branch; then H. Complete C3, D/E/F and G, preserving prior results only where unchanged. No test review pass requested.

### API-REV-002 — AC-034 live failure on d1c91f2

- Prior failure: H1 **resolved**; four registrations exactly once. Reused B/C/C2 and A because Studio source is unchanged since 33757900d1. No founder-owned checkout, merge or push. DEC-020 requires actual live evidence.
- Durable additions: DCM-729/731/732 (3ff45a7664), DCM-733 (30c0d4c041), typed receiver check (fb73d1a498); updated AFS-003, delegated-launch-defaults and the desktop adapter (5b20e8aa32). No removals. See execution report for full paths. H2–H5 temporary external-package live chats; evidence/api/H2-method.md describes reproduction. Post-repository 74.3%; final 78.6%, **Fail**, preliminary manager instruction/activation issue, request Code Reviewer failure-origin review only.
- H2/H4 did not save; H3 saved exactly the requested choice but did not continue interrupted work; H5 **started a stopped Team before showing settings and receiving yes**. H5-worker.log records session/load, not worker completion; H5.log shows inactive then active twice and an activation timeout. Skill text present (H3-skill and H5-skill). No rejected test permissions explain these decisions.
- Other checks: C3a–d/f, D1, E3 passed. G6 interrupted during ZIP by host update; app verifiers passed. E1 harness prerequisite resolved by E2. G9 caught test-only TS18046, fixed in fb73d1a498. C3f and G10 focused rechecks passed; full gate still pending. See Cases for commands and continuation list. No delivery recommendation. Recheck H first on a reviewed fix; then complete remaining connected copy, preview/remote, tool and gate cases before any pass.

### API-REV-003 — reviewed manager ae70cd6 and remaining connected checks

- Trigger: IR-005 / CRR-007. No Studio product changes or base merge; retained unaffected A/B/C, D1 and E3 evidence. Rechecked H first using H1r3, a clean package, the updated skill and a worker that answers session/load. See H-method-r3.md. DEC-021 fixed six required chats plus four diagnostics; no replacement, retry or fallback.
- Updated investigation, execution report Cases, Acceptance-Criteria Proof, confidence and durable paths, and progress log. Commands and environments are in those rows and evidence/api. Test delta: 76a41f92f6 and c23e0501b8 (DCM-733–736), 9ec0bf6969 and eb0a05fa99 (DCP-005, AFS-003/729), b36b758b47 (MSP-729-1). No removed paths.
- Broader execution required and completed: 74.3% after repository evidence to 95.0% after connected validation. No open required-case failure. Large / High → Code Reviewer for proportional test review, including the initial d7f22c4af6 changes.

|Prior case|Previous finding|Resolution|Evidence cases|
|---|---|---|---|
|H2, H4|Delegation instead of save|All required change requests ask before interruption and persist the requested choice.|H2f, H4f1/2|
|H3|Interrupted engineer not continued|Status checked, interrupted member messaged, worker response observed.|H3f, H2f, H4f1/2|
|H5|Unapproved activation|All four required stopped-Team checks stayed inactive through settings and approval request, then completed after yes.|H4f1/2, H5f1/2|
|G6, G9|Interrupted ZIP; new test typing error|Clean package completed; test typing fixed. G12 new typing issue also fixed.|G6r3, G13, G17|
|D2/3, E4–6|Fixture navigation and assertions: label hydration, translated status, menu, confirmed Save destination|Corrected tests and checked canonical launches, including undo and Cancel. Retained passing D2 copy cases.|D3–5, E7|

**Limit, not resolved across models:** mini diagnostics H4m/H5m failed 2/2 on resume approval. DEC-022 is the founder's decision before any manager-branch merge. Default Antigravity untested; instructions alone are not enforcement (FU-729-17). R07 logged-in journey not run; see F-R07 for alternative evidence. No release or merge requested.

### API-REV-004 — test corrections after CRR-008

- Reviewed API-REV-003 and CRR-008. The earlier acceptance results stand. No product changes, base merge, manager rerun or changes to the broader evidence decision. Updated investigation, execution report Cases, Acceptance-Criteria Proof and durable paths, and progress. Commands and fixture details in evidence/api/TR*.log.
- 9bbbd0988b..0cd729246c: nine corrected paths listed in the execution report, none removed. Reuse 20/20 DCM from CRR-008 (comments only). Prior 95.0%, current Pass 95.0%. No new unresolved finding. Large / High → Code Reviewer for correction review only. DEC-022, untested default manager runtime and F-R07 limits unchanged.

|Prior finding|Classification|Resolution|Evidence|
|---|---|---|---|
|TR-001|Stale Team rules; baseline Agent fixture|06cf2e1d45 and cc554df6cd baseline fixes for selection input, required model option and unserved startup calls. cdc9b0912c verifies reviewer confirmation and four patches. All six pass without browser errors.|TR1 → TR1b|
|TR-002|Stale copy hint and source attribution|cdc9b0912c distinguishes one Agent from Team members; DC-12 source hidden in card but reason saved and notices intact. Copy and draft passed first; crew passed targeted rerun.|TR2build, TR2 → TR2b|
|TR-003|Low, discovery|0cd729246c corrects focused script and headers. Selector matches all registered AFS cases.|TR3 and TR3catalog|
