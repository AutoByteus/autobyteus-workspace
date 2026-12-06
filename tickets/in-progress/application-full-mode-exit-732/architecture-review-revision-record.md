# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, Architecture Design Complete (2026-12-05) | SR-002, SR-003 | N/A | Fail (Design Impact) | 8.8; 7 (categories 2, 3, 4) | AR-001…AR-010 |
| ARCH-REV-002 | Round 2, revised design SR-004 (2026-12-05) | SR-004 | Fail | Fail (Design Impact) | 9.6; 7 (category 2) | AR-001…AR-010 resolved; new AR-011, AR-012, AR-013 |
| ARCH-REV-003 | Round 3, revised design SR-005 (2026-12-05) | SR-005 | Fail | Pass | 10; 10 | AR-011, AR-012, AR-013 resolved |
| ARCH-REV-004 | Round 4 (narrow), SR-006 delta: devkit `config` on a fresh data dir (2026-12-05) | SR-006 | Pass | Pass | 9.9; 9 (category 2) | New AR-014 (Low) |
| ARCH-REV-005 | Round 5 (narrow), SR-007 delta: single-run stop of an app run (2026-12-05) | SR-007 | Pass | Pass | 10; 10 | AR-014 resolved; no new finding |
| ARCH-REV-006 | Round 6 (narrow), SR-008 delta: run lookup lifetime (2026-12-05) | SR-008 | Pass | Pass | 10; 10 | No new finding |
| ARCH-REV-007 | Round 7 (narrow), SR-009 delta: code review CRR-001 (CR-001, CR-003, CR-004) | SR-009 | Pass | Pass | 10; 10 | No new finding |
| ARCH-REV-008 | Round 8 (narrow), SR-010 delta: Agent activity request for app runs (2026-12-06) | SR-010 | Pass | Pass | 9.9; 9 (category 2) | New AR-015 (Low) |
| ARCH-REV-009 | Round 9 (narrow), SR-011 delta: apps with a folder vs. apps with platform state (2026-12-06) | SR-011 | Pass | Pass | 10; 10 | AR-015 resolved; no new finding |

## Revision Entries

### ARCH-REV-001: First review of the application full-mode exit design

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 1; Solution Designer's "Architecture Design Complete", `task_size=Large`, `architectural_risk=High`
- Triggering role, report path, and finding IDs: Solution Designer, `solution-designer-handoff.md`; N/A
- Relevant solution revision IDs: SR-002, SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, Design Impact
- What changed in the review result or what baseline was established: baseline. The behavior basis is confirmed and the classification is justified. Ten findings:
  - High: AR-001, AR-002, AR-003, AR-004, AR-010;
  - Medium: AR-005;
  - Low: AR-006, AR-007, AR-008, AR-009.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001…AR-010
- Material classification changes: none
- Score change and the resolved or new findings behind it: baseline 8.8. Category 2 is at 7 (AR-001, AR-004, AR-010), category 3 at 7 (AR-003), category 4 at 7 (AR-002, AR-005).
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: ASM-001 (Electron probe). Running marks follow the backend only (DEC-008 note). Whether Electron offers history navigation (MP-003) is unclear; the reload path is reachable in either case.

