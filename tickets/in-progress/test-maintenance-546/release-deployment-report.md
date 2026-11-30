# Delivery / Release / Deployment Report — test-maintenance-546 (autobyteus-546), Round A

Status: **Blocked at the integrated-state rerun (routed to `/implementation_engineer`, Local Fix)** — after merging the latest base (autobyteus-674) the A15 probe `github-skill-sources-probe.mjs` fails its WEB-CHAT-A case in 2 of 4 runs, where the pre-merge commit passed 6 of 6. Everything else reran green. The ticket is **not** archived, merged or pushed; the cause and the fix recipe are in "Escalation / Reroute".

## Release / Publication / Deployment Scope

Finalize Round A on `origin/personal`, without a release. API/E2E's handoff says "release only on the founder's word"; no document of the ticket and no message asks for a release, and `RELEASE.md` makes none the default. Round A changes no product source, so there is nothing to ship; the one asset change is the iOS app's icon catalog (four iPad @1x slots iOS 17 never uses). Rounds B and C are separate deliveries (DEC-001).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, read from the merged tree (`origin/personal` `a6fbab07eb`; the ticket never changed it). Not created by this delivery.
- Deviations from the guide and why: `None`.
- Proposed guide fixes, and whether the user agreed: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: `docs-sync-report.md` is current.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `0fdf69b620`
- Latest tracked remote base reference checked: `origin/personal` `a6fbab07eb` (`git fetch origin personal --tags`, 2026-11-30, at the start of delivery; checked again before the merge and before each push)
- Base advanced since bootstrap or previous refresh: `Yes` (9 commits: autobyteus-674, the person's own picture; 37 non-ticket files)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the tree held only untracked build output; every ticket document was committed)
- Integration method: `Merge` (`git merge --no-ff origin/personal` → `2da617c87d`, no conflict; the one file both sides changed is `autobyteus-web/tests/e2e/mobile-shell-probe.mjs`, merged cleanly)
- Integration result: `Completed`
- Post-integration executable checks rerun: `Yes` (the plan and the results are below)
- Post-integration verification result: `Blocked` (one probe, `github-skill-sources-probe.mjs` WEB-CHAT-A, fails intermittently on the merged state; everything else passed, with the known L-010 failure excepted as SR-003 says)
- No-rerun rationale (only if no new base commits were integrated): N/A
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`
- Blocker (if applicable): WEB-CHAT-A of `autobyteus-web/tests/e2e/github-skill-sources-probe.mjs`, below

### Rerun plan (TESTING.md, "Rerun by impact")

- Validated commit: `5a208d8701` (API/E2E, API-REV-001). Changed since, outside `tickets/`: `git diff --name-only 5a208d8701 HEAD` = **37 files, all autobyteus-674**: `person-profile` server code and GraphQL schema (4 `src` files, 4 tests), the web's settings page, profile store and queries, `PersonAvatar`, `UserMessage`, `AgentConversationFeed`, `AgentEventMonitor`, `EventMonitorLatestRow`, the demo's operation lists, localization, and the phone case module `mobile-person-avatar-cases.mjs` with its entry in `mobile-shell-probe.mjs`.
- **No shared foundation changed** (step 4): no `package.json` or lockfile, no database schema or migration, no `autobyteus-ts`, no contract package, no test harness, fixture or build configuration.
- Step 5 (after a merge): both typechecks, and a rebuild of the server `dist/` (the built-server E2E uses it).

| Case (API/E2E's id) | Mark | Reason | Result on `2da617c87d` |
| --- | --- | --- | --- |
| both typechecks, server build | Rerun (step 5) | after any merge | server: production 0, tests 972 in 299 files (baseline 972 in 299), PASS; web: production 0, tests 85 in 35 files (baseline 85 in 35), PASS; server `build` exit 0, bootstrap smoke passed (`rerun-typechecks-and-build.txt`) |
| API-02 phone case-ID guard | Rerun | the merge changed `mobile-shell-probe.mjs` and added a case module the guard's fourth test reads | `Tests 4 passed (4)` (`rerun-API-02-case-ids.log`); no duplicate with 674's `MSP-124` |
| API-01 server E2E (20 files): request-origin, open-task-tree, `delegated-runs-own-runs-startup`, restart-reminder built server | Rerun (4 of 20) | every one boots a whole server on the merged GraphQL schema and person-profile code; these are the suites the ticket changed most, and the built-server suite runs the rebuilt `dist/` | `Test Files 4 passed (4)`, `Tests 25 passed | 4 skipped (29)` (the skips are the same gated cases as before) (`rerun-API-01-server-e2e.log`) |
| API-01 the other 16 files; API-01b (watcher, `package-auto-refresh`, studio contract, three per-migration units) | Still valid | no migration file, fixture or test file they exercise changed (the merge's server changes are the person-profile service and schema, which these do not drive) | — |
| API-03 iOS icon set | Still valid | no icon file, `ios-icon` script or iOS file changed | — |
| API-R1 large-hub probe | Rerun | 674 changed the conversation components; the probe asserts the set of GraphQL operations a page makes, so a new request would show | seeded 12 Teams + 40 unrelated on the merged build: S-API, S-001..S-003, S-ROWS, L-001..L-004, L-008, L-009 Pass; **L-010 Fail with the known counts** (`GetTeamMemberRunProjection` 2, `GetTeamMemberFileChanges` 2; projection 2,372,913 bytes) and no other operation; then L-011, L-005, L-006, L-012, L-007 Pass; no process or data root left (`rerun-API-R1-large-hub-merged.log`) |
| API-R1 default-collapse probe | Rerun | the probe messages a copy on its Team stream, which renders the changed conversation components | `result: Pass`, 7 cases: B-001, P-001, B-002, B-003, B-004, B-006, B-005 (`rerun-API-R1-default-collapse-merged.log`) |
| API-R1 file-preview probe | **Not rerun** (marked Rerun by the rule) | it needs the packaged desktop app of the worktree (`isolated-app start --build`); N-001..N-009 fail by design until Round B rebuilds the journey (SR-003), so a rerun decides nothing about Round A; the three Round A repairs it claims (the fixture loads, the Org's tree rows are answered, a forced stop leaves no instance) do not use the components 674 changed | residual risk, stated below; Round B runs this probe on the merged base |
| API-R1 SIR-002 | Rerun | it starts runs from the composer in a browser, so it renders the conversation components 674 changed (its assertions are on data folders) | `SIR-002 Pass` (`rerun-API-R1-sir-002-merged.log`) |
| API-R1 IP-03 (internal-agents probe), RSW-01 (runtime-switch probe) | Rerun | browser probes on the merged web app | IP-01..IP-05 Pass; `RSW-01 Pass` (`rerun-API-R1-a15-browser-probes-merged.log`) |
| API-R1 WEB-002 (github-skill-sources probe, 8 cases) | Rerun | browser probe; it also chats | **Intermittent failure of WEB-CHAT-A**: pass, fail, fail, pass in four runs; the pre-merge commit passed 8 of 8 cases in 6 of 6 runs; with a 6 s settle wait the merged build passed 6 of 6 (`rerun-API-R1-github-skill-sources-WEB-CHAT-A-race.txt`, `rerun-API-R1-a15-browser-probes-merged.log`) |
| API-R2 screenshot spec; API-04 diff review | Still valid | no file changed | — |

## Verification

- Evidence judged: `Insufficient` on the integrated state for AC-006 (the other seven criteria: `Sufficient`)
- Evidence relied on: `api-e2e-execution-coverage-report.md` (Acceptance-Criteria Proof, Cases, final confidence 95.0 %), `implementation-handoff.md` (A1..A15), the files below opened by delivery, and the integrated-state reruns above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-R3: `investigation-notes.md`, `evidence/SD-verify/` | the verification table: nine items proven already fixed, each with its proof log | Proven |
| AC-002 | API-01 (`API-01-server/e2e.log`), API-01b (`unit-integration.log`); delivery rerun | request-origin `(11 tests)`, open-task-tree `(3 tests)`, the restart-reminder built-server file `(12 tests | 4 skipped)` (RR-11 and the live reminder cases skip on their gates); the same four suites pass again on the merged build (25 passed, 4 skipped); request-origin 11/11 also from a shell with 29 `AUTOBYTEUS_*` variables | Proven (RR-11 skipped with its recorded reason: needs a pre-526 build) |
| AC-003 | API-01, API-04 | `standalone-unreadable-tree-containment (2 tests)` and OT-2 exclude `memory/episodic/`; the rule is in `TESTING.md` (checked by delivery) | Proven |
| AC-004 | API-01b; API-R2 | 6 files, 75 tests (watcher unit, `package-auto-refresh`, studio contract, three migration units); the labels and the uid-0 skip are in the diff | Proven (the uid-0 skips were not run as root: no root run) |
| AC-005 | API-03 (`API-03-ios-icons.log`), IMP-A8 | `all 14 slots match the logo (on #1E3A8A)`, `iOS release contract checks passed.`, actool warnings/errors `0`; the AGY fixture lists the eight registry names (control: the old one gave 1 `AGY_CAPSULE_TOOL_NOT_IN_REGISTRY`, the new 0) | Proven |
| AC-006 | API-R1 (`IMP-A12-*`, `IMP-A13`, `IMP-A14`, `IMP-A15`); delivery reruns on the merged build | default-collapse 7/7, large-hub all but L-010 (same counts), SIR-002 Pass, IP-03 and RSW-01 Pass; file-preview `running after: []` after a forced stop (not rerun); **WEB-002 passes only intermittently on the merged build** (WEB-CHAT-A, below) | **Not Proven on the integrated state** until the probe is fixed (the known L-010 and N-001..N-009 are owned by Rounds C and B, SR-003) |
| AC-007 | API-01 | all 15 files of `tests/e2e/app-data-migrations/` pass, among them the six fixture users the implementation had not run | Proven |
| AC-008 | API-02; delivery rerun | the guard refuses a planted duplicate of each ID form; 4/4, again on the merged tree | Proven |

- More evidence requested (from whom, what, result): the fix of the probe's WEB-CHAT-A race from `/implementation_engineer`, then API/E2E's re-validation of A15 on the merged state (this delivery's message below)
- User check needed: `No`
- User check reference, when needed: N/A
- Re-verification after later re-integration: `Pending`: `origin/personal` was `a6fbab07eb` at the last fetch (2026-11-30, 10:05 CET); delivery fetches again, merges any newer base and reruns by impact when the fix returns.

## Release Decision

- Decision: `No release`
- Decided by: the release guide's default (none), and API/E2E's handoff ("release only on the founder's word"); no release was asked for.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated` (by the ticket: `TESTING.md`; delivery found nothing further to change)
- Docs updated: `TESTING.md` (three rules: the phone case-ID form, the file-event helper names, the derived episodic catalog)
- No-impact rationale (if applicable): N/A

## Ticket State Transition

- Ticket moved to `tickets/done/test-maintenance-546`: `No` (Blocked; it stays in `tickets/in-progress/test-maintenance-546/`). When Round A is finalized it moves to `done`; **Rounds B and C continue the same Project Task**, so the Solution Designer then opens each in its own folder (as autobyteus-516's Stage 1 and the follow-on 657 did) or moves the folder back with `git mv` on the Round B branch.
- Archived ticket path: N/A (not archived)

## Version / Tag / Release Commit

- Not applicable: no release, no version bump, no tag.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `None`
- Archived release notes artifact used for release/publication: `Not used` (no release)
- Release notes status: `Not required`: the round changes no behavior a user can see (tests, probes, fixtures and `TESTING.md`; the iOS icon catalog lost four iPad slots iOS 17 does not use, and the icon checks pass on the remaining 14).

## Repository Finalization

- Bootstrap context source: the Solution Designer's bootstrap (`codex/test-maintenance-546` in a dedicated worktree, finalization target `origin/personal`) and `RELEASE.md` (Finalization Target)
- Ticket branch: `codex/test-maintenance-546` (local only; no remote branch)
- Ticket branch commit result: `Completed` for the base merge (`2da617c87d`) and this delivery's documents and evidence (the commit that follows this report); no archive commit
- Ticket branch push result: `Not applicable` (ticket branches are not pushed)
- Finalization target remote / branch: `origin` / `personal`
- Target advanced after verification / acceptance: `Yes` (autobyteus-674, merged into the ticket branch at the start of delivery); no newer commit at the last fetch
- Delivery-owned edits protected before re-integration: `Completed` (committed on the ticket branch)
- Re-integration before final merge result: `Pending` (after the fix)
- Target branch update result / merge into target result / push target branch result: `Not started` (Blocked: nothing was merged into `personal` or pushed)
- User's checkout of the target branch (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): `Not updated` (nothing was finalized; it stays at its own commit)
- Repository finalization status: `Blocked`
- Blocker (if applicable): the integrated-state probe failure below

## Release / Publication / Deployment

- Applicable: `No` (no release; see Release Decision). Release/publication/deployment result: `Not required`.

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546` (kept: the ticket continues)
- Worktree / local branch / remote branch cleanup: `Not required` yet (Blocked)
- Delivery's own temporary files and the temporary pre-merge worktree: removed. The 81 `/tmp/t546-*` entries (22 folders, 59 files, 18.5 MB, all this user's, none in use) are the implementation stage's probe outputs and logs; delivery left them because the implementation engineer is about to resume.

## Escalation / Reroute

- Classification: **`Local Fix`** (a race in a probe, which is test code in this ticket's scope, A15; not a product defect shown by this evidence, and not a design or requirement matter)
- Recommended recipient: `/implementation_engineer` (then API/E2E re-validates A15 on the merged state, then delivery resumes; the `get_handoff_rules` rule: a code or packaging Local Fix that must be corrected before finalization can continue)
- Why final handoff could not complete: after merging the latest base the integrated-state rerun found `WEB-CHAT-A` of `autobyteus-web/tests/e2e/github-skill-sources-probe.mjs` (WEB-002) failing intermittently; Round A's own goal is that its probes pass on the base.
- **What failed:** the case opens `/chat`, clicks `chat-model-trigger`, `chat-runtime-codex_app_server`, then `chat-model-option-skill-fixture-model` (`probe:133-136`). In the failing runs the click times out with `element was detached from the DOM, retrying`.
- **Cause (Rule 9):** the probe does not wait for the runtimes' model catalogs to load before it opens the model menu. The runtimes' `GetProviderModelCatalogSnapshots` answers arrive in a different order each run, and the runtime list re-renders as each one does; the page text at failure shows the menu with the wrong runtime expanded (DeepSeek Harness in one run, Grok Build in the other) and the fixture model's option gone.
- **Why it shows now:** autobyteus-674 (the person's own picture, merged from `origin/personal`) changes the chat page's first render and its requests, which shifts the timing of the catalogs against the probe's click. The probe itself did not change.
- **Evidence:** pre-merge `5a208d8701`: 6 of 6 runs pass all 8 cases. Merged `2da617c87d`: 2 of 4 fail at WEB-CHAT-A (one at load ~26, so the load alone does not explain it). Merged plus a throwaway 6 s wait after the chat page loads: 6 of 6 pass, one of them at load 103 (`evidence/delivery/rerun-API-R1-github-skill-sources-WEB-CHAT-A-race.txt`).
- **Fix recipe (the implementation engineer decides):** replace the click-through-a-moving-list with a wait for a condition: before `chat-model-trigger`, wait until the runtimes' catalogs have loaded (for example, until the five `GetProviderModelCatalogSnapshots` answers, or the runtime rows' counts, have settled), then click. Do **not** add a fixed sleep and do not loosen an assertion. Check the other probes that open the model menu right after loading `/chat` for the same pattern (the same page change can affect them), run the probe at least six times on the merged state (it must pass 6 of 6, at low and at high load), and have API/E2E re-validate A15.
- A product angle, for the Solution Designer only if the fix shows it: a real user who opens the model menu while the runtimes are still loading could also see the list re-render under the pointer. That is not shown here and is not part of this fix.

## Deployment Steps

- None (this repository deploys no hosted service; no release).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none needed (`Not Affected`: tests, probes, fixtures and an icon catalog).
- Delivery action required: `None`.

## Verification Checks

- Delivery's own reruns on `2da617c87d`: both typechecks, the server build, the guard spec, four server E2E suites, the large-hub, default-collapse, SIR-002, internal-agents and runtime-switch probes (all passing, L-010 as known), and the github-skill-sources probe (intermittent failure, above). The files are in `evidence/delivery/`.

## Rollback Criteria

- Nothing was finalized, so nothing is rolled back; the ticket branch is local.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `No` (AC-006 on the integrated state)
- Repository finalization complete: `No`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `No` (the ticket continues)
- Unresolved blocker: the WEB-CHAT-A race above
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No`
- Terminal message/reference: the routing message to `/implementation_engineer` (see `delivery-revision-record.md` DR-001)
