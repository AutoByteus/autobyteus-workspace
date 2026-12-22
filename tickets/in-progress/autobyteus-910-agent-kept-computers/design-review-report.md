# Design Review Report: Agents stop computers and create ones that stay (autobyteus-910)

**Latest: round 1, ARCH-REV-001, `Fail` (9.6), Design Impact.** Two Medium findings: AR-001 (what an interrupted named creation leaves behind) and AR-002 (refusal messages). One Low: AR-003. The ordering of stop against command holds.

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-001, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-002). Supplements: none. Also read: `follow-ups.md`, `handoff-design.md`, repository `DESIGN.md`.
- Relevant solution revisions: SR-001, SR-002. Review record: `architecture-review-revision-record.md`, `ARCH-REV-001`. Round 1; prior round: none.
- Trigger: Architecture Design Complete from `/solution_designer`.
- Evidence basis: commit `9b5ded58ba`, whose source code equals `2adb47d78c`. Code was read; nothing was run on a Computer Engine. Paths below are under `autobyteus-server-ts/src/computers/` unless noted.

## Routing Classification Review

Medium / High: confirmed. The agent tool contract changes, and one agent's stop can meet another agent's command. Independent review required: Yes.

## Use Cases And Behavior Basis

Basis: `Confirmed`. The statements about current code hold at their places: `resolveKept` leaves folders out silently, `mkdir` runs before the step that can refuse (`computer-kept.ts`, `create`), and nothing today knows whether a command runs.

| UC | Design alignment | Review status |
| --- | --- | --- |
| UC-001, UC-002, UC-003, UC-004 | Pass | Confirmed |
| UC-005 | Pass for the path. Some refusals say the wrong thing (AR-002) | Needs Correction |
| UC-006, UC-007, UC-009, UC-010, UC-011 | Pass. In UC-011, one failure row is missing (AR-001, part 2) | Confirmed |
| UC-008 | Fail: an engine stop leaves a computer, which REQ-005 excludes (AR-001) | Needs Correction |

Design health: "No design issue found" is right. The kept computers' owner already has the rules a lasting computer needs.

## Data Contract And Persisted Data

- Tool inputs, answers and the new code: each has a meaning, a writer and a reader, with examples. Pass.
- `computers.json`: `Not Affected`. `parseRecord` reads the planned record today, and no reader counts the kept records. Pass.

## The Three Points You Asked About

**1. Stop against command (DS-004): holds.** Registering is synchronous and comes before the command's step is queued. `admit` runs inside the stop's step. That leaves these cases:

| Order in the queue | Result |
| --- | --- |
| The command registers before the stop's step runs | `admit` sees it and refuses, even when the stop was queued first |
| The stop's step runs before the registration | The command's step reads `stopping` (refused) or `stopped` (it starts the computer) |
| The command waits for a start | Registered and `starting`: refused twice over |
| The command ends | It unregisters in `finally`, after its last write |

An `admit` that throws rejects only its own step; the queue goes on (`computer-record-steps.ts` l.60-64). The user's Stop, the idle stop and the engine's stops don't pass through it.

**2. What a named creation leaves behind: two ends are missing.** See AR-001. The rest of the table holds, two agents creating at once with 3 running included: both records are written, the second start is refused inside its own step, and the design then removes that computer.

**3. `listNamesFor`: the matching holds.** List names are unique by `nameInComputer`, so a match is never ambiguous. Passing an added folder as `{ path, name }` avoids the ambiguity with a folder of the same name in AutoByteus-Shared. Waiting, missing and doubled folders are refused by the existing code. One refusal sends the agent the wrong way: AR-002.

## Structure Verdicts

| Check | Verdict |
| --- | --- |
| Spines DS-001 to DS-004 | Pass |
| Boundaries | Pass. Tools and routes still call only `ComputerManager` |
| Ownership and overlap | Pass. Searched for an existing holder of "in use": only `lastUsedAt`, which answers another question. `commands` belongs where the commands run |
| Dependency graph | Pass. Import graph of `autobyteus-server-ts/src`, type imports included: no file in `computers` is in a cycle, and no module imports `computers` that it imports. `computer-calls.ts` and `computer-container-spec.ts` don't reach `computer-views.ts`, so the new edges close nothing |
| Interfaces | Pass, with one name written two ways (AR-003) |
| Shared structures, file mapping, removal | Pass. `computer-manager.ts` has 470 lines and `shared-folders.ts` 411; watch the 500 limit |

## Design Walk Verdict

`Fail`, for AR-002.

## Material Premise Validation

### MP-1 — the Computer Engine stops while a named computer starts

- Contract: REQ-005, UC-008. Basis: `User`.
- Path: an agent creates a named computer. The first one downloads 1.2 GB, about 2 minutes. Meanwhile the user presses Restart now, or turns the engine off or updates it. `restartEngine` or `engineStopping` ends the start with the reason `engine` and sets the record to `stopped`.
- Consequence: the agent gets `COMPUTER_START_INTERRUPTED`, and the computer stays in the user's list. REQ-005 allows that only "when the user stopped it meanwhile".
- Reachability: `Reachable`. The same code path is tested for kept computers today.

