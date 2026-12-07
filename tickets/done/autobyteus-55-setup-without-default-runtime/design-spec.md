# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-010` (SR-005 re-base design; SR-006 and SR-007 requirement clarifications, design unchanged in shape) (re-base on `origin/personal` `262545ca43` after autobyteus-732; the web design is redone on 732's page; the server design of SR-004 is unchanged and implemented)
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-005, approved by the Solution Designer within the direction, the user having asked the designer on 2026-12-06 to judge what is still relevant on the latest base; the user is informed in this conversation (`solution-revision-record.md` SR-005).
- Behavior-defining supplements and their approval references: the UI texts TXT-* in `requirements-doc.md` § UI texts (SR-005); autobyteus-732's approved page (unchanged by this ticket except the notice and plain texts). SR-006: Ryan waived his pre-merge check (DEC-016); AC-014 is verified by code review and API/E2E.
- User approval of the design, when the direction requires it: `Not required`.
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/investigation-notes.md` (§ SR-005 holds the facts of the new base)
- Authorities read (design reading gate; file and date): `references/architecture-design.md`, `references/design-principles.md`, `/home/autobyteus/workspace/autobyteus-55/DESIGN.md` (read in full for SR-003/SR-004, 2026-12-04, and in this conversation for SR-005, 2026-12-06); `references/ticket-scope.md` (500-line rule). `references/design-examples.md`: not used.
- Project design-principle conflicts with the general principles, or discrepancies: none. DESIGN.md rule 9: `@autobyteus/application-sdk-contracts` is part of the package format's clean cut (the optional `cause` needs no compatibility code). Rule 13 (contract first): § Data Contract.
- Earlier rounds: SR-003/SR-004 (one page-level setup owner, entry bar, one save) passed ARCH-REV-002 on the old base and were implemented on `autobyteus-55-before-732-base` (`583f32149a`). SR-005 retires that web design (requirements § Superseded By autobyteus-732); the branch was reset to `origin/personal` and carries only the ticket documents and the two server commits.

## Current-State Read

Server (unchanged by 732, defect still present): `ApplicationDefinitionRuntimeReadiness.prepare()` (`application-definition-runtime-readiness.ts` l.67-73) turns every issue of a non-`RUNNABLE` launch readiness into a quarantine diagnostic; startup (`application-platform-lifecycle.ts` l.130-132) and catalog transitions then quarantine the application, so its setup routes answer 503. The fix (SR-004 design) is implemented on the branch: commits `017ab39c28` (readiness split per issue scope, `ApplicationLaunchIssue.cause`, credential `missing`, one `hostCapabilityIssue` builder for the validator and the model-selection guard, unit and e2e tests, two module docs) and `e6af2c65d2` (a test type fix). Both applied without conflict; 36 server unit test files and the three e2e files pass on the new base (investigation § SR-005).

Web (732's page): `ApplicationShell.vue` (166 lines) shows the header with Enter and `entryReason` under it, then Agent activity, then `ApplicationLaunchSetupPanel` (465 lines), which owns the slot state, the per-slot Save/Cancel/Reset, the settings section and the gate it emits (`setup-state-change`). Configure inside an entered application renders the same panel (`ApplicationFullModeHost.vue` l.112). Where the application cannot run, each agent card shows the raw `view.issues[].message` lines in an amber box (`ApplicationExecutionResourceSlotEditor.vue` l.5-11), and the gate's reason is `launchReadiness.issues[0].message` (`applicationSetupGate.ts` l.103-110). A saved choice that cannot be used shows `view.issues[0].message` next to the agent line and as the editor's blocking reason (slot editor l.98-103, l.269-276, l.365); a team choice that cannot be used shows "Loading current team members…" forever (`ApplicationTeamLaunchProfileEditor.vue` l.89-90, l.448-451). The page has no Refresh except "Try again" after a load error.

## SR-009 Addition: Save/Cancel Stays In View (REQ-023, DEC-017)

- Finding: IMP-32 (AC-021 on real Lead Radar 1.0.0 at 1280×800): after ticking Reddit, Enter and "Save or cancel your changes first." are in view; the Settings Save/Cancel row is about 370-390 px below it.
- Owner and place: presentation only, in the two components that own the rows: the agent card's action row in `ApplicationLaunchSetupPanel.vue` (`data-testid="application-launch-setup-slot-actions"`) and the settings row in `ApplicationConfigurationSection.vue` (`actionRowClasses`).
- Mechanism: while the part has unsaved changes (or is saving), its row gets `position: sticky; bottom: 0` with an opaque white background, a top border and vertical padding, inside its own part (the agent `<article>` / the settings `<article>`). CSS sticky keeps it within its containing part, so it pins to the bottom of the scroll container only while the part is on screen and the row's own place is below, and it never overlaps another part's row. Without unsaved changes nothing changes (732's markup and classes as today; "Reset to defaults" and saved/error messages are not pinned on their own).
- Scroll containers: the shell's `overflow-auto` setup-phase container (page) and the Configure side panel (full mode); no card between them clips (`overflow` not set on the cards); verify both in the probe.
- Size: class changes only; the panel stays at 500 lines (put the classes in an existing computed or class string; no new lines in the panel if possible, else move one comment).
- Tests: component test that the row carries the pinned class only when dirty (panel slot row, settings row); the probe's AC-021 view now must show the reason under Enter and the Settings row in one screenshot (EN, zh-CN), plus AC-031.
- Not changed: 732's header, the reason text, the row's buttons, texts, running note and order; the 24 px header growth when the reason appears (observation from IMP-32, unchanged 732 behavior; it does not affect AC-021).

## SR-010 Addition: Sign-In On A Runtime Not Yet Checked (CR-005)

- Finding: CRR-003 CR-005 (from API-REV-001 F2, evidence `API-12-sign-in-before-any-runtime-check.log`): `AgentRuntimeStatusService.startSignIn` → `requireIdleInstalledRow` refuses `AGENT_RUNTIME_NOT_INSTALLED` while the row has never been checked (`installed`/`installedVersion` are only set by a check: `checkAll()` from Settings, or the background check, measured 6 s after start and 141 s with update checks off). `useAgentRuntimes.mutate` returns `false` and shows nothing, so the notice's sign-in button silently does nothing. The application page is the first surface that offers Sign in without opening Settings first, so this ticket exposes it.
- Options weighed: (a) the web fix calls `useAgentRuntimes.check()` first: rejected. `checkAll()` clears finished update and sign-in results on every row and starts version, newest-version and sign-in readings for all runtimes (Codex's reading starts its app-server). That is a side effect of an application page on the whole Settings state, and `useAgentRuntimes` documents surfaces that must not start checks. (b) The server's sign-in reads what it needs itself: chosen. The precondition belongs to the service that enforces it, the cost is one version read of one runtime, and every client benefits.
- Change (owner `autobyteus-server-ts/src/runtime-management/agent-runtimes/agent-runtime-status-service.ts`): `startSignIn` becomes `async` (`Promise<void>`). Before `requireIdleInstalledRow`, when the row has never been checked (`checkedAt === null`) and is not `checking`, it reads that runtime's installed version only: `resolveExecutable()` + `readVersion()`, the same first step as `checkInBackground`. It sets `installed`/`installedVersion` from the result. It does not read the newest version or the sign-in state, sets no `checkedAt`, clears no operation, and touches no other row. A failed read leaves the row not installed, and the existing refusal follows. Then everything continues as today: the refusals (`NOT_INSTALLED`, `BUSY`, `SIGN_IN_UNSUPPORTED`), the process, and the finish handling. A row that is `checking` keeps today's behavior (refusal while not yet installed; the web shows TXT-SIGNIN-NOT-STARTED and the user tries again).
- Callers: the GraphQL resolver already `await`s `withRuntimeErrors(() => …startSignIn(…))` (`api/graphql/types/agent-runtimes.ts` l.163). Make `withRuntimeErrors` handle the returned promise's rejection if it only wraps synchronous throws. The unit tests that call `service.startSignIn(CODEX)` await it.
- Tests: service unit test "sign-in on a never-checked installed runtime starts (one version read, no other row touched, no sign-in reading)"; "sign-in on a never-checked runtime that is not installed is refused NOT_INSTALLED"; the existing refusals unchanged. Web: sign-in fix spec cases for `signIn() === false` (TXT-SIGNIN-NOT-STARTED + command) and for `didNotFinish` (CR-004). API/E2E reruns API-11, API-12 and API-16 (the reviewer's list).
- Settings → Agent Runtimes behaves as before (its rows are checked on page open, so the new read never runs there).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale and supporting evidence: the server part is done. The remaining web change: three files ported from the earlier implementation (notice util, notice view, sign-in fix, with their specs), one pure function added to `applicationLaunchProfile.ts`, small changes to the panel, the slot editor, the team editor and the gate, texts (EN, zh-CN), tests, and the screenshot probe: about 12 source files, no new owner, no contract change.
- Architectural risk: `Low`
- Risk rationale and supporting evidence: no state ownership moves (the panel stays the slot-state owner as 732 built it); no new server contract (the `cause` field is implemented and was reviewed in ARCH-REV-002 and the code reviews, which raised no server finding); no layout change to the founder-approved page beyond adding the notice; the only new state rule ("Check again" keeps unsaved edits) is local to the panel and is a subset of the rule ARCH-REV-002 passed (§ Adopting A Checked View).
- Escalation trigger if implementation or validation discovers new impact: the panel cannot stay at or under 500 lines without moving its requests out (then record it and move them into `composables/useApplicationLaunchSetup.ts` as one owner of the slot requests, and tell the Solution Designer); any change needed to 732's layout, header or Save/Cancel rows; AC-021 failing at 1280×800; a host issue that must still quarantine.
- Re-classification after SR-009 (2026-12-06): two triggers fired (AC-021 failed in IMP-32; the Save/Cancel rows changed). Re-assessed on the completed change: classes on two existing rows plus the SR-005 port; no state, ownership or contract change; 732's controls keep their places. Still `Medium` / `Low`; the configured route for Medium/Low applies (implementation → API/E2E).
- Re-classification after SR-010 (2026-12-07): one server method in a service outside the original scope gains a one-row read and becomes async (one caller, already awaiting); two web local fixes. No contract, state-ownership or data change. Still `Medium` / `Low` → implementation, then the configured route.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code (new base) | readiness l.67-73; lifecycle l.130-132 | Defect still present | Keep the server fix | None |
| Trial cherry-pick + test runs | investigation § SR-005 | Server commits apply cleanly; tests green | Carry them as they are | None |
| Code (new base) | panel l.36-125, l.249-296, l.349-400 | Panel owns load/save/reset; Agents heading then one article per slot; load rebuilds every draft | Notice under the heading; "Check again" needs its own adoption (keeps dirty drafts) | None |
| Code (new base) | slot editor l.5-11, l.98-103, l.269-276, l.365; team editor l.89-90, l.448-451 | Raw text and stuck loading line | Remove the raw box; plain choice texts; no loading line for an unusable team choice | None |
| Code (new base) | `applicationSetupGate.ts` l.103-110 | Not-runnable reason is raw | Gate takes a plain `notRunnableReason` | None |
| Code (new base) | `composables/settings/useAgentRuntimes.ts`; `pages/settings.vue` `?section=` | Unchanged sign-in owner and settings sections | Sign-in fix and links port as they are | None |
| Code (old branch) | `autobyteus-55-before-732-base`: `applicationLaunchReadinessNotice.ts`, `ApplicationLaunchReadinessNotice.vue`, `ApplicationRuntimeSignInFix.vue`, their specs; `583f32149a` (CR-003) | Reviewed in CRR-001/CRR-002 with no finding on these files except texts | Port them, adapted (§ File Mapping) | None |
| Screenshots (732 evidence) | `FM-01-unsaved-change.png`, `FM-01-application-page.png` | Save/Cancel row right below the changed settings; reason under Enter in the header | Ryan's case is checked (AC-021), not rebuilt | Lead Radar's own page at 1280×800 (AC-021 evidence) |

## Intended Change

Server (implemented): a slot that cannot run for a host reason no longer quarantines its application; each host-capability issue says, in a structured optional `cause`, what is missing for which runtime or provider. Web: on 732's page, one plain notice at the top of Agents with the fixes and "Check again"; no raw server sentence anywhere on the page; the reason under Enter in plain words; a stale or refused agent choice in plain words without a stuck loading line.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-003, UC-006. Server: as implemented (readiness, contract, validator, guard, credential adapter, tests, `applications.md`, `application_orchestration.md`). Web: the Agents section of the application page (panel), the slot editor, the team editor, the gate, the notice util and views, texts, tests, the screenshot probe.
- Derived consumers of `ApplicationLaunchIssue.cause`: (1) the web notice util (the only reader); (2) the launch 409 body to application backends (optional field, unread); (3) `application-launch-configuration-diagnostics.ts` builds non-capability issues without a cause (unchanged); (4) the definition readiness reads `scope` to split. No stored or derived copy.
- In scope since SR-010: `AgentRuntimeStatusService.startSignIn` (one-row version read before its refusal; § SR-010 Addition), because this ticket's sign-in fix (REQ-005, AC-006) is the first surface that starts a sign-in on a runtime not yet checked.
- Deliberately left alone: 732's layout, header, Save/Cancel rows, folder choice, full mode and Configure (it gets the notice through the shared panel without a change); the failed-save reload (FU-007); the definition-error load error (FU-001); the catalog card and running rows; the standalone host; the packages; the settings fields; Settings pages; the server's issue sentences (kept in the API).
- Follow-ups: FU-001..FU-007 (`follow-ups.md`).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / Intent And AC IDs | Approved Trigger Or Governing Contract | Relevant Existing Behavior And Evidence Reference | Approved Change Or Preserved Outcome | Target Production Path / Lifecycle And Spine ID(s) |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | REQ-001, REQ-002; AC-001, AC-010 | Server startup | Host issues quarantine | Only definition errors quarantine (implemented) | DS-001 |
| BEH-002 | User | REQ-001; AC-002 | Import, install, update, reload | Same | Same (implemented) | DS-002 |
| BEH-003 | User | REQ-003..REQ-007; AC-003..AC-008, AC-012, AC-023, AC-029, AC-030 | Opening the page of a not-runnable application | Raw lines per card; raw reason | Notice, plain reason, Check again | DS-003, DS-005 |
| BEH-004 | User | REQ-003; AC-003 | Saving another runtime/model | 732's per-slot Save adopts the PUT response | Now reachable; notice and reason follow the response | DS-004 |
| BEH-005, BEH-006 | System | REQ-002, REQ-009; AC-010, AC-011 | Definition error; standalone | Quarantine; fail fast | Preserved | DS-001 |
| BEH-007 | User | DEC-006 | Settings | 732 | Preserved | — |
| BEH-010 | User | REQ-022; AC-028 | Stale or refused agent choice | Raw text; stuck team loading line | Plain words, no loading line | DS-003 |
| — | System | REQ-003; AC-004 | Backend launch | 409 when not runnable | Preserved | DS-006 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Relationship To This Design | Status / Approval Applicability |
| --- | --- | --- | --- | --- |
| `requirements-doc.md` § UI texts | All new texts, EN and zh-CN | REQ-003..REQ-007, REQ-022 | Localization keys implement exactly these | SR-005; Ryan checks before merge |
| `tickets/done/application-full-mode-exit-732/` (on `origin/personal`) | The page built on | REQ-008, AC-021 | Not changed | Founder-approved |
| Branch `autobyteus-55-before-732-base` | Earlier implementation | — | Source of the ported files | History |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (server, done) plus `Behavior Change` (plain notice and texts on 732's page).
- Current design issue found: `Yes`
- Structural triggers that fire, each with evidence and the response:
  - Data contract: `ApplicationLaunchIssue.cause` → § Data Contract (implemented and validated).
  - Behavior by absence (server): "any diagnostic quarantines" → per-scope rule (implemented).
  - Texts computed from server sentences: the slot editor, the gate and the editor's readiness each read `message` → one notice util turns structure into texts; the gate takes its plain reason; the editors use fixed texts.
  - File over the limit: the panel (465) must stay ≤ 500 after the change; the team editor (514, over before this ticket) must not grow (the CR-003 change replaces conditions, it does not add lines beyond one prop).
  - Several kinds: the notice handles every cause kind, `SAVED_*` codes and an unknown issue (TXT-OTHER); agent and team slots; one or several slots.
  - Empty indirection: none (each new piece computes or renders something of its own).
- Deliberate deviations from a principle: None.
- Root cause classification: `Missing Invariant` (server, fixed) and `Boundary Or Ownership Issue` in texts (the web reading server sentences in three places).
- Refactor needed now: `No` (on 732's base the panel already is the one owner of the page's slot state, and 732's per-part saves are the approved design; the earlier page-owner refactor is not needed for what remains).
- Evidence: Current-State Read; investigation § SR-005.
- Design response: § File Mapping.
- Intentional deferrals and residual risk: FU-001, FU-002, FU-004, FU-006, FU-007.

## Terminology

Project glossary: `GLOSSARY.md` (runtime names). Task words:

- **Host issue**: an `ApplicationLaunchIssue` with scope `HOST_OVERRIDE` or `HOST_CAPABILITY`. It never quarantines.
- **Definition error**: a `PACKAGE`-scope issue or a failed definition check. It quarantines.
- **Cause**: `ApplicationLaunchIssue.cause`, the structured "what is missing, for which runtime".
- **Notice**: the plain account at the top of Agents when the application cannot run.
- **Check again**: re-reading the agents' setup (the launch view) without losing unsaved changes.

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope: host issues as quarantine diagnostics (removed, implemented); the slot editor's raw issue box; the gate's raw not-runnable reason; raw `selectionProjectionError` text; the team editor's loading line for an unusable choice.
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: `autobyteus-application-sdk-contracts/src/execution-resources.ts` (implemented in `017ab39c28`).

```ts
export type ApplicationLaunchIssueCause =
  | { kind: "RUNTIME_NOT_AVAILABLE"; runtimeKind: string }
  | { kind: "SIGN_IN_REQUIRED"; runtimeKind: string }
  | { kind: "API_KEY_REQUIRED"; runtimeKind: string; providerName: string | null }
  | { kind: "MODEL_NOT_OFFERED"; runtimeKind: string };

