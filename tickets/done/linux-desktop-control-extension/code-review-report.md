# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`, round 7 (contract version 7; CRR-006 and CRR-008 were test-code reviews)
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `card/desktop-control-card.html` and `.png`, `evidence/gnome-lab/`, `evidence/results/prototype-contract.md`, `evidence/app-id/`
- Relevant Solution Revision IDs: `SR-006` (on `SR-003` to `SR-005`)
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-004`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-005` (on `IR-001` to `IR-004`)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-009`
- Current Review Round: 7
- Review Scope: `Targeted Delta Review`: the merges `118d3ddc72` and `426a2e4`; the rest carried
- Review Scope Evidence (round >1): line by line, the ticket's own core change on the new base equals its change in round 6, except at the version number, one line the base brought back in `extension-manager.ts`, and delivery's documents. In the extension only the version in `extension.json` and in the header of `index.mjs` changed. Agents unchanged
- Trigger: source review request from `/implementation_engineer`, IR-005. The user wants the release as soon as possible (DEC-013)
- Prior Review Round Reviewed: 6 (CRR-007, `Pass`)
- Latest Authoritative Round: 7
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: `API-REV-004`
- Delivery Report Reviewed: `release-deployment-report.md`, `DR-001`, `DR-002`
- Failing case, evidence and reality check: `N/A` this round

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new trust boundary (the user's desktop) and a frozen contract that grew.

## What Round 7 Checked

autobyteus-945 (AutoByteus VPN) released contract version 6 in beta.7, so Desktop Control moves to 7. DEC-012 covers this without a new design round.

- **Version number.** Core supports 1 to 7 and reads `desktop-control` only from 7; `ownerRun` stays at 6. The packer packs all of `server/` only from 7. The version list had again merged to a wrong value without a conflict (1 to 6) and was set by hand. The released beta.7 parser reads the package as unsupported (IMP-30).
- **`extension-manager.ts`.** The base moved the start handling into `ExtensionStarts`. Both changes are kept: a pending start is cancelled first, then Remove loads and stops an Off part. A start that was still loading does not run afterwards, because its token is gone. Nothing of the replaced start fields is left.
- **AutoByteus VPN while Off.** Its `stop` only clears its own state and ends its program, so our Remove is safe for it. Proven right after Off and after a restart (IMP-31).
- **Free number.** `origin/personal` is still `19397e0ec8`, the merged base, and supports 1 to 6. No remote branch I checked (the 60 newest) uses 7.
- **One finding, CR-005 (Low):** two document lines still say 6.
- **CEL-01** failed once at the start of its test server and then passed twice. The case itself never ran in the failed try, and the cause is unknown. It reaches this ticket only through the version number, so it does not hold the review.

## What Round 6 Checked

autobyteus-834 released contract version 5 for the Shared File System while this ticket was in validation. SR-006 moves Desktop Control to version 6. IR-004 merges both new bases.

- **Version number, both repositories.** Core supports 1 to 6 and reads `desktop-control` only from 6; at 5 it reads no role. The packer follows the same rule, and packs all of `server/` only from 6. The Shared File System stays at 5. No text or test still ties Desktop Control to version 5.
- **The place that merged wrongly without a conflict** (`SUPPORTED_CONTRACT_VERSIONS`) is right. I looked for others: I compared the ticket's change on both bases, and read every file both sides changed. None found.
- **Places both sides changed keep both features:** the roles that need this computer, the release step (now awaited; Desktop Control is released first), the web role type, the documents.
- **Remove of an Off extension,** which this ticket changed, now also reaches the Shared File System. Core loads the part and stops it. Its `stop` reads its records first, never rejects and ends within 4.5 s of the 5 s allowed, so it cannot block Remove. Three states ran on a built server (IMP-22). This host has no mount helper, so taking away a share's link this way was read, not run.
- **Chinese card lines.** All seven texts match the design, and the page's words. Core and the card's reader accept the shape; an empty line for Off shows nothing (IMP-25, IMP-26).

## What Round 4 Found, And What Round 5 Checked

- **Round 4 (CRR-004, API-V02):** GNOME keeps the permission under an app id that depended on how the node was started, so an ordinary restart could lose it. SR-005 answers it with one fixed id, `com.autobyteus.DesktopControl`.
- **Round 5, the fix, traced:**
  - Allow and an agent's call both start a session only through `#startSession` (`index.mjs:609`). It writes the app file when it is missing or different, and puts the id in the job.
  - The program registers the id on the session's own connection before anything else is asked of the portal (`desktop_session.py:377`, `desktop_bus.py:67`).
  - If the file cannot be written or the id is refused, there is no session. The end is `failed`, which never deletes the permission, and the desktop is free for the next caller.
  - Remove deletes the app file after the permission, also for an extension that is Off. Off and Forget keep it.
  - Without the portal's registry the card says "Not available on this desktop", and the agent's text now covers a desktop that is too old (AR-011).
