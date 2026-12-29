# Implementation handoff — autobyteus-827

> **Merge hold lifted (SR-003).** The user explicitly chose the existing refusal for messages sent to a stopping Team. There is no product change: only the story test waits for the stop. All four withdrawn files match f547dadce7 (IMP-19). Normal validation and delivery gates still apply.

## Upstream Artifact Package

- [Requirements](requirements-doc.md) SR-003: DEC-002 approved by user, rest by Solution Designer within scope. [Design](design-spec.md) SR-003 Ready (no separate design approval required), [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [revised handoff](handoff-solution-designer.md) at a1233f9921.
- Review report and revision N/A — direct. No behavior-defining supplements. Scope: exactly the five checks. The 912 patch is limited to test-support/native-input-history.
- Trigger: revised solution after IR-001, not a review finding. No independent review or API/E2E result triggered this work. Relevant history: 5155e8e77f added a now-withdrawn AGY case and API/E2E removed it in 2703508359.

## Current Implementation Summary

Rework [IR-002](implementation-revision-record.md), SR-003 replaces SR-001/SR-002. ARCH-REV, CRR, API-REV, DR and triggering finding IDs: N/A. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-827-test-follow-ups`, branch `codex/autobyteus-827-test-follow-ups`, target `personal`, base f547dadce7. Code through 21719fbc10. This is implementation evidence, not E2E sign-off.

## Routing Classification

- `task_size=Small`, `architectural_risk=Low` confirmed against SR-003 §Task Size And Architectural Risk. The designer revised Medium to Small because only tests, probes and their README remain (8 files outside tickets). No change in risk. Direct API/E2E. No escalation trigger.
- Lightweight self-review complete. Rechecked scope against DESIGN.md and collaboration CM-6/7/10, the diff and source guards. No new follow-up; FU-001 remains outside scope.

## Reviewed Behavior Implementation Trace / Key Files

| Use case | Actual path and result | Evidence / remaining check |
| --- | --- | --- |
| UC-001, UC-002 | TeamRunService and the root's gate retain the existing refusal during stop for direct and peer-owner input. No change to Org composition, manager or catalog. 21719fbc10 restored the service, composition and root-restore-admission; 2703508359 restored agy-stop-waiting-messages. REQ-001 and AC-001/002 withdrawn. | IMP-19,20. No two-message acceptance case or additional Org probe required. |
| UC-003 | Unchanged closure flow. collaboration-contract-stories §5.1 S19 uses expect.poll for the real bound research_team_77aa row's terminatedAt in B's index (30 s, named failure) after DONE before the lead speaks. No contract, known-difference or report assertion changed. | 1711665ef0. AC-003 both CLIs below. |
| UC-004 | 93aca71e84: exact 912 native-input-history portion (reverse apply check clean), real native acceptance → stream handler → web stream service → presentation; only obsolete child hydration mocks removed from the two web specs. | AC-004,005 IMP-03–05. |
| UC-005 | cf89755a23: shared mobile demo check excludes only the complete quoted task instruction found in demo/world/conversations.ts (through “that sender run id.”), still scans all other text for can't. Under 40 characters requires visible nonempty activity or the visible marked “No messages yet”. Crawl counts actual visible message rows by run and requires a populated run per size. | IMP-06,17 predicates only; AC-006 browser cases below. |
| UC-006 | 08aa8c45c2: application-chat-message-box-probe prefers flag, env, installed Chrome/Chromium, then Playwright; checks actual browser.version() before measuring. Same engine selected for scaled launches; no tolerance/viewport/SDK change. | IMP-06,17 predicates only; AC-007 browser results owned by API/E2E. |
| UC-007 | No migration, order, recorder or test edits. | AC-008 IMP-14,18 plus INV-20. |

## Task Design Health, Legacy And Persisted Data

- Scope Guardrail respected. Assessment confirmed: test defects only. S19 issued the next command before B had necessarily stopped the Team (INV-14). Waiting for B's end record tests the post-stop refusal, not the unrelated refusal while a Team stops. No product design problem, refactor or principle deviation.
- Clean cut, no wrappers or version-specific branches for older products. Removed stale fixture/capture, obsolete mocks, unused crawl import and unused export of the helper's internal BAD pattern (only its helper referenced it). No known dead code left in changed tests, no new shared structures. Source growth guardrails: N/A, zero product files. The 290-line harness diff replaces one test.
- Persisted data: **Not Affected** per design §Data, Ownership, Boundaries, Interfaces; unchanged writes, field semantics and readers.
- Frontend rendered-result check: **Not Applicable**. No UI or SDK product change. Browser checks are repaired test artifacts under API/E2E validation.

## Environment, Assumptions And Risks

- macOS arm64, Node 22.23.1. Commands via ticket probes/check.sh (temporary HOME, clean allowlist, no live provider). Machine load above 20: narrow serial cases and cheap gates, type gates at reduced priority and concurrency. No built-server test, broad suite, server build or mobile build here. **Server dist predates the base.** Rebuild in this worktree before using it. Do not stage build output. No change to build inputs or cross-workspace imports compiled by release gates: native-input-history is external to the gate projects.
- No proof here on Linux (RSK-001) or Chromium 148 itself (ASM-001); retain both distinctions. The regression's stop delay corresponds to INV-11, not a new timeout on user input.

## Test Impact Plan

The IR-001 pick and pre-edit plan are in aadffcef17. This version carries forward the applicable groups and coverage after the scope change. Reality: Task closure stops the peer's Team asynchronously. A scripted lead trying to report after closure must speak after the stop (CM-6,7,10); INV-14 shows the real timing hazard during a 1.5 s CLI shutdown.

### Rework test plan (before edits): user decision 2026-12-29

Solution Designer at SR-003 reports: “Just refusing is correct. We don't have to change this behavior.” Remove the wait policy entirely. Reuse the group inventory and search from IR-001 below (no changes to TEST-CATALOG.md or test file paths). Group revision: teams/orgs and all §4 stop/status groups now have **no product change**; collaboration still owns the S19 repair. Remove the new stopping-Team assertions in root-restore-admission, restore the original admission/concurrent-winner coverage and run it. API/E2E's 5155e8e77f added a wait case, 2703508359 removed it; verify that file matches base. No new or renamed runtime symbols. No assertion requiring automatic delivery during stop should survive; no new policy to test.

Diff review for this round: `git diff --name-only 08aa8c45c2 HEAD -- ':!tickets'` empty at 2703508359. Against 93aca71e84 only three browser probes/helpers differ; against 1711665ef0 also native harness and row specs. Reverting two server owners + admission unit tests reaches only the withdrawn product coverage and type/whole-tree gates. IMP-01–02 obsolete for the current result. IMP-03–06,10–11,14,17,18 stand: the native fixture drives a controlled member lookup and individual AgentStreamHandler, not TeamRunService/Org composition; disclosure mocks, demo and SDK probe logic, localization and migration checks are independent. Refresh cheap gates (IMP-07–09,13,15–16), compare to base for zero product diff and exact retention of D-4–7, and use the fresh build of the unchanged product for both S19 stories downstream. No merge or base update.

`git diff --name-only 08aa8c45c2 21719fbc10 -- ':!tickets'` contains only the two product reversions and root-restore-admission. No change to the story, web, native-input-history or migrations. The AGY case was added and withdrawn between those commits.

| Groups | Reason | Catalog rule |
| --- | --- | --- |
| collaboration, projects, remote-collaboration, teams, antigravity-runtime | Task closure story with Team on peer B, scripted CLI; withdrawn admission and AGY changes | direct |
| run-list, app-pages, phone | row specs and two sets of browser probes | direct |
| agent-runs, autobyteus-runtime, streaming, run-history, conversation-view, app-sdks | demo helper consumer, native harness and SDK boundaries | 7 |
| migrations, others | D-8 plus shared workspace harness and project checks | always for others |

Other groups: no other runtime, prompt, tool, settings, launches or definition changes; no other display, platform, shell, file, model, network, authentication or data features; no distribution or build inputs. No required argument, status, schema, stream type or error code removed. No shared probe fixture change beyond the demo helper.

Search: listed all catalog files via `pnpm --silent test-catalog:files <all group IDs>` (including gated files), scanned each for these literals; checked production callers with rg in server src, web and test-support. Counts by file, not calls.

| Owner / names | Hits and disposition |
| --- | --- |
| TeamRunService, composeAgentOrgContainers | 17, 0. Admission, owner stop, team service and manager, remote, app and composition tests; no constructor changes. |
| restoreForInput, resolveManagedTeamRun, terminateTeamRunAsOwner | 4, 3, 2. root-restore-admission restored; team/org stream handlers, application-execution-scope, standalone-application-host-delegation, run-agent-access, team-remote-delegation, owner-and-routed-stop retain contracts. |
| not accepting materializing operations, TEAM_SEND_MESSAGE_FAILED | 1 each: root-team-run-termination and agent-team-stream-handler still test real refusals, not a required loss of the next message. |
| agentRunCollaborationChildHydration, hydrateAgentRunCollaborationChild, NATIVE_INPUT_CAPTURE_DIR | 3, 3, 1: the two UI specs and harness below only; capture only in harness. |
| mobile-demo-probe-support, mobile-team-message-row, application-chat-message-box-probe | 5 helper consumers (four demo, turn-failure-demo), 3 existing selector readers (MobileViews, mobile-shell, large-runs-load-less), no test imports box probe. |

| Case / file | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| root-restore-admission, root-team-run-termination | collaboration, teams | Still Valid | UC-001/002 | Baseline admission and root refusal remain; rerun focused cases. |
| Added stopping-Team cases only | collaboration, antigravity-runtime | Stale / Remove | withdrawn | User does not want stop → wait → deliver. Verify exact base parity of both tests. |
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
| collaboration | 159 → 159 | Still one feature: coordinating runs from admission and delegation to message delivery and closure; S19 checks this boundary. |
| run-list | 57 → 57 | Still one feature: projections, disclosure and navigation of run rows. |
| phone | 110 → 110 | Still one feature: the mobile shell, views, and same journey in its demo. |
| app-pages | 84 → 84 | Still one feature: application page behavior, including the hosted chat surface. |
| others | 59 → 59 | Catalog's cross-cutting exception: workspace harnesses under test-support and whole-tree/helper checks. This harness still crosses native, server and web; not a new product group. |
| antigravity-runtime | 63 → 63 | Still one feature: AGY runtime behavior; existing stop cases unchanged, no net edit. |

Migration coverage detail: 2435819d10 touched seven per-migration tests, three of which have since been retired by 9eca7e472a. Run all current per-migration and other migration units + boundary (IMP-18, excluding IMP-14); retain INV-20 for the unrelated schema-summary integration (no diff to that test or Prisma inputs since 1b88350f44) and leave release recording off.

## Checks Run

macOS arm64, Node 22.23.1. Exact commands, filters and dates are in `evidence/`. Vitest excerpts retain the cases/counts; raw noisy logs kept locally in /tmp/abt827-dev.v6zbug/logs (temporary, not required for reuse). No base merge. IR-001 checks below are reused as marked in the test plan; IMP-01/02 are historical only, not current requirements. Earlier gate references remain in aadffcef17.

| ID / evidence | Command or step | Commit | Code / criteria | Result / look for |
| --- | --- | --- | --- | --- |
| IMP-03-history.log | pnpm test:native-input-history | 93aca71e84 | native + web stream harness and web guard; AC-004 | Pass, 2/2; [guard:web-boundary] Passed. |
| IMP-04-row-specs.log | Web test:nuxt two named specs --run --maxWorkers=2 | 93aca71e84 | disclosure and agent rows; AC-005 | Pass 8/8. |
| IMP-05-removed.log | git grep obsolete names in web and harness | 93aca71e84 | AC-005 | Pass, “No references”. |
| IMP-06-probe-syntax.log | node --check | 08aa8c45c2 | D-6,D-7 | Pass 3 modules. |
| IMP-10-l10n.log, IMP-11-literals.log | Web guard:localization-boundary; audit:localization-literals | 08aa8c45c2 | web guards | Pass; zero unresolved findings. |
| IMP-14-migration-order.log | Server Vitest verbose app-data-migration-registry-order | 08aa8c45c2 | AC-008 | Pass 5/5, including moved/earlier/append controls. |
| IMP-17-predicates.log | Node unit evaluation of isolated probe snippets with stand-ins, input included | 08aa8c45c2 | AC-006,007 logic only | Pass: extra can't, altered quotation and blank text detected; zero rejected and one accepted; priority and 145/146 vs 147/159 checked. Not a browser run. |
| IMP-18-migration-units.log | Server Vitest remaining migration units, per-migration tests, architecture boundary | 08aa8c45c2 | AC-008 | Pass 148/148. Across IMP-14,18: 153. INV-20 at 1b88350f44 covers 7 unchanged summary integration tests. No release recording. |
| IMP-19-revert.log | git diff vs base, and vs IR-001 for retained work | 21719fbc10 | DEC-002, D-4–7 | Pass. “Zero product source differences”, four withdrawn files identical to f547dadce7, D-4–7 identical to 08aa8c45c2; 8 net test/support paths. |
| IMP-20-admission.log | Server Vitest restored admission + root termination | 21719fbc10 | UC-001/002 | Pass 14/14, 6 in original admission file. |
| IMP-21-server-types.log, IMP-22-web-types.log | pnpm typecheck per package | 21719fbc10 | server src + tests, Nuxt, Electron, scripts, cross-package | Both PASS. 0 production errors; test baselines unchanged (712 in 242 server files, 84 in 34 web files). |
| IMP-23-catalog.log | pnpm check:test-catalog | 21719fbc10 | catalog | Pass: 3763 test files in 80 groups. |
| IMP-24-licensing.log, IMP-25-hygiene.log | python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | 21719fbc10 | repo gates | Pass: 10168 and 134503 tracked files scanned. |
| IMP-26-cycles.log | pnpm check:module-cycles --ticket | 21719fbc10 | origin/personal and base f547dadce7 | Pass, exit 0: 0 new pairs, “review: no finding”. Temporarily moved only the designer's untracked web test-results outside, then restored it, as for IMP-13. |

## Downstream Coverage / API and E2E Still Required

Direct to API/E2E. No pending implementation checks or builds. Run checks in a clean environment via `probes/check.sh`, one heavy run at a time; leave generated outputs out of commits. Broader executable validation, including applicable `others` checks, belongs to API/E2E.

1. AC-003: rebuild server first (`pnpm -C autobyteus-server-ts test:integration:prepare` includes the server build). Run story §5.1 on the **unchanged product** with the scripted fixture and with the slow CLI. Follow INV-10/14 commands with fresh evidence directories, RUN_AGY_FAILURE_E2E=1 and absolute ANTIGRAVITY_CLI_COMMAND paths to server tests/fixtures/agy-failure-cli.mjs and ticket probes/slow-stop-agy.sh respectively. S19 must yield TASK_AGENT_RESOURCE_CLOSED for the report after closure; both runs through S27, no new known difference. INV-14 is the pre-fix failure. No tests for a wait-and-deliver policy.
2. AC-006: `pnpm -C autobyteus-web build:mobile-web --demo`, then `pnpm -C autobyteus-web test:e2e:mobile-demo` (four probes, all three sizes). Protect the existing untracked test-results before running. Plant extra “can't”, blank page and no runs with messages separately; verify actual findings and remove plantings. Include the turn-failure-demo helper consumer as relevant.
3. AC-007: default application-chat-message-box (97 cases) and explicit old Chromium 145 path with version diagnostic. Reuse API/E2E's own valid evidence where unchanged; no probe or SDK changes since IR-001.
4. AC-004/005/008: reuse implementation results above. No merge or release performed. The user decision is settled; the prior hold is lifted.
