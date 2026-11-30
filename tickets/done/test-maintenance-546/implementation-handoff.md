# Implementation Handoff — test-maintenance-546, Round A

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546`, branch `codex/test-maintenance-546`, base `origin/personal` @ `0fdf69b620`. Paths are relative to the worktree.

## Upstream Artifact Package

- Upstream review and handoff rule: `task_size=Medium`, `architectural_risk=Low`, direct route (no architecture review).
- Requirements doc: `tickets/in-progress/test-maintenance-546/requirements-doc.md` (approved within the direction)
- Investigation notes: `tickets/in-progress/test-maintenance-546/investigation-notes.md` (the verification table)
- Solution revision record: `tickets/in-progress/test-maintenance-546/solution-revision-record.md`
- Design spec: `tickets/in-progress/test-maintenance-546/design-spec.md` (SR-002, Round A work items A1–A15)
- Supplemental task artifacts: `handoff-implementation-round-a.md`, `evidence/SD-verify/`, `follow-ups.md` (FU-001..FU-004, added in this round)
- Design review report / architecture review revision record: `N/A` (not selected)

## Current Implementation Summary

- Implementation cycle: `Local Fix`. Revision record: `implementation-revision-record.md`. Current revision: `IR-003`. Related solution revisions: `SR-001`, `SR-002`, `SR-003` (DEC-005, DEC-006). Related delivery revision: `DR-001`.
- IR-002 changed no code. It recorded the Solution Designer's decisions on IR-001's two open points (see Known And Owned Elsewhere).
- IR-003 (Local Fix, delivery DR-001): the WEB-CHAT-A race in `github-skill-sources-probe.mjs` on the merged head. See "IR-003: WEB-CHAT-A" below.

### IR-003: WEB-CHAT-A (A15), Local Fix requested by delivery

- **Symptom:** on the merged head `2da617c87d` (this branch plus autobyteus-674), delivery saw WEB-CHAT-A fail 2 of 4 runs: the click on `chat-model-option-skill-fixture-model` timed out, with "element was detached", and another runtime's models were open.
- **Cause (Rule 9, reproduced with an instrumented throwaway copy, 1 failure in 8 runs at load 113–143):**
  - The chat page reads each runtime's availability in the background (`GetRuntimeAvailability` per runtime), and the answers land in any order.
  - The probe opened the model menu when only two runtimes had answered.
  - The menu opens upward, anchored at its bottom. Each later answer added a row and moved the rows above it up.
  - The pointer stayed where Codex had been clicked. Claude, then DeepSeek, then Antigravity moved under it, and each hovered row opened its own models in place of Codex's (`ChatModelMenu.vue` opens a runtime's flyout on `mouseenter`).
  - The catalog reads delivery saw are a consequence of the hovering, not the cause.
  - autobyteus-674 only shifted the timing. In passing runs every availability except Antigravity's had answered before the open.
- **Fix (`autobyteus-web/tests/e2e/github-skill-sources-probe.mjs`):** a condition, not a sleep.
  - `runtimeAvailabilitySettled` reads the page's `runtimeAvailability` store: it has fetched (or recorded its inventory error), it is not loading, and no runtime's request is pending.
  - WEB-CHAT-A opens the menu only once that holds.
  - It chooses Codex only once the re-check the opening starts has answered. Opening the menu re-checks unavailable runtimes, here Antigravity.
  - Before the option click it waits for `chat-model-list-codex_app_server`.
  - No assertion changed.
- **Instrumented confirmation:** in three runs the menu kept one layout for the whole pick, and Codex was the only runtime row under the pointer.
- **Other probes that open the model menu after loading `/chat` (checked, unchanged):**
  - `openRuntimeList` (hover, check, click only when needed, then enter the flyout sideways): chat-composer-polish, chat-composer-menus-open-upward, chat-draft-rows-live, chat-entry-live, cross-scope-agent-mentions-live.
  - `chooseModel`/`chooseRuntime` (hover or click retried until `chat-model-list-<runtime>` shows, or until the runtime row exists): run-settings-live, delegated-launch-defaults, model-list-journeys, runtime-switch-members.
  - Search instead of the runtime list: delegated-copy-own-file-cases.
  - Retry loops: projects-left-navigation, project-manager-ux.
  - `fresh-run-auto-approval-probe.mjs` `chooseModel` has the same three unguarded clicks. It first waits for "New chat model ready", and that label is set only after `resolveStartModel` has awaited every runtime's availability (`startModelDefaults.ts`), so it is not affected.
  - `chat-entry-live` C12 uses the narrow drill-in sheet, which does not open flyouts on hover.
  - So WEB-CHAT-A was the only unguarded instance.
- **Result:** the fixed probe passed 6 of 6 full runs on the merged head, at loads 41, 55, 173, 185, 124 and 62. Every run cleaned up: browser, processes, ports and data. Evidence: `evidence/IMP-A15-webchat-race.log`.
- No product source changed. Round A touched tests, probes, fixtures, the iOS icon set and TESTING.md only.
- Commits:
  - `dc2d293742` (A1, A2)
  - `e47189db5b` (A3, A6)
  - `c443420205` (A8)
  - `3a1953ba1c` (A9)
  - `652bac1464` (A7)
  - `8ca7d7cc31`, `a68a9c433e` (A11)
  - `d19c961846` (A10)
  - `8685556e05` (A4)
  - `01630cf3bb` (A15)
  - `bd05121281` (A12)
  - `f7edfc8d7d` (A14)
  - `1a02ea39db` (A13)
  - `9b826a0d31` (ticket documents and evidence, IR-001)
  - the IR-002 documents commit (SR-003 decisions)
  - the IR-003 commit (WEB-CHAT-A condition wait, delivery DR-001), on top of delivery's merge `2da617c87d` and `8ecff4552d`

### The two new failures (DEC-004): both test drift, no product defect

- **A1, request-origin 403** (`tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts`):
  - **Cause:** the run inherited the shell's `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:29695` (the live app's, along with 28 other `AUTOBYTEUS_*` variables), and dotenv never overrides a variable the process already has. So the suite's `.env` name `studio-node.company.example` was never allowed.
  - Proven three ways: 11/11 with that variable unset, 11/11 in a clean `env -i` environment, and 1 failure from the agent shell.
  - **Fix:** the suite removes the four settings it writes to its `.env` from the process, and restores them after. It now passes from the shell too.
  - TESTING.md already says E2E runs inherit the shell; the SD's verification run was made in that environment.
- **A2, OT-1** (`tests/e2e/run-history/open-task-tree-upgrade-startup.e2e.test.ts:196`):
  - **Cause:** since migration `20261122_agent_org_units_own_runs_v1`, Org units own their runs, and "a delegation by a unit's agent names the unit run as its delegating run" (`docs/modules/agent_orgs.md`, Delegation). For an Org, the Manager is its direct agent, so the delegating run is the Manager's run; the test expected the Org run.
  - **Fix:** OT-1 now expects the delegating run per kind. OT-1..3 pass, gated.

### Items

| # | Done | What changed |
| --- | --- | --- |
| A1 | Yes | As above |
| A2 | Yes | As above |
| A3 | Yes | `standalone-unreadable-tree-containment` no longer walks `memory/episodic/`. Its name filter never matched the catalog's `catalog.md`/`index.md`, so the race could not happen there before either. The exclusion is now explicit. TESTING.md has a "Derived episodic catalog" rule. |
| A4 | Yes | See the A4 rows below |
| A5 | No change needed | The spec already times the capture call alone (`startedAt` right before `captureScreenshot`, after window setup). Captures took 143–382 ms against 2,500 ms, at load ~150 and under synthetic file-event load. One synthetic-load run hit the whole run's 90 s guard at load 268 with no output (Electron never finished starting); that is not the capture bound, and I left the guard as it is. |
| A6 | Yes | TESTING.md names `os-file-event-probe.ts` (`labelFileEventTimeout`, `osDeliversFileEvents`) and the three limits, including `SERVER_UNDER_FSEVENTS_LOAD_TEST_TIMEOUT_MS`. |
| A7 | Yes | The four iPad @1x slots and their PNGs are removed; iOS 17 has no 1x iPad. Kept as explicit slots, not one 1024 universal icon (smaller change). `ios-icon:check` reports all 14 slots match; the contract check passes; `actool` (iOS 17, iPhone and iPad) gives 0 warnings. |
| A8 | Yes | `agy-tps-cli.mjs` `init.tools` lists the eight registry names. Control: the old fixture gave 1 `AGY_CAPSULE_TOOL_NOT_IN_REGISTRY`, the new one 0. The suite then fails at its browser step "Agent stream did not connect" with both fixtures (FU-001). |
| A9 | Yes | RR-10 expects each reminder right after its input (628 D-2). RR-11 is skipped, with the reason recorded: it needs `RESTART_REMINDER_BASE_SERVER_DIR`, a pre-526 build, and reads only the last item. |
| A10 | Yes | See the A10 rows below |
| A11 | Yes | See the A11 rows below |
| A12 | Ran to a result | See the A12 rows below |
| A13 | Partly | See the A13 rows below |
| A14 | Yes | See the A14 rows below |
| A15 | Yes | See the A15 rows below |

**A4: watcher, root-only and network cases**

- The unit watcher test has reported its OS events itself since autobyteus-526 (`c65a971c90`). Its rename waits therefore wait for no OS event, so FU-500-14's unit half was already fixed.
- `package-auto-refresh`'s waits now throw the shared `labelFileEventTimeout` label at their limit.
- The two `chmod` cases skip for uid 0 (`RUNS_AS_ROOT`), with the reason stated.
- `studio-server-http-contract`'s 403 was not a root problem. In a container the node admits every arrival by design (NA-4, `docs/design/node_access_model.md`), so the case now asserts 403 outside a container (NA-3) and 200 inside one, using `runsInContainer()`.
- Results: 41/41 at idle file events, and 41/41 under synthetic file-event load (`fseventsd` 127–133%, load average 195–268).

**A10: the 12 startup-migration files**

- **Eight now use `faithful-upgrade-ledger.ts`:**
  - **DRO:** its own-row-only ledger had left the later Org-units migration counted as done, so DRO-1 failed with "AgentOrg package is not admitted".
  - **TAU:** its hand-kept list missed seven later migrations.
  - **The others:** work-trace, project-task-titles, raw-trace, retired PTM, RRB-1 and SID-2.
- **New `SERVER_OWN_PATHS`:** these are the files the ledger's first start leaves and every start rewrites (db, logs, home, `memory/episodic`). They stay out of byte-identity checks.
- **TAU's `memory/` snapshots** no longer walk the episodic folder. A running server renamed its temp file between a listing and a read, causing ENOENT under synthetic load. The shared fixture gained a `skipFolder` option for this.
- **Reason recorded instead (four files):**
  - attachment-links, late-team-history-v2 and node-vocabulary build their data with this build and turn back only the released parts, so only the matching migrations are pending; a faithful ledger would rerun later migrations on data already in their shape;
  - team-run-v1 writes the released cohort's ledger by hand.
- New installs (RRB-2, SID-1) keep the empty ledger.
- Final run: all 12 files, 30 tests pass.

**A11: phone probe case IDs**

- New cases take the ID `MSP-<ticket>-<n>`; existing IDs stay.
- The guard moved to `tests/e2e/mobile-shell-case-ids.mjs`, with a spec (4 cases: planted duplicates of both forms, and the real sources).
- The probe refused planted duplicates of both forms and exited 1 before starting anything.
- TESTING.md has the rule.

**A12: the two stale probes**

- **Both probes** now read the current shapes: `runTree` rows; a copy messaged on its own Team stream, with its status and queued input read there; current operation names and hydration keys; the hub's log in the run's own folder; `isTreeRowExpanded`.
- **Default-collapse probe:** 7/7.
  - B-002: Space activates a Team row like Enter, opening it and never collapsing it (`activateRow`). Two temporary diagnostic runs showed the row keys stay stable.
  - B-005: the hub's stream announces changes as `run_tree_changed`.
- **Large-hub probe (seeded with 12 Teams):** S-API, S-001..S-003, S-ROWS, L-001..L-009, L-011, L-005, L-006, L-012 and L-007 pass. L-002 now expects no reload of an opened copy after a delegation on its hub, since the copy is its own run.
- **L-010 fails:** a cold open of a copy whose conversation is 2.3 MB issues the projection and file-changes requests twice. It reproduces at load ~38. This is a product defect (FU-004). Per DEC-005, Round C owns it (REQ-014), and L-010 stays failing here, not loosened.
- Neither probe was retired.

**A13: file-preview probe**

- **Done:**
  - the fixture loads with its `~/` imports resolved (the old vm crash);
  - the Org's tree rows, with the delegated Team copy, are answered from the fixture (`runTree`);
  - a start that fails, or SIGINT/SIGTERM (also while the start is still running), stops the probe's instance. A forced stop left none (AC-006).
- **Not done:** N-001..N-009 do not pass. The probe opens the copy as an Org member (`rootSubjectKind=agent_org&memberAddress=/team/lead`). Since autobyteus-461 a copy opens as its own Team run (`teamRunOpenCoordinator`: resume config plus member hydration), which the probe does not fake. N-001 times out; the app asked only `GetAgentOrgRunInspection` and `GetAgentOrgRootHistory`.
- Making it pass means rebuilding the probe's journey around that open, which is beyond the design's three named changes. Per DEC-006, Round B owns the rebuild (REQ-015). Round A keeps the three repairs above.

**A14: SIR-002**

- **Run 1:** the second start changed `restart-resume/running-runs.json` and a member's capsule `mcp_config.json` (this start's agent-tools URL). These per-start files are now excluded, as the first-start check already allowed.
- **Run 2:** the run answered, but no launch followed the message. The argv log (run with `--keep`) shows two launches on the run's own conversation after the upgrade, before the message: the run's activation after a start. Resumes are now counted since the upgrade.
- **Run 4:** Pass. FU-003 of autobyteus-437 (the helper run) was already fixed by 500.

**A15: browser probes**

- **IP-03:** the node's built-in Model Router is internal too. The probe now checks the badge on its own agent's card, and that every badge is on an agent the store marks internal.
- **RSW-01:** passed unchanged.
- **WEB-002:** update checks read the head through git `ls-refs` on github.com since autobyteus-627. The fixture emulated only the REST API and codeload, so the check went to the real github.com. The fixture now answers `ls-refs`; all 8 cases pass.

## Known And Owned Elsewhere (SR-003)

The Solution Designer decided IR-001's two open points (`requirements-doc.md` DEC-005 and DEC-006):

1. **L-010, a product defect (DEC-005 → Round C, REQ-014):** a cold open of a delegated Team member loads its conversation twice. Round C fixes it, finding the cause first. It is not a prerequisite. In Round A the product is unchanged, and L-010 stays failing, not loosened. Expect large-hub L-010 to fail on this branch.
2. **A13 journey (DEC-006 → Round B, REQ-015):** rebuilding the journey so the copy opens as its own Team run moves to Round B. Round A keeps the three repairs: fixture loading, tree rows, and stopping the instance on every exit path. Expect N-001..N-009 to fail on this branch. "A forced crash leaves no instance" holds.

**Follow-ups in `follow-ups.md`:**
   - FU-001: the TPS browser probe's stream doesn't connect;
   - FU-002: the stale `runsInContainer` comment;
   - FU-003: `task-closure-tree-probe` reads the old `collaboration/` path.

## Routing Classification (Mandatory)

- `Medium` / `Low` (design-spec): `Confirmed`. No product change was made.
- Selected route: `API/E2E` (direct route, Small/Medium + Low). IR-001 first went to the Solution Designer for DEC-004. Its decisions (SR-003) leave Round A's scope unchanged. Lightweight self-review: `Yes`.

## Reviewed Behavior Implementation Trace

| Requirement | Items | Result |
| --- | --- | --- |
| REQ-002 / AC-002 | A1, A2, A9 | request-origin 11/11; OT-1..3 pass; RR-10 passes, RR-11 skipped with reason |
| REQ-003 / AC-003 | A3 | both suites exclude `episodic/`; TESTING.md rule |
| REQ-004 / AC-004 | A4, A5, A6 | pass under synthetic load; label helper used; root-only cases skip for uid 0 |
| REQ-005 / AC-005 | A7, A8 | registry names; icon checks green |
| REQ-006 / AC-006 | A12–A15 | default-collapse 7/7; large-hub all but L-010 (Round C, REQ-014); SIR-002 pass; IP-03, RSW-01 and WEB-002 pass; file-preview: forced crash leaves no instance, journey N-001..N-009 owned by Round B (REQ-015) |
| REQ-007 / AC-007 | A10 | 12/12 files pass; ledger or recorded reason |
| REQ-008 / AC-008 | A11 | guard module with spec; TESTING.md rule |

- Scope Guardrail kept: `Yes`. No product change; findings outside scope are in `follow-ups.md`.

## Legacy / Compatibility / Size

- No compatibility paths.
- Dead code removed in touched files: `viewFor` in the collapse probe; the unused `initial`; `DatabaseSync` and hand-kept migration lists in DRO and TAU.
- Persisted data: `Not Affected`.

## Environment Or Dependency Notes

- macOS 26.5.2, Node v22.23.1, Chrome via `PLAYWRIGHT_CHROME_EXECUTABLE_PATH`. The worktree was prepared by the Solution Designer.
- The packaged desktop app was built once for A13 (`isolated-app start --build`); `electron-dist/` is untracked.
- Load from other processes ranged up to an average of 456 during the large-hub runs. I imposed a synthetic file-event load only for A4/A5: six bounded churn processes, stopped, with their folders removed.
- All probe instances, seeds and temp folders I created are removed. An older isolated-instance record (`iso-62641-58dd`, 2026-11-25, not running) is not mine and is untouched.

## Checks Run

Evidence: `tickets/in-progress/test-maintenance-546/evidence/IMP-A*.log`.

| Check ID | Command | Commit | Code | Criteria | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-A1 | request-origin E2E from the shell, unset, `env -i`, after the fix | base / A1 commit | test setup | AC-002 | Pass | `IMP-A1-request-origin.log` | run 1 `"status": 403`; runs 2–4 `Tests  11 passed (11)` |
| IMP-A2 | OT suite, gated, clean env | base / A2 | OT-1 | AC-002 | Pass | `IMP-A2-open-task-tree-ot1.log` | before `own file: expected 'ot_manager_…' to be 'ot_delivery_org_…'`; after `Tests  3 passed (3)` |
| IMP-A3 | standalone containment, gated | A3 | fingerprint | AC-003 | Pass | `IMP-A3-episodic-fingerprint.log` | `Tests  2 passed (2)` |
| IMP-A4 | watcher unit, package-auto-refresh, studio contract; idle and synthetic load | A4 | waits, root skip, NA-3/NA-4 | AC-004 | Pass | `IMP-A4-watcher-root-load.log` | `Tests  41 passed (41)` twice; fseventsd 127–133% |
| IMP-A5 | screenshot electron spec at load and under synthetic load | base | capture timing | AC-004 | Pass (no change) | `IMP-A5-screenshot-bound.log` | `Tests  7 passed (7)`; `"ms":143…382` |
| IMP-A7 | `ios-icon:check`, contract check, `actool` | A7 | icon set | AC-005 | Pass | `IMP-A7-ios-icons.log` | `all 14 slots match`; `iOS release contract checks passed.`; 0 |
| IMP-A8 | TPS transport E2E, new and old fixture | A8 | fixture | AC-005 | Pass for A8 | `IMP-A8-agy-tps-registry.log` | warnings 0 vs 1; `Agent stream did not connect` in both (FU-001) |
| IMP-A9 | restart-reminder built server | A9 | RR-10 | AC-002 | Pass; RR-11 skipped | `IMP-A9-restart-reminder.log` | `Tests  8 passed \| 4 skipped (12)` |
| IMP-A10 | the 12 migration files, gated, clean env; before, per file, final | base / A10 | ledgers | AC-007 | Pass | `IMP-A10-migration-ledger.log` | before `1 failed \| 29 passed`; final `Test Files  12 passed (12)`, `Tests  30 passed (30)` |
| IMP-A11 | case-ID spec; probe with planted duplicates | A11 | guard | AC-008 | Pass | `IMP-A11-phone-case-ids.log` | `duplicate case IDs MSP-01 (…); MSP-546-1 (…)`, `exit=1` |
| IMP-A12 | default-collapse probe; large-hub seed + `--live` measures | A12 | probes | AC-006 | collapse Pass; large-hub all but L-010 (known, Round C) | `IMP-A12-default-collapse-probe.log`, `IMP-A12-large-hub-probe.log` | collapse run 4 all `Pass`; `L-012 Pass`; `L-010 Fail: Unexpected requests`, `{"GetTeamMemberRunProjection": 2, "GetTeamMemberFileChanges": 2}` |
| IMP-A13 | file-preview probe on the packaged build; forced stop | A13 | probe | AC-006 | Round A repairs Pass; journey known (Round B) | `IMP-A13-file-preview-probe.log` | `running after: []`; N-001 Fail (journey, REQ-015) |
| IMP-A14 | SIR-002 via delegated-launch-defaults | A14 | cases | AC-006 | Pass | `IMP-A14-sir-002.log` | run 4 `SIR-002 Pass` |
| IMP-A15 | internal-agents, runtime-switch, github-skill-sources probes | A15 | probes | AC-006 | Pass | `IMP-A15-browser-probes.log` | `Pass IP-03`; `RSW-01 Pass`; `WEB-002-check-cancel: Pass` |
| IMP-A15-R | `github-skill-sources-probe.mjs` 6 full runs on the merged head (`env -i`), plus the instrumented reproduction | `8ecff4552d` + IR-003 | WEB-CHAT-A | AC-006 | Pass 6/6 (loads 41–185) | `IMP-A15-webchat-race.log` | failing timeline `over el=chat-runtime-claude_agent_sdk`; fixed `runtime rows hovered: ['chat-runtime-codex_app_server']`; `fixed run 1..6 … result=Pass` |
| IMP-TC | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | final | all TS | — | Pass | this table | server `(baseline 972 in 299 files)` PASS; web `(baseline 85 in 35 files)` PASS |

- Not run:
  - the uid-0 skips (no root run here; the condition is `process.getuid?.() === 0`);
  - RR-11 (needs a pre-526 build);
  - the large-hub probe at 50 Teams (12 used; L-009 needs 9 or more).

## Frontend Rendered-Result Check

`Not Applicable`: no product UI changed. The probes drive the real UI as tests.
