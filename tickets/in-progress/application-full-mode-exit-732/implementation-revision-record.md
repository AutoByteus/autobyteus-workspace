# Implementation Revision Record — autobyteus-732

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `design-spec.md` (SR-003…SR-008), after ARCH-REV-006 Pass; round 1 | N/A | `Initial Baseline` | SR-002, SR-003…SR-008, ARCH-REV-003…ARCH-REV-006; CRR/API-REV/DR N/A | Ready for code review |
| IR-002 | Code Reviewer `code-review-report.md` CRR-001 (Fail) + Solution Designer SR-009 + ARCH-REV-007 (Pass); round 2 | CR-001, CR-002, CR-003, CR-004 | `Design Impact` (CR-001, CR-003, CR-004, resolved by SR-009) + `Local Fix` (CR-002) | SR-009, ARCH-REV-007, CRR-001; API-REV/DR N/A | Code review Pass (CRR-002, round 2); sent to API/E2E by the Code Reviewer |
| IR-003 | API/E2E API-REV-001 (Fail, AF-001) → Code Reviewer CRR-003 (Design Impact) → Solution Designer SR-010 + ARCH-REV-008 (Pass); round 3 | AF-001, AR-015 | `Design Impact` (resolved by SR-010) | SR-010, ARCH-REV-008, CRR-003, API-REV-001; DR N/A | Code review Pass (CRR-004, targeted); sent to API/E2E by the Code Reviewer |
| IR-004 | API/E2E API-REV-002 (Fail, AF-002) → Code Reviewer CRR-005 (Design Impact) → Solution Designer SR-011 + ARCH-REV-009 (Pass); round 4 | AF-002 | `Design Impact` (resolved by SR-011) | SR-011, ARCH-REV-009, CRR-005, API-REV-002; DR N/A | Code review Pass (CRR-006, targeted); sent to API/E2E by the Code Reviewer |

## Revision Entries

### IR-001 — Entered applications stay open beside the navigation; Stop is the only exit; short app folders

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/application-full-mode-exit-732/design-spec.md`
  with `architecture-review-revision-record.md` ARCH-REV-006 (Pass); implementation round 1.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implementation complete for BEH-001…BEH-009, BEH-011, BEH-012; Large / High confirmed;
  routed to code review.
- Related solution revision IDs: SR-002 (requirements), SR-003…SR-008 (design; SR-006, SR-007 and SR-008 came from this
  implementation's Design Impacts and are built)
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004, ARCH-REV-005, ARCH-REV-006
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001…REQ-013; AC-001…AC-011 (AC-008 left to API/E2E).
- Implementation delta: base `0ce9abfd1c` → `1db16093f6` plus the ticket-folder commits, in commits `ae8af85f3c` (record A,
  short-folder migration), `27a2013972` (Stop and its holding), `f44b06e85c` and `4cf84baa46` (activity, running feed,
  single-run stop), `c7f30ccb42` (run lookup lifetime), `4915b271a8` (run owners, visibility, setting), `11198ea321`
  (web), `7ba57b7c4d` (docs, 768 header), `b6319e7281` (audit fix), `2d31c6e49b` (whole web suite findings), `fdf22583b6` (framework boundary count), `1db16093f6` (spec typing).
- Changed files or areas: server application storage, app-data migrations, application engine, orchestration, run
  history, GraphQL, REST, WebSocket, settings; web application components (`fullMode/`), stores, composables, run
  history and workspace components, settings card, texts; GLOSSARY and module docs. See the handoff's Key Files.
- Local validation and result: IMP-01…IMP-20 in the handoff's Checks Run.
- Next recipient or routing: `/code_reviewer` (Large/High rule from `get_handoff_rules`).
- Remaining limitations or risks: AC-008 / ASM-001 not measured in Electron; default folder path unknown while a custom
  folder is saved; pre-upgrade ended app runs listed until `recoverAfterListen` finishes (accepted residual); stale web
  e2e probes for API/E2E.

### IR-002 — Settings keeps entered apps; default folder named; how a run ended; dead code removed

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` / `code-review-revision-record.md`
  CRR-001 (Fail); Solution Designer SR-009 (`design-spec.md`, `solution-revision-record.md`); Architecture Reviewer
  ARCH-REV-007 (Pass, four implementation checks); implementation round 2.
