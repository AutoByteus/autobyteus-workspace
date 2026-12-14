# Stable v1.5.16 — autobyteus-826

Release Requested, preparation and proof. No software changes; requirements/design, code reviews, engineering confidence score, docs sync and implementation handoff not applicable. Authority: task-autobyteus-826.md and release-request.md including DEC-826-01 and Release authorization. RELEASE.md (ba6c96048c), TESTING.md, AGENTS.md on origin/personal. No publication of Computer Engine. No change to a user's desktop installation or Docker nodes.

## Authorization

The founder to the PM:

> Do you think we could now release a stable version?

> I think you can send a message to the agent team which released the beta 11 to release a stable version

The founder directly to Delivery:

> please releae "I won’t push the stable tag without the PM’s go." what do you mean by this? this ticket is releasing a stable version,

> Come on, don't. There's no need to, OK? Just listen to me. No need. Just I don't fully understand it, because the stable version, I mean, we just published the beta. So the stable version, just based on the latest beta, so what do we need? You got my approval, okay?

Approval, not a waiver. The PM removed the additional go step through Solution Designer. No separate stop for readiness. Serial heavy checks; cap on starting load 20. No secrets printed; test application values are synthetic, release smoke uses signed-in CLIs. No test provider keys needed.

## Release range and checks

GitHub Latest at intake v1.5.15, 9ab48cc582, published 2026-12-07T19:45Z. Newest beta v1.5.16-beta.11 (147b717d2a, 2026-12-13T10:06Z) includes application recovery 034738be10 and Settings 7b530f914f. All four beta jobs completed successfully, including TestFlight on the second attempt; see ../autobyteus-820-settings-after-switch/release-deployment-report.md. Proposed product origin/personal 0c5c22e231: beta.11 plus Apollo client binding 10350536b1. Compared paths: outside tickets, only autobyteus-web/ARCHITECTURE.md, plugins/30.apollo.client.ts and its spec, utils/apollo/clientBinding.ts and utils/apolloClient.ts. Subsequent f711865e43 only archived beta evidence, fast-forwarded the release worktree. No hidden product merge. Ticket branch codex/autobyteus-826-stable-release records the request, not a product branch.

Preliminary checks at 0c5c22e231: licensing, repository hygiene, full v1.5.15..HEAD secret scan (965 commits), desktop trust with official admin and signing witness 49095631383 pass. Working extension and application public keys match their repositories. Signed assets and Voice Input present; no computer-engine. Built node without overrides verified Proofline 0.3.0 and Lead Radar 1.2.0. Frozen install pnpm 10.28.2, Node 22.23.1. On a new worktree the first Apollo launch lacked generated .nuxt/tsconfig.json, no tests executed; ran nuxt prepare, then the real Apollo reader and plugin tests passed 6/6. Both new migration suites passed 21/21. See evidence/preliminary.log and upgrade-test-report.md.

## Release notes

Written from the stable-to-stable range, not a concatenation of beta notices. The earlier Computer Engine install instructions would be misleading and are not used. Users who depend on Mac sandboxes should defer. Update all nodes and the app together. Docker system level 2 → 3 needs a new image. Reinstall or update older apps in place. The node serves phone functionality. No rollback promise after data conversion: fix forward with a newer version; never move a published tag or a channel backwards.

The founder's web request: “Is there is web change I suggest we do enough basic testing the. Do release”. Kept the additional web checks focused on startup and reading saved data. Reviewed the exact five-file web delta since beta.11; only runtime edit outside the plugin is the key's definition and reader import. No change of endpoint or credentials. Reused the integrated Apollo evidence in ../module-dependency-r2-apollo/release-deployment-report.md (387 tests in 26 specs, paired production phone/desktop history and 30 targeted mobile journeys, not a claim that every unrelated phone test passed).