### ARCH-REV-002: Round 2 of the revised design (SR-004)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 2; Solution Designer's revised design SR-004 (`solution-designer-handoff.md`, section "Round 2")
- Triggering role, report path, and finding IDs: Solution Designer; `solution-revision-record.md` SR-004; AR-001…AR-010
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Fail (ARCH-REV-001, 8.8)
- Current authoritative decision: Fail, Design Impact (9.6)
- What changed: all ten round-1 findings are verified as resolved in the design and against the code. Three new findings come from SR-004's hold and route rule.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-004; DS-011 "STOPPING" | `AgentRunService.terminateAgentRun` (`:144-170`, both the stopRoot and manager paths) and the team entry are the GraphQL targets (`agent-run.ts:149-153`, `agent-team-run.ts:194`). STOPPING is emitted at the entry, before any interrupt; the queue keeps order. Walk added |
| AR-002 | Open (High) | Resolved | Record F `stoppedApplicationIds`; DS-005 | Pages close only for user-stopped apps; a failed start keeps "couldn't start" |
| AR-003 | Open (High) | Resolved | "Enter actions" and the route rule | A route never enters. It attaches through `GET /rest/applications/:id/page` (exists, `application-pages.ts:47-57`) only when RUNNING (AR-011 Low remains on ordering) |
| AR-004 | Open (High) | Resolved | Migration Plan "held-back capability", "reads without an A row"; step 2 | Allocation held at `ApplicationFolderStore`; reads with no row defined; an A row under another name is left alone. The hold's other consumers opened AR-013, and `config` opened AR-012 |
| AR-005 | Open (Medium) | Resolved | Collaborators (SR-004); A-21 | The construction sites match my search; defaults and `getInstance` removed |
| AR-006 | Open (Low) | Resolved | `closeAsStopped` | The lane refuses with `APPLICATION_STOPPED` and the stopped text |
| AR-007 | Open (Low) | Resolved | `onStatusChanged` | Registry file added to the mapping |
| AR-008 | Open (Low) | Resolved | Guidance "Server-side read-only decision" | Stated: delete is refused on the server; input and settings are read-only in the web |
| AR-009 | Open (Low) | Resolved | Guidance | REQ-001 governs |
| AR-010 | Open (High) | Resolved | Step 6, fixtures, classification | Overrides rewritten per app in one transaction. `custom-provider-readable-id` classified as conditional, to be confirmed against its migrator |

- New or remaining finding IDs: AR-011 (Low), AR-012 (Medium), AR-013 (High)
- Material classification changes: none
- Score change: 8.8 → 9.6. Categories 3 and 4 rose with AR-002, AR-003 and AR-005 resolved; categories 1, 5 and 10 rose to 10. Category 2 stays at 7 because of the new AR-013.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: ASM-001. A refused terminate after STOPPING leaves a frozen value (residual).

### ARCH-REV-003: Round 3 of the revised design (SR-005)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 3; Solution Designer's revised design SR-005 (`solution-designer-handoff.md`, section "Round 3")
- Triggering role, report path, and finding IDs: Solution Designer; `solution-revision-record.md` SR-005; AR-011, AR-012, AR-013
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Fail (ARCH-REV-002, 9.6)
- Current authoritative decision: `Pass` (10/10)
- What changed: the three round-2 findings and both round-2 residuals are verified as resolved in `design-spec.md` and against the code. No new finding. Base drift rechecked: `origin/personal` is 1 commit ahead, and that commit changes only `tickets/`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-011 | Open (Low) | Resolved | SR-005; route rule (design-spec ~:455) | The `?view=app` rule decides only after `runningApplicationsStore` has received the feed's first message. Until then the host shows the starting state, so a stopped app is never attached from a stale empty store |
| AR-012 | Open (Medium) | Resolved | SR-005; held consumers (~:369); file mapping (~:751) | Devkit `config` runs no migration. It reads `runner.capabilityReadiness()` (read-only, `app-data-migration-runner.ts:63-78`) and refuses with "Start the application host once to prepare this data folder." The server and the standalone host stay the only migration writers (guideline §5) |
| AR-013 | Open (High) | Resolved | SR-005; held consumers (~:362-369); new walks (~:316-318) | No startup lockout (guideline §1): `prepareBeforeListen` returns normally in held, and `recoverAfterListen` resolves at once (a stated change to `application-platform-lifecycle.ts:78-80`). `folderOwner` checks `isApplicationStorageReady()` and returns no owner without reading A. `ownerOfRun` reads only `orchestration.sqlite` and the catalog, which are not held. Agent activity answers with the capability text; the feed sends an empty list plus the stop marks; startup and reentry return-to-service do not run while held. Walks added |

