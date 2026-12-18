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
| 8 | Post-merge beta publication, all workflows, latest asset set and readback required. | Proven; see rollout below |

API-REV-002 97% (categories 96–99%), broader checks completed. Repaired findings F-874-01/02 directly rechecked. Sufficient for product acceptance without another user test. No DEC waiver. Synthetic provider responses; real isolated Mac ARM64 UI, stores, transport and selection code. Not a live provider, other OS or production-data trial. API-09-r2 and API-07-r2 report existing test-only typecheck baselines, not clean full typechecks. FU-002 remains separate. No migration or removal of prior conversations.

## Repository and release

Archive tickets/done/autobyteus-874-remove-routing-switch. The release and records are separate commits; no new publication is triggered by the archive update.

- Pushed design/autobyteus-874-remove-routing-switch at 5a80a4137c0bb880c0e05e1d4e4631a9402fd296. Refreshed origin/personal still cb2d159339; merged --no-ff on finalize/autobyteus-874-remove-routing-switch. Confirmed both parents and identical tree to ticket tip. Pushed merge 524c837c4e569c61624954938231014f2ade16f4 to personal after checks.
- Integrated `pnpm check:module-cycles` strict, target origin/personal and base cb2d159339, HEAD 524c837c4e: exit 0. No new reciprocal pair. Both advisory findings refer to the same edge from model-routing/services to agent-execution/errors.ts within unchanged 242- and 275-member groups (depths 2 and 3). Accepted: discriminating the existing owner's temporary release error avoids replacing a live conversation. No new group membership or reverse dependency. Same result as ticket checks.
- Licensing 10,033 and repository hygiene 126,242 paths (max 200) passed. Secret scans passed on ticket (15 commits), merge (16), beta.1 through merge (17), version commit alone and beta.1 through tag (18). No new workflow, dependency or packaging input requiring a pre-merge build-only run.
- Frozen pnpm install, server prebuild and build on merge. Both catalog public keys matched official repositories, signed catalog and listing present, Voice Input listed. Built node verified proofline 0.3.1 and lead-radar 1.3.0 without overrides. Desktop trust passed standalone and inside helper under official admin; read-only origin check normalized the SSH alias per process. Signing code 2be8978256, witness beta.1 run 50129506658 attempt 1.
- Required smoke on merged state, serial reduced priority, CLI subscriptions plus scripted runtimes as prescribed, no provider API keys, no waiver. Summary from `python3 scripts/release_smoke.py`:

```text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      PASS
claude      brand-new team member                    PASS
claude      different same-named skill               PASS
codex       new run + restore, linked workspace      PASS
codex       brand-new team member                    PASS
codex       different same-named skill               PASS
grok        new run + restore, linked workspace      PASS
grok        brand-new team member                    PASS
grok        different same-named skill               PASS
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    524c837c4e569c61624954938231014f2ade16f4
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 115s, antigravity 19s, autobyteus 9s
result    PASS
```

- Rechecked target, remote tags, no competing release and both parts' ancestry. Apple US version 1.5.18, Android versionCode 10052002. Next unused beta per release_versions.py. Clean `bash scripts/desktop-release.sh beta --branch finalize/autobyteus-874-remove-routing-switch --no-push`; migration recorder left no delta. Only autobyteus-web/package.json changed. After renewed fetch, pushed HEAD:personal then annotated v1.5.20-beta.2. Remote tag 61c25cd4bd997e3b0156b83db43baa4600dc6ec7 peels to 84956db1298a24ed1e60ea487146ec0e62cc8645. One first-parent ticket merge since beta.1 (874), no user action sections. Left the generated changelog as prescribed, including the duplicate comparison link from the two publishers. [Ticket notes](release-notes.md) summarize the fixes.

## AC-8 · publication verified

[Public beta](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.2) · non-draft prerelease. [Final runs, 30 assets and Docker readback](evidence/delivery-rollout.json). Watched all four tag-triggered workflows. The local application restarted while iOS was running; reconnected to that run, without dispatching anything.

| Workflow | Final result | Verification |
| --- | --- | --- |
| [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50268176464) | Success, attempt 1 | macOS ARM64 and x64 ZIP, DMG and blockmaps, Windows installer and WSL manifest/parts, Linux x64 and ARM64 AppImages with signed records. Four updater feeds at 1.5.20-beta.2 from 10:19:13 UTC, after all six server assets by 09:49:23. Linux blockMapSize 377827 x64 and 370046 arm64. |
| [Android](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50268176379) | Success, attempt 1 | Downloaded APK, 4,678,876 bytes; SHA-256 matches sidecar and GitHub digest. |
| [Server Docker](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50268176453) | Success, attempt 1 | Both signed server packages. Docker Hub autobyteus/autobyteus-server:1.5.20-beta.2 and :beta have identical linux/amd64 and linux/arm64 manifest digest ace85991cbc55f633b39da5717335105c6652b3132bb6cdbfa7a1ba4b5b08573. Versioned beta.1 and :latest unchanged. |
| [iOS](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50268176400) | Success, attempt 2 | Simulator checks passed; signed IPA uploaded to App Store Connect/TestFlight. Job 155078757849 at 10:53:18 UTC: “UPLOAD SUCCEEDED with no errors”. No submission or claim of tester availability. |

- [Recovery](evidence/delivery-recovery.json): first iOS Build And Test iOS App job 155044353509 failed while generating and running checks, “The test runner hung before establishing connection.” Hosted simulator failure per RELEASE.md. Read logs and verified tag and SHA. Ran `gh run rerun 50268176400 --failed` once at 10:08 UTC. Same commit passed; no other jobs restarted manually.
- Matched the exact expected inventory and all uploaded sizes nonzero. Verified both AppImage and both server description signatures with project public keys, version, architecture, digest and size against GitHub assets. [WSL manifest](evidence/delivery-wsl.json) matched job 155044226289 after rejoined-archive CI checks. Downloaded both parts, verified each size and SHA-256 and ordered concatenation: 1,900,000,000 + 904,199,614 bytes, SHA-256 5ab24a299f0251d35bb875b41870e2c5999eb50fe1b4a52d7273e5c25da8a3e4.
- No stable release (GitHub Latest remains v1.5.19), separate deployment or founder node changes by Delivery. Fix forward without moving the tag; turning off beta waits for a newer stable, not a downgrade.
- Post-push receipt at autobyteus-delivery-records/autobyteus-874-router-round2-20261218/receipt.md beside the main repo is the addendum for the records SHA, owner's checkout and safe cleanup.
