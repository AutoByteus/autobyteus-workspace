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

Archive: tickets/done/autobyteus-1037-windows-system-level-upgrade. Branch codex/autobyteus-1037-windows-system-level-upgrade → origin/personal per handoff.md. Release notes prepared before archive. AC-010/011 remain post-merge gates; this is not a completion receipt.

Recovery: no migration in this change. Do not move a tag, downgrade the desktop or alter the installed Linux. Fix forward on a new authorized release for a package defect; retry failed jobs only for transient infrastructure as RELEASE.md permits. Docker users can pin a previous version. No deployment rollback needed.
