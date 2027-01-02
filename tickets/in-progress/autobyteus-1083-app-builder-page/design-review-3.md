# Design review 3: the rows below App Builder (autobyteus-1083), 2027-01-02

Reviewed: `/Users/normy/autobyteus_org/autobyteus-web-design`, `personal` at `d89e77ed`. Everything else stays approved as it is.

## What the user found, in his words

1. "When I click the arrow ... it feels like there was one animation or something motion effect. The soft engineering jumps from very top then
   was really strange. I think earlier we removed this effect. ... It was because it was so distracting. ... how the workspace area on the
   workspace? I think we also can expand, you know, but we don't have that jump".
2. "normally when you click the row it will open, not just click the arrow."
3. The correction goes to the earlier Product Team; the implementation waits until the Solution Designer has verified the design.

## Point 1: rows drop in from the top

- **Cause (read in the code, not yet measured):** `AgentRunTaskRows` is a `TransitionGroup` named `tree-row`, and `treeRowLeave.css` gives it
  `.tree-row-move { transition: transform 200ms ease-out; }`. `AppBuilderWorkRows.vue` hides it with `v-show`. A hidden row has no position, so on
  unfolding Vue moves it from the top of the window to its place.
- **He removed this before:** autobyteus-390 (`tickets/done/run-expand-motion` in the workspace repository), for the run list: "i can accept some
  small moving, but not like dropping from the sky". The fix there is one rule in `components/runList/RunListPanel.vue`:
  `.run-list-scroll :deep(.tree-row-move) { transition: none; }`. The rows below the builder pages stand outside `.run-list-scroll`.
- **Wanted:** unfolding shows all rows at once in their final place, complete with the Task line; folding hides them at once; the rows
  below are at their new place at once. Nothing slides or drops, also when a row grows, comes or goes above another one. The arrow may still
  turn. The fade of a finished part's row stays (200 ms, as in the run list). The rows stay mounted while folded, as now.
- It holds for the rows below App Builder **and** Agent Builder (a team as the builder unfolds its members the same way). Workspaces and Projects stay as they are.

## Point 2: a click on the row unfolds it

- **Now:** the row only opens the conversation; only the arrow unfolds.
- **Wanted, as the run list does with a team's row:**

| Click on | Result |
| --- | --- |
| The row of a conversation that isn't open | It opens, and the rows below it unfold (they stay unfolded when they were) |
| The row while a team or member below it is open | The App Builder's conversation opens; the rows stay unfolded |
| The row of the conversation that is open itself | It folds or unfolds its rows. Without rows below: nothing changes |
| The arrow | Folds or unfolds only; it opens nothing |

- A conversation opened by a click before its team exists shows the team unfolded when it comes. Without such a click the rows are folded at
  first, as approved (after a reload, and while he starts a new conversation).
- Keyboard: Enter on the row does the same as the click. The row tells a screen reader what the arrow does today.
- It holds on a narrow window too: there the click opens the conversation and closes the menu, and the menu shows the rows unfolded when opened again.

## To check in the same round

- Walk every other click in these rows beside the run list (team row, member row, Task line, red square, raised hand, bin) and name any other
  difference, rather than leaving it for the user to find.
- Put both rules in words into the specification ("Conversations and team in the left menu"), so that the implementation reads them there.
- Prove point 1 by measuring: the positions of the rows in every frame after the click, not only a picture before and after.