- Triggering finding IDs: CR-001 (High), CR-002, CR-003 (Low), CR-004
- Classification: `Design Impact` for CR-001, CR-003 and CR-004 (decided upstream in SR-009 and reviewed in
  ARCH-REV-007); `Local Fix` for CR-002
- Prior authoritative result: IR-001 at `8b842703bd`, CRR-001 Fail
- Current authoritative result: all four findings implemented as SR-009 decides; Large / High confirmed; routed to a
  targeted code re-review (CR-001…CR-004), then API/E2E.
- Related solution revision IDs: SR-009
- Related architecture-review revision IDs: ARCH-REV-007
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: code review failed IR-001; SR-009 decided the fixes.
- Approved behavior or requirement IDs affected: BEH-002 (CR-001), BEH-009 (CR-002, CR-003), BEH-011 (CR-004);
  REQ-002, REQ-003, REQ-008, REQ-010; AC-002, AC-003.
- Implementation delta: `890ce40213` (base merge) → `69b27699f2` (code, tests, docs) and `6788c7920c` and the last commit (ticket folder).
  - CR-001: `autobyteus-web/pages/settings.vue` declares `definePageMeta({ hostNavigation: false })` (typed in
    `types/pageMeta.d.ts`); `layouts/default.vue` hides the left panel, drawer, strip and drag handle for it
    (`hidesNavigation`, as Full screen); `layouts/settings.vue` and its spec removed; new guard
    `layouts/__tests__/pageLayouts.spec.ts` (only `pages/index.vue` and `pages/mobile.vue` use `layout: false`; no other
    layout file); drawer spec for a page without navigation; `docs/applications.md` says where kept pages live.
  - CR-002: unused helpers in `ApplicationLaunchSetupPanel.vue`, `ApplicationExecutionResourceSlotEditor.vue`,
    `ApplicationTeamMemberOverrideItem.vue`; `describeCurrentSelection` and `formatUpdatedAt` removed from
    `utils/application/applicationLaunchProfile.ts`; six texts removed (en, zh-CN).
  - CR-003: record L, `ApplicationLaunchConfigurationView.defaultWorkspaceRootPath` (contracts), filled by
    `ApplicationLaunchConfigurationService`; the slot editor takes it as a `defaultFolder` prop.
  - CR-004: record D `ended_as TEXT NOT NULL DEFAULT 'DONE' CHECK (...)` replaces `ended_while_working`
    (`application-run-binding-store.ts`); the terminal transition writes it once; Agent activity shows it for an ended
    binding.
  - Server docs: records D and L, `ensureWorkingDirectoriesPrepared` (`docs/modules/applications.md`),
    `application_orchestration.md`.
- Changed files or areas: see the handoff's Key Files (IR-002 item).
- Local validation and result: IMP-21…IMP-30 in the handoff's Checks Run; the render check's S0 and S steps (IMP-30,
  `evidence/IMP-15-render-check/run-2/`), with the red run on the old layout in `evidence/IMP-15-render-check/before-sr009/`.
