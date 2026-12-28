# Implementation Handoff

autobyteus-86. Branch `codex/autobyteus-86-app-agent-model-change`, worktree
`/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-86-app-agent-model-change`.
Base `origin/personal` `8fe116875f`. Product change `f92a00678c`, probe and follow-up `d80dab3b7e`, evidence `0b239c162c`,
this handoff in the commit after it.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review not selected (Small, Low); Solution
  Designer handed the design straight to implementation.
- Requirements doc: `requirements-doc.md` (SR-001)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001)
- Design spec (required on every route): `design-spec.md` (SR-001)
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, `probes/configure-existing-conversation.mjs`,
  `evidence/reproduction/`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence, when applicable: `N/A`

All paths without a directory are in `tickets/in-progress/app-agent-model-change-86/`.

## Current Implementation Summary

An application's Configure now always shows one sentence above its agents and teams: on the application page, in the
entered application's panel and on the phone, in English and Simplified Chinese (the texts of REQ-001 and REQ-002). The
note "Changes apply to <app>'s new work…" no longer shows for an agent or team change; it still shows by Save when the
application's own Settings fields changed while it runs. Nothing that is saved or run changes.

- Computer: a `<p>` in `application-agents-section`, after the cannot-run notice and before the first agent or team. The
  note in each slot's Save row is gone.
- Phone: the same catalog text before the slot sections, when there is at least one. The Save bar's note now needs
  `setup.configuration.dirty`.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the product change is two component templates and one new text in two
  languages (`git diff e34cf66aa9 f92a00678c`). No server, SDK, API, stored data, store or composable changed.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed: the sentence on the computer, before, during and after a change | `ApplicationLaunchSetupPanel.vue`, `application-agents-section` | Done. Shown once, unmoved through untouched, changed, saving, refused and saved (IMP-03, IMP-04) |
| UC-002 | Changed: the same on the phone; the Save bar's note only for Settings | `MobileApplicationConfigure.vue` | Done (IMP-03, IMP-07) |
| UC-003 | Preserved: a changed Settings field while running shows the note by its Save | `ApplicationConfigurationSection.vue` (unchanged), still fed by `runningNote`; phone Save bar | Holds (IMP-03, IMP-07) |
| UC-004 | Preserved: an existing conversation keeps its model | No file on the path touched | Holds (IMP-04, C3) |
| UC-005 | Preserved: the user can switch a conversation's model in its chat | No file on the path touched | Holds (IMP-04, C4) |
| UC-006 | Preserved: a new conversation starts on Configure's model | No file on the path touched | Holds (IMP-04, C5) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-web/`.

- `components/applications/ApplicationLaunchSetupPanel.vue`
- `components/mobile/applications/MobileApplicationConfigure.vue`
- `localization/messages/{en,zh-CN}/applications.ts`, key
  `applications.components.applications.ApplicationLaunchSetupPanel.newConversationsNote`
- `components/applications/__tests__/ApplicationLaunchSetupPanel.newConversationsNote.spec.ts` (new), `…notRunnable.spec.ts`
- `components/mobile/applications/__tests__/MobileApplicationConfigure.spec.ts`
- `test-support/applicationSetupFixtures.ts` (a Chinese translator, `tZh`, beside `tEn`)
- `docs/applications.md`
- `tickets/…/probes/configure-existing-conversation.mjs`

## Important Assumptions

- "No agent or team" (REQ-004) is the panel's and the phone's existing condition for drawing those parts. No new rule.

## Known Risks

- On a 360 px phone the sentence takes four lines in English. It does not scroll sideways (IMP-07).
- **Seen while testing, outside this ticket, not filed.** With a scripted CLI that replies at once, the application chat
  can stay on "Working": the turn completes before the input is accepted, and the SDK chat's `sendText`
  (`autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts`) then sets `working = true`. It stalled the unchanged
  probe on the base. I did not file it: I saw it only with an instant scripted reply, and did not look for a real runtime
  that finishes a turn that fast. Evidence: `evidence/IMP-02-stall-frame-order.log`. The probe now delays the scripted
  result line by 700 ms.
- Deviation from the design's file list: the desktop tests are in a new spec file, not in
  `ApplicationLaunchSetupPanel.spec.ts`. The older specs stub the catalog with keys; these assert the approved texts.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (misleading text)
