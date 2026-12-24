# Design Review Report: Desktop Control (autobyteus-60)

**Result: Fail (Design Impact), 9.0 / 10. Three High, four Medium and one Low finding. The structure is sound: the problems are outcomes the contract does not carry.**

## Review Round Meta
- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-002)
- Upstream Investigation Notes: `investigation-notes.md` (E-01 to E-17)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `008b1e9a7b`
- Supplemental Task Artifacts Reviewed: `card/desktop-control-card.html` and `.png`, `evidence/gnome-lab/`, `evidence/results/`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-001
- Current Review Round: 1. Trigger: `Architecture Design Complete` from the Solution Designer
- Prior Review Round Reviewed: None. Latest Authoritative Round: 1
- Current-State Evidence Basis: source at base `3060fe3960`; `autobyteus-extensions` at `16d283b`; `autobyteus-agents` at `758571a`; own runs of the prototype in the isolated GNOME test container (R-1 to R-4 below). Nothing was opened, captured or sent on the user's desktop.

### Own runs (test container, GNOME Shell 50.1, the ticket's `desktop_session.py` and `drive.py`, container removed afterwards)
| Run | Done | Result |
| --- | --- | --- |
| R-1 | Allow with "Remember This Selection" unticked, interaction on | `started`, pictures work, **no restore token**. The next start opens the prompt and ends `noAnswer` |
| R-2 | Allow with "Allow Clipboard Access" off, interaction on | `started` with `clipboard: false`; `type` fails: `AccessDenied: Clipboard not enabled`. **The same after restoring with the token**, so it lasts |
| R-3 | Permission store entry deleted, then a start with the old token and 3 s | The full prompt is shown in front with keyboard focus until it is withdrawn; `noAnswer` |
| R-4 | `PermissionStore.Lookup("remote-desktop", token)` | Valid token: the entry. Deleted: `NotFound`. No prompt either way |

## Routing Classification Review
- Task size: Large. Architectural risk: High
- Classification rationale reviewed: three repositories, a new trust boundary, a frozen contract that grows
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. User approval of the design is `Not required`, by his recorded delegation

## Use Cases And Behavior Basis
- Overall Basis Status: `Confirmed` for the approved behavior; UC-002, 003, 004 need correction in the design
- Approved requirements / intended behavior understood: Yes. One installed extension, one grant in GNOME's own prompt, chosen agents only, visible and stoppable at any time
- Relevant existing behavior and evidence confirmed: Yes (statements below)
- Scope guardrail confirmed: Yes. GNOME on Wayland only; no protection against a harmful program running as the user
- Every prospective blocking `Design Impact` finding is traceable: Yes
- Remaining material ambiguity: None in the requirements
- Use cases missing from the design: two outcomes of the prompt itself in UC-002 (AR-002)
- Statements about existing code, opened: `stop(ctx)` for every cause (`server-part-host.ts:36`, `extension-manager.ts` `unload`): true. Roles through `enabledProvider` and `callAction`: true. 537 and 478 lines: true. The installer keeps extra files in `server/` (`extension-package-installer.ts` `REQUIRED_FILES`): true. "Same two facts, same sources" for the agent's name: the source is as cited, but it does not answer for team members (AR-001)

| UC ID | UC Status | Design Alignment | Trigger And Current-State Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Fail | Needs Correction | AR-007 |
| UC-002 | New | Fail | Pass | Fail | Needs Correction | AR-002, AR-003 |
| UC-003 | New | Pass | Pass | Fail | Needs Correction | AR-004, AR-006 |
| UC-004 | New | Fail | Pass | Fail | Needs Correction | AR-001 |
| UC-005 | New | Pass | Pass (real lock is AC-007) | Pass | Confirmed | None |
| UC-006 | New | Pass | Pass | Pass, except the time limit in AR-004 | Confirmed | AR-004 |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict
| Artifact | Purpose And Scope | Linked | Internally Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `card/desktop-control-card.*` | Pass | Pass | Fail | Fail | Pass | AR-003; states 7 and 8 against the pill, AR-007 |
| `evidence/gnome-lab/`, `evidence/results/` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict
| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | Feature; one small current issue | None |
| Root cause explicit and evidence-backed | Pass | Remove is invisible to a part | None |
| Refactor decision explicit | Pass | `stop(ctx, { removing })` now; the manager's split is FU-001 | None |
| Decision supported by the design | Pass | Three edited lines, none added, is feasible in `remove` and `unload` | None |

