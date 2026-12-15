# Delivery and release — autobyteus-844

**Current: DR-002, release gates passed.** All four releases published and checked in order. See the final section for proof. Prior headers and holds describe their respective checkpoints.

DR-001, 2026-12-15. **Large / High**, independent review at architecture, source and test stages. [Handoff](handoff-summary.md) updated; [revision record](delivery-revision-record.md). [Docs sync](docs-sync-report.md) updated for workspace, [notes](release-notes.md) include the 0.5.0 type change and user actions.

## Authority and release order

AutoByteus RELEASE.md (last edit e66d99f7f4 at verified base), Lead Radar RELEASE.md (e7b6a12). No guide deviation or proposed guide fix. Founder 2026-12-15 via Solution Designer, SR-007 / DEC-009: “Please add a release in the requirements for this ticket as well.” AC-016: publish and verify each before beginning the next. Next beta (v1.5.17 already stable; helper selects v1.5.18-beta.1), not stable; four SDK packages 0.5.0 minimum that beta; Lead Radar 1.3.0 on the registry packages; signed listing at 1.3.0 and an isolated update from 1.2.2. No manual deployment to existing nodes. Steps 3–4 held at PRQ-001 pending safe Tavily vault support, test key, credit decision and real runs; no exceptions for stub results.

## Integration and rerun plan

[Bootstrap](investigation-notes.md): origin/personal 9d476b17dd → implementation base 1100d70291; Lead Radar origin/main 20900be. Branch `codex/autobyteus-844-app-runtime-switch` in each. Fetched both. Product 80858a3ec7, standalone regression ef8b56b473, review records through 8e49fc29e0 and reviewer commit 8491bc9549. Checkpoint unnecessary; no product edits pending. Merged personal 940936fd26 with --no-ff at c035ab8fb0, no shared paths or conflicts, no 771. SR-007 144cd2a189 and PRQ-001 8606de951c on top are records only. Lead Radar 81d0c87 already current. Delivery edits followed integrated checks. Fresh fetch after the checks: both targets unchanged.

[Exact invocations, loads and selected output](evidence/delivery/integration.log) plus command wrappers beside it (suffix .sh.txt; scratch snapshot, not automation). Clean detached tree c035ab8fb0, isolated HOME for execution, Node 22, serial suites, simulated credentials, models and Tavily. Used API-02 sibling generator in scratch, API-07 released diff, API-06 scripted fixture with scratch paths and API-10/11 probe sources. Separate scratch Lead Radar tree with local SDK dist over the installed dependencies; COPYFILE_DISABLE=1. This is not a release package. First scratch driver stopped before testing on Bash 3 empty-array expansion; enabled empty arrays for that driver. A test-vault status command in the ticket checkout also invoked a prebuild during the integration run; no source changes or shared build outputs. Used serialized explicit heavy commands and load readings.

| Group and reason | Result |
|---|---|
| Cheap gates and builds on refresh | Frozen install, licensing, artifact hygiene, test catalog (3623/65), contract dist, server/web typechecks (production 0, test baselines 848/275 and 85/35 unchanged), server, frontend SDK and mobile builds passed. |
| Module boundaries against fetched personal | `pnpm check:module-cycles` exit 0. No new reciprocal pair. Same five review items: accept [review dispositions](code-review-report.md) on integrated tree. Server supervisor to application-conversation-runs shares the existing runtime group; three depths gain internal edges for binding, history, claims and options; validator uses the canonical runtime enum parser on a retained pair. No SDK cycle. |
| Native loop, media/history, errors and startup meet app restore, switch and continue | 9 switch + 2 targeted sibling (7 filtered) + 1 standalone switch + 8 conversation + 2 standalone configuration + 5 members + 10 native + 27 failure/continue + 1 pinned-media passed. Four gated cases outside selection in the last two files. No live model or scale claim. |
| Web/phone shell, native work and the two app versions | Released 1.2.2 checksum and 9 cases; updated app UI 9, phone 1, real node 24, deletion 7; restart, two-client race, withdrawn/empty/reset/typed, first-turn failure/header refusal probes all passed. Desktop accepted, phone already continued, no resend. |
| Prior proof retained | No lock, schema, app protocol, packaging or router overlap. No repeat of untouched SDK isolation, component suites, prior-server compatibility, packaged shell or unrelated computer/VM and private-network tests. 771 still owns the second-merge comparison if it lands later (FU-002). |

