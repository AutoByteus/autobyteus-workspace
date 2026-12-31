# Product design revision 4: a card with style, in directions the user can choose from

- Package: `autobyteus-1016-request-user-action`; `design/request-user-action-1016`
- From: Solution Designer, 2026-12-30
- Corrects revision 3: "everything else is approved" was my mistake. Approved are the marks (the hand). The card is not.

## The user's words

With `evidence/user-2026-12-30-card-refused.png` (one question, three long choices):

"If you look at this UI, is this UI really good? Is this really clean? Looks really like... I don't know. There are three small
squares and the send is below that and I feel like it doesn't have any style at all."

With `evidence/user-2026-12-30-field-refused.png` (one question in his own words): "And also this one as well. It's pretty ugly."

## What is wrong with it

- Three equal outlined boxes in an outlined box. They look like empty text fields, not like answers to pick.
- Nothing leads the eye: heading, choices and button have the same weight, and the same grey line is around everything.
- The question in his own words is the same: a box in a box, a hard blue frame, and a loose button under it. The app's message
  box, right below it, already shows how a field and its Send can be one thing.
- Send stands alone under the last box, blue at any time, without a link to the choice.
- We came here by taking things away, twice, on my notes. "Clean" was meant as well made, not as empty.

## What is asked

Do not correct this card again. Make **three clearly different, finished directions**, each good enough to ship, so that he can
choose. Not three shades of one. Look first at how the best chat and assistant products of today let a person answer a
question, and at the finest parts of AutoByteus itself (its message box, its New chat page), so that the card belongs there.

What each direction must have:

- The question is the clear first thing. The choices read as one group that belongs together and invites a click: hover, focus
  and picked states are clearly different, and picked is unmistakable without colour alone. Picking one or several looks different.
- Send has a place that belongs to the card, and shows whether there is something to send.
- Its own character within AutoByteus: colour, type, spacing and depth used on purpose. The amber hand, which he likes, may lead.
- The same family for all requests, so that he recognises "an agent needs me" at once: questions, files, an action.

Show each direction with: his example (one question, three long choices, nothing picked and one picked); his second example (one question in his own words, empty, focused and filled in); three short choices; two
questions, one with choices and one in his own words; six questions; several choices allowed; two files to review; an action
with Show and Done; all of it also on the phone.

Fixed is only the behavior in `requirements-doc.md`. Notes of revisions 1 and 2 about the card's look no longer bind you.

## Done when

One address shows the three directions side by side in the real chat, on the computer and on the phone, with pictures of each. Look at
them critically yourself first and drop what you would not defend; then tell me which one you would choose and why. I look at
them, and he chooses. No specification before that. Apply the hand's two changes of revision 3 meanwhile.
