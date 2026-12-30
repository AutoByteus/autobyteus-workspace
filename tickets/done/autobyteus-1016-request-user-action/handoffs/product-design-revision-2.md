# Product design revision 2: a cleaner look, and three places where the logic reads wrong

- Package: `autobyteus-1016-request-user-action`; continues the design at `design/request-user-action-1016`, revision 521ef022
- Purpose: a change the user asked for
- From: Solution Designer, 2026-12-30, after looking at every card, both lists and the phone

## The user's words

"I feel like we can make the design look a little better, right? ... You will review the UI and the style and make the UI clean
as well and the logic, because you designed the solution."

"Needs you" at the end of the row is right: the words, the place, and that a long title gives way. Keep it.

## What is wrong, and what is asked

The goals below are fixed; how it looks is yours. If a proposal does not work on the screen, do better and say so.

### 1. The same news is told too often

With one waiting chat open, the list's heading, the folder, the group, the row, the chat's heading and the card each have a hand.

- A row above a waiting agent has the hand only while it is folded, so while it hides that agent. Unfolded, the row
  below it says "Needs you", and the hand above says nothing new. (This replaces "a hand on every row above".)
- Where the words "Needs you" stand, no hand beside them: in the row, the chat's heading and the phone's heading.
- The list's heading keeps its hand for another agent that waits, since the list can be scrolled. The strip and the phone's way
  back stay as they are.
- On a waiting row the red stop square is louder than "Needs you". Show it there only on hover and keyboard focus, as archive and
  delete are. Other rows keep it as today.

### 2. The card is heavy

- Boxes in a box: the yellow outline, the file's box, the field's box. The thin yellow line on white also reads as a warning.
  One quiet card in the style of the app's other cards, with the amber hand as its only accent.
- A short action ("Try the new design") takes a wide, mostly empty box. Name and buttons on one line, and the card only as wide as it
  needs; on the phone they may wrap.
- Choices have a circle inside a bordered button. One of the two is enough: a picked choice shows by its tint and a check mark,
  so not by colour alone. Long choices must still read well.
- Six questions look like a wall of equal boxes. The question should stand out over its field, the fields be lighter, and the
  space between questions be clearly larger than between a question and its field.
- Missing answers: red outline and "Please answer" under each field, which also moves everything down. Say it without the jump, for
  example in the place where "optional" stands. It must still be read by a screen reader.
- The open card and the closed line end at different right edges. Let them line up.

### 3. The logic reads wrong

- **One question:** "Answer 1 question" stands over the question and says nothing. With one question, the question itself is the
  card's heading. From two on, "Answer 2 questions" stays.
- **Closed:** the closed line still says "Answer 1 question", an order, though nothing is asked any more; then his message
  repeats the question a third time. The closed line says what happened, such as "Asked 1 question" or "Asked for a review of
  2 files", small, without a box, and without the questions' text. A click still opens the activity with the whole request.
- **Show and Done:** with a computer, he must first go there. Show is the main button then, and Done the second. Without a computer
  Done is the main one.
- **Review:** an empty field "What should change?" stands above "Looks good", and the button changes its name while he types. Two plain
  ways instead: "Looks good", and one for changes that opens the field with Send. What he typed there stays, as now.

### 4. Please check

In `review-needs-you-lists.png`, first and fifth picture, the rows under "product review team" lie over each other
("researcher" and "research assistant"). Is that only the moment of unfolding, or a fault?

## Unchanged

What a request can hold, how answers are sent, that a chat message closes the request and takes along what he filled in, the notices for
a message that did not arrive, keyboard use, and English and Chinese.

## Done when

The runnable design shows it on the computer and the phone. Look at it yourself with: one question; six questions with missing ones;
long choices; one and three files; a short action with and without a computer; a closed request with his message under it; ten
waiting agents, folded and unfolded. Report the revision to the Solution Designer with pictures of these. The specification and
the final screens still wait for the user's word.
