# Delivery / release report — autobyteus-863

Small / Low, direct; independent reviews N/A. DR-001. Updated handoff-summary.md and verified docs-sync-report.md (settings.md updated in implementation). Guide: RELEASE.md on origin/personal d3474a7b99, last change a7ebaa88b0. No deviations or proposed changes.

## Integration and verification

Bootstrap per handoff-sr-002.md: codex/autobyteus-863-model-submenu, base d3474a7b99bde735390e9bb724b02dda81df9201. Clean 5a267c7d37fa4b4b69c49ec184097fef67718e1a. Initial git fetch origin personal and repeat after verification: already current (10 ahead / 0 behind); no checkpoint, base merge or impact rerun. Delivery edits followed verification. The only manifest delta registers a test script; no fresh-start or build-only release trigger.

Evidence sufficient: API-REV-001, mean 95.7%, all seven categories ≥95%. Reviewed the execution report's proof against these files in evidence/ and the actual assertions. No repeat user check or accepted unverified DEC risk. No live inference, packaged UI or persistence change to prove; real Chrome and worktree server, scripted discovery and providers. No migration or operator action for this fix.

| AC | Cases and evidence | Judgement |
| --- | --- | --- |
| 001 | IMP-01-red.txt and IMP-02-green.txt: both cards failed at hover line 55 before and passed after. API-03-browser.txt final MENU-863 replaces runtime rows. API-05-application.txt S01–05 passed; writer/reviewer on M2, reset to M3. | Proven |
| 002 | API-03-browser.txt final and API-03-1440-models.png, API-03-1024-models.png and API-03-1024-last.png: stopped /worker, both docks. x=460–764 within 323–988 and 331–614 within 323–622. All 14 names hit-tested at each width, scrollTop 159. Initial failed assertion measured optional reasoning suffix as well; final measures full name and checks title. | Proven |
| 003 | API-03-browser.txt and API-03-1024-choice.png: menu closed, GPT-5.6-MINI / Codex App Server in chip text and title, Save enabled. Compact closed chip visually shortens (FU-003). API-04-standalone.txt shows pending switch and reload markers in both directions. | Proven |
| 004 / QR-001 | API-03-browser.txt draftPreserved plus IMP-02-green.txt: Back, Escape, outside and arrow focus path without applying a selection. | Proven |
| 005 | IMP-03-nuxt.txt: 32 files, 255 passed including ChatModelMenu, refresh, ExistingRunSettings.runtime and RunMemberRow.runtime. Narrow, flyout and lock coverage stands. | Proven |

API-02-gates.txt: zero production type errors, test baselines 85/35 web and 848/275 server. API-06-final.txt: catalog 3657 files OK, hygiene passed, ticket cycles no finding. See follow-ups.md for unrelated FU-001–003.

## Finalization and AC-006

Target origin/personal. Archive: tickets/done/autobyteus-863-model-submenu. SR-002 requires release after merge; channel subject to DEC-004. Prepared release-notes.md before archive. No Docker node deployment. Rollback for a picker regression: revert the ticket merge and ship a newer version; never move a published tag or rely on desktop downgrade.

## Repository receipt

- Gate on staged archive: diff --check and repository artifact hygiene (125643 paths, longest 200) passed. Committed 51ab00f92deed53438d9c11a21726935f4c6242f and pushed origin/codex/autobyteus-863-model-submenu after scripts/check_secrets.sh origin/personal..HEAD passed (11 commits).
- Fetched d3474a7b99 unchanged. Created finalize/autobyteus-863-model-submenu from origin/personal in the ticket worktree. Merged --no-ff 13a824c19e5c2c09063921fb467e724ed695ac40, confirmed second parent 51ab00f92d, identical trees. Secret gate passed (12 commits). Re-fetched same base and pushed HEAD:personal. GitHub branch SHA confirmed. No reintegration needed.
- User checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo on personal: no local commits. Fetched and fast-forwarded 61b7307c06 → 13a824c19e, preserving unrelated work.

