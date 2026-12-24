# Design Review Report: Desktop Control (autobyteus-60)

**Result: Pass, 9.9 / 10 (round 2, ARCH-REV-002, SR-003). All eight findings of round 1 are resolved. Two Low findings go along to implementation.**

## Review Round Meta
- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-003)
- Upstream Investigation Notes: `investigation-notes.md` (E-01 to E-24)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `a5fdbbe9ad`
- Supplemental Task Artifacts Reviewed: `card/desktop-control-card.html` and `.png`, `evidence/gnome-lab/`, `evidence/results/`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001 to SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-002
- Current Review Round: 2. Trigger: the revised design, SR-003
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail). Latest Authoritative Round: 2
- Current-State Evidence Basis: source at base `3060fe3960`; `autobyteus-extensions` at `16d283b`; `autobyteus-agents` at `758571a`; own runs of the prototype in the isolated GNOME test container (R-1 to R-8 below). Nothing was opened, captured or sent on the user's desktop.

### Own runs (test container, GNOME Shell 50.1, the ticket's `desktop_session.py` and `drive.py`, container removed afterwards)
| Run | Done | Result |
| --- | --- | --- |
| R-1 | Allow with "Remember This Selection" unticked, interaction on | `started`, pictures work, **no restore token**. The next start opens the prompt and ends `noAnswer` |
| R-2 | Allow with "Allow Clipboard Access" off, interaction on | `started` with `clipboard: false`; `type` fails: `AccessDenied: Clipboard not enabled`. **The same after restoring with the token**, so it lasts |
| R-3 | Permission store entry deleted, then a start with the old token and 3 s | The full prompt is shown in front with keyboard focus until it is withdrawn; `noAnswer` |
| R-4 | `PermissionStore.Lookup("remote-desktop", token)` | Valid token: the entry. Deleted: `NotFound`. No prompt either way |
| R-5 (round 2) | Portal programs killed before each restore, 3 times idle and 3 under load of 4 loops per core | The timed `Start` took 0.017 s, and 0.054 to 0.076 s under load: 1 s is also enough when the portal has just started. A real fresh login was not tried |
| R-6 (round 2) | Session program killed while the prompt was open | The prompt was gone in the next picture, 1 s later: turning the extension off leaves no prompt |
| R-7 (round 2) | Environment of the running app's own node process, only the two desktop variables read | `XDG_CURRENT_DESKTOP=ubuntu:GNOME`, `XDG_SESSION_TYPE=wayland`: the readiness rule gives the right answer. Electron does not change them here |
| R-8 (round 2) | Ubuntu's Python with the environment of the app's node, imports only; `apt-cache policy` | `gi`, Gst, GdkPixbuf, `pipewiresrc` and `videoconvert` found; all named packages exist |

## Routing Classification Review
- Task size: Large. Architectural risk: High
- Classification rationale reviewed: three repositories, a new trust boundary, a frozen contract that grows
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. User approval of the design is `Not required`, by his recorded delegation

## Use Cases And Behavior Basis
- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. One installed extension, one grant in GNOME's own prompt, chosen agents only, visible and stoppable at any time
- Relevant existing behavior and evidence confirmed: Yes (statements below)
- Scope guardrail confirmed: Yes. GNOME on Wayland only; no protection against a harmful program running as the user
- Every prospective blocking `Design Impact` finding is traceable: Yes
- Remaining material ambiguity: None in the requirements
- Use cases missing from the design: None. The outcomes missing in round 1 are now in UC-002 and the table of ends
- Statements about existing code, opened: `stop(ctx)` for every cause (`server-part-host.ts:36`, `extension-manager.ts` `unload`): true. Roles through `enabledProvider` and `callAction`: true. 537 and 478 lines: true. The installer keeps extra files in `server/` (`extension-package-installer.ts` `REQUIRED_FILES`): true. The new name source, `run-events-composition.ts` `describeRun`: true, it reads the live run's definition and covers team members

