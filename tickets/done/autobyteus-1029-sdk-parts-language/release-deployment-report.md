# Delivery report — autobyteus-1029

DR-001 · Medium / High · independent architecture, source and test reviews.
Guide: RELEASE.md at d6fa808bec (blob dd85785c9a5c). No deviation or guide correction.
[Handoff](handoff-summary.md) and [documentation sync](docs-sync-report.md) updated.
[Delivery revision](delivery-revision-record.md).

## Integration and rerun plan

Bootstrap 9e637a8631 per handoff.md, reviewed at 8d69acb41859863eb403ffa209240e2b7d4e152a on base f348a5a549. Clean and committed; no checkpoint required. Fetched origin/personal and merged its 14 incoming commits at fc58b677e42a7e44e0fd83432d88397bd458b1da, second parent d6fa808bec0f0f3dfc6f5da0d16d0edea81ac7de confirmed. No delivery edits before the integrated checks.

1. Cheap gates on fc58b677e4: `git diff --check origin/personal HEAD`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog` (3,783 files, 80 groups), `pnpm check:module-cycles` strict integrated (origin/personal target and base d6fa808bec, 75/217/248 pairs, zero new, no warnings), both typechecks and generated GraphQL check. No contract package changed.
2. Own: `git diff --name-only f348a5a549 8d69acb418` (39 non-ticket paths: frontend SDK, page and mobile probes, docs). Incoming: `git diff --name-only 8d69acb418 fc58b677e4` (8 non-ticket paths: server Team/Org definition save transaction, refusal, services, tests and docs). No common file or manual resolution.
3. Recheck API-02 server source scans and both streaming harnesses because of their broad server dependencies (incoming ticket's IMP-07 also reports these modules in conversation order). Neither SDK client transport nor page journeys edit Team/Org definitions. Keep those results.
4. Neither incoming test calls the frontend SDK or web probes. No tests added to the plan in that direction.
5. No incoming changes to shared setup, dependencies, lockfile, build config, runtime contracts or fixtures.
6. No shared lists extended on both sides. Retain all unaffected evidence at its recorded revision including web guards, fresh workflow builds, SDK and product journeys. No wholesale suite rerun.

Mac ARM64, Node 22.23.1 / pnpm 10.28.2, one heavy check at a time per handoff; one-minute load alongside results. D is private scratch outside the outer workspace; T below means `env -i HOME="$D/home" PATH="$PATH" TMPDIR="$TMPDIR" nice -n 19` with a fresh private home.

- `git clone -q --shared "$PWD" "$D/clean"` (shares Git objects only); there `nice -n 19 pnpm install --frozen-lockfile` (46.43) and `npm_config_workspace_concurrency=1 nice -n 19 pnpm -C autobyteus-web typecheck` (58.34): pass, production 0, tests 84 in 34 at baseline.
- Ticket root: `npm_config_workspace_concurrency=1 nice -n 19 pnpm -C autobyteus-server-ts typecheck` (62.74): pass, production 0, tests 712 in 242 at baseline.
- `T pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/{agent-provider-composition-boundaries,agent-tool-result-boundaries,app-data-migration-boundaries,application-computers-dependency-rules,application-database-opens,application-framework-boundaries,node-access-boundaries,person-profile-boundaries,projects-boundaries,runtime-labels-source-check}.test.ts --no-watch --maxWorkers=1` (37.98): 64/64.
- `npm_config_workspace_concurrency=1 nice -n 19 pnpm -C autobyteus-server-ts build` (31.30): pass including sanitized smoke. `T pnpm test:native-input-history --maxWorkers=1` (31.96): 2/2.
- `T pnpm test:conversation-order --maxWorkers=1` (33.65): 85/85.
- Incoming server tests added inline GraphQL operations. Used the just-built server: `T node autobyteus-server-ts/scripts/print-graphql-schema.mjs "$D/schema.graphql"`, `T pnpm -C autobyteus-web codegen:check --schema-file "$D/schema.graphql"` (14.25): generated file current.

## Verification from evidence

**Sufficient.** Verified all critical criteria against the requirements and actual evidence below (under evidence/). No user-only check, no accepted unverified risk. API-REV-001 scored 97.0% (679/7; lowest category 95%). The increase from 71.4% is warranted: the later journeys use actual Settings, installed pages, paired mobile web, Electron and a live loopback RFB socket rather than relying on a unit model alone. Source unmodified since 360194bc33. ARCH-REV-002 and CRR-001 passed at 10.0, CRR-002 passed after executable validation.

| Criterion | Cases and files inspected | Observations | Decision |
|---|---|---|---|
| AC-001 | API-01 IMP-sdk.txt 22–39, 51; API-05-browser.txt, API-05-picker-320-zh-CN.png; API-08-browser.txt, API-08-placeholder.png | Chinese controls, accessible names, failure reasons owned by SDK and recording phases. Picker fits 320. MSP-1029-1 en-US browser, Chinese preference; full 给智能体发消息 and 与 Fern 对话 from DOM, not the clipped image. | Proven |
| AC-002 | API-06-browser.txt CV-08/17 and API-06-CV-17-320-zh-CN.png | Connecting, view, control, restore, end and retry states; Chinese control bar fits. | Proven |
| AC-003 | API-01 IMP-sdk.txt 99–100, IMP-preview-failure320.png | Browser before handoff; host language through failure, including Chinese failure text. | Proven |
| AC-004 | API-05/07-browser.txt, API-07-NL-03-entered-zh-CN.png; API-09-desktop.txt; API-11-round.txt | NL-03 retained 32 replies, Sensor 8 and draft through 4→1→4 lines, page requests 3→3, reader offset within 0.5 px per switch. Electron 552→477.5 scroll, 0.25 px drift, no new requests. On→开→On and same recording ID from start to stop at both widths. | Proven |
| AC-005 | API-06-browser.txt CV-17, viewer probe assertions | Same open control socket, typed ab, streams 2→2, still maximized with focus; ended message translated after 1011. | Proven |
| AC-006 | API-01 IMP-sdk.txt 22; API-06-browser.txt CV-18 | Application override rather than host subscribed (0,1); host change ignored, override followed, disposal removes listener. | Proven |
| AC-007 | API-01 IMP-sdk.txt and IMP-locale.txt 20–21; API-07/09 | Partial setTexts updates and reset, reworded steps/errors without replacing user messages; draft kept. | Proven |
| AC-008 | API-01 IMP-sdk.txt 85, 100, 144–145; shown-language.ts | Browser startup and fallback: Simplified/unqualified Chinese, English for en-GB, fr and zh-TW. | Proven |
| AC-009 | API-01 IMP-sdk.txt 24, 145; agent-chat-language.test.mjs | Chinese 12月19日 and 16:26; en-GB 19 Dec, 16:26. | Proven |
| AC-010 | API-01–09: IMP-sdk.txt, API-02-repo.txt, API-03-sdk.txt, API-04-mac.txt, API-05/06/08-browser.txt | 145 SDK tests; 5 transport checks; 101 message-box and 19 viewer cases, MSP-39-1 English dictation. Empty installs with npm and pnpm 10/11/12, 4 dry runs and Mac package with terminal smoke. | Proven |
| AC-011 | API-01 IMP-docs.txt and docs/custom-application-development.md, “Your page in the user's language” | Rebuild, startup precedence, both language options, setTexts, listener order, unchanged notes and supplied content. | Proven |

Only final results count: explicit English fixtures made the Chinese environment run pass 51/51. API-11 reproduced 477.5→478 and 703.5→704 rounding in a plain scroller; after the intermediate cumulative comparison failed, 5356e222f5 verified each switch at the stricter half-pixel bound, with reflow required. Installed Electron and paired cases repeated with that fixture. IMP-clean superseded the nested Nuxt heap issue (autobyteus-1018). No production workaround.

Synthetic history, recording service, runtime readiness and remote computer; phone is a paired Chrome emulation and startup uses fixtures. No physical device, real microphone, external VM, inference, signing, notarization, other OS packaging or registry publication claimed. FU-001 and FU-002 are outside scope, not waivers. Hosted SDK verification is the separate API-10 delivery check.

## Repository and release decision

- From handoff.md: codex/autobyteus-1029-sdk-parts-language → origin/personal. Refetched at d6fa808bec. Archive: tickets/done/autobyteus-1029-sdk-parts-language.
- No release requested. No tag, version, release notes, publication, deployment or stored-data change required. Rebuild applications only once the appropriate SDK is available. If localized controls break startup or lose state, revert the target merge with git revert -m 1 via the normal review path.
- API-10 required on the exact archived branch commit before merging. See finalization record for results.

## Finalization record

- Branch commit 2d12e56cecd10418b84bab8c72486af8a4b9de4d: hygiene (135,338 paths, longest 200), diff check, strict cycles against d6fa808bec (no findings or warnings), Secret Gate (20 commits) passed. Pushed ticket branch alone and confirmed SHA remotely.
- API-10 closed: [branch run 52600850197](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52600850197), push to codex/autobyteus-1029-sdk-parts-language, exact SHA above. Verify the four packages (job 162766049641) successful before merge. Includes packed installs and npm dry runs. A Node 20 action deprecation annotation did not fail the job.
- Fetched origin/personal before merging and again before pushing, unchanged at d6fa808bec0f0f3dfc6f5da0d16d0edea81ac7de. Created finalize/autobyteus-1029-sdk-parts-language there. Merged --no-ff at **bc15fc0a92d3a102cc85f33f2e6e3000d2587430**. Confirmed second parent equals verified branch tip; both trees bbc342cf1b6607cbf194b889808f69995496c301. No new behavior or rerun inputs.
- On the merge: git diff --check origin/personal HEAD, scripts/check_secrets.sh (21 commits), python3 scripts/check_repository_artifact_hygiene.py, python3 scripts/check_licensing.py, pnpm check:test-catalog and pnpm check:module-cycles passed (strict target/base origin/personal d6fa808bec, no new pairs or warnings). Pushed HEAD:personal, confirmed by ls-remote.
- [Personal run 52601670808](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52601670808), push at that merge, verify job 162768879013 successful. Both job results, refs and SHAs checked with gh run watch/view. Both publication jobs skipped. No failed jobs.
- Main checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo: fetched, local commits 0, git merge --ff-only origin/personal advanced f348a5a549 to bc15fc0a92. The 58 git status --short entries were unchanged. Final records-only push and checkout SHA reported in the terminal receipt.
- Clean ticket worktree /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1029-sdk-parts-language removed after confirming containment, remote ticket branch deleted with its verified tip pinned, both local ticket and finalize branches deleted. No stale worktree to prune. Temporary reporting checkout and scratch removed after the records push, confirmed separately in receipt.

Verification and repository finalization complete. No release, rollout or deployment required. No unresolved blocker. Return to Solution Designer after confirming the records push and cleanup.