- Next recipient or routing: `/code_reviewer` (rule from `get_handoff_rules`).
- Remaining limitations or risks: AC-008 / ASM-001 in Electron (API/E2E); `design-spec.md:352` stale sentence (the
  designer's); migration residual C-08 and the late host (P16) recorded under Known Risks.

### IR-003 — An application's runs show what they were asked

- Triggering role, report path, and round: API/E2E `api-e2e-revision-record.md` API-REV-001 (Fail, AF-001, ARC-03
  `expected '' to contain 'HOLD_TURN'`); Code Reviewer `code-review-report.md` CRR-003 (failure origin: design);
  Solution Designer SR-010 (`design-spec.md` record E `request`); Architecture Reviewer ARCH-REV-008 (Pass, AR-015 Low);
  implementation round 3.
- Triggering finding IDs: AF-001; AR-015
- Classification: `Design Impact` (decided upstream in SR-010)
- Prior authoritative result: IR-002, CRR-002 Pass; API-REV-001 Fail
- Current authoritative result: SR-010 built; Large / High confirmed; routed to a targeted code re-review of record E,
  then API/E2E starting with ARC-03.
- Related solution revision IDs: SR-010
- Related architecture-review revision IDs: ARCH-REV-008
- Related code-review revision IDs: CRR-003
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: API/E2E found Agent activity's request empty for every app run.
- Approved behavior or requirement IDs affected: BEH-011; REQ-011, AC-011.
- Implementation delta: `18dd1415eb` (merge of API/E2E's `455fb30172`) → `5e296b8dbf`; `ac146029c3` commits the
  designer's `docs/design-cases.md`.
  - `autobyteus-server-ts/src/application-platform/execution/application-execution-scope.ts`: after an accepted input,
    `postAgentInput` / `postTeamInput` record `message.content` through their own run service's `recordRunTitle` (the
    catalog keeps the first non-empty text); a failed write is logged and the input stays accepted. Confirmed the one
    path: the host's `postRunInputInternal` (a launch's `initialInput`, `:238-239`) and `postAuthorizedRunInputInternal`
    (`sendInput`) are the only callers of the scope's input methods.
  - `autobyteus-web/components/applications/ApplicationAgentActivityList.vue`: no request line when it is empty (AR-015).
  - Test code: the configuration fixture's `agent: true` (a single-agent slot, its bundled agent, `launchProbeAgentRun`)
    and `sendProbeInput`; `tests/e2e/applications/application-run-request.e2e.test.ts`; a scope unit test; a web spec.
  - Docs: `docs/modules/applications.md` (record E `request`), `docs/modules/run_history.md` (the application writer).
- Changed files or areas: as above.
- Local validation and result: IMP-31…IMP-35 in the handoff's Checks Run.
- Next recipient or routing: `/code_reviewer` (rule from `get_handoff_rules`).
- Remaining limitations or risks: AR-015's run-history label for an untitled app run is left as for every untitled run
  (handoff Known Risks); ARC-03 itself is API/E2E's to rerun.

### IR-004 — The node starts after a never-opened app's package is removed

- Triggering role, report path, and round: API/E2E `api-e2e-revision-record.md` API-REV-002 (Fail, AF-002); Code
  Reviewer `code-review-report.md` CRR-005 (failure origin: design); Solution Designer SR-011 (`design-spec.md`);
  Architecture Reviewer ARCH-REV-009 (Pass); implementation round 4.
- Triggering finding IDs: AF-002
- Classification: `Design Impact` (decided upstream in SR-011)
- Prior authoritative result: IR-003, CRR-004 Pass; API-REV-002 Fail
- Current authoritative result: SR-011 built; Large / High confirmed; routed to a targeted code re-review, then API/E2E.
- Related solution revision IDs: SR-011
- Related architecture-review revision IDs: ARCH-REV-009
- Related code-review revision IDs: CRR-005
- Related API/E2E revision IDs: API-REV-002
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: API/E2E found that the node fails to start after the package of a
  never-opened app is removed.
- Approved behavior or requirement IDs affected: BEH-012; REQ-013; preserved startup behavior.
- Implementation delta: `6ab4874af1` (merge of API/E2E's `cd6eb53918`) → `aef781e599`; `6b0d1b9b69` commits the
  designer's `docs/design-cases.md`.
  - `application-platform-state-store.ts`: `listApplicationIdsWithPlatformState()` (A rows whose `db/platform.sqlite`
    exists) and a private `hasPlatformState` shared with `getExistingStatePresence`; `listKnownApplicationIds` removed.
  - Consumers: `application-platform-lifecycle.ts` (recovery and availability), `application-orchestration-recovery-service.ts`
    (`resumeBindings`), `application-catalog-reconciliation-service.ts`, `application-execution-event-dispatch-service.ts`
    (`resumePendingEvents`); `application-availability-service.ts` renames its option and method for "with platform
    state". No "known" name is left (search: 0 hits in src, tests, docs).
  - The binding and journal stores are unchanged: their cross-app scans were removed in round 1 and nothing calls one.
  - Tests: store unit test; `tests/integration/application-platform/application-removed-never-opened-reconciliation.integration.test.ts`
    (red on the old code: the never-opened app was quarantined).
  - Docs: `docs/modules/application_storage.md` (what an A row means; which list recovery reads).
- Changed files or areas: as above.
- Local validation and result: IMP-36…IMP-37 in the handoff's Checks Run.
- Next recipient or routing: `/code_reviewer` (rule from `get_handoff_rules`).
- Remaining limitations or risks: none new.