- **Proof:** the case "allowed in one scope, used in another" fails on the old code (IMP-14) and passes now (IMP-16).
- **Proven since** by API/E2E round 3 on a virtual machine: real scopes, log out, reboot and a real update (API-V02, API-V05).

### Three questions from the implementer

1. **`index.mjs` at 602 lines (533 without comment lines): accepted.** The reason recorded in the extensions `DESIGN.md` still holds: a node reloads only this file after an Update. All 46 new lines belong to the new owner, which SR-005 places here, and the file stays in clear sections.
2. **FU-011, one look without a picture: it stays a follow-up.**
   - It has been seen twice, once here and once by API/E2E on a busy host. The failed call sends nothing, keeps the permission, and the next one works. No acceptance criterion fails.
   - I tried to provoke it with 4,560 captures, on a still screen and right after clicks, with the desktop slowed to half a processor or beside 12 busy loops. None failed, and none even needed the pointer nudge. So the cause is probably not the nudge (`evidence/code-review/CRR-005-missing-frame.log`).
   - Without a cause, a retry in the code would be a guess. If API/E2E sees it again in ordinary use, it becomes this ticket's.
3. **A node with another `XDG_DATA_HOME` than the desktop session: accepted.** It takes a start from a terminal that sets its own folder. The design names this variable, the call fails safely, and a normal start works again.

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
  - core `118d3ddc72` against `19397e0ec8` (this round: the merge, by its difference to an automatic merge)
  - extensions `426a2e4` against `3dc7559` (this round: the same)
  - agents `f0de009` against `3342df0`
- Files / areas reviewed: every changed source, test and doc file. Also the unchanged code they run through: Extension Manager, server part host, and the computer tools they are modelled on.
- Explicit exclusions: the incoming Shared File System and AutoByteus VPN themselves, apart from their `stop`; anything on the user's desktop. No program of this change was run on this host outside Docker.

## Use Cases And Behavior Basis

- Approved requirements basis understood: UC-001 to UC-007, REQ-001 to REQ-013, DEC-001 to DEC-013
- Design spec's use cases and production paths verified against the implementation: yes, each traced in the code
- Design review report and round confirmed: `design-review-report.md`, round 4 (Pass)
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

