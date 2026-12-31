# Product design revision 2: two requests in a row, shown in the running page

- Package: autobyteus-1047, closed request card. Purpose: Result Correction, same scope.
- Returned package: branch `design/closed-request-card-1047`, commit `26d3a3a0`.
- From: Solution Designer. Requirements stay a draft until the user confirms the design.

## Why

The user asked on 2026-12-31: "Is there a situation where the large language model called the agent called the request
use action two times in a row", and then whether the UI covers it. The specification does (TR-003: the earlier request
becomes the card, the new one is the open form). No sample chat of the running page shows it: every sample request is
answered, or is the only one that waits. So he cannot try it, and nobody has seen it.

He added: "It's normal, for example, for solution designers, sometimes you issue multiple bash." Agents often make several
calls at the same moment, so treat this as a normal case, not as a rare one.

## What the running page must show

Nothing in the approved look changes. The page needs sample chats, on the phone and on the computer, in both languages:

1. **Two requests at the same moment, none answered.** One agent turn has two calls, the second directly below the first.
   They arrive almost together, so the first must not flash up as a form and then shrink. The first
   is the plain card, the second is the only open form. Use two different matters, for example questions and then a
   review of a link, so that it is plain which one is still open.
2. **The second arrives while the first is open.** He looks at the open form, has perhaps started to type in it, and the
   agent asks again. The first form becomes the plain card and the new form appears below it. What he sees must be calm:
   the page does not jump away from where he reads, and the new form is reachable.

For both: opening the first card shows what was asked. His answer, by the form or by the message box, belongs to the
second request only, and the first one stays a plain card with nothing added.

## What the design must answer

- What happens to text he had typed in the first form when a later request replaces it. Choose the simplest behaviour
  that does not confuse him, and state it in the specification.
- Whether the first card, never answered, is clear enough as the same plain card as any other. The user wants plain
  cards ("just like any other ones"), so do not add a label or line to it without a strong reason.

## Known behaviour that stays

An agent has at most one open request; a new one replaces it. The tool will also tell the agent that its earlier request
was replaced without an answer, so it can ask for it again after this answer. That note is not visible to the user. If you
see in the running page that one open form at a time is the wrong experience here, say so with your reason instead of
designing something else: it would change the agreed behaviour, and the user decides that.

## Expected back

The new commit, how to open both samples on http://192.0.2.1:4047/mobile and http://127.0.0.1:4047/workspace, and the
changed parts of the specification. Keep the server running. The Solution Designer tries it in the running page before
the user gets the link. The user has not confirmed the design yet, so do not integrate it.
