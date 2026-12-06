# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-732; founder's words 2026-12-04; reproduction R1, R2) | N/A | N/A | Ready for Approval | BEH-001…BEH-010; REQ-001…REQ-010; AC-001…AC-008 | Shown to the founder with mockups; he chose to design the UI first with the Product Team (Product Design Requested) |
| SR-002 | Requirements | Product Team's founder-approved UI/UX design (round 3), Solution Designer reviews rounds 1–2; founder's additions in this conversation (DEC-013 run list, short folders, agent fixed, Default/Custom folder) | N/A | Ready for Approval | Approved | BEH-001…BEH-012; REQ-001…REQ-013; AC-001…AC-011; SCN-001…SCN-009; UC-001…UC-008 | Integrated; requirements approved; architecture design next |
| SR-003 | Design | Architecture design; data contract and folder move shown to the founder, who delegated the decision (2026-12-05: "you decide…") | N/A | Requirements Approved; design not started | Requirements Approved (unchanged); design `Ready` | REQ-001…REQ-013 (design only) | Architecture Design Complete, Large / High; routed to architecture review |
| SR-004 | Design | Architecture review ARCH-REV-001 (Fail, Design Impact), `design-review-report.md` | AR-001…AR-010 | Design `Ready` (SR-003) | Design `Ready` (revised) | REQ-007, REQ-011, REQ-012, REQ-013 (design only) | All ten findings resolved in the design; back to architecture review round 2 |
| SR-005 | Design | Architecture review ARCH-REV-002 (Fail, Design Impact, 9.6) | AR-011…AR-013 | Design `Ready` (SR-004) | Design `Ready` (revised) | REQ-011, REQ-013, REQ-004 (design only) | Held-state consumers, devkit `config`, route timing resolved; back to review round 3 |
| SR-006 | Design | Implementation engineer, Design Impact: devkit `config` on a fresh data dir (2026-12-05) | N/A | Design `Ready` (SR-005, review Pass) | Design `Ready` (revised) | REQ-013 (design only); preserved devkit `config` behavior | `config` is ready when nothing waits for the move; narrow re-review of the delta |
| SR-007 | Design | Implementation engineer, Design Impact: a single-run stop of an app run never reaches the app scope (2026-12-05) | N/A | Design `Ready` (SR-006, review Pass) | Design `Ready` (revised) | REQ-011 (design only) | The studio terminate routes app-owned runs to the host's `terminateRunBinding`; `STOPPING` removed; narrow re-review |
| SR-008 | Design | Implementation engineer, Design Impact: the run lookup holds only open bindings (slice 5, 2026-12-05) | N/A | Design `Ready` (SR-007, review Pass) | Design `Ready` (revised) | REQ-011, AC-011 (design only) | The lookup lives as long as the binding record; narrow re-review |
| SR-009 | Design | Code review CRR-001 (Fail, Design Impact), `code-review-report.md` | CR-001, CR-003, CR-004 (CR-002 is the implementation's local fix) | Design `Ready` (SR-008) | Design `Ready` (revised) | REQ-004, REQ-009, REQ-011 (design only) | Settings in the default layout; default folder path field; ended_as replaces ended_while_working |
| SR-010 | Design | Failure-origin review CRR-003 of API/E2E AF-001 (2026-12-06) | AF-001 | Design `Ready` (SR-009) | Design `Ready` (revised) | REQ-011, AC-011 (design only) | App input records the run's title; Agent activity's request filled |
| SR-011 | Design | Failure-origin review CRR-005 of API/E2E AF-002 (2026-12-06) | AF-002 | Design `Ready` (SR-010) | Design `Ready` (revised) | REQ-013; preserved startup (design only) | Platform-state list separated from the folder record |

## Revision Entries

### SR-001 — Leave without stopping, a visible way back, explicit Stop, simplified application page

- Phase and classification: Requirements, `Initial Baseline`
- Triggering input: Task autobyteus-732 (founder's words and screenshot); Applications PTM input via PM (Lead Radar keeps its state in its backend); founder in this conversation, 2026-12-04: "you get out of this application doesn't necessarily mean that the application is stopped completely" and "the application configuration page should be simplified quite a lot … technical details … Do we really need that?"
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements `Ready for Approval`; design not started
- IDs affected: all (baseline)
- Scenario basis: SCN-001…SCN-007, all `Supported Normal Scenario`
- Why recorded: first baseline shown to the founder for approval
- Canonical sections: requirements-doc.md (all); investigation-notes.md (all)
- Supplemental artifacts: `evidence/repro/application-full-mode-repro.mjs`, `evidence/repro/r1/`, `evidence/repro/r2-setup/`, `evidence/mockup/A…E`
- Product design evidence: requested from the Product Team (see `product-design-request.md`); none returned yet
- Intended behavior changed: `Yes` (new baseline)
- Approval impact: pending the founder
- Affected design/review basis: N/A
- Post-design classification: N/A
- Applied handoff-rule outcome: the founder chose to design the UI first, with the Product Team ("lets first work on the UI design"; "product team", 2026-12-04). Classified `Product Design Requested` (New Request); sent with `delegate_task` to `/product_team` (team run `product_team_a6af496d754c4a54841892a00a332fab`, coordinator `product_ui_ux_designer_b00a9f17af3a48c4afd1fd7a94ba0458`); record `product-design-request.md`. No handoff rule covers Product Design.
- Remaining gaps: DEC-002, DEC-003, DEC-004, DEC-012 are now settled through the Product Team's design with the founder
- Next action: on the Product Team's founder-approved result, integrate it into the requirements (SR-002), record approval, then architecture design

### SR-002 — Approved UI/UX integrated; requirements approved

- Phase and classification: Requirements, `Product Design Integration` (user-approved Product result) plus founder's changes to intended behavior
- Triggering input:
  - The Product Team's approved package: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md`, VIS-001…VIS-024, design repository `personal` @ `44dc73f0`. Founder's approval after round 3, 2026-12-04.
  - My reviews, round 1 (5 changes) and round 2 (1 change), approved; recorded in `product-design-request.md`.
  - The founder in this conversation, 2026-12-04:
    - DEC-013 (app runs out of the run list; switch in the Settings Applications card);
    - short folders in this ticket;
    - no "use a different agent";
    - Default/Custom folder only;
    - why `workspace` (answered).
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: requirements `Ready for Approval` (SR-001); design not started
- Current authoritative requirements/design status: requirements `Approved`; design in progress
- IDs affected:
  - REQ-001, REQ-003 and AC-001, AC-002 rewritten (round 3: beside the navigation, Full screen optional, "← AutoByteus" only in Full screen, no "Running" word);
  - REQ-005, REQ-006 and REQ-007 refined;
  - REQ-009 rewritten;
  - REQ-011 made firm;
  - REQ-012 now also covers team runs;
  - new AC-011, SCN-009, UC-008, DEC-015…DEC-017;
  - DEC-002, DEC-003, DEC-004, DEC-012 and DEC-013 decided.
- Scenario basis: SCN-001…SCN-009, all `Supported Normal Scenario`
- Why recorded: the approved design defines the intended UI; requirements reconciled to it
- Canonical sections: requirements-doc.md (Status, Problem, Behavior, Scope, Requirements, ACs, Scenarios, UI, Data Continuity, Contracts, Supplements, Decisions, Traceability, Readiness)
- Supplemental artifacts: the Product-owned approved UI/UX package (linked, not copied); `evidence/mockup/` superseded
- Product design evidence: approved, with the founder's confirmation reference in its spec; Product ticket closed and integrated by the Product Team. That work had no Task of its own to close: it is part of autobyteus-732.
- Intended behavior changed: `Yes`
- Approval impact:
  - Founder's decisions: by his design approval.
  - Requirements: approved by the Solution Designer within that direction, and the founder was told in this conversation.
  - DEC-014's migration mechanism: shown to the founder with the design.
- Affected design/review basis: N/A (design starts now)
- Post-design classification: N/A
- Applied handoff-rule outcome: none (architecture design continues in this role)
- Remaining gaps: ASM-001 (hidden iframe in Electron), Stop holding, migration: all for design and validation
- Next action: architecture design (reading gate), data contract and migration first, shown to the founder

### SR-002 addendum (2026-12-05): design round 4 integrated

- The founder approved design round 4: Enter always opens beside the navigation, and Full screen lasts one visit and is the app alone with one floating AutoByteus button. My review round 3 approved it with 4 text fixes, which were applied. Product Team design repository `personal` @ `b8408807`; ticket closed by the Product Team.
- Requirements changed within the founder's approval: REQ-001, REQ-002 and REQ-003; AC-001 and AC-002; BEH-001 and BEH-002; SCN-002; DEC-003 and DEC-005. The approval stands, since it is the founder's own design decision.
- Design impact: the stored "Full screen choice" (record J) is removed from the data contract.

### SR-003: Architecture design complete

- Phase and classification: Design, `Initial Design` (Architecture Design Complete)
- Triggering input:
  - Approved requirements SR-002 and its round-4 addendum.
  - The founder's answer to the stored-data question, 2026-12-05: "you decide, i think you understand the projects very well, you i think you can reasonable about the reasonable solutions".
- Triggering finding IDs: N/A
- Prior status: requirements `Approved`; design `Draft` (data contract and migration only)
- Current status: requirements `Approved` (unchanged); design `Ready`
- IDs affected: none in the requirements. The design covers REQ-001…REQ-013 and AC-001…AC-011.
- Contract corrections after the founder saw the plan (from investigation A-11, A-20), decided by the Solution Designer under the founder's delegation:
  - B: `runtime/` keeps everything. The SDK gives an app backend that folder (`storage.runtimePath`), so files there may be the app's own. The migration moves no files. Past runs keep `…/<short>/runtime`; only new runs use `workspace/`.
  - Migration step 5 (move files) is removed. The rewrite becomes a folder-prefix rewrite.
  - F is a feed of its own (`/ws/applications/running`), since `/ws/run-status` is per run.
  - D is written from the run observer's working state. Working phases are added to the run lifecycle observation, giving one owner for E, F and D.
  - C has no `stopped_at` (no reader).
- Canonical sections: `design-spec.md` (all); `investigation-notes.md` A-09…A-20
- Supplemental artifacts: unchanged
- Intended behavior changed: `No`
- Approval impact:
  - Requirements: none.
  - Design: the founder delegated it; the corrections are reported to him with this result.
- Affected design/review basis: first design; no review yet
- Post-design classification: `task_size=Large`, `architectural_risk=High` (design-spec, Task Size And Architectural Risk)
- Applied handoff-rule outcome: rule "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer`
- Remaining gaps:
  - ASM-001: the hidden iframe in Electron, proven by the probe.
  - Classification of the 11 earlier migrations, done against code in implementation.
- Next action: independent architecture review

### SR-004: Architecture review round 1 findings resolved

- Phase and classification: Design, `Design Impact` (review findings)
- Triggering input: `design-review-report.md` ARCH-REV-001, Fail, score 8.8; findings AR-001…AR-010; premises MP-001…MP-005 (all reachable, checked).
- Prior status: design `Ready` (SR-003). Current status: design `Ready` (revised). Requirements unchanged and `Approved`.
- Resolutions (design-spec sections marked **(SR-004)**):
  - **AR-001:** a `STOPPING` lifecycle phase, emitted by `AgentRunService.terminateAgentRun` and `TeamRunService.terminateTeamRun` before the interrupt, freezes the observer's working state. D is the frozen value. Walk and fixture added (evidence A-22).
  - **AR-002:** the feed carries `stoppedApplicationIds` (from record C). Pages are closed only for those apps. A failed start keeps the page and shows "couldn't start". A backend stopped for another reason leaves the page as today.
  - **AR-003:** the Enter actions are named: card Enter, page Enter, running row, Try again. A route alone never enters. It attaches a new page only when the feed lists the app as RUNNING, and otherwise shows the application page.
  - **AR-004:**
    - the capability `application_storage` is held at the allocation owner (`ApplicationFolderStore` → `requireApplicationStorageReady()`);
    - the platform enters `held` instead of preparing storage;
    - reads without an A row are defined (`null` / `ABSENT`; `require…` throws for paths that need existing storage);
    - the devkit `config` runs the pending app-data migrations;
    - an A row under another name is warned about and left alone (evidence A-23).
  - **AR-005:** every construction site is named (`build-application-platform-runtime.ts`, `standalone-application-configuration.ts`). The process defaults and `getInstance` / `getApplicationStorageLifecycleService` are removed (evidence A-21).
  - **AR-006:** a lane closed as stopped refuses with `APPLICATION_STOPPED` and the stopped message, the same text as the launcher's error.
  - **AR-007:** a new `onStatusChanged` listener on `ApplicationEngineStateRegistry`; the file is added.
  - **AR-008:** the server-side read-only decision is stated: the server refuses delete only; input and model settings are read-only in the web, which all clients of one release share.
  - **AR-009:** REQ-001 governs the stale UXJ-002 line; stated in the guidance.
  - **AR-010:** step 6 rewrites `workspaceRootPath` in saved launch overrides (`launch_profile_json`), one transaction per app, using the mapping of every renamed app. Fixtures added. `custom-provider-readable-id` is classified.
- Intended behavior changed: `No`. Each resolution realizes REQ-007, REQ-011 or REQ-013 as approved.
- Approval impact: none. The founder delegated the design.
- Classification: unchanged, `Large` / `High`.
- Applied handoff-rule outcome: revised package → `/architecture_reviewer` (round 2)
- Remaining gaps: ASM-001 (Electron probe).

### SR-005: Architecture review round 2 findings resolved

- Phase and classification: Design, `Design Impact` (review findings)
- Triggering input: `design-review-report.md` ARCH-REV-002, Fail, score 9.6. Findings AR-011 (Low), AR-012 (Medium), AR-013 (High); MP-006, MP-007; AR-001…AR-010 verified resolved.
- Resolutions (design-spec, marked **(SR-005)**):
  - **AR-013: each consumer of the held state is stated.**
    - `prepareBeforeListen` returns normally and `recoverAfterListen` resolves from `held`, so there is no startup lockout.
    - `ApplicationRunOwners.folderOwner` returns no owner without reading A while held: app folders are listed unlabeled, and app runs stay hidden through the run lookup.
    - Agent activity answers with the capability text; the feed sends an empty list.
    - Walks were added.
  - **AR-012:** the devkit `config` runs no migration. It reads capability readiness and refuses while `application_storage` is not ready: "Start the application host once to prepare this data folder."
  - **AR-011:** the `?view=app` route rule decides after the feed's first message.
  - **Review residual notes, also closed:**
    - a later `WORKING` clears a frozen STOPPING value;
    - every explicit host end of a binding (the app's own `terminateRunBinding` included) reads the working state for D.
- Intended behavior changed: `No`. Approval impact: none. Classification unchanged (`Large` / `High`).
- Applied handoff-rule outcome: revised package → `/architecture_reviewer` (round 3)
- Review result (2026-12-05): ARCH-REV-003 (round 3) **Pass**, 10/10, no open findings; classification `Large` / `High` unchanged (`design-review-report.md`). The reviewer handed the package to `/implementation_engineer`. Informational for the Solution Designer: no repeated handoff.

### SR-006: devkit `config` on a fresh data dir

- Phase and classification: Design, `Design Impact`, raised by the implementation engineer (run `implementation_engineer_dfa476d3c852400c90affbdc93e36420`).
- Finding: under SR-005, a brand-new data dir that no host has started has no record of the folder migration. So `config` would refuse there, breaking the devkit README ("whether or not the host is running", `autobyteus-application-devkit/README.md:53-54`) and the export tests' fresh data dirs (`application-config-export.test.mjs` `data-kinds`, `data-rule`). The implementer's first option (refuse everywhere) would change behavior the devkit promises.
- Decision (Solution Designer, within the design delegation): `config` treats application storage as ready when the runner says so, **or** when no folder under `applications/` other than `_global` lacks an A row, meaning nothing waits for the move. That is a current-schema fact, read by `ApplicationFolderStore.listUnrecordedFolderNames()`. Only an older devkit's data dir that still holds a long-named folder is refused once ("Start the application host once to prepare this data folder."). It still runs no migration (one writer, AR-012). The race with a host starting at the same moment is covered by the A row being written before the folder exists.
- Requirements: unchanged. The README line and the devkit test stay as they are.
- Canonical sections: design-spec migration plan ("What `config` may do"), validation rows, file mapping.
- Classification unchanged (`Large` / `High`). Route: the delta goes to `/architecture_reviewer` for a narrow re-review; the implementation engineer is told the decision (it asked).
- Review result (2026-12-05): ARCH-REV-004 (narrow round 4) **Pass**, 9.9/10. AR-014 (Low) was handed to the implementation engineer: migration step 1 must not re-identify a folder already recorded in A. It is folded into design-spec step 0 so that the design stays authoritative. Informational; no repeated handoff.

### SR-007: one stop path for app runs

- Phase and classification: Design, `Design Impact`, raised by the implementation engineer (slice 4; evidence A-24).
- Finding: the run view's and run row's stop use the studio's run services, which do not hold app runs. The app scope has its own. So SR-004's `STOPPING` never reaches the app's observer, and today such a stop does not even reach the app run.
- Options offered: (a) drop the single-run stop; (b) route it to the host.
- Decision (Solution Designer): **(b)**. Option (a) would change approved behavior: REQ-011 says "the run's own stop stays", and the UI spec says the run view's stop applies.
  - The studio `terminateAgentRun` / `terminateTeamRun` ask `applicationRunOf(runId)`, the same shape as their existing `peerRunOf` check, and stop an app-owned run through `host.terminateRunBinding`. It reads the working state before it detaches, so D is right.
  - A member run of an app team is stopped through its team; a terminate naming one is refused with `RUN_OWNED_BY_APPLICATION`.
  - The `STOPPING` phase is removed, because no path reaches it any more.
- Requirements: unchanged. Classification: unchanged (`Large` / `High`).
- Route: the decision goes to the implementation engineer (it asked); the delta goes to `/architecture_reviewer` for a narrow re-review.
- Review result (2026-12-05): ARCH-REV-005 (narrow round 5) **Pass**, 10/10, no open findings; AR-014 resolved in design step 0 and the migration code. The reviewer handed the package to `/implementation_engineer`.
- Design case recorded: `docs/design-cases.md` Case 2 gains "Again in autobyteus-732 (SR-004 → SR-007)": one service name standing for two instances. This is a project documentation change in this ticket's worktree, not a rule file.

### SR-008: the run lookup lives as long as the binding record

- Phase and classification: Design, `Design Impact`, raised by the implementation engineer (slice 5; evidence A-25). Slices 1–4 committed (`ae8af85f3c`, `27a2013972`, `f44b06e85c`, `4cf84baa46`).
- Finding: G's source, the run lookup, drops a binding's runs when the binding ends, and recovery rebuilds it only from open bindings. An ended app run would come back into the user's run list, deletable and writable, which defeats BEH-011 for most app runs.
- Decision (Solution Designer): the engineer's option A.
  - The lookup keeps an app's run IDs as long as the binding record exists: no removal at the terminal transition, and recovery rebuilds from all bindings.
  - Readers that mean "live" check the binding status (the ownership service already does; `applicationRunOf` gets the same check).
  - A removed app's entries answer no owner through the catalog check.
  - The lookup is a rebuildable index (`Discard or Rebuild`), so there is no migration: rows for runs that ended before the upgrade come back at the first startup's rebuild.
  - Option B (reading every app's binding table on each list) is rejected: it is held while application storage is held, and the user's list must not depend on it (AR-013).
- Requirements unchanged. Classification unchanged (`Large` / `High`).
- Route: the decision goes to the implementation engineer (it asked); the delta goes to `/architecture_reviewer` for a narrow re-review.
- Review result (2026-12-05): ARCH-REV-006 (narrow round 6) **Pass**, 10/10, no open findings. Accepted residual: on the upgrade's first start only, runs that ended before the upgrade show in the run list until recovery finishes. The reviewer handed the package to `/implementation_engineer`.

### SR-009: code review CRR-001 design points

- Phase and classification: Design, `Design Impact` from code review CRR-001 (round 1, IR-001 @ `8b842703bd`). CR-002 (dead code) is the implementation's Local Fix, in the same round.
- **CR-001 (High), kept pages lost on Settings.** Settings used its own layout, so going there unmounted the default layout, the host and every kept iframe.
  - Decision: every desktop page that can be visited while a page is kept renders in the default layout. Settings moves into it with `hostNavigation: false`, and the layout hides its left panel, drawer and strip for it, so Settings looks as today. `layouts/settings.vue` is removed.
  - A test guards the layout list (`/` and `/mobile` stay `layout: false`; neither is reachable while a page is kept).
  - The required test is the one code review asked for: Settings round trip with the same frame and text kept.
  - Rejected: a host above `<NuxtLayout>`. It would cover or be covered by the layout's stacking context, breaking the narrow-window drawer.
- **CR-003 (Low), default folder path.** New contract field L, `defaultWorkspaceRootPath`, on the launch configuration view, from record A. The Default folder row shows it whether or not a custom folder is saved.
- **CR-004 (question), failed runs after Stop.**
  - REQ-011 already defines Failed as "ended with an error", so this is decided within the approved behavior. No founder decision is needed.
  - Record D becomes `ended_as` (`DONE` | `STOPPED` | `FAILED`), written once at the terminal transition: `FAILED` when the binding was FAILED at its end, else `STOPPED` when a stop ended it while working, else `DONE`.
  - This also fixes a failed run that ends by itself. The SR-003 column `ended_while_working` was never released, so replacing it needs no migration.
- Also: the design case in `docs/design-cases.md` now names the code's method (`endRunBinding`), from the code review's doc note.
- Accepted residual (code review): the migration skips a released folder that has only `runtime/` (an app installed but never entered: no platform database, no identity). It warns and leaves it; the app gets a new short folder. No data is lost.
- Intended behavior changed: `No`. Classification unchanged (`Large` / `High`).
- Route: the revised package goes to the implementation engineer (the reviewer's stated path: implementation, then a targeted code re-review, then API/E2E).
- Review result (2026-12-05): ARCH-REV-007 (narrow round 7) **Pass**, 10/10, no open findings. Its notes were applied: the stale SR-003 sentence about "default 0" was removed. An ORPHANED binding is decided to show Done unless it was FAILED, since a restart is not a user's stop (DEC-011). The reviewer handed the package to `/implementation_engineer`.

### SR-010: Agent activity's request for app runs

- Phase and classification: Design, `Design Impact`.
  - Origin: API/E2E round 1 (API-REV-001), AF-001, test ARC-03 `expected '' to contain 'HOLD_TURN'`; confirmed by code review CRR-003.
  - Evidence: A-26.
- Finding: record E's `request` reads the run-history `summary`, which only Studio input paths write. App input never wrote it, so it was empty for every app run. My design assumed a write that does not happen for this kind of run: the same Principle 1 shape as SR-007.
- Decision (Solution Designer): option (a). The application execution scope's `postAgentInput` and `postTeamInput`, the one path of all app input including a launch's initial input, record the first accepted input text through their own run service's `recordRunTitle`. The catalog's first-non-empty rule applies. This also fills app-run rows in the run history when the switch is on.
  - Option (b), reading the first user message from run memory, is rejected: it would make a second derivation of the same title and read run files on each Agent activity query.
- Tests: an app-started single-agent run and a team run both show their request. No app fixture starts a single agent today, so the test adds one.
- Intended behavior changed: `No`. Classification unchanged (`Large` / `High`).
- Route: implementation → targeted code review of the record E change → API/E2E, starting with ARC-03 (the code reviewer's stated path). Narrow architecture re-review of this delta, in parallel.
- Review result (2026-12-06): ARCH-REV-008 (narrow round 8) **Pass**, 9.9/10. AR-015 (Low) is stated in the design's Persisted Data decision: app runs from before this build show no request (no placeholder). The reviewer handed the package to `/implementation_engineer`.

### SR-011: apps with a folder versus apps with platform state

- Phase and classification: Design, `Design Impact`.
  - Origin: API/E2E round 2 (API-REV-002), AF-002; confirmed by code review CRR-005.
  - Evidence: A-27.
  - Red tests: `application-removed-never-started-restart.e2e.test.ts`; E-004 of `remove-built-in-project-task-manager-startup.e2e.test.ts`; two standalone cases of `projects-startup-migration.e2e.test.ts`.
- Finding:
  - The design replaced the folder scan with "the known apps are the A rows". But install allocates A before an app has platform state, and removal keeps A.
  - Four recovery and reconciliation consumers still meant "has persisted platform state". A never-opened, removed app made startup fail (`PERSISTED_ONLY` → `NO_PERSISTED_STATE`).
  - This is the SR-007/SR-010 shape again: a word ("known") with a second meaning, and a consumer list not reconciled when a structure changed (Principle 11's derived-consumer check).
- Decision (Solution Designer): option (a). Two lists under their own names:
  - A rows = folders and identity;
  - `listApplicationIdsWithPlatformState()` = A rows whose `db/platform.sqlite` exists, the released meaning, for every recovery, reconciliation, dispatch-resume and cross-app store consumer. `listKnownApplicationIds` is removed.
  - Rejected (b): deleting the A row on removal changes record A's lifecycle and would lose the folder name a reinstall reuses.
  - Rejected (c): it leaves the mixed meaning in four places.
- Tests: the new red E2E and the two existing files pass. Live reconciliation right after removing a never-opened app shows no quarantined app.
- Intended behavior changed: `No` (today's behavior is restored). Classification unchanged (`Large` / `High`).
- Route: implementation → targeted code review → API/E2E (the code reviewer's stated path). Narrow architecture re-review, in parallel.
- Review result (2026-12-06): ARCH-REV-009 (narrow round 9) **Pass**, 10/10, no open findings. Its wording note was applied: the binding and journal stores' cross-app scans are removed, not consumers. The reviewer handed the package to `/implementation_engineer`.
