# API/E2E Revision Record
## Revision Index
|Revision|Trigger|Upstream|Prior|Current|
|---|---|---|---|---|
|API-REV-001|code-review-report.md round 2|SR-017 → SR-018 / ARCH-REV-005 / IR-002 / CRR-002|N/A|Fail, 64.3%|
|API-REV-002|code-review-report.md CRR-005|SR-018 / ARCH-REV-005 / IR-004 / CRR-005|Fail, 64.3%|Fail, 78.6%|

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
