# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative. This record only locates the delta and why it was made.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `architecture_reviewer` / design-review-report.md / ARCH-REV-002 | `N/A` (AR-006, AR-007 noted to fix in passing; AR-008 from ARCH-REV-003) | `Initial Baseline` | `SR-005`, `SR-006`, `ARCH-REV-002`, `ARCH-REV-003` | Implemented with `origin/personal` merged; ready for code review |
| IR-002 | `code_reviewer` / code-review-report.md / round 1 (CRR-001) | `CR-001`, `CR-002` | `Local Fix` | `SR-005`, `SR-006`, `ARCH-REV-003`, `CRR-001` | Both fixed; one open finding for a decision; ready for source review |

## Revision Entries

### IR-001 — Updated instructions reach the agents without a restart of AutoByteus

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, pass at ARCH-REV-002; while the work was open, the design changed (SR-006, skill folders) and passed again at ARCH-REV-003, and the baseline includes it
- Triggering finding IDs: `N/A` for the baseline. AR-006 (two Dependency Rules rows) is fixed here. AR-007 (wording of UC-010) belongs to the Solution Designer and is resolved upstream. AR-008 (the second pass of DS-004 must not undo a Stop) is fixed here
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed, `origin/personal` (`5712e96675`) merged, implementation checks passing; ready for code review
- Related solution revision IDs: `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-002`, `ARCH-REV-003`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: first implementation of the approved design
- Approved behavior or requirement IDs affected: REQ-001 to REQ-007, AC-001 to AC-007; UC-001 to UC-014 as traced in the handoff
- Implementation delta, in the design's Change Sequence:
  1. A team member's execution context is built at each start; the builder's cache and the handle's one-time construction are removed (DS-001).
  2. A team binding records former member runs; one `bindingRunIds` for every owner of "the binding's runs".
  3. Team runs report their members (`MEMBERS`); the run observer stores them; an application's team follows its definition; a live page's events are named from the event's member.
  4. A file Update, Reinstall or Reload first stops a running application with Stop's own steps; the file-replace window says so when the application runs.
  5. A returned application's open conversations at rest are ended and brought back on the new version (DS-004): all are ended before the first is brought back, so no old run holds a moved skill's folder (UC-014), and one the user stopped in between stays stopped (AR-008).
  6. Docs and glossary.
  - Beyond the sequence: both hosts add the team-change notice source to application runs, so REQ-004's "the remaining agents are told" holds.
- Base merge before the first handoff (asked for by `solution_designer`; the design did not change):
  - `MEMBERS` moved to where autobyteus-97 put the lifecycle report: `ObservedRunLifecycle.members()`, called by `team-run-lifecycle-observer.ts` before `attached()` and on each membership event
  - Added proof that a second `ATTACHED` keeps the binding's members and former members, and that a member removed while it works leaves the reporter's running set when its own turn ends
  - `member-team-context-builder.ts`: the ticket's fresh read and the base's per-call team tool names together
  - Design case renumbered 80 → 84; two of the base's own test files (a helper and a lifecycle test) updated for the reporter's root and event types
- Changed files or areas:
  - Server source: `agent-collaboration/execution/backends`, `agent-execution/services`, `agent-team-execution/{local,membership,services}`, `application-agent-streaming`, `application-orchestration/{domain,services}`, `application-packages`, `application-platform/{runtime,execution}`, `compositions`, `standalone-application-host`, `runtime-management/domain`
  - Web: `components/applications/ApplicationInstallDialog.vue`, `localization/messages/{en,zh-CN}/applicationsPage.ts`
  - Tests: server unit, integration and built-server e2e; web component spec; listing probe (P08)
  - Docs: `GLOSSARY.md`, `docs/custom-application-development.md`, eight server docs, the design spec's Dependency Rules (AR-006) and two sentences on the second pass (AR-008)
- Deviations from the design (details in the handoff): a refused package replacement discards its staged folder; the window's new sentence is its own paragraph; a quiet run whose end is not accepted and whose Stop then throws is observed again; application runs get the team-change notice
- Local validation and result: Pass, IMP-01 to IMP-12 (the handoff's Checks Run); implementation commit `36ceaaeef3`, merge commit `305b61e3f5`
- Next recipient or routing: `/code_reviewer` (Medium / High)
- Remaining limitations or risks: see the handoff's Known Risks and Downstream Coverage Hints

### IR-002 — A member finishing its turn after a team edit keeps its tools and is reached by the team Stop

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md`, source review round 1 (CRR-001); proof `evidence/code-review/CRR-001-leaving-member-probe.log`
- Triggering finding IDs: `CR-001` (after a swap the old member lost its application's tools), `CR-002` (the page's Stop for a whole team missed a member finishing its turn)
- Classification: `Local Fix`. Task size `Medium` and architecture risk `High` are unchanged
- Prior authoritative result: `Fail` (CRR-001)
- Current authoritative result: CR-001 and CR-002 fixed, implementation checks passing; one open finding of the same kind for a decision (below); ready for source review
- Related solution revision IDs: `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this implementation revision is recorded: source review rework
- Approved behavior or requirement IDs affected: REQ-004, AC-004, UC-005
- Implementation delta:
  - `application-run-ownership-service.ts`: the comparison of the caller with the binding's member at its address is removed; `requireLiveTeamMember` decides (CR-001)
  - `application-execution-scope.ts` and its contract: new `interruptTeam`, every member at work as the live Team run lists them (members, and former members marked `leaving`); the scope's one reach into a run's tree is now `rootTeamOf` (CR-002)
  - `application-orchestration-host-service.ts` `interruptRun`: without a member address it calls `interruptTeam`; a named member is one interrupt, and a removed member's address is still refused (CR-002)
  - Tests: new `application-team-member-leaving.integration.test.ts`; shared fakes moved to `tests/fixtures/driven-team-run-fixtures.ts` and `tests/helpers/application-execution-scope-harness.ts`; the three existing unit files that stated the old shape updated
  - Docs: `agent_team_execution.md` (Leaving), `application_orchestration.md` (Interrupt, the gateway's check)
  - Handoff correction asked by the review: `configured-agent-execution-handle.ts` grew from 499 to 500 non-empty lines
- Local validation and result: Pass, IMP-13 to IMP-17 (IMP-13 fails on the source before the fix); commit `1b9945bfa5`
- Next recipient or routing: `/code_reviewer` (Medium / High)
- Remaining limitations or risks: Brief Studio refuses the late artifact of a member that left (handoff, Open Finding; IMP-17), not fixed because it needs a contract or application-state decision. No built-server test drives a whole-team Stop of an application's team. `origin/personal` (`0398aec419` or newer) is still to be merged