## Verification from evidence

Sufficient for product finalization. Read API-REV-001 proof/cases and underlying files below (API prefixes under `evidence/api-e2e`). All seven final categories 95% against 95% target. Direct public boundary tests plus UI, packaged renderer, compatibility, restart and contention close the earlier gaps. No further evidence or user check required; no DEC evidence waiver. Not claiming native phone gestures, assistive hardware, real provider failure or cross-OS local UI. Standalone exercised at host boundary, not a second browser. Future proposals not asserted. The later AC-016 is a delivery gate, not inferred from product evidence.

| AC | Files checked | Observation | Decision |
|---|---|---|---|
| 001 | API-10-button.log, API-11-race.log, API-11-phone-card.png | One limit card, reset, actions and details, identical after reload and on paired phone. | Proven |
| 002 | API-12-renderer.log, API-12-picker.png, API-12-after.png, API-10-restart.txt, API-10-first.log | Packaged Mac renderer: runnable alternative, handover and notice, no repeat question, answer and work ends, actions gone. A failed initial search retains its original status. | Proven |
| 003 | API-11-stale.log, API-11-race.log | RESET OK once on same runtime without resend; another limit gives a new card. | Proven |
| 004 | API-11-stale.log | EMPTY message, Continue remains usable. | Proven |
| 005 | API-11-race.log, API-11-phone-claimed.png, API-11-stale.log | One accepted, phone already continued, COUNTS 0 1 2 including earlier attempt. Withdrawn choice refused without change. | Proven |
| 006 | API-06-current.log | NONLIMIT 400 reason matches stored, correct generic title, guidance and actions. | Proven |
| 007 | API-11-stale.log, API-10-button.log | TYPED and HEADER actions 0, old error retained. | Proven |
| 008 | API-07-released.log | Actual 1.2.2 archive, nine cases including Try again on new node. | Proven |
| 009 | API-08-oldserver.log | New panel against v1.5.17 source, nine cases; stored reason visible without model controls. | Proven |
| 010 | API-02-studio.log, API-02-sibling.log | SW/TM paths and explicit sibling remains on Codex with 0 entries; target native with 5. | Proven |
| 011 | API-10-bound.log, API-10-compare.log | ROUTER_NOT_SET; shared history fallback matches mounted main picker (lr-fixture at port 53607) per DEC-002 before 771. | Proven |
| 012 | API-09-standalone.log | Child host public routes, one continuation. Durable test reviewed in CRR-003. | Proven |
| 013 | API-10-restart.log | Next search uses gpt-5.6-luna, default unchanged. | Proven |
| 014 | API-10-restart.log, API-10-phone-change.png, API-10-first.log | Pending choice survives restart, return then phone change, marker before message, handover; refused header change leaves choice. | Proven |
| 015 | evidence/implementation/IMP-15-sdk-type-owner.log, frontend SDK agent-chat-controller.test.mjs, API-10-restart.log, API-02-studio.log | 54 SDK passes including empty state, non-button while working and SW05 refusal. | Proven |
| 016 | SR-007 | Post-merge sequence below. | Open |

## Finalization and rollout log

Archive: `tickets/done/autobyteus-844-app-runtime-switch`. Workspace ticket push, branch SDK verification and --no-ff merge to personal precede beta gates. Record external results after execution. App target main, listing follows release. No schema change or data action (design Not Affected): existing pending launch, claims and notices. If verification fails stop the chain, triage the failing job, keep published tags immutable; fix forward per RELEASE.md, including deprecation rather than unpublishing a bad SDK. Do not prescribe a data downgrade.

At the initial archive checkpoint only product verification was complete. Current status and remaining gates are recorded at the end.

### Pre-merge refresh

