# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-002, Approved, unchanged)
- Upstream Investigation Notes: `investigation-notes.md` (A-01…A-27)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-011)
- Reviewed Design Spec: `design-spec.md` (SR-011; narrow re-review of the SR-011 delta, which answers API/E2E AF-002 via code review CRR-005; SR-006…SR-010 as reviewed in ARCH-REV-004…008; the rest as passed in ARCH-REV-003)
- Supplemental Task Artifacts Reviewed:
  - `ui-ux-spec.md` (VIS-001…VIS-025);
  - `evidence/data-contract/`, `evidence/repro/`;
  - `solution-designer-handoff.md` (sections "Round 2" and "Round 3");
  - `data_migration_guideline.md` §1, §2, §4, §5;
  - `docs/modules/applications.md`.
- Relevant Solution Revision IDs: SR-002 … SR-011
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-009`
- Current Review Round: 9 (narrow: the SR-011 delta)
- Trigger: Solution Designer, SR-011, which answers API/E2E AF-002 (classified Design Impact by code review CRR-005; evidence A-27), 2026-12-06
- Prior Review Round Reviewed: 8 (`ARCH-REV-008`, Pass, 9.9, AR-015 Low)
- Latest Authoritative Round: 9
- Current-State Evidence Basis:
  - base `0ce9abfd1c`; `origin/personal` is 1 commit ahead, and that commit changes only `tickets/` (rechecked 2026-12-05);
  - the code cited in rounds 1 and 2 still holds;
  - round 3 changed only the design text, which I checked against the code read in round 2:
    - `application-platform-lifecycle.ts:72-82`;
    - `server-runtime.ts:244-249`;
    - `docs/modules/applications.md:259-264`.

## SR-011 Delta Review (round 9)

- Premises, checked at `15a4ea7df3` against base `b441ecbb5c`:
  - `listKnownApplicationIds` returns every A row (`application-platform-state-store.ts:21-23`). Install allocates A before any `platform.sqlite`, and removal keeps A. **True.**
  - The base meaning was the folder scan of existing `platform.sqlite` files: "has persisted platform state".
  - The consumers, found by search: lifecycle recovery (`application-platform-lifecycle.ts:103-121`, also feeding availability's `persistedKnownApplicationIds`), orchestration recovery (`:74-81`), catalog reconciliation (`:15-19`), and dispatch resume (`:79`). Each needs "has platform state". The design names exactly these four. **Complete.**
  - So a removed, never-opened app became `PERSISTED_ONLY` without state, and startup failed (`application-availability-service.ts:169`). **Confirmed.** In ARCH-REV-003 I passed "the known apps are the A rows" without reconciling the meaning its consumers had. This is the same miss as before: a changed structure's derived consumers were not re-listed.
- Decision: two lists under their own names.
  - A rows mean folder and identity.
  - `listApplicationIdsWithPlatformState()` means the A rows whose `db/platform.sqlite` exists. It is the same existence test `getExistingStatePresence` uses, so recovery's list and its per-app presence check agree.
  - Removing the name "known" (Principle 15) closes the ambiguity, not only this symptom.
- Parity with base:
  - An app whose move failed keeps an A row under its long name, so it is listed, as on base.
  - A folder the migration skipped (no identity) has no A row and is not listed. On base such a folder (a hash-form name without meta) also gave no ID.
  - Equivalent.
- Held state: the new list reads A through the guarded folder store, as the old one did. Its consumers (recovery, reconciliation, dispatch resume) do not run while held (AR-013). Unchanged.
- The rejected options are rightly rejected: (b) changes A's lifecycle and loses the reinstall name; (c) keeps the mixed meaning in four places.
- Wording note (not a finding): the design and file map name "the binding and journal stores' cross-app lists" as consumers. In the code since base, both stores' own `listKnownApplicationIds` scans are **removed**, and nothing calls them. Implementation should not add cross-app lists back there without a caller. The Solution Designer may reword the line as "removed".
- AR-015 (round 8): **resolved.** The Persisted Data decision now states it (`design-spec.md:361`): `Directly Usable`, no request shown, no placeholder or gap.
- Verdict on the delta: sound. No new finding.

## SR-010 Delta Review (round 8)

- Premises, checked at `18dd1415eb`:
  - App input goes only through `ApplicationExecutionScope.postAgentInput` / `postTeamInput` (`application-execution-scope.ts:148-165`), which call `postUserMessage` / `postMessage` and never write a summary. **True.**
  - `recordRunTitle` → `recordRunSummary` keeps the first non-empty value (`agent-run-service.ts:359-374`; `agent-run-history-catalog-service.ts:223-236`, `if (!row || row.summary) return`). **True.** The team catalog uses `recordFirstSummary` (`team-run-history-catalog-service.ts:112-115`).
  - So E's `request` was empty for every app run. My review accepted record E's source without checking that the source was written for this kind of run: the same miss as SR-007 and SR-008.
- Single writer per index file: the app scope builds its own catalog instances (`application-execution-scope-kernel-builder.ts:173, 306`) over the same memory dir as the studio's. Their in-memory rows and write queue are **shared per memory dir**:
  - agent: `getState(memoryDir)`, `agent-run-history-catalog-state.ts:15-29`;
  - team: `CollaborationRunHistoryCatalogCore` states keyed by memory dir and family, `collaboration-run-history-catalog-core.ts:44-50`.

  So a summary written from the app scope cannot clobber a studio write, or the reverse. **Safe.**
- Ownership: the scope records through its **own** kernel's run service, inside its boundary. There is no new dependency direction. One path covers all app input, `initialInput` included (host `:230-242` → the scope). "After the input is accepted" means only an accepted disposition records.
- Rejecting option (b), reading the first user message from run memory, is right: it would be a second derivation of the title plus file reads per query.
- **AR-015 (Low, Design Impact; Principle 5, protects REQ-011's row "what it was asked").** App runs started before this build have no summary, and SR-010 writes only on new input. The founder's data has app runs (A-01: 2 run metadata, 2 index rows). Neither the Persisted Data section nor the UI spec says what such a row shows; the UI spec has no empty state for the request. Proportionate fix: one sentence in the Persisted Data decision, and the Solution Designer chooses. For example: `Directly Usable — No Migration`; a pre-build app run has no request, and its Agent activity row and history row show none (no placeholder). A test covers a row with an empty request.
- Verdict on the delta: sound, with AR-015 (Low).

## SR-009 Delta Review (round 7)

- **CR-001: where the kept pages live.** Premises checked in `autobyteus-web`:
  - `pages/settings.vue:308` has `layout: 'settings'`. `layouts/` holds only `default.vue` and `settings.vue`. `app.vue:15` renders `<NuxtLayout>` without keep-alive. **True.** So a layout switch unmounts the host. My earlier rounds checked that the host sat in `<main>`, not every route's layout: a miss on my side, which code review caught.
  - Every other desktop page uses the default layout. Only `pages/index.vue:17` and `pages/mobile.vue:9` use `layout: false`:
    - `index.vue` is the first-load redirect to `/chat` (or the phone shell);
    - no component links to `/` (search: no `to="/"`, `navigateTo('/')` or `href="/"`).

    So neither is reachable while a page is kept, and the guard test that pins this list is the right protection.
  - The decision (Settings in the default layout, with `hostNavigation: false` hiding panel, drawer and strip) gives the pages one home that outlives every in-app route, so DS-002's owner owns their lifetime. Rejecting a host above `<NuxtLayout>` is justified by the layout's stacking context (the narrow-window drawer and menus).
  - Lifetime boundary, now explicit: `app.vue:48` mounts the layout only while the embedded server is `RUNNING`. A server stop or restart unmounts the layout and so the pages. This is consistent: every app backend ends with the server, and the next Enter starts them again. Note for `docs/applications.md` (code review asked for "where kept pages live"): the pages live as long as the default layout, which lives while the server runs.
- **CR-003: record L.** `defaultWorkspaceRootPath` on the launch configuration view, from `requireStorageLayout(applicationId).workspaceDir` (record A). Safe because of the stated invariant: once `application_storage` is ready, every installed app has an A row. While held, the view answers the capability error, which the application page already shows (AR-013). One field, one producer, one reader. **Pass.**
- **CR-004: record D becomes `ended_as`.**
  - One writer, at the terminal transition, from the binding's status at its end and the working state the caller read before any interrupt (SR-007). It is read only for terminal bindings, and the activity rule reads it directly.
  - It is consistent with REQ-011 ("Failed (ended with an error)") and DEC-017. It also fixes the path where a failed run ends by itself.
  - `TEXT NOT NULL DEFAULT 'DONE' CHECK (...)` can be added by `ALTER TABLE ADD COLUMN` in SQLite: a constant non-null default and a CHECK are both allowed.
  - Pre-build ended bindings read `DONE`, as they show today. The SR-003 column was never released, so replacing it is `Directly Usable — No Migration`.
  - A test or dev data dir from slices 1-4 keeps an unused `ended_while_working` column. Harmless, and no real data has run this build (TESTING constraint).
  - **Pass.**
- Wording note (not a finding): Persisted-data bullet `design-spec.md:352` still ends with the SR-003 sentence "A default 0 is truthful: not known to have ended while working". The same bullet now states `'DONE'`. The Solution Designer may delete the leftover; implementation follows the `'DONE'` text.
- Residual, for the Solution Designer's awareness (not a finding, no new behavior required):
  - An `ORPHANED` binding (recovery could not reattach its run after a restart, `application-orchestration-recovery-service.ts:111`) gets `ended_as` by the same rule. That is `DONE` unless it was `FAILED`, as it was before SR-009.
  - Whether "could not be restored" should read Failed or Stopped is a REQ-011 wording question, not a design defect. It is left as is unless the Solution Designer decides otherwise.
- Verdict on the delta: sound. No new finding.

## SR-008 Delta Review (round 6)

- Premises, checked against the code (slices 1-4 at `4cf84baa46`):
  - The end of a binding removes its lookup rows. **True** (`application-run-binding-terminal-transition-service.ts:89`).
  - Recovery clears the lookup and rebuilds it from open bindings only. **True** (`application-orchestration-recovery-service.ts:90-94`, `listNonterminalBindings`).
  - So an ended app run loses G and comes back into the user's run list. This defeats BEH-011 / AC-011 for most app runs. **Confirmed.**
- Every reader of the lookup, listed by search (`getLookupByRunId`):
  - `ApplicationRunOwnershipService.hasLiveRunOwnership` (`:85`). It already checks the binding status (`classifyBinding`), so an ended binding answers `false`, as it did when the row was missing. Its callers (`studio-run-model-config-service.ts:47-142`) see no change.
  - `createApplicationRunOf` (`application-owned-run-lookup.ts:17`). It must get the status check the design states. Today it would answer `binding_run` for an ended binding, and `terminate` would report success for a run it did not stop. When it answers `null`, the studio falls through to its own paths:
    - an app agent run's metadata carries `applicationExecutionContext`, so it is not eligible for `stopRoot` (`standalone-agent-run-eligibility.ts:8-9`);
    - `getActiveRun` and `getManagedTeamRun` look only at live runs.

    So the answer is "not found", and nothing is restored. **The design's statement holds.**
  - G's `ownerOfRun` (slice 5) reads the lookup plus the installed catalog. Correct for ended runs, and a removed app's runs answer no owner.
  - Writers: the observer (`:248`, open bindings) and recovery. No other code removes rows except `clearApplication`, inside the rebuild.
- One binding per run: every binding creates new runs (`application-run-binding-launch-service.ts:115, 201, 219`). A run ID therefore belongs to exactly one binding, so a rebuild from all bindings cannot point a live run at an ended binding, whatever the order.
- Lifetime: binding records are never deleted (no `DELETE` of `__autobyteus_run_bindings` in `src`). "As long as the binding record exists" therefore means for good, consistent with REQ-011 (app runs stay hidden). The size is one row per app run: small.
- Persisted data: `Discard or Rebuild` is justified. The lookup is derived from the bindings and is cleared and rebuilt per app at every startup (`resumeStartupApplication`, for every app with platform state) and at reentry (`application-reentry-service.ts:156`). Pre-upgrade ended runs come back on the first start. No migration.
- Held state: recovery does not run, and the lookup stays as it was, consistent with AR-013 (the user's list does not read app storage). The rejected option B would read held storage; rejecting it is right.
- Verdict on the delta: sound. No new finding. Two implementation checks (below).

## SR-007 Delta Review (round 5)

- Premises, checked against the code:
  - App runs live in the application scope's own run services and manager. **True** (`application-execution-scope-kernel-builder.ts:154-167, 301-317`).
  - The GraphQL terminate mutations use the studio's services. **True** (`agent-run.ts:144-153` `getStudioAgentRunService()`, `agent-team-run.ts:194`).
  - So SR-004's `STOPPING` (`agent-run-service.ts:151`, `team-run-service.ts:306`) fires in a service that does not hold the app run, and the app observer never sees it. **Confirmed.** SR-004's design rested on a wrong premise that I also accepted in ARCH-REV-002 (I checked the entry point, not which service instance holds app runs).
- Routing:
  - `applicationRunOf(runId)` sits beside `peerRunOf` (`agent-run-service.ts:153`, `team-run-service.ts:308`). It is a function passed in, wired where `peerRunOf` is wired (`general-process-run-supervisor.ts:320-351`), and the application scope's services get none.
  - The application runtime is built before the studio supervisor (`build-studio-server.ts:135` before `:308`), so the host is there to wire. The dependency points inward through a narrow function, as `PeerRunOf` does.
- Data D: the host's `endBinding` reads `endedWhileWorkingOf` before `detachBinding` and the terminate (`application-orchestration-host-service.ts:349-352`). So every stop of an app run (the app's Stop, the SDK's own end, the user's single-run stop) reads the working state before any interrupt, through one owner. Removing `STOPPING` removes a path nothing reaches (Principle 7), and the round-2 residual about a frozen `STOPPING` value goes with it.
- Member runs: the run lookup stores member run IDs as well as the root (`application-run-observer-service.ts:46-52` `collectBindingRunIds`). So `applicationRunOf` can tell a member run from the binding's root and refuse it with `RUN_OWNED_BY_APPLICATION`. The run view of an app run is read-only (record G), so stop is the only studio action that reaches app runs. There is no second path for input or restore.
- The "second copy" risk today: the check comes first, so the studio service never reaches its own manager or `standaloneRuns` for an app-owned ID.
- AR-014 (from round 4): **resolved.** Design step 0 is at line 384. The code identifies recorded folders first and applies the released rule only to unrecorded ones (`application-short-folders-migration.ts:75-80`).
- Verdict on the delta: sound. No new finding.

## SR-006 Delta Review (round 4)

- Premises, checked:
  - The devkit README promises `config` works "whether or not the host is running" (`autobyteus-application-devkit/README.md:52-53`). **True.** The export tests `data-kinds` and `data-rule` use fresh data dirs (`application-config-export.test.mjs`). **True.** Under SR-005, `config` on a data dir no host had started would have refused, so SR-006 protects preserved devkit behavior.
  - `listUnrecordedFolderNames()` is a current-schema fact and needs no old names. **True** (`application-folder-store.ts:87-100`). It reads only the directory listing and `folder_name`, and writes nothing. `config` still runs no migration, so the one-writer rule (AR-012, guideline §5) holds.
  - "Allocation writes the A row before the folder." **True** (`application-storage-lifecycle-service.ts:98-107`: `allocate`, then `ensureApplicationStorageDirectories`, then `bootstrapPlatformTables`). `folder_name` is UNIQUE and `application_id` is the primary key, so no duplicate row can exist.
  - Races with a host:
    - A host mid-move has a renamed folder with no row yet, so `config` refuses.
    - Once every folder has its row, `config` may write settings beside the host's step-6 rewrite. Both use SQLite transactions on `platform.sqlite`, and the rewrite touches only `workspaceRootPath`.
    - Acceptable.
- **The new normal sequence.** `config` on a fresh data dir, then the host starts for the first time. The host's first migration attempt now meets folders that current code created. The design says it "sees it with its row and skips it (step 2)". Step 2 is keyed by the identity from step 1, the frozen released rule: `storage_meta.application_id`, then recovery queries, then the decoded folder name.
  - Normal case: `bootstrapPlatformTables` writes `storage_meta.application_id`. Step 1 finds the real ID, and step 2 skips the folder. **Correct.**
  - Crash window (AR-014): `config` stopped after the folder exists but before the meta row. Step 1 falls back to decoding the short name (`lead-radar` → ID `lead-radar`). Step 2 finds no row for that ID. Steps 3-4 rename the real app's folder to `lead-radar-2` and insert a phantom A row. The phantom ID then reaches `listKnownApplicationIds` consumers on every start: recovery, dispatch and catalog reconciliation.
- Verdict on the delta: sound, with one Low finding (AR-014).

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Unchanged and justified. Independent review required: `Yes`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`.
- Requirements, scope guardrail and preserved behavior are unchanged and understood. No finding remains open.
- Statements the round-3 revision relies on, checked against the code:
  - "`recoverAfterListen` resolves at once from `held`". This is a design change to the state rule at `application-platform-lifecycle.ts:78-80`, which today rejects from any state other than `waiting_for_listener`. The walk "SCN-008 held, startup" states the result: the server starts.
  - "`ownerOfRun` reads the run lookup and the catalog, which are not held". **True.** The run lookup is in the global `orchestration.sqlite` (`application-global-platform-state-store.ts:20-27`), not in record A.
  - "`config` may run beside a live host" (`docs/modules/applications.md:259-264`). **True.** `config` now runs no migration and only reads `capabilityReadiness()` (`app-data-migration-runner.ts:63-78`, read-only).

