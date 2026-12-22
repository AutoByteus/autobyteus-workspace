# Implementation Handoff: autobyteus-896

## Upstream Artifact Package

All paths are in `tickets/in-progress/phone-team-member-edit-896/`.

- Upstream review applicability and handoff-rule result: `Small` / `Low`, direct from the Solution Designer to implementation; no architecture review.
- Requirements doc: `requirements-doc.md` (SR-001, Approved)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-001)
- Supplemental task artifacts: none
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report: `N/A`

## Current Implementation Summary

On the phone, Settings > Team settings: each member row is now a button. A tap opens that member's Runtime, Model and model settings under the row; another tap closes it; several can be open. A change goes to that member's address through the existing store action, so Save stores it for that member only. The existing lock rule decides per member: a stopped member can be changed while its Team runs; a running one opens locked with "Stop <member> to change its settings.". Save stays off while any changed member has no model, in both views. The store, the lock rule, the node and the desktop are unchanged; no new text was added.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`
- Related architecture-review / code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Code commit: `90a1a027b9` on `codex/autobyteus-896-phone-team-member-edit` (base `4f85e08da4`, which is still `origin/personal`)

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section: `design-spec.md`, "Size and risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one new row component, one new property and one view; the store, `teamScopeAccess` and the node did not have to change (the design's escalation trigger).
- Selected route: direct API/E2E
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

Paths are under `autobyteus-web/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Stopped Team: open a member, change, Save that member only; a refusal shows and keeps the edit | `MobileTeamMemberRow` (open) > `MobileRuntimeModelRows` > `MobileRunSettings.changeTeamScope(address, patch)` > `existingRunConfigStore.updateTeamScopeModelConfig` > `save` | Done. IMP-04 reads the node before and after; IMP-08 covers the refusal. |
| UC-002 | The same while the Team runs and the member is stopped; started again: edit stays, locked, note, Save off | `memberRows`: `editable` from `teamScopeAccess(draft, member)`, never the Team's lock | Done (AC-003, AC-004). |
| UC-003 | A running or idle member opens locked with the sentence | `MobileTeamMemberRow`: disabled rows and `runSettings.team.locked` when the lock ends `_running` | Done (AC-003). |
| UC-004 | Team and member in one edit: the member keeps its own, the others get the Team's | Existing draft; both kinds of change go through `changeTeamScope` | Done (AC-006). |
| UC-005 | Team only, as today | Unchanged rows; `change()` calls the same store action | Preserved (MSP-729-1). |
| UC-006 | "This agent", agent run, Org member, other node, as today | Unchanged paths; `canSave` gained the changed-members-have-a-model check, which is empty for an agent run | Preserved (MSP-61 to 72). |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `components/mobile/views/MobileTeamMemberRow.vue` (new, 75 lines)
- `components/mobile/views/MobileRunSettings.vue`: uses the row; `busy`, `changeTeamScope`, `canSave`; the inline member markup is gone
- `components/mobile/newRun/MobileRuntimeModelRows.vue`: `idPrefix`, default `mobile-run`
- Tests: `components/mobile/views/__tests__/MobileRunSettings{,.teamMember}.spec.ts`, `tests/e2e/phone/mobile-every-run-settings-cases.mjs` (MSP-896-1), `mobile-shell-probe.mjs` (case list)
- Docs: `docs/settings.md`, `docs/remote_access.md` (AC-007)

## Important Assumptions

- A delegated Team copy loads as `kind: 'team'` and takes the same path (design spec). It was not driven separately.

## Known Risks

- The member's three-change runtime switch relies on `changeTeamScope` reading the draft at each call. IMP-02's third mutation shows the tests catch a stale read.
- `MobileTeamMemberRow` imports the `TeamLock` type from `teamScopeEditable` (`import type`, erased at build). It computes no lock; the design's forbidden dependency is on the rule itself.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: bug fix that adds the missing interaction
- Reviewed root-cause classification: No Design Issue Found in the owners
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the red AC-001 test on the unchanged view (IMP-01) confirms the cause.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the inline member markup and the view's unused `settingSummary`)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files stayed within size-pressure guardrails: `Yes` (262, 75 and 130 non-empty lines; no delta near 220)
- Notes: one visual detail beyond the design's words: the row button is 8 px wider than the list on each side, so the focus ring and pressed colour do not cut through the status dot.

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design spec, "Data contract and persisted data")
- Implementation follows it: `Yes`. No migration and no version-specific reading.

## Environment Or Dependency Notes

- Worktree set up with `pnpm install --frozen-lockfile`, `prepare:shared-types`, `nuxt prepare`, server `build`, `build:mobile-web`. The untracked `autobyteus-application-*/dist/` folders are that setup's output; do not commit them.
- The Mac was restarted once during the round and the load was high (up to 382); jobs ran one at a time. No result was affected.