## Pre-tag checks on 13a824c19e

- Node 22.23.1 / pnpm 10.28.2, Darwin arm64. python3 scripts/check_licensing.py (10030 paths), python3 scripts/check_repository_artifact_hygiene.py (125643), scripts/check_secrets.sh v1.5.18-beta.4..HEAD (104 commits), node scripts/server-package/check-system-level.mjs (level 3 unchanged) passed.
- Official admin ryan-zheng-teki. node scripts/desktop-package/check-release-trust.mjs: initial local SSH host alias rejected ("Verify the official origin fetch/push destinations"). Mapped that exact URL to the official HTTPS URL for the process only, leaving the shared remote unchanged. Transient GitHub reads ("GitHub request failed or its result is unknown") twice; confirmed admin permissions, branch and run, isolated read-only inventory and signature verification passed, then full preflight passed. Signing code 2be8978256, witness v1.5.18-beta.4 0a9fc54e74, run 49608361339 attempt 1. No credential changes.
- Both embedded nonempty public keys matched upstream via gh api. Fixed catalog and listing releases had both JSON and signature files; downloaded catalog lists voice-input. pnpm install --frozen-lockfile --offline, pnpm -C autobyteus-server-ts prebuild and build passed. Built node probe tickets/done/applications-catalog/probes/api-post-release-check.mjs (listing URL and key overrides unset): initial GitHub download TimeoutError (platform); public HTTP 200, bytes matched GitHub release. Probe repeated unchanged: status verified, proofline 0.3.1 and lead-radar 1.3.0.
- git log --merges --first-parent v1.5.18-beta.4..HEAD: 852 (twice), 119, 121, 122, 124, 126 and 863. Only 863 adds release notes in this range; no user-action sections.
- python3 scripts/release_smoke.py, clean CLI environment. First live Claude new run at workspace-skill-links-live.e2e.test.ts:251: command acknowledged, turn started and system instructions supplied, then no completion or error by the 240s deadline (line 177). Two other Claude cases and all other runtimes passed. No provider quota message. Origin unclear, so one unchanged rerun per Recovery. Summaries:

