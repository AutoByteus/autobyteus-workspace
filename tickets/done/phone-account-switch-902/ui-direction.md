# UI direction for Accounts on the phone (autobyteus-902, SR-005)

By the Solution Designer, 2026-12-22, after the user's feedback on `9095bafe`: "the accounts are global, just like applications", and "you should design the UI because you understand the product. Then you can instruct the UI designer."

It replaces the message of SR-004 where they differ. What isn't named here stays as in `9095bafe`.

## The model

Accounts belong to the computer, as Applications do. So Accounts looks, opens and closes like Applications, from one place, and nothing about it depends on a chat.

## What changes

| # | Now | Should be | Why |
| --- | --- | --- | --- |
| 1 | A row in the node sheet and an entry in a chat's ⋮ | A button in the run list's top bar, between Applications and ⋮. Outline person-in-a-circle icon, drawn like the Applications icon; accessible name "Accounts". Not in the demo | Global, seen at once |
| 2 | Accounts in the chat's ⋮ | Removed | A chat's menu is for that chat |
| 3 | Row in the node sheet | Removed | One place. The sheet is about the connection |
| 4 | Three 48 px buttons would squeeze the node's name | The three icon buttons are 44 px wide without gaps, at every text size. The name takes the rest and is cut with "…". Show me 360 and 390 px, Standard and Largest | The name must stay readable |
| 5 | Tablet: ← in the pane | As Applications there: no ←, and the top bar's button is marked while the pane is open | Same thing, same behavior |
| 6 | Opened from a chat it scrolls to that chat's runtime | Removed, with its `runtime` key. Open Accounts on the signed-out card opens the plain screen; on a phone Back returns to the chat | Four runtimes fit on a screen; the screen is global |
| 7 | Question: "Every Claude Agent SDK agent on Embedded Node will use this account." + "3 are running now. Those at work stop and go on with your next message." | Title as now: "Switch Claude Agent SDK to alex@company.com?" Then one short sentence per line: "All its agents on Embedded Node will use it." / "3 running agents will stop. Send them a message to continue." One: "1 running agent will stop. Send it a message to continue." None running: no second line | Shorter, and more exact: a switch stops every running agent, idle ones too (#498 REQ-006) |
| 8 | Note after a switch: up to three sentences | "Agents use {who} from their next message." Only when it applies: the sentence about agents that could not be stopped; for Claude, the MCP sentence. Not again that agents were stopped | The question said it a moment ago |
| 9 | After a lost answer that turns out as switched: an extra sentence "If an agent was at work, …" | The same note as 8, nothing extra | The question said it before |

## What I checked and keep

- The node's name under the title: he pairs several computers, and a switch changes only this one.
- The refresh icon: it is the way on from "Couldn't check".
- Runtime names, emails, colours and Switch exactly as on the desktop page he approved.
- The closing line about signing in on the computer: the only hint when there is nothing to switch to.
- The usage-limit card has no way to the accounts (D-2). The way is Back, Accounts, switch, Back, open the chat, Continue.
- The question before every switch.

## Walk these before you send it

1. Open the app and find Accounts without being told where it is.
2. The run list at 360 px, Largest text, long node name.
3. A chat stopped at a limit: the whole way there and back.
4. Tablet: Applications, then Accounts, then a chat. Which button is marked each time?

## Change of 2026-12-22: one menu at the top right (SR-008)

The user: "the three dots currently only contains like the font, right? Do you think it's better to put like applications and accounts inside the three dots … and inside that menu we can open quite a many other things." The Solution Designer agrees and decides it so. It replaces the button beside Applications above; everything about the screen itself stays.

| Now | Should be | Why |
| --- | --- | --- |
| The bar has the node's name, Applications, Accounts and ⋮ | The node's name and ⋮ only | Two unlabelled icons fewer; the name gets its room back, also at Largest text |
| ⋮ holds only Text size | ⋮ is the phone's menu: **Applications**, **Accounts**, a line, then **Text size** as today | One place that can take more entries later |
| Icons without words | Each entry is a row with its icon and its name, at least 48 px high | Nobody has to guess what a person in a circle means |
| The tablet marks the button | The entry of the open screen is marked in the menu; the ⋮ button isn't marked | The screen's own title says where he is |
| ⋮ is named "On this phone" for a screen reader | "Menu" | It holds more than this phone's settings |

- A tap on an entry closes the menu and opens the screen. Back from the screen shows the run list with the menu closed.
- In the demo the menu has only Text size.
- While the node can't be reached, both entries stay; their screens say so.
- Open Accounts on the signed-out card stays. The limit card is unchanged.
- The header's changes made only for a third button go away (icon width, the picture's gap) unless the name needs them.
- The menu button shows three lines (`heroicons:bars-3`) instead of ⋮: the menu mostly holds places to go. The ⋮ inside a chat stays.
- Approved by the user, 2026-12-22, after trying it on his phone. His correction: the Accounts icon looks smaller than the Applications icon; it becomes about 24 px beside 20 px, both centred in slots of one width.
- The user's second correction, the same day: the three "A" of Text size look alike. They become 14, 20 and 28 px (were 16, 19, 22); what the steps do stays.