## Test Impact Plan

Written before changing code, on base `4f85e08da4` (documents at `783922940a`).

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `phone` | The phone's Settings view, its runtime and model rows, and a new row component change (`components/mobile`, `tests/e2e/phone`). | — |
| `run-settings` | The phone now edits a saved Team member's runtime, model and settings. The store is not changed; its specs say what it does for a member. | — |
| `others` | Every ticket. | — |

No item of "Changes that reach other features" applies. Item 3 (a behavior replaced) is nearest: the phone's read-only member list
becomes a list that opens. The only tests that read that list are the ones listed below.

Unaffected areas: the groups not picked, gathered under one reason each.

- No server, shared-type, schema or runtime change: every runtime group, `runtime-management`, `runtime-switch`, `agent-runs`, `streaming`, `teams`, `orgs`, `collaboration`, `run-history`, `app-runtime`, `migrations`, `server-lifecycle`, the `ts-*` groups, `stream-contracts`.
- No new or changed text, desktop screen, layout or Settings page: `web-shell`, `settings` (one case of it is a search hit, below), `conversation-view`, `composer`, `desktop-shell`.
- No native code, and no native UI test opens the phone's Team settings: `ios-app`, `android-app`.
- Other features: the remaining groups.

Search: every name the change removes or renames, and every owner it changes. A test found is a candidate whatever its group.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `MobileRunSettings`, `mobile-run-settings` | `git ls-files -- <test globs> \| xargs grep -l -F -- <name>` | `MobileRunSettings.spec.ts`; `tests/e2e/phone/mobile-{demo-final-probe,demo-sheets-probe,every-run-settings-cases,run-settings-cases,shell-probe}.mjs`; `tests/e2e/settings/switch-settings-cases.mjs` |
| `MobileRuntimeModelRows` | same | `MobileRunSettings.spec.ts`, `MobileNewRun.spec.ts`, `MobileRuntimeModelRows.refresh.spec.ts`, `MobileApplicationConfigure.spec.ts`, `TurnFailureSwitchPicker.spec.ts` |
| The member list's markup (`ul > li`) | same | `mobile-every-run-settings-cases.mjs` (MSP-729-1) |
| `mobile-member-` (new ids) | same | none |

Coverage decisions: the picked groups' tests and the search's hits. A new test goes into its group's folder.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `components/mobile/views/__tests__/MobileRunSettings.spec.ts` | `phone` | `Needs Update` | AC-001, 003–006 | New cases for a member's row. Its fake store needs `patches`, which the view now reads. |
| `tests/e2e/phone/mobile-every-run-settings-cases.mjs`: new case MSP-896-1 | `phone` | `Add` | AC-001, 002, 003 | A real touch tap on the second member; runtime, model and effort stored on the node for that member only; a stopped member changed while its Team runs. |
| Same file, MSP-67…72 and MSP-729-1 | `phone` | `Still Valid` | preserved Team behavior | MSP-729-1 reads each closed row's text as one `<li>`; the closed row keeps that text. |
| `tests/e2e/phone/mobile-run-settings-cases.mjs` (MSP-61…65) | `phone` | `Still Valid` | preserved single-agent and member-conversation settings | Same view, rows of "This agent". |
| `tests/e2e/phone/mobile-demo-final-probe.mjs`, `mobile-demo-sheets-probe.mjs` | `phone` | `Still Valid` | — | Use the top rows' default ids, unchanged. |
| `newRun/__tests__/MobileNewRun.spec.ts`, `MobileRuntimeModelRows.refresh.spec.ts`, `MobileApplicationConfigure.spec.ts`, `TurnFailureSwitchPicker.spec.ts` | `phone`, `runtime-switch`, `app-config` | `Still Valid` | — | The new `idPrefix` defaults to today's `mobile-run`. |
| `tests/e2e/settings/switch-settings-cases.mjs` (run by `turn-failure-desktop-probe --settings=…`) | `settings` | `Still Valid`, not selected | — | Drives the phone's "This agent" rows with a model already chosen; the view's ids and behavior there are unchanged. |
| `stores/__tests__/run-settings/existingRunConfigStore.spec.ts` | `run-settings` | `Still Valid` | member scope, lock rule | The store is not changed. |

- Selected to run: IMP-01 to IMP-08 (Checks Run).
- Update during implementation: the plan's one `.spec.ts` for the member cases became two files. `MobileRunSettings.spec.ts` keeps the view's cases (AC-001 and the earlier ones, on the fake store); the new `MobileRunSettings.teamMember.spec.ts` runs AC-003 to AC-006 and UC-001's refusal on the real store.

## Checks Run