| Behavior ID | Kind | Design Alignment | Trigger / Evidence | Target Path / Spine | Status |
| --- | --- | --- | --- | --- | --- |
| BEH-001…BEH-009, BEH-011, BEH-012 | User/System | Pass | Pass | Pass | Confirmed |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `ui-ux-spec.md` + VIS | Pass | Pass | Pass | Pass (REQ-001 governs the stale UXJ-002 line, per the design's guidance) | Pass | — |
| `evidence/` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

All four areas: `Pass` (carried from ARCH-REV-002).

## Data Contract Verdict

| Record / Message | Fields | Identities / Lifecycle | Flows Walked | Checked | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| A. Application folder (with the held state) | Pass | Pass | Pass: walks added for the run list while held, startup while held, and devkit `config` refused | Pass | Pass | Pass |
| B, C, D, E, F (+ `stoppedApplicationIds`), G/H, I, K/K' | Pass | Pass | Pass | Pass | Pass | Pass (D also covers a refused terminate and the app's own `terminateRunBinding`, SR-005) |
| Migration step 6 set (overrides included) | Pass | Pass | Pass | Pass | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Verdict | Notes |
| --- | --- | --- |
| DS-001 Enter / route rule | Pass | AR-011 resolved: the rule decides after the feed's first message; the starting state shows until then |
| DS-002…DS-009, DS-011 | Pass | Carried |
| DS-010 Migration and hold | Pass | AR-012, AR-013 resolved: the server and the standalone host are the only migration writers; each held consumer is stated |

