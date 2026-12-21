# Delivery · autobyteus-884 / grok-node-managed-channels-884

**Final status: DR-002 completed.** The integration block below was resolved. One beta published, AC-014 and AC-015 verified; no deployment.

## DR-001 — Blocked during base refresh (Local Fix → implementation)

Medium / High, independent. Received CRR-004 source Pass 9.9, API-REV-003 Pass 96.1%, CRR-005 test review Pass. Tested code 5952c3f077. No final verification claim. Clean codex/autobyteus-884-grok-node-managed-channels at 867516839f8d57a1e7c2eb0fa644cc36b1cc3624; already committed, no checkpoint needed. Base 150b52b217. Fetched origin/personal 673baca1f7c87234736eb92a6b5a54cea9fb76fa (125 incoming). Attempted git merge --no-ff origin/personal **into ticket only**, left MERGE_HEAD at that revision for the owner. 22 overlapping paths including 779/149. Five unmerged paths:
- autobyteus-server-ts/tests/unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts
- autobyteus-web/components/settings/agent-runtimes/AgentRuntimeRow.vue
- autobyteus-web/generated/graphql.ts
- autobyteus-web/localization/messages/en/agentRuntimesSettings.ts
- autobyteus-web/localization/messages/zh-CN/agentRuntimesSettings.ts

Preserve sign-in/API-key selection and async reads while removing rollback, not the failed-start skip guard. Regenerate GraphQL output. Preserve both locales and check auto-merges including manager/spec, GraphQL query/types, status, demo and shared E2E setup. Implementation also owns CR-003–005.

Impact plan sent to implementation; record the actual three diff sets, chosen cases, commands and results once with the resolution:
1. Cheap gates on integrated commit: both typechecks, codegen:check, contract-dist (incoming contracts changed), catalog, licensing, artifact hygiene, strict module cycles with advisory dispositions.
2. Manual and automatic overlaps: runtime row/manager and sign-in choices, English/Chinese copy, resolver, schema, query and demo operations, no previous action.
3. Ticket cases reached by incoming auth, vault and helpers: status and install controls, APIF-001 copy-change ordering, runtime GraphQL, isolated real-line and recreated-node paths where affected. Assess shared setup and execution changes under TESTING.md. Do not start excluded live suites.
4. Incoming tests reached by removal/install and status changes: status service, auth/available runtimes, notifications, settings; verify NAS-80 after 306d6d04e7. Check list changes; reuse non-intersecting evidence. No rerun yet on a conflicted tree.

No target merge, ticket push, build_only, release, versioning, deployment or checkout change. Keep worktree. Pending: integration proof, docs sync, evidence verification, Server Docker Release build_only on both architectures before final merge, confirmation of release hold and signed-in checks, then only the authorized beta with user-action notes and AC-015 isolated image proof. RK-001 signed-in Grok in Docker not proven. No founder container or installed CLI access. Guide: RELEASE.md on fetched target.

## DR-002 — verified for finalization

Supersedes DR-001. Medium / High, independent ARCH-REV-006, source CRR-006 Pass 10, API-REV-004 96.4% Pass (94–99%, broader required and completed), test-code CRR-007 Pass. SR-011, design SR-008. No review finding open. User approved exactly one beta (DEC-010); DEC-015 confirms no hold, no 888 dependency and release checks only on subscription quota. DEC-017 local validation supersedes DEC-016; required release build_only remains. No stable release or separate deployment. RELEASE.md a8485b2853.

### Integration and evidence judgement

