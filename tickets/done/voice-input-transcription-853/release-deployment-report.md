# Delivery / release / deployment — autobyteus-853

## Decision and scope

**DR-001 · preparation only; publication held at DEC-017.** Founder requested a beta on 16 December (SR-008, REQ-021), no stable. The four publications require explicit confirmation through Solution Designer. No waiver. AC-017 and AC-021 are post-merge gates and are not passed by the source checks. See handoff-summary.md, delivery-revision-record.md and docs-sync-report.md. Prepared release-notes.md with a user action for the beta; not applied to GitHub yet.

| Project | Guide and base | Disposition |
| --- | --- | --- |
| W autobyteus-workspace | RELEASE.md at cd391c8a22, blob d72d5a3342 | personal; version override per DEC-015, not default helper (865). No build-only W run: no workflow, packaging, build step or gate changed. |
| X autobyteus-extensions | README Releasing and workflows at 58bf77b; **created RELEASE.md** 4c58c8b | main; package separately from final catalog dispatch. |
| R autobyteus-voice-runtime | RELEASE.md at b017a89, blob d74614e77c | The guide names only Python 0.3.x. Apply its gates directly on the design's new release/0.4 line already containing the reviewed commits, not a second merge into 0.3 or unrelated main. Propose documenting Python release/<major.minor> lines; guide change not authorized here. DEC-017 specifically permits this branch push and nonpublishing run. |

## Integration refresh and checks

- W codex/voice-input-transcription-853: clean reviewed tip 6687a5826a (source 835a3afe3a, test 577003baa6, evidence 387474b464). No checkpoint needed. Fetched origin/personal; from base cf9c0e4b0f it advanced 113 commits to cd391c8a22da8a45025cf2e2137698492239060b. Merged that base with --no-ff; confirmed e8e4e545a8df8842c602f21940129bbeba496305 second parent; no conflicts. Subsequent 9752b9ee5f and 73e1d1ebee are Solution Designer requirements and privacy instructions only.
- Compared changed paths from base to reviewed tip vs reviewed tip to integration. No overlap. Voice settings, stores, translations, server signed-install and web probes share no changed fixture, operation, contract or caller with incoming collaboration/run lifecycle, sign-in or model picker work. Incoming version only in web package metadata; incoming 852 policy is the basis for the delivery edit. No new workspace import or fresh-start build trigger. Reuse earlier behavioral results; no intersecting scenario. No CI workflow edits.
- Ran serially on integrated W, clean environment, before docs sync: `pnpm check:test-catalog` OK (3657 files, 65 groups); `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` pass (125727 tracked paths, max 200); `pnpm check:module-cycles` strict against cd391c8a22 PASS (0 new pairs, no finding); `pnpm -C autobyteus-web typecheck`, `pnpm -C autobyteus-server-ts typecheck` PASS (zero production errors; test baselines unchanged 85/35 and 848/275).
- X same ticket branch 58bf77ba5c3cdd3cd6bd0c8cc0d6e16b2fc0119c current with origin/main 0b81a634335fd532a1d28be531ffb9a090782a64. R b017a890e5c945b712f79fca2d44b2116e1deebe current with origin/release/0.3 da82b0ac919a3b637f1c27102e8f6c0bb95ee8d6. No new base commits in either; reuse IMP-11-runtime-bundle.log (25 Python, 2 Node, four bundles) and IMP-12-copy.log (133 tests, checksum and extracted source, six exact strings).

## Verification from evidence

Sufficient to finalize when authorized. Checked API-REV-002 proof and underlying evidence/ files below, including real surfaces and reruns after the Windows parent watcher and rejected upload fixes. 96.7% (98/98/97/96/97/96/95) exceeds 95% target and 90% floor. Test signer, synthetic audio, shortened idle, no personal-device or third-party retention assurance. No user behavior check needed. ARCH-REV-004 10/10; CRR-004 source pass; CRR-005 tests pass. No unresolved validation finding.

