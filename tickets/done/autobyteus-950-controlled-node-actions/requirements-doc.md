# Requirements: a computer you control has its Open and Remove buttons, however it was paired

## Document Status

- Status: `Approved` (SR-005)
- Package: `autobyteus-950-controlled-node-actions`; Task autobyteus-950
- Requested by: `/project_task_manager` (for the user)
- Approval, two parts:
  - Behavior of control and of the pairing record (REQ-001 to 005): the Solution Designer, within the Task's direction, 2026-12-25; the user is informed
  - Visible design (REQ-006 to 013): the user handed the approval to the Solution Designer's review on 2026-12-25: "if you think the logic is consistent and logical and then it's one automatically approved for me". The review passed on design commit `0545fc43` (`product-design-review.md`); the integrated commit `504f8957` differs only by the decision DEC-005 and the final pictures
- Behavior-defining supplement: the Product Team's UI/UX specification `controlled-paired-nodes-950/ui-ux-spec.md` (path below), with its texts in English and Chinese. Every visible detail in it is a requirement unless it calls it illustrative
- Authorities read: `references/requirements-engineering.md`, `DESIGN.md`
- Evidence: `investigation-notes.md` (F-n)

UI/UX specification (U below): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/controlled-paired-nodes-950/ui-ux-spec.md (integrated commit `504f8957`), with its final pictures `visual-references/VIS-01` to `VIS-44``

## Problem And Desired Outcome

The user paired his two computers, then added the other one under Controlled nodes with its access code. The row read "Paired" and "Teammate · peer only", and had no Open and no Remove. The pairing record still said that the computer is a teammate's, although his app controls it (F-1). The page also did not make clear which nodes he controls, and what he can do with each.

Outcome: a node this app controls is his own node everywhere: in its row, and in what the two nodes may do together. The order in which he paired and added it does not matter. The page shows at once for each node whether he controls it, whether it is paired, whose it is when that is known, and what he can do.

## Actors

The owner, in a desktop window of this computer's node, in a desktop window of another node, or in a browser. A teammate, whose node is paired but not controlled.

## Use Cases

| ID | Actor / Trigger | Steps And Outcome | Errors | Status | Current Behavior | Validity / Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Owner adds a node he already paired by request (Add node with its code, Control on its row, or Connect on a "Needs connecting" row) | The row is under Controlled nodes with Open, Remove and its server version, still paired, and is not called a teammate's | Code refused: nothing changes, the row stays where it was | Changed | "Teammate · peer only", no buttons | Supported Normal; the user's steps; F-1, F-2 |
| UC-002 | A node he already controls is paired by request: Pair on the other computer, Accept here (or the reverse) | Same row as UC-001 | Declined: as today | Changed | Same fault | Supported Normal; F-3 |
| UC-003 | He opens the Nodes page with a pairing left in this state by an earlier version | Same row as UC-001, without a click | - | Changed | Same fault | Supported Normal; F-1 (his own case) |
| UC-004 | The node in UC-001 to 003 cannot be reached, or needs connecting | Open and Remove are there, as for any controlled node | - | Changed | Remove missing | Supported Normal; F-2 |
| UC-005 | Unpair, on any row | A question says in one line what ends and in one line what he can do after it; both sides are unpaired | The other node does not answer or refuses: the row is asked again and says what it finds | Changed | "It leaves your list" is wrong on a controlled row | Supported Normal; F-2 |
| UC-006 | He uses a shared folder, or another extension, between two computers of his in this state | Works, as between his own computers | A node that is not his: refused, as today | Changed | Refused | Supported Normal (autobyteus-834); F-4 |
| UC-007 | A node this app does not control | No Open, no Remove, no shared folders unless its record says `own`. Its owner is named only when known | - | Changed (text only) | "Teammate · …", also for his own second computer | CR-T6-006, NAS-100; PD-1 |
| UC-008 | One-click Pair, Pair again, Remove of a node paired as his own; allow the local network before a pair; an access code with several addresses | As today | As today | Preserved | - | F-1; autobyteus-944 |
| UC-009 | Control on a row in Paired nodes | A field for the node's access code opens under the row. After the node accepted the code, the row stands in Controlled nodes, still paired | Not a code, another node's code, expired, used: said under the field, nothing changes. Private address while this computer is not on that network: today's notice | New | Only Add node, with the address typed again | The user's steps; B-1 to B-3 |
| UC-010 | He pastes the code of a paired node into Add node | Before he clicks, the form says that the node is already paired and will move | A code that cannot be read: no hint, today's error | New | Nothing says it | The user's steps; B-4 |
| UC-011 | He reads the two lists | Each fact once, in columns; only a problem, an update or something he just did adds a line | - | Changed | Five lines a row, marks and repeated texts | The user, 2026-12-25; PD-6 to PD-10 |
| UC-012 | Pair, Unpair or Remove runs | One state until both nodes are done, then the result | As UC-005 | Changed | For about 0.8 s the row says that the other node has paired, which is no longer true | PD-11 |
| UC-013 | A pair made before node keys, not controlled; its node is gone or never accepts | Unpair removes it from the list | - | Changed | The row can never leave | PD-15; F-8 |
| UC-014 | A computer made With AutoByteus on this computer | Open; no Remove, because the app adds a running one again by itself. Delete in Computers ends it and takes the row away | - | Changed | Remove, which does not last | PD-16; F-9 |
| UC-015 | He opens the page in a browser | The page does not say that he does not control the nodes, as the app's list does not exist there; Unpair, but no Control, Open or automatic update | - | Changed | "Paired, not controlled" texts | PD-13 |
| UC-016 | He asks to pair by address, or another node asks him | Same flow; the words are also true for his own second computer | - | Changed (text only) | "a teammate's node", "its owner" | PD-2 |

### Rejected Scenarios

- Nodes on different AutoByteus versions: `DESIGN.md` rule 9.
- The word "computer" and its state on a node that is not paired, seen from another node's window (VIS-44 shows it): that window cannot know it. There the word shows only when the pairing record says so.
- Remove on a computer made here, seen from another node's window: that window does not know which computers were made here. Remove shows there, and the app adds the node again when it runs (accepted, PD-16).

## Scope Guardrail

- In scope: the rows, titles' lines and empty texts of Controlled nodes and Paired nodes; Control on a paired row; the hint in Add node; the Unpair question and the Remove dialog; the words of Asking to pair and of pairing by address; the `relation` in the two nodes' pairing records.
- Out of scope: how a pairing is made or accepted, the network it uses, who gets access, the shared folder extension; the two add forms' layout; the Found lists' own texts; This node; when a row is asked again (FU-003).
- Non-goals: asking the user whether a controlled node is his; turning `own` back into `teammate`; a "someone else's node that I control" kind.
- Preserved: UC-008; every function of today's row (rename, agents list, connection details, version, update, automatic update); the pair's name, address, key and network.
- Prerequisites: none.
- Review authority: blocking findings trace to an ID here.

## Requirements

| ID | Requirement | Use Cases |
| --- | --- | --- |
| REQ-001 | A node is in exactly one list: Controlled nodes when this app lists it, else Paired nodes. Every row of Controlled nodes offers Open (where the app can open windows) and Remove, whatever its pairing record or state says. Only this computer's own node, and a computer made here (REQ-011), have no Remove | UC-001 to 004, 014 |
| REQ-002 | No row and no text calls a node a teammate's on a guess. Unpair on a controlled node never says that it leaves the list | UC-001 to 005, 007, 016 |
| REQ-003 | When this app controls a node paired with this node, both nodes' records say `own`. The Nodes page corrects a record that says `teammate` when it reads the node, without a click and without pairing again, and only after the node accepted this app's access | UC-001 to 003, 006 |
| REQ-004 | The correction changes only whose node it is. When a node cannot be corrected now, the row still works, and the next reading corrects it | UC-001 to 004 |
| REQ-005 | A node this app does not control keeps its record | UC-007 |
| REQ-006 | The rows, columns, notes, texts and widths are those of U. A healthy row has no note | UC-011 |
| REQ-007 | Paired nodes says whose a node is by U's three steps: You; else its account; else not known | UC-007, 011 |
| REQ-008 | In a desktop window a row of Paired nodes offers Control, except when its account is known to be another person's. The code must be for this node, and is used at the row's address when it names that one, else at its own | UC-009 |
| REQ-009 | A paired node stays in Paired nodes until it accepted the code. Then its row is brought into view with the focus, and says once that it is controlled and still paired. Nothing the app does by itself in the background moves the page or the focus | UC-001, 009, 010 |
| REQ-010 | While Pair, Unpair or Remove runs, its row shows only that. Afterwards it says nothing that rests on an answer from before the change | UC-005, 012 |
| REQ-011 | Where the window knows that a node is a computer made here (this computer's own window), its row has no Remove, also when it is not paired. It is called "computer", with its state while it does not run | UC-014 |
| REQ-012 | A pair made before node keys can be ended from Paired nodes, except while Pair again waits or runs | UC-013 |
| REQ-013 | A browser window has the texts and columns U gives for it | UC-015 |

## Acceptance Criteria

| ID | REQ | UC | Given / When | Then | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 002 | 001 | Two nodes paired by Pair and Accept; then Add node with the other's access code | Controlled nodes: Open, Remove, version, "Paired"; no "Teammate"; not in Paired nodes. Open opens its window | Two packaged apps in the API/E2E VM; component test |
| AC-002 | 001 to 003 | 002 | A controlled, unpaired node; it sends the pair request, this app accepts; and the reverse | Same as AC-001 | Two apps or two built servers |
| AC-003 | 003 | 001, 003 | A record that says `teammate` on both nodes, this app controls the other; the Nodes page opens | Both records say `own`; name, address, machine, account, provider and key are unchanged; no pair request is sent | Two built servers |
| AC-004 | 001, 004 | 004 | As AC-003, but the node is off, or its access was revoked | Open and Remove are there; no error is shown; Remove removes the entry | Component and store tests |
| AC-005 | 002, 010 | 005 | Unpair on a controlled row; also one that needs connecting, and one that does not answer | The two lines U gives for that case; both records are gone (a node that does not answer keeps its own until the two are paired again, DEC-008); the row stays and shows "Not paired Pair" at once | Component and store tests; running page |
| AC-006 | 003 | 006 | The state of AC-003, before and after | An extension call between the nodes is refused before and accepted after, both ways | Two built servers |
| AC-007 | 005, 007 | 007 | A paired node without an entry in this app: by request without an account; with another person's account; with the own account; with the own account not known | Owner "–", the account, "You", the account; no Open, no Remove; its record and the refusal of extension calls are unchanged | Component, store and server tests |
| AC-008 | 008 | 009 | The four rows of AC-007 | Control on all but the one whose account is known to be another person's. That row never shows it, also not for a moment while the page loads. No Control in a browser | Component test |
| AC-009 | 008, 009 | 009 | Control with: a text that is no code; another node's code; an expired code; a used code; a good code naming the row's address; a good code naming only others | The first four: U's error under the field, the text stays, the row stays in Paired nodes, no entry is left, the record is unchanged. The last two: the row moves; no address error | Component and store tests; two built servers for the used and the good code |
| AC-010 | 009 | 001, 009, 010 | A good code, from the row and from Add node | Only after the node accepted: the row in Controlled nodes, in view, focused, highlighted 2.5 s, with "You now control {name}. It is still paired."; the line goes with Unpair and when he leaves the page | Component test; running page |
| AC-011 | 009 | 014 | The app adds a computer made here by itself while he types in another field of the page | The focus and the scroll position stay | Component or store test |
| AC-012 | 009 | 010 | The code of a paired node in Add node | "This code is for {name}, which is already paired. It moves to Controlled nodes and stays paired." before the click; not for a pair made before node keys | Component test |
| AC-013 | 010 | 005, 012 | Unpair, Pair and Remove run; the other node: answers; is off; answers but refuses the Unpair; and a reading of the row is still under way when he clicks Unpair | "Unpairing…" or "Pairing…" and no other note about the pairing until both are done. Answers: AC-005. Off or refuses: the row is asked again and shows today's note of what it finds | Store and component tests; the refusal also against a built server |
| AC-014 | 011 | 014 | A computer made here: paired, not paired, stopped; this computer's own window | No Remove, "computer" and its state, Open. Delete in Computers takes the row away | Component test |
| AC-015 | 012 | 013 | A pair made before node keys in Paired nodes: idle; while Pair again waits | Unpair with "It leaves your list." and the row goes; no Unpair while it waits | Component test; the server's `unpair` for such a record |
| AC-016 | 006, 013 | 011, 015, 016 | The page at 1440, 1100 and 390 px, in English and Chinese, in this computer's window, another node's window and a browser | As U and its final pictures; a healthy row has two lines | Running page compared with U's pictures |
| AC-017 | 001, 006 | 001 to 004, 011 | Each row A1 to A8, B1 to B3 of U | Its columns, actions and notes | Component test, one case per row |

## Quality Requirements

- QR-001: only the owner of a node can change whose node a peer is there. A phone, a peer or an agent cannot.
- QR-002: the user's addresses, computer names and account stay out of the repository.
- QR-003: keyboard, focus and screen-reader behavior as U's section on accessibility.

## Data Continuity

Existing pairings stay; only `relation` changes, and only where this app controls the node.

## Decisions

| ID | Decision | Reasoning | Owner |
| --- | --- | --- | --- |
| DEC-001 | A node this app controls is `own` | The product already defines it: a teammate's node is "peer only, never control" (glossary), and the one-click Pair of a controlled node makes both records `own` | Solution Designer, user informed |
| DEC-002 | Correct the records, not only the row | The row alone would leave shared folders refused between his own computers | Solution Designer |
| DEC-003 | Correct them automatically, on both nodes | He already made the decision when he entered the access code. It gives each node what one-click Pair gives it. When the controlled node is a colleague's who gave him a code, that node is `own` too, also as with one-click Pair | Solution Designer, user informed |
| DEC-004 | The Product Team designs how the rows look and read first; then the build continues | The user's instruction, 2026-12-25. Done: approved at `0545fc43` | User |
| DEC-005 | In another node's window, Remove stays on a computer made here | That window cannot know it; nothing new is built for this rare case | Solution Designer |
| DEC-006 | Only Add node and Control on a row announce the move and take the focus | The app also adds computers made here by itself; that must not interrupt him | Solution Designer |
| DEC-007 | Not taken from U: its words for "Allow the local network". The sentence of autobyteus-944 stays, in both languages: "… the other node connects back here. …" | U's line comes from the text before autobyteus-944. That ticket changed it on purpose: a one-click Pair has no answer that comes back, and the sentence must be true for both. UC-008 is preserved | Solution Designer |
| DEC-008 | AC-005's words corrected for a node that does not answer: this node's record goes, the other node keeps its own until the two are paired again | A node that is off cannot be told. UC-005, AC-013 and the question's own text already said so; the behavior is older than this ticket and unchanged | Solution Designer, user informed |
| DEC-009 | The unpushed commits of this branch get a neutral author and committer (`<role>@localhost`) before the first push | The Task's limit, "keep his real addresses, computer names and account out of it", and QR-002. Content does not change. It covers this branch only: the identity to configure for all commits, and what is already published, stay the user's decision | Solution Designer, user informed |

No decision waits for the user.

## Traceability

UC-001: REQ-001 to 003, 009; AC-001, 003, 010. UC-002: AC-002. UC-003: AC-003. UC-004: AC-004, 017. UC-005: AC-005, 013. UC-006: AC-006. UC-007: AC-007. UC-008: existing tests. UC-009: AC-008 to 010. UC-010: AC-010, 012. UC-011: AC-016, 017. UC-012: AC-013. UC-013: AC-015. UC-014: AC-011, 014. UC-015, UC-016: AC-016.