First ticket push 9e65d12a4e after hygiene, licensing and range secret scan passed. [Branch SDK dry run 49502455901](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49502455901) verified all four packages, publish skipped. While it ran, personal advanced to a4048795bb. Integrated via 943e6df8f6 (protected by the ticket commit); own 279 files from 940936fd26, incoming 45, both 0. Only non-ticket change is autobyteus-111's independent user-file ETag unit test; no manual resolution, common code, shared setup, lists, router, lockfile, SDK, workflow or GraphQL change. No intersecting test cases. Retain all prior proof and SDK dry run; rechecked strict cycles against a4048795bb (same five, exit 0), catalog, hygiene, licensing, dist and both typechecks [here](evidence/delivery/refresh.log). Verified, no user-facing change.

### Personal and beta

Ticket push 92984bf1fc, range gate clean. Finalize worktree on a4048795bb: fetched, `git merge --no-ff codex/autobyteus-844-app-runtime-switch`, identical tree, secret gate 42 commits passed, fetched unchanged, pushed HEAD:personal ba2c8579a1. [Automatic personal SDK verification](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49504001902) passed (publish skipped). No packaging, gate or workflow change requiring build-only.

[Pre-tag evidence](evidence/delivery/pretag.log): checkout at ba2c8579a1, frozen install and server prebuild/build retained (only intervening unrelated unit test and docs), licensing, hygiene, v1.5.17..HEAD secret gate, both built-in key comparisons, both signed asset pairs, voice-input and built-node production listing verification passed (Proofline 0.3.1, Lead Radar 1.2.2). First-parent merges 110, 111, 844; only 844 supplies an action section. No stable notes reused.

`python3 scripts/release_smoke.py`, exit 0. Live signed-in CLI runtimes and scripted Antigravity and AutoByteus. No waivers.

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

