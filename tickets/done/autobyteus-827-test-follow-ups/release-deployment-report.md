# Delivery report — autobyteus-827

DR-001 · 2026-12-29 · Small / Low · direct; architecture, source and test reviews N/A. See delivery-revision-record.md and updated handoff-summary.md.
Guide: RELEASE.md on origin/personal 554a1c0a34, last changed 31fc108e61. No deviation or proposed guide fix.

## Integrated-state plan and results

Bootstrap per handoff-solution-designer.md: codex/autobyteus-827-test-follow-ups on f547dadce7. Validation 0987062123 (IR through 21719fbc10); only ticket artifacts through 19de7b2337, so no additional checkpoint needed. First refresh fetched and merged 34 new commits through 554a1c0a34, confirmed second parent of 75b2a3eee3. No conflicts. Delivery docs written after checks. Commands, environment and output excerpts: evidence/DR-001-integration.log.

- Own: git diff --name-only f547dadce7 19de7b2337 (111 paths: 103 ticket files and the eight tests/support paths listed in IMP-19-revert.log). Incoming: git diff --name-only 19de7b2337 75b2a3eee3 (215 paths: 126 ticket files and 89 others, principally application translations, SDK metadata, catalog, GraphQL and settings). Sorted intersection empty.
- Cheap gates **passed**: web and server typecheck at baseline, licensing, artifact hygiene, catalog (3771), tracked contract dist (three), strict module cycles (target/base 554a1c0a34, HEAD 75b2a3eee3; no new pair, no warning or finding). Codegen check via TESTING.md's routine web-generated-graphql-current.test.ts runner: builds schema from source, runs codegen-local.mjs --check with that schema and rejects a mutated schema. Reuse once-per-ticket guards IMP-03,10,11.
- Web compile hit SIGABRT in the nested checkout, including with build outputs removed; the gate fixes the Nuxt heap at 4096 MB despite parent NODE_OPTIONS. Compared generated configurations and compiler inputs: Nuxt excludes the outer workspace dependency directory here, adding 146 inputs vs standalone. Same integrated commit and Node in a clean detached worktree outside that parent workspace, frozen install, unmodified gate: PASS, 0 production errors, 84 test diagnostics as baselined. Both affected specs included. See FU-003, supplement to autobyteus-1001 FU-004. No change to limits, source or baseline.
- No shared edits or manual resolutions. Own checks reading incoming paths: API-07 and IMP-18 source scanners of server, SDK, settings, demo imports, GraphQL and phone permissions plus demo source coverage: 67 server and 14 web checks pass. API-10 rebuilt through prepare-demo-web.sh --build; 285 compiled operations accounted for. The changed ListApplications and GetApplicationById are explicitly unreachable in the demo (demo/graphql/unreachable-operations.json). No probe drives application browsing, translations, vault or shared-folder settings. API-11–15 stand. Chat probe bundles agent-chat source, not the SDK version, manifest or localized catalog, so API-16/17 stand.
- API-08/09 exercise Task closure, pairing and Team history, not application bundles. Native input, disclosure and row cases do not drive the changed workspace folder header or application names. Migrations, runtime, CLI fixtures and story contract unchanged. Remaining IMP/API cases stand at commits in implementation-handoff.md and the API report. No incoming test uses a changed ticket path: even new mobile-shell cases use a different harness.
- No affected dependency/lock, test setup, Nuxt/Vitest config, Prisma, shared lists or fixture changes. SDK publication versions and added web script do not change these cases. No ticket release build input or new cross-package build dependency. No full suites, fresh packaging, live keys or user instance needed.

## Verification — sufficient

Inspected the underlying files in evidence/ against the approved SR-003 criteria and the integrated diff. DEC-002 withdrew AC-001/002: IMP-19 confirms four reverted paths; diff from integrated base contains no product edits. IMP-20 14/14.

