# Design review, round 2: App Builder page (autobyteus-1083)

- Reviewer: Solution Designer, 2027-01-01
- Reviewed: part 1 `d6e9cc19` (port 3083), part 2 `39e71687` (port 3084)
- How: clicked through in a separate Chrome at 1512x862, in English; the App
  Builder page also looked at in Chinese. Narrow windows were checked in round 1
  only and are checked again with the next revision.
- Result: the nine corrections of round 1 are in. Two small corrections remain.

## Checked

| Round 1 point | Result |
| --- | --- |
| 1 Open work continues in the conversation that handed it out | Workshop Bookings and Reading Group open their own conversation. Club Members has none, so a new one starts and goes on with Fees. |
| 2 No "Next" in the list | Gone; only Building, Stopped and Ready. |
| 3 Deleting says what stops | The dialog names the work; afterwards the app shows "Stopped: Questions for the evening". |
| 4 The opened app shows its parts | Family Kitchen shows recipes, week and shopping list; the starter is called an example. |
| 5 Open button at the first "your app is there" | There, and again at the end. The last one opens the app directly. |
| 6 Same state in menu and heading | Same in the journeys walked. |
| 7 Settings in the card's menu | First entry, leads to the settings page; no gear. |
| 8 Example with a missing model | Holiday Planner opens its settings with the reason. |
| 9 Package missing or older | Only "Build", with one sentence and the link. |

New chat with the App Builder shows the same conversation and the Open button.
No page errors in any journey.

## Corrections

1. **Your point a: the message field when the message goes into an existing
   conversation.** With Workshop Bookings in the field, the field still offers
   folder, approval and model, but the message goes into the earlier
   conversation, which keeps its own. Those choices would do nothing. Leave the
   three out in that case, as a conversation's own field does (microphone and
   send only). They come back when the app is removed from the field, and stay
   for an app whose message starts a new conversation (Family Recipes, Club
   Members).
2. **Part 2: one word for one act.** The card says "Open" and now opens the app;
   the settings page's button for the same act says "Enter". Call it "Open"
   there too, in both languages. This belongs to part 2 only: if the user
   decides against part 2, "Enter" stays.

## Answers to the other open points

- **b. Conversations started in New chat** follow the rules of Workspaces.
  Leave them as they are. One thing must hold: a wish on the App Builder page
  for an app whose open work was handed out in a New chat conversation opens
  that conversation. Write it in the spec; no extra example is needed.
- **c. The text for an app that can't run yet:** keep the product's own text.

## Round 3 (part 1 `dbba5655`, part 2 `e336bdad`)

- Both corrections of round 2 are right (checked with four apps in the field,
  the settings page, and 870x738, 1100x640 and 1512x862 in English).
- One fix asked, part 2 only: on the settings page of an app that can't open,
  the reason takes a line of its own; at 870x738 it shrank the name to "H…".
- To settle in the requirements: what the product says when an app's agent has
  no model. Its own text has one general reason ("its runtime can't be used"),
  which would not be true for a missing model.
- For the design: `readApplicationLaunchReadiness`
  (`autobyteus-web/utils/application/applicationLaunchReadiness.ts`, 781)
  already tells from the saved setup whether an app can be entered now.

## Round 4 (part 1 `dbba5655`, part 2 `934d881a`): passed

- The reason has a line of its own (870x738 and 1512x862, English). My review
  is finished; the design goes to the user for his approval.
- Model menu in a narrow window: a follow-up, FU-001 (`follow-ups.md`).

## The user's look, 2027-01-01

- He asked what the App Builder gets when an app is dragged: name and folder (DEC-006).
- He decided: the big words Build and Change go; a small line above the apps
  says "Choose an app to change it." (DEC-007). Sent to the Product Team.
- Open: his approval of the whole page, DEC-004 and the release.

## Round 5 (part 1 `5e2a0984`, part 2 `539d3c09`): passed

- The big words are gone; "Choose an app to change it." stands above the apps.
- While the right side is closed, "Change one of your apps" below the examples
  opens the list; choosing an app closes it and puts the app into the field
  (870x738, English). With another tab in front the link stays away: accepted.
- Waiting for the user: approval, DEC-004, release.

## The user's finding, 2027-01-01: the team under the conversation

- While the Software Engineering Team builds, it must stand under the App
  Builder's conversation in the left menu, as elsewhere in AutoByteus. The
  preview has no arrow and no team; my review missed it. Added as REQ-011 and
  sent to the Product Team. The product's own rows do it already
  (`RunListRow.vue`, `AgentRunTaskRows.vue`); the Agent Builder's rows
  (`BuilderWorkRows.vue`) unfold teams only, so this has to be built.

## The user's second decision on the text, 2027-01-01

- The line above the apps goes; the two words come back as Create and Continue
  (DEC-007). Also asked in this round: the tab Messages and the raised hand
  (REQ-012).
- He asks me to keep checking the logic and to send corrections until it passes.

## Round 6 (part 1 `5f755429`, part 2 `8d30c82e`)

- Right: team rows, member's question, answer, stop, go on, delete, whole
  build, New chat, 870x738; the text Create / Continue.
- Two changes asked: App Builder below Applications, both above Projects
  (DEC-008, the user's point); the tab is "Messages" and the conversation opens
  on Activity, as in the product since 565.

## Round 7 (part 1 `9895eff7`, part 2 `ca8d5829`): passed

- Menu order, the tab Messages, opening on Activity, Open from a card, a
  running app's row, the card's menu, 870x738 and 1100x640: right (English).
- The menu brings the open page's row and the first row below it into sight
  after a change of page (new behavior of the whole menu, for the requirements).
- Part 2 also calls the running app's "Configure" "Settings".
- Waiting for the user: approval, DEC-004, release.
