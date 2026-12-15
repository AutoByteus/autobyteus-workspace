# autobyteus-844 — application chat model change and continuation

**DR-002 — AC-001–016 verified.** Integrated product ba2c8579a1; beta v1.5.18-beta.1, four SDKs 0.5.0, [prerequisite](../autobyteus-844-tavily-test-vault/handoff-summary.md), Lead Radar v1.3.0 e395d8e and signed listing 8c5ddcd. One approved real search passed. Isolated update from 1.2.2 preserved work and ran 1.3.0, fresh install also passed. No stable AutoByteus cut or change to installed apps. [Final release evidence](release-deployment-report.md). The earlier hold below is historical.

## Previous checkpoints

Large / High. SR-006 → ARCH-REV-003 Pass → IR-002 → CRR-002 Pass → API-REV-001 95% → CRR-003 Pass. SR-007 adds delivery only. The new panel keeps the failure, can continue once (including a change of runtime) without replay and permits an idle model change for this conversation alone. Lead Radar uses the search work queue. Old node/app combinations retain the original behavior. No data migration.

- Integration: 8491bc9549 plus origin/personal 940936fd26 → c035ab8fb0, then the release records through 8606de951c. No 771. Lead Radar 81d0c87 on main 20900be. Evidence and impact checks sufficient for AC-001–015; no user check. See [report](release-deployment-report.md), [docs](docs-sync-report.md), [notes](release-notes.md), [revisions](delivery-revision-record.md).
- AC-016: beta only → SDK 0.5.0 → Lead Radar 1.3.0 → listing and isolated 1.2.2 update. Stop on any failure. No stable release or changes to the founder's running node. PRQ-001 blocks the app's live gate and publication, not steps 1–2. Do not substitute scripted searches or environment keys.
- Retain [FU-001/002](follow-ups.md). If 771 lands second its integration owns the two root-aware calls and comparison, including the Team root for members. See the report for the current gate; archiving is not release completion.

Final refresh to personal a4048795bb (943e6df8f6) changes only unrelated test and records. Cheap gates pass, same verification.

AC-016(1–2) verified: personal fa9c1daaa4, AutoByteus v1.5.18-beta.1 (8016b7327c), all four SDK packages 0.5.0 (fa9c1daaa4). No stable cut. AC-016(3–4) not released.

**DR-001 Blocked at PRQ-001.** Lead Radar main fast-forwarded to 8296d1d. Built on published SDK 0.5.0: 273 unit + 42 gated passed, plus live Codex with stub Tavily. Archive held separately (see release report); no real Tavily, no 1.3.0 tag or listing. Resume with Solution Designer after prerequisite. Do not close this ticket from the archive location alone.