| AC | Cases and evidence inspected | Judgement |
| --- | --- | --- |
| 003 | API-06-prepare, API-08-story and API-09-story logs; probes/slow-stop-agy.sh and INV-14 pre-fix failure. Both final §5.1 runs have 28 zero-diff states through S27; S19 TASK_AGENT_RESOURCE_CLOSED, 34 known in each as in INV-10. No new allowance. | Proven |
| 004 | API-01 → IMP-03-history.log: both page cases passed, held A and queued B once on reopen, consumption once with C. | Proven |
| 005 | API-01 → IMP-04-row-specs and IMP-05-removed logs: 4+4 pass and no references. | Proven |
| 006 | API-10-demo-build and API-11-demo: 12 clean runs across phone and two tablet sizes, 20 populated of 26 per crawl. API-12/13/14-control: extra can't, empty page and no populated runs each caught on every size, exit 1 without browser errors. API-15-turn: both helper consumers clean. | Proven |
| 007 | API-16-chat: Chrome 159 passed 97/97 including six 0.91 rows with no browser errors. API-17-old: 145 rejected with explicit minimum 147, exit 1. | Proven |
| 008 | API-01 → IMP-14-migration-order: five including order/date negatives; IMP-18-migration-units: 148; INV-20 shows seven summary-schema cases. Existing fix, no recorder run. | Proven |

Confidence 96.4%, minimum category 95%, above 95% overall / 90% floor. API-08-first failed at a different S16 process-table timeout (FU-002); complete normal-priority runs replace it. The interrupted demo is not counted. Two real local nodes, scripted AGY including 1500 ms shutdown, a socket stand-in for the history harness and real browser controls directly test the changed checks. Not original Linux host, native phone or exact Chromium 148 (ASM-001); no broader risk requiring more evidence. No accepted unverified DEC-* criteria or user-only check. No further evidence requested.

## Decision and scope

No release, per user scope and RELEASE.md default. No version, tag, release notes, publication, deployment, rollout, pipelines or persisted data action required. A release remains available separately. Rollback for a faulty test repair: revert this merge on personal using git revert -m 1; no data transition.
Docs sync passed (docs-sync-report.md); native-input-history README and inline guidance updated upstream, no additional global changes required.
Archive: tickets/done/autobyteus-827-test-follow-ups. Ticket worktree: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-827-test-follow-ups. Final target origin/personal; post-verification fetch unchanged at 554a1c0a34, no re-integration needed.

## Finalization record — DR-001

- Archived ticket committed and pushed on codex/autobyteus-827-test-follow-ups at 20980f8797f879430ff34e64d26fdfaaf9b96242 after hygiene and secret checks (16 commits). No SDK build output, screenshots or test-results staged.
- Refetched origin/personal still 554a1c0a34. Created finalize/autobyteus-827-test-follow-ups from that tip in the ticket worktree. Merge --no-ff 616634ace839d7ce619fcbce0835af520eb4dac1, second parent verified as 20980f8797, tree identical to it. Only archived records differ from the integrated candidate.
- Merged-state scripts/check_secrets.sh PASS (17 commits), strict pnpm check:module-cycles target/base 554a1c0a34 HEAD 616634ace8, zero new pairs and no findings. Catalog 3771, licensing and repository artifact hygiene passed. Unchanged type, codegen, contract and behavioral inputs: reuse above. Fetched unchanged target before push; origin/personal 554a1c0a34 → 616634ace8 confirmed by ls-remote.
- User checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo on personal fast-forwarded to 616634ace8; git status --porcelain before and after identical. After this receipt-only commit the checkout is fast-forwarded again; the final SHA and cleanup of the detached verification checkout are carried by the terminal message rather than a self-referencing commit.
- Cleanup **Completed** for the ticket: confirmed both tips contained, removed the remote ticket branch at the expected tip, removed the dedicated ticket worktree, deleted local ticket and finalize branches. No stale ticket registration to prune. No other worktree touched for cleanup.
- Verification **Completed**; repository finalization **Completed**; release, publication, deployment and rollout **Not required**. No unresolved blocker. Return authoritative DR-001 receipt to Solution Designer only after the record push, checkout sync and scratch cleanup.