- Reviewed root-cause classification: `Local Implementation Defect`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: one catalog text drawn by the two existing templates.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (the slot row's note and its comment)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed
  upstream when needed: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (189 and 232 non-empty lines)
- Notes: `applications.fullMode.changesApplyNote` is still used, for Settings.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: `design-spec.md`, Persisted Data / State Transition Decision
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: `N/A`
- Migration implementation and focused checks, only when `Migration Required`: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- `TESTING.md` commands worked as written. No dependency changed and no git configuration was changed.
- The phone bundle needed `autobyteus-application-frontend-sdk/dist/`, so I built that package. I remove that folder
  before handing off. The other two untracked `*/dist/` folders were there before; none is committed.
- Every run used `env -i` with a scratch HOME and test-owned instances. The user's running AutoByteus was not touched. No
  provider key was used.

## Test Impact Plan

Written before any source change, from `TEST-CATALOG.md`. One row was added during the work: the fixtures file.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-pages` | `ApplicationLaunchSetupPanel.vue` is Configure on the application page and in the entered application | 3 (a shown note is replaced) |
| `phone` | `MobileApplicationConfigure.vue` changes what the phone shows | 3 |
| `web-shell` | The catalogs under `autobyteus-web/localization/` gain a key | — |
| `app-config` | The change is on the screen where an application's launch settings are set | — |
| `others` | Every ticket | — |

Unaffected areas:

- No server, SDK, contract, store, composable or stored-data change: every server group, `app-runtime`, `app-sdks`, the
  runtime groups, and the other web feature groups.

Search: names the change removes, narrows or adds, over `*.spec.*`, `*.test.*`, `*.mjs`.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `changesApplyNote`, `runningNote`, `application-running-changes-note`, `mobile-application-configure-running-note`, "new work" | `grep -rE` over `autobyteus-web` | Only `MobileApplicationConfigure.spec.ts` (two assertions, both with changed Settings) |
| `ApplicationLaunchSetupPanel`, `MobileApplicationConfigure`, their section and slot test IDs | `grep -rE` over the repository's tests | The panel's three specs; `ApplicationShell`, `ApplicationFullModeHost`, `MobileApplicationHost` specs (stub the component); `application-full-mode-probe.mjs`, `application-required-extensions-probe.mjs`, phone cases 72, 781, 789 (none reads the removed note) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `components/applications/__tests__/ApplicationLaunchSetupPanel.newConversationsNote.spec.ts` | `app-pages` | Add | AC-001, AC-002, AC-003, AC-005, AC-006 | Nothing covered the desktop note; this needs the real English catalog |
| `components/applications/__tests__/ApplicationLaunchSetupPanel{,.configuration}.spec.ts` | `app-pages` | Still Valid | preserved Save and gate | Neither reads the removed note or the section's children |
| `components/applications/__tests__/ApplicationLaunchSetupPanel.notRunnable.spec.ts` | `app-pages` | Needs Update | AC-001 | It pinned the section's children as notice then first agent; the sentence now sits between them |
| `components/mobile/applications/__tests__/MobileApplicationConfigure.spec.ts` | `phone` | Needs Update | AC-004, AC-006 | The note now needs a changed Settings field; two tests added |
| `localization/messages/__tests__/*` | `web-shell` | Still Valid | AC-005 | They read the whole catalog |
| The 15 spec files that import `test-support/applicationSetupFixtures.ts` (directly or through `applicationsPageTexts.ts`) | several | Still Valid | — | The fixtures only gain an export |
| Browser probes and phone cases found above | `app-pages`, `app-config`, `phone` | Still Valid | preserved | No assertion on the removed note |

- Selected to run: IMP-01 to IMP-07, IMP-10, IMP-11.

## Checks Run

Environment for every row: Linux 7.0.0-48, Node v22.23.2, `env -i` with a scratch HOME, test-owned instances, invented
data, 2026-12-25. Evidence files are in `evidence/`; local paths in them are replaced. They are excerpts; the full logs
are outside the repository in `/home/ryan-ai/hdd_drive/autobyteus_org/scratch-86-impl/logs/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | The new and updated specs on unchanged source | `e34cf66aa9` + specs | the two components | AC-001..AC-006 | Fail, as expected | `IMP-01-red-specs.log` | `Tests  6 failed \| 35 passed (41)` |
| IMP-02 | The extended probe on the unchanged app | `e34cf66aa9` + probe | Configure, application chat | AC-001..AC-007 | Fail, as expected (the sentence checks only) | `IMP-02-probe-base.log`, `IMP-02-stall-frame-order.log` | `checks: 4 passed, 7 failed` |
| IMP-03 | Web specs of `app-pages`, `phone`, `web-shell`, `app-config`, `others`; then the 15 users of the fixtures | content of `f92a00678c` (run 1 before the Chinese translator moved) | web app | AC-001..AC-006 | Pass | `IMP-03-web-specs.log` | `1490 passed (1490)`, `137 passed (137)`, `31 passed (31)` |
| IMP-04 | The probe after the change | content of `f92a00678c` | page, panel, chat, conversations | AC-001, AC-002, AC-005, AC-007 | Pass | `IMP-04-probe-after.log`, `IMP-04-page.png`, `IMP-04-panel-before-save.png`, `IMP-04-panel-after-save.png`, `IMP-04-page-zh.png` | `checks: 11 passed, 0 failed` |
| IMP-05 | `test:e2e:application-setup-without-default-runtime` | content of `f92a00678c` | application page, cannot-run notice, Save | AC-001, preserved setup | Pass | `IMP-05-setup-probe.log`, `IMP-05-cannot-run.png` | `Pass:`; the sentence between the notice and the first team |
| IMP-06 | `build:mobile-web`, then phone cases MSP-781-3, MSP-789-1, MSP-789-2 | content of `f92a00678c` | phone Configure | preserved | Pass | `IMP-06-phone-cases.log` | `mobile-shell probe: Pass` |
| IMP-07 | MSP-789-2 with a temporary block for six phone states (not committed) | content of `f92a00678c` | phone Configure | AC-004, AC-005 | Pass | `IMP-07-phone-states.log`, `IMP-07-phone-agent-changed.png`, `IMP-07-phone-setting-changed.png`, `IMP-07-phone-chinese-360.png` | `"count":1` in all six; `"runningNote"` set only in state 3 |
| IMP-08 | Web and server typechecks | content of `f92a00678c` | whole repository | — | Pass | `IMP-08-typechecks.log` | `production errors: 0`; test-file errors at baseline (84, 760) |
| IMP-09 | Web and localization guards, literal audit, licensing, artifact hygiene, `check:test-catalog` | content of `f92a00678c` | whole repository | — | Pass | `IMP-09-repository-checks.log` | The localization guard first failed on my spec's direct catalog import; fixed, then `Passed` |
| IMP-10 | `others`: server (38 files), `autobyteus-ts` (2), script tests (8) | content of `f92a00678c` | architecture rules, helpers, tooling | — | Pass | `IMP-10-others-group.log` | `186 passed`, `4 passed`, `# pass 116` |
| IMP-11 | `pnpm test:conversation-order`; `pnpm test:native-input-history` | content of `f92a00678c` (server, core and harness files identical to base) | conversation history harnesses | — | Fail, known | `IMP-11-harnesses.log` | `8 failed \| 77 passed (85)`; `Failed to resolve import` |
| IMP-12 | `pnpm check:module-cycles --ticket` | `d80dab3b7e` | import graph | — | Pass | `IMP-12-module-cycles.log` | `no new reciprocal folder pair (exit 0)` |
| IMP-13 | `scripts/check_secrets.sh` and the artifact hygiene check over the committed branch | `0b239c162c` | the branch's commits | — | Pass | this row | `secret gate: PASS (no secrets found)`, 4 commits |

- IMP-11's two failures are older than this ticket and already filed and sent, so I added no row for them:
  `history-frames-writers` (8 cases, `ZodError`; autobyteus-953 FU-004 and autobyteus-69 FU-004) and
  `native-input-history` (does not load; autobyteus-823 FU-001, Task autobyteus-827). This branch changes nothing under
  `autobyteus-server-ts/`, `autobyteus-ts/` or `test-support/`.

- Base merged this round: `No`. `origin/personal` was at `1dd12584ed` (94 commits past the base) when I finished. A test
  merge (`git merge-tree`) was clean, and none of those commits changes an application or localization file of the web app.

- Not run, and why (left to API/E2E, gated, needs a live system):
  - Electron main tests and a desktop instance: only the renderer changed.
  - A real provider, and two different runtimes: the probe uses one scripted CLI with two test models.
  - Server tests of the picked groups and server E2E: no server file changed.
  - `autobyteus-web/tests/e2e/others/native-video-node.mjs`: a node host for the phone apps' video tests, with nothing to
    assert by itself.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Configure on the application page, in the entered application's panel, and on the phone.
- Approved UI/UX, interaction, requirement, or design references: REQ-001..REQ-004; `design-spec.md`, Concrete Examples.
  No behavior-defining supplement.
- Existing design system, shared components, and adjacent product surfaces reviewed: the panel's existing secondary text
  style and the phone's note style.
- Testing guideline or development / preview instructions and rendered surface used: browser probes against a test node
  and dev frontend; the production phone bundle served by a test node.
- States, layouts, viewports, and interactions inspected: page not running and running; panel untouched, changed, after
  Save, opened again; cannot-run notice; Chinese page; phone at 390 and 360 px with agent changed, agent and setting
  changed, after Save, Chinese.
- Visual or interaction issues found and corrected: none found.
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-04, IMP-05, IMP-07. The
  refused-save and "Saving…" states were checked in component tests only. In Chinese, the phone's other row labels stay
  English, as before this ticket (FU-004, added to `follow-ups.md`).

## Downstream Coverage Hints / Suggested Scenarios

- A durable phone case for the sentence. MSP-789-2's screen is where I checked the six states; I left no committed case.
- The same journey with a real runtime, if you judge it worth it: talk, change the model in Configure, talk on, switch in
  the chat, start a new conversation. The sentence promises exactly that behavior.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E validation is still required: your own group pick and coverage investigation, durable coverage as you decide, and
the pass/fail judgement. The checks above are implementation checks only.