- Round-2 residuals closed: a later WORKING clears a frozen STOPPING value after a refused terminate; the app's own `terminateRunBinding` reads `registration.working` for D, and `endRunBindingForStop` is `terminateRunBinding` with the stop reason.
- New or remaining finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: 9.6 → 10. Category 2 rose from 7 to 10 (AR-013 and AR-012 resolved); category 3 is at 10 (AR-011 resolved).
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational
- Remaining risks or uncertainty:
  - ASM-001 (Electron hidden iframe), to be proven by the AC-008 probe; a failure is a design escalation trigger.
  - Classification of the 11 earlier migrations, of `custom-provider-readable-id` and of the in-repo apps' `runtime/` paths, checked against the code during implementation.

### ARCH-REV-004: Narrow re-review of the SR-006 delta

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 4, narrow. Solution Designer's SR-006, which answers the implementation engineer's Design Impact (devkit `config` would refuse on a fresh data dir).
- Relevant solution revision IDs: SR-006
- Prior authoritative decision: Pass (ARCH-REV-003, 10)
- Current authoritative decision: `Pass` (9.9)
- What changed:
  - The premises are verified against the code: README:52-53, the export tests, `listUnrecordedFolderNames`, and the order A row → folders → `storage_meta`. `config` still runs no migration. No non-ticket drift on `origin/personal`.
  - The delta protects preserved devkit behavior and keeps one writer.
  - The new normal sequence (`config` on a fresh data dir, then the host's first migration) is correct when `storage_meta` exists. It leaves a narrow crash window (AR-014).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-012 | Resolved | Still resolved | SR-006 | `config` adds a read-only check and sets the capability in its own process only. The migration runner is still only in the server and the standalone host |

- New finding: AR-014 (Low, Design Impact). The migration identifies a folder only by the released rule, so a current-code folder without `storage_meta` (an interrupted `config`) can be renamed and get a phantom A row. Fix: the migration resolves a folder whose name is in A by its row first, and applies the released rule only to unrecorded folders. Add a fixture.
- Material classification changes: none (`Large` / `High`)
- Score change: 10 → 9.9. Category 2 is at 9 (AR-014).
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational
- Remaining risks: ASM-001; the classification checks carried from ARCH-REV-003.

### ARCH-REV-005: Narrow re-review of the SR-007 delta

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 5, narrow. Solution Designer's SR-007, which answers the implementation engineer's Design Impact (A-24).
- Relevant solution revision IDs: SR-007 (and SR-006 for AR-014)
- Prior authoritative decision: Pass (ARCH-REV-004, 9.9)
- Current authoritative decision: `Pass` (10)
- What changed:
  - A-24 is verified against the code. The app scope has its own services; the GraphQL terminate uses the studio's. SR-004's `STOPPING`, which ARCH-REV-002 accepted, never reached the app observer.
  - SR-007 routes the studio terminate through an injected `applicationRunOf` to the host's `terminateRunBinding`. That method reads D before detach and terminate. The wiring follows the `peerRunOf` precedent, and the composition order allows it.
  - Member runs are identifiable through the run lookup and are refused. `STOPPING` is removed.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-014 | Open (Low) | Resolved | design-spec step 0 (line 384) | `application-short-folders-migration.ts:75-80`: recorded folders first; the released rule only for unrecorded ones |
| AR-001 | Resolved (SR-004) | Still resolved, by a different mechanism | SR-007 | D is read in `endBinding` before detach and terminate for every stop path, instead of a `STOPPING` event that did not reach the app scope |

- New finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: 9.9 → 10.
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational
- Remaining risks: ASM-001. Three implementation checks are in the report: the type's owner, the result mapping, and the `requireApplicationActive` reachability.

### ARCH-REV-006: Narrow re-review of the SR-008 delta

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 6, narrow. Solution Designer's SR-008, which answers the implementation engineer's Design Impact (A-25).
- Relevant solution revision IDs: SR-008
- Prior authoritative decision: Pass (ARCH-REV-005, 10)
- Current authoritative decision: `Pass` (10)
- What changed:
  - A-25 is verified (terminal transition `:89`; recovery `:90-94`).
  - Every reader of the lookup was listed by search and checked. The ownership service already checks status. `applicationRunOf` gets the check; with it, the fall-through answers "not found" with no restore, because app metadata is not eligible. G needs ended runs.
  - One run belongs to one binding (each binding creates new runs), so a rebuild from all bindings is unambiguous.
  - `Discard or Rebuild` is justified: the lookup is rebuilt at every startup and at reentry.
- New finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: none (10).
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational
- Remaining risks:
  - ASM-001.
  - An upgrade-only transient: pre-upgrade ended runs are listed until the first recovery finishes.
  - Implementation checks: write the lookups before the attach loop; test the ended-run stop and visibility.

### ARCH-REV-007: Narrow re-review of the SR-009 delta

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 7, narrow. Solution Designer's SR-009, which answers code review CRR-001 (`code-review-report.md`).
- Relevant solution revision IDs: SR-009
- Prior authoritative decision: Pass (ARCH-REV-006, 10)
- Current authoritative decision: `Pass` (10)
- What changed:
  - CR-001's premise is verified: the Settings layout, a `<NuxtLayout>` without keep-alive, and `layout: false` only on the unreachable `/` redirect and `/mobile`. Earlier rounds missed the layout switch; code review caught it.
  - Settings in the default layout gives the kept pages one home, and the explicit lifetime boundary is the server's RUNNING state (`app.vue:48`).
  - L comes from A under the stated invariant.
  - `ended_as` has one writer, matches REQ-011, and needs no migration (never released).
- New finding IDs: none. One wording note (`design-spec.md:352`, a leftover sentence) and one residual (`ORPHANED` maps by the same rule) are in the report.
- Material classification changes: none (`Large` / `High`)
- Score change: none (10).
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational
- Remaining risks: ASM-001, and the implementation checks in the report.

### ARCH-REV-008: Narrow re-review of the SR-010 delta

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 8, narrow. Solution Designer's SR-010, which answers API/E2E AF-001 (code review CRR-003, Design Impact; A-26).
- Relevant solution revision IDs: SR-010
- Prior authoritative decision: Pass (ARCH-REV-007, 10)
- Current authoritative decision: `Pass` (9.9)
- What changed:
  - A-26 is verified at `18dd1415eb`.
  - The scope records the first accepted input through its own run service. The app-scope and studio catalog instances share one in-memory state and queue per memory dir, so there is one writer per index file.
  - Option (b) is rightly rejected.
- New finding: AR-015 (Low, Design Impact). Pre-build app runs have no summary, and the design does not state what their rows show (Principle 5; no empty state in the UI spec). Fix: one sentence in the Persisted Data decision and a test.
- Material classification changes: none (`Large` / `High`)
- Score change: 10 → 9.9. Category 2 is at 9 (AR-015).
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational, with AR-015 to state.
- Remaining risks: ASM-001; the implementation checks in the report.

### ARCH-REV-009: Narrow re-review of the SR-011 delta

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/design-review-report.md`
- Review round and trigger: round 9, narrow. Solution Designer's SR-011, which answers API/E2E AF-002 (code review CRR-005, Design Impact; A-27).
- Relevant solution revision IDs: SR-011 (and SR-010 for AR-015)
- Prior authoritative decision: Pass (ARCH-REV-008, 9.9)
- Current authoritative decision: `Pass` (10)
- What changed:
  - A-27 is verified, and the consumer list is complete by search (four consumers).
  - Two named lists, with "known" removed. The platform-state list uses the same existence test as the per-app presence check.
  - Parity with base's folder scan, held behavior unchanged, rejected options justified.
  - Wording note: the binding and journal stores' cross-app scans are removed in the code, with no caller.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-015 | Open (Low) | Resolved | SR-010; `design-spec.md:361` | Persisted Data: `Directly Usable — No Migration`; a pre-build app run shows no request, with no placeholder or gap |

- New finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: 9.9 → 10.
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational
- Remaining risks: ASM-001; the implementation checks in the report.