export type ApplicationLaunchIssue = { /* existing fields unchanged */ cause?: ApplicationLaunchIssueCause };
```

- Written by `hostCapabilityIssue()` in the validator module (validator and model-selection guard); read only by the web notice util. Computed per read, never stored. `cause` appears only on `HOST_CAPABILITY` issues: runtime not registered or disabled → `RUNTIME_NOT_AVAILABLE`; current model required, unavailable or not offered → `MODEL_NOT_OFFERED`; credential not configured → from the credential adapter's `missing` (`SIGN_IN` → `SIGN_IN_REQUIRED`; `API_KEY` → `API_KEY_REQUIRED` with `providerName`, `null` for DeepSeek Harness's own key); model list unreadable, workspace missing, credential `unknown`/`unsupported` → no cause (TXT-OTHER). `SAVED_*` host-override issues carry no cause; the notice reads their code (TXT-SAVED).
- Validation: done at SR-004 (walks for every scenario; API-24's real signed-out Codex sentence comes only from the `signedOut` reading, so `SIGN_IN_REQUIRED` is the branch a real signed-out Codex takes). The SR-004 walks are in this file's history (branch `autobyteus-55-before-732-base`: `git show 7c715970b7:tickets/in-progress/autobyteus-55-setup-without-default-runtime/design-spec.md`, § Data Contract Validation). Nothing in 732 changes the contract or its readers.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Decision: `Not Affected`. Availability is in memory; readiness and issues are computed per read; saved overrides and settings keep their shape.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001, BEH-005, BEH-006 | Server start | `ACTIVE` (or quarantined for a definition error) | `ApplicationDefinitionRuntimeReadiness` | The defect at startup (implemented) |
| DS-002 | Primary End-to-End | BEH-002 | Import / install / update / reload | Same | `ApplicationCatalogTransitionService` | The defect at import (implemented) |
| DS-003 | Primary End-to-End | BEH-003, BEH-010 | Open the application page | Notice, agent cards, reason under Enter | `ApplicationLaunchSetupPanel` | What the user sees |
| DS-004 | Primary End-to-End | BEH-004 | Agent Save (732) | Response adopted; notice and reason follow | `ApplicationLaunchSetupPanel` | Fix by choosing |
| DS-005 | Return-Event | BEH-003 | Sign in from the notice, or "Check again" | View re-read; notice gone; Enter enabled | `ApplicationLaunchSetupPanel` (`checkAgain`) | Fix outside the page |
| DS-006 | Primary End-to-End | — | Backend launch | 409 or run | host service (unchanged) | Launch stays refused |

## Primary Execution Spine(s)

- DS-001 / DS-002: as implemented (`… readiness.prepare → issues split by scope → package issues and definition checks quarantine; host issues only throw in selected mode → ACTIVE`).
- DS-003: `ApplicationShell → ApplicationLaunchSetupPanel.loadSetup (GET view + resources; settings load) → launchReadiness → buildLaunchReadinessNotice({ readiness, views, appName, t }) → ApplicationLaunchReadinessNotice (top of Agents) + buildLaunchSetupGateState({ …, notRunnableReason: notice?.entryReason ?? null }) → setup-state-change → shell entryReason under Enter`.
- DS-004: `agent card Save (732) → PUT → panel adopts the response (732) → notice and gate recomputed from the new readiness`.
- DS-005: `notice "Check again" | ApplicationRuntimeSignInFix signed-in → notice emits check-again → panel.checkAgain() → GET view → adoptCheckedLaunchView → notice/gate recomputed`.
- DS-006: unchanged.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-003 | The panel loads as 732 does. When the readiness is not runnable, the notice util groups the issues by cause and builds the title, problem lines, effect, fixes and the plain entry reason; the panel renders the notice under the Agents heading and passes the entry reason to the gate, which the shell shows under Enter. The agent cards no longer show issue sentences; a stale or refused choice shows a fixed plain text. | readiness, issue, cause, notice | panel | notice util, notice view |
| DS-005 | "Check again" (or a finished sign-in) asks the panel to re-read the launch view. The readiness is always taken from the response; slots without unsaved changes take the new view and a rebuilt draft; a slot with unsaved changes keeps its view, draft and preview. Settings are not touched. A failed read changes nothing and shows TXT-CHECK-FAILED. | launch view, draft | panel | `adoptCheckedLaunchView`, sign-in fix |

## Spine Actors / Main-Line Nodes

Server: as implemented. Web: `ApplicationShell` (unchanged), `ApplicationLaunchSetupPanel`, `ApplicationLaunchReadinessNotice`, `ApplicationExecutionResourceSlotEditor`, `ApplicationTeamLaunchProfileEditor`.

## Ownership Map

- `ApplicationDefinitionRuntimeReadiness`, validator, credential adapter: as implemented (SR-004).
- `ApplicationLaunchSetupPanel` (732's owner of the slot state): additionally owns `checkAgain()` (its request, its busy and failed state) and computes the notice model and the plain entry reason it passes to the gate.
- `applicationLaunchReadinessNotice.ts` (ported): owns the grouping and every notice text, the fix list and the entry reason; the commands map.
- `ApplicationLaunchReadinessNotice.vue` (ported, trimmed): renders the model; the "Check again" button; emits `check-again` (also when the sign-in fix reports signed in).
- `ApplicationRuntimeSignInFix.vue` (ported as is): sign-in button or command with Copy, waiting text; reuses `useAgentRuntimes`.
- `applicationSetupGate.ts`: unchanged order; the not-runnable reason comes from its input.
- `adoptCheckedLaunchView` (new pure function in `applicationLaunchProfile.ts`, beside `buildDraftFromView` and `hasUnsavedDraftChanges`): the adoption rule of DS-005.
- Slot editor / team editor: fixed plain texts for an unusable choice; no loading line then.

## Thin Entry Facades / Public Wrappers (If Applicable)

None added.

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By Which Owner / File / Structure | Notes |
| --- | --- | --- | --- |
| readiness l.67-73 host issues as diagnostics | REQ-001 | per-scope split | Implemented |
| guard's own issue literal | one builder | `hostCapabilityIssue()` | Implemented |
| slot editor amber raw issue box (l.5-11, `data-testid="application-launch-slot-issues"`) | REQ-004, REQ-006 | the notice at the top of Agents | Tests asserting the box follow the code |
| `selectionProjectionError` returning `view.issues[0].message` / the preview's server error; the raw resource reference shown as the name of a gone saved choice | REQ-022 | TXT-CHOICE-UNAVAILABLE / TXT-CHOICE-INVALID; TXT-CHOICE-GONE as the name (SR-007), with TXT-CHOICE-UNAVAILABLE not repeated under 732's "isn't available any more" line | the condition stays; only the text changes |
| team editor "Loading current team members…" line and blocking reason when the choice cannot be used | REQ-022 (CR-003) | nothing shown; the slot editor's plain text is the reason | as `583f32149a`, with a prop instead of the removed setup context |
| gate's `launchReadiness.issues[0].message` | REQ-003 | `notRunnableReason` input | — |

## Return Or Event Spine(s) (If Applicable)

DS-005: `useAgentRuntimes` `signedIn` announcement → `ApplicationRuntimeSignInFix` emits `signed-in` → notice emits `check-again` → `panel.checkAgain()`.

## Bounded Local / Internal Spines (If Applicable)

### Adopting A Checked View

`checkAgain()`: `checking = true; checkFailed = false → GET …/execution-resource-configurations → { views, drafts } = adoptCheckedLaunchView({ views, drafts, next }) → launchReadiness = next.readiness; defaultWorkspaceRootPath = next.defaultWorkspaceRootPath → selection previews cleared for the slots that took the new view only → checking = false`; on failure: nothing adopted, `checkFailed = true`, `checking = false`.

| What | Rule |
| --- | --- |
| Launch readiness | Always from the response (drives the notice and the gate). |
| A slot without unsaved changes (`!hasUnsavedDraftChanges(view, draft)`) | Takes the new view; draft rebuilt with `buildDraftFromView`; its selection preview cleared. |
| A slot with unsaved changes | Keeps its view, draft and selection preview (the user's edit and its Save stay as they were). It takes the server's view when the user saves or resets it. Cancel (732's `resetDraft`) rebuilds the draft from the kept view (SR-007, accepted: a sign-in, key or install changes only issues and readiness, which the page reads from the latest response; the next load or save takes the server's view). |
| A slot new in the response / gone from it | Added with a built draft / dropped. |
| Settings | Not re-read (their readiness does not depend on the runtime); their drafts are untouched. |
| Available resources | Not re-read (signing in or adding a key does not change the agent/team list). |
| A failed read | Adopts nothing; TXT-CHECK-FAILED in the notice. |

This is the SR-004 adoption rule (passed in ARCH-REV-002) restricted to the one response kind 732 does not already handle; 732's own load, save and reset paths are unchanged.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| `applicationLaunchReadinessNotice.ts` | DS-003 | panel, notice view | grouping; texts; fixes; entry reason; commands | plain words from structure | texts from server sentences in components |
| `adoptCheckedLaunchView` | DS-005 | panel | adoption rule | keep edits on re-read | the panel's 732 `loadSetup` reused, dropping edits |
| `ApplicationRuntimeSignInFix.vue` | DS-005 | notice | reuse Studio's sign-in | one sign-in owner | sign-in code in the notice |
| `useAgentRuntimes` (existing) | DS-005 | sign-in fix | runtimes, sign-in route, start/cancel, announcement | existing owner | a second sign-in owner |

## Ownership Boundaries

The server owns availability and causes; the web never derives a cause from `message`. On the page, the panel stays the only owner of the slot state and its requests (732); the notice is a view that emits `check-again`; the gate is a pure function; the shell is unchanged.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `ApplicationLaunchSetupPanel` | load, save, reset, check again, drafts | notice (event), editors (events) | the notice or the sign-in fix fetching the view itself | an event to the panel |
| `ApplicationDefinitionRuntimeReadiness` | launch view, validators | lifecycle, transition | lifecycle reading launch readiness to decide quarantine | — |

## Dependency Rules

- Server: unchanged direction (implemented).
- Web: panel → notice util, `adoptCheckedLaunchView`, gate, notice view; notice view → sign-in fix → `useAgentRuntimes`; utils depend on nothing in components; the notice util uses `agentRuntimeName` from `@autobyteus/agent-presentation-contracts` and contract types. The shell takes nothing new.
- Forbidden: any web code reading `issue.message` for display or decisions (the API keeps the sentences; the page shows none); a second fetch of the launch view outside the panel.

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `ApplicationLaunchIssue.cause` | host issue | what is missing | — | implemented |
| `buildLaunchReadinessNotice({ readiness, views, appName, t }) → { title, problems, effect, fixes, entryReason } \| null` | notice | as ported; `shortReason` becomes `entryReason` = TXT-ENTRY-NOT-RUNNABLE with the first short reason; TXT-FIX-CHOOSE when one slot can be chosen and the application has one slot, TXT-FIX-CHOOSE-SLOT with the slot names otherwise; fix texts name "Check again"; TXT-FIX-SAVED names "Reset to defaults" | — | `null` when runnable or no readiness |
| `ApplicationLaunchReadinessNotice` props `{ notice, checking: boolean, checkFailed: boolean }`, emits `check-again` | notice view | render; button busy while checking; TXT-CHECK-FAILED | — | no technical-details toggle, no `readiness`/`views` props |
| `ApplicationRuntimeSignInFix` | sign-in fix | as ported | runtime kind | unchanged |
| `adoptCheckedLaunchView({ views, drafts, next }) → { views, drafts, refreshedSlotKeys }` | adoption | § Adopting A Checked View | slot key | pure |
| `buildLaunchSetupGateState({ …, notRunnableReason: string \| null })` | gate | the last branch returns `notRunnableReason` (fallback: the existing waiting text) | — | rest unchanged |
| slot editor → team editor prop `choiceUnavailable: boolean` | team editor | no loading line, no loading blocking reason | — | set to `selectionProjectionError !== null` |

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `cause` | Yes | Yes (tagged) | Low | — |
| notice util | Yes | N/A | Low | — |
| `adoptCheckedLaunchView` | Yes | Yes (slot key) | Low | — |
| gate input | Yes | N/A | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Natural? | Same Meaning Everywhere? | Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| issue cause | `ApplicationLaunchIssueCause` | Yes | Yes | Low | — |
| notice | `ApplicationLaunchReadinessNotice` / `buildLaunchReadinessNotice` | Yes | Yes | Low | — |
| check again | `checkAgain` / `check-again` / `adoptCheckedLaunchView` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need / Concern | Existing Capability Area / Subsystem | Decision | Why | If New, Why Existing Areas Are Not Right |
| --- | --- | --- | --- | --- |
| sign-in | `useAgentRuntimes` | Reuse | one owner | — |
| runtime names | `@autobyteus/agent-presentation-contracts` | Reuse | glossary names | — |
| slot state and requests | 732's panel | Reuse / Extend | approved owner | — |
| draft building and dirty check | `buildDraftFromView`, `hasUnsavedDraftChanges` | Reuse | one comparison | — |
| notice util, notice view, sign-in fix | branch `autobyteus-55-before-732-base` | Port | reviewed code | — |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| server `application-platform` | readiness rule, causes | DS-001, DS-002 | readiness | Done | implemented |
| `autobyteus-application-sdk-contracts` | issue contract | DS-003 | all | Done | implemented |
| web `utils/application/` | notice, adoption, gate | DS-003, DS-005 | panel | Extend | |
| web `components/applications/setup/` | notice, sign-in fix | DS-003, DS-005 | panel | Add | |

## Final File Responsibility Mapping

Change inventory: `A` add, `M` modify, `P` port from `autobyteus-55-before-732-base` (adapt as stated), `D` done (on the branch).

| File | Kind | Owner / Boundary | Concrete Concern |
| --- | --- | --- | --- |
| server files of `017ab39c28`, `e6af2c65d2` (contract, readiness, validator, guard, adapter, tests, two docs) | D | server | REQ-001, REQ-002, REQ-009, REQ-011; AC-001, AC-002, AC-010, AC-011, AC-015 |
| `autobyteus-web/utils/application/applicationLaunchReadinessNotice.ts` | P | notice util | rename `shortReason` → `entryReason` (TXT-ENTRY-NOT-RUNNABLE); TXT-FIX-CHOOSE / -SLOT; fix texts with "Check again"; TXT-FIX-SAVED with "Reset to defaults" |
| `…/utils/application/__tests__/applicationLaunchReadinessNotice.spec.ts` | P | test | every kind, grouping, one/several slots, no ID or sentence in any text (AC-005, AC-008) |
| `…/components/applications/setup/ApplicationLaunchReadinessNotice.vue` | P | notice view | drop the technical-details toggle, `setupTargetAttrs`, `readiness`/`views` props; add "Check again" (busy: TXT-CHECKING), TXT-CHECK-FAILED (`role="status"`); `signed-in` → `check-again` |
| `…/setup/ApplicationRuntimeSignInFix.vue` + specs of both components | P | sign-in fix | as ported, plus (SR-010) TXT-SIGNIN-NOT-STARTED when `signIn()` is refused and Studio's `signIn.failed` text on `didNotFinish` (AC-006, AC-007) |
| `autobyteus-server-ts/src/runtime-management/agent-runtimes/agent-runtime-status-service.ts` + its unit test; `api/graphql/types/agent-runtimes.ts` only if `withRuntimeErrors` needs to await | M | runtime status | (SR-010) `startSignIn` async; one-row version read for a never-checked row |
| `…/utils/application/applicationLaunchProfile.ts` (391) | M | adoption | `adoptCheckedLaunchView` |
| `…/setup/ApplicationConfigurationSection.vue` | M | settings view | (SR-009) the action row pinned while dirty |
| `…/components/applications/ApplicationLaunchSetupPanel.vue` (465, ≤ 500 after) | M | panel | (SR-009) the agent action row pinned while dirty;  notice model (app name from the catalog store, as `runningNote` does), notice under the Agents heading, `checkAgain()` with `checking`/`checkFailed`, `notRunnableReason` to the gate |
| `…/utils/application/applicationSetupGate.ts` + spec | M | gate | `notRunnableReason` input (AC-004, AC-023) |
| `…/setup/ApplicationExecutionResourceSlotEditor.vue` (406) | M | slot editor | remove the raw issue box; TXT-CHOICE-* for `selectionProjectionError`; pass `choiceUnavailable` to the team editor |
| `…/setup/ApplicationTeamLaunchProfileEditor.vue` (514, must not grow beyond the prop) | M | team editor | `choiceUnavailable` prop: no loading line, no loading reason (port of `583f32149a`) |
| `…/localization/messages/en/applications.ts`, `zh-CN/applications.ts` | M | texts | the `ApplicationSetup` keys of TXT-* (EN and zh-CN together, parity test) |
| web tests: panel spec (notice shown / absent; no raw box; Check again keeps a dirty slot and the settings drafts, takes the new readiness; failure), slot editor and team editor specs (AC-028), `adoptCheckedLaunchView` unit test, gate spec, Configure presentation (AC-030) | M/A | tests | AC-004..AC-008, AC-012, AC-013, AC-023, AC-028..AC-030 |
| `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | P | screenshot probe | rework for 732's page: Brief Studio notice (Codex signed out) EN and zh-CN; stale choice; Lead Radar Ryan case at 1280×800 (AC-021) |

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| HOST_CAPABILITY issue literal | `hostCapabilityIssue` | server | validator + guard | Yes | Yes | a general factory |
| issue → plain text | notice util | web | notice + gate | Yes | Yes | a parser of sentences |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `ApplicationLaunchIssueCause` | Yes | Yes | Low | — |
| notice model | Yes | Yes | Low | — |