### MP-2 — the agent asks for a folder inside AutoByteus-Shared by its name

- Contract: REQ-006 ("refused with what to do"), UC-005. Basis: `User`.
- Path: for temporary computers `{name}` may be "a folder directly inside AutoByteus-Shared" (`create_computer`'s text and schema). The agent asks the same for a named one.
- Consequence: refused with today's hint, "Ask the user to add it in Settings …". The user tries, and Settings refuses: "it is in AutoByteus-Shared, so it is already shared" (`computer-folder-refusals.ts` l.30). Neither of them learns what to do.
- Reachability: `Reachable`.

## Findings

### AR-001 — Medium — category 1: the design and REQ-005 disagree about an interrupted creation, and one failure has no row

- Design Impact. Within Approved Scope. Changes approved behavior: only if REQ-005 is adjusted; that is the Solution Designer's decision to record. Protects REQ-005, UC-008, AC-006, UC-011. Premise MP-1.
- Part 1: the table leaves the computer "as the user or the engine's stop left it". REQ-005, UC-008 and AC-006 name only the user. AutoByteus closing during the creation isn't mentioned at all: the start sweep then turns the record from `starting` to `stopped`, so the computer stays too.
- Part 2: `mkdir` moves behind the step that writes the record. When `mkdir` fails, on a full disk for example, the record is already there. The table starts only at "Start fails", so a named creation leaves a computer. The user's own creation changes too: today such a failure leaves nothing.
- Required update:
  1. Choose what stays after an engine stop and after AutoByteus closes, and make REQ-005, UC-008, AC-006 and the table say the same. Keeping it is reasonable: the message already says "start it again", and a repeated creation would get `COMPUTER_NAME_TAKEN`. Then the message to the agent should say that the computer exists and that `run_in_computer` starts it.
  2. Add the `mkdir` row: `add` takes its record back.
- Proportionate: one sentence in the requirements, two table rows, one cleanup.

### AR-002 — Medium — category 11: several refusals tell the agent the wrong next step, or none

- Design Impact. Within Approved Scope. Changes approved behavior: No. Protects REQ-006, REQ-008, AC-005, AC-007. Premise MP-2.
- Problem:
  1. A folder inside AutoByteus-Shared, by name: the hint can't work (MP-2). The path refusal has the same end, because "give {name}" leads to this one.
  2. `COMPUTER_NAME_TAKEN`: "A computer named <name> already exists." AC-005 asks for "its code and what to do".
  3. Four running, named creation: the overlap check says the message has "its own next step", but no text is given. The text for temporary computers says "ask the user to stop one", which is outdated now that the agent can stop one itself.
  4. `COMPUTER_KEPT_LIMIT_REACHED` is one text for two readers. The New computer dialog shows the server's message as it is (`managedComputersStore.ts`, `create`), so a user can read "use one of them (list_computers), or the user deletes one". The dialog's button is normally off at the limit, but the list can be up to 10 seconds old.
- Required update: give the final text for each. For 1: share the whole AutoByteus-Shared folder (`autobyteus-shared`), or leave out `name`. For 4: a text that fits both readers, or one per caller.
- Proportionate: texts only, plus one condition for 1.

### AR-003 — Low — category 7: one input has two names

- `createForRun`'s second argument is `{ isRunActive }` in DS-001 and in the dependency rules, and `{ isActive }` in the interface table. Use one.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 8 | AR-001 (Medium) |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 9.5 | AR-003 (Low) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-002 (Medium) |

Overall: 9.6 / 10. Two categories are below 9.5.

## Review Decision

`Fail`.

## Classification

`Design Impact`.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- Two small cases worth a line in the design: the command's step can find no record, or one being removed (answer `COMPUTER_NOT_FOUND`); and the user can delete the computer while an agent's stop runs, so `stopIn` has nothing to answer with.
- The `create_computer` card's "Open computer" reads only the ID, as the design says. The Computers tab shows kept computers only in the desktop app, so in a browser that button leads to a tab without the computer. This comes from the rule of autobyteus-808, not from this design.
- Programs a command leaves running in the background don't count as "in use". An agent's stop ends them.
- DEC-003 (named computers are plain only) hasn't been told to Ryan yet, as SR-001 says.
- AC-001 needs its run on the real Computer Engine.

## Latest Authoritative Result

- Review Decision: `Fail` (ARCH-REV-001, SR-002 at `9b5ded58ba`), Design Impact.
- Material-Premise Gate: `Pass` (MP-1 and MP-2 reachable).
- Score: overall 9.6. Category 1 = 8 (AR-001); 7 = 9.5 (AR-003); 11 = 8 (AR-002).
