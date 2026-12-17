# Stable v1.5.19 · autobyteus-874

## Decision and candidate

- Release Requested, SR-002, REQ-2/3. Founder D-2(c), 2026-12-17: release beta.3 behavior unchanged. The decision supersedes the earlier UC-2/3 approval holds and UC-6 state in the requirements table. No separate deployment, founder node change or App Store submission. This is a release-only round; design, implementation, docs sync, handoff summary, and Verify From Evidence are not applicable. Verification is the release guide plus the specific acceptance checks.
- AC-1/2: see [investigation](investigation-notes.md), L1–L12 and F-1–6. Unset model means no routing; explicitly off persists. Configuring a router model enables routing unless explicitly off. Upgrading a v1.5.17 node with a prior model choice and no stored switch enables routing and can consume tokens. The two identical screenshots show the same resulting UI; the stored-state observations and controlled delegation tests distinguish the paths. The founder accepted that cost exposure. No separate critical cost regression identified; this is not a new metering accuracy or spend guarantee.
- Bootstrapped investigate/autobyteus-874-routing-activation; checkpoint ebf57e5654 protected only the investigation and approval records. Per RELEASE.md (a7ebaa88b0) created finalize/autobyteus-874-routing-activation directly from origin/personal 3e6de7ad84caf587fcf29b34719fb438c3a8fcc7. No ticket branch merge or publication. Compared against v1.5.19-beta.3 (8c71a15ec8): only ten archived 314 records differ. No new build input or platform workflow change, so no build-only dispatch.
- Confirmed no competing release or duplicate, GitHub Latest v1.5.17, App Store US 1.5.18, Android versionCode 10051999. A preliminary broad tag listing included 2026 personal E2E tags; the project release parser explicitly excludes them. Verified newest recognized remote tag was v1.5.19-beta.3. Rechecked exact candidate, tags and in-flight release runs before pushing. No release gate failed and no waiver was used.

## Pre-tag proof

- Official admin ryan-zheng-teki. Desktop trust checker passed separately and inside the helper, signing code 2be8978256, beta.3 witness run 49899535900 attempt 2. Process-local GitHub URL normalization for the read-only origin check; push via the existing official SSH alias. No signing material changed.
- Isolated worktree, Node 22.23.1, frozen pnpm install, server prebuild and build, serialized low-priority checks. Both public catalog keys matched their repositories; fixed JSON and signature assets present, Voice Input listed. Built node verified applications without overrides (proofline 0.3.1, lead-radar 1.3.0).
- Licensing passed (10,033 files), artifact hygiene passed (126,032 files, max 200). Secret gate passed on the checkpoint, the delta from beta.3, the entire v1.5.17 range (575 commits before release, 576 including release), and the version commit separately. Actual python3 scripts/release_smoke.py summary:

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

