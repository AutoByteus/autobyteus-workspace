# Product design revision 3: the user's word, and the final specification

- Package: `autobyteus-1016-request-user-action`; continues the design at `design/request-user-action-1016`, revision 251a1446
- Purpose: two changes the user asked for; with them the design is approved
- From: Solution Designer, 2026-12-30

## The user's words

After trying the design, with two pictures (a member's row with "Needs you"; the "Workspaces" list with its hands):

"I like your small hands to replace the [needs you]. ... The small hands is really great. I like the small hands. Let's do not
use needs you. Also, the small hand on the workspace is not needed. Please remove it."

## What changes

1. **The hand instead of the words, everywhere.** The agent that asked has the same hand in the same place as the other rows:
   directly after its name. This holds for every list on the computer and the phone, and for a Task's page, where the status
   stands again beside it.
   - A row shows the hand when its own agent waits, folded or not, or when it is folded over one that waits. Never two hands on a row.
   - The row is otherwise as in the app today: its age is back, and the stop square is always visible again. What was added only
     for the words (hover on the stop square, the words in place of the age) goes.
   - A long name gives way; the hand stays visible.
   - The chat's heading and the phone's heading show the status as today, without words or a hand: the card is in that chat.
   - Tooltip and screen-reader text stay "Needs you".
2. **No hand on the list's heading** ("Workspaces", and the same heading in the other two views).

The hand on a closed folder, group, Team, Org or Project stays, since it hides the agent. So do the strip's (the closed list) and
the phone's way back.

Everything else is approved as it is in 251a1446: the cards, the closed line, sending, Back, the phone.

## Then

Write the UI/UX specification and the final screens, and keep the address running until I have looked at them. The logic is in
`requirements-doc.md` (SR-007). Send me the paths of the specification and the screens, and the revision.
