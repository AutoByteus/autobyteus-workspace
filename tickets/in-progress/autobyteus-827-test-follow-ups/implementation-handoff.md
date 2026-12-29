# Implementation handoff — autobyteus-827

> **MERGE HOLD (Solution Designer, 2026-12-29): do not merge this branch into personal before the user answers whether a message to a stopping Team should wait or be refused.** Continue validation on the approved wait behavior. Pass this hold to Delivery; get the decision from Solution Designer. A refusal decision needs revised requirements/design and implementation before merge. S19's own wait (D-4) and items 2–5 stand either way.

## Upstream Artifact Package

- [Requirements](requirements-doc.md) SR-001 approved by Solution Designer within scope, [design](design-spec.md) SR-002 Ready (no further design approval required), [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [route and attachment location](handoff-solution-designer.md).
- Architecture review report and revision: N/A — Medium / Low, direct. Initial cycle, no rework report. No behavior-defining supplements. Reproductions: INV-11, INV-14, INV-21, INV-23 and INV-43; 912 patch limited to test-support/native-input-history.
- Scope: exactly the five checks. No change to Org stop, application SDK, demo content, migrations, Playwright, or TESTING.md.

## Current Implementation Summary

Initial cycle [IR-001](implementation-revision-record.md), SR-001 / SR-002. ARCH-REV, CRR, API-REV, DR and triggering findings: N/A. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-827-test-follow-ups`, branch `codex/autobyteus-827-test-follow-ups`, target `personal`, base f547dadce7. Code through 08aa8c45c2. This is implementation evidence, not E2E sign-off.

## Routing Classification

- `task_size=Medium`, `architectural_risk=Low` confirmed against design §Task Size And Architectural Risk. Direct API/E2E, lightweight self-review complete. No new lock, contract, state, owner, deployment step, permission or transition. The two changed product files route requests through an existing manager and catalog. The remaining files repair the checks. No escalation trigger seen; merge decision above is separate.
- Rechecked DESIGN.md, collaboration CM-6/7/10, the manager, stream, peer command, history and Org paths; actual product imports unchanged (IMP-13). No additional follow-up; FU-001 remains outside scope.

## Reviewed Behavior Implementation Trace / Key Files

| Use case | Actual path and result | Evidence / remaining check |
| --- | --- | --- |
| UC-001 | AgentTeamStreamHandler → TeamRunService.restoreForInput checks active, not registered; preserves admission; AgentTeamRunManager.restoreTeamRun already completes a pending stop. On failure take only a concurrent active winner or return the existing refusal. terminateTeamRunAsOwner queues the end before turn file work, so a restore clears it. | f29f33a1b8 red → 1711665ef0 green (IMP-01,02); AC-001 scripted case below. |
| UC-002 | TeamRunAgentAccess.executeOwnerCommand → resolveManagedTeamRun uses the active check and recovers a concurrent active winner, else null on failure. Interrupt/terminate keep their own paths. compose-agent-org-containers takes registered units as-is, so this fix cannot revive one during its Org's stop. | IMP-02 (including AC-002). One-time Org comparison needed. |
| UC-003 | Unchanged closure flow. collaboration-contract-stories §5.1 S19 uses expect.poll for the real bound research_team_77aa row's terminatedAt in B's index (30 s, named failure) after DONE before the lead speaks. No contract, known-difference or report assertion changed. | 1711665ef0. AC-003 both CLIs below. |
| UC-004 | 93aca71e84: exact 912 native-input-history portion (reverse apply check clean), real native acceptance → stream handler → web stream service → presentation; only obsolete child hydration mocks removed from the two web specs. | AC-004,005 IMP-03–05. |
| UC-005 | cf89755a23: shared mobile demo check excludes only the complete quoted task instruction found in demo/world/conversations.ts (through “that sender run id.”), still scans all other text for can't. Under 40 characters requires visible nonempty activity or the visible marked “No messages yet”. Crawl counts actual visible message rows by run and requires a populated run per size. | IMP-06,17 predicates only; AC-006 browser cases below. |
| UC-006 | 08aa8c45c2: application-chat-message-box-probe prefers flag, env, installed Chrome/Chromium, then Playwright; checks actual browser.version() before measuring. Same engine selected for scaled launches; no tolerance/viewport/SDK change. | IMP-06,17 predicates only; AC-007 browsers below. |
| UC-007 | No migration, order, recorder or test edits. | AC-008 IMP-14,18 plus INV-20. |

## Task Design Health, Legacy And Persisted Data

- Scope Guardrail respected. Assessment confirmed: bug fix, local implementation defect (registered ≠ running), no refactor needed. The service chooses; the manager owns ordering. Neither the stop nor the manager waits on messages. The gate still refuses work on a stopping root. No change to resolveActiveTeamRun. No Design Impact or principle deviation.
- Clean cut, no wrappers or old behavior kept in scope. Removed failed shortcuts, stale fixture/capture, obsolete mocks, unused crawl import and unused export of the helper's internal BAD pattern (only its helper referenced it). No known dead code left in touched paths, no new shared structures. Source guardrails: 402 nonempty lines / 17 changed in team-run-service.ts and 69 / 4 in compose-agent-org-containers.ts. The 290-line harness diff replaces one test, not product code.
- Persisted data: **Not Affected** per design §Persisted Data / State Transition Decision. Same writes, field semantics and readers; no schema, migration or historical path.
- Frontend rendered-result check: **Not Applicable**. No UI or SDK product change. Browser checks are repaired test artifacts; real execution still required.

## Environment, Assumptions And Risks

- macOS arm64, Node 22.23.1. Commands via ticket probes/check.sh (temporary HOME, clean allowlist, no live provider). Machine load above 20: narrow serial cases and cheap gates, type gates at reduced priority and concurrency. No built-server test, broad suite, server build or mobile build here. **Server dist predates the base.** Rebuild in this worktree before using it. Do not stage build output. No change to build inputs or cross-workspace imports compiled by release gates: native-input-history is external to the gate projects.
- No proof here on Linux (RSK-001) or Chromium 148 itself (ASM-001); retain both distinctions. The regression's stop delay corresponds to INV-11, not a new timeout on user input.

## Test Impact Plan

Before changes (0d4dab0ffb, product f547dadce7), from TESTING.md, TEST-CATALOG.md and package instructions. Reality: a user stops ongoing work to redirect a Team and sends the next instructions as the CLI exits (INV-11: messages at 0.3/1.4 s during a 1.5 s shutdown; AC-001 explicitly requires two). Same action through the peer's command. S19 separately tests the report *after* Task closure, not this overlap (CM-6,7,10). No new event timing assumed.

| Groups | Reason | Catalog rule |
| --- | --- | --- |
| teams, collaboration, orgs, remote-collaboration | Team manager, service, local and remote input, Org unit lookup, closure contract | 3, 4 |
| agent-runs, streaming, run-history, run-list, app-runtime, phone, conversation-view | Stop/restore, status and history, application callers; two row mocks and mobile checks | 4, 7 |
| projects, restart-resume, antigravity-runtime | DONE is the story trigger; restart reads end time; scripted regression | — |
| app-pages, app-sdks, autobyteus-runtime | SDK chat probe and native FIFO harness | 7 |
| migrations, server-lifecycle, nodes, team-org-definitions | D-8, Org composition in startup wiring, construction hits | 9, search |
| others | shared native-to-web harness, project checks | always |

Other groups: no other runtime, prompt, tool, settings, launches or definition changes; no other display, platform, shell, file, model, network, authentication or data features; no distribution or build inputs. No required argument, status, schema, stream type or error code removed. No shared probe fixture change beyond the demo helper.

Search: listed all catalog files via `pnpm --silent test-catalog:files <all group IDs>` (including gated files), scanned each for these literals; checked production callers with rg in server src, web and test-support. Counts by file, not calls.

| Owner / names | Hits and disposition |
| --- | --- |
| TeamRunService, composeAgentOrgContainers | 17, 0. Admission, owner stop, team service and manager, remote, app and composition tests; no constructor changes. |
| restoreForInput, resolveManagedTeamRun, terminateTeamRunAsOwner | 4, 3, 2. root-restore-admission update; team/org stream handlers, application-execution-scope, standalone-application-host-delegation, run-agent-access, team-remote-delegation, owner-and-routed-stop retain contracts. |
| not accepting materializing operations, TEAM_SEND_MESSAGE_FAILED | 1 each: root-team-run-termination and agent-team-stream-handler still test real refusals, not a required loss of the next message. |
| agentRunCollaborationChildHydration, hydrateAgentRunCollaborationChild, NATIVE_INPUT_CAPTURE_DIR | 3, 3, 1: the two UI specs and harness below only; capture only in harness. |
| mobile-demo-probe-support, mobile-team-message-row, application-chat-message-box-probe | 5 helper consumers (four demo, turn-failure-demo), 3 existing selector readers (MobileViews, mobile-shell, large-runs-load-less), no test imports box probe. |

| Case / file | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| root-restore-admission | collaboration | Needs Update + Add | 001,002 | Active vs registered; local and peer restore, concurrent winner, incomplete stop, end before turn file work. Run red on unchanged product then green. |
| agent-team-run-manager-restore-self-heal, team-run-service, root-team-run-termination, owner-and-routed-stop, team-run-history-catalog-service, team/org streams, Org container, run-agent-access | teams / agent-runs / run-history / orgs / remote-collaboration | Still Valid | 001,002 | Check existing wait and refusals, routing, records and non-restoring paths. |
| agy-stop-waiting-messages (new case), ticket probe Org comparison | antigravity-runtime | Add with API/E2E | 001 | Real scripted lifecycle; compare Org to INV-11 once, not a lasting assertion of FU-001. |
| collaboration-contract-stories §5.1 S19 | collaboration | Needs Update | 003 | Poll node B's own row; both CLIs, no model allowances. |
| native-accepted-input-history.integration | others | Replace | 004 | Same two guarantees, with current native and web stream boundaries. |
| RunListRow.agent, AgentRunTaskRowsDisclosure | run-list | Stale / Remove (mock only) | 005 | Deleted module; keep assertions. |
| mobile-demo-crawl and shared support; sheets, upload, final, turn-failure-demo | phone / agent-runs | Needs Update (crawl + helper); rest Still Valid | 006 | Spare only the quoted text and visible short screens; require real messages and exercise negative controls. |
| application-chat-message-box | app-pages | Needs Update | 007 | Installed Chrome preferred; reject old engine, keep real scale assertions. |
| INV-20 migration selection | migrations / others | Still Valid | 008 | Run once unmodified, no release recorder. |
| Other files of picked groups and hits | respective groups | Still Valid | preserved | No changes to construction, catalogs, launch, workspace, event payloads, readers, approval/interrupt behavior, demo product, or SDK. Select relevant paths only, project-wide guards separately. |

### Group Evaluation

Inventory from the catalog listing, grouped by feature, before → after:

| Group | Files | Assessment |
| --- | --- | --- |
| collaboration | 159 → 159 | Still one feature: coordinating runs from admission and delegation to message delivery and closure; both modified files check these boundaries. |
| run-list | 57 → 57 | Still one feature: projections, disclosure and navigation of run rows. |
| phone | 110 → 110 | Still one feature: the mobile shell, views, and same journey in its demo. |
| app-pages | 84 → 84 | Still one feature: application page behavior, including the hosted chat surface. |
| others | 59 → 59 | Catalog's cross-cutting exception: workspace harnesses under test-support and whole-tree/helper checks. This harness still crosses native, server and web; not a new product group. |

Selection for local checks: IMP-01–02 lifecycle, IMP-03–05 history, IMP-06 syntax, IMP-07–13 project guards, IMP-14 actual migration registry order, IMP-15–16 both type gates. Supplement syntax with a one-off Node branch check of the probe predicates (quoted vs unquoted text, blank vs marked short content, all empty vs at least one populated, version and executable priority) before full browser validation. New browser/server E2E cases and actual execution stay with API/E2E.

Migration coverage detail: 2435819d10 touched seven per-migration tests, three of which have since been retired by 9eca7e472a. Run all current per-migration and other migration units + boundary (IMP-18, excluding IMP-14); retain INV-20 for the unrelated schema-summary integration (no diff to that test or Prisma inputs since 1b88350f44) and leave release recording off.

## Checks Run

All on macOS arm64, Node 22.23.1 as above. Exact command, filters and date in each file under `evidence/`. Vitest excerpts retain the cases/counts; raw noisy logs kept locally in /tmp/abt827-dev.v6zbug/logs (temporary, not required for reuse). No base merge. Later commits after IMP-02 only change tests in unrelated paths; IMP-03–05 still hold after browser-probe edits. No duplicate retries.

| ID / evidence | Command or step | Commit | Code / criteria | Result / look for |
| --- | --- | --- | --- | --- |
| IMP-01-red.log | Server Vitest root-restore-admission on unchanged product | f29f33a1b8 | D-1, D-3; AC-001,002 | **Fail as expected**, 5 failed: both stopping paths, peer concurrent winner, incomplete stop, late end. INV-11 and INV-14 show the end-to-end failures. |
| IMP-02-lifecycle.log | Server Vitest, 13 selected unit files, one worker | 1711665ef0 | Team service, manager, local/peer, admission, streams, catalog, Org and app callers; AC-001,002 | Pass, 195/195, including 12/12 admission. |
| IMP-03-history.log | pnpm test:native-input-history | 93aca71e84 | native + web stream harness and web guard; AC-004 | Pass, 2/2; [guard:web-boundary] Passed. |
| IMP-04-row-specs.log | Web test:nuxt two named specs --run --maxWorkers=2 | 93aca71e84 | disclosure and agent rows; AC-005 | Pass 8/8. |
| IMP-05-removed.log | git grep obsolete names in web and harness | 93aca71e84 | AC-005 | Pass, “No references”. |
| IMP-06-probe-syntax.log | node --check | 08aa8c45c2 | D-6,D-7 | Pass 3 modules. |
| IMP-07-catalog.log | pnpm check:test-catalog | 08aa8c45c2 | all groups | Pass 3763 files, 80 groups. |
| IMP-08-licensing.log, IMP-09-hygiene.log | python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | 08aa8c45c2 | repo gates | Pass, 10168 and 134483 files scanned. |
| IMP-10-l10n.log, IMP-11-literals.log | Web guard:localization-boundary; audit:localization-literals | 08aa8c45c2 | web guards | Pass; zero unresolved findings. |
| IMP-12-cycles.log → IMP-13-cycles.log | pnpm check:module-cycles --ticket | 08aa8c45c2 | target origin/personal, base f547dadce7 | First exit 2: untracked designer demo screenshots counted as dirty inputs. Temporarily moved only that generated test-results directory outside, ran on clean inputs, restored it. **Pass** exit 0, 0 new pairs, “review: no finding”. |
| IMP-14-migration-order.log | Server Vitest verbose app-data-migration-registry-order | 08aa8c45c2 | AC-008 | Pass 5/5, including AC-009 moved/earlier/append controls. |
| IMP-15-server-types.log, IMP-16-web-types.log | pnpm typecheck per package | 08aa8c45c2 | server src + tests, Nuxt, Electron, scripts, cross-package | Both PASS. 0 production errors; unchanged test baselines 712/242 files and 84/34. |
| IMP-17-predicates.log | Node unit evaluation of isolated probe snippets with stand-ins, input included | 08aa8c45c2 | AC-006,007 logic only | Pass: extra can't, altered quotation and blank text detected; zero rejected and one accepted; priority and 145/146 vs 147/159 checked. Not a browser run. |
| IMP-18-migration-units.log | Server Vitest remaining migration units, per-migration tests, architecture boundary | 08aa8c45c2 | AC-008 | Pass 148/148. Across IMP-14,18: 153. INV-20 at 1b88350f44 covers 7 unchanged summary integration tests. No release recording. |

## Downstream Coverage / API and E2E Still Required

Implementation role covers the specified repairs to existing test code, not new E2E test authoring or E2E execution. API/E2E owns those, including broader `others` checks. Carry the merge hold above.

1. AC-001: add the design's two-message regression to agy-stop-waiting-messages.e2e.test.ts, run against pre-fix product and current source. Use Team termination (not stream.stop which interrupts), a slow CLI, two distinct inputs while ending, both answers once in that member and conversation, no error, stop success, one program at a time, end timestamp cleared. The Team stream gives no per-message ACK; do not assert send order. Compare Org probe once to INV-11; heed its duplicate clean-up note. AC-002 resolving method covered.
2. AC-003: rebuild server first (`pnpm -C autobyteus-server-ts test:integration:prepare` includes the server build). In probes/check.sh use the commands from INV-10 and INV-14 with fresh evidence directories, gated scripted CLI then absolute path to probes/slow-stop-agy.sh. Both must reach S27 with S19's intended refusal and no new known difference. Do not skip the slow run.
3. AC-006: `pnpm -C autobyteus-web build:mobile-web --demo` then `pnpm -C autobyteus-web test:e2e:mobile-demo` (four probes, all three sizes). Move the old untracked web test-results out temporarily so the aggregate command won't overwrite it; keep new artifacts outside the source perimeter for cycles. Plant extra can't, blank page, no run with messages separately; verify actual findings and remove plantings. Include the turn-failure-demo helper consumer as relevant.
4. AC-007: application-chat-message-box command default (97 cases) and explicit old Chromium 145 path with fresh output directories. INV-43's browser cache setting alone will no longer force 145.
5. AC-004,005,008: reuse implementation results unless a change reaches them. Run clean env, one heavy check at a time and verify test-owned cleanup. Do not merge or release on this handoff.
