# UI consistency checklist: refused apps (autobyteus-816, SR-008g)

The founder (2026-12-13): "Afterwards, you will check the consistency again. The logical consistency … if everything is consistent, then it's approved automatically."

I check every refused card and phone row of the Product Team's reference against these rules. Approval is automatic only when every line passes.

1. **The card is a working card, greyed.** It has the same layout (tile, name, subtitle, divider, ⋯) and no text line in the body or the footer.
2. **The subtitle follows one rule for every card:** the bare version for apps from the list, "From a folder", "From a file", or nothing in a non-owner window.
3. **There is an info icon after every refused app's name,** and only there. Its sentence names the cause: older, newer, or damaged. Where the card has no button, the sentence adds why ("No new version yet.", "No longer listed.", "Only the node's owner can fix it."). The node's message appears for the owner only.
4. **The card has a button only when its click acts now for this viewer.** There are no disabled buttons. The button is exactly the working card's Update button (same classes), and Reinstall looks the same.
5. **Button text and action match:** "Update {version}" updates to that version. "Reinstall" reinstalls (list / file dialog / folder reload). "Update AutoByteus[ {minimum}+]" opens Settings → Updates.
6. **No sentence promises something that is not there.** An update button always carries a version, and no "update" wording appears without one.
7. **The ⋯ menu holds actions only** (Remove…), as on working cards; it is absent for non-owners.
8. **Busy and failure states look the same as on working cards.**
9. **A phone row shows the name plus the info sentence,** never an instruction the phone cannot carry out. It does not open the app.
10. **The same idea uses the same words on the whole page.** For example, "Needs AutoByteus {minimum}+" on the Available card goes with "Update AutoByteus {minimum}+" on a refused card. zh-CN exists for every string.
11. **Read aloud,** name → info → button makes sense for every card.
