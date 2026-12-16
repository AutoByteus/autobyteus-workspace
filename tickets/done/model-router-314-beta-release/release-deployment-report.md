# autobyteus-314 · Beta 1.5.19-beta.3

**Published and verified.** See publication below. The release tag is immutable.

## Authority and scope

- SR-018 (REQ-024/025, D-28/29), founder via PM and Solution Designer. Release Requested for work already integrated on origin/personal. This addendum has no code route; new design, review, docs sync, handoff summary and Verify From Evidence are not applicable. Original 314 (Large/High) delivery and approval records remain in ../model-router-outcome-feedback/.
- Beta only per RELEASE.md (a7ebaa88b0). The founder temporarily held tagging for another merge and then explicitly resumed after the remote update. The later instruction supersedes the original timing: 127 is included here; no separate release. No stable publication, App Store submission or deployment. TestFlight upload only on iOS.
- Bootstrap release/autobyteus-314-beta at d14d61cc60, local checkpoint 26dca318d6 for the three handoff records. No ticket branch merge or push required. Refreshed finalize/model-router-314-beta-release to 44b0741aef459b8c63f5add8e9c0924fbdb849c2 on origin/personal, replacing the earlier smoke basis with the updated checkout. First-parent merges since v1.5.19-beta.2: 870 records, 314 (410d04bc53), 127 (454568c8c2). Both product merges verified by git merge-base --is-ancestor against remote target before tagging and against the peeled release tag. The release guide and workflows did not change.
- Consent and notes: 314 supplied the sole user-action section. Added its AC-021 disclosure (D-25; controlled switches passed, no real blocked switch with a classifying runtime) and 127's Continue, cache, thinking and Stop behavior. Save legacy usage, decision, switch and proposal logs **before** upgrading. No supported rollback: contact support and fix forward, never move the tag or downgrade converted data.

## Release checks (2026-12-16)

- Clean isolated tree, frozen install, Prisma/client and narrow build preparation. Node 22.23.1 macOS arm64, serialized smoke at reduced priority. No waivers. Application listing verified by the built node (proofline 0.3.1, lead-radar 1.3.0). Both catalog public keys matched their main copies, fixed JSON and signature assets present. Desktop signing code 2be8978256, witness v1.5.19-beta.2 at 50e32d8ec1, run 49805151656 attempt 3. Trust preflight and helper passed. Licensing (10,033) and artifact hygiene (126,022; longest path 200) passed. Secret gate passed on 82 commits since beta.2, the release commit alone and the full 83 commits.
- Required smoke summary on the updated base:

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

