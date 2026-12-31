# Product design revision 4: the recommended answer is already picked or filled in

- Package: autobyteus-1047, closed request card. Purpose: Result Correction, by the user on 2026-12-31.
- Returned package: branch `design/closed-request-card-1047`, commit `36b4e7f3`. Everything else in it passed my review.
- From: Solution Designer.

## Why

The user tried the running design and said: "for choices, it should pre-select for me ... for the recommended answer, it
should pre-fill for me ... Basically, to save ... some work". My brief had said that nothing is picked or filled in for him.
That was my decision; it no longer holds.

## What it must do (REQ-014, AC-014)

- **Choices:** when the form opens, the recommended choice is already picked. It keeps the mark "(recommended)".
- **No choices:** the recommended answer already stands in the field, as normal text he can change, not as gray hint text,
  which looks like an empty field. A long answer is fully visible.
- **He agrees:** he only presses Send. It is ready as soon as the required questions have an answer.
- **He disagrees:** he picks another choice, or replaces the text. Replacing the whole text must be easy, on the phone too.
- **He empties the field:** he can get the recommendation back, or leave the question empty if it is optional.
- **No `recommended`:** the question starts empty, as today.
- **It is his answer only after Send.** When he writes a chat message instead, recommendations he did not touch are not sent
  and do not stand under "You". When a new request replaces the form, they go away; only words he wrote or changed himself
  move to the message box.
- The half second in which a new form takes no tap matters more now, because Send is ready at once. Please keep it.
- With several picks (`multiple`), the one recommended choice is picked and he adds others.

How the field shows that its text is the agent's recommendation is your decision: quiet, and calm with six questions in one
form. The button under the field may no longer be needed.

## Also

- In the specification, please take out "It is the way he knows from other assistants": committed text may not refer to
  other products.

## Then

Commit, tell me the commit and the sample chats, and keep port 4047 running. I check it on the phone and the computer. My pass
is the user's approval; I then tell you to integrate.