## Boundary Encapsulation Verdict

`Pass` for every owner: run control, storage lifecycle and folder store, visibility, web host and feed stores.

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. The one process-wide lookup, the `application_storage` flag, meets Principle 16's conditions, as the `memory_sync` precedent does. `folderOwner` branches on the capability explicitly; it does not decide by absence.

## Interface Boundary Verdict

`Pass` for every interface. Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

`Pass` (carried).

## Subsystem / Capability-Area Allocation Verdict

| Area | Verdict | Notes |
| --- | --- | --- |
| `standalone-application-host` | Pass | `config` reads readiness. It is ready when the runner says so or nothing waits for the move (SR-006). Otherwise it refuses, and it never runs a migration |
| `run-history`, `workspaces` | Pass | The held rule is stated |
| Others | Pass | Carried |

## Reusable Owned Structures / Shared Structure Tightness Verdict

- Structures: `Pass`.
- Derived consumers with a decision for each: `Pass`, including the readers of record A while held.
- One vocabulary: `Pass`.

## File Responsibility / Placement Verdict

`Pass`. `standalone-application-configuration.ts` is in the mapping with its round-3 responsibility.

## Removal / Decommission Completeness Verdict

`Pass` (carried).

## Legacy / Backward-Compatibility Verdict

`Pass` (carried).