commit    3e6de7ad84caf587fcf29b34719fb438c3a8fcc7
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 92s, antigravity 20s, autobyteus 9s
result    PASS
```

- Supplied the archived release-notes.md from a separate staging directory to keep the verified tree clean. Ran `bash scripts/desktop-release.sh release 1.5.19 --release-notes <archive>/release-notes.md --branch finalize/autobyteus-874-routing-activation --no-push`. Migration recorder passed with no order change. Confirmed only the web version and exact curated notes changed; no product delta from the candidate. Pushed HEAD:personal then annotated v1.5.19. Remote tag b5d7ab14ee34f3b6530f2d95c569486c2f77e019 peeled to e4d0ceca577c0d7ab466e8725367d5bc08198902 with exact parent 3e6de7ad84. No duplicate or moved tag.
- Reviewed the stable-to-candidate first-parent changes and ticket notes: 843 Windows install and Tailscale, 844 app conversations and SDK, 848 phone dictation, 852 privacy and 853 transcription (870 separate extension), 771/314 routing, 863 run model menu, 127 native Claude. Per Solution Designer’s supplemental handoff, 687 including 873 is planned, not a regression. Verified 0c950ee5b3 was not in the candidate. No dependency on that work.

## Publication evidence · 2026-12-17 UTC

[Stable v1.5.19](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.19) is non-draft, not a prerelease, and GitHub Latest. Verified via releases/latest API and unauthenticated public latest redirect and HTML. All four push runs were watched together. All jobs finished successfully on the tagged commit, first attempt, no reruns, redispatches or recovery.

| Run | Result | Published proof |
| --- | --- | --- |
| [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49986090121) | Success | Both macOS builds, both Linux builds, Windows installer and WSL archive, signing and updater publication. |
| [Android](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49986090126) | Success | Downloaded signed APK (4,678,640 bytes) matches the checksum file and GitHub digest. |
| [iOS](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49986090088) | Success | Build and simulator checks, signed IPA, App Store Connect/TestFlight upload. Job 154089010443 at 06:17:42: “UPLOAD SUCCEEDED with no errors”. No submission for review or assertion of tester availability. |
| [Server Docker](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49986090085) | Success | Both signed server packages, linux/amd64 and linux/arm64. Docker Hub autobyteus/autobyteus-server tags 1.5.19, latest and beta resolve to the same digest 7de11fb700f2dc41238e68a450e29c45fccf93a2ed5205d7e1192fb9b3b83803. Prior versioned beta.3 unchanged. |

- AC-3: [rollout.json](evidence/rollout.json) records the exact 30 uploaded assets, sizes, digests, timestamps, workflow attempts, jobs and Docker pointers. Compared names with the beta.3 inventory using the stable version. Independently verified the two server description and two canonical AppImage signatures against the project public keys, including architecture, version, byte counts and GitHub payload SHA-256. All six server files were present by 05:55:40; four updater feeds started at 06:29:21. All feeds name 1.5.19; Linux x64 and arm64 blockMapSize values 377714 and 370033.
- Windows: CI rejoined the exported archive and passed the WSL checks (no Docker marker or sudo, private display socket, Linux x64 Computer Engine available). Downloaded the [manifest](evidence/wsl-proof.json) and both parts from this release. Verified the CI job 154078996279 log against all names and sizes, 1,900,000,000 + 892,985,247 bytes, both SHA-256 values and the ordered 2,792,985,247-byte concatenation b7ee6f29d98e5bf5369d8f20e436adf82c83593231b6c90f8bdf25e3304a466a. These checks do not assert a physical Windows installation.
- AC-4: [curated notes](release-notes.md) match the tagged file and published body (trailing whitespace aside). Checked the public page for pre-upgrade backup and permanent removal, the activation warning, the real-switch test gap, native quota limits and the planned features. No supported rollback: contact support and fix forward. The automatic-switch change, retained conversations and history, and separate auto-approval default are disclosed.
- AC-5: release gates and readback passed. No new paid quota experiment; AC-021 (prior D-25) remains untested with a real blocked model. Existing combined totals, missing per-key status and spend limits are not new regressions. No deployment or founder node changes.

### GitHub asset names

- `AutoByteus_personal_android-1.5.19-release.apk`
- `AutoByteus_personal_android-1.5.19-release.apk.sha256`
- `AutoByteus_personal_linux-arm64-1.5.19.AppImage`
- `AutoByteus_personal_linux-arm64-1.5.19.AppImage.release.json`
- `AutoByteus_personal_linux-arm64-1.5.19.AppImage.release.json.sig`
- `AutoByteus_personal_linux-x64-1.5.19.AppImage`
- `AutoByteus_personal_linux-x64-1.5.19.AppImage.release.json`
- `AutoByteus_personal_linux-x64-1.5.19.AppImage.release.json.sig`
- `AutoByteus_personal_macos-arm64-1.5.19.dmg`
- `AutoByteus_personal_macos-arm64-1.5.19.dmg.blockmap`
- `AutoByteus_personal_macos-arm64-1.5.19.zip`
- `AutoByteus_personal_macos-arm64-1.5.19.zip.blockmap`
- `AutoByteus_personal_macos-x64-1.5.19.dmg`
- `AutoByteus_personal_macos-x64-1.5.19.dmg.blockmap`
- `AutoByteus_personal_macos-x64-1.5.19.zip`
- `AutoByteus_personal_macos-x64-1.5.19.zip.blockmap`
- `AutoByteus_personal_windows-1.5.19.exe`
- `autobyteus-server-1.5.19-linux-arm64.json`
- `autobyteus-server-1.5.19-linux-arm64.json.sig`
- `autobyteus-server-1.5.19-linux-arm64.tar.gz`
- `autobyteus-server-1.5.19-linux-x64.json`
- `autobyteus-server-1.5.19-linux-x64.json.sig`
- `autobyteus-server-1.5.19-linux-x64.tar.gz`
- `autobyteus-wsl-1.5.19-x64.json`
- `autobyteus-wsl-1.5.19-x64.tar.gz.001`
- `autobyteus-wsl-1.5.19-x64.tar.gz.002`
- `latest-linux-arm64.yml`
- `latest-linux.yml`
- `latest-mac.yml`
- `latest.yml`

## Records and checkout

Archived as tickets/done/autobyteus-874-routing-activation. A records-only commit follows the immutable release on personal. Post-push receipt: autobyteus-delivery-records/autobyteus-874-routing-activation-20261217/receipt.md beside the main checkout. It records that later commit, checkout alignment and task cleanup, which can be verified only after the records push.