~~~text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      FAIL    failed: Error: Turn did not end for link_probe_agent_4e849b55_85fe1e4b5a874a3a86ee1c1d637893bc. tail=AGENT_STREAM_SNAPSHOT:{"frames":[],"earlier":null,"input_state":{"run_instance_id":"910a098b-9726-47fc-90ec-f6c85caa8c64","revision":1,"entries":[],"recoverableBlock":null},"base_seq | AGENT_STATUS:{"status"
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

commit    13a824c19e5c2c09063921fb467e724ed695ac40
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 468s, antigravity 21s, autobyteus 10s
result    FAIL
logs      /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/release-smoke-fjuqopgu
~~~
~~~text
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

commit    13a824c19e5c2c09063921fb467e724ed695ac40
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 118s, antigravity 19s, autobyteus 8s
result    PASS
~~~

Recovery: unchanged rerun exited 0 (13/13, no waiver). Classified as transient under the release guide; exact source of the first stalled turn is undetermined. Only the two delivery-generated untracked SDK dist folders were moved aside. Worktree clean before records.

## DR-001 decision and status — Blocked

SR-002 is an instruction to release, not to choose the audience. DEC-004 (Beta or Stable) remains open in requirements-doc.md. Delivery requested the user's choice on 2026-12-16. Beta is recommended, not authorized by default. No version bump, local or public tag, release push, workflow, asset publication or deployment. AC-006 remains outstanding; no claim of release. No failure waiver needed.

Verification and repository finalization complete. Return to Solution Designer for the missing product decision (Requirement Gap: release channel only); not eligible for Delivery Completed. Once resolved, save these local delivery records outside the clean release tree, recheck origin/personal and tags, refresh and revalidate any new state under RELEASE.md before cutting the selected release. Use the archived release-notes.md for stable (curate the release-wide changes/actions too); generated notes for beta with any applicable actions. Verify all four workflows, published artifacts and updater order, record the result, refresh the user's checkout after the last push and complete cleanup.

Ticket worktree /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu and both merged local branches retained for recovery; no prune yet. Remote ticket branch retained. Local reports are not part of the pushed merge. No hosted deployment, Docker node install or separate SDK release required.

## DR-002 — Beta authorized and tagged

On 2026-12-16 the user answered “beta” directly (DEC-004 resolved). SR-002 / UC-007 applies. Resumed on the existing finalize branch; fetched personal and all tags, verified unchanged 13a824c19e and unused beta.5. No new base commits, guide changes, gate invalidation or repeat merge. Retained DR-001 records outside the clean tree during tagging. The checks above apply to exactly this release input.

- Verified ryan-zheng-teki admin. With the same process-local official HTTPS origin mapping and DESKTOP_RELEASE_WITNESS_RUN_ID=49608361339, ran `bash scripts/desktop-release.sh beta --branch finalize/autobyteus-863-model-submenu --no-push`. Trust rechecked, witness and signing code unchanged. Migration recorder 1/1 passed, order unchanged. Only autobyteus-web/package.json changed, 1.5.18-beta.4 → 1.5.18-beta.5.
- Commit b54f904a43bb017318430f69e488335b3f3d9c2a contains 04ad2a2354ec. Secret gates HEAD^..HEAD and v1.5.18-beta.4..HEAD passed (1 and 105 commits). Fetched 13a824c19e unchanged, pushed HEAD:personal without tags, then annotated v1.5.18-beta.5 (417266137b3159c39a5e98d7d8c1eb5ab3dc090c) separately. Verified remote branch and peeled tag match the commit. No manual dispatch. Generated beta notes per guide, no additional actions in this range. No Docker node deployment.

### Rollout — Partial, AC-006 blocked

[GitHub beta](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.5), not a draft; latest stable remained v1.5.17. Watched four push workflows together on b54f904a43 (all attempt 1); a transient GitHub TLS timeout during monitoring cleared on readback. [Workflow and asset receipt](evidence/DR-002-rollout.json).

| Workflow | Result and checks |
| --- | --- |
| [Desktop 49736469661](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49736469661) | Success: macOS ARM64 and Intel, Linux ARM64 and x64 signed records, Windows installer and WSL. Job 153216454993 rejoined and checked the archive. Job 153229596176 waited for packages before publishing updaters. |
| [Android 49736469591](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49736469591) | Success: downloaded signed APK and SHA-256 sidecar, matched each GitHub digest and verified checksum. |
| [Server Docker 49736469878](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49736469878) | Success: autobyteus/autobyteus-server:1.5.18-beta.5 and :beta both point to sha256:a8d1204d32b02631cb10df3761c9e30f4157f2c409abfb4112b2cd782ae8ae35 for linux/amd64 and linux/arm64. :latest unchanged. Both signed server packages published. |
| [iOS 49736469753](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49736469753/job/153232798658) | **Failed**. Tests, archive and export passed. Upload IPA to App Store Connect/TestFlight rejected at 07:24:34 UTC. No TestFlight delivery. |

GitHub comparison: 30/30 expected nonempty uploaded files. Verified both server descriptions and both Linux release records against their public keys and matched the signed archive/image sizes and SHA-256 to GitHub. Downloaded WSL manifest and both parts (1900000000 and 886991450 bytes); verified each SHA-256 and ordered concatenation (2786991450 bytes; 8d49b222243118a74f6896a84ee56e67eeece6e5af8f11050d45b83ac4383b4f). Last of six server assets at 06:47:26 UTC, first of four latest*.yml at 07:15:31. All feeds name beta.5 and reference uploaded files. Windows feed has no size field; verified the downloaded EXE against GitHub's SHA-256 and the feed's SHA-512. No manual notes edit.

### Recovery and handoff

- Classification: **Ours — deterministic release version selection**, not a transient service failure or a defect in the menu fix. [Upload excerpt](evidence/DR-002-ios-upload.txt): build 406, 90186 “The train version '1.5.18' is closed for new build submissions”; 90062 CFBundleShortVersionString must be higher than previously approved 1.5.18. The metadata resolver maps every 1.5.18-beta.N tag to 1.5.18. A retry or a higher build number alone cannot fix it. No retry, tag movement, deletion, waiver, rollback or second release attempted.
- Per RELEASE.md Recovery, send to API/E2E for fresh reproduction, durable local coverage or evidence of the Apple-only boundary, then normal failure routing. The guide already supports a higher beta base (`python3 scripts/release_versions.py next-beta --base 1.5.19` currently returns 1.5.19-beta.1). Reconfirm the appropriate higher version and release checks before fixing forward; do not re-merge the picker. Release-process changes are outside SR-002.
- Verification and repository finalization complete. User checkout fast-forwarded from 13a824c19e to b54f904a43 without touching unrelated edits. Release partial; cleanup deferred for recovery. Keep the worktree and merged branches. Terminal completion not eligible. No background jobs left.

## DR-003 — Fix forward to 1.5.19-beta.1 (SR-003)

DEC-005(b): user directly chose 1.5.19 beta 1 and skipping stable 1.5.18 (2026-12-16). SR-003 recorded by Solution Designer a1348556e4. AC-001–005 verification unchanged (direct Small / Low). API-REV-002 and focused failure-origin review CRR-001 F-001 correctly identified a release version failure, not a picker defect. The previous tag v1.5.18-beta.5 remains a **partial release**: three workflows successful, TestFlight rejected, 30 GitHub assets. No retry, tag change, second merge or software fix. FU-004 is the separate preventive process follow-up.

### Release input and checks

Guide RELEASE.md a7ebaa88b0 unchanged. Retained finalize/autobyteus-863-model-submenu. Refreshed origin/personal 94089a3cbd unchanged. Four docs/evidence commits (API-07/08, reviewer, SR-003 proposal and approval), no changes outside tickets. Checked hygiene, diff and secret gate (4); fetched again before fast-forward push to personal a1348556e49b3d15bbe2e147864d12f3d014f8f5. No new base behavior or impact rerun. Refreshed tag inventory, no intervening first-parent merges or user-action notes since beta.5. No build-only trigger. Rechecked on that personal commit before tagging:

- GitHub iOS job 153232798658 explicitly identified approved 1.5.18. Re-read the rejection and checked Apple's [public US lookup](https://itunes.apple.com/lookup?id=6777895941&country=us): AutoByteus 6777895941, version 1.5.18, released 2026-12-16 01:10:12 UTC. No inference about unpublished approvals. [API-07](evidence/DR-003-ios-floor.txt): actual tag metadata resolver with proposed v1.5.19-beta.1, known floor 1.5.18, representative build 407, iOS marketing 1.5.19 > 1.5.18. This checks only the observed floor; the upload is the admission test.
- python3 scripts/release_versions.py next-beta --base 1.5.19 → 1.5.19-beta.1; Android versionCode 10051901 > 10051805. python3 scripts/check_licensing.py (10030 files), python3 scripts/check_repository_artifact_hygiene.py (125651), scripts/check_secrets.sh v1.5.18-beta.5..HEAD (5 commits), node scripts/server-package/check-system-level.mjs (level 3 unchanged) passed.
- Official admin ryan-zheng-teki, process-local official HTTPS origin mapping as in DR-001. node scripts/desktop-package/check-release-trust.mjs and release helper recheck: signing code 2be8978256, witness Desktop run 49736469661 attempt 1 (v1.5.18-beta.5 on b54f904a43). No signing settings changed.
- Verified both public keys against GitHub upstream files, both fixed releases with JSON + signature, voice-input present in extensions catalog. Node 22.23.1 / pnpm 10.28.2, Darwin arm64. Frozen offline install, server prebuild and build passed; built listing probe (URL and key overrides removed) verified proofline 0.3.1 and lead-radar 1.3.0. python3 scripts/release_smoke.py, clean CLI environment: 13/13, no waiver.

~~~text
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

commit    a1348556e49b3d15bbe2e147864d12f3d014f8f5
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 102s, antigravity 21s, autobyteus 9s
result    PASS
~~~

- Moved aside only the two generated untracked SDK dist folders. Fetched personal and tags again. On the clean verified SHA ran `bash scripts/desktop-release.sh beta --base 1.5.19 --branch finalize/autobyteus-863-model-submenu --no-push`. Migration recorder passed; no registry change. Only web package version changed outside tickets. No release notes edit required before tagging; generated beta notes.
- Version commit 253308e50810e2962c15abf2fd09a38dbe6d4133 includes picker 04ad2a2354ec. Secret Gate passed for version bump and full release (6 commits). Confirmed newest, fetched unchanged a1348556e4, pushed branch HEAD:personal without tags then v1.5.19-beta.1 separately. Verified remote annotated tag b7d72471f781b99e9ea548f55e5e0c14d5e32cdc and peeled release SHA, no v1.5.18 stable tag, prior beta.5 unchanged. Main checkout fast-forwarded 94089a3cbd → 253308e508; kept unrelated edits.

### Rollout verified — AC-006 proven

**[v1.5.19-beta.1](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.19-beta.1) released** as a non-draft GitHub prerelease on 2026-12-16. Watched four independent tag-push runs together on 253308e508. All passed on attempt 1. Monitoring and a partial archive download resumed after the local app updated; no duplicate workflow or rerun. See [job, asset and Docker receipt](evidence/DR-003-rollout.json) and [verification output](evidence/DR-003-publication.txt).

| Workflow | Result |
| --- | --- |
| [Desktop 49747891311](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49747891311) | Success on both macOS, both Linux and Windows targets. Linux AppImage release records verified with the production public key; both sizes and SHA-256 matched GitHub. Windows EXE verified against GitHub and updater SHA-512. WSL job 153252766738 verified rejoined archive; downloaded and verified both published parts and ordered concatenation (below). |
| [Server Docker 49747891266](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49747891266) | Success. Verified both signed package descriptions against the shipped public key and archive sizes and hashes against GitHub. Docker Hub autobyteus/autobyteus-server:1.5.19-beta.1 and :beta both point to sha256:0b0914e268c172baf76151e401b94209837c3079e777fedaee5235499582e37d, linux/amd64 and linux/arm64. :latest unchanged. |
| [Android 49747891400](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49747891400) | Success. Downloaded release APK and checked SHA-256 against the sidecar and GitHub digest. |
| [iOS 49747891356](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49747891356/job/153269265592) | Success. Build, tests, archive and export passed. App Store Connect upload of 1.5.19 (407): “UPLOAD SUCCEEDED with no errors” at 08:40:25 UTC. Resolves API-09 for the successor. Not a claim of processing, tester availability or public App Store publication. |

- 30/30 exact uploaded files, nonempty. All six server assets created by 08:02:53 UTC, first of four latest*.yml at 08:33:57 UTC. All feeds name 1.5.19-beta.1; installer names and listed sizes matched. Windows WSL: 1900000000 + 887693297 bytes, verified both hashes and combined SHA-256 d1e8d9d8478361c6ee7e714efe13b478faaefc96840ab25302c456267bd74605.
- Both publishers inserted the identical generated comparison link. After all gates passed, retained it once with a notes-only edit and rechecked the entire asset inventory and prerelease flags unchanged. GitHub Latest remained v1.5.17. No separate deployment, node upgrade, SDK release or migration. No guide deviation. No accepted evidence gap. FU-001–004 remain outside this release.
- Product verification, finalization and publication complete. If a regression requires rollback, revert the affected change and release a higher eligible version; never move the tags. For the records push, final checkout SHA, cleanup and terminal eligibility see the local addendum `autobyteus-delivery-records/autobyteus-863-model-submenu-20261216/receipt.md` under the organization directory. Remote ticket branch retained for history.