Desktop packaging first attempt: unsigned 1.5.16 macOS ARM64, isolated environment. Web guards and typecheck, server and renderer build passed, then electron-builder hit "connection reset by peer" fetching electron-v42.11.16-darwin-arm64.zip. Platform/network, not compilation. Recovered the exact file from the local cache, verified SHA256 cfb98a981155de5673dc0fa77f12497fc12b37873b68b708f347942bc8542339 against the installed electron package before retrying only packaging.

## Refresh at f711865e43

Before: 0c5c22e231; ticket f8dbc63e5a (request + no-conflict refresh), finalize branch fast-forward to f711865e43. Only seven ticket records and logs arrived. (1) Licensing, repository hygiene, full v1.5.15..HEAD secret scan of 966 commits, signing readiness and catalog checks passed. (2) No hand resolutions. (3) No fixture, data, foundation or executable touched. (4) No incoming tests. Prior checks including built-node listing and direct recovery stand. No unrelated reruns.

## Scheduling

The initial Apple package build started at 7.02. Local load then exceeded 20 for an extended period. Subsequent heavy starts held; previous connection reset isolated and verified package cached, one read-only Windows diagnostic prepared for DEC-826-01, YAML and permission checks passed. No publication or tag yet.

**DR-001 Blocked — environment/scheduling, not approval.** Last check 13:02 local time, load 31.52; no heavy job in progress on this ticket, no exception from the founder. Updated reusing-test-results.md forbids waiting in a loop. The remaining checks need an eligible host or a scheduling exception. Return to Solution Designer for scheduling. The built server again verified the released listing on the refreshed worktree. Android versionCode 10051699. Production web typecheck passed (0 production errors; 85 test diagnostics at baseline). Windows diagnostic not pushed, no public branch. Pending: macOS package retry and direct desktop upgrade, Windows startup and over-install, final merged-state smoke and release helper, publication, all rollout checks including published Windows, records, cleanup and user checkout update. No change to stable, no partial stable publication.

## DR-002 — resumed by founder

In direct reply to the load-only hold, the founder said verbatim:

> No worries, the machine is good enough

Proceed one heavy check at a time even above 20 on this host. This affects scheduling only. No test waived. Refetched personal f711865e43 unchanged. No pending workflow from DR-001. Windows candidate diagnostic dispatched on its temporary branch at load 13.45, below even the original ceiling.

Packaging recovery passed including ARM64 Prisma and terminal spawn; both direct desktop upgrades passed (upgrade-test-report.md). The temporary read-only Windows diagnostic ran independently of publication; branch removed. The founder then requested “I think we just ran all unit and server test and e2e how about that because it's stable version release this is serious”. This adds an explicit full-suite gate beyond the Apollo change selection: server unit, integration, standard server E2E, core unit, Electron and Nuxt. Run serially on the candidate with the repository's normal gates, isolated temp homes, no live suite flags. Web and core capped at two workers. Do not equate opt-in skips with passes.

### Requested suites — passed

At f711865e43 (same product; only 820 records since 0c5c22e231). Full commands, loads, counts and skipped file inventory in evidence/full-suites.log. Used env -i, distinct resolved temporary HOME and TMPDIR for each, PATH and LANG only. Server integration preparation passed before execution.

| Suite | Passed | Skipped | Failed |
|---|---:|---:|---:|
| Server unit, architecture and migrations | 10,770 | 9 | 0 |
| Server integration | 607 | 72 | 0 |
| Standard server E2E | 718 | 998 | 0 |
| Core unit | 2,358 | 0 | 0 |
| Electron | 584 | 0 | 0 |
| Nuxt | 7,164 | 1 | 0 |
| Total | 22,201 | 1,080 | 0 |

No claim that skipped tests ran. The standard E2E invocation does not opt into all live-provider, platform, external service and scripted gates. Opt-in and hardware journeys were not forced on, and no private account or provider secret was supplied to these suites. Did not rerun every named browser probe or every optional package. Integration prep and the packaging verification are not added to the total.

Release smoke setup correction: I moved generated dist folders aside too soon. The first launch stopped during test collection, "Failed to resolve entry for package @autobyteus/application-sdk-contracts", before model selection. Restored the same generated build outputs from test:integration:prepare including the server prebuild; no source or version changed. Only then repeated the smoke check.

