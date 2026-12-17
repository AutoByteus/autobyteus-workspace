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
