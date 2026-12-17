# Delivery / publication — autobyteus-876, DR-001

## Scope, decision and integrated state

Founder 17 December 2026: “For this ticket we need to do release thanks write in the requirement” (REQ-007, AC-008, DEC-002). Beta only. Publish the compatible runtime patch, Voice Input package, AutoByteus beta including Android, then the signed catalog, verifying the upgrade on an isolated node. No personal node or phone changes by delivery.

| Repository | Bootstrap and refresh, ticket codex/android-dictation-no-speech-876 | Guide |
| --- | --- | --- |
| W autobyteus-workspace | origin/personal ec69b5d018e5e585d8d9b86275abc0fc67ed7b0f → reviewed 3be02d487c | RELEASE.md at ec69b5d018 (last edit a7ebaa88b0) |
| R autobyteus-voice-runtime | origin/release/0.4 b017a890e5c945b712f79fca2d44b2116e1deebe → reviewed 58e69f0848 | RELEASE.md blob d74614e77c: apply Python 0.3.x procedure on design's current 0.4 branch as for 853; no merge into main. Recommend guide generalize maintenance branch examples; no standing rule changed. |
| X autobyteus-extensions | origin/main 2fef20ff746b457ecd270916087015faed451abb → reviewed f3ae3460da | RELEASE.md blob e93ab77f47 and README Releasing |

All three trees clean and already current on fetch with tags (53/0, 5/0, 3/0 ahead/behind respectively). No checkpoint, base merge or impact rerun required. Docs began after refresh; no product edits. No W build-only trigger. Reused IMP-22 fresh packaging and tests (42 with dependencies), X IMP-16 clean clone 140/140 and package checks. Each target merge uses finalize/android-dictation-no-speech-876 off current target, --no-ff, separate second-parent and exact tree confirmation, refetch before target push. Secret Gate on W and redacted gitleaks in X/R before ticket and target pushes.

## Evidence judgement

Sufficient to finalize. Reviewed CRR-006, CRR-007, API-REV-003 proof and underlying files in evidence/. Medium / High, independent route. 96.1% (95/98/96/96/97/96/95) exceeds 95% target and 90% floor. No new validation requested. No waiver of release gates.

| AC | What was verified | Judgement |
| --- | --- | --- |
| 001–002 | API-03.log and API-04.log final packaged Mac MLX and hosted Linux faster-whisper (DEC-003): required 42 speech, 19 controls, seven English long/gapped cases; restart and varied both 112/112 spaced, 544 characters. IMP-19-detector.log: 114 real and 512 generated comparisons, no differences, warm median 25.84 ms. | Proven with variation. First final runs each 68/69, not perfect: supplementary Mandarin differed from isolated readings. Both diagnostics matched fixed SR-011 reference 146/146, 12 punctuation marks; substitutions, not missing/reordered phrases. Genuine repetition at a restart may be trimmed. |
| 003,006 | API-05.log, API-06.log: emulator paired WebView → real node → shared Mac server, short 1.038 s, 5.044 s, 7.519 s, 2 s noise no draft change, short retry appended once. API-08.log: Xiaomi permission unavailable, temporary apps removed. | Proven on emulator. Physical microphone and acoustics accepted unverified DEC-001 option b; founder checks after release, not a blocking pre-release check. |
| 004 | API-06.log: 16000 and 9600000 zeros interrupted, zero uploads; 15999 zeros and nonzero in 16001 finished and posted. Next take starts. | Proven. |
| 005 | API-05.log matched five uploads to metadata, four transcribed and one no-speech, status separately models. | Proven on exercised paths; no credentials, audio or text in those records. |
| 007 | API-07a.log 1 signed install/real route pass; API-07b.log four Chrome checks including Test, fake microphone, zero page errors. API-05.log final 07c phone 16 and owner 48 kHz status 200, each 112 ordered words. Reused unchanged endpoint cases and 853 whisper.cpp. | Proven at changed boundaries, no iPhone hardware assertion. |
| 008 | API-05.log candidate upgrade 2.0.1/0.4.0 → 2.0.2/0.4.1 kept model, venv, provider and sharing, added ONNX. Delivery separately prepared public 2.0.1 via built node, ready-here 0.4.0 before rollout. | Requires public deployment proof below. |

Docs updated per docs-sync-report.md; see handoff-summary.md and delivery-revision-record.md. Archived under tickets/done/android-dictation-no-speech-876 for workspace merge. No operator data migration. Preserve tags and fix forward. Restoring an older catalog would not roll back installed extensions.

## Runtime and package

