# Delivery report — autobyteus-1037-windows-system-level-upgrade

Medium / High, reviewed. See handoff-summary.md and docs-sync-report.md. Guide: RELEASE.md on origin/personal ecedace944 (blob dd85785c9a), ticket additions blob c283afdd73. Decision DEC-006, user: “Come on, of course, we need a new beta, very important.” One beta only; no stable release, separate deployment or change to the public launcher.

## Integration and verification

Bootstrap origin/personal e34ade4fb5. Clean reviewed 11d4626955; no checkpoint needed. Fetched and merged 22 commits through ecedace944 into the ticket at b8ef9a3cd3 before delivery edits. Confirmed second parent. Only the 927 ticket folder changed upstream. Refetched after verification, still ecedace944. Rerun plan and results:

1. Whole-tree gates passed: pnpm -C autobyteus-server-ts typecheck and pnpm -C autobyteus-web typecheck (zero production errors; test baselines 711 and 84 respectively, no increase), python3 scripts/check_licensing.py, python3 scripts/check_repository_artifact_hygiene.py, pnpm check:test-catalog (3792), scripts/check_secrets.sh origin/personal..HEAD, pnpm check:module-cycles (integrated strict target and base origin/personal ecedace944, HEAD b8ef9a3cd3, zero new pairs or findings). Nuxt duplicate import warnings outside the change; no GraphQL or contract changes requiring generation checks.
2. No manual resolutions.
3. No ticket tests, data or fixtures reached by upstream docs.
4. No incoming tests for this code. Earlier results stand; no repeated builds or suites for the base refresh.

**Sufficient pre-merge evidence.** Reviewed the API report's cases and proof, source and review decisions, and the following evidence under evidence/. All seven final categories 95%; no accepted unverified risk. DEC-007 enabled direct proof. No user check needed for AC-001–009.

- AC-001/008: DEL-hosted-run.txt records both 1.5.16 checks (same PID twice ten seconds apart) before signing; API-02.txt reproduces both descriptions against those exact digests with matching archive sizes and hashes, image/package/description 4/3/3. API-05.txt shows level mismatch and broken server fail (180 s); IMP-02b.txt closes the fake-Docker fixture rerun. Actual published signatures and fields remain AC-010.
- AC-002/004: API-06.txt refused 4 and accepted 3 with a test key; installed version remained running after restart (PID 110). API-07.txt shows the launcher answered after npm-to-image reconciliation with home checksums intact.
- AC-003: API-08.txt shows the isolated real WSL launcher, succeeded, matching conversation frame digest, setting and home/sign-in fixture checksums. No real account state used.
- AC-005: IMP-04/05 (91 and 86 tests), IMP-06.txt and both PNGs: localized versions and reason, copied details, keyboard Continue, generic error. Fixture IPC and component preview, not a full app run.
- AC-006/007: IMP-02.txt image-level, input and minimum guards passed; six fixture-dependent tests passed in IMP-02b. AC-009: IMP-14 and direct docs review. API-03/04/09 cover other checks, unsigned clean Mac build and project gates.

## Finalization and release

Archive: tickets/done/autobyteus-1037-windows-system-level-upgrade. Branch codex/autobyteus-1037-windows-system-level-upgrade → origin/personal per handoff.md. Release notes prepared before archive. Post-merge results are recorded below.

Recovery: no migration in this change. Do not move a tag, downgrade the desktop or alter the installed Linux. Fix forward on a new authorized release for a package defect; retry failed jobs only for transient infrastructure as RELEASE.md permits. Docker users can pin a previous version. No deployment rollback needed.

## DR-001 — repository and beta outcome, 2026-12-30

