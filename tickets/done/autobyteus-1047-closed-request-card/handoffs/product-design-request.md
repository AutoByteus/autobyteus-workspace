# Product Design request: a finished `request_user_action`, and his answer under "You"

- Classification: `Product Design Requested`, purpose `New Request`
- Package: `autobyteus-1047-closed-request-card` (Task autobyteus-1047), SR-002, 2026-12-30. It changes two parts of your design for autobyteus-1016
- From: Solution Designer, Software Engineering Team. The user asked for this round: "I think you can delegate to the product team to work on the UI first."
- Your earlier work: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/request-user-action-1016/ui-ux-spec.md` (the closed line; his message), integrated as `e7851bae`

## The user's words, after using it on his phone (2026-12-30)

1. **The finished call** (screenshots 8, 9, 10): "when the tool is being called it's rendered. And then I simply answered ... And then the rendered form becomes like asking
   some questions, a very small gray thing. I think it's better to be rendered as the original tool call. You know. Just like other tool called."
2. **His own message** (screenshot 11): it begins with the agent's question in gray. "actually the question was not from me ... The question was actually from the agent itself."

3. **Said again after this brief was sent** (2026-12-30, passed on by message): "Because the request user action was issued is from the agent itself, so this call should still be shown in
   the agent side. And my answer will be basically show as my answer normally, just like normal, like others after I answer. Or if I didn't answer, I just return type in the agent
   input area, right? And then that special form will be shown as requested user action again. Just as a normal tool called instead of as a small gray stuff."

4. **And again** (2026-12-30, passed on by message): "initially it was displayed as a form, right? After I select and I click send, then it should return to the original. It will just show
   as original to call, just like how it was rendered normally. And the user's answer was rendered as a user's answer normally. Only initially ... was for user to easily see it. But after
   user answer, you do return to the normal way how it was displayed, like any other ones, right?" This settles the finished call: the plain one-line card. My proposal below, with the
   questions inside the card, is dropped; the question can stand in the short gray text that other cards have after the name.

So his direction is: the finished call is a tool call card like the others; the question belongs to the agent; under "You" is only what he answered. The open form is not
criticized and stays.

## What the design must answer

1. **The finished call in the chat**, among cards of other tools, on the phone and the computer: for questions (one; several; six long ones), for a file review, for "other" (Done).
   Where does he read what the agent asked, now that his message no longer carries it?
2. **His message**: one answer; several answers, so that he still knows which answer belongs to which question; a question he left out; "Looks good" or what to change; "Done"; and
   answers sent together with his own words from the message box.
3. **What a tap on the card opens.** On the computer a click opens the call in the Activity beside the chat. On the phone the cards have an arrow, but a tap does nothing, for any tool.
   The phone already has a details screen (name, state, arguments, result), reached from its Activity list; the wish is that the card opens it and Back returns to the same place in
   the chat. Does what he sees there tell him well enough what was asked?
4. The states: answered; closed because he wrote in the chat instead, or the agent asked something else; a call that failed.
5. The words, in English and Chinese.

## My proposal, only to show that it can work

`evidence/mock.html` in this ticket: the ordinary card with the question inside its box, numbers on questions and answers when there are several, "No answer" for one he left out. It
is not approved and not a limit: improve it or replace it.

## Facts and constraints

- His message can be shown in any form from the pairs of question and answer. It can name a question he left out.
- An agent can ask one to ten questions; a question can be several sentences long. Often the agent writes nothing beside the call.
- He likes few words, a clean look, and what the app already has. He refused a pale gray, small text here.
- Out of scope: the open form, the hands in the lists, other tools' cards beyond their tap on the phone.
- The screenshots show his private work: do not copy them into a repository.

## Expected back

A running address where he can try it on the computer and at phone size, screenshots of the states above, and the changed specification. I review it against the requirements first, then
he sees it. Please report to me by my run ID.
