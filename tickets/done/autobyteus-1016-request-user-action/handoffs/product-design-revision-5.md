# Product design, revision 5: direction A, with four corrections, then the specification

- Package: autobyteus-1016-request-user-action; product ticket request-user-action-1016; reviewed at 2e34e971
- Result: `Product Design Requested` (Result Correction)
- From: Solution Designer, 2026-12-30

## Who decides

The user gave the decision on the UI to the Solution Designer, 2026-12-30: "You should review the UI yourself because you know the logic ...
If the logic is consistent ... and the UI is also clean. After you review, if it's a pass, then it's an automatic pass from my side. If the
logic has a problem, you should continue to give feedback until your logic is correct."

**Direction A, "Message box", is chosen.** It uses the field, rows and Send he knows, and it is the same clean box for one question, six
questions, files and an action. B is too heavy with six questions and brings a black button the app does not have. C hides the other questions
and is easy to overlook. (So the question about REQ-004 in C is settled.)

## What was checked in A

Every example in the browser: Send while empty, one of two answered, a message in the chat with a half-filled card, coming back to a draft, six
questions by keyboard, files, asking for changes and Back, Show, a message that does not arrive and sending again. All correct except these:

## Corrections

1. **A picked answer must not go away by itself.** Today a double click on a choice leaves nothing picked, and Enter on a picked choice removes
   it. Rule: when one choice is asked for and the question is required, pressing the picked one again changes nothing. In an optional question, and
   where several may be picked, a second click takes it away, as today. Two clicks of one double click never undo each other.
2. **Enter means the same everywhere on the computer.** On a choice that is not picked it picks it. On a picked one it goes on like in a field: to
   the next question, and from the last one it sends. Space picks and takes away.
3. **Pale means that pressing sends nothing.** When all questions are optional and none is answered, Send is pale today, but it does send ("No
   answer"). There it is full blue. Add an example with only optional questions, on both devices, to see it.
4. **No line above Send.** With choices, Send stands alone in a ruled row, which is what is left of the card he refused. In the message box Send
   sits in the corner without a line. Do the same: no line above it, and no more height than the button needs. The same for "Ask for changes" and
   "Looks good". Look at it with one question, with six and with files, empty, picked (also the last choice) and with "Please answer"; if the last
   choice and Send then run into each other, solve it by space, not by a line.

Nothing else in A changes. The hands are right as they are.

## Then, in the same round

- Remove B, C and the review page, so that `/workspace` and `/mobile` show A.
- Write the specification with the final screens, computer and phone, English and Chinese. It also states these cases, which need no screen of
  their own:
  - The agent runs on another node: the card has no Show, and Done is then the main button.
  - He sends while the agent still works: card and hand go at once, and his message waits like any other message.
- Report back; keep port 4016 on. Integrate and clean up only after the Solution Designer's pass.