- Archived ticket and pushed a4d9d268a7 after hygiene, privacy, secret and strict module-cycle checks (ecedace944 target/base, no new pairs or findings). Fetched unchanged target, case 98 unique, merged --no-ff on finalize/autobyteus-1037-windows-system-level-upgrade. Confirmed parents ecedace944 and a4d9d268a7; merge a7739d0fc1 has the exact integrated ticket tree. Secret gate passed, fetched unchanged base again, pushed personal. No re-integration needed.
- Merged-state gates: python3 scripts/check_licensing.py and scripts/check_repository_artifact_hygiene.py passed, scripts/check_secrets.sh v1.5.22-beta.9..HEAD passed. Public keys matched the extensions catalog and applications listing repositories, both fixed releases had JSON and signature, catalog listed voice-input. After frozen offline pnpm install, server prebuild and build, built-node listing check without overrides reported verified (2 entries). Official repository admin and signing witness run 52696400988 attempt 2, v1.5.22-beta.9. Only process-local URL normalization for the official SSH alias, no settings changes.
- python3 scripts/release_smoke.py and the separate signed-in Grok check ran in clean environments. Complete subscription headroom and reset confirmed; no on-demand increase. Grok 2.0.31: one selected test passed, marker present, one successful list_available_agents, turn completed and totals equal. No waivers.

```text
Release smoke check
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.31)  PASS
grok        brand-new team member (2.0.31)                PASS
grok        different same-named skill (2.0.31)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.122)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.31)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    a7739d0fc1e7f1ecb79681c1b4e2c15edc1f408e
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 118s, antigravity 18s, autobyteus 8s, grok-versions 452s
result    PASS
```

- bash scripts/desktop-release.sh beta --branch finalize/autobyteus-1037-windows-system-level-upgrade --no-push. Release commit 4aed428b77099e1d3c5368d36148f40880105e27 (version only; migration order unchanged), secret gate passed. Refetched personal at merge, pushed commit then exactly one annotated tag v1.5.22-beta.10. No stable release. Updated the user's checkout on personal to 4aed428b77 by fast-forward, preserving local work.
- See evidence/DEL-workflows.txt. Android 52756412781, server 52756412774 and iOS 52756412784 succeeded on attempt 1 (including job 163306495604 TestFlight upload, not a public App Store listing). Desktop 52756412764 attempt 1: Intel macOS job 163286773500 cancelled after 15 min without executing a step: “The job was not acquired by Runner of type hosted even after multiple attempts”. Platform failure. gh run rerun 52756412764 --failed at 13:37 UTC; Intel and publication succeeded on attempt 2 with unchanged tag. No other retry.
- AC-010 passed. evidence/DEL-release-server.txt: jobs 163290862466 (x64) and 163290862628 (arm64) ran the exact extracted 1.5.22-beta.10 on pinned 1.5.16; two health checks ten seconds apart, PID 108 and 122 respectively, then description, verified signature and upload. Both downloaded descriptions independently verified with the committed public key; both have systemLevel 3, expected arch and version, archive hashes matching those logs. Image level 4. Docker version and beta indexes equal on both platforms. Stable GitHub Latest and Docker latest remain 1.5.21.
- evidence/DEL-assets.txt: all 30 release assets uploaded. Compared exact names to previous beta, server/WSL sizes and SHA-256, signed descriptions, APK checksum, all four updater manifests and ordering after the six server assets. Also downloaded the Windows installer and verified SHA-512 against latest.yml. The release commit did not change data migrations.
- Reviewed first-parent merges after beta.9 (926, web typecheck, 927 records, 1037); no additional user actions. After all runs and asset checks, prefixed generated notes with the required pre-1.5.14 instruction and the archived 1037 release-notes.md. Verified by reading back https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.22-beta.10. No guide deviations or proposed changes.

## Rollout and cleanup

AC-011 passed on the actual stuck PC. See evidence/DEL-windows.txt for before/after listings, idle check, normal app update, running server 1.5.22-beta.10 on level 3 and HTTP 200. No substitution, user intervention or repair. No loss of sign-in markers; none present at checked paths, not a live authentication test.

Verified both branch tips were on origin/personal. Removed the unchanged remote ticket branch at a4d9d268a7 with a lease; removed the clean dedicated worktree recorded in handoff.md, then deleted local ticket and finalize branches using -d. Confirmed no worktree entry left to prune for this ticket and no remote ticket branch. No other worktree touched for cleanup. Main checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo on personal was fast-forwarded to 4aed428b77 with unchanged local status; this docs-only receipt follows on personal. Final checkout SHA and push confirmation accompany the terminal message.

DR-001: Delivery Completed. Verification, docs sync, archive, finalization, release, rollout and ticket cleanup complete; deployment not required. No blockers. Solution Designer to verify this receipt and route FU-001 through FU-004.
