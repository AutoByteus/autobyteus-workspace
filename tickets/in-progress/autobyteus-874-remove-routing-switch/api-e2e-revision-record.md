# API/E2E revision record — autobyteus-874 round 2

|Revision|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|Implementation Engineer, implementation-handoff.md, IR-001 then IR-002|SR-007…012; ARCH-REV, CRR, DR N/A|N/A|Fail 81.4%|
|API-REV-002|Implementation Engineer, implementation-handoff.md IR-003|CRR-001, SR-013, IR-003; ARCH-REV and DR N/A|Fail 81.4%|Pass 97%|

## API-REV-001 — one run and switch-first setup, 2026-12-18

- Baseline: cb2d159339 → IR-001 7f8b41480b, API f639ef1f22. Founder pause after API-03b (e2c5771b29) was not a result. Resumed on IR-002 49c13cb66d, records 7ef31f0082, API 8ce7babef1. Small / Low direct.
- API-00…04 covered actual owner switches, delegation, peer-independent usage-limit cancellation, archived fresh reader and desktop continuity. API-05…09 added unconfigured peer/local bypass, failure fallback, two-locale setup and eight upgrade comparisons. Updated stored-router-launch, model-routing-delegation, usage-limit-switch-built-server and remote-delegation-two-server (exact paths in report). No removal.
- Real packaged Studio with scripted CLIs and native transport, clean env, local test-owned roots. No real inference, signing, release or deployments. AC-8 awaits Delivery after a pass. No unresolved environment decisions.
- Prior failure resolution: None (first completed result). F-874-01 AC-10 fresh Codex save, Local Fix candidate (implementation); F-874-02 AC-9a saved approval display, Design Impact candidate (Solution Designer). Reviewer to establish origin and ownership; recheck first on rebuild. Keep effective routing unchanged.
- See api-e2e-coverage-investigation.md union, api-e2e-execution-coverage-report.md Cases, AC proof, scorecard, classification and evidence/API-07-settings.log. Repository 84.9%, broader executed, final 81.4%.

## API-REV-002 — first save and saved Auto-approve, 2026-12-18

- Trigger: implementation-handoff.md IR-003, code-review-report.md CRR-001 failure-origin review and design-spec.md SR-013, D-10. Source a1dfceee6f, docs 68a869dec5. Prior Fail 81.4% → Pass 97%.
- F-874-01 Local Fix: resolved API-07c/f, fresh first save from six runtimes, no manual workspace, no run. F-874-02 Design Impact: resolved API-07d, API-06 and API-08, saved true remains visible and disabled, no effective approval. No new failures or blockers.
- API-06b extended tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts in autobyteus-server-ts (1d361b36d5). Also reran MR, UL, actual ARM64 package with fresh roots, renderer and process restarts, previous eight upgrade roots and gates. Preserve unaffected run evidence, especially API-03b. See API-REV-002 in the coverage report and IR-003 in the investigation.
- Small / Low direct; test review Not Required — direct low-risk route. Delivery next. AC-8 remains Delivery's post-merge beta, release workflow and asset proof. No paid calls, signing, rollout or deployment here.