## Persisted-Data Transition Verdict

| Area | Decision | Evidence | Proportionate | Migration Safety | Verdict |
| --- | --- | --- | --- | --- | --- |
| App folders and references (overrides included) | Migration Required | Pass | Pass | Pass: isolated owner, frozen copies, held allocation, one writer, idempotent steps, per-app failure, whole-attempt hold without lockout, follow-ups for earlier writers | Pass |
| C, I, `workspace/`; D | Not Affected; Directly Usable | Pass | Pass | N/A | Pass |

## Change / Refactor Safety Verdict

`Pass`.

## Example Adequacy Verdict

`Pass`.

## Material Premise Validation

MP-001…MP-007 were Reachable, and their findings are resolved. MP-008 (round 4): "a migration meets a current-code folder without `storage_meta`". Trigger: devkit `config` interrupted after `mkdir` on a fresh data dir, then the host's first start. Path: `preparePlatformState` → `ensureApplicationStorageDirectories` → kill → host startup → migration step 1 decode fallback. **Reachable** (narrow). Consequence: a phantom A row and a renamed folder (AR-014).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

- `Pass`.

## Findings

None open. AR-015 was resolved in round 9 (`design-spec.md:361`). AR-014 was resolved in round 5 (design step 0, and the code at `application-short-folders-migration.ts:75-80`). Kept below for its history.

