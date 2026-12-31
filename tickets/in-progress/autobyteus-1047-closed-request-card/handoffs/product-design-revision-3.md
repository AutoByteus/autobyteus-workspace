# Product design revision 3: the choice the agent recommends

- Package: autobyteus-1047, closed request card. Purpose: Result Correction, added by the user on 2026-12-31.
- Returned package: branch `design/closed-request-card-1047`, commit `2db41cb2`. Two requests in a row passed my review.
- From: Solution Designer. The user has not confirmed the design yet, so do not integrate it.

## Why

The user, on a form with two choices ("Yes, restart it and start", "Not now, just keep the ticket"): "when we need a user
to choose, right, it should give recommendations. For example, what is recommended?"

## What it must show

A question with choices can carry `recommended`, word for word one of its choices (REQ-014).

- The form marks that choice as recommended, in English and Chinese, on the phone and the computer. Quiet, and still clear
  at a glance; it must not look as if the choice were already picked.
- Nothing is picked for him.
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

The new commit, which sample chats show it (one with a single question, one with several), and the changed parts of the
specification. Keep port 4047 running. I try it before the user gets the link.
