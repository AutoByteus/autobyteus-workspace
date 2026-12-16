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