Fetch at 4f36541770ab77f4893d4e9f57120751f39651fc: origin/personal still 673baca1f7c87234736eb92a6b5a54cea9fb76fa. No checkpoint or further base refresh needed. See [IR-004 plan and results](implementation-handoff.md#ir-004-integration-plan-and-results) and [IMP-66](evidence/IMP-66.txt) for 193 own / 899 incoming / 22 common, merge eda121ce6c and five resolutions; 4ac3a41ebc closed CR-003–005. 45af15e904 only initializes empty test vaults in three suites after source review. Reused the recorded intersection and cheap gates. Delivery strict pnpm check:module-cycles on 4f36541770, target/base 673baca1f7, exit 0. Accept both warnings: same installer catalog → grok-release-channels vendor facts import at depths 2 and 3, no inverse dependency or enlarged group (243/277). Secret Gate passed 70 commits before first ticket push.

Direct [API-REV-004 proof](api-e2e-execution-coverage-report.md), [API-R4](evidence/API-R4.txt), [NI records](evidence/API-R4-node.txt) and implementation evidence sufficient; no user check or unverified in-scope pre-merge criterion:
- AC-001,006,008: 02, 05a, 05c-i2 integrated ARM64 and published beta.5 predecessor. First settled check unified 2.0.25, no Switch, no stale notification, launcher = image, synthetic marker intact. API-R3 02b offline shells. IMP-60/61 integrated status, order and auth (201 + 84). AC-002–005,012,016: NI-02/04/06/07/09 real stable update, explicit Switch, restart and busy refusal, automatic pass only when idle; broken Codex rejected and failedCheck retained. 04c2 prior intentional skip dropped and private Node retained until restart. IMP-64/74 local and remote controls, auth, keyboard, localized copy including AC-011. IMP-67 278 demo operations.
- AC-007,009,010,013: NI-07/09 tool and answer on local models, 03f full 55/55 real 1.0.116 and 2.0.25 including failed provider turns and compaction; IMP-18/39/60 process controls. No signed-in Docker turn (RK-001); live Computers, private GitHub and Codex relay suites inspected only. 06b/06j fixture failures resolved by opening empty keyrings; 06b2 18/18 and 06j2 4/4. 06r 10/10, 06l 85/85, no-key choice passed (paid turn skipped); 07 fresh unsigned build and 19 environment checks.
- **Failed outside scope:** IMP-62 node-access-boundaries: 18 passed, 1 failed across selected checks. NAS-80 fixed upstream but NAS-83 through NAS-89 have no matching title IDs. IMP-63 confirms the same missing titles on the base, from 779. Already referred as FU-006. Not waived or counted as a pass.
- AC-014,015 require actual publication and test-volume verification, not covered by local builds.

### Required pre-merge Docker builds

[Server Docker Release 50772959720](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50772959720) via gh workflow run release-server-docker.yml --ref codex/autobyteus-884-grok-node-managed-channels -f build_only=true at verified 4f36541770. 6/6 jobs passed including native linux/amd64 and linux/arm64 builds, index validation and package jobs. Tag moves and release uploads skipped by design. No release produced. Only ticket docs and transcript whitespace changed for archival.

### Target merge and release checks

Ticket tip 0a7fc511c354e000bde1ea383870a75e047472ff pushed after transcript whitespace cleanup; full diff check passed. Repository hygiene passed. On finalize/grok-node-managed-channels-884 merged --no-ff at 0ba72e1eaa7d1640f66e3fb0a31226689772417a. Verified parents 673baca1f7 and 0a7fc511c3, tree identical to ticket, fetched target before push. Strict pnpm check:module-cycles on that merge against fetched 673baca1f7 (also base) exit 0, same two accepted depth warnings. No new intersection since IR-004. Secret Gate on ticket 72, merged 73, release range 99 before bump and 100 including bump all passed.

Merged gates: clean pnpm install --frozen-lockfile with existing store (warnings for absent optional application devkit dist/cli.js bin during linking; not needed in these checks), server prebuild and build with sanitized bootstrap, licensing, artifact hygiene, test catalog 3,667 files, web codegen:check, both typechecks passed. Production errors 0, test baselines 840/272 files server, 85/35 web. Both external public keys match upstream; fixed releases include JSON/signature pairs, voice-input present, built node verified two applications. Signing readiness passed, witness 50727163910 attempt 1 (signer 2be8978256). Confirmed admin login; canonical GitHub URL normalization for the official SSH alias scoped to trust check and no-push helper.

Standard check (python3 scripts/release_smoke.py), clean environment with existing CLI sign-ins per DEC-015, exit 0:
~~~
Release smoke check
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.25)  PASS
grok        brand-new team member (2.0.25)                PASS
grok        different same-named skill (2.0.25)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.116)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.25)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    0ba72e1eaa7d1640f66e3fb0a31226689772417a
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 151s, antigravity 23s, autobyteus 12s, grok-versions 387s
result    PASS
~~~
Plan usage read before and after via the Grok usage probe in the archived 882 ticket from a private temporary directory. Complete, sufficient headroom before starting; no on-demand increase. Private comparison file removed. Separate signed-in Grok check per RELEASE.md with RUN_GROK_E2E=1 and RUN_GROK_RELEASE_TURN=1, selected “checks one signed-in Grok 2.x instruction and turn total” only, --retry=0: one selected passed, one proof, 2.0.25, instruction marker, one list_available_agents success, end_turn, recorded total equals raw total, no invented model-call count. No waivers. This was host CLI verification, not Docker sign-in.

### AC-014 — one beta