### AR-014 (resolved; Low, Design Impact; protects REQ-012, REQ-013 and record A's invariant "one row per installed app")

- Problem: under SR-006 the migration can meet a folder current code created (a fresh data dir `config` wrote before the host's first start). Step 1 identifies a folder only by the released rule, whose last fallback decodes the folder name. A current folder without `storage_meta`, from a `config` stopped between `mkdir` and `bootstrapPlatformTables`, gets a wrong ID. Steps 3-4 then rename the real app's folder and add a phantom A row.
- Trigger: devkit `config` on a fresh data dir is interrupted (Ctrl-C or a kill) in that window, and then the host starts. This is product-reachable but narrow. No user data is lost: the folder holds no settings yet.
- Proportionate fix (the migration drives it, in this order):
  1. For each folder, first look up its name in A. A recorded folder is current: its identity is the A row's ID, and it goes straight to step 5.
  2. Apply the released identity rule (step 1) only to unrecorded folders.

  This makes "waits for the move" one definition, shared by `config` (`listUnrecordedFolderNames`) and the migration. It keeps the interrupted-attempt path (renamed and recorded, then go to step 5). The step-6 old prefix for a current folder never matches, so that step does nothing for it.
- Fixture: a fresh-data-dir folder with an A row and no `platform.sqlite` meta row is left untouched, and no row is added.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

- Overall: `10/10`.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary). `/solution_designer` gets the informational notice.

