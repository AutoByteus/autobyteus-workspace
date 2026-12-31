# Handoff: architecture review of autobyteus-1047

- Result: `Architecture Design Complete`, SR-033 (round 3, after ARCH-REV-002)
- Package: `autobyteus-1047-closed-request-card`; Task autobyteus-1047, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; requested by `/project_task_manager`
- Size and risk: `Large`, `High`. Evidence: a changed tool contract that every agent uses, a stored shape, two sockets that meet in one form, opt-in on every runtime, both shells of the chat
- Workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1047-closed-request-card`, branch `codex/autobyteus-1047-closed-request-card`, base `origin/personal` at `f942368f1d` (merged 2026-12-31). Finalization target: `personal`

## What the user wants

1. After his answer, a `request_user_action` call is the plain tool card like any other. Under "You" stands only what he answered.
2. An agent can ask him to try a website, with the same action as a review of files (`review`: links, files, or both), and can say in a sentence what to look at or do.
3. The tool is an ordinary tool: an agent has it only when its definition or its Team lists it. This matters most to him; agents ask him too much today.
4. The tool's text is for "a person who doesn't know our product". He settled it sentence by sentence.
5. Agents recommend an answer; it is already picked or filled in, and Send is enough.
6. Two requests in a row are a normal case.

## Read

| Document | For |
| --- | --- |
| `requirements-doc.md` | Approved requirements, UC-001 to 011, REQ-001 to 014, decisions |
| `tool-text.md` | Every word an agent reads. **Binding word for word** (DEC-014): nobody rephrases it; a problem with it comes to me, and new words need the user |
| `design-spec.md` | The design under review |
| `investigation-notes.md` | Evidence, N-1 to N-27 |
| `solution-revision-record.md` | History |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/closed-request-card-1047/ui-ux-spec.md` | Look and interaction, with `visual-references/` beside it (integrated, `dd0bcd9e`). The page's own files and stores are not to be copied |

## Round 3: what changed

AR-006: DS-006 ("O is open", rows 1 to 8 in a new order), "When a draft ends" (first two rows), the overlap row on "Open", the Ownership Map and file mapping of `activeContextStore`, two walks and one test. One difference from your proposal: the form store does not read the list itself;
`openRequestId` loses its `read_only` condition instead. So "open" stays one fact with one owner, and whether he can answer now is read from the target's `access`, as `ToolCallIndicator` does.

## Round 2: what changed (row numbers of that round)

| Finding | Where in `design-spec.md` |
| --- | --- |
| AR-001 | DS-006: "O's row stands", `requestRow` |
| AR-002 | Data Contract D, "When a draft ends"; DS-006, rows 5 to 7 and "A run on another node"; Ownership Map |
| AR-003 | Dependency Rules (with the check's result), file mapping, folder check |
| AR-004 | DS-006, "Place and focus of a swap" and "The cursor in the message box" |
| AR-005 | Evidence table: section names instead of labels |

New with it, please look: `RequestDraft.sending` changes from a boolean to `'answer' | 'message' | null` and is set by `activeContextStore.deliver`.

## Where a second look helps most (round 1)

- DS-005: the native runtime's resolver had to learn the exposure flag; is there another way a runtime gets the tool?
- DS-006: one form while the open-request list and the chat's rows arrive over two sockets, also for an agent on another node.
- Data Contract C and D: the marker for a left-out question, and a draft that holds only what he touched.

## Constraints

- A public repository: no name of a private application in any file.
- Approval: requirements, tool text and UI are approved; the user asked not to be asked again. An architecture Pass is enough to build. The ticket ends with a beta (his word is given); the stable version is a separate ticket (FU-004).
- Open risks: how often real models ask with the new text is measured in the live check (AC-009, AC-014); a real phone and a screen reader were not part of the UI review.

## Expected

The review with your rules. Pass: to `/implementation_engineer`, as your handoff rules say. Findings on requirements or design: to me.
