# Product design request: switch provider accounts from the phone (autobyteus-902)

- Classification: `Product Design Requested`, purpose `New Request`
- Requested by: the user (Ryan), 2026-12-22, through the Solution Designer
- Solution revision: SR-001 (requirements Draft; they are approved together with this design)

## What The User Asked For

- The Task, in his name: "When away from the desktop with only a phone, especially after reaching a subscription limit, I want to manually select another account I already signed in on the desktop. This is account switching, not switching models or nodes."
- On the design: "I don't know how the UI will look like on the phone. … send a message to the product team again to work on it."

## The Experience To Design

He sees on his phone which account each of Claude, Codex, Grok and Antigravity uses on the paired node, and switches to another one he already signed in on the computer. He knows what the switch does before he presses it and what happened after it.

| Journey | Requirements |
| --- | --- |
| See the accounts and the one in use; one account only; none signed in; couldn't be checked | UC-001, 006, 007 |
| Switch: what changes, then switching, then done, with agents that were stopped, or could not be | UC-002 |
| A chat stopped at a usage limit: from the chat to the accounts, switch, back to the same chat, Continue | UC-004 |
| A chat stopped because the sign-in ended | UC-007 |
| A switch that is refused, fails, or whose answer is lost because the phone's connection dropped | UC-005 |
| Node not reachable; reopening after a switch on either device | UC-001, 008 |

## Questions The Design Must Answer

1. Where the accounts live on the phone, so that they are found in ordinary use and also quickly from a chat that stopped.
2. How the node, the provider and "every agent of this provider on this node" are clear without much text.
3. How he learns before the switch that agents at work are stopped. The desktop asks nothing before a switch; on the phone he often can't see those agents. Is a confirmation needed, always or only when agents run?
4. What the phone shows while the result is unknown, and after the node answers again.
5. How it says that signing in and adding accounts happen on the computer, without an offer that can't work.
6. The guidance on the shared limit card after he switched. Today it says "Switch the model, or continue later.", although Continue would now use the account he just chose. The signed-out card says "Agents now use {email}. Continue to use it." My view: the limit card should say the same once another account is in use. That names his own choice and proposes nothing. It would change the desktop's card too.
7. The signed-out card on the phone: "Sign in again, then continue." can't be done there.

## Fixed Constraints

- The rules, states and words of the desktop page (autobyteus-498) are decided: accounts by email, the organization only where two have the same email, no labels, no usage or plan, several Antigravity accounts only on macOS. A switch stops every running agent of that provider at once; chats go on with their next message.
- The usage-limit card offers no other account, and nothing suggests or performs a switch (the user's decision D-2). An always-present way to the accounts is fine; one that appears because a limit was reached is not.
- No sign-in, add, remove or sign-in-again on the phone. No credentials, no folder paths.
- The phone's own rules: 44 px targets, nothing scrolls sideways at 360 px, the three text sizes, Back walks the screens, tablets with two panes. No node address is shown.
- What the demo shows is your decision; it has no real accounts. Applications are left out there.
- English and zh-CN: the shared card and the desktop's account texts have both; many phone screens are English only today. Say which you follow.
- No artifact names another product or says that the design refers to one.

## What Is Known

| Element | Status |
| --- | --- |
| The node answers the list and the switch, also to a phone | Exists (E-02, E-04) |
| Number of agents of a provider running on the node, before the switch | Exists (`runningAgentCount`); it does not say how many are at work |
| After the switch: how many were stopped at work, how many could not be stopped | Exists |
| Reasons of a refusal: not signed in, couldn't be checked, busy with a sign-in or update, accounts can't be read | Exists |

## Context

- `requirements-doc.md`, `investigation-notes.md` beside this file.
- Desktop design: `tickets/done/runtime-accounts-redesign-498/ui-ux-spec.md` in your design repository.
- Phone today: `autobyteus-web/docs/remote_access.md` ("Mobile Shell and Desktop Boundary"), `autobyteus-web/components/mobile/` (`MobilePairedShell.vue`, `runList/`, `connection/MobileConnectionSheet.vue`, `runScreen/`), `autobyteus-web/components/conversation/segments/TurnFailureSegment.vue`, in the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-account-switch-902` (base `2adb47d78c`).
- The user likes very simple screens: plain names, few words, few steps.
- Who approves: the Solution Designer, by checking logic and consistency; he shows the result to the user before anything is built. Send questions and the result to him.
- Wanted back: a UI/UX specification with a runnable reference that he can open on his phone, covering the journeys and states above.