commit    ba2c8579a14ceca5812db01e47e2506d924bedbb
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 126s, antigravity 30s, autobyteus 15s
result    PASS
```

`bash scripts/desktop-release.sh beta --branch finalize/autobyteus-844-app-runtime-switch --no-push` (official origin via process-only HTTPS alias; admin ryan-zheng-teki). First attempt: local operator setup, not a workflow or product failure. The separate clean tagging worktree had the install but not the server prebuild from the smoke tree. Migration recorder import failed before any test, `Cannot find module '.prisma/client/default'`. No tag or commit. Undid only the helper's version edit, ran `pnpm -C autobyteus-server-ts prebuild` there, moved only that worktree's generated untracked SDK output aside and retried on unchanged ba2c8579a1. Signing preflight passed with v1.5.17 witness 49483165806 attempt 1; migration recorder 1/1, no registry change. Only version changed: release 8016b7327c. Release-range and push-range scans passed; fetched unchanged, pushed personal then annotated tag v1.5.18-beta.1. Four workflows tracked together. Not released until artifact verification.

### AC-016(1) — published and verified

[AutoByteus v1.5.18-beta.1](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.1), prerelease, [all four runs](evidence/delivery/runs.json) attempt 1 successful. [Published evidence](evidence/delivery/assets.log): all 30 assets present, updater feeds 09:45:16 UTC after all six server files (last 09:22:24); APK checksum and server and Linux records match asset digests. Both macOS architectures, Windows, Linux x64 and arm64. [Desktop witness](evidence/delivery/witness.log) verified this release's signatures. Streamed both WSL parts in order; hashes and sizes individually and joined (2,777,609,066 bytes) match description, GitHub parts and [runner log](evidence/delivery/wsl-desc.log). Docker amd64 and arm64, beta digest matches version, latest unchanged at stable 1.5.17. [iOS upload step](evidence/delivery/ios.json) succeeded to TestFlight; no public App Store claim. Re-read all file sizes and digests before adding 844's `What you need to do` section to generated notes (collapsed two identical changelog lines into one); read-back matched. Only then began SDK release.

### AC-016(2) — published and verified

After beta verification, `pnpm application-sdk:version 0.5.0` set the packages, starter ranges and minimum 1.5.18-beta.1; compatibility table 5/7/7/1. `pnpm application-sdk:verify`, licensing, hygiene and secret scan passed. Push finalize/autobyteus-844-sdk-0.5.0 a75a9e679f, [verify](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49516286672) success. Fetched unchanged, merged --no-ff at fa9c1daaa4 tree-identical, range clean, refreshed and pushed personal. [Push verification](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49516999002) and [manual dispatch](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49516998048) passed without publish. Local app restart interrupted observation, not CI: checked head, job and tag absence before proceeding. Previous-SDK-tag range passed secret scan. Annotated tag `application-sdk-v0.5.0` at fa9c1daaa4; [verify before publish](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49518535689), [job times](evidence/delivery/sdk-publish.json).

All four now latest 0.5.0; initial registry propagation delay resolved within the guide's retry window. [All registry sha512 values](evidence/delivery/sdk-integrity.log) equal the four workflow tarballs; provenance reported. Clean tagged tree, `pnpm application-sdk:verify-packed --registry` [passed](evidence/delivery/sdk-registry.log) with npm and pnpm 10.28.2, 11.29.1 and 12.29.0, including broken-build rejection and starter release. Steps 3–4 still gated; not a terminal receipt.

### AC-016(3) — merged and checked; **held before real Tavily and tag**

Solution Designer authorized preparation and merge, including the live-model run with stub Tavily, and explicitly stopped this round before the real search and tag. Only after step 2: Lead Radar origin/main unchanged 20900be, 81d0c87 plus 8296d1d on the ticket branch. Set three direct ranges `^0.5.0`, npm --package-lock-only and `npm version --no-git-tag-version 1.3.0`; all four resolved 0.5.0 with registry-only URLs and the checked sha512 values. No path dependencies. Updated README and DESIGN; [separate release notes](lead-radar-release-notes.md) prepared, not published.

[Fresh clone checks](evidence/delivery/lead-radar-rc.log): local candidate fast-forward to 8296d1d, npm ci, typecheck, unit 273 passed / 42 gated skipped, build, package validation and `COPYFILE_DISABLE=1 npm run package:release`. Checked paths, case, secret gate (119 files), gitleaks new range (2 commits) clean. Validated SHA-256, tar listing and all members with Python tarfile: 13 plain files, root LICENSE byte-identical, README, only applications/lead-radar below, no sidecars, links or unsafe paths. The only approved candidate is `lead-radar-1.3.0.tar.gz`, 81,741 bytes, sha256 `6b5c26f359263c7d11534830ad625d241054749c373d1102439a2f6d516c5ce8`. File and checksum held outside Git in `autobyteus-delivery-records/autobyteus-844-app-runtime-switch-2026-12-15/held/` under the local org folder. Do not rebuild these bytes.

Whole-suite requirement for a backend release candidate: the 42 gated cases then ran separately, one full file at a time, all passed (upgrade 1, desktop 9, paired phone 1, deletion 7, real-node 24). Isolated test nodes, beta source, native scripted fixture, Tavily stand-in, no user node. Database upgrade used the file-upload endpoint, prior node a8d348cd22 and 1.1.0 bbf2ced (API-06 base build repeated), **not** the required 1.2.2 listing path. Live `vite-node tests/e2e/live/live-full-run.ts - codex-default cal.com 600 stub`: real signed-in Codex CLI, synthetic Tavily data; inspected final done status, drafts present, no failure or key in responses, cleaned. No real provider key loaded. No live Claude, Nebius or real Tavily claim.

Secret gate before each push in the checked clone. Pushed ticket branch, [CI](https://github.com/AutoByteus/autobyteus-lead-radar/actions/runs/49522697818) green, fetched unchanged then fast-forwarded main 20900be → 8296d1d, [main CI](https://github.com/AutoByteus/autobyteus-lead-radar/actions/runs/49522841041) green. CI check jobs are not a release. No v1.3.0 tag, package publication or listing edit. Public release remains 1.2.2.

### DR-001 status — Blocked; not Delivery Completed

- AC-001–015 verified, workspace and app finalization completed, AC-016(1–2) verified. **AC-016(3–4) pending.** Non-deployment prerequisite PRQ-001, upstream decision/coordination by Solution Designer. No live test failed: the required real-Tavily path cannot safely run. The existing script accepts a real key only via the forbidden environment path, and no supported vault ID exists at this revision.
- Resume only with the separately delivered vault path, founder-supplied testing key and approval for 20–30 credits. Refresh refs and check prerequisite impact, including that the held bytes still correspond to the release. Run the required real search via the test vault only. Then tag and publish the checked bytes, verify, and only then promote the signed listing. Prove the 1.2.2 update on a disposable node, not an installed app. No stable release. Do not re-publish either successful step.
- User workspace checkout `autobyteus-workspace-superrepo`: fetched and fast-forwarded 940936fd26 → fa9c1daaa4 (all released product changes); identical 51 status entries before/after. Lead Radar's first checkout `autobyteus-789-lead-radar-app` on another branch `codex/autobyteus-789-chat-order-phone`, not touched. No stash, reset or branch switch there.
- Cleanup deferred until the remaining gates pass. Keep the delivery checkout and candidate in place, including the original reviewer-owned dist directories. No active local test nodes. App rollback before publication: leave 1.2.2 in place. After publication follow the app guide; never move a published tag.

## DR-002 — continuation after PRQ-001 (2026-12-15)

Supersedes DR-001's release hold, not its completed steps. No new behavior, no 771 overlap or change of intended scope. AC-001–015 stand and steps 1–2 were not repeated. [Vault prerequisite](../autobyteus-844-tavily-test-vault/release-deployment-report.md) merged in order, workspace ed51757be7 then Lead Radar e395d8e. Test-only path; no separate release. The founder specified direct Git and GitHub CLI, and confirmed one real search. All heavy jobs serial with load checks.

### AC-016(3) — commit and artifact selection

The app release commit moved, so the 8296d1d archive marked held above is **superseded, not a release input**. Fresh clone on e395d8e, published SDK dependencies unchanged. Ran npm ci --include=dev, typecheck, npm test (279 passed, 42 opt-in skipped), build, validate -- --target package, COPYFILE_DISABLE=1 npm run package:release; checks for secrets (121 files), gitleaks new range, portable paths and case all clean. Compared tar members, modes and bytes: 13 plain files; application, LICENSE and generated root README only; just the README build path differs from the held package. SHA-256 `a5c6b03b2791d94eee3985fdac79f8b6fd63e93f53b0e7fdf9857303d35e3eeb`, 81,726 bytes. Same file throughout; checksum verified before live use. No rebuild after testing.

[Release checks](evidence/delivery/app-1.3.0/candidate.log) include the 42 separately enabled cases on these bytes, all passed: upgrade 1, desktop 9, paired phone 1, deletion 7, full real-node file 24 including API-13 after key use. Earlier live Codex with stub Tavily stands for unchanged package code. New live run uses the actual vault path. No exception for look-only changes.

[AC-T5](../autobyteus-844-tavily-test-vault/evidence/delivery/one-search.log) passed with the rebuilt ed51757be7 server, one Codex + real Tavily search, no retries. No environment-key fallback. Tag `v1.3.0` exactly matches e395d8e and package version; rescanned before tag push. Published [release and two assets](https://github.com/AutoByteus/autobyteus-lead-radar/releases/tag/v1.3.0) via gh release create --verify-tag with the [app notes](lead-radar-release-notes.md). [Tag CI](https://github.com/AutoByteus/autobyteus-lead-radar/actions/runs/49537767161) succeeded. Downloaded both assets without authentication, cmp identical and shasum -a 256 -c OK. [Metadata](evidence/delivery/app-1.3.0/report.json).

### AC-016(4) — listing

Only after third-step verification: [PR 11](https://github.com/AutoByteus/autobyteus-applications/pull/11) ed1e194 on f999b3f updated only version, packageUrl and SHA-256. Reviewed publisher, source and security: backend diff since 1.2.2 limited to continuation command, search queue and tracking; no new permissions, service, tool, process or credential collection. Tavily still handles search/extract, the chosen runtime handles chat; no outbound posting. Published SDK only; no change to 5/7/7 contracts or oldest compatible host (older UI fallback, not the new controls). Local node --test "tests/*.test.mjs" 16/16, node scripts/check-listing.mjs --listing applications-listing.json OK for both packages. [PR check](https://github.com/AutoByteus/autobyteus-applications/actions/runs/49537957282) passed. Squash merge 8c5ddcd0b0b0e4cccf29b0690a1bf3086562795e identical tree. Founder-authorized [Release the listing](https://github.com/AutoByteus/autobyteus-applications/actions/runs/49538092982) on main passed both jobs. [Workflow result](evidence/delivery/app-1.3.0/listing-ci.json).

Downloaded public assets unauthenticated. Listing bytes equal main (SHA-256 `8711c2ffe119fb0dc8648633a098c03f2e25bf7869775c3fa3bc826d8ff867ff`), detached signature file `1fdc408dcc523cfcf5d0d24ba9e739638edc58414e1b8bc2116ec718d74750fe`. Ed25519 signature valid with listing-public-key.pem and [compiled node check](evidence/delivery/app-1.3.0/list-probe.log) with no overrides: verified Lead Radar 1.3.0, unchanged Proofline 0.3.1.

**Update and execution verified**, isolated ed51757be7 server and workspace web, Playwright Chromium, public signed list, synthetic application secrets, scripted local model and Tavily stub. No founder node (29695), installed apps or additional real calls.

- [Seed](evidence/delivery/app-1.3.0/seed.log): before promoting the listing, installed 1.2.2 from the live list, completed a search, saved a stopped snapshot.
- [Update](evidence/delivery/app-1.3.0/update-live.log): restored that state; port 55377 verified 1.2.2 installed, 1.3.0 available and compatible. Clicked [Update](evidence/delivery/app-1.3.0/update-live-offered.png). UI, listing read and registry all reached 1.3.0, update no longer offered. Deep comparison: application ID, search, three leads and drafts, settings, configuration and synthetic secret records unchanged (detail digest prefix f5cfb0a811317cd4). Ran another search on the updated installation; both visible and [done](evidence/delivery/app-1.3.0/update-live-ran.png).
- [Fresh install](evidence/delivery/app-1.3.0/fresh-verified.log): port 56197 installed 1.3.0. No key: Enter disabled with reason. After entering with synthetic configuration, cleared and restored the test key: [Find leads disabled](evidence/delivery/app-1.3.0/fresh-verified-missing.png) then enabled. Separate scripted search completed.
- Probe corrections only: first update sampled 1.4 seconds after button removal while the UI still showed Updating. Replaced that delay with waiting for the actual version on card and listing, using the original seeded snapshot. First fresh probe waited for Enter despite the visible required-key warning. Asserted that block instead and checked both key states in the open app. No product edits or repeated live gate. Test nodes stopped.

### Decision, recovery and checkout

AC-001–016 verified; no exceptions or further deployment. To recover the listing revert via PR then sign/release again; existing installations are independent. Previous app file can be installed following its guide (back up first, respect schema compatibility; no schema change here). Fix forward for published versions; never move tags. FU-001 and FU-002 remain with Solution Designer, including 771's second-merger check. No further stable release.

Final record refresh: personal advanced ed51757be7 → fd65cceef6 for 843 after verification. Fast-forward in the separate finalizer. Windows installer and remote interface classification do not intersect either archived ticket record; this is a records-only push, no rebuild or republication. Founder checkout previously updated to ed51757be7 without changing its existing work; actual post-push head recorded in the durable delivery copy. Lead Radar original checkout on another ticket left unchanged. Listing used a disposable clone.

Remote cleanup: verified exact tips and integration before deleting the six ticket refs (including the squash-merged listing PR with identical tree); neither release tags nor target branches removed. Both app ticket worktrees and local branches removed. AutoByteus local 844 source and 847 prerequisite worktrees are not safe to delete: five and two untracked build directories respectively, including explicitly protected outputs. Left those trees and checked-out branches in place, no force clean. Delivery-owned scratch and finalizer cleanup confirmed separately in the post-push receipt.
