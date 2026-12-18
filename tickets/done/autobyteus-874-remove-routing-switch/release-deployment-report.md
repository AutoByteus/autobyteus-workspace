# Delivery and beta · autobyteus-874 round 2

2026-12-18 · Small / Low direct route. D-1 and D-6 keep the switch and put it first. D-5 and D-9 require one next beta with both changes (REQ-6); neither stable nor founder-node deployment. RELEASE.md a7ebaa88b0. No user action required on upgrade.

## Integration and verification from evidence

Initial fetch and refresh: origin/personal cb2d159339b7d9bb0aaa107f2dcdaa02c54eda35, already ancestor of 758ecd16753aae160b97a9ce5ffe2d9b989238f6 (14 ahead, 0 behind). No base delta, conflicts or behavior to revalidate. Reviewed the actual evidence against SR-013, IR-003 and the final design. See [docs sync](docs-sync-report.md) and [coverage](api-e2e-execution-coverage-report.md). CRR-001 was failure-origin only. Independent reviews not required.

| AC | Observed proof in evidence/ and named cases | Judgement |
| --- | --- | --- |
| 1–4 | IMP-07-fixed and the real switch/commit tests exercise repeated edits, three runtimes, returning to the first choice, different and equal metadata. API-03-desktop + API-03-chat.png: native Sonnet 5.5 → Codex medium → xhigh before the next turn. One model_router_13e04… ID, retained exchanges through toggle, return and restart; xhigh reached the scripted adapter. API-01-stored and API-02-requests verify real stops, restoration and queued cancellation. | Proven |
| 5–7 | IMP-07-fixed (53 tests including the guard) and the assertions in model-router-agent.test.ts check one replacement and reason for missing/archived or unrestorable runs, retained state and retry on controlled refusals and closing. API-01 archive/restore and API-02 reuse complement fault injection. | Proven |
| 9, 9a, 10, 11, 13 | API-07-r2.log, API-07-r2-off.png and API-07-r2-zh-empty.png: off first, visible saved approval disabled with Xhigh and 17 minutes, on awaiting model, reload and restart, English/Chinese. API-06-r2 local, peer and failed-turn controls show no early request or approval; configured controls do route. | Proven |
| 10a | API-07-r2 first saves on six clean roots created workspaces but no runs or requests. Codex succeeded without precreation. Native and DeepSeek saved while unavailable; not evidence of live inference. IMP-30-settings3 (202 tests) covers rejection and non-directory failures. | Proven |
| 12 | API-08-upgrade vs API-08-r2 on the same eight data roots from published beta.1. True, false, absent and unreadable with and without a launch preserved effective routing. | Proven |
| 8 | Post-merge beta publication, all workflows, latest asset set and readback required. | Reserved for rollout below |

API-REV-002 97% (categories 96–99%), broader checks completed. Repaired findings F-874-01/02 directly rechecked. Sufficient for product acceptance without another user test. No DEC waiver. Synthetic provider responses; real isolated Mac ARM64 UI, stores, transport and selection code. Not a live provider, other OS or production-data trial. API-09-r2 and API-07-r2 report existing test-only typecheck baselines, not clean full typechecks. FU-002 remains separate. No migration or removal of prior conversations.

## Repository and release

Archive tickets/done/autobyteus-874-remove-routing-switch. The post-release record will append the actual merge, verification, rollout and closeout references here.