Used bash scripts/desktop-release.sh beta --branch finalize/grok-node-managed-channels-884 --no-push on a clean tree. Only autobyteus-web/package.json changed. After fetch confirmed the target, pushed personal then [v1.5.20-beta.6](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.6) (annotated object d5fe9d760ff0c12d918fc93a37f29191e7eb00b6); remote peeled commit f32c94c3513ff400c96b01a5b36b95fff6851fca. User checkout fast-forwarded to release commit with local edits unchanged. Never move or delete a published tag. Recovery requires a new authorized release, not a desktop downgrade. Docker users can pin a prior version; no general guarantee about downgrading persisted data. No stable release or rollout to user machines.

### AC-015 — published Docker verification passed

Docker Hub version and beta tags agree on sha256:e02691d6c08382940b5a289a8ce4d8ee5290cc8e11b4783e26087d0cc526fb3e with linux/amd64 and linux/arm64. Stable latest and prior version unchanged. Checked the actual ARM64 images by immutable digest, no package or system-level overrides. AMD64 built and published, not run locally.

Started plain docker run bound to a free loopback port with automated runtime updates disabled, using only new named test volumes (data, root, Chromium, workspace, server packages). Fresh beta.6; then on a separate set of volumes a published beta.5 paired through its test access code, stopped, removed and recreated as beta.6 with the same volumes. Verified original paired client and inert home marker survived. No installed account, key or live node used. Checked system level, launcher under env -i, active image state and the actual web AgentRuntimes GraphQL query after checkAgentRuntimes. Results:
~~~
fresh healthy autobyteus/autobyteus-server@sha256:773a9832b8a15c15ca0079af47b331135f16318611a6a58e16881ebe4469e8f4
fresh 2.0.25 UP_TO_DATE unified no newer channel true
launcher grok 2.0.25 (d45bc0d81417, public 1.0.116) [unified] level 4 image active
fresh cleaned 5
recreated healthy autobyteus/autobyteus-server@sha256:abc6c7091a3b9425cdb4e02051f091ef2f413696648f49a9c945eb704488b059
old launcher grok 1.0.116 (d45bc0d81417)
recreated healthy autobyteus/autobyteus-server@sha256:773a9832b8a15c15ca0079af47b331135f16318611a6a58e16881ebe4469e8f4
recreated 2.0.25 UP_TO_DATE unified no newer channel true
launcher grok 2.0.25 (d45bc0d81417, public 1.0.116) [unified] level 4 image active
recreated cleaned 5
fresh Up to date on the unified channel no Switch
recreated Up to date on the unified channel no Switch
~~~
Temporary Nuxt checks mounted the actual AgentRuntimesManager with the two recorded query responses, not a connected desktop session. Initial harness logged missing SDK output after pre-tag cleanup; restored that output and ran the two cases clean of initialization errors (2/2; unrelated RouterLink component warning). Temporary spec removed. Both old and new processes removed; before/after container and volume inventories identical. Removed only the two digest refs added for this check.

### Publication complete · 2026-12-21

All four workflows on the release commit passed on attempt 1 (22/22 jobs; no failures, skips or missing jobs). See [runs and jobs](evidence/DR-002-jobs.json), [GitHub assets](evidence/DR-002-assets.json) and [Docker manifests](evidence/DR-002-docker.json).

- [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50777671040): both macOS architectures (DMG, ZIP, blockmaps), both Linux AppImages with signed records, Windows EXE, WSL manifest and two parts, four updater feeds. Verified both Linux record signatures and asset sizes and SHA-256 against the GitHub metadata. WSL part sizes and digests agree with the manifest and job 156696720785. Combined byte count and hash match the build log; did not re-download the multi-GB archive.
- [Server Docker](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50777671099): both native architectures published and both signed server package sets verified (record signatures and archive size/digest vs GitHub). Last server upload 10:23:20 UTC, first updater 10:51:04 UTC. All four feeds reference 1.5.20-beta.6, Linux block maps present.
- [Android](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50777671104): signed APK downloaded, SHA-256 matched the published checksum.
- [iOS](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50777671136): signed IPA uploaded to App Store Connect/TestFlight. Job 156715439750 logged “UPLOAD SUCCEEDED with no errors” at 10:59:03 UTC. No claim of Apple processing or review completion.

GitHub prerelease, not a draft: exact 30 nonempty files. After all four passed, edited only the release body. First-parent ticket check since beta.5: 149 and 884; only 884 needed user action. Included its “What you need to do” section, explicitly stated removal of “Use previous version” for all runtimes, retained the generated changelog link once. Fetched the published notes and verified exact text and unchanged asset inventory. No second tag or live deployment. Post-publication record push, checkout and local branch cleanup are recorded in the external autobyteus-884-v1.5.20-beta.6/receipt.md so it can name the final records commit.
