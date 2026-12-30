# AutoByteus v1.5.22-beta.8 and Application SDK 0.11.0 — autobyteus-1031

**Release Requested** · [Request](release-request.md) · [Notes](release-notes.md) · [Revision](delivery-revision-record.md)

The user's “yes release now” authorized a beta, then the four Application SDK packages. No stable release,
application publication, or manual update of the running installation. Already merged: size, architecture risk,
review route, docs sync report, handoff summary and feature evidence review are not applicable.
Verification follows [RELEASE.md](../../../RELEASE.md) at `31fc108e61`. No deviations or proposed guide changes.

## Integration and scope

Fetched `personal` and tags before edits and again at the cut. Bootstrap and integration base both
`f32d3d37a11a9526c7706333b72e609fd2b7de53`; no checkpoint, merge or impact rerun needed.
The first-parent merges since beta.7 were the 0.10.0 release and records (autobyteus-1020), plus:

- `9911672d62` (1003): send an application's page the display language before bootstrap and on switches.
- `bc15fc0a92` (1029): startup screen, chat and computer viewer in English and Simplified Chinese after rebuild.
- `aa3842d330` (158): refused Team and AgentOrg saves leave no folder and identify a broken file and reason.
- `86363510b6` (152): unused server code removed; no user-visible change.

No new migration, build pipeline or packaging change. No pre-tag build-only dispatch required. Signing
and notarization run on the release runners, not locally. No waiver or accepted unverified risk.

## Beta checks and tag

- Node 22.23.1, pnpm 10.28.2. Serialized heavy work on the shared machine (one-minute loads at install,
  build, smoke and SDK build: 35.22 / 40.63 / 49.68 / 38.68). Frozen install and
  `pnpm -C autobyteus-server-ts build` including prebuild and bootstrap passed.
- Licensing and artifact hygiene passed. Secret Gate passed for 87 commits from beta.7 and 88 with the bump.
- Extensions catalog and application listing: both repository public keys match the nonempty built-in keys;
  JSON and signature files present for each. Catalog lists voice-input. Built node, no overrides:
  `api-post-release-check.mjs` returned `status: verified entries: 2`.
- Admin signing preflight and helper passed: witness beta.7 run 52562852393 attempt 5; reviewed signer
  `2be8978256`. Grok plan complete with reset and sufficient headroom before both checks; no increase
  in on-demand use. `python3 scripts/release_smoke.py` exited 0:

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