macOS 26.5.2, node v22.23.1. Evidence files are in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | AC-001 spec on the unchanged view | `783922940a` + test | Vitest | `MobileRunSettings.vue` of the base | AC-001 | `Fail` (expected, red on base) | `IMP-01-ac001-red.log` | `expected [] to deeply equal [ 'false', 'false' ]` |
| IMP-02 | Three in-place mutations of the view, member specs after each | `783922940a` + implementation | Vitest | view | AC-003 to AC-006 | `Pass` (each mutation fails) | `IMP-02-mutations.log` | 1, 1 and 4 failures |
| IMP-03 | `test:nuxt` of the web-nuxt files of `phone`, `run-settings`, `others` | `783922940a` + implementation | Vitest | the picked groups | all | `Fail`: 953 pass, 2 pre-existing failures (FU-896-02) | `IMP-03-web-unit-picked-groups.log` | `116 passed (117)`; only `app-font-size-fixed-px-audit` |
| IMP-04 | Phone probe on the production bundle | `90a1a027b9` tree | headless Chromium, touch, isolated nodes, scripted runtimes | view, row, rows, node saves | AC-001, 002, 003; UC-005, 006 | `Pass` (see note) | `IMP-04-phone-probe.log`, `IMP-04-MSP-896-1-{closed,changed,running-team}.png` | `MSP-896-1 Pass`, `MSP-729-1 Pass`; `before`/`after` node reads |
| IMP-05 | Rendered check at 412 and 360 px, en and zh-CN, long names | `90a1a027b9` tree | same | row and rows layout | REQ-001 | `Pass` | `IMP-05-render.log`, `IMP-05-render-*.png` | `elements past the right edge 0`; rotated chevron |
| IMP-06 | Web boundary and localization guards, icons, test catalog, licensing, hygiene, module cycles, web typecheck | `90a1a027b9` | local | whole repository | — | `Pass` | `IMP-06-gates.log` | each `exit=0`; typecheck `85 in 35 files (baseline 85 in 35 files)` |
| IMP-07 | `others`: scripts-node and server-unit files | `90a1a027b9` | `env -i`, scratch HOME | architecture rules, test helpers | — | `Fail`: 116 and 160 pass, 1 pre-existing failure | `IMP-07-others-group.log` | only `node-access-boundaries` NAS-83 to 89 |
| IMP-08 | Specs of the view, rows, row users and the store | `90a1a027b9` | Vitest | the changed code | AC-001, 003 to 006, UC-001 refusal | `Pass` | `IMP-08-phone-and-store-specs.log` | `Tests  98 passed (98)` |

- IMP-04 note: in the first run `MSP-61` failed because the case that stops its Team (`MSP-66`) was not selected (FU-896-04). The rerun of that file's whole set passes, `MSP-61` included.
- Both remaining failures are red on the base and outside this ticket: FU-896-02 (font-size audit) and the node-access scenario names, already recorded and sent (`tickets/done/grok-node-managed-channels-884/follow-ups.md`, FU-006).
- Base merged this round: `No`
- Not run, and why: the Android emulator run (requirements, "Verification intent") and the founder's device: left to API/E2E. A delegated Team copy's Team settings was not driven separately. `switch-settings-cases.mjs` (Still Valid, not selected), the two demo probes, the `harness:*`, `autobyteus-ts` and `server-integration` files of `others` (they exercise code this change does not reach) and the rest of the phone probe.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: phone Settings > Team settings, the member list.
- Approved references: `requirements-doc.md` REQ-001 to 006, `design-spec.md` "The row".
- Existing design system and adjacent surfaces reviewed: the phone's setting rows (`MobileSettingRowShell`, pressed and focus styles) and the desktop's `RunMemberRow` chevron and reduced-motion classes.
- Testing guideline surface used: the phone probe on the production phone bundle.
- States and viewports inspected: closed, open, changed (blue preview), saved and reopened, locked running member beside an editable stopped one, keyboard focus; 390, 412 and 360 px; English and Chinese; long member name and long spaced and unbroken model names; reduced motion.
- Issues found and corrected: the focus ring cut through the status dot (fixed, rechecked).
- Evidence: IMP-04, IMP-05. Unverified: a real Android device. In Chinese the Runtime, Model and Thinking labels stay English, as on New run today (FU-896-03).

## Downstream Coverage Hints / Suggested Scenarios

- A delegated Team copy (a task team): Team settings, change one stopped member.
- The Android emulator with a touch tap, if an installed image is available.
- A node refusal for a member Save (unit-covered only).
- `MSP-896-1` creates its own "Phone Pair" Team and can run alone (`--cases=MSP-896-1`, about a minute).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. The checks above are implementation checks, not API/E2E sign-off.
