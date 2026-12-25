# Solution Designer's Review Of The Nodes Design (autobyteus-950)

## Round 1 (commit `e639990f`) — changes needed before the user sees it

Read: the whole `ui-ux-spec.md`. Seen: R1-00, 01, 02, 03, 06, 07, 08, 10, 11, 12, 23, 25, 26, 30, 31, 32.
Clicked in the running reference (`paired_first`): Control on workshop-pc, a good code, the move, the Unpair question and
Unpair. The row stayed in Paired nodes while connecting, then was listed once, in Controlled nodes, with the focus.
Not checked: narrow widths, the browser-window state, and the remaining pictures.

**Good, keep it:** control on the left and pairing on the right, in the same place in every row; Open and Remove with
words; the row that moves only after the code is accepted; Ends / Stays / To undo.

### Changes

| ID | What is wrong | What the design must reach |
| --- | --- | --- |
| PD-1 | "A teammate's node" is shown when nobody's account is known (rule 5, row B2). The app knows only that the pair was made by a request and Accept. In the user's own case this is false: before he adds the code, his own computer is still called a teammate's. That is the sentence he reported. | Say whose node it is only when it is known: Your node, {account}'s node, On your account. Otherwise say nothing about the owner: `Not controlled` and Control. |
| PD-2 | The same claim stands in the first step of his case (your F-1): "Asking to pair" ("Nodes of other people…", "pairs it as a teammate") and "Pair with someone else's node". The last one stands directly above his own computer. | Wording only, in both languages: these texts must also be true for his own second computer. Keep "pairing never gives control". Name the account when it is known. No change to the flow. |
| PD-3 | Unpair on a paired-only row has two "To undo" texts, one of them "Its owner accepts", chosen by the same guess. | One text that is true for both, for example "Ask to pair again, and accept on {name}." |
| PD-4 | The help in the Control form names only Nodes → This node → Create access code. A Docker or server node may have no window of its own; its code comes from `autobyteus-docker access-code`. | Short help that works for both kinds. |
| PD-5 | The product has a kind of row that the table does not show: a computer the user made With AutoByteus. Its name carries the label "computer"; when it is stopped the row says so, the dot is grey, and Open starts it. | Add the row (running and stopped) and show that the label and state keep their place. Its behavior stays as today. |

### Answers on B-1 to B-5

All can be built. These are answers from reading the code, not from a build.

| ID | Answer |
| --- | --- |
| B-1 | Yes. Same path as Control in the Found lists. The row's address is used when the code names it, otherwise the code's own address: the form has no address field, so it must not show an address error the user cannot act on. The code must be for this node's ID. |
| B-2 | Yes. The entry must exist while the code is exchanged, so the list keeps the row where it is until the exchange is accepted. The pairing record is corrected only after that too. |
| B-3 | Yes, state of this window only. The 2.5 s highlight exists. |
| B-4 | Yes. The node ID can be read from the code without any request. A code that cannot be read shows no hint. |
| B-5 | Yes, when both accounts are known. The user's own account is known only while his private network is on. While it is not known, an account cannot be called someone else's: show the account as a fact ("{account}'s node") and still offer Control. So Control is hidden only when the account is known to be another person's. |

The new words for AC-001, AC-005 and AC-007 are accepted, with PD-1 for AC-007. The requirements get them after the
user has approved the design. F-2 (Add node ignores a typed name) and F-3 ("does not control … yet" after a
revocation) stay outside this ticket and become follow-ups.

## Round 2 (commit `0407d678`) — satisfied; ready for the user

Read: every changed line of the spec. Seen: R2-01, 06, 09, 11, 13, 14, 17, 18, 19, 23, 31. The designer reports the rest
as checked in the browser. PD-1 to PD-5 and the two conditions on B-1 and B-5 are met.

**B-6 (a stopped computer without the "Not reachable" note, asked again when it runs): not in this ticket.** Today's note
stays. It is a good idea, but it changes when a row is asked again, which has nothing to do with control or pairing. It
becomes a follow-up. This one line in the reference and the spec is corrected with the final pictures.

`position: relative` on the row: accepted for the build.

Next: the user's answer. Nothing is built before it.

## Round 2, second look (commit `9663a4fb`) — not clean enough; round 3 needed

The user asked, 2026-12-25: "Did you review the design? Is it good? Logically and whether the UI is clean or not? If you
look at how we designed for the signing for account, it's extremely clean UI."

My "satisfied" above was about logic and wording. I had not compared the look with the approved Agent Runtimes page
(`runtime-accounts-redesign-498`, VIS-02 and VIS-23) or with the user's own UI principles. Compared now:

| ID | Agent Runtimes (approved) | Nodes, round 2 |
| --- | --- | --- |
| PD-6 | Says each thing once; column headings carry the meaning | "Controlled" and "Your node" on every row of the list "Controlled nodes"; "Not controlled" on every row of a list whose lead already says so |
| PD-7 | One line per thing; a row is one to three short lines | A normal, healthy row takes five lines (about 180 px); "Keep this node on this app's version." is repeated in every row |
| PD-8 | Plain text with a small coloured dot; no filled marks | Two or three filled marks with icons per row, in blue, green, grey and amber |
| PD-9 | The question before Remove: one title and two short lines | Six to eight lines in a labelled table (Ends, Stays, To undo) |
| PD-10 | What needs no action is quiet | A healthy node looks as busy as one with a problem |