## Applied Patterns (If Any)

Pure functions for the notice, the adoption and the gate.

## Target Subsystem / Folder / File Mapping

As in Final File Responsibility Mapping; existing folders only.

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification / Corrective Action |
| --- | --- | --- | --- | --- |
| `components/applications/setup/` | views | Yes | Low | existing place |
| `utils/application/` | pure policy | Yes | Low | existing place |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Notice grouping | Brief Studio, three `SIGN_IN_REQUIRED codex_app_server` issues → one line "Brief Studio is set to use Codex App Server, which isn't signed in on this computer."; reason under Enter "Can't run yet: Codex App Server isn't signed in." | three identical sentences in the agent card | DEC-005 |
| Check again keeps edits | Lead Radar, the user picked Claude in `leadFinder` (unsaved) and typed a Tavily key (unsaved), then signs in to Codex in a terminal and presses Check again → readiness new; `leadFinder` keeps Claude and its Save; the key stays typed | reusing `loadSetup()` (rebuilds every draft, `void configuration.load()`) | REQ-005, AC-029 |
| Stale team choice | saved team deleted → slot editor: TXT-CHOICE-UNAVAILABLE + "Use the app's agent"; team editor renders no "Loading current team members…"; reason under Enter TXT-CHOICE-UNAVAILABLE | server sentence; endless loading line | REQ-022 |
| Configure in full mode | the same panel with `presentation="panel"` shows the same notice | a second notice component for full mode | AC-030 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| keep the raw issue box beside the notice | detail for support | Rejected | 732 removed technical details; the API keeps the sentences |
| parse `message` on the web for older servers | version mismatch | Rejected | DESIGN.md rule 9 |