| UC ID | UC Status | Design Alignment | Trigger And Current-State Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass | Confirmed | None |
| UC-003 | New | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass | Confirmed | AR-009, wording |
| UC-005 | New | Pass | Pass (real lock is AC-007) | Pass | Confirmed | None |
| UC-006 | New | Pass | Pass | Pass | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict
| Artifact | Purpose And Scope | Linked | Internally Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `card/desktop-control-card.*` | Pass | Pass | Pass | Pass | Pass | None: 17 states, each `state` and `notice` has one, the pill matches `status(ctx)` |
| `evidence/gnome-lab/`, `evidence/results/` | Pass | Pass | Pass | Pass | Pass | AR-010, one broken table row |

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
| Permission record | Pass | Pass | Pass | Pass | Pass | Pass |
| Role actions and answers | Pass | Pass | Pass | Pass | Pass | Pass |
| Page `status`, part `status(ctx)` | Pass | Pass | Pass | N/A | Pass | Pass |
| Session program messages | Pass | Pass | Pass | Pass | Pass | Pass, with AR-009 (Low) |
| Picture files | Pass | Pass | Pass | Pass | Pass | Pass |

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
| Agent's name | Pass | Pass | N/A | Pass | The source `run-events-composition.ts` already uses |

## Ownership Overlap Verdict
| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Argument limits | Tool contract; Control | Separate | Pass | None. A new key name touches only the extension |
| Not-ready texts | Core; Control | Separate | Pass | None. Core speaks only when no provider is on |
| Stopped | Permission stores; Control decides | One owner per fact | Pass | None |
| Lock or stop | Session program | One owner | Pass | None |
| End of a picture | Pictures, called by Control at `start` and `stop` | One owner | Pass | None |
| Permission still valid | Our record; the desktop's store | Separate | Pass | None. The store changes without us, and is asked before each tool's start |

## Dependency Graph Verdict
Module graph of the current code: TypeScript parser over `autobyteus-server-ts/src`, type-only imports included, at `008b1e9a7b`: 2,474 files, 63 module pairs that import each other, all kept and none in this area. `extensions` imports only `distribution`. `agent-tools` already reaches `extensions` through `computers`.

Carried from ARCH-REV-001: the base is unchanged, so the graph was not run again. The composition's new edges, to `AgentRunManager` and the agent definition service, are the ones `computer-composition.ts` and `run-events-composition.ts` have already.

The planned graph is explicit: `Pass`. The process-wide binding has its reason and meets Principle 13's conditions.

| Common Dependency Break | Added Or Extended | Evidence | Ownership Cause | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | `agent-tools -> desktop-control -> extensions -> distribution`; nothing leads back | N/A | Pass |
| Edge against a spine | No | | N/A | Pass |
| Lower module on a feature | No | `extensions` does not learn about the desktop | N/A | Pass |
| Boundary bypass | No | | N/A | Pass |
| Hidden dependency | No | Bound before serving; a missing one throws, as `computer-process-binding.ts` | N/A | Pass |
| Unused or missing edge | No | `ExtensionRole` is listed now | N/A | Pass |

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
| Action | Pass | Pass | Pass | Pass | Pass | Page `status`: `inUse` and `agentName` are separate now |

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
| Contract messages | Yes | Pass | Pass | Pass | Failure, incomplete and nameless use have examples |

## Design Walk Verdict
`Pass`. Walked again with the code and R-5 to R-8:
- UC-001: each branch of the readiness rule ends in a card state and a pill.
- UC-002: every control of the prompt, Cancel, no answer, a lock and a failure have an outcome and a text.
- UC-003: gone permission, gone screen, failed command, dead program and a hung program each have one row in the table of ends. Each leaves the next call free to try, except the user's stop.
- UC-004: a member of `marketing-team` is named; without a name the card still shows Stop. The stop is stored before the program is killed or the answer given.
- UC-005, UC-007: pass.
- UC-006: killing, then 2.5 s for `forget`, fits the node's 5 s. If the store does not answer, the record goes anyway.

## Material Premise Validation
### MP-1: the agent has no history row
- Requirement: REQ-007, UC-004. Basis kind: `User`
- Trigger: the user gives a desktop task to a team that has the Computer Use Operator as a member. `marketing-team` and `event-networking-team` in autobyteus-agents do today, with handoff rules to it
- Path: the member calls a tool → `agentNameOf(runId)` → `getCatalogRow`. Only `prepareAgentRun` writes rows (`agent-run-provisioning-service.ts:137`); team member runs do not use it, and a unit of an Org gets none by design (line 144) → `null`
- Reachability: `Reachable`. Consequence: AR-001, resolved