The logic of round 2 stays: Open and Remove on every controlled node, no guess about a teammate, Control on a paired
row, the row that moves only after the code is accepted, and the wording of PD-2.

## Round 3 (commit `720ffb4d`) — look and logic pass; two small corrections

**Look**, compared with Agent Runtimes (R3-01, R3-02) and seen in R3-03, 04, 12, 16, 20, 24, 28, 30, 32, 36, 37, 38:
PD-6 to PD-10 are met. A healthy row is two lines, 72 px (measured on the running page). Each fact is said once.

**Logic**, clicked in the running reference: a wrong code, a good code, the move, Unpair, Pair. As in round 2. Remove was
seen in the picture only.

The designer's five points are accepted: the note of an automatic update only while new (the app already keeps whether it
was seen), "Checking" after 3 s, "over Tailscale" in the details, the Owner column, the shorter Control form.

| ID | Correction | Why |
| --- | --- | --- |
| PD-11 | After Unpair the row says "{name} has paired with this node. Pair here too …" until the node has been asked again | It is false: he has just unpaired it. The row is drawn from the answer before the unpair. Seen in the running reference; how long it stays was not measured, because the tab was in the background |
| PD-12 | "How to get one", first way: "In an AutoByteus that controls it: This node → Create access code" | In his case the code is made on that computer itself. Say so, for example "In its own AutoByteus window: Nodes → This node → Create access code" |

**PD-11 and PD-12 done** (commit `1953b510`). Seen in R3-37 and R3-40 and in the spec. The designer measured the false
note at about 0.8 s and reports it gone. Not walked by anyone: the other node answers but refuses the Unpair; the build
has to test it. The design is complete and waits for the user's answer.

**Overlap with autobyteus-952.** Its team was not running and has not been told of the calmer row and the PD-12 text. The
Project Task Manager was asked on 2026-12-25 to add it as a comment to Task autobyteus-952. Latest design commit:
`2f81fc1a` (only a note added after `1953b510`).

## Approval rule given by the user (2026-12-25)

"if you think the logic is consistent and logical and then it's one automatically approved for me, if you think the logic has problem you should instruct the UI UX to improve until your review is... until your review pass and until you think the logic is reasonable."

So the design is approved when this review passes. It is recorded here with the commit it passed on.

## Logic review, case by case (commit `2f81fc1a`) — five corrections, not passed yet

Walked: in the list or not x access held, missing or revoked x paired by grant, by request, before node keys, not paired
x reachable, not reachable, another node answers x account own, another's, not known x this window, another node's
window, a browser x a computer made here. Read in the design's code and today's product code; not run.

| ID | Case | What is wrong | What it must be |
| --- | --- | --- | --- |
| PD-13 | A browser window (R3-35) | The app's list does not exist there, so all his nodes stand under "You don't control these nodes.", most with Owner "You". False: he may control them in the app | In a browser: "Their agents and this node's agents can work together. Open and change nodes in the AutoByteus app." |
| PD-14 | Unpair on a node that needs connecting (lab-pc) | It says "You still control it and can pair it again." The app has no access to it, and the row then has no Pair until it is connected (`needsConnecting` hides it) | "It stays in your list. Connect it before you pair it again." |
| PD-15 | Paired before the update, not controlled (bob-laptop, R3-32) | No Unpair and no Remove: when the other node is gone or never accepts, the row can never leave. It is so today too | Unpair on this row as well. The server already removes such a record (`peer-pairing.ts`, `unpair`). First line: "It leaves your list." |
| PD-16 | Remove on a computer made here (Invoices, Books) | "To add it again, you need a new access code." The app adds a running one again by itself (`useControlledComputerNodes.follow`), so Remove does not last | No Remove on such a row; it is ended with Delete in Computers, which also takes the row away (`forget`). Open stays. The build confirms the re-adding first |
| PD-17 | Paired nodes is empty | "No paired nodes that you don't control." is hard to understand | "No other paired nodes." |

**Checked and consistent:** a node is in one list only; Open and Remove follow the app's list, never the pairing; adding a
paired node without a code does not move it (`addNode` answers "already in the list"); Control is offered unless the
account is known to be another person's; the row moves only after the code is accepted; Unpair and Remove texts for the
usual rows; the owner is named only when known; revoked access keeps the row with "Needs connecting".

## Passed and approved (commit `0545fc43`, 2026-12-25)

PD-13 to PD-17 and the two sentences from the designer's own walk: seen in R3-03, 35, 41, 42, 43, 44, 46 and in the code
of the reference. The logic is consistent and the look is clean. **Approved** under the user's rule quoted above.

Decisions on the designer's open points:

- The four sentences that are not fully true (his points 3 to 6) stay: each row says itself what is different.
- PD-16 in another node's window: Remove is hidden where the window knows that the node is a computer made here, which is
  this computer's own window. Nothing new is built so that other windows know it.

**Integrated (commit `504f8957`, `personal`).** Compared with `0545fc43`: PD-16 as decided above, final pictures VIS-01 to
VIS-44, nothing else. Seen: VIS-02, VIS-44. In VIS-44 the word "computer" stands on nodes that are not paired, in another
node's window; the product cannot know that there. Recorded in the requirements.