## Data Contract Verdict
| Record / Message | Fields | Identities And Lifecycle | Flows Walked, Examples | Checked Against Reality | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `extension.json`, role, version 5 | Pass | Pass | Pass | Pass | Pass | Pass |
| Permission record | Pass | Fail | Fail | Pass | Pass | Fail (AR-002) |
| Role actions and answers | Pass | Pass | Pass | Pass | Pass | Pass |
| Page `status` | Fail | Pass | Fail | N/A | Pass | Fail (AR-001) |
| Session program messages | Fail | Fail | Fail | Pass | Pass | Fail (AR-004) |
| Picture files | Pass | Fail | Pass | Pass | Pass | Fail (AR-005) |

## Persisted-Data Transition Verdict
| Area | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `permission.json`, pictures | Not Affected, new data | Pass | Pass | N/A | Pass | An unreadable record reads as "not allowed": right |

## Spine Inventory Verdict
| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict
| Boundary / Owner | Entry Point | Internals | Bypass Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `DesktopControl` | Pass | Pass | Pass | Pass | The only caller of the role |
| `Control` | Pass | Pass | Pass | Pass | Page and role actions both go through it |
| Session program | Pass | Pass | Pass | Pass | The private GNOME interface is forbidden by name |

## Existing Capability / Subsystem Reuse Verdict
| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Call by role | Pass | Pass | Pass | Pass | No shared role class: the shared part already belongs to the manager |
| Application's run | Pass | Pass | N/A | Pass | The lookup covers team members, and an application's run cannot delegate (`run-collaborator-port.ts:76`), so no run of it slips through |
| Agent's name | Pass | Fail | N/A | Fail | AR-001 |

## Ownership Overlap Verdict
| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Argument limits | Tool contract; Control | Separate | Pass | None. A new key name touches only the extension |
| Not-ready texts | Core; Control | Separate | Pass | None. Core speaks only when no provider is on |
| Stopped | Permission stores; Control decides | One owner per fact | Pass | None |
| Lock or stop | Session program | One owner | Pass | None |
| End of a picture | Pictures | One owner | Fail | It has no owner while the extension is Off (AR-005) |

## Dependency Graph Verdict
Module graph of the current code: TypeScript parser over `autobyteus-server-ts/src`, type-only imports included, at `008b1e9a7b`: 2,474 files, 63 module pairs that import each other, all kept and none in this area. `extensions` imports only `distribution`. `agent-tools` already reaches `extensions` through `computers`.

The planned graph is explicit: `Pass`, with AR-008 (Low). The process-wide binding has its reason and meets Principle 13's conditions.

| Common Dependency Break | Added Or Extended | Evidence | Ownership Cause | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | `agent-tools -> desktop-control -> extensions -> distribution`; nothing leads back | N/A | Pass |
| Edge against a spine | No | | N/A | Pass |
| Lower module on a feature | No | `extensions` does not learn about the desktop | N/A | Pass |
| Boundary bypass | No | | N/A | Pass |
| Hidden dependency | No | Bound before serving; a missing one throws, as `computer-process-binding.ts` | N/A | Pass |
| Unused or missing edge | No | AR-008 is an unlisted type import | N/A | Pass |

Claims about imports: `Pass`.

## Interface Boundary Verdict
| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `DesktopControl.view`, `.act` | Pass | Pass | Pass | Low | Pass |
| Role actions | Pass | Pass | Pass | Low | Pass |
| Page actions | Pass | Pass | Pass | Low | Pass |
| `LoadedServerPart.stop(timeoutMs?, removing)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `DesktopControl` adds the application rule, the name and strict reading.

## Subsystem / Capability-Area Allocation Verdict
| Area | Ownership | Decision | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/extensions`, `src/desktop-control`, `src/agent-tools/desktop-control`, extension, operator | Pass | Pass | Pass | Pass | Same split as computers |

