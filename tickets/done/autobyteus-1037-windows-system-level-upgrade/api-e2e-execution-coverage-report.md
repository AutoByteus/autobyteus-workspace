# API/E2E execution coverage report — 1037
Round 2, SR-005 / DEC-007 after CRR-001. Medium / High reviewed. No merge. Prior API-REV-001 blocked (84.3%); only API-02 reopened.
Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1037-windows-system-level-upgrade/tickets/in-progress/autobyteus-1037-windows-system-level-upgrade/evidence

## Confidence and broader validation
Post-repository (behavioral cases API-01/03): requirements 50%, directness 75%, integration 50%, environment 50%, failures/lifecycle 75%, user surface 90%, durable 95%, mean 69.3%. API-01 exercises logic and browser but mocks IPC/Docker; previous Linux pilot modified provided level. Missing actual package, signed switch/reboot, WSL state, runtime reconcile and native release order. **Required**: CLI, live API, lifecycle and CI API-02/05–08. No second web probe: the remaining boundaries are native or process-specific.

## Cases
|ID|UC / AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-02|005 / 001,008|native CI|Server Docker Release build_only=true|GitHub + VM|Pass|DEL-hosted-run.txt, DEL-commit-id-map.txt, API-02.txt, API-02-method.txt|6 successes, pid 108 and 123 before signing; two PASS identical except archive and matching hashes|DEC-007 resolved API-02-access.txt via Delivery; no package upload.|
|API-01|001–007 / 001,005–009|release, Windows, starter, guards|Reused IMP-01,02+02b,03–08,10–14|IR|Pass|IR Checks Run|94+6 release, 91+86 desktop, bilingual DOM, 171 node, 319 server|Only fixture fix after release checks; Windows then docs, no relevant changes since. Not native branch proof.|
|API-03|all|others|test:integration:prepare, vitest integration/others, test:native-input-history, test:conversation-order, build:mobile-web + native-video-node readiness and 64 byte range; commands in log|Mac clean home|Pass|API-03.txt|1+2+85 passed, 206, stopping|No phone app change or phone UI claim.|
|API-04|005–006|fresh clone|checkout --detach 56cca38a18; hygiene/license; frozen install; build:electron:mac -- --arm64; workflow Prisma files, terminal x3|Mac|Pass|API-04.txt|DMG + zip, ok: node-pty spawn probe|Unsigned; no notarization, other desktop OS or publishing.|
|API-05|005 / 008|release negative|real pinned arm64 package and image; commands in log|VM|Pass|API-05.txt|refused exit=1; MODULE_NOT_FOUND; 180 s timeout; empty inventories|CLI refuses metadata before container, signed starter rejection separately API-06.|
|API-10|005 / 001,008|arm package|CLI on branch arm64 folder; deepStrictEqual signed description minus archive vs server-package.json|VM|Pass|API-10.txt|pid 123, level 3|Local, not workflow order or signing with release key.|
|API-08|001–002 / 003|Windows WSL2|Verified archive, import, native build, seed old app, C1 signed upgrade via packaged launcher, read back|Abt1037Check|Pass|API-08.txt, API-08-method.txt|succeeded, identical frame hash and setting, two OK, 5 CLI versions|First probe stopped during download; fixed missing-version poll to match app; retry same old Linux. No level mount.|
|API-07|002 / 004|Grok launcher|old automatic npm install, then bin/grok --version at first new health and after reconcile; sha256sum -c|VM|Pass|API-06.txt, API-07.txt|1.0.122 npm → 1.0.112 image; old npm copy pruned; two OK|Reconcile selects a usable image; no claim that a later scheduled automatic update ran.|
|API-06|004 / 002|signed update|1.5.19-beta.2; CLI update with test public key and local feed; restart|VM|Pass|API-06.txt, API-06-method.txt|NEEDS_NEW_IMAGE (4), self-check-passed (3), update-succeeded, after restart installed pid 110 and health|Same version and bytes except metadata; GNU tar and HTTP/1.1 fixture corrections; FU-004.|
|API-09|all|project gates|catalog, licensing, artifact hygiene, cycles --ticket, secret gate origin/personal..HEAD|Mac|Pass|API-09.txt|3792 tests, no finding, PASS|Ticket only vs ecedace944; merge base e34ade4fb5, no warnings.|

## Builds, environments and scope
- Round 1 assigned branch, HEAD 56cca38a18; merge base e34ade4fb5. Mac arm64 Node 22.23.1 / pnpm 10.28.2; fresh local clone and one heavy run at a time, reduced concurrency, no user app. New origin/personal ecedace944 observed during testing (ticket documents only), not merged.
- VM: test-engine-host, Docker 29.10.2, isolated storage. Windows: WSL2 x64, own Abt1037Check imported from 1.5.19-beta.2. Git archive 56cca38a18 supplies both branch builds; 1.5.22-beta.9 is the checkout's existing version, NOT a republish or a new beta. Keys ephemeral, stock starter and level untouched. CLI source differs from release; no live provider sessions.
- Mac app signing, other desktop packaging and release-only verification not exercised. AC-005 via main-process tests, actual HTTP and rendered component interaction (preload/clipboard stub); AC-003 via packaged WSL launch and real HTTP, not full Windows GUI. No need for a second renderer probe. No modification of a running installation.
- No new storage shape (Not Affected), no version fallback, compatibility-only coverage, extra migration or retired path. No durable test edits by API/E2E. IR-001 changed scripts/tests/test_server_package_release.py, WindowsServerConnections.spec.ts, WindowsServerManagerShutdown.spec.ts and WindowsSetup.spec.ts. No other changes for proportional review.