### Release smoke — passed, no waiver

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

commit    f711865e43377115160704e9e187d09e07a2f645
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 112s, antigravity 19s, autobyteus 8s
result    PASS
~~~

## Stable tag and release

- Archived tickets/done/autobyteus-826-stable-release on local records branch b1af2fb843 before the release. No product branch merge on a release request. The isolated finalize/autobyteus-826-stable-release worktree was clean after moving aside rebuilt application dist outputs. Used the official origin via process-scoped HTTPS and ryan-zheng-teki admin; no permanent transport change.
- Ran bash scripts/desktop-release.sh release 1.5.16 --branch finalize/autobyteus-826-stable-release --release-notes <archived release-notes.md> --no-push on merged personal f711865e43. The migration order recorder passed; both new steps were already in the released order from betas. Verified the exact package version file used in the test build and byte-identical notes. Release commit 6bcf695aef5c2e70ac155325e87befad20a303ac (only autobyteus-web/package.json and .github/release-notes/release-notes.md). Additional one-commit secret scan passed. Fetched and confirmed the expected parent and unused tag before pushing HEAD:personal, then annotated tag v1.5.16 (da6cd685a8). No manual dispatch.
- Desktop readiness independently passed twice before tagging (witness beta.11 run 49095631383; same code and trust configuration), confirmed on the tagged commit after push. The helper called with an aliased worktree path did not print the expected duplicate witness. Do not rely on that invocation for proof. See evidence/signing.log. FU-001 sent urgently to the PM for a separate hardening task. No release tooling edits in this release.
- Docker Hub 1.5.16, latest, beta checked for linux/amd64 and linux/arm64. All resolved to sha256:f4b4ddb919ff5e4356b7fb20aab81ea000424a83507cf5f5283cebdaa090b506. Deployment is distribution only; no hosted server. No Computer Engine artifact, extension entry, SDK publication or change on customer devices. Test instances and throwaway jobs only.

## Rollout — completed

[GitHub Latest, v1.5.16](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.16). Watched all four push workflows concurrently; 4/4 green, no reruns. Verified all point to the exact tag commit. See evidence/published.log for run links and all filenames, sizes, digests and timestamps, evidence/docker.log for Docker Hub, evidence/signing.log for pre- and post-tag trust verification (stable run now a successful witness).

| Workflow | Result |
|---|---|
| Android APK Release 49120892119 | Signed APK and checksum |
| Server Docker Release 49120892107 | amd64/arm64 images, latest and beta moved, six signed server files complete by 14:32:17 UTC |
| Desktop Release 49120892109 | macOS Intel/ARM64 installers, ZIPs and blockmaps, Windows executable, both Linux AppImages with signed records; four updater files uploaded at 14:49:05 UTC after the six server assets |
| iOS App Store Connect Release 49120892129 | Build, simulator checks and TestFlight upload succeeded. No claim of Apple processing, review or public App Store availability. |

Read back Latest, stable not draft, exact curated body, complete expected set of 27 nonempty uploaded assets. Installer and upgrade checks do not imply exercising each platform locally. Did not touch the user's desktop installation or their nodes. The main repository checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo on personal fast-forwarded to 6bcf695aef with local edits preserved. Records follow separately; no new software merge, no new tag. If rollback is needed, fix forward and ship a newer version; do not roll back migrated data.

## Final decision — Completed

Published Windows installer passed the same serial real-runner check, including direct upgrade: 49125100128 (upgrade-test-report.md and evidence/win-published.log). Reattached the observer after the local application restart; no second dispatch. Both diagnostic branches removed locally and remotely. All requested release checks and publication complete. No unresolved blocker. FU-001 sent; no code change in this request. Release records follow on personal as a separate snapshot, excluding private editorial instructions from the public copies. No remote request branch is needed. After record push, fast-forward the user's checkout once more and remove the two clean delivery worktrees and local branches. Exact receipt SHA and cleanup result in the terminal return to Solution Designer.