## Derived Layering (If Useful)

Not needed.

## Change / Refactor Sequence

1. Server: done; re-run its tests after the web change only if the contracts package changes (it does not).
2. Port the notice util and its spec; adapt texts; add `adoptCheckedLaunchView` with a unit test.
3. Gate input `notRunnableReason`; spec.
4. Port the notice view and the sign-in fix with specs; add Check again.
5. Panel: notice, `checkAgain`, gate input; slot editor and team editor changes; specs (update the ones asserting the raw box).
6. Texts EN/zh-CN; parity test.
7. Full web suite (TESTING.md), then the probe screenshots for Ryan: Brief Studio notice (EN, zh-CN), stale choice, Lead Radar Ryan case at 1280×800.

## Key Tradeoffs

- Build on 732's approved page instead of re-doing the earlier page design: smaller change, no conflict with the founder's later decisions; Ryan's comment-5 test is checked on the new page (AC-021) instead of rebuilt.
- One notice at the top of Agents instead of per-card boxes: grouping, one place for the fixes, the fix (the agent card) right below.
- No technical-details toggle: the founder's 732 decision; support still has the API sentences.
- "Check again" re-reads only the launch view: what a sign-in, key or install can change; nothing else is reloaded, so no edit is lost.

## Risks

- RSK-001: an `ACTIVE` not-runnable application's backend can run and gets 409 on launch (IC-02's state).
- RSK-002: relayed node / Claude API-key mode advice (FU-002).
- A slot kept by Check again shows its previous view until saved or cancelled; the notice and the gate always use the latest readiness.
- The panel at the 500-line limit: escalation trigger above.

## Guidance For Implementation

- Start from `git show autobyteus-55-before-732-base:<path>` for the four ported files and their specs, and from `git show 583f32149a` for CR-003; the rest of that branch's web code is retired, do not bring it back.
- (SR-010, CR-005) `ApplicationRuntimeSignInFix` reads the rows with `useAgentRuntimes` `refresh()` to choose button or command (a read, never a check). It never calls `check()`. Starting a sign-in on a runtime the node has not checked yet is made to work at its owner, the server (§ SR-010 Addition). When `signIn()` returns `false` (refused: busy, not installed, anything else), the fix shows TXT-SIGNIN-NOT-STARTED and, when the runtime has a command, the command line with Copy; the button stays to try again. A finished sign-in that did not sign in (`operation` `signIn` / `didNotFinish`) shows Studio's own text `settings.agentRuntimes.signIn.failed` with the button again (CR-004).
- Keep the server's issue sentences unchanged.
- Record `wc -l` of the panel, slot editor and team editor before/after in the implementation handoff.
- Validation per TESTING.md; Brief Studio, Socratic and Lead Radar 1.0.0 are the real-check applications; ASM-001 for the native model; the real-key vault per AGENTS.md if an API-key model is used.
