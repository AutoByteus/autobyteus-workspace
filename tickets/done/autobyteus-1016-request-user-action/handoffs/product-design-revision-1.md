# Product design revision 1: the waiting agent's row says it in words

- Package: `autobyteus-1016-request-user-action`; continues the design at `design/request-user-action-1016`, revision 4aa280c2
- Purpose: a change the user asked for. Nothing else in the design is approved or rejected yet; he has not commented on the cards.
- From: Solution Designer, 2026-12-30

## The user's words

"when a certain agent is requesting the user ... on that agent itself, we might need to show, for example, needs user ...
Currently it's only show the agent status on the left. What I'm talking about, the left side ... like the agent run, you know."

## What the design shows today

In the list on the left, the row of a waiting agent has its status dot, its title and a small hand. The words
"Waiting for you" are only in the heading of the chat, and in the hand's tooltip.

## What is asked

1. The row of the agent that waits says so in words, readable without pointing at it: something like "Needs you".
   A run's row, a Team's or Org's member, and an agent another one delegated to, on the computer and the phone.
2. The rows above it (folder, group, Team, the agent that delegated) are not named by him; the Solution Designer's
   suggestion is that they keep the hand alone, so that the words are on one row only and lead to the right agent.
3. The same words wherever the state is written (row, chat heading, tooltip, screen reader), in English and Chinese.

Open for you: where the words stand in the narrow row (for example in the place of the time), how a long title gives way,
whether the hand stays beside the words, and whether the status dot still helps there.

## Done when

The runnable design shows it at http://127.0.0.1:4016/workspace and `/mobile`, with long titles, a narrow list and several
waiting agents. Report the revision to the Solution Designer, who looks at it and shows it to the user. The specification
and the final screens still wait for his word.