| AC | Cases and evidence inspected | Judgement |
| --- | --- | --- |
| 001–003, 020 | API-14-host.log and identical before/after inventories; API-07-device.log and API-07-draft.png | Proven. New Docker Desktop ARM node installed signed package without model, phone-authorized speech via private Mac host (57 characters); real paired Android 15 separately shows “Before” followed by dictated meeting request, unsent. Supersedes interim container equivalence. |
| 004, 008, 009 | API-09-long.log, API-10-linux.log, API-14-host.log, API-05b.log | Proven on exercised paths. 600 s at 16/48 kHz, each multipart 19,200,318 bytes. zh forwarded and Auto omitted. No retained audio or logged transcript; remote request metadata only. |
| 005–007, 010 | API-03-r2.log, API-04-signed.log, API-14-host.log, API-07-device.log, API-06-toast.png | Proven except DEC-013. Single 401 on each of 11 refusals, old port shuts, local works, rotated key and stopped host distinguished, recovery. Refusal above intact draft; phone denied settings/reveal (403), secret absent from captures, client mode 600. **Windows file ACL unverified and accepted (DEC-013).** |
| 011, 018 | API-06-page.log, API-06-remote.png, API-06-desktop.log, API-13-copy.log, API-11-r2.log | Proven. Real preparation and Test; unconfigured Not ready and bilingual size. Own/peer desktop settings [microphone, Test, note, duplicate] = [1,1,0,0] vs [0,0,1,0]. Windows launcher ran. |
| 012, 014 | API-05-update.log, API-05b.log | Proven. Bad checksum leaves old zh usable, retry preserves enabled/disabled state, stamp and weights. Actual beta.3 offered update; W uses old and upgraded package. |
| 013 | API-04-suites.log, API-07-device.log | Proven. 138 server and 131 web checks plus composer and project cases, synthetic Android audio and retained draft on failure. |
| 015, 016 | API-08.log and design-review-report.md | Proven. Real whisper.cpp models 404 then transcription 200. C-1 kind extension independent of callers; Google not included. |
| 019 | IMP-01-runtime.log and API-11-r2.log | Proven. MLX releases memory and reloads; Windows models 200 and speech on same listener after idle. |
| 017, 021 | Delivery only | Pending public policy readback, publication sequence and a beta node installing the real signed catalog package. |

## Finalization and rollout checkpoint

