# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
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
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: source review request from `/implementation_engineer`, IR-001
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: 1
- API/E2E, delivery and failure-origin fields: `N/A`

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new trust boundary (the user's desktop) and a frozen contract that grew.

## Review Scope

- Changed implementation and behavior reviewed: the whole change in three repositories:
  - core `833b79e6de` against `3060fe3960`
  - extensions `b1a03e4` against `16d283b`
  - agents `f0de009` against `3342df0`
- Files / areas reviewed: every changed source, test and doc file. Also the unchanged code they run through: Extension Manager, server part host, and the computer tools they are modelled on.
- Explicit exclusions: anything on the user's desktop. No program of this change was run on this host outside Docker.

## Use Cases And Behavior Basis

- Approved requirements basis understood: UC-001 to UC-007, REQ-001 to REQ-012, DEC-001 to DEC-009
- Design spec's use cases and production paths verified against the implementation: yes, each traced in the code
- Design review report and round confirmed: `design-review-report.md`, round 2 (Pass)
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

`X/` = `desktop-control/server/` in extensions, `S/` = `autobyteus-server-ts/src/` in core.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | `Confirmed` | `S/extensions/domain/extension-availability.ts` (role, container) → `X/index.mjs` `#checkReadiness` → `X/desktop_bus.py` `check`. Without Python the server part names the packages itself. The command is shown, never run | |
| UC-002 | `Confirmed` | Card → `allow` → session job → `#allowAnswered`: Cancel, no answer and each switch left off have their own answer. An incomplete grant is forgotten again; a complete one is written to `permission.json` (0600) | |
| UC-003 | `Confirmed` | Tool → `S/desktop-control/desktop-control.ts` `ask` (refuses an application's run) → `Control.#perform` (one at a time, one run) → `#open` (looks up the permission first, no window) → program. The warm-up comes before `ready`, so the first action counts | |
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

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CG-1 | One file descriptor leaks at each look | SC-1 | Every desktop task looks many times; no coincidence | `frame()` duplicates the PipeWire descriptor and never closes the copy. It is freed when the session ends | Live probe: 17 open after 1 look, 117 after 101 | `Promote` | This ticket | Low: the limit here is 524288, so no real task reaches it. CR-001 |
| CG-2 | A character that is not on the keyboard is reported done, and nothing is typed | SC-2 | An agent that wants one `ü` or `€` on a US keyboard may use the key tool, as its text allows | keysym sent → GNOME has no key for it → no event | Live probe: `ü`, `€`, `你` give `done` and no key event; `A`, `1`, `/` arrive | `Promote` | This ticket | Low: the event was sent (REQ-004) and `type_on_desktop` types any text exactly (REQ-003). Only the tool text misleads. CR-002 |
| CG-3 | The screen saver does not answer, so `on_closed` waits | UC-005 | Needs GNOME's screen saver to hang at the moment of a stop | Card waits longer | Code | `Reject` | | Unsupported coincidence |
| CG-4 | The portal is not up yet at login, so the card names a missing package | UC-001 | The app does not start at login by itself | | No autostart in the app's Electron code | `Reject` | | Not reachable |
| CG-5 | The user presses Stop on the card in the moment control has just ended by itself | UC-004 | Needs a press within about 2 s of the idle end | Card already shows not in use | Code | `Reject` | | Coincidence, no harm |
| CG-6 | Two nodes use one desktop | UC-003 | No supported set-up runs two desktop nodes for one user | | Requirements | `Reject` | | Unsupported |
| CG-7 | Package names appear in JavaScript and in Python | UC-001 | A computer without Python cannot run the Python check | Two lists for two cases | `WITHOUT_PYTHON`, `BINDINGS` | `Reject` | | Needed, no second owner |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Pass`, with one Low | All seven use cases traced, refusals included. IMP-04, IMP-06 and my live probe agree | CR-001 |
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
| Naming | 8 | `Pass`, with one Low | Glossary entries added; names match the design. The key tool's text promises too much | CR-002 |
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
| `desktop-control/server/desktop_session.py` | 0 | 337 | `Pass` | New owner | One session | Right | None | None |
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
| MP-4 | `Confirmed` | |
| MP-5 | `Confirmed` | |

New or reclassified premises: `None`.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 9.5 | CR-001 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 9.5 | CR-002 |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 9.9.

## Findings

### CR-001 — Each look at the screen leaves one file descriptor open

- Severity and category: `Low`, category 1
- Protects: UC-003; whoever opens a resource closes it. Candidate CG-1
- Problem: `desktop-control/server/desktop_session.py:226` passes `os.dup(self.pipewire)` to `pipewiresrc`, which works on its own copy, and nobody closes this one. The live probe counted 17 open descriptors after 1 look and 117 after 101. They are freed when the session ends. The limit is 524288 here, so no real task reaches it.
- Required action: close the duplicate once the pipeline is at `NULL`, on every way out of `frame()`. Check the count again after several looks. This does not block the pass.
- Classification and owner: `Local Fix`, implementation, at the next change to this file

### CR-002 — The key tool promises characters it cannot press

- Severity and category: `Low`, category 8
- Protects: UC-003, REQ-003. Candidate CG-2
- Problem: core `autobyteus-server-ts/src/agent-tools/desktop-control/desktop-control-tool-contract.ts:49` offers "single characters", and so does the refusal text at `desktop-control/server/index.mjs:41`. On a US keyboard `ü`, `€` and `你` are answered `done` and nothing arrives. An agent sees that only when it looks again.
- Required action: say in both texts that a single character must be one on the user's keyboard, and that `type_on_desktop` types any text. This does not block the pass.
- Classification and owner: `Local Fix`, implementation, at the next change to these texts

## Judgements The Implementer Asked For

1. **`index.mjs`, 556 lines in one module: accepted.** A node reloads only `index.mjs` on an Update, so a second module would stay at the old version. The extensions `DESIGN.md` says so, and Computer Engine's module (783 lines) follows the same rule. The owners are clear sections.
2. **Three Python files instead of one: accepted.** They split by owner, and one file would have been 539 lines.
3. **Cancel reported as `stopped`: the fix is right.** `Closed` is now handled after the portal's answer in the same loop turn, so the answer wins. A real top-bar stop has no answer waiting and is still `stopped`. The live Cancel and stop cases cover both.

## Checks Of This Review

| Check | Commit | Result | Evidence |
| --- | --- | --- | --- |
| Live probe in the Docker test desktop: 101 looks, single keys, paste and clipboard, a 9,992-character paste | extensions `b1a03e4` | CR-001, CR-002. Text arrived exactly; the user's newest clipboard text was back each time and after the session | `evidence/code-review/CRR-001-live-probe.mjs`, `.log` |
| Module graph, base and head | core `833b79e6de` | Pass | `evidence/code-review/CRR-001-module-graph.mjs`, `.log` |
| Page texts against the approved card | extensions `b1a03e4` | Pass | Compared by script, no file |

Reused, not rerun: IMP-01 to IMP-08. IMP-01 has 22 failures. The handoff traces them to the base commit or this machine, and I found none that touches this change.

## Follow-ups

- Follow-ups this review added: None

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`; then a short notice to `/implementation_engineer`

## Residual Risks

- With the user present only: a real lock and unlock (AC-007), the Operator's task on his desktop (AC-010), and Allow plus a restart on his desktop (AC-002).
- Not tried by anyone yet: an agent run that uses the tools and opens the picture file (0600, in the extension's data folder); the card inside the running app; a container node's card.
- Known only from reading or a simulation: a real logout, an unplugged screen, and the permission after a real app update (DEC-008).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10; category 1: 9.5 (CR-001); category 8: 9.5 (CR-002)
- Failure Origin (when applicable): `N/A`
- Recommended Recipient (when applicable): `/api_e2e_engineer`
- Notes: both open findings are Low and do not block
