# autobyteus-844 — application chat model change and continuation

Large / High. SR-006 → ARCH-REV-003 Pass → IR-002 → CRR-002 Pass → API-REV-001 95% → CRR-003 Pass. SR-007 adds delivery only. The new panel keeps the failure, can continue once (including a change of runtime) without replay and permits an idle model change for this conversation alone. Lead Radar uses the search work queue. Old node/app combinations retain the original behavior. No data migration.

- Integration: 8491bc9549 plus origin/personal 940936fd26 → c035ab8fb0, then the release records through 8606de951c. No 771. Lead Radar 81d0c87 on main 20900be. Evidence and impact checks sufficient for AC-001–015; no user check. See [report](release-deployment-report.md), [docs](docs-sync-report.md), [notes](release-notes.md), [revisions](delivery-revision-record.md).
- AC-016: beta only → SDK 0.5.0 → Lead Radar 1.3.0 → listing and isolated 1.2.2 update. Stop on any failure. No stable release or changes to the founder's running node. PRQ-001 blocks the app's live gate and publication, not steps 1–2. Do not substitute scripted searches or environment keys.
- Retain [FU-001/002](follow-ups.md). If 771 lands second its integration owns the two root-aware calls and comparison, including the Team root for members. See the report for the current gate; archiving is not release completion.

Final refresh to personal a4048795bb (943e6df8f6) changes only unrelated test and records. Cheap gates pass, same verification.
