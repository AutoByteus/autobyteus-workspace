# Code Review Report

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`, round 4. The structural sections below are carried from CRR-001 and CRR-003
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `card/desktop-control-card.html` and `.png`, `evidence/gnome-lab/`, `evidence/results/prototype-contract.md`
- Relevant Solution Revision IDs: `SR-003`
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-002`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-002` (on `IR-001`)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: 4
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E round 2, `Fail`, from `/api_e2e_engineer`
- Prior Review Round Reviewed: 3 (CRR-003, `Pass`)
- Latest Authoritative Round: 4
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: `API-REV-002`
- Delivery fields: `N/A`
- Failing Case IDs: API-V02 (AC-002; UC-002, REQ-002)
- Exact Failing Commands / Execution Mode: `evidence/API-V-vm-scripts/` (`cycle.sh`, `act.sh`, `relaunch.sh`, `grants.sh`) on a virtual Ubuntu 26.04 desktop with the built AppImage as a managed install
- Failure Evidence Paths: `evidence/API-V02-app-id-and-restarts.log`, `API-V02-after-restart-refused.log`, `API-V02-relaunch-refused.log`
- Reality check of the failing case: "Failure-Origin Review (Round 4)", below

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new trust boundary (the user's desktop) and a frozen contract that grew.

## Failure-Origin Review (Round 4)

### Reality check, answered before reading the code

- **Quit and start again from the app grid: go on.** The user allows control, quits AutoByteus and opens it again later. This is AC-002 itself. Nothing was held or scripted. It needs one start in which the node gets another app id, seen by itself in 1 of 11 starts.
- **Restart by the app after an update: not shown for this installation.** The probe started the app in a scope of its own. A real update of a managed install on 2026-12-24 did something else: the launcher started the new version inside its first scope, so the node server kept its app id (`evidence/code-review/CRR-004-app-id.log`). Do not design for this emulated case. API-V05, a real update on the virtual desktop, will settle it.
- The failure does not depend on the second case.

### Cause: the design leaves open which app asks

- GNOME stores the permission under an **app id** and honours it only for the same id. A program outside a sandbox gets its id from the systemd scope it runs in. The session program runs in the node server's scope, so the id depends on how that start went.
- **Proven alone, without a restart or systemd** (`evidence/code-review/CRR-004-app-id.log`):

  | Allowed as | Used as | Result |
  | --- | --- | --- |
  | no id | no id | Works, no window |
  | no id | an id | `session: noAnswer`, refused; permission deleted, card "Your desktop no longer remembers your permission" |
  | an id | the same id | Works, no window |
  | an id | no id | Refused and deleted, as above |

- The code does what the design says: `noAnswer` at a tool's start means the permission is useless, so it is deleted.

### Why it is a Design Impact and not a Local Fix

`org.freedesktop.host.portal.Registry.Register` does give the program a fixed id, and the permission then holds. But it is not a bounded change in `desktop_session.py`:

- Register fails with "App info not found" unless a `.desktop` file of that id is installed. A managed install has `autobyteus-managed`. A plain AppImage or a node started without the app has none.
- So someone must decide which id and name GNOME shows, who provides the file or the id (the app, the node or the extension, which today writes only in its own folder), and what happens where neither exists.
- It must be the connection's first portal call, so the place for it is where the bus connection is made (`desktop_bus.py:56`).
- The design has no rule for any of this. DEC-008 and E-04 name the open question, and `investigation-notes.md:63` lists it as unknown.

Not tried: Register with the managed install's own file, which is `applications/autobyteus/managed.desktop`, one folder deeper than the file in my probe.

### Review gap

Partly. The source alone does not show it, because the app id comes from systemd at run time. But the open question stood in the investigation notes, and it decides an acceptance criterion. In CRR-001 I passed it on as a risk after an app update only, and did not ask what it means for every restart (AC-002).

### The tester's loose observation: explained as far as the code goes

One `ctrl+u` was refused as "changed or is gone" on an unchanged screen after about 6 s, on a heavily loaded host. `frame()` gives up after 5 s without a picture, and `require_same_screen()` says the same words for that. Nothing was sent and a retry works, so this is no finding. It is read from the code, not reproduced.

## What Round 2 Found, And What Round 3 Checked

- **Round 2 (CRR-002, API-P01 and API-P02):** the session program looked the shared screen up once, at the session's start. After an undock, clicks, wheel turns and keys reached the screen the user never shared. After a change of scale or orientation, a click could land in another place. Both cases are real use with one coincidence: the user undocks, or changes the screen, while the agent works. An agent thinks for seconds between a look and its next action (8.8 s between two presses in API-E06). Evidence: `evidence/code-review/CRR-002-*.log`.
- **Round 3, the fix:** `act()` first calls `require_same_screen()` (`desktop_session.py:295`), which reads one picture through the portal's stream. If the stream has ended or the size differs, it sends nothing and ends the session as `failed`, with a message that says to look again. It stands before the choice of the action, so every kind of action is covered. `fail()` still lets a lock or a stop that is already on its way win.
- **What I checked for side effects:**
  - Plugging or unplugging a screen that is not shared still leaves actions working (IMP-09).
  - A still screen still gives a picture, and all earlier live cases pass (IMP-10).
  - An action takes 60 to 85 ms longer (IMP-11). The longest wait for a picture is 5 s, inside the 15 s limit for an answer.

### Two questions from the implementer

1. **FU-007, with two screens connected keys and text go to the window that has the keyboard focus: a follow-up, agreed.** REQ-003 limits what the agent sees and where its points come from; it does not say that keys stay on the shared screen. The program sends keys without a screen, and the agent's clicks do stay on the shared one. This is not CR-003, where the shared screen was gone and the agent acted blind. FU-007 already asks for the decision: say it on the card, or ask for a click on the shared screen first.
2. **The first look after a change fails with "stream error: target not found": accepted.** A look sends no click or key, the design's `failed` row allows exactly this, and the next look works. Plainer words would be nice at the next change.

## Review Scope

- Changed implementation and behavior reviewed: the whole change in three repositories:
  - core `62359603f4` against `3060fe3960` (this round: its difference to `833b79e6de`)
  - extensions `5d7fb8b` against `16d283b` (this round: its difference to `b1a03e4`)
  - agents `f0de009` against `3342df0`
- Files / areas reviewed: every changed source, test and doc file. Also the unchanged code they run through: Extension Manager, server part host, and the computer tools they are modelled on.
- Explicit exclusions: anything on the user's desktop. No program of this change was run on this host outside Docker.

## Use Cases And Behavior Basis

- Approved requirements basis understood: UC-001 to UC-007, REQ-001 to REQ-012, DEC-001 to DEC-009
- Design spec's use cases and production paths verified against the implementation: yes, each traced in the code
- Design review report and round confirmed: `design-review-report.md`, round 2 (Pass)
- Behavior-basis status: `Contradicted` for UC-002 (REQ-002, AC-002), `Confirmed` for the others
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

`X/` = `desktop-control/server/` in extensions, `S/` = `autobyteus-server-ts/src/` in core.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | `Confirmed` | `S/extensions/domain/extension-availability.ts` (role, container) → `X/index.mjs` `#checkReadiness` → `X/desktop_bus.py` `check`. Without Python the server part names the packages itself. The command is shown, never run | |
| UC-002 | `Contradicted` (round 4, CR-004): the grant is not reliably remembered. The rest `Confirmed` | Card → `allow` → session job → `#allowAnswered`: Cancel, no answer and each switch left off have their own answer. An incomplete grant is forgotten again; a complete one is written to `permission.json` (0600) | |
| UC-003 | `Confirmed` | Tool → `S/desktop-control/desktop-control.ts` `ask` (refuses an application's run) → `Control.#perform` (one at a time, one run) → `#open` (looks up the permission first, no window) → program. The program first makes sure that the shared screen is unchanged. The warm-up comes before `ready`, so the first action counts | |
| UC-004 | `Confirmed` | Top bar: `Session.Closed` → `on_closed` → `#conclude`. Card: `stopControl`. Both store `stopped` before the agent is answered; only `resume` or a new Allow clears it | |
| UC-005 | `Confirmed` in code | `on_closed` asks the screen saver whether the screen is locked → `locked`; the permission stays. A real lock is AC-007, with the user | |
| UC-006 | `Confirmed` | `forget` → `#discard` → store entry, then the record. Remove reaches it through `stop(ctx, { removing })`, also for an extension that is Off | |
| UC-007 | `Confirmed` | Operator's `agent-config.json` lists the six tools; its skill picks them on Wayland and the scripts elsewhere | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-003, REQ-003 | `User` | User, through the Operator | A long desktop task | Agent's tool calls | `Normal` | Look, act, look again, many times in one session | Each look is current; nothing is held after use | Requirements | `Supported Normal Scenario` | `Use` |
| SC-2 | UC-003, REQ-003, REQ-004 | `User` | Agent | Press one character key in an app | `press_keys_on_desktop` | `Normal` | Key names → keysyms → portal | The key arrives, or the agent knows what to use instead | The tool's own description | `Supported Normal Scenario` | `Use` |
| SC-3 | UC-002, AC-004 | `User` | User | Presses Cancel in GNOME's window | Card, Allow | `Explicit Edge` | The portal answers, then closes the session | The card says it was cancelled, not stopped | AC-004; live test | `Supported Explicit Edge Scenario` | `Use` |
| SC-4 | UC-006, REQ-010 | `User` | User | Removes the extension while it is Off | Settings → Extensions | `Explicit Edge` | Manager → `stop({ removing: true })` | The permission is revoked | REQ-010, MP-3 | `Supported Explicit Edge Scenario` | `Use` |
| SC-5 | UC-003, REQ-003 | `User` | User | Undocks, or changes the shared screen's scale or orientation, while the agent works | The desktop itself | `Explicit Edge` | The stream ends, the session stays, the agent's next action follows | The action is refused; nothing reaches another screen or place | API-P01, API-P02 | `Supported Explicit Edge Scenario` | `Use` |
| SC-6 | UC-002, AC-002 | `User` | User | Allows control, quits AutoByteus, opens it again | App grid | `Normal` | New node server, perhaps with another app id → an agent's call | The call works without a window | API-V02 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CG-1 | One file descriptor leaks at each look | SC-1 | Every desktop task looks many times; no coincidence | `frame()` duplicates the PipeWire descriptor and never closes the copy. It is freed when the session ends | Live probe: 17 open after 1 look, 117 after 101 | `Promote` | This ticket | Low: the limit here is 524288, so no real task reaches it. CR-001, resolved in round 3 |
| CG-2 | A character that is not on the keyboard is reported done, and nothing is typed | SC-2 | An agent that wants one `ü` or `€` on a US keyboard may use the key tool, as its text allows | keysym sent → GNOME has no key for it → no event | Live probe: `ü`, `€`, `你` give `done` and no key event; `A`, `1`, `/` arrive | `Promote` | This ticket | Low: the event was sent (REQ-004) and `type_on_desktop` types any text exactly (REQ-003). Only the tool text misleads. CR-002, resolved in round 3 |
| CG-8 | An action uses a screen that is gone or has changed | SC-5 | See the failure-origin review: one coincidence, ordinary timing | Input reaches a screen the user never shared, answered `done` | API-P01, API-P02, CRR-002 logs | `Promote` | This ticket | High: CR-003, resolved in round 3 |
| CG-9 | Two screens connected: keys go to the focused window on the unshared one | UC-003 | A user with two screens types on one while the agent works on the other; no coincidence | GNOME sends keys to the focus | IMP-09: the warm-up's Shift | `Promote` | Follow-up | FU-007 |
| CG-11 | The desktop knows the program under changing app ids | SC-6 | See round 4: ordinary restart, nothing held | The permission is refused and deleted | API-V02, CRR-004 log | `Promote` | This ticket | High: CR-004 |
| CG-12 | The app restarts itself in a scope of its own after an update | SC-6 | A real managed update kept the scope | | CRR-004 log | `Hold for Evidence` | | API-V05 decides |
| CG-10 | The screen changes between the check and the end of the same action | SC-5 | Needs the undock within about half a second | | Code | `Reject` | | Coincidence in a short moment |
| CG-3 | The screen saver does not answer, so `on_closed` waits | UC-005 | Needs GNOME's screen saver to hang at the moment of a stop | Card waits longer | Code | `Reject` | | Unsupported coincidence |
| CG-4 | The portal is not up yet at login, so the card names a missing package | UC-001 | The app does not start at login by itself | | No autostart in the app's Electron code | `Reject` | | Not reachable |
| CG-5 | The user presses Stop on the card in the moment control has just ended by itself | UC-004 | Needs a press within about 2 s of the idle end | Card already shows not in use | Code | `Reject` | | Coincidence, no harm |
| CG-6 | Two nodes use one desktop | UC-003 | No supported set-up runs two desktop nodes for one user | | Requirements | `Reject` | | Unsupported |
| CG-7 | Package names appear in JavaScript and in Python | UC-001 | A computer without Python cannot run the Python check | Two lists for two cases | `WITHOUT_PYTHON`, `BINDINGS` | `Reject` | | Needed, no second owner |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Fail` (round 4) | UC-002 fails when the app id changes between two starts. The other use cases stand | CR-004 |
| Matches approved supplemental artifacts | 1 | `Pass` | Every sentence of the page is in the approved card; the 17 rendered states match (IMP-05) | None |
| Data contract followed | 2 | `Pass` | Job, message, action, `permission.json` and answer shapes are as in the design; core reads answers strictly (`desktop-control-contract.ts`) | None |
| Persisted-data transition decision followed | 2 | `Pass` | `Not Affected`: new data only, in the extension's folder | None |
| Reusable owned structures | 2 | `Pass` | One action type, one error type, one capability name | None |
| Shared-structure tightness | 2 | `Pass` | No shared base; the action is a union with one shape per kind | None |
| Data-flow spine preserved | 3 | `Pass` | Tool → `DesktopControl` → `Control` → program, and the ends back through `#conclude` only | None |
| Off-spine concern clarity | 3 | `Pass` | Clipboard, readiness, pictures and store each serve one owner | None |
| Task design health assessment preserved | 4 | `Pass` | Only `stop(ctx, { removing })` refactored, as decided | None |
| Ownership boundaries | 4 | `Pass` | Who may ask: `DesktopControl`. Whether and when: `Control`. How: the session program. One idle timer, one writer of `stopped` | None |
| Existing capability reuse | 4 | `Pass` | Extension Manager, server part host, tool manifest, MCP adapter and journal converter patterns reused | None |
| Repeated coordination ownership | 4 | `Pass` | Turn, run and end policy only in `Control` | None |
| No unjustified duplication | 4 | `Pass` | CG-7 judged; nothing else repeats | None |
| Empty indirection | 4 | `Pass` | The process binding carries the lazy lookup the tool registry needs, as computer tools do | None |
| Authoritative Boundary Rule | 4 | `Pass` | Tools use `DesktopControl` only; it uses the Extension Manager's public call only | None |
| Dependency graph | 5 | `Pass` | Parser graph, base and head: 24 new edges, all in the design's Dependency Rules. New pairs: `agent-tools → desktop-control`, `compositions → desktop-control`, `desktop-control → extensions`. Two-way pairs 63/63, largest cyclic group 79/79, `desktop-control` in no cycle. `evidence/code-review/CRR-001-module-graph.log` | None |
| Visible dependencies | 5 | `Pass` | Passed in by `desktop-control-composition.ts`; a missing binding throws | None |
| Interface clarity | 6 | `Pass` | Six tools with one job each; `view` and `act` take an explicit run | None |
| Separation of concerns | 7 | `Pass — deviation recorded, reason holds` | Three Python files instead of one (handoff, "Legacy / Compatibility Removal Check"): bus, clipboard, session | None |
| File placement | 7 | `Pass` | Matches the design's mapping; new core folder beside `computers` | None |
| Flat-vs-over-split layout | 7 | `Pass` | Three Python files, each read on its own | None |
| Naming | 8 | `Pass` | Glossary entries added; names match the design; both key texts now say what works | None |
| Patch-on-patch control | 9 | `Pass` | The Cancel fix changes where `Closed` is handled; it adds no flag around it | None |
| Test scenarios and assertions | 11 | `Pass` | The cases name their UC or AC; the live window reports the events it really got | None |
| Test fixtures/helpers | 11 | `Pass` | One `test-desktop.mjs`; I could reuse it for my own probe | None |
| No stale tests | 11 | `Pass` | "Newer than this app" cases moved from 5 to 6 | None |
| Tests changed outside the picked groups | 11 | `Pass` | None. The changed fixture `extension-packages.ts` serves the `extensions` group | None |
| Folder and name of each new test | 11 | `Pass` | `unit/desktop-control/`, `unit/agent-tools/desktop-control/`: right folder, clear names | None |
| Catalog entries and check | 11 | `Pass` | New group `desktop-control`; the catalog check is in IMP-02 | None |
| API/E2E readiness | 11 | `Pass` | The live desktop, the seam and the built node each have a runnable check | None |

## Source File Size And Structure Audit (If Applicable)

New small files (each under 220 lines: core tools, contract, service, composition, converters, `desktop_bus.py` 145, `desktop_clipboard.py` 84) pass and are not listed.

| Source File | Non-Empty Lines Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `desktop-control/server/index.mjs` | 0 | 556 (494 without comment lines) | `Pass — deviation recorded, reason holds` | New owner | Sections by owner: texts, keys, permission, pictures, program, control | Right | None | None |
| `desktop-control/server/desktop_session.py` | 0 | 356 | `Pass` | New owner | One session | Right | None | None |
| `desktop-control/ui/index.html` | 0 | 241 | `Pass` | New page | One card, two languages | Right | None | None |
| `S/extensions/services/extension-manager.ts` | 500 | 499 | `Pass` | Small | Unchanged owner | Right | None | None |
| `S/compositions/build-studio-server.ts` | 473 | 476 | `Pass` | Small | Composition only | Right | None | None |
| `S/extensions/server-parts/server-part-host.ts` | 168 | 170 | `Pass` | Small | Unchanged owner | Right | None | None |
| `S/extensions/domain/extension-description.ts` | 120 | 124 | `Pass` | Small | Unchanged owner | Right | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | Contract version 5 only adds; older packages keep their own version |
| No legacy old-behavior retention in changed scope | `Pass` | The Operator's X11 scripts are the approved path elsewhere (UC-007) |
| Dead code removed in the touched files and modules | `Pass` | A redundant delete in `runUpdate` was removed |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change
- Why: a new role, a contract version, tools and terms
- Files or areas likely affected: core `docs/modules/desktop-control.md`, `docs/modules/extensions.md`, `GLOSSARY.md`, `TEST-CATALOG.md`; extensions `DESIGN.md`, `README.md`, `TESTING.md`. One figure differs: `live.test.mjs:5` says 1.8 GB, `TESTING.md:29` says 1.6 GB, which is right. A remark, not a finding.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-1 | `Confirmed` | |
| MP-2 | `Confirmed` | |
| MP-3 | `Confirmed` | |
| MP-4 | `Confirmed` | Wider than recorded: an ordinary restart can trigger it, not only an app update (API-V02) |
| MP-5 | `Confirmed` | |

New or reclassified premises: `None`.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-004 (High) |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 9.7, for the summary only. Category 1 is updated in round 4; the others are carried from CRR-001 and CRR-003.

## Findings

### CR-004 — A restart can lose the user's permission

- Severity and category: `High`, category 1 (new in round 4; API-V02)
- Protects: UC-002, REQ-002 ("remembered until revoked, and later use needs no prompt"), AC-002. Candidate CG-11
- Problem: the desktop knows the session program under the app id of whatever scope the node server runs in (`desktop-control/server/desktop_bus.py:56` connects without saying which app asks). When a later start gets another id, the agent's call opens GNOME's window for a second and is refused, and the permission is deleted. The user has to allow again.
- Required action: the design gives the session program one stable app id for every supported way the node is started, and says what happens where that is not possible. DEC-008 and E-04 are brought up to date.
- Proof expected: API-V02 passes over repeated starts from the app grid, and API-V05 over a real update.
- Classification and owner: `Design Impact`, `/solution_designer`

Resolved in round 3:

| Finding | Severity | Resolved by | Checked in the code |
| --- | --- | --- | --- |
| CR-003, input reaches a screen the user never shared | High | extensions `5d7fb8b` | `desktop_session.py:295`, called at `:354` before any input. The new live cases fail on the old program and pass on this one |
| CR-001, each look leaves a descriptor open | Low | extensions `5d7fb8b` | `frame()` closes its copy on every way out (`:244`). The new live case fails on the old program and passes on this one |
| CR-002, the key tool promises characters it cannot press | Low | core `62359603f4`, extensions `5d7fb8b` | Both texts name the user's keyboard and point to `type_on_desktop` |

## Judgements From Round 1

1. **`index.mjs`, 556 lines in one module: accepted.** A node reloads only `index.mjs` on an Update, so a second module would stay at the old version. The extensions `DESIGN.md` says so, and Computer Engine's module (783 lines) follows the same rule. The owners are clear sections.
2. **Three Python files instead of one: accepted.** They split by owner, and one file would have been 539 lines.
3. **Cancel reported as `stopped`: the fix is right.** `Closed` is now handled after the portal's answer in the same loop turn, so the answer wins. A real top-bar stop has no answer waiting and is still `stopped`. The live Cancel and stop cases cover both.

## Checks Of This Review

| Check | Commit | Result | Evidence |
| --- | --- | --- | --- |
| Live probe in the Docker test desktop: 101 looks, single keys, paste and clipboard, a 9,992-character paste | extensions `b1a03e4` | CR-001, CR-002. Text arrived exactly; the user's newest clipboard text was back each time and after the session | `evidence/code-review/CRR-001-live-probe.mjs`, `.log` |
| Module graph, base and head | core `833b79e6de` | Pass | `evidence/code-review/CRR-001-module-graph.mjs`, `.log` |
| Page texts against the approved card | extensions `b1a03e4` | Pass | Compared by script, no file |

Reused, not rerun: IMP-01, IMP-02, IMP-05 to IMP-07, and this round's IMP-09 to IMP-13. IMP-01 has 22 failures. The handoff traces them to the base commit or this machine, and I found none that touches this change.

## Follow-ups

- FU-008 and FU-009 (from API/E2E) are outside this ticket; not judged further here
- Follow-ups this review added: None. FU-007 (from the implementer) confirmed as a follow-up

## Classification

`Design Impact`

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- With the user present only: a real lock and unlock (AC-007), the Operator's task on his desktop (AC-010), and Allow plus a restart on his desktop (AC-002).
- Since CRR-001, API/E2E has run a real Codex agent with the tools and the card on a built node (API-E06 and the other journeys).
- Known only from reading or a simulation: a real logout, a real unplugged screen (a virtual one in API-P02), and the permission after a real app update (DEC-008).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` for the restart from the app grid; the emulated restart by the app is held for API-V05
- Material-Premise Gate: `Pass`
- Score: category 1: 7 (CR-004 High); no other category below 10
- Failure Origin (when applicable): design impact, no implementation defect
- Recommended Recipient (when applicable): `/solution_designer`
- Notes: API-P01 and API-P02 are fixed and pass