commit    f32d3d37a11a9526c7706333b72e609fd2b7de53
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 147s, antigravity 22s, autobyteus 10s, grok-versions 445s
result    PASS
```

- Separate signed-in Grok check: one selected test passed, six skipped. Single GROK_RELEASE_TURN for
  2.0.31: marker present, one successful list_available_agents, recorded tokens equal turn total,
  TURN_COMPLETED. Exit 0.
- On `finalize/autobyteus-1031-beta-and-application-sdk` the beta helper with `--no-push` fetched tags,
  selected 1.5.22-beta.8, passed the migration order test and committed only the web version.
  After refresh, secret and privacy checks, pushed `072fe3b29389e0041110912b293df5027c10045a`
  to personal then annotated tag `v1.5.22-beta.8`.
- The “What you need to do” section keeps the oldest-version warning and applicable node, phone
  and SDK upgrade actions from autobyteus-1020. No other ticket had its own section.

## Application SDK

After the beta tag, `pnpm application-sdk:version 0.11.0` set all four versions, starter ranges and
minimum **1.5.22-beta.8** (last SDK source change `360194bc33`). Updated the compatibility table and language
section of the application developer guide. Manifest 5 / frontend 7 / backend definition 7 / bundle 1;
iframe 4. Built all four with pnpm, verified with `pnpm application-sdk:verify --tag application-sdk-v0.11.0`.
Licensing, hygiene, Secret Gate and privacy passed on the release branch.

Compared declarations with TypeScript 5.9.3, resolving re-exports at all eight package entry points,
against npm's 0.10.0 tarballs. No exported type or member removed. Required additions concern callers
constructing those objects, e.g. test doubles. Counts and changes:

```text
devkit 29
sdk-contracts 291
backend-sdk 103
backend-sdk/testing 1
frontend-sdk 64
frontend-sdk/computer-screen 4
frontend-sdk/agent-chat 8
frontend-sdk/computer-viewer 3
devkit 29
sdk-contracts 296
backend-sdk 103
backend-sdk/testing 1
frontend-sdk 65
frontend-sdk/computer-screen 4
frontend-sdk/agent-chat 9
frontend-sdk/computer-viewer 3
Changed frontend-sdk:ApplicationBootstrappedContext [] [ '    language: ApplicationLanguage;' ]
Changed frontend-sdk/agent-chat:AgentChatHandle [] [ '    setTexts(texts: AgentChatTexts): void;' ]
Changed frontend-sdk/agent-chat:AgentChatOptions [] [ '    language?: ApplicationLanguage;' ]
Changed frontend-sdk/computer-viewer:ComputerViewerOptions [] [ '    language?: ApplicationLanguage;' ]
Added sdk-contracts:APPLICATION_IFRAME_LANGUAGE_EVENT
Added sdk-contracts:ApplicationLanguagePayload
Added sdk-contracts:ApplicationLanguageEnvelope
Added sdk-contracts:isApplicationLanguageEnvelope
Added sdk-contracts:createApplicationLanguageEnvelope
Added frontend-sdk:ApplicationLanguage
Added frontend-sdk/agent-chat:AgentChatTexts
```

- SDK release branch `release/application-sdk-0.11.0` at `30e198dffa` passed
  [verification](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52607874375).
  Merged with --no-ff; second parent confirmed and tree identical. Gate, privacy check and push to personal
  passed. The [push](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52608663292)
  and [dispatch](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52608662269) on personal
  passed before the SDK tag.
- Pushed annotated `application-sdk-v0.11.0` on merge `6d2bf0d5a16bf12e82330076afea9d2cfebf1245`.
  [Verify then Publish to npm](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52610277787)
  both passed. The registry took several minutes to show all four. All four report 0.11.0 as latest,
  with attestation links. Each dist.integrity equals the SHA-512 of the corresponding application-sdk-tarballs
  artifact ([integrities](sdk-integrity.json)). Comparison repeated on these exact tarballs: same declaration
  diff. Checked contract constants, language event round trip for zh-CN and rejection of an empty language,
  and devkit minimum in the built JS.
- From the tagged commit, `pnpm application-sdk:verify-packed --registry` exited 0 (one-minute load 60.92).
  npm, pnpm 10.28.2, 11.29.1 and 12.31.0: install in empty folders, create starter, typecheck,
  test, reject deliberate type error, pack, validate and create the local release archive. No app published.

## Beta rollout

- [Android](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52607655300)
  and [server](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52607655205): success, attempt 1.
- [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52607655277) attempt 1:
  macOS x64 job 162790499212 and ARM64 job 162790499307 cancelled before any steps.
  Platform: “The job was not acquired by Runner of type hosted even after multiple attempts.”
  Ran `gh run rerun 52607655277 --failed` only. Windows, Linux, WSL and Linux signing passed on attempt 1.
- [iOS](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52607655630): tests and App Store Connect upload passed on attempt 1; downstream Apple processing not checked.
- Desktop attempt 2: same platform failure for both Intel (162799861076) and ARM64 (162799861515).
  No steps ran; GitHub cited capacity. On resumption, rechecked the runs and requested only the failed jobs
  for attempt 3. At that point only Android and server files were on the pre-release.
- Attempt 3: ARM64 passed (163016616185). Intel job 163016615756 again had zero steps and the same
  “not acquired by Runner” platform error. After the run ended, `gh run rerun 52607655277 --failed`
  requested only the failed job and its dependent publisher; Intel acquired a runner on attempt 4.
- Attempt 4: Intel 163028094552 and publish 163038968919 passed. All four tag workflows now successful.
  Both tags resolve on origin to the commits recorded above.

### What was published

[AutoByteus v1.5.22-beta.8](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.22-beta.8)
is a non-draft pre-release. Once all four runs passed and all 30 assets were present, updated the body
from [release-notes.md](release-notes.md), retaining the generated changelog link once instead of twice.
Read back and compared the notes. GitHub Latest and Docker latest still refer to 1.5.21.

- Docker Hub `autobyteus/autobyteus-server:1.5.22-beta.8` and `:beta` resolve to the same linux/amd64 +
  linux/arm64 index, `sha256:90389353e57e1bebacfca889c11558e98e189699476103d71a0ff5e5521bbcc0`.
- Both level-4 server package signatures verified against the repository key. Both archives match signed
  sizes and SHA-256. APK checksum matches. All four updater manifests were created after all six server files.
  Post-publication `check-release-trust.mjs` with run 52607655277 as witness passed on this tag,
  including both signed Linux AppImage release records.
- WSL job 162790499305 passed its rejoined archive check. Downloads match its logged parts (1,900,000,000
  and 924,325,426 bytes) and per-part SHA-256. Concatenation in listed order: 2,824,325,426 bytes,
  SHA-256 `a89efe17f1c7aa9fba5e4b8f7698607808d1750c07d013a2ad60fa01951d4a0a`, matching the manifest.
- Downloaded every file and checked its bytes and SHA-256 against the GitHub release API.
  [All 30 files with timestamps, sizes, SHA-256 and SHA-512](beta-integrity.json) match the expected inventory:
  two Android files, six server files, three WSL files, six Linux desktop files, eight macOS files,
  one Windows installer and four updater manifests. The seven updater targets also match their SHA-512
  values and all stated sizes, including verification of the Windows executable's digest.

### Local installation and recovery

No installation, update or restart command was issued by delivery. At 05:06 UTC on 2026-12-30,
the platform reported that the application had restarted for an update to v1.5.22-beta.8.
This interrupted a download check, not a publication. Resumed from the per-file hash record,
rechecking the WSL concatenation and fetching the interrupted Intel disk image afresh.
No hosted deployment or data transition was required. To recover from a later defect, fix forward with
a new version without moving tags. Docker users can pin a prior image. Desktop updates don't downgrade.
Deprecate a faulty npm version and publish a fix; never unpublish it.

### Repository finalization

The records-only ticket branch `codex/autobyteus-1031-beta-and-application-sdk` fast-forwarded to
`origin/personal` at `952947ea34`. This includes the two releases and later task 159 (not part of either tag).
No tests intersect these ticket documents; release checks remain authoritative for the tagged trees.

- Archived in `tickets/done/autobyteus-1031-beta-and-application-sdk/`. Hygiene (135,432 paths),
  diff, secret and privacy checks passed. Pushed records commit `a9b05c02b3`, merged --no-ff
  into the refreshed finalize branch at `952947ea34`, checked the second parent and identical tree,
  repeated the gates for publication and pushed merge `ca604bba51` to personal.
- User's main checkout on personal fast-forwarded from `f32d3d37a1` to `ca604bba51` with
  `git merge --ff-only --no-overwrite-ignore origin/personal`. No local-only commit or collision.
  All 12 modified and 2,626 untracked files unchanged by content check. No stash, reset or clean.
  The same check and fast-forward apply to this closing record; the terminal receipt carries its SHA.
- Removed the merged remote records and SDK branches after verifying their tips, the dedicated ticket
  worktree and all three local branches (records, SDK, finalize). No stale worktree registration found.
  Closing record prepared in a disposable detached checkout, not the user's checkout.

## Final status

Verification, repository finalization, publication, rollout and ticket cleanup complete. No unresolved
blocker. DR-001 is eligible for the Delivery Completed receipt to Solution Designer after this record's
push, final checkout refresh and disposal of the records checkout. No additional application release.