commit    44b0741aef459b8c63f5add8e9c0924fbdb849c2
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 101s, antigravity 20s, autobyteus 9s
result    PASS
```

- Fresh tags, origin/personal and active release checks immediately before tag and push: no existing release containing 410d04bc53 or competing run. Apple US version 1.5.18 (6777895941), so skipped 1.5.18. Next unused after v1.5.19-beta.2 = 1.5.19-beta.3 (Android 10051903). Ran `bash scripts/desktop-release.sh beta --base 1.5.19 --branch finalize/model-router-314-beta-release --no-push`. Migration recorder left no delta. Only autobyteus-web/package.json changed. Explicitly pushed HEAD:personal then annotated v1.5.19-beta.3; ls-remote verified tag 33eafebfd1eb51f2f6ddc6bd5f78d85bbb3f540b peels to 8c71a15ec8046ae35034ee991c130c6324927746. Tag and SHA sent immediately to Solution Designer. No redispatch or additional tag.

## Recovery (times UTC)

- [Server Docker attempt 1](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49899535929/attempts/1): 20:41:56 amd64 job 153782389574 and 20:43:33 arm64 153782389483 failed at Set up Docker Buildx fetching public moby/buildkit:buildx-stable-1: “incorrect username or password”. Before the project's Login to Docker Hub step. Nothing published from those jobs. Per Recovery ran `gh run rerun 49899535929 --failed` once.
- [Attempt 2](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49899535929/attempts/2): 20:46:24 amd64 153785721181: “https://auth.docker.io/token: 429 Too Many Requests”; 20:46:35 arm64 153785720660: “unauthorized: incorrect username or password”. Same public BuildKit pull, again before login.
- Desktop Windows Linux archive 153783979858 (20:44:24) failed on a separate public base pull with “429 Too Many Requests: too many failed login attempts for username or IP address”. These are hosted-runner registry failures, not an app build or repository login failure. [Upstream report](https://github.com/actions/runner-images/issues/15549) covers both runner types. No project credentials changed.

- Desktop AppImage checks failed before the clean-image test could run: x64 153783979776 (20:47:57) and ARM64 153783979809 (20:48:16) could not pull ubuntu:24.04, “unauthorized: incorrect username or password” (Docker exit 125). Same platform incident.
- Founder via Solution Designer authorized continued monitoring and failed-job retries on the same tag. Docker attempt 3 (21:01) again hit rate limiting at Buildx on both architectures. [GitHub incident d3qyz0m9fr1n](https://www.githubstatus.com/incidents/d3qyz0m9fr1n) confirmed the external Actions runner Docker download disruption, later resolved. On signs of recovery (21:35), retried just the failed jobs on Docker (attempt 4) and desktop (attempt 2). Both passed, preserving earlier successes.
- iOS attempts 1 and 2: Build And Test iOS App jobs 153783406166 and 153795615262 cancelled with “The job was not acquired by Runner of type hosted even after multiple attempts”. No archive or upload on either. Platform capacity; failed jobs retried at 20:57 and 21:13. Attempt 3 acquired a runner and passed.
- All retries used `gh run rerun <id> --failed`, after inspecting job logs or the runner's failure annotation. See [attempts and failure lines](evidence/failed.json) and [final run, job and asset evidence](evidence/rollout.json). No code, workflow, secret or release reference changes during recovery.

## Publication and acceptance

[GitHub release v1.5.19-beta.3](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.19-beta.3) · verified 2026-12-16 UTC.

| Workflow | Final result | Verification |
| --- | --- | --- |
| [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49899535900) | Success (2) | Both Mac DMGs, ZIPs and blockmaps, signed-record Linux x64 and ARM64 AppImages, Windows x64 installer and WSL manifest/parts. Six server files present through 21:47:13, then all four updater YAML files from 21:57:17. |
| [Server Docker](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49899535929) | Success (4) | Both signed server packages. Docker Hub autobyteus/autobyteus-server:1.5.19-beta.3 and :beta have identical linux/amd64 + linux/arm64 manifest digest e67125940b90…; :latest and 1.5.19-beta.2 unchanged. |
| [Android](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49899535977) | Success (1) | Downloaded signed APK (4,678,648 bytes) matches the checksum sidecar and GitHub digest. |
| [iOS](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49899536092) | Success (3) | Build, simulator tests, archive and App Store Connect/TestFlight upload. Job 153829976848 at 21:55:39: “UPLOAD SUCCEEDED with no errors”. No submission for review; TestFlight processing and tester availability not asserted. |

- AC-031 proven: single new tag, version and ancestry above. Public non-draft prerelease, stable latest still v1.5.17.
- AC-032 proven: four successful tag-triggered workflows, all jobs green on the same commit, all 30 expected assets uploaded and non-empty. WSL build check passed in CI (rejoined export, no Docker marker or sudo, private display socket, Linux x64 Computer Engine). [Downloaded manifest](evidence/wsl-proof.json): parts of 1,900,000,000 and 893,061,864 bytes. Rehashed each part and their concatenation in order. All match the manifest and job 153822832187, including joined 2,793,061,864 bytes and SHA-256 816b0ef864e36a6cfb483fe5cce6c418cb76c454e68e723b09e88cdeb21812f1.
- AC-033 proven: after all workflows and asset checks, edited only the release body. Added the user action first, retained one copy of the duplicated generated changelog and verified [the published notes](release-notes.md) against the release API. Independently fetched the public HTML and checked startup deletion, AC-021 and Native Claude text.
- AC-034: publication gates met; Solution Designer independently checks the terminal receipt. No new user verification required. The previously accepted D-25 gap remains; no paid blocked-model experiment.

## Additional packaged check for 127

- [Worker proof](evidence/packaged-worker.json): downloaded both macOS CI artifacts from the tagged run, verified artifact SHA-256 and matched each nested ZIP digest to its final published asset. Verified both extracted apps with codesign --verify --deep --strict. Used each packaged Electron in Node mode with a clean environment and temporary home, not an installed app. ARM64 native and x64 under Rosetta passed; no physical Intel host tested.
- Offline derivative of the 127 built-image-fit probe: sent two synthetic 3840×2160 dashboard screenshots (PNG and lossless WebP) through the packaged native Claude Sonnet 5.5 sanitizer and Anthropic renderer, exercising JS and WASM decoding. Two cold worker posts produced 2576×1449 PNG and JPEG, no diagnostics. Warm repeat made zero further posts and rendered identical bytes. Originals untouched. No provider calls; not a live Claude conversation or GUI test.
- Windows x64: verified the actual WSL archive contains image-fit-worker.js, image-size, Jimp PNG and WebP support, and WebP codec WASM. Extracted just its server-package/node_modules; the same offline probe using **these** packaged modules on macOS x64 Electron under Rosetta passed with the same digest. This is payload evidence only. No Windows host: no Windows/WSL launch or native Linux x64 image-worker run. The separate CI WSL startup test is not a Claude test. Prior Linux ARM64 proof belongs to 127; no other platform launches inferred.

## Repository closeout

Archive: tickets/done/model-router-314-beta-release. Release commit and tag are already remote. This records-only commit follows the release on personal; no second version change. No edits to either original ticket. The post-push addendum in autobyteus-delivery-records/model-router-314-beta-release-20261216/receipt.md beside the main repository records the remote records SHA, fast-forward result for the user's checkout, and task-only cleanup (facts known only after this commit). The final handoff cites it.
