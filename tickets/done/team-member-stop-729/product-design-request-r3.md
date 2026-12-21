# Product design request, round 3: put the left side back (team-member-stop-729)

- From: Solution Designer, 2026-12-21, at the founder's request.
- Design ticket: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/` (final a2ce51a1).

## The founder's words

"Can we reverse the UI change for this workspace … I want the workspace separator still exist … because this ticket is about team members, but then we made tons of change regarding the workspace and left panel. I want that to return. Go back." And: "ask the product UI/UX designer … in the ticket UI, make it go back."

## What is wrong

The 729 preview and its desktop references show the left side of `runs-side-panel-775` (integrated at 391bddc0): an icon menu, a separate Workspaces panel, no slider. The app does not have it: 775 is not built or merged.

## What to do

1. Make the desktop left side of the design project match the app again, as at source `personal` 37759a4616: one left column with the menu on top, the runs / Workspaces list under it, and the draggable up/down slider (separator) between them. Take the look from `AppLeftPanel.vue`, `LeftSidebarStrip.vue`, `layouts/default.vue` and `useAppLeftPanelSectionResize` there, including the collapsed strip.
2. Undo only 775's left-side change, as new commits. Do not rewrite history. Keep everything later tickets added (729's Settings screens, 836, 853, 314, the Key Vault pages). Where a later change sits in the same files, keep it.
3. Keep 775's ticket folder, spec and references. Note in its `product-ticket.md` that its left side was taken out of the design project on 2026-12-21 at the founder's request, and the commit that did it. Whether 775 itself is dropped is the founder's open decision; do not decide it.
4. Retake 729's desktop references (VIS-001…VIS-023) on the restored left side, under the same names, and correct any text in its `ui-ux-spec.md` that describes the 775 left side (for example DC-08's "left runs panel" reason). The phone references do not change.
5. Update the running 729 preview (port 3729, shared at https://normys-macbook-pro.tail0347f8.ts.net:8449), so the founder can look at it. Leave the other shares alone.

## What must not change

The approved 729 behavior, texts and Settings screens (DC-01…DC-13). No other ticket's references need retaking; list the ones that still show the 775 left side.

## Done when

- The preview shows the old left column with a working slider, on `/workspace` and in a Team's Settings, and the collapsed strip works.
- The 23 desktop references are retaken and the spec agrees with them.
- You report back to the Solution Designer with the commit, what you restored, and anything that could not be put back cleanly. The founder looks at the preview before this counts as approved.