### API-02 hosted check and description reproduction
- Delivery ran [Server Docker Release 52749921609](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52749921609), attempt 1, build only on codex/autobyteus-1037-windows-system-level-upgrade @1ceb0ee68f. I verified the 14 tree pairs from the identity rewrite. Reviewed source a329ea20b0 → 9d4cdee53b; round 1 base 56cca38a18 → 664e8cd4b2; earlier API record b165f6f6e0 → 574b2704cc. Since round 1 only ticket files changed. No user GitHub access used by API/E2E.
- DEL-hosted-run.txt records the expected commit in both builds and package extractions, and the same two image digests from build through checked index to extraction. Free GB at build/package start: AMD64 ubuntu-26.04 76/86, ARM64 ubuntu-24.04-arm 96/106. Native runner steps 5, 6, 7 succeeded in order. Both runs named the exact 1.5.16 digest pinned in system-level.json. The script compares the real level file, PID and installed version, and checks health twice. No beta movement or package upload.
- Hosted logs show the signed description's archive hash and size but do not print its level or export the file. I pulled both exact public image digests into a new isolated VM; docker cp from each stopped image gave level 4 and its package. I ran the same GNU tar, gzip -n and describe-server-package.mjs commands. Each archive name, byte count and SHA-256 matched the hosted log exactly (x64 153547625; arm64 152743301). Both descriptions equaled the corresponding systemLevel 3 package JSON plus only archive. This directly tests the deterministic writer and exact inputs, not a downloaded release asset. Signature verification is the hosted step; actual published assets are AC-010. VM removed; no registry credentials, shares or exposed ports.

## Acceptance-Criteria Proof

|AC (critical unless noted)|Cases|Result|Limit / proof|
|---|---|---|---|
|001|01,02,06,08,10|Proven|Both trial image files 4, package JSON and reproduced descriptions 3. API-02.txt two exact matches against DEL-hosted-run.txt; test-signed offers also 3.|
|002|06|Proven|Old Docker starter refused 4 and installed 3, healthy with installed version 1.5.22-beta.9 before and after restart. Health route reports ok, version from paired starter status.|
|003|08|Proven|Same WSL level 3 and starter hashes; launcher and C1; exact conversation frames, custom setting, dummy sign-in and home hashes, CLI versions before/after.|
|004|07,06|Proven|Old npm store in use, real shim answered at first new health and after reconciliation, old npm directory gone and Grok fixtures unchanged.|
|005|01|Proven|IMP-04–06 immediate and late, raw log, both languages, text/details, Continue, ordinary failure; screenshots IMP-06-en.png and IMP-06-zh-CN.png.|
|006|01|Proven|IMP-02/b: system hash and image level guidance, not a forced minimum bump.|
|007|01|Proven|IMP-02/b: missing, too high and Windows constraints.|
|008|01,02,05,10|Proven|DEL-hosted-run.txt: AMD64 job 163269392819 lines 295–296 before 334–335; ARM64 job 163269392806 lines 368–369 before 407–408. Healthy twice 10 s apart on pinned level 3, then signed. API-05 incompatible and broken exits; IMP-02b workflow gates.|
|009 (noncritical)|01|Proven|IMP-14 plus CRR-001 checks four documents and independent package-leg outcome.|
|010,011|Post-merge Delivery only|Not Proven here|After merge only, SR-004. Exactly one beta, notes about automatic recovery on stuck Windows and Docker installations; no stable release/deployment. Then normal update on still-stuck PC. Warn before any window restart. If no longer stuck due to prior update/reinstall cite AC-003 and report substitution.|

## Final confidence (pre-merge, API-REV-002)
|Category|Repository|Final|Evidence, limits and next checks|
|---|---:|---:|---|
|Requirements|50%|95%|All nine pre-merge criteria proven. 02 closes both missing proofs. Actual release and user's installation are later delivery checks.|
|Directness|75%|95%|02 both native legs and by-digest observations; description reproduced, not exported. 05–08 real updater, API and CLI.|
|Integration|50%|95%|02 registry → native starter → signing, 06/08 live signed switch. Test sources not public feeds.|
|Environment|50%|95%|Native CI, release key and real old systems, test-owned data and keys on local nodes. No real account needed.|
|Failures/lifecycle|75%|95%|05/06 real negative, recovery and restart. FU-004 outside normal source; observe release transfer later.|
|User surface|90%|95%|01/08 component and native halves. Confirm normal packaged start in AC-011.|
|Durable|95%|95%|Reviewed tests plus actual permanent pre-sign gate under 02. Large machine fixtures remain one-time proofs.|
Mean **95.0%** final. Broader validation required and completed. No accepted unverified risk or remaining material pre-merge uncertainty.

## Temporary methods and cleanup
Owned resources only: video node stopped, media, test link, generated SDK folders and clean clone removed. VM inventory empty before and after; test engine stopped and VM removed. WSL guest unregistered and Windows test directory gone; installed AutoByteus stayed running. Temporary build and transfer outputs removed. Retain private scratch logs and scripts under /tmp/ab1037.wMAJbY, sanitized excerpts and methods in evidence. A model CLI was simulated only to seed the WSL conversation. Test feed details including fixture corrections in API-06-method.txt and API-08-method.txt; API-06 uses the HTTP/1.1 fixture after the HTTP/1.0 condition in FU-004. No actual provider, user session, credentials or user data needed.

## Latest authoritative result
**Pass**, API-REV-002, 2026-12-30. DEC-007 resolved with evidence, not a waiver. Request proportional test-code review for the four IR-001 test files; no API/E2E durable coverage edits. No merge, release or deployment. SR-004 delivery obligations remain, including the release run’s own native checks and the user's PC proof. FU-004 remains nonurgent.