`X/` = `desktop-control/server/` in extensions, `S/` = `autobyteus-server-ts/src/` in core.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | `Confirmed` | `S/extensions/domain/extension-availability.ts` (role, container) → `X/index.mjs` `#checkReadiness` → `X/desktop_bus.py` `check`. Without Python the server part names the packages itself. The command is shown, never run. From version 7; beta.5 and beta.7 read the package as unsupported (IMP-30) | |
| UC-002 | `Confirmed` | Card → `allow` → app file → session job, which registers the fixed app id → `#allowAnswered`: Cancel, no answer and each switch left off have their own answer. An incomplete grant is forgotten again; a complete one is written to `permission.json` (0600) | |
| UC-003 | `Confirmed` | Tool → `S/desktop-control/desktop-control.ts` `ask` (refuses an application's run) → `Control.#perform` (one at a time, one run) → `#open` (looks up the permission first, no window) → program. The program first makes sure that the shared screen is unchanged. The warm-up comes before `ready`, so the first action counts | |
| UC-004 | `Confirmed` | Top bar: `Session.Closed` → `on_closed` → `#conclude`. Card: `stopControl`. Both store `stopped` before the agent is answered; only `resume` or a new Allow clears it | |
| UC-005 | `Confirmed` in code | `on_closed` asks the screen saver whether the screen is locked → `locked`; the permission stays. A real lock is AC-007, with the user | |
| UC-006 | `Confirmed` | `forget` → `#discard` → store entry, then the record. Remove also deletes the app file and reaches both through `stop(ctx, { removing })`, also for an extension that is Off | |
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
| CG-11 | The desktop knows the program under changing app ids | SC-6 | See round 4: ordinary restart, nothing held | The permission is refused and deleted | API-V02, CRR-004 log | `Promote` | This ticket | High: CR-004, resolved in round 5 |
| CG-12 | The app restarts itself in a scope of its own after an update | SC-6 | A real managed update kept the scope | | CRR-004 log | `Reject` | | No longer matters: the fixed app id does not depend on the scope (round 5) |
| CG-13 | A look or an action finds no picture on an unchanged screen | SC-1 | An ordinary task; seen twice in several thousand captures | The call fails, nothing is sent, the next one works | IMP-17, CRR-005 log | `Promote` | Follow-up | FU-011; cause unknown |
| CG-14 | The node has another `XDG_DATA_HOME` than the desktop | UC-002 | A start from a terminal that sets its own | Every call fails until a normal start; permission kept | Live case "a name the desktop does not accept" | `Reject` | | Unusual start, safe outcome, as designed |
| CG-15 | Remove of an Off Shared File System now runs its `stop` | SC-4 | A user removes an extension that is off; no coincidence | A `stop` that fails would block Remove | `shared-file-system/server/index.mjs:1330`; IMP-22 | `Reject` | | It never rejects and is bounded |
| CG-17 | A start that is still loading when the user presses Remove | UC-006 | A click on Remove right after On; one ordinary step after another | A part started after its removal would keep running | `starts.cancel` before the load; `ExtensionStarts.start` checks its token | `Reject` | | Handled |
| CG-16 | Removing the Off extension takes away a link of the same name that another node on this computer made | SC-4 | Needs two nodes of one user on one computer, sharing under one name | | Code | `Reject` | | Unsupported set-up, as CG-6 |
| CG-10 | The screen changes between the check and the end of the same action | SC-5 | Needs the undock within about half a second | | Code | `Reject` | | Coincidence in a short moment |
| CG-3 | The screen saver does not answer, so `on_closed` waits | UC-005 | Needs GNOME's screen saver to hang at the moment of a stop | Card waits longer | Code | `Reject` | | Unsupported coincidence |
| CG-4 | The portal is not up yet at login, so the card names a missing package | UC-001 | The app does not start at login by itself | | No autostart in the app's Electron code | `Reject` | | Not reachable |
| CG-5 | The user presses Stop on the card in the moment control has just ended by itself | UC-004 | Needs a press within about 2 s of the idle end | Card already shows not in use | Code | `Reject` | | Coincidence, no harm |
| CG-6 | Two nodes use one desktop | UC-003 | No supported set-up runs two desktop nodes for one user | | Requirements | `Reject` | | Unsupported |
| CG-7 | Package names appear in JavaScript and in Python | UC-001 | A computer without Python cannot run the Python check | Two lists for two cases | `WITHOUT_PYTHON`, `BINDINGS` | `Reject` | | Needed, no second owner |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Pass` | All seven use cases traced, refusals included; UC-001 and UC-006 again in round 7. IMP-16, IMP-28, IMP-30 to IMP-32 | None |
| Matches approved supplemental artifacts | 1 | `Pass` | Every sentence of the page is in the approved card; the 17 rendered states match (IMP-05) | None |
| Data contract followed | 2 | `Pass` | Job (now with `appId`), message, action, `permission.json`, app file, status and answer shapes are as in the design; each status line and its Chinese are one record, so they cannot drift apart; core reads answers strictly (`desktop-control-contract.ts`) | None |
| Persisted-data transition decision followed | 2 | `Pass` | `Not Affected`: new data only, in the extension's folder | None |
| Reusable owned structures | 2 | `Pass` | One action type, one error type, one capability name | None |
| Shared-structure tightness | 2 | `Pass` | No shared base; the action is a union with one shape per kind | None |
| Data-flow spine preserved | 3 | `Pass` | Tool → `DesktopControl` → `Control` → program, and the ends back through `#conclude` only | None |
| Off-spine concern clarity | 3 | `Pass` | Clipboard, readiness, pictures and store each serve one owner | None |
| Task design health assessment preserved | 4 | `Pass` | Only `stop(ctx, { removing })` refactored, as decided | None |
| Ownership boundaries | 4 | `Pass` | Who may ask: `DesktopControl`. Whether and when: `Control`. Under which name: App identity, the app file's only writer. How: the session program, which registers what its job says. One idle timer, one writer of `stopped` | None |
| Existing capability reuse | 4 | `Pass` | Extension Manager, server part host, tool manifest, MCP adapter and journal converter patterns reused | None |
| Repeated coordination ownership | 4 | `Pass` | Turn, run and end policy only in `Control` | None |
| No unjustified duplication | 4 | `Pass` | CG-7 judged; nothing else repeats | None |
| Empty indirection | 4 | `Pass` | The process binding carries the lazy lookup the tool registry needs, as computer tools do | None |
| Authoritative Boundary Rule | 4 | `Pass` | Tools use `DesktopControl` only; it uses the Extension Manager's public call only | None |
| Dependency graph | 5 | `Pass` | Parser graph of `19397e0ec8` and `118d3ddc72`: the same 24 new edges as before, all in the design's Dependency Rules. New pairs: `agent-tools → desktop-control`, `compositions → desktop-control`, `desktop-control → extensions`. Two-way pairs 62/62, largest cyclic group 79/79, `desktop-control` in no cycle. `evidence/code-review/CRR-009-module-graph.log`; IMP-27 | None |
| Visible dependencies | 5 | `Pass` | Passed in by `desktop-control-composition.ts`; a missing binding throws | None |
| Interface clarity | 6 | `Pass` | Six tools with one job each; `view` and `act` take an explicit run | None |
| Separation of concerns | 7 | `Pass — deviation recorded, reason holds` | Three Python files instead of one (handoff, "Legacy / Compatibility Removal Check"): bus, clipboard, session | None |
| File placement | 7 | `Pass` | Matches the design's mapping; new core folder beside `computers` | None |
| Flat-vs-over-split layout | 7 | `Pass` | Three Python files, each read on its own | None |
| Naming | 8 | `Pass` | Glossary entries added; names match the design; both key texts now say what works | None |
| Patch-on-patch control | 9 | `Pass` | The Cancel fix changes where `Closed` is handled; it adds no flag around it | None |
| Test scenarios and assertions | 11 | `Pass` | The cases name their UC or AC; the live window reports the events it really got | None |
| Test fixtures/helpers | 11 | `Pass` | One `test-desktop.mjs`; I could reuse it for my own probe | None |
| No stale tests | 11 | `Pass` | "Newer than this app" cases now use the highest supported version plus one | None |
| Tests changed outside the picked groups | 11 | `Pass` | None. The changed fixture `extension-packages.ts` serves the `extensions` group | None |
| Folder and name of each new test | 11 | `Pass` | `unit/desktop-control/`, `unit/agent-tools/desktop-control/`: right folder, clear names | None |
| Catalog entries and check | 11 | `Pass` | New group `desktop-control`; the catalog check is in IMP-27 | None |
| API/E2E readiness | 11 | `Pass` | The live desktop, the seam and the built node each have a runnable check | None |

## Source File Size And Structure Audit (If Applicable)

New small files (each under 220 lines: core tools, contract, service, composition, converters, `desktop_bus.py` 153, `desktop_clipboard.py` 84) pass and are not listed.

| Source File | Non-Empty Lines Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `desktop-control/server/index.mjs` | 0 | 601 (532 without comment lines) | `Pass — deviation recorded, reason holds` | New owner | Sections by owner: texts, keys, permission, app identity, pictures, program, control | Right | None | None |
| `desktop-control/server/desktop_session.py` | 0 | 360 | `Pass` | New owner | One session | Right | None | None |
| `desktop-control/ui/index.html` | 0 | 241 | `Pass` | New page | One card, two languages | Right | None | None |
| `S/extensions/services/extension-manager.ts` | 464 | 464 | `Pass` | Small | Unchanged owner | Right | None | None |
| `S/compositions/build-studio-server.ts` | 487 | 490 | `Pass` | Small | Composition only | Right | None | None |
| `S/extensions/server-parts/server-part-host.ts` | 282 | 284 | `Pass` | Small | Unchanged owner | Right | None | None |
| `S/extensions/domain/extension-description.ts` | 134 | 138 | `Pass` | Small | Unchanged owner | Right | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | Contract version 7 only adds. The six packages at version 6 or lower are byte for byte as before (IMP-29); no earlier spelling of Desktop Control is read |
| No legacy old-behavior retention in changed scope | `Pass` | The Operator's X11 scripts are the approved path elsewhere (UC-007) |
| Dead code removed in the touched files and modules | `Pass` | A redundant delete in `runUpdate` was removed |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

Two stale document lines: CR-005.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change
- Why: a new role, a contract version, tools and terms
- Files or areas likely affected: core `docs/modules/desktop-control.md`, `docs/modules/extensions.md`, `GLOSSARY.md`, `TEST-CATALOG.md`; extensions `DESIGN.md`, `README.md`, `TESTING.md`. One figure differs: `live.test.mjs:5` says 1.8 GB, `TESTING.md:29` says 1.6 GB, which is right. A remark, not a finding. `autobyteus-web/docs/settings.md` and the extensions `README.md` each have one stale line: CR-005.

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
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-005 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 9.9. Categories 1, 2, 4, 5, 9, 10 and 11 are scored again in round 7; the others are carried, with the changed files checked.

## Findings

### CR-005 — Two document lines still say contract version 6 (Low, category 10)

- **Where:** `autobyteus-web/docs/settings.md:533` ("extension contract 6"), written by delivery in DR-002; extensions `README.md:31`, the table row ("contract version 6"). The same README says 7 at Desktop Control's own section and release order.
- **Protects:** the contract's documents. Version 6 is released without this role, so a reader would think beta.7 can run the extension.
- **Consequence:** wrong documentation only. No code, test or package reads these lines.
- **Action:** write 7 in both. Two words, no test to rerun.
- **Classification:** `Local Fix`, passed with. Delivery corrects it in its documentation sync before the merge, so the release does not wait.

Resolved earlier:

| Finding | Severity | Resolved by | Checked in the code |
| --- | --- | --- | --- |
| CR-004, a restart can lose the user's permission | High | SR-005; extensions `1b917e5` | `index.mjs:608`, `desktop_session.py:377`. Real restarts and a real update pass (API-V02, API-V05) |
| CR-003, input reaches a screen the user never shared | High | extensions `5d7fb8b` | `act()` calls `require_same_screen()` before any input; live cases pass |
| CR-001, each look leaves a descriptor open | Low | extensions `5d7fb8b` | `frame()` closes its copy on every way out; live case passes |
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
| Module graph on the new base | core `118d3ddc72` | Pass | `evidence/code-review/CRR-009-module-graph.log` |
| Missing picture, 4,560 captures on a slowed desktop | extensions `1b917e5` | Not reproduced | `evidence/code-review/CRR-005-missing-frame-probe.mjs`, `.log` |

Reused, not rerun: IMP-01, IMP-02, IMP-05 to IMP-07, IMP-09 to IMP-13, IMP-14 to IMP-18, IMP-19 to IMP-26, and this round's IMP-27 to IMP-34. The rerun plan covers the four places where the two sides meet. IMP-16 may stand: the session program and the suite are identical, and the suite never asks for the card's lines. IMP-01 has 22 failures. The handoff traces them to the base commit or this machine, and I found none that touches this change.

## Follow-ups

- FU-008 and FU-009 (from API/E2E) are outside this ticket; not judged further here
- Follow-ups this review added: None. FU-007 and FU-011 (from the implementer) confirmed as follow-ups

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`; then a short notice to `/implementation_engineer`

## Residual Risks

- After the release, by the user on his desktop (DEC-013): a real lock and unlock (AC-007), the Operator's task (AC-010), and Allow plus a restart (AC-002). All three passed on a virtual machine.
- Since CRR-001, API/E2E has run a real Codex agent with the tools and the card on a built node (API-E06 and the other journeys).
- The contract number until the merge into `origin/personal`: 7 is free today.
- The running beta.7 app refusing the package: its parser was run, not the app. The same refusal was seen in the running beta.5 (API-V08).
- A real unplugged screen is only simulated.
- One missing picture in several thousand captures, cause unknown (FU-011).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10; category 10 is 9.5 (CR-005, Low)
- Failure Origin (when applicable): `N/A` this round
- Recommended Recipient (when applicable): `/api_e2e_engineer`
- Notes: passed with CR-005 open (Low, two document lines), for delivery to correct before the merge. Delivery checks the number 7 again right before the merge