### MP-2: the user changes the prompt's other two choices
- Requirement: UC-002, REQ-002, REQ-003. Basis kind: `User`
- Trigger: the prompt offers "Remember This Selection" and "Allow Clipboard Access". A careful user turns off what he does not understand; nothing on the card mentions the clipboard
- Path: R-1, R-2. Reachability: `Reachable`. Consequence: AR-002, resolved

### MP-3: the extension is turned off after use
- Requirement: REQ-011. Basis kind: `User`
- Trigger: he switches it off after a task and leaves it off
- Path: `setEnabled(false)` → `stop`. At the next node start `startEnabled` starts only extensions that are on, so `start` never runs; `status` only loads the part
- Reachability: `Reachable`. Consequence: AR-005, resolved

### MP-4: the desktop no longer honours the stored permission
- Requirement: REQ-002, UC-003. Basis kind: `System`
- Trigger: the design's own first risk (an app update changes the app's identity). The stored entry also names the screen (R-4), so a replaced screen is a likely second cause, not tested
- Path: an agent's call → `do: session` → prompt, R-3. Reachability: `Reachable`. Consequence: AR-006, resolved with DEC-008

### MP-5: the user logs out or shuts down within 2 minutes of an agent's use
- Requirement: REQ-008. Basis kind: `User`
- Path: GNOME may close the session before the node ends it; that would be stored as the user's stop
- Reachability: `Reachable` in a simulated logout (E-22). The design tells it apart from a stop by the desktop's name on the bus. No finding

## Unresolved Approved-Behavior Or Current-State Gaps
None.

## Review Decision
`Pass`. Every category is at least 9.5, the behavior basis is confirmed, and no in-scope machinery rests on an unsupported premise.

## Findings
AR-001 to AR-008 of round 1 are resolved; the evidence is in `architecture-review-revision-record.md`. Two new Low findings. Both are `Design Impact`, `Within Approved Scope`, change no approved behavior and need no new round: implementation corrects them in passing.

### AR-009 (Low, category 2): `stopped` is missing from the ends before `started`
- Protects: UC-004, REQ-008
- Problem: GNOME shows its indicator as soon as the permission is restored, before `started` (the warm-up is about 0.7 s). A stop pressed then ends the start with `stopped`: read in the prototype's `on_closed`, not run. The message list names `stopped` only after `started`, and the table of ends says "Session". The rule above the table ("only `stopped` is the user's stop") already decides it, so nothing is built differently.
- Evidence: `design-spec.md`, Session program messages and "How each end is handled"
- Required update: when the contract moves into the program's header comment, list `stopped` in both groups. Treat it the same: stored first, then `stopped` to the agent.

### AR-010 (Low, category 1): a broken row in the prototype results
- In `evidence/results/prototype-contract.md` the first SR-003 row (the three switches) is joined to the row about idle time, so it does not show as its own row. Put it on its own line.

## Review Scorecard
| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-010 |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-009 |
| 3 | `Data-Flow Spines` | 10 (carried from ARCH-REV-001) | |
| 4 | `Boundary Encapsulation` | 10 (carried) | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 (carried) | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 (carried) | |
| 10 | `Removal And Legacy` | 10 (carried) | |
| 11 | `Design Walk` | 10 | |

Overall: 9.9.

## Classification
`N/A`: Pass.

## Recommended Recipient
Implementation Engineer; the Solution Designer is informed.

## Residual Risks
- DEC-008: after an app update a tool's call may show the prompt once, for at most 1 s. The Solution Designer decided it under the user's delegation; the requirements record that the user was informed. If he objects, it returns to the Solution Designer.
- Only simulated: a real lock (AC-007), a real logout, a real unplugged screen. Whether the permission survives an app update is checked with the user.
- Card's Stop kills the program, so the paste it interrupts does not put the user's clipboard text back. The design records this choice.
- A program that hangs and is killed cannot report a stop pressed in that moment. The design bounds each wait at 5 s, below the 15 s limit: keep that bound.

## Latest Authoritative Result
- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10; category 1: 9.5 (AR-010); category 2: 9.5 (AR-009)
- Notes: implementation corrects AR-009 and AR-010 in passing
