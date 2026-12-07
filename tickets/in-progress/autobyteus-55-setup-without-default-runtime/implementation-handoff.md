# Implementation Handoff

Ticket `autobyteus-55`, branch `autobyteus-55-setup-without-default-runtime` (worktree `/home/autobyteus/workspace/autobyteus-55`, push remote `no_push`), target `origin/personal`.
Base: `origin/personal` `262545ca43` (after autobyteus-732); `origin/personal` `e787c3a0dd` is merged in (`8fa517c1eb`, no conflicts).
Code is final at **`4ae48d0fcd`** (IR-004: `e112552edf`, `4ae48d0fcd` on top of IR-003's `8ab9d66025`). This handoff and `evidence/` are committed after it (the commit is named in the message).
The pre-732 implementation (IR-001, IR-002) is kept as branch `autobyteus-55-before-732-base`; its web design is retired (requirements § Superseded By autobyteus-732).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: classification `Medium` / `Low`, so the handoff rule sends the finished implementation straight to `/api_e2e_engineer`. No architecture review was selected for the SR-005..SR-010 design.
- Requirements doc: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/requirements-doc.md` (SR-010: AC-006 alternates, TXT-SIGNIN-NOT-STARTED, TXT-KEY-PROVIDER)
- Investigation notes: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/investigation-notes.md`
- Solution revision record: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/solution-revision-record.md`
- Design spec (required on every route): `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/design-spec.md` (SR-010, § SR-010 Addition)
- Supplemental task artifacts: `follow-ups.md` (FU-001..FU-014), `evidence/`, `probes/` (API/E2E's journeys; `imp-signin-states.mjs` there is mine)
- Design review report: `N/A — not applicable` (`design-review-report.md` is the review of the retired SR-004 design; its server part is carried unchanged)
- Architecture review revision record: `N/A — not applicable` (history: ARCH-REV-001, ARCH-REV-002)
- Triggering rework report, revision record, or evidence, when applicable: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/code-review-report.md` (CRR-003, failure origin of API-REV-001), `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/api-e2e-execution-coverage-report.md` (API-REV-001: F1=API-11, F2=API-12, F3=API-16), and `handoff.md` § Round SR-010.

## Current Implementation Summary

**Server (SR-004 design, carried unchanged):** only a definition error quarantines an application. A host issue (not signed in, key missing, runtime not available, model not offered, saved choice no longer valid) no longer does, so an application such as Brief Studio or Lead Radar stays `ACTIVE`, with its setup readable and savable. Launching is still refused (409) while a required slot cannot run. Each host-capability issue carries an optional structured `cause`. The standalone host still fails at startup.

**Web (on autobyteus-732's page, layout unchanged):**
- When the application cannot run, one plain notice at the top of Agents (page and in-app Configure): what is missing, grouped; what it affects; the fixes in order (choose another runtime or model; sign in by button or command; API Keys; Agent Runtimes; Reset to defaults); "Check again", which re-reads only the agents' setup and keeps unsaved changes.
- Enter shows a plain reason. No server sentence or internal ID in the notice, the agent cards or under Enter.
- A saved or chosen agent or team that cannot be used says so in plain words, once, with no stuck "Loading current team members…" line.
- While a part (an agent card, or Settings) has unsaved changes or is saving, its own Save/Cancel row stays at the bottom of the view inside that part (SR-009).
- SR-010: "Sign in to <runtime>" works on a node that has not checked its runtimes yet (the node reads that one runtime's installed version first). A sign-in that could not start says so and shows the command; one that did not finish says Studio's "Sign-in didn't finish. Try again."; the button stays and takes no second press while starting. "Choose another runtime or model" is no longer offered for a stale saved choice. The provider-key line reads "… a model from {provider} …".

- Implementation cycle: `Rework`
- Implementation revision record: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/implementation-revision-record.md`
- Current implementation revision ID: `IR-004`
- Related solution revision IDs: `SR-005`..`SR-009` (IR-003), `SR-010` (IR-004)
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-003` (CRR-001, CRR-002 reviewed the retired web design)
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-004`, `CR-005`, `CR-006`

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: `design-spec.md` § SR-010 Addition, "Re-classification after SR-010 (2026-12-07)"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: SR-010 is what the design listed: one server method becomes async (its one caller, the GraphQL resolver, already awaits; the file is unchanged), with the installed-version read the two checks already did moved into one private method; two bounded web fixes; texts and tests. No contract, schema, state-ownership or stored-data change.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E` (`/api_e2e_engineer`)
- Lightweight implementation self-review completed for the direct route: `Yes`. IR-004: I read the whole SR-010 diff again and looked at the rendered states. Found and fixed: a second press while the node was still reading the version would have shown a false "Couldn't start" (button now disabled while starting); at 420 px the command broke between "codex" and "login" (`4ae48d0fcd`); the `if (!runtimes) await refresh()` before the sign-in could not be reached (the button appears only after a reading) and is removed. IR-003's self-review findings are in the revision record.
- New design impact or escalation trigger: `None`. One reading of SR-010 is under Important Assumptions (what "capability issues" means for CR-006).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 (AC-001) | Startup: a host issue never quarantines | `application-definition-runtime-readiness.ts`: `entry.scope === "PACKAGE" ? diagnostics : hostIssues` | Done. IMP-36 green; IMP-29 the same e2e red on the base; IMP-31 mutation red |
| BEH-002 (AC-002) | Import, update, reload: same rule | the same readiness, consumed by the catalog transition | Done. IMP-36 (import, reload-repair, import-codex e2e) |
| BEH-003 (AC-003..AC-008, AC-012, AC-023, AC-029, AC-030) | One plain notice, plain reason under Enter, Check again | `cause` (contract, validator, guard, credential adapter); `applicationLaunchReadinessNotice.ts`, `ApplicationLaunchReadinessNotice.vue`, `ApplicationRuntimeSignInFix.vue`, `ApplicationLaunchSetupPanel.vue` (`checkAgain`), `adoptCheckedLaunchView`, `applicationSetupGate.ts` (`notRunnableReason`) | Done. IMP-39, IMP-30, IMP-32, IMP-55. A sign-in that completes against a real account was not run by me |
| BEH-003, SR-010: AC-006 right after start (CR-005) | The button starts the sign-in on a runtime not checked yet; no check from the application page | `AgentRuntimeStatusService.startSignIn` (`readInstalled` when `checkedAt === null` and not `checking`), then today's refusals; the web only calls `refresh()` and `signIn()` | Done. IMP-46, IMP-47, IMP-53 S1..S6, IMP-54 (never-checked real node, real codex) |
| BEH-003, SR-010: AC-006 alternates (CR-004, CR-005 web) | Refused: TXT-SIGNIN-NOT-STARTED + command; unfinished: Studio's `signIn.failed`; button stays | `ApplicationRuntimeSignInFix.vue` (`notStarted`, `problem`, `commandLead`) | Done. IMP-50, IMP-53 F1..F9, IMP-54 |
| BEH-003/010, SR-010: AC-008, AC-028 (CR-006) | A stale saved choice gets TXT-FIX-SAVED only; reworded TXT-KEY-PROVIDER | `applicationLaunchReadinessNotice.ts` (`scope === 'HOST_CAPABILITY'`), both locale files (EN text only for the key line) | Done. IMP-50, IMP-53 N1, N2, IMP-54, IMP-55 |
| BEH-004 (AC-003) | Saving another runtime/model makes the application runnable | 732's per-slot Save; notice and gate follow the response | Done. IMP-36 (server: PUT then RUNNABLE), IMP-32 (stored choice read back from the node) |
| BEH-005 (AC-010) | Definition errors still quarantine | same readiness (package scope and definition checks) | Preserved. IMP-42, IMP-23 |
| BEH-006 (AC-011) | Standalone host fails fast | selected-mode throw of `ApplicationSetupRequiredError` | Preserved. IMP-42 |
| BEH-007 | Application settings unchanged | `ApplicationConfigurationSection.vue`: only the action row's classes | Preserved. IMP-39 |
| BEH-009 (AC-021, AC-031) | Save/Cancel stays in view next to the change | classes on the agent action row (panel) and the settings row (`actionRowClasses`) | Done. IMP-32 (one view holds Enter, the reason and the Settings row, EN and zh-CN; no overlap; Configure panel), IMP-30 M17..M21 |
| BEH-010 (AC-028) | Plain words for a gone or refused choice, no stuck loading | `ApplicationExecutionResourceSlotEditor.vue` (`selectionProjectionError`, `agentLineSaysGone`), `ApplicationTeamLaunchProfileEditor.vue` (`choiceUnavailable`), `buildDraftFromView` | Done. IMP-39, IMP-32 step 4, IMP-30 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Ticket diff against `e787c3a0dd`, without `tickets/` (`git diff --stat e787c3a0dd HEAD -- . ':!tickets'`):

- Contract: `autobyteus-application-sdk-contracts/src/execution-resources.ts` (`ApplicationLaunchIssueCause`).
- Server: `application-definition-runtime-readiness.ts`, `application-launch-host-capability-validator.ts`, `application-current-model-selection-guard.ts`, `application-provider-credential-readiness-adapter.ts`; docs `docs/modules/applications.md`, `application_orchestration.md`; unit tests, three e2e files with one helper; `tests/architecture/application-framework-boundaries.test.ts` (counts the two new components, 22 → 24).
- Web new: `utils/application/applicationLaunchReadinessNotice.ts`, `components/applications/setup/ApplicationLaunchReadinessNotice.vue`, `ApplicationRuntimeSignInFix.vue`.
- Web changed: `ApplicationLaunchSetupPanel.vue`, `ApplicationExecutionResourceSlotEditor.vue`, `ApplicationTeamLaunchProfileEditor.vue`, `ApplicationConfigurationSection.vue`, `utils/application/applicationLaunchProfile.ts` (`adoptCheckedLaunchView`, the gone-choice draft), `applicationSetupGate.ts`, `composables/useApplicationLaunchSelectionPreviews.ts`, `localization/messages/en|zh-CN/applications.ts` (42 keys each).
- IR-004 only (`git diff b80ee5774c 4ae48d0fcd`, 9 files): `runtime-management/agent-runtimes/agent-runtime-status-service.ts` and its unit test; `ApplicationRuntimeSignInFix.vue`, `applicationLaunchReadinessNotice.ts` and their specs; the two locale files; `test-support/applicationSetupFixtures.ts` (`tEn` also reads Studio's runtime texts; the fake `signIn` answers `true`).
- Tests and probe: specs beside each file, `test-support/applicationSetupFixtures.ts`, `tests/e2e/application-setup-without-default-runtime-probe.mjs` (`pnpm test:e2e:application-setup-without-default-runtime`).

File sizes, `wc -l` (non-empty lines), base → now:

| File | Before | After | Note |
| --- | --- | --- | --- |
| `ApplicationLaunchSetupPanel.vue` | 465 (431) | 500 (463) | the design's limit of 500: met |
| `ApplicationExecutionResourceSlotEditor.vue` | 406 (387) | 405 (387) | |
| `ApplicationTeamLaunchProfileEditor.vue` | 514 (488) | 515 (489) | the one prop; under 500 non-empty, over 500 raw before this ticket (FU-005) |
| `ApplicationConfigurationSection.vue` | 105 (98) | 110 (103) | |
| `applicationLaunchProfile.ts` | 391 (354) | 420 (383) | |
| new: notice util / notice view / sign-in fix | — | 168 / 73 / 118 (108) | |
| `agent-runtime-status-service.ts` (IR-004; before = `b80ee5774c`) | 417 (385) | 423 (390) | |

## Important Assumptions

- The shape a node returns for a signed-out Codex is the one the server e2e proves (scripted CLI). The browser probe cannot get a real one here.
- "Cancel" on an agent that was kept by Check again goes back to the view the user edited from, until the next load or save (SR-007, accepted).
- SR-009 "pinned to the bottom of the visible area": the Configure panel's scroller has its own bottom padding, so there the row sticks at `-bottom-5`, flush with the panel's edge; `-mx-1 px-1` keeps field focus rings from showing beside it.
- A saved team that is gone gets the same empty draft the editors would set themselves, so it does not read as an unsaved change (found by the probe, `a16a9d1dca`).
- Check again drops its own answer when a Save or Reset answered while it was reading: theirs is the newer one.
- CR-006: "slots with capability issues" is implemented as `scope === 'HOST_CAPABILITY'`, not as "the issue has a `cause`". Both leave a stale saved choice out. They differ only for the three capability issues that carry no `cause` (model list unreadable, workspace missing, credential unknown): these keep "Choose another", which AC-008 requires beside TXT-OTHER.
- CR-005: after a sign-in from the application page on a node that never checked, that runtime's row in Settings → Agent Runtimes holds its version and (once finished) its account, but no newest version until the next check. This follows from the design's "reads nothing else, sets no `checkedAt`".

## Known Risks

- After ticking Reddit at 1280×800 (AC-021), the checkbox itself is no longer visible: in English the header grows 24 px when the reason appears and moves it just below the view (732's behavior, left as it is on the Solution Designer's word); in Chinese the pinned row covers it. Enter, the reason and the Save/Cancel row are all in that view.
- In English, the reason "Can't run yet: Codex App Server isn't signed in." wraps its last word to a second line in 732's header column at 1280 px (header unchanged here).
- The sign-in is now run against the real `codex` CLI signed out (start, decline, try again, cancel; IMP-54), not to a completed account sign-in; Claude's command with Check again against a real Claude was not run by me. The refused state is staged by answering the mutation in the browser (the node's real refusals, busy or not installed, are momentary).
- A read of the installed version that is slow keeps the button disabled that long; no spinner is added.
- A failed agent Save still shows the request's error text in that card and reloads the setup, as 732 does (reload: FU-007). The not-runnable and stale states do not go through it.
- `autobyteus-web/docs/applications.md` (§ the launch setup panel, about lines 158-190) still says "Issues show as plain sentences" and that an invalid saved override "stays visible with issue detail", and does not describe the notice, Check again or the pinned rows. The design's Change Scope names only the two server docs; for Delivery's documentation sync.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (server) plus `Behavior Change` (notice and texts on 732's page)
- Reviewed root-cause classification: `Missing Invariant` (server) and `Boundary Or Ownership Issue` in texts
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the panel stays the one owner of the slot state and requests; the notice only asks (`check-again`); the web reads `cause` and `code`, never `message`, for display.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (the raw issue box, the raw preview and gate sentences and the previews' `error` field, `hasEffectiveResourceSelection`, the empty `primaryActionClasses`; IR-004: the unreachable `refresh()` before `signIn()`, the two copies of the installed-version read)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes` (the AC-021 finding)
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes` (table above; no file crosses 500 non-empty lines)
- Notes: the panel sits at 500 raw lines, so its next addition needs the split the design names (`useApplicationLaunchSetup`).

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected`
- Design-spec decision reference: `design-spec.md` § Persisted Data / State Transition Decision
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: no stored shape changed; `cause` is an optional response field, never stored
- Migration implementation and focused checks, only when `Migration Required`: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Linux 6.12 (linuxkit container), running as **root** (see FU-008, FU-010), Node v22.23.5, pnpm 10.28.2 (`export PATH="/tmp/pnpm-shim:$PATH"`), Chromium at `/usr/bin/chromium`, `gitleaks` in `/root/.local/bin`.
- Server e2e run under `env -i` with a scratch `HOME`. The probes need `pnpm -C autobyteus-server-ts build` first (rebuilt for IR-004). Real provider keys were not used.
- Lead Radar 1.0.0 for the probe: `--lead-radar-package=/tmp/ev55/lead-radar-package`, a copy of `dist/importable-package` of the `autobyteus-lead-radar` worktree at `06bf650`.
- Not committed on purpose: the mode-only changes to `autobyteus-web/docker-compose.yml` and `tickets/done/**/electron-*-latest.log`, and untracked `dist/` folders.

## Checks Run

Evidence is in `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/evidence/`. IMP-01..IMP-14 there belong to the retired pre-732 round and say nothing about this code.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-20 | `pnpm -C autobyteus-server-ts exec prisma generate` | `069aef6244` | Linux | test prerequisite | — | Pass | `IMP-20-prisma-generate.log` | `Generated Prisma Client` |
| IMP-21 | `pnpm -C autobyteus-application-sdk-contracts test && pnpm check:contract-dist` | `069aef6244` | Linux | contract package | BEH-003 | Pass | `IMP-21-contracts-test.log` | `# pass 11`, `# fail 0` |
| IMP-23 | `pnpm -C autobyteus-server-ts test:unit` (`env -i`) | `069aef6244` | Linux, root | whole server unit suite | all server | Fail: 1 mine (fixed, IMP-23e), 6 also on the base (FU-008, FU-009) | `IMP-23-server-unit.log`, `IMP-23b-*.log`, `IMP-23c-*.log`, `IMP-23d-*.txt` | `Tests  7 failed \| 9955 passed \| 15 skipped (9977)` |
| IMP-23e | the framework boundary test after counting the two new components | `898423e6ae` | Linux | `tests/architecture` | — | Pass | `IMP-23e-server-architecture-boundaries.log` | `Tests  20 passed (20)` |
| IMP-24 | `test:integration:prepare` then `test:integration` (`env -i`) | `069aef6244` | Linux, root | whole server integration | all server | Pass | `IMP-24-server-integration.log` | `Tests  560 passed \| 73 skipped (633)` |
| IMP-29 | startup and import e2e with the base's readiness file put over the fixed one, then restored | `da0ece15fb` + base file | Linux, real studio server, scripted Codex CLI | the defect | BEH-001, BEH-002; AC-001, AC-002 | Pass (red as intended) | `IMP-29-server-e2e-red-on-base.log` | `Tests  6 failed (6)`, `expected 503 to be 200` |
| IMP-30 | 23 one-edit web mutants, each against the notice, adoption, gate, panel, settings and team editor specs | `9129bd7ea4` + one edit | Linux, jsdom | the ticket's web logic | BEH-003, 009, 010; AC-021, 023, 028..031 | Pass (every mutant red) | `IMP-30-web-mutation.log` | `== BASELINE` `Tests  72 passed (72)`; every `== M1..M23` has failures |
| IMP-31 | one edit: `diagnostics.push(text)` for every issue; startup and import e2e | `da0ece15fb` + one edit | Linux | the scope split | BEH-001, 002 | Pass (red as intended) | `IMP-31-server-mutation-host-issue.log` | `Tests  6 failed (6)` |
| IMP-32 | `node tests/e2e/application-setup-without-default-runtime-probe.mjs --lead-radar-package=…` (real built node, Nuxt dev, Chromium 156, 1280×800, EN and zh-CN) | `9129bd7ea4` | Linux | the application page end to end | BEH-003, 004, 009, 010; AC-003, 005, 012, 014, 021, 023, 028, 029, 031 | Pass | `IMP-32-probe-result.json`, `IMP-32-probe-run.log`, 20 `IMP-32-{en,zh-CN}-*.png` | `"result": "Pass"`, `"findings": []`, `"oneViewShowsEnterReasonAndSaveCancelRow": true`; the view: `IMP-32-en-lead-radar-ryan-case-one-view.png` |
| IMP-33 | `pnpm -C autobyteus-server-ts typecheck` | `6c2f5209fb` | Linux | server | — | Pass | `IMP-33-*.log` | `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)` |
| IMP-34 | `vitest run tests/architecture` | `6c2f5209fb` | Linux | server and web source layout | — | Pass | `IMP-34-*.log` | `Tests  77 passed (77)` |
| IMP-35 | `python3 -m unittest discover -s scripts/tests` | `6c2f5209fb` | Linux, root | repository scripts | — | Fail: 1 also on the base (FU-010) | `IMP-35-*.log`, `IMP-35b-*.log` | `Ran 278 tests`, `FAILED (failures=1, skipped=3)` |
| IMP-36 | `vitest run` of the two setup e2e, `tests/e2e/applications`, reload-repair and import-codex-launch | `6c2f5209fb` | Linux, real studio server | readiness, setup routes, launch refusal | BEH-001, 002, 004, 005; AC-001..AC-004, AC-007 | Pass | `IMP-36-*.log` | `Tests  65 passed \| 4 skipped (69)` |
| IMP-37 | `cd autobyteus-web && node scripts/typecheck.mjs` | `f19a9953c5` + the fix in progress | Linux | web | — | Fail: 2 new errors in my spec, fixed in `8ab9d66025`; see IMP-44 | `IMP-37-*.log` | `test-file errors: 87 in 36 files (baseline 85 in 35 files)` |
| IMP-38 | the three web guards | `29d8bbdc07` | Linux | web | — | Pass (again in IMP-45) | `IMP-38-*.log` | `Passed` |
| IMP-39 | `pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2` | `29d8bbdc07` | Linux, jsdom | whole web suite | all web; AC-004..AC-008, AC-012, AC-013, AC-023, AC-028..AC-030 | Fail: 1 flaky test, also on the base (FU-011); every other test passed | `IMP-39-*.log` (excerpt), `IMP-39b-*.log` | `Tests  1 failed \| 6700 passed \| 3 skipped (6704)` |
| IMP-40 | `pnpm -C autobyteus-web codegen:check` | `9129bd7ea4` | Linux | generated GraphQL | — | Pass | `IMP-40-*.log` | `generated/graphql.ts is current.` |
| IMP-41 | `pnpm check:contract-dist` | `9129bd7ea4` | Linux | tracked contract dist | — | Pass | `IMP-41-*.log` | `[check:contract-dist] PASS` |
| IMP-42 | `vitest run tests/unit/application-platform tests/unit/application-orchestration` | `9129bd7ea4` | Linux | readiness, validator, guard, adapter, lifecycle | BEH-005, 006; AC-008, AC-010, AC-011 | Pass | `IMP-42-*.log` | `Tests  256 passed (256)` |
| IMP-43 | `vitest run tests/app-data-migrations` | `9129bd7ea4` | Linux | the base's new migrations (merge rule) | — | Pass | `IMP-43-*.log` (excerpt) | `Tests  695 passed (695)` |
| IMP-44 | `cd autobyteus-web && node scripts/typecheck.mjs` | `9129bd7ea4` | Linux | web | — | Pass | `IMP-44-web-typecheck-final.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-45 | the three web guards | `9129bd7ea4` | Linux | web | AC-012 | Pass | `IMP-45-web-guards-final.log` | `[audit:localization-literals] Passed with zero unresolved findings.` |

| IMP-46 | `vitest run` of the runtime status, update-notification, runtimes resolver and composition unit tests | `4ae48d0fcd` | Linux | `AgentRuntimeStatusService` and its readers | AC-006 | Pass | `IMP-46-*.log` | `Tests  179 passed (179)` |
| IMP-47 | `vitest run` of the runtimes GraphQL e2e and the runtime update-notification e2e (`env -i`) | `4ae48d0fcd` | Linux, real studio server, scripted CLIs | sign-in, update and check mutations | AC-006; other runtime behavior preserved | Pass | `IMP-47-*.log` | `Tests  17 passed (17)` |
| IMP-48 | `pnpm -C autobyteus-server-ts typecheck` | `4ae48d0fcd` | Linux | server | — | Pass | `IMP-48-*.log` | `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)` |
| IMP-49 | `vitest run tests/architecture` | `4ae48d0fcd` | Linux | source layout | — | Pass | `IMP-49-*.log` | `Tests  77 passed (77)` |
| IMP-50 | web specs of `components/applications`, `utils/application`, the application stores and Settings → Agent Runtimes | `4ae48d0fcd` | Linux, jsdom | the application pages and the shared sign-in | AC-004..AC-008, AC-012, AC-023, AC-028..AC-030 | Pass | `IMP-50-*.log` | `Tests  191 passed (191)` |
| IMP-51 | `pnpm -C autobyteus-web typecheck` | `4ae48d0fcd` | Linux | web | — | Pass | `IMP-51-*.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-52 | the three web guards | `4ae48d0fcd` | Linux | web | AC-012 | Pass | `IMP-52-*.log` | `Passed with zero unresolved findings` |
| IMP-53 | 17 one-edit mutants of the SR-010 logic, each against its owning spec | `e112552edf` + one edit | Linux | sign-in start, sign-in fix, choose-another rule | CR-004..CR-006 | Pass (every mutant red) | `IMP-53-*.log` | `17/17 mutants red; survivors: []` |
| IMP-54 | `probes/imp-signin-states.mjs`: built node, Nuxt dev, Chromium; real `codex` signed out; update checks off; EN, zh-CN, 420 px | `4ae48d0fcd` | Linux | the notice on a real node | AC-006, AC-008, AC-028; CR-004..CR-006 | Pass | `IMP-54-*.log`, 10 `IMP-54-*.png` | `neverChecked.after.node.operation.state` `RUNNING` with `checkedAt` null; `declined.page.problem`; `refused-*.page.command`; `stale-*.notice.fixes` |
| IMP-55 | `node tests/e2e/application-setup-without-default-runtime-probe.mjs --lead-radar-package=…` again (its stale-choice step is reached by CR-006) | `4ae48d0fcd` | Linux | the application page end to end | as IMP-32 | Pass | `IMP-55-*.log`, 2 `IMP-55-*.png` | `"result": "Pass"`, `"findings": []` |

`9129bd7ea4`, `da0ece15fb` and `8ab9d66025` hold the same source (later commits change only ticket documents). IMP-22 is superseded by IMP-33. After SR-010: IMP-30's mutants of files SR-010 did not change, IMP-23, IMP-24, IMP-36, IMP-39..IMP-43 stand; IMP-32, IMP-33, IMP-34, IMP-44 and IMP-45 are superseded by IMP-55, IMP-48, IMP-49, IMP-51 and IMP-52. The whole suites ran once for this ticket (IMP-23, IMP-24, IMP-39) and were not repeated; codegen and contract-dist were not rerun (no schema, operation or contract change).

### Base merged this round: the rerun plan

- Merge commit `8fa517c1eb` (`origin/personal` `e787c3a0dd`), no conflicts. Validated before it: `069aef6244` (IMP-20..IMP-24) and `898423e6ae` (IMP-23e).
- Sets (`TESTING.md` § after a base refresh): own = this ticket's files; incoming = 540 files (extensions, private network, phone setup, tool lists, beta.12, tickets); both = `autobyteus-web/package.json` only (version and one script line); resolved by hand: none.
- 1, cheap gates: server typecheck IMP-33; web typecheck IMP-37 then IMP-44; codegen check IMP-40 (the base changed GraphQL operations); contract dist IMP-41; guards IMP-38 then IMP-45.
- 2, tests of *both*: the probe script line, covered by IMP-32.
- 3, the ticket's own tests exercising incoming files, and all its unit specs: IMP-42 (server), IMP-39 (web). The Solution Designer also asked for `tests/architecture` (IMP-34), the script tests (IMP-35), the web suite (IMP-39) and the probe (IMP-32).
- 4, incoming tests exercising the ticket's files: none found beyond the above.
- 5: the base added two app-data migrations, so the migration tests (IMP-43) and the ticket's startup and import e2e (IMP-36) ran again. No lockfile, setup, config or Prisma change.
- Stands from before the merge: IMP-20, IMP-21, IMP-23 (with 23b..23e), IMP-24.

### Not run, and why

- A completed account sign-in from the button (AC-006) and Claude's command with Check again against a real Claude (AC-007): I did not link or use an account. API/E2E's API-10 ran the completed Codex sign-in on the IR-003 code.
- API/E2E's own cases API-11, API-12 and API-16 (the reviewer's rerun list): left to API/E2E; IMP-54 is my self-check of the same states.
- AC-009: autobyteus-36's API-24 rerun with released Lead Radar 1.0.0 on a node without a Codex login (API/E2E; its result goes to the Project Task Manager with delivery).
- The whole server e2e suite and the phone probe `test:e2e:mobile-shell` (`TESTING.md` gives both to API/E2E; whether the application pages count for the phone bundle is its call). `native-application-tool-search` e2e is gated.
- Narrow and mobile widths of the pinned rows; the notice at 420 px was looked at only in the refused-sign-in state (IMP-54).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the application page `/applications/:id` before entry and the in-app Configure panel.
- Approved UI/UX, interaction, requirement, or design references: requirements § UI, Interaction, And Experience Requirements and § UI texts; design § SR-009; autobyteus-732's page.
- Existing design system, shared components, and adjacent product surfaces reviewed: 732's cards, amber reason text and buttons; Settings → Agent Runtimes' sign-in (reused).
- Testing guideline or development / preview instructions and rendered surface used: the browser probe (`TESTING.md`): a probe-owned built node and Nuxt dev server, headless Chromium, 1280×800, English and zh-CN. Lead Radar is the real 1.0.0 package; "Brief Studio" there is the configuration fixture under that name (the server e2e uses the bundled one). No user's AutoByteus was touched.
- States, layouts, viewports, and interactions inspected: signed-out notice; Check again with an unsaved change; choosing another runtime and Save; Lead Radar runnable, tick Reddit, Save, Enter; a saved team that is gone; pinned rows with an agent card taller than the view, with two changed parts at once, and in the Configure panel (reduced window heights, recorded in the result).
- Visual or interaction issues found and corrected: a gone saved team read as "Save or cancel your changes first." (fixed); the Save/Cancel row about 390 px out of view in Ryan's case (SR-009); in the Configure panel a 20 px see-through strip under the pinned row and a focus ring beside it (fixed); IR-004: the command broke across two lines at 420 px (fixed).
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-55 (as IMP-32 before it, it rewrites one response, `GET …/execution-resource-configurations`, to stage the signed-out, gone-choice and runnable states; saves and their answers are real). IMP-54, on a real node with no rewritten readiness: never-checked node → waiting (started from the keyboard), declined, try again, cancel, refused (staged), stale saved choice, provider key missing; EN and zh-CN. The check-failed state of "Check again" is component-tested only.

## Downstream Coverage Hints / Suggested Scenarios

- Rerun API-11 (declined sign-in), API-12 (button right after start and with update checks off) and API-16 (stale saved choice); my `probes/imp-signin-states.mjs` shows what to expect.
- The sign-in fix's template and start changed, so API-10 (completed sign-in) and API-13 (node that cannot open a browser) are reached by IR-004 too.
- A node with a signed-out Codex (or no CLI): Brief Studio and Socratic after a fresh start, an import and a reload: available, notice, launch 409; then another runtime and Save, or sign in from the notice, and enter with no restart.
- Lead Radar 1.0.0 (AC-009): switch `leadFinder` to Claude or a native model, save, set `tavilyApiKey`, enter.
- Check again with an unsaved agent change and an unsaved setting (AC-029), and with the node stopped (the plain failure line).
- Delete a shared agent or team a slot was saved to: plain line once, "Use the app's agent" works, no ID anywhere.
- A definition error still quarantines (AC-010); the standalone host still fails at startup (AC-011).
- zh-CN, and narrow widths for the pinned rows.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent executable coverage of AC-001..AC-009, AC-012..AC-014, AC-021, AC-023, AC-028..AC-031, including the real-runtime and real-application checks under Not run. AC-015 (docs sync) and the web doc above are Delivery's.