- R docs 85904de → release/0.4 merge 0347395f8a278b2da70bb6d867ee29ebe7006256. [Build-only 50127596906](https://github.com/AutoByteus/autobyteus-voice-runtime/actions/runs/50127596906) passed, publish skipped. Annotated [v0.4.1](https://github.com/AutoByteus/autobyteus-voice-runtime/releases/tag/v0.4.1) dbf058f32c91956cdc94a14662ab6559279c89ff points to that exact merge. [50127781629](https://github.com/AutoByteus/autobyteus-voice-runtime/actions/runs/50127781629) passed. Downloaded five public assets; 0.4.1 manifest and four canonical URLs and hashes verified. Detector binary exact, notices and modules match (first literal comparison flagged Windows text; confirmed only expected CRLF and checked launcher). No artifact changed.
- X docs 794e8c4 → main merge cabf6542aa8454c3e4f92a87c459abc202e57328. Annotated [voice-input-v2.0.2](https://github.com/AutoByteus/autobyteus-extensions/releases/tag/voice-input-v2.0.2) d8841643b1d0e60af8ff203f8104914d1387db35, [50128159619](https://github.com/AutoByteus/autobyteus-extensions/actions/runs/50128159619) passed. Public tarball SHA-256 99ef9940a441a3eb5ddce9b953932fec397112e192036ae0706fc1e5a9aa1aef matched sidecar; verified all four files byte-for-byte against tag and no extras. Catalog unchanged until separate release.

## AutoByteus beta

- W ticket 58df1eb35780f145b998552e16121e7ea90f0a9b pushed; merged into personal e4849543a3bb9c0d0ef5cfc91ca0e4d8b23467c2 after fresh ec69b5d018. Passed pre-push Secret Gates for 54 and 55 commits; confirmed parent 2, tree and unchanged base before pushing. v1.5.19..merge has only this ticket's first-parent merge; collected its archived release-notes.md action section including limitations.
- On the merge: licensing 10033 files and artifact hygiene 126147 paths (max 200) passed. Secret Gate v1.5.19..HEAD clean (56 commits). Frozen offline pnpm install, server prebuild and build passed. Public catalog 2.0.1 and applications listing both verified anonymously (JSON + Ed25519 signatures, upstream keys equal built-ins); before-catalog bytes matched X main. Built node probe tickets/done/applications-catalog/probes/api-post-release-check.mjs verified proofline 0.3.1 and lead-radar 1.3.0 without overrides. Clean environment python3 scripts/release_smoke.py passed all 13, no waiver:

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

commit    e4849543a3bb9c0d0ef5cfc91ca0e4d8b23467c2
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 104s, antigravity 18s, autobyteus 8s
result    PASS
```

- GitHub latest stable v1.5.19 and successful iOS 49986090088. Fetched tags, helper next-beta 1.5.20-beta.1, Android code 10052001. Moved aside only untracked SDK dist outputs. Ran `bash scripts/desktop-release.sh beta --base 1.5.20 --branch finalize/android-dictation-no-speech-876 --no-push` with process-only canonical URL for the verified GitHub SSH alias and admin login ryan-zheng-teki. Trust witness v1.5.19 desktop run 49986090121 attempt 1; signing code 2be8978256. Migration order check passed; no order change, only web package version bumped.
- Secret Gates for version commit and full release (57 commits) passed. Confirmed unchanged remote base again before pushing personal then [v1.5.20-beta.1](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.1); verified remote annotated 4fbc2d89a80d230730962be78f6566be7d403972 → d9cd3de0d62f6ed7b333b1dec401c7f79a623980. Watched four workflows together.
- [Desktop 50129506658](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50129506658), [Android 50129506651](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50129506651), [Server Docker 50129506564](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50129506564), [iOS 50129506606](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50129506606/job/154587311624) all passed first attempt. No release incident or waiver. App Store Connect upload “UPLOAD SUCCEEDED with no errors” 19:17:05 UTC on 17 December, signed archive 1.5.20 (411); not a claim about processing or tester availability.
- Non-draft prerelease, 30 assets. Compared complete file inventory, size and digest metadata with both signed Linux AppImage records (verified with production public key), both signed server descriptions (verified with shipped key), WSL descriptor and both parts (GitHub digests, not a local re-download). Four updater feeds reference this version and present files, compared listed sizes and downloaded Windows EXE SHA-512. Six server files preceded all feeds. Downloaded APK SHA-256 agrees with GitHub and sidecar, apksigner and aapt confirm org.autobyteus.mobile 1.5.20-beta.1 (10052001), same signer as stable 1.5.19 (SHA-256 82300c43e2b74ae48fa648a1ec09ea760c775e24cbe5d6b2ed5d5b28458f2104). Published the archived action section and limitations above one copy of the duplicate generated changelog. Confirmed body and unchanged tag, flags and asset IDs and hashes.
- Docker Hub autobyteus/autobyteus-server:1.5.20-beta.1 and :beta same sha256:d6f72a889968fe988b65b9233e195f0944cf14cce49aa452468f572255424ab9, linux/amd64 and linux/arm64. GitHub Latest remained v1.5.19; Docker latest retained sha256:7de11fb700f2dc41238e68a450e29c45fccf93a2ed5205d7e1192fb9b3b83803.

```
complete 30 WSL descriptor vs GitHub 2799884762 bytes 2 parts
server last 2026-12-17T18:53:51Z feeds first 2026-12-17T19:28:38Z
latest-linux-arm64.yml 1.5.20-beta.1 1
latest-linux.yml 1.5.20-beta.1 1
latest-mac.yml 1.5.20-beta.1 4
latest.yml 1.5.20-beta.1 1
apk sha256:2fb783615f46b593bdf6a0e30c4009b6a1346627836db1c9d27046b1a5ef9edd
AutoByteus_personal_linux-x64-1.5.20-beta.1.AppImage signed and matched 363844534 sha256:1bde03f44f00049a5380557be2456f3fb5ac0d4441599242e4c4325e19720fa4
autobyteus-server-1.5.20-beta.1-linux-x64.tar.gz signed and matched 153598892 sha256:a8927c78003f2fafe216e598107830b7c707454805c5f445a281e4616f929f76
AutoByteus_personal_linux-arm64-1.5.20-beta.1.AppImage signed and matched 354537418 sha256:3f7b03c3e4be2122a33271f4e8c71cd711ca15b39b0d66fd3cc2a7364c0547a9
autobyteus-server-1.5.20-beta.1-linux-arm64.tar.gz signed and matched 152794688 sha256:a82b19e2d81e5e8ca9b2684523d2b53dad04d31dc53eb161556ac92b7b2c600d
```

## Signed catalog and AC-008

X ticket ee397b4d20d34895b5dc1ea5f62eaa78da6ca66b changed only the Voice Input version, package URL and SHA-256. `node scripts/check-catalog.mjs catalog.json` passed for all four packages. Merge 16d283b138f0dc7410ba4a7730db4d5bb495f829 on unchanged cabf654 pushed to main, confirmed remote. Rechecked the public baseline before dispatch. [Release the catalog 50138782335](https://github.com/AutoByteus/autobyteus-extensions/actions/runs/50138782335) on this exact revision passed. [Public catalog](https://github.com/AutoByteus/autobyteus-extensions/releases/download/catalog/extensions-catalog.json) SHA-256 95b4edbaec421e7a8f698cc8b5af1fdb1340ce45f38a9ddad99104e2bd1eac90 equals X main byte-for-byte, signature verified with repository and built-in keys, other entries unchanged.

**AC-008 proven.** Isolated Apple silicon node and temporary HOME on the built W server, production composeNodeExtensions and signed GitHub catalog, no key, URL or model overrides. Installed 2.0.1 before publication, selected Built-in, confirmed 0.4.0 ready then stopped. Same data after publication, beta identity via standard writer (server source unchanged from merge). Refreshed verified catalog, asserted Update available, called update, waited for enabled and ready, compared getSettings prepared runtimeVersion and installation.json, weights inode/size/mtime and extracted modules, notice and detector against R. Stopped the manager. No user setup touched.

```
verified production catalog 2.0.1 installed null update null
ready ready-here runtimeVersion 0.4.0 model whisper-small-mlx bytes 481307592
stopped
verified production catalog 2.0.2 installed 2.0.1 update available
ready ready-here runtimeVersion 0.4.1 model whisper-small-mlx bytes 481307592
weights preserved; 2.0.2 installed and enabled
speech_backends.py 1c1c825d3823dc7bca9b2fb2fb2bf3a543c84fee1e90619b15ea277e8b3465b0
speech_activity.py 43347483b126b4b0073f0d10bc827dbbd86cf59897dedcca0fd4933cebe44f4c
silero_vad_v6.onnx 4cbf549b8326f60f80f2536d9eefeb450a9abe83365a098031c89719f1be17d2
THIRD_PARTY_NOTICES.md 3c67b43e9b44647709bf58e30bfd254643a38606599034e9f46055d26086283c
stopped
```

## Final disposition

Verification and ordered publication completed. Founder reaffirmed via Solution Designer on 17 December: “Yeah, just release, please. After delivery engineer release, there's no need to test now. Yeah, please just ask the delivery engineer to release the beta.” No phone testing by delivery or further request for it. No stable app release, SDK publication, hosted deployment or upgrade of personal nodes. DEC-001 hardware risk remains unverified, not a passed case. FU-001–003 for Solution Designer, including mixed language FU-003.

All three merged remote ticket branches deleted with ancestry and exact-tip leases and absence verified (W 58df1eb357, X ee397b4, R 85904de). X main checkout /Users/normy/autobyteus_org/autobyteus-extensions fast-forwarded to 16d283b138. R checkout /Users/normy/autobyteus_org/autobyteus-voice-runtime is on unrelated main, left untouched; origin/release/0.4 at 0347395. X and R dedicated worktrees and local codex and finalize branches removed. W records push, final checkout SHA, local cleanup and eligibility follow this commit; see the durable local addendum /Users/normy/autobyteus_org/autobyteus-delivery-records/android-dictation-no-speech-876-20261217/receipt.md.
