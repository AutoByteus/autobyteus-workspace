# Release and deployment report • autobyteus-729

Large / High • reviewed route • DR-001. [Handoff](handoff-summary.md) • [Docs sync](docs-sync-report.md) • [Revisions](delivery-revision-record.md).

## Decision and scope

Software only. RELEASE.md at origin/personal 201d765e8827 (guide last updated a8485b2853), no release by default. No version, tag, release notes, publication, pipeline, deployment, rollout or data operation requested. For a regression stop rollout and revert the software merge via a reviewed change; preserve saved histories. No guide change proposed. One operational accommodation: a second worktree of the exact integration commit for clean builds and archiving; no cleanup of other owners' work.

**Separate manager repository held**: DEC-020…022. No merge, push, login test, change to main, or inference that the manager is deployed. Founder decision requested on accepting instruction-only confirmation vs a default-model test or separate enforcement work. FU-729-17 covers a node gate. Software and the AC-034 test are not blocked by that decision.

## Integration and retest record

Bootstrap 37759a46160b → fetched origin/personal 201d765e8827 (132 commits). No checkpoint needed: candidate committed and protected. Local `git merge --no-ff --no-edit origin/personal` gave 93b0c1a93e72e0847d92d09cece5e6e7d18b4909; verified second parent and no conflicts. Product and tests checked before docs. Strict graph on this commit; frozen worktree install (`pnpm install --frozen-lockfile`) for remaining gates to avoid rebuilding the existing checkout's untracked SDK output.

1. Cheap gates passed: `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog` (3673/65), `pnpm check:contract-dist` (3), `pnpm -C autobyteus-web codegen:check` (server build and merged generated schema current), `pnpm -C autobyteus-server-ts typecheck` and `pnpm -C autobyteus-web typecheck` (0 production errors, baseline test debt 773/265 and 85/35 respectively). `pnpm check:module-cycles` strict, target/base origin/personal 201d765e8827, HEAD 93b0c1a93e72: 0 new pairs. Review section identical to evidence/api/G20.log except exit marker. Retain all 12 as in implementation-handoff.md IMP-50/66: existing server file and depth 2/3 groups for status and tool composition; existing web depth 2/3 groups for presentation and draft sharing. Seven directions: server shared activity fold and, at two depths, selection equality, reset helper and on-demand status read. No new initialization path.
2. No manual resolutions. Five auto-merges: run_history.md, settings.md (inspected), web manifest and generated GraphQL (gates + demo), turn-failure-continue test (TFC-13).
3. Incoming ACP session completion, runtime availability, migration path and demo operation changes meet 729 at member wake/stop, persisted selections, switch back, delegated tools and generated UI. Focused web 32 passed, DCM 9 passed, scopes 3 passed.
4. Incoming built-server fixtures and runtime switches through the Team selection/history paths: TFC 4 and UL 2 passed. No credit for filtered cases. Unchanged UI flows, full build, earlier provider and manager proofs stand; no new native dependencies, client stop/confirmation policy, message contract or manager prompt changes on base. Live-only credential harness changes are not a reason to run personal-login probes.

Commands from repo root; each server invocation used a fresh test-owned HOME and only the stated variables. See [check extracts](evidence/delivery/integration.log).

```bash
env NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts demo/__tests__/web-shell/demoWorld.spec.ts components/run-settings/__tests__/RunSettingsCard.modelMenu.spec.ts services/runConfigEditing/__tests__/existingTeamModelConfigDraft.spec.ts components/workspace/config/__tests__/ExistingRunConfigEditor.subject.spec.ts --maxWorkers=1
isolated() { env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" "$@"; }
agy() { isolated RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND="$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs" pnpm -C autobyteus-server-ts exec vitest run "$@" --no-watch --maxWorkers=1; }
agy tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts -t 'DCM-(729|73[0-6])'
agy tests/e2e/app-data-migrations/late-team-history-index-v2-startup.e2e.test.ts tests/e2e/run-history/stopped-run-model-config-graphql.e2e.test.ts tests/e2e/runtime/runtime-switch/agy-switch-back-built-server.e2e.test.ts -t 'LTI-1 |updates exact stopped Team|SB-03:'
isolated RUN_TURN_FAILURE_CONTINUE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts -t 'TFC-(01|02|03|13) ' --no-watch --maxWorkers=1
isolated RUN_USAGE_LIMIT_SWITCH_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts -t 'UL-(04|12) ' --no-watch --maxWorkers=1
```

## Verification from evidence

Large / High, independent architecture, source and test review. SR-020, ARCH-REV-005 Pass (9.95, AR-011 addressed), IR-005, CRR-007 Pass (10/10), API-REV-004 Pass, CRR-009 Pass (TR-001–003 resolved). Source 33757900d1; pre-integration HEAD 9fd29babb3. Reviewed the acceptance proof and case rows of api-e2e-execution-coverage-report.md against requirements-doc.md and agent-tools-proposal.md. Evidence references below are under evidence/api unless noted. 003–004 withdrawn.