## Reusable Owned Structures Verdict
| Structure | Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Action union, answer reader, limits | Pass | Pass | Pass | Pass | None |

## Shared Structure Tightness Verdict
| Structure | One Meaning | Redundancy | Overlap | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Action | Pass | Pass | Pass | Pass | Pass | Page `status` is judged in the Data Contract (AR-001) |

Derived consumers of the role listed: `Pass`. One vocabulary: `Pass` ("node desktop" is told apart in the glossary).

## File Responsibility Mapping Verdict
| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All files in the target mapping | Pass | Pass | Pass | Pass | One `index.mjs` in owner sections is that repository's rule |

## Subsystem / Folder / File Placement Verdict
| Path | Clear | Matches Boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/desktop-control/`, `S/src/agent-tools/desktop-control/`, `desktop-control/server/` | Pass | Pass | Low | Pass | None |

## Removal / Decommission Completeness Verdict
| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Product code | Pass | N/A | Pass | Pass | Nothing becomes obsolete; the X11 scripts still serve X11 |

## Legacy / Backward-Compatibility Verdict
| Area | Exists | Clean-Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Contract version 5, `removing` | No | Pass | Pass | Within the extension contract's exception in `DESIGN.md` |

## Change / Refactor Safety Verdict
| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Core, extension, operator | Pass | Pass | Pass | Pass |

Remove now loads a part that was never loaded and tells the `onStopping` listeners. Walked for the Computer Engine: `engineStopping` before `engineRemoved` does no harm. A part that cannot load is still removed.

## Example Adequacy Verdict
| Topic | Needed | Present | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Contract messages | Yes | Fail | Pass | Fail | No example of a failed command (AR-004) |

## Design Walk Verdict
`Fail`. UC-001: AR-007. UC-002: AR-002, AR-003. UC-003: AR-004, AR-006. UC-004: AR-001. UC-005 and UC-007 pass. UC-006 passes except the time limit in AR-004.

## Material Premise Validation
### MP-1: the agent has no history row
- Requirement: REQ-007, UC-004. Basis kind: `User`
- Trigger: the user gives a desktop task to a team that has the Computer Use Operator as a member. `marketing-team` and `event-networking-team` in autobyteus-agents do today, with handoff rules to it
- Path: the member calls a tool → `agentNameOf(runId)` → `getCatalogRow`. Only `prepareAgentRun` writes rows (`agent-run-provisioning-service.ts:137`); team member runs do not use it, and a unit of an Org gets none by design (line 144) → `null`
- Reachability: `Reachable`. Consequence: AR-001

### MP-2: the user changes the prompt's other two choices
- Requirement: UC-002, REQ-002, REQ-003. Basis kind: `User`
- Trigger: the prompt offers "Remember This Selection" and "Allow Clipboard Access". A careful user turns off what he does not understand; nothing on the card mentions the clipboard
- Path: R-1, R-2. Reachability: `Reachable`. Consequence: AR-002

### MP-3: the extension is turned off after use
- Requirement: REQ-011. Basis kind: `User`
- Trigger: he switches it off after a task and leaves it off
- Path: `setEnabled(false)` → `stop`. At the next node start `startEnabled` starts only extensions that are on, so `start` never runs; `status` only loads the part
- Reachability: `Reachable`. Consequence: AR-005

### MP-4: the desktop no longer honours the stored permission
- Requirement: REQ-002, UC-003. Basis kind: `System`
- Trigger: the design's own first risk (an app update changes the app's identity). The stored entry also names the screen (R-4), so a replaced screen is a likely second cause, not tested
- Path: an agent's call → `do: session` → prompt, R-3. Reachability: `Reachable`. Consequence: AR-006

### MP-5: the user logs out or shuts down within 2 minutes of an agent's use
- Requirement: REQ-008. Basis kind: `User`
- Path: GNOME may close the session before the node ends it; that would be stored as the user's stop
- Reachability: `Unclear`, the order was not measured. Response: no finding; Residual Risks

## Unresolved Approved-Behavior Or Current-State Gaps
None.

## Review Decision
`Fail`.

## Findings
All are `Design Impact`, `Within Approved Scope`, change no approved behavior, and go to the Solution Designer.

### AR-001 (High, category 2): an agent in a team controls the screen while the card says nobody does
- Protects: REQ-007, UC-004
- Problem: page `status` says "in use" only through `agentName`, which "is set only while a run holds the desktop". The same design lets `agentName` be null. For a member of a team or a unit of an Org it is null (MP-1). The card then shows state 4, "No agent is using the screen now", and no Stop button, while an agent clicks and types. GNOME's own button still works.
- Evidence: `design-spec.md` lines 99, 103, 117; `computer-composition.ts:66-70`; MP-1
- Required update: (1) give "in use" its own field, separate from the name, and say what the card shows when the name is unknown; (2) name a source that answers for every live run. One exists: the active run's `config.agentDefinitionId` with the agent definition's name, as `run-events-composition.ts` `describeRun` does. Add the team-member case to the walk.
- Proportionate: one field and one lookup.

### AR-002 (High, category 1): two choices in GNOME's prompt lead nowhere
- Protects: UC-002, REQ-002, REQ-003
- Problem: the design handles "Allow Remote Interaction" off, but not the prompt's other two choices.
  - Remember unticked: `started` carries no token (R-1). There is nothing to store, no state or notice for it, and the session is ended at once. The user pressed Share and gets no explanation.
  - Clipboard access off: the card says Allowed, looking and clicking work, and every `type` fails, also after restarts (R-2). The prototype reported `clipboard`; the target contract dropped it.
- Evidence: R-1, R-2; `design-spec.md` lines 125, 137, 195; the card's steps do not mention the clipboard
- Required update: carry both facts in the contract, decide the outcome of each, and give the page a notice for each. Treating them like `viewOnly` (not allowed, say what to turn on, offer Allow, delete a stored entry) is the smallest answer. Add the clipboard switch to the card's steps and to `words`.
- Proportionate: the same path as `viewOnly`.

### AR-003 (Medium, category 1): the card has no text for Cancel and no answer
- Protects: UC-002, AC-004
- Problem: the contract has the notices `cancelled` and `noAnswer`, and AC-004 asks that the card says so. The supplement, titled "all states" and named as the definition of the page, shows only `viewOnly`. What the card says when a lock ends the prompt is open too. Implementation would invent these.
- Evidence: `card/desktop-control-card.html`, states 1 to 8; `design-spec.md` line 116
- Required update: add the missing notices, with those of AR-002, to the supplement in the wording to use.

### AR-004 (Medium, category 2): the session program cannot report a failure
- Protects: UC-003, REQ-004, REQ-008, REQ-010
- Problem: the messages know only `ok` and `refused`, and the end reasons only planned ends. Real failures have no message and no owner's rule:
  - a command that fails (no picture arrived, a portal error); the prototype answers `ok: false` with a message;
  - a start that fails for a technical reason;
  - a program that exits without `ended`, or that DesktopProgram kills after 15 s. DS-003 says a close we did not ask for is the user's stop, so an implementer may store `stopped`, or may reconnect;
  - a call in flight at Off, Update or Remove.
  Also, "15 s a command" is longer than the node's 5 s for `stop(ctx)`. If the permission store hangs, Remove ends with `EXTENSION_STOP_FAILED` and removes nothing, while DS-004 says the record is deleted anyway.
- Evidence: `design-spec.md` lines 124 to 129, 197, 238; prototype `on_input`; `server-part-host.ts:11`
- Required update: add the failure answer and end reason with an example; decide for each case whether the session is over, whether `stopped` is stored and what the agent gets; give `forget` in `stop` a limit that fits inside 5 s together with ending the session.

### AR-005 (High, category 5): pictures of the desktop stay when the extension is Off
- Protects: REQ-011 ("deleted after 24 hours")
- Problem: pictures are deleted "at start, at each look, hourly". An extension that is Off gets none of these after the next node start (MP-3), so pictures of the user's real screen stay until he turns it on again or removes it. The design also does not say what `stop` does with the hourly timer.
- Evidence: `design-spec.md` line 234; `extension-manager.ts` `setEnabled`, `startEnabled`
- Required update: decide what `stop(ctx)` does with pictures and the timer. Deleting all pictures at `stop` closes the gap with one rule; an agent then looks again. Say it in REQ-011's walk.

### AR-006 (Medium, category 11): an agent's call can open the prompt, although the design says it cannot
- Protects: REQ-002, UC-002, UC-003
- Problem: the invariant says "A prompt appears only for `allow`", and the escalation trigger forbids showing one without the user pressing Allow. In the same sentence a tool's start may wait 3 s and withdraw. R-3 shows what that means: the whole prompt in front of the user's work, with keyboard focus, for 3 s, because an agent acted. After it, the stored permission is deleted, also when the desktop was only slow to answer.
- Evidence: `design-spec.md` lines 26, 135 to 138; R-3, R-4
- Required update: make a tool's start check first, without a prompt, whether the permission still exists. `Lookup` does this (R-4). Then state honestly which cases can still show the prompt (a changed app identity, a changed screen), what the user sees, and whether a timeout alone may delete the permission. If a prompt from an agent's call remains, it meets the design's own escalation trigger: record that decision and who made it.

### AR-007 (Medium, category 11): the readiness rule is left to implementation
- Protects: REQ-001, UC-001, AC-001
- Problem: `check` answers `supported` and `missing`, but no owner decides by what.
  - Supported: which facts count (Wayland, GNOME, portal versions, the session bus) is not said. `linux-x64` also covers servers without a desktop and AutoByteus's own Linux on Windows.
  - Missing: the packages are not listed. The command's form on Fedora or Arch, which also run GNOME on Wayland, is not decided; the Computer Engine has a table for this (`computer-engine/server/index.mjs:149-151`).
  - The check itself runs in Python. Written like the prototype, which imports `gi` first, it cannot report that `gi` is missing.
  - The contract's required `status(ctx)` `{ ready, message }` is not described. It drives the generic card: `ready: false` shows "Not ready" in amber (`ExtensionCard.vue`, `pill`), while the supplement shows "On" in states 7 and 8.
- Required update: write the rule, the package list and the command per supported distribution (or say that only apt is offered and what others see); say how a missing `gi` or Python is reported; add `ready` and `message` for each state and make the supplement agree.

### AR-008 (Low, category 6): one import is missing from the planned graph
- `desktop-control.ts` needs `ExtensionRole` from `src/extensions/domain/extension-description` for `enabledProvider`, as `computer-engine-role.ts` does. The table allows only the manager's types and `ExtensionError`. Add it.

## Review Scorecard
| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 7 | AR-002, AR-003 |
| 2 | `Data Contract And Persisted Data` | 7 | AR-001, AR-004 |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 7 | AR-005 |
| 6 | `Dependency Graph` | 9.5 | AR-008 |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 8 | AR-006, AR-007 |

Overall: 9.0.

## Classification
`Design Impact`.

## Recommended Recipient
Solution Designer.

## Residual Risks
- MP-5: a logout or shutdown soon after an agent's use might be stored as "Stopped by you". The error is on the safe side: he presses Resume. Worth one run in the test desktop, as is a screen that is switched off or unplugged.
- The real lock, several screens and the permission after an app update stay open as the design says (AC-002, AC-007).
- The three points the handoff asked about: the trust boundary holds (core decides who, the extension whether and when; an application's runs cannot get round it), except for the prompt in AR-006. The contract growth is sound. The stop rule is right for a close the desktop reports; it needs the failure cases of AR-004.

## Latest Authoritative Result
- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (no in-scope machinery rests on an unsupported premise)
- Score: overall 9.0/10; category 1: 7 (AR-002, AR-003); 2: 7 (AR-001, AR-004); 5: 7 (AR-005); 6: 9.5 (AR-008); 11: 8 (AR-006, AR-007)
- Notes: no finding asks for a different structure