## Residual Risks And Notes For Implementation

- **AR-014:** resolved. Keep its fixture: a recorded folder with no `storage_meta` is left untouched and gets no extra row.
- **SR-011 implementation checks:**
  - `listApplicationIdsWithPlatformState()` uses the same `platform.sqlite` existence test as `getExistingStatePresence`.
  - All four consumers switch to it, and `listKnownApplicationIds` is gone (a search shows no use).
  - The red E2E (`application-removed-never-started-restart`), E-004 and the two standalone cases of `projects-startup-migration` pass. Live reconciliation after removing a never-opened app shows no quarantined app.
- **SR-010 implementation checks:**
  - Record the title only on an accepted disposition, from the message's text content. Do it in the scope's `postAgentInput` / `postTeamInput`, so `initialInput` is covered without a second call.
  - Tests: an app-started single-agent run and team run show their request (ARC-03), and a later post does not replace the first title.
  - AR-015: render an empty request without breaking the row (as decided by the Solution Designer).
- **SR-009 implementation checks:**
  - A route-layout guard test: only `/` and `/mobile` have `layout: false`, and no desktop page declares any other layout.
  - Settings round trip keeps the same frame and its typed text (code review's test); Settings renders as before (render check).
  - Each mapping of `ended_as` (DONE, STOPPED, FAILED after Stop, FAILED that ended by itself) in a unit test of the terminal transition and the activity rule.
  - `docs/applications.md`: kept pages live in the default layout while the server runs.
- **SR-008 implementation checks:**
  - In `resumeApplication`, write the lookups for all bindings first (one transaction), then attach the open ones. Then a throw in the attach loop (the `QUARANTINED` path) cannot leave some ended runs out of the index, and so visible.
  - Test that a studio stop of an ended app run (agent and team) answers not found and restores nothing; and that an ended run stays hidden, opens read-only and refuses delete after a restart (SCN-009 rows).
  - Residual: on the first start of this build, pre-upgrade ended app runs are in the run list from listen until `recoverAfterListen` finishes (seconds), and longer if application storage is held. Accepted: an upgrade-only transient, and no data is changed.
- **SR-007 implementation checks:**
  - The `ApplicationRunOf` type is owned on the consumer side (beside `PeerRunOf`); `agent-execution` must not import `application-orchestration`.
  - Map the host's answer to each mutation's result: a binding → success; `null` → not found; a refusal → its message and code.
  - `terminateRunBinding` calls `requireApplicationActive`. Confirm that an app whose catalog entry is inactive cannot hold an open binding; if it can, the user's single-run stop must not be refused for that reason.
- **ASM-001** (a hidden iframe keeps its state in Electron): prove it with the isolated desktop probe (AC-008). Its failure is a design escalation trigger.
- **Held-state wording.** Migration Plan line "REST and WebSocket application routes answer 503": the running feed `/ws/applications/running` is the stated exception. While held it sends an empty list plus the stop marks ("Each consumer while held").
- **Classification checks** that the design leaves to implementation against the code:
  - the 11 earlier `workspaceRootPath` migrations (A-07);
  - `custom-provider-readable-id` (writer or not);
  - the in-repo apps' databases for absolute `runtime/` paths.

  Each result goes into the registry test or is reported as Design Impact.
- **`STOPPING`:** removed by SR-007. Every stop of an app run goes through the host's `terminateRunBinding` and `endBinding`.
- **Route rule after a reload:** it waits for the first feed message of the window's bound node; a node rebinding resets it.
- **Running marks** follow the backend only (DEC-008 note); outside the in-scope journeys.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; no category below `9`
- Notes: the SR-006…SR-011 deltas are sound; the design stays ready for implementation. The probe for ASM-001 and the migration fixtures on synthesized data are the main proofs.