1. R: gitleaks redacted origin/release/0.3..HEAD clean (3 commits), diff --check clean; fetched and confirmed unchanged 0.3, no remote 0.4 or tag. Created only release/0.4 at b017a89 with an absent-ref lease. [Build-only 49797937148](https://github.com/AutoByteus/autobyteus-voice-runtime/actions/runs/49797937148) passed metadata, darwin arm64/x64, linux x64, win32 x64 and verify; **Publish skipped**. Nonblocking runner Node action warning. No tag. Recheck exact SHA before v0.4.0.
2. X: local docs commit 4c58c8b; gitleaks origin/main..HEAD clean (6 commits). No push or tag. Catalog remains 1.0.0.
3. W: local docs sync only; policy edit exactly as 73e1d1ebee plus planned merge date (refresh date if needed). No ticket push, target merge, tag or archive. Preliminary trust passed (admin ryan-zheng-teki, official alias via process-only URL normalization; signing witness 49747891311 attempt 1, 253308e508). DEC-015 preview: iOS 49736469753 failed for 1.5.18-beta.5, 49747891356 succeeded for 1.5.19-beta.1; PM says closed 1.5.18, open 1.5.19. No direct App Store Connect inspection. Candidate 1.5.19-beta.2 only; recheck tags and runs at tagging. Release smoke and all required merged-state gates remain due.
4. Preflight only: public catalog and listing assets and signatures verified against both built-in and corresponding repository keys. Catalog equals X catalog.json, SHA-256 308888855e49eee139c136e52ec79a3ceccc558f6370fe1c9e9f4a3272939cce; listing 8711c2ffe119fb0dc8648633a098c03f2e25bf7869775c3fa3bc826d8ff867ff. No catalog edit or dispatch. Catalog is last, after public policy blob and raw readback and beta rollout.

## Data, recovery, cleanup and status

No operator migration or service deployment. An owner Update carries forward settings and model on the node, defaults to Built-in without sharing. Never move a pushed tag; halt later publications on failure. Fix forward; restoring a prior catalog does not downgrade installed nodes. Keep policy accurate for every reachable version.

**Not eligible for terminal return.** DEC-017 pending founder confirmation via Solution Designer. Repository finalization, release, AC-017/021, checkout refresh and cleanup not complete. Preserve all three worktrees and local branches for resumption. No user checkout changed; R user checkout on unrelated main. Before resuming refetch all targets, integrate any drift and repeat checks by impact. Update release evidence, move the ticket to done before final commit and apply archived action notes only after all app workflows succeed.

## DR-002 — Authorization and ordered publication

Supersedes DR-001's hold. Solution Designer, 2026-12-16, DEC-017 (7589ed187b):

> The founder's word, 2026-12-16, when asked to confirm the steps: "Come on you're the solution designer why are you asking me you make the decisions". He delegated the decision to me, and I authorize all four steps of REQ-021 in this order, per RELEASE.md:
> 1. Runtime `v0.4.0`, from release/0.4 at b017a890e5. Its build-only run 49797937148 is green.
> 2. `voice-input-v2.0.0`.
> 3. The AutoByteus beta, with the merge into `personal` carrying the policy text exactly as in privacy-policy-update.md.
>    - The version is expected to be `v1.5.19-beta.2`. Recheck the tags, the latest base and the Apple runs right before tagging (DEC-015), and record the chosen version and those checks in the release evidence.
>    - Verify the policy's blob and raw URLs after the merge.
> 4. The catalog, last.
>
> A failed step stops the later ones (AC-021). This is a beta only, not a stable release.

All three refs re-fetched unchanged after DR-001. No code change since verification. Archived at tickets/done/voice-input-transcription-853 for the workspace merge. No user behavior check required.

### 1. Runtime — published and verified

[Annotated v0.4.0](https://github.com/AutoByteus/autobyteus-voice-runtime/releases/tag/v0.4.0) 659873a2d2e722caa9a504d0772b8458de9c8294 → exact green build-only commit b017a890e5c945b712f79fca2d44b2116e1deebe, [49803677875](https://github.com/AutoByteus/autobyteus-voice-runtime/actions/runs/49803677875) success. All five public assets downloaded anonymously; runtimeVersion 0.4.0, four canonical URLs and all bundle hashes match manifest:

```
voice-input-runtime-darwin-arm64.tar.gz 10545189c1d8db3a47d2fc1e9bf5d25457c87de7430b86dfc1a5ae25dc6c3f16
voice-input-runtime-darwin-x64.tar.gz e7a5c608c532dbc921e69e214dbcb2dfd92b53397d5ebd451e6fe947f9b5add7
voice-input-runtime-linux-x64.tar.gz 10545189c1d8db3a47d2fc1e9bf5d25457c87de7430b86dfc1a5ae25dc6c3f16
voice-input-runtime-win32-x64.tar.gz 9eb60bbb11f26904f6d2cff11dbc52858ddfea81b81c85e7b07b2f9575cccf34
```

### 2. Extension — published and verified

X ticket 4c58c8b pushed. Refetched main 0b81a63, merged --no-ff 9de3b3e853862c3e65f23461585dc424a1254deb; parent 2 and exact tree checked separately, secret gate clean, base unchanged before push. Confirmed main. [Annotated voice-input-v2.0.0](https://github.com/AutoByteus/autobyteus-extensions/releases/tag/voice-input-v2.0.0) 81ea70c47eab96c101253358fc1435033b34a648 → that merge, [49804008487](https://github.com/AutoByteus/autobyteus-extensions/actions/runs/49804008487) success. Two assets. Anonymous download SHA-256 6589eb6442f3ba209865ede2f9a7a78804d264145dbead6ba2907b86393dbfd3 matches .sha256; exact four packed files match tag byte-for-byte, no extras. Catalog unchanged (1.0.0).

### 3. Workspace beta and mobile policy

- W codex/voice-input-transcription-853 b01fad2f80ba0c549adab03d556d387136ab61a6 pushed after hygiene and Secret Gate (41 commits); refreshed cd391c8a22, merged --no-ff 66554261b08001db3ac8083a443ed95d6965ed79 on finalize/voice-input-transcription-853. Separate parent 2 and tree equality checks; 42-commit Secret Gate passed. Re-fetched identical personal base before push. Prior evidence stands; only policy, records and docs followed integrated verification.
- **AC-017 proven**: anonymous [blob](https://github.com/AutoByteus/autobyteus-workspace/blob/personal/docs/privacy/ios-mobile-privacy-policy.md) and [raw](https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/docs/privacy/ios-mobile-privacy-policy.md) both HTTP 200 after merge, before catalog. Blob contained exact approved bullet and December 16 date. Raw equals merged policy (SHA-256 93702e8aee32dd5b1f50564bac448e6043e74524c978276b64037c0fc13f9b77). Covers Built-in, owner's Other server, no developer receipt and 2.0 memory vs legacy temporary file. Only date and specified bullet differ from previous policy.
- On the merged tree: licensing (10030 files) and artifact hygiene (125733 paths, longest 200) passed, Secret Gate v1.5.19-beta.1..HEAD passed (43 commits). Both fixed lists reverified as in DR-001 (same hashes, both keys matched; public Voice Input 1.0.0). Clean environment pnpm install --frozen-lockfile --offline, server prebuild and build passed; built-in agents bootstrap passed. Built node probe tickets/done/applications-catalog/probes/api-post-release-check.mjs verified the public listing with no overrides: proofline 0.3.1, lead-radar 1.3.0. python3 scripts/release_smoke.py exited 0 (13/13, no waiver):

```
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

commit    66554261b08001db3ac8083a443ed95d6965ed79
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 102s, antigravity 18s, autobyteus 8s
result    PASS
```

- **DEC-015** (2026-12-16 13:13 UTC): re-fetched tags and personal (66554261b0) immediately before helper. Newest v1.5.19-beta.1. Apple US public lookup 6777895941 returned 1.5.18. PM: 1.5.18 line closed, no AutoByteus stable 1.5.18; iOS [1.5.18-beta.5](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49736469753) failed, [1.5.19-beta.1](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49747891356) succeeded. No direct App Store Connect access. Chose **1.5.19-beta.2** explicitly on open marketing line 1.5.19 (Android code 10051902). No default version inference.
- Moved aside only untracked SDK dist outputs. Clean tree; `bash scripts/desktop-release.sh beta --base 1.5.19 --branch finalize/voice-input-transcription-853 --no-push` passed (official URL via process-only normalization, admin ryan-zheng-teki, witness Desktop 49747891311 attempt 1, signing code 2be8978256). Migration recorder ran, no order change. Only web version bumped. Additional Secret Gate passed for version and previous tag range (44 commits). Confirmed unchanged remote base again before personal push. Pushed [annotated v1.5.19-beta.2](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.19-beta.2) separately, tag object 202b2c348f7c97acc867f1bb9e303cc6d5fe84cb → release commit 50e32d8ec1ce734bdf6d56a541580477337217db, verified remote.
- [Android 49805151748](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49805151748) succeeded. Downloaded APK checked with apksigner and aapt: org.autobyteus.mobile 1.5.19-beta.2 (10051902), signer SHA-256 82300c43e2b74ae48fa648a1ec09ea760c775e24cbe5d6b2ed5d5b28458f2104 identical to downloaded beta.1.
- [Server 49805151636](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49805151636) succeeded. Docker Hub autobyteus/autobyteus-server 1.5.19-beta.2 and beta both sha256:922e0b05ac92bc8b148450b59c91fbe4e9a87aa5e309bd166175583622be86f6 (linux/amd64, linux/arm64); latest unchanged sha256:1463a51a60b19580b3a0293100a2b342b8f6b15c415aae80656c69ff8ddf2314.
- [Desktop 49805151656](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49805151656) succeeded on attempt 3, including macOS ARM64 and Intel, Linux ARM64 and x64, Windows and rejoined WSL archive check. The beta was a GitHub non-draft prerelease; GitHub Latest remained v1.5.17.
- All **30** expected files uploaded with nonzero sizes and digests. Four updater feeds name 1.5.19-beta.2. Referenced files present; checked sizes where supplied. Windows metadata omits size, so downloaded the EXE and checked GitHub size and SHA-256 and both updater SHA-512 fields. WSL descriptor names, sizes and checksums agree with GitHub part metadata (not a local redownload of both parts). Signed Linux desktop records verified with the production public key using verifyRecord and signed server descriptions with the shipped Ed25519 public key. Both architectures matched GitHub archive digest and size. APK also matched GitHub and sidecar checksum.

```
complete 30 WSL descriptor vs GitHub 2787789248 bytes 2 parts
server last 2026-12-16T13:24:55Z feeds first 2026-12-16T14:30:35Z
latest-linux-arm64.yml 1.5.19-beta.2 1
latest-linux.yml 1.5.19-beta.2 1
latest-mac.yml 1.5.19-beta.2 4
latest.yml 1.5.19-beta.2 1
apk sha256:f2991677eb9b9a45eab39f46e221555c6e6d8a1f77dbd0b5c0f42a63a34db8eb
AutoByteus_personal_linux-x64-1.5.19-beta.2.AppImage signed and matched 361614269 sha256:b65928bcd803b0619c0c67a62e9fdd290ba6c84eeaff8df3c47e20ef023e203d
autobyteus-server-1.5.19-beta.2-linux-x64.tar.gz signed and matched 151149336 sha256:8c07ba30a4cf361924b9f107105fb8d4844ecb45232ec01e2e0ffc94483d949d
AutoByteus_personal_linux-arm64-1.5.19-beta.2.AppImage signed and matched 352301876 sha256:1ec361ff328ee32fce514e8a2a55bf1092924f942822aa2d9f201d329a554385
autobyteus-server-1.5.19-beta.2-linux-arm64.tar.gz signed and matched 150343227 sha256:c98cfcc8781343ab836928857e55cdb97d2ef478c9a7d36083ce9e33791e3fd2
```

### 4. Signed catalog — published and verified

- Founder instructed delivery to continue while the iOS upload was pending. See DEC-017 revision and SR-008 addendum, wording supplied by Solution Designer. No iOS product code changed; privacy page live. **Sequence exception**: issued the beta action notes and catalog after all 30 assets and the three non-iOS workflows passed, without waiting for TestFlight. The upload is still required. No test or signing checks waived.
- Only 853 appeared in first-parent merges since beta.1. Used its archived release-notes.md action section above the generated comparison link, preserved one copy of the triplicated link; readback confirmed unchanged asset IDs, hashes, tag and prerelease flags.
- Updated only Voice Input in X catalog.json from the released manifest, canonical package URL and checked SHA. `node scripts/check-catalog.mjs catalog.json` verified all four packages. Ticket 74bb14e6512d62a5ccad35c3708196e871b77659 pushed, merged --no-ff on unchanged 9de3b3e; second parent and tree checked separately. Both redacted scans clean. Pushed main 3eddab284765b3e7c23db9af73442f764232e675, fetched and confirmed. Reverified public policy bytes and signed old catalog baseline before dispatch.
- [Catalog workflow 49822062252](https://github.com/AutoByteus/autobyteus-extensions/actions/runs/49822062252) on 3eddab2 passed test, package checks, sign and publish. [Public catalog](https://github.com/AutoByteus/autobyteus-extensions/releases/download/catalog/extensions-catalog.json) SHA-256 317b5f82e2d3d1a72b2667a2117afc91724f6eb071a7a90230c18e64ce4ead6a matched main byte-for-byte; .sig verified against upstream and beta embedded keys. Other three entries identical to previous catalog. **Voice Input 2.0.0, every-node**, darwin arm64/x64, linux x64/arm64 and win32 x64.
- AC-021 install: narrow live standalone node check with an empty HOME, temp and data directory on macOS ARM64. No key, manifest or catalog overrides. Used the built server from the pre-tag checks; git diff verified its code identical to the tag and ran the repository release-identity writer on the tagged tree. Production composeNodeExtensions fetched and verified the signed list; real package installed, enabled and correctly waiting for a provider. Stopped the manager and removed disposable data. No model selection required for this installation check. Prepublication API evidence covers speech.

```
AutoByteus standalone node 1.5.19-beta.2 darwin arm64 verified voice-input 2.0.0 notInstalled
after installed 2.0.0 enabled true ready false starting false
PASS production catalog and package, no provider chosen
```

### Recovery — monitored together, no tag moved

| Failed job | Classification and evidence | Action and result |
| --- | --- | --- |
| Desktop 153448221168, Intel, attempt 1 | Platform. Zero steps, no logs, annotation “The job was not acquired by Runner of type hosted even after multiple attempts”. | Reran just this job with dependents. Intel 153466357667 passed. |
| Desktop 153487616473, publish, attempt 2 | Platform. GitHub upload returned “##[error]<!DOCTYPE html>” and “Unicorn! … GitHub”; 25 assets, missing .001 and all feeds. | Reran publish only on identical SHA. Attempt 3 passed; all assets verified. |
| iOS Archive And Upload 153477483016 and 153489021993 | Platform. Each had zero steps, no runner, no logs and the same hosted-runner acquisition annotation as Intel. | Reran only each cancelled archive job. No Apple upload attempted by those jobs. |
| iOS Archive And Upload 153501019946, attempt 3 | Platform. Same hosted runner acquisition error after 15 min, zero steps/no logs. | Reran only that job on the identical commit. Attempt 4 acquired a runner and succeeded. |

**iOS upload verified:** [49805151796 attempt 4, job 153513172326](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49805151796/job/153513172326). Build/test, signed archive and export passed. xcodebuild MARKETING_VERSION=1.5.19, CURRENT_PROJECT_VERSION=408. At 14:55:11 UTC on 16 December, altool reported “UPLOAD SUCCEEDED with no errors”. This proves upload to App Store Connect, not processing, tester group access or public availability. Read-only monitoring resumed after the application restart and transient API timeouts; no duplicate dispatch or upload. All four tag workflows now successful, 30 identical asset IDs/digests and action notes reconfirmed after iOS.

### DR-002 disposition and final receipt

- **AC-017 and AC-021 proven** under revised DEC-017. Verification and ordered beta publication complete; no stable workspace release, no SDK release, no separate hosted deployment or user-node modification. No new data migration. Preserve tags and fix forward on regression. Earlier DEC-013 Windows ACL exception remains. FU-001–004 to Solution Designer.
- Removed merged remote codex/voice-input-transcription-853 by checked lease in X (74bb14e6512d62a5ccad35c3708196e871b77659) and W (b01fad2f80ba0c549adab03d556d387136ab61a6). No remaining ticket branches on those remotes. X user checkout /Users/normy/autobyteus_org/autobyteus-extensions fast-forwarded main to 3eddab284765b3e7c23db9af73442f764232e675, removed worktree and both local temporary branches. R release/0.4 remains at b017a89 as a release line, not a ticket branch; removed runtime worktree, no remote ticket branch. R user checkout /Users/normy/autobyteus_org/autobyteus-voice-runtime is on main, not the target: left untouched.
- Final W records push, checkout SHA, worktree and local temporary branch removal and terminal eligibility are recorded after this commit in the local receipt /Users/normy/autobyteus_org/autobyteus-delivery-records/voice-input-transcription-853-20261216/receipt.md. No broad worktree pruning needed; explicit removal clears each registration.