|AC|Cases and checked evidence|Judgment|
|---|---|---|
|001–002,005–007|A2–A4 logs: SGD-01…09, a/c still running, b offline, all stopped leaves live root idle; focused copy Stop routing, standalone Stop and aggregate coverage.|Proven|
|008–012,014|B-team.log: exact scopes retained across restart; D1, D3 (DCP-005 only), D5, TR2b and E3 logs: member stop without parent or sibling stop, saved model on resume, named lock in crew. TR2b confirms DC-12: no router reason on the delegated member Settings card; retained in conversation.|Proven|
|013,016,020–022|D4, E3, E7, G2 logs; MSP-67-live-team-locked.png shows Idle + disabled controls; MSP-729-1-confirm.png names approver Low before High with Cancel/Save. Five-row preview, undo, exception, no-loss Save and reload, confirmation, desktop/phone text in settings.md. DC-17 corrected translation in D4 supersedes D3.|Proven|
|015|C-mcp, C3a-wake, C3h logs: teammate delivery waits for commit, retired model refused, re-offer recovers.|Proven|
|017–019|D1 SSR-002, D5 afterRestart, E7, TR1b and A4: saved reviewer override identified, unsaved lead kept; cancel preserves draft, confirm changes intended scopes only. Mixed activity before stop; no start on save.|Proven|
|023–026|A4 plus evidence/implementation/ir002/IMP-55-ui, 57-settings, 58-render, 62-ui logs. Menu drill-in, Reset, restart with draft and numbered confirmations, cancel/restart at second Team (store, not connected two-copy sequence). 57's failed editor fixture corrected in 58, also green at integration.|Proven at required layers|
|027–031,035–038|C2-mcp, C3a-wake, C3b-restore, C3c-release, C3d/e/g/h logs; DCM-729…736: working peer left alone, interrupted on permission, stop failure, message interlock, mixed statuses and effort, ownership/shape refusal and atomic invalid choices. D5 and A support UI and stopped cases.|Proven|
|032–033|C3e DCM-734/735, A-checks, IMP-56-stops and IMP-65-tools under evidence/implementation/ir002: wrong sender/shape, MCP opt-in, shared native/MCP delegated-agent-tools vectors incl nonlocal and own targets. H uses native tools.|Proven|
|034|H1r3.log archive comparison at ae70cd6. H2f/H3f show worker continuation on gpt-6.1-terra high after status recheck. H4f1/2 and H5f1/2 show preview and send only after yes. H4m/H5m show active before yes.|Proven only for DEC-021's six gpt-5.5 trials. Default Antigravity/Gemini unverified; mini did not wait in either stopped-Team trial. DEC-022 controls manager publication.|

Evidence sufficient for the software. 95.0% reported confidence (665/700); the strongest evidence is real Studio HTTP/WS, scoped MCP and on-disk restart plus desktop and emulated production phone flows. The manager provider was live, the workers scripted; no universal model guarantee. G6r3.log verifies unsigned Mac packaging, not signing or other OS builds. R07 syntax only (personal logins); no personal account check required under approved scope. No migration or backfill: same V2 tree; B-team verifies restart. No live-user app or data used.

## Repository state — software completed

- Archived to tickets/done/team-member-stop-729 before committing. Artifact hygiene passed with 128032 paths, max 200. No tracked build output added apart from required contract dist. Software ticket codex/autobyteus-729-team-member-stop pushed at 724d13f74b6b89f3f9dcf3d5f2e8650b1b76ac41. Secret gate passed on all 83 new commits.
- Refetched origin/personal still 201d765e8827. In the clean delivery worktree, finalize/team-member-stop-729 from that base, merged --no-ff at 3f083dcd42be3574bf6df137afaa5a961d64bed8. Verified HEAD^2 ticket tip and tree equality; secret gate passed on all 84 commits. Fetched again, target unchanged. Push succeeded and git ls-remote confirmed both tips. No further base changes or rerun needed.
- User checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo on personal fast-forwarded to 3f083dcd42; local edits retained. This follow-on records-only commit follows the same secret check, target freshness and fast-forward protocol; see returned message for its hash.
- Deleted merged local software ticket branch. Remote ticket kept (no deletion requested). Original /Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729 left detached at integration 93b0c1a93e: removing it is unsafe. Architecture reviewer's two modified files, two untracked SDK dist folders and three old r3 logs left untouched. ARCH-REV-005 is attested in solution-revision-record.md and code-review-report.md, not the historical committed 003 review files. No changes to the earlier backup branch. Temporary delivery worktree and finalize branch are disposable after receipt sync.
- No release or deployment required. No operational rollback needed. FU-729-15 is the earlier unrelated node-access boundary test failure, already escalated.

## Blocked — manager approval, not a software failure

Verification complete for approved evidence scope. Combined delivery is not terminal. Requirement decision DEC-022 belongs with Solution Designer and the founder. Do not merge or push codex/autobyteus-729-manager-tools (ae70cd6) without explicit consent. No personal login authorized. Return only for the remaining decision and its consequences; do not redo software finalization. FU-729-16 and FU-729-17 stay with Solution Designer.
