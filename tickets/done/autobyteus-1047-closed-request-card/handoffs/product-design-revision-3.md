# Product design revision 3: the answer the agent recommends

- Package: autobyteus-1047, closed request card. Purpose: Result Correction, added by the user on 2026-12-31.
- Returned package: branch `design/closed-request-card-1047`, commit `2db41cb2`. Two requests in a row passed my review.
- From: Solution Designer. The user has not confirmed the design yet, so do not integrate it.

## Why

The user, on a form with two choices ("Yes, restart it and start", "Not now, just keep the ticket"): "when we need a user
to choose, right, it should give recommendations. For example, what is recommended?"

He widened it the same day: "if you ask a user a certain question, it should give recommended answer ... if it has multiple
choices asked the user to select, it should also give a recommended answer."

## What it must show

Agents give `recommended`, the answer they advise, with almost every question (REQ-014): "every question, whenever it's
asking a question, it should give recommended answers." Only what he alone can know, such as his phone number, comes without.
So a form with several questions usually has one in each. It must stay calm and not become a row of labels.

**A question without choices:** the recommended answer stands at the field. One tap puts it into the field, where he can
still change it. It must not look as if it were already his answer. It can be a word, or a sentence or two.

**A question with choices:** `recommended` is one of them, word for word.

- The form marks that choice as recommended, in English and Chinese, on the phone and the computer. Quiet, and still clear
  at a glance; it must not look as if the choice were already picked.
- Nothing is picked or filled in for him.
- It also works for long choices that wrap, with several picks (`multiple`), with several questions in one form, and at the
  largest text size. A screen reader says it with the choice.
- The opened card shows the mark too. The one-line card does not. Under "You" stands only the choice, without the mark.
- A question without `recommended` looks as today.

## My answers to your open points

1. An answer on its way while a second request arrives: it closes the second request, as today. That is a fraction of a
   second, the agent gets the answer with its question, and it can ask again. Please take the sentence that the second form
   stays open out of the specification.
2. How far apart real calls of one turn arrive is measured in the live check. The half second stays.
3. Words in a form are not kept over a reload, as today. The Windows case is checked in the architecture.

## Expected back

The new commit, which sample chats show it (a question with choices, one without, and a form with several), and the changed parts of the
specification. Keep port 4047 running. I try it before the user gets the link.
