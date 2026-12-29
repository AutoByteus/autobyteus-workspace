# Product Design Request: nodes that are controlled, paired, or both

- Purpose: `New Request`, from the user, 2026-12-25, for Task autobyteus-950
- The user's words: "You need to first delegate to the product team to work on the UI design. ... when the UI design is satisfied with the UI design and the clarity, you first review ... You will review the UI design and show you're satisfied. Then I will look at the UI design. Only after the UI design finished, we continue."
- Implementation is on hold until the user has approved the design.

## The outcome wanted

A Nodes page on which the user sees at once, for each node, whether he controls it, whether it is paired with this node, whose it is, and what he can do with it.

## What happened

He paired his own second computer (Pair, then Accept on the other one). Then he added the same computer under Controlled nodes with its access code. The row moved from Paired nodes to Controlled nodes and read "Paired · Unpair" and "Teammate · peer only". It had no button to open its window and no Remove. He first said "Did we introduce a bug or something?" and could not tell why the button was missing.

## Established facts

- **Controlled**: this app holds the node's access (its owner entered an access code). It can open the node's window, see its version, update it and remove it.
- **Paired**: this node and the other one hold each other's key, so agents on both can work together. Pairing never gives control.
- A node can be controlled, paired, both, or neither (only found). Each is gained and ended on its own; Remove also ends the pairing.
- A node this app controls counts as the user's own (DEC-001). A "teammate's" node is paired and not controlled.
- The page has the sections This node, Asking to pair, Controlled nodes, Paired nodes, and the Found lists. A node is in exactly one of Controlled and Paired.

## What the design must answer

1. How does a row show "controlled" and "paired" so that they are not mistaken for each other, and whose node it is?
2. What does the user see when a paired node becomes controlled and moves to the other section?
3. Which actions does each kind of row have, and are Open and Remove easy to find? Today they are icons without words.
4. How do Unpair and Remove say what ends and what stays?

States to cover: controlled and paired; controlled, not paired; controlled and unreachable; controlled and needs connecting (the access code is missing or was revoked); paired only, a teammate's; paired only, the user's own but not controlled from this app; paired over a private network and by address; the change from paired to both.

## Constraints

- Requirements REQ-001 to 005 and AC-001 to 007 in `requirements-doc.md` stand. A controlled node always offers Open and Remove and is never called a teammate's.
- Every behavior above exists today or is feasible; nothing here rests on unproven technology. If the design wants a behavior the product does not have, name it so it can be checked.
- English and Chinese. The words of `GLOSSARY.md` (node, peer, teammate). Narrow and wide page.
- Non-goals: how pairing works, the Found lists' content, Phone Setup, the shared folder extension.

## Context

- Current page: `autobyteus-web/components/settings/nodes/` (`NodeRow.vue`, `NodeList.vue`), described in `autobyteus-web/docs/settings.md`. The worktree holds unfinished changes to `NodeRow.vue`; the released page is `origin/personal`.
- Earlier approved designs: `extensions-ui-516` and `private-network-661` in the design repository's `tickets/done`.
- The user's screenshot is attached. It shows his real computer name and address: use it only to understand the case, and never put it, the name or the address into a repository. Use invented names and example addresses (192.0.2.x).

## Review order

1. Product Team sends the review-ready design to the Solution Designer (the delegating run), not to the user.
2. The Solution Designer reviews it, and asks for changes until it is clear.
3. The Solution Designer brings it to the user. Only the user approves it.
