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

## Result: reference `design/refused-app-look-816` @ 5ddcf8e4 (2026-12-13)

Checked: the live grid (VIS-002), the popovers VIS-023, 026 and 027, the phone VIS-021, and the designer's state list.

| Rule | Result |
| --- | --- |
| 1 Working card, greyed, no text lines | Pass |
| 2 One subtitle rule | Pass (Field Notes and Lab Console "From a folder", Weekly Digest "From a file", Quote Builder none) |
| 3 Info icon after every refused name; reason, plus why there is no button; node message owner-only | Pass (Draft Ledger "Made for an older AutoByteus. No new version yet."; Quote Builder "… Only the node's owner can fix it." with no message) |
| 4 A button only when it acts; no disabled buttons; the working card's button | Pass (Draft Ledger, Snippet Vault and Quote Builder have none) |
| 5 Text matches action | Pass (Update {version}; Reinstall; Update AutoByteus 1.5.17+ → Settings → Updates, VIS-025) |
| 6 No promise without substance | Pass |
| 7 ⋯ actions only, none for non-owners | Pass |
| 8 Busy and failure as on working cards | Pass |
| 9 Phone shows the info sentence | Pass |
| 10 Same idea, same words | **One fix:** the popover said "Needs AutoByteus 1.5.17 or newer." while the Available card and the button say "1.5.17+". The cause was my own spec. Corrected to "Needs AutoByteus 1.5.17+." (SR-008h); the designer changes the one string at integration |
| 11 Read aloud | Pass |

**Approved** (with the SR-008h string), under the founder's standing instruction "if everything is consistent, then it's approved automatically". The engineer's pause is cleared.

## SR-009a addition (2026-12-13)

- New surface text: the Available card reads "Made for an older AutoByteus", with no button, for a listed entry older than this node (REQ-019).
- Rule check:
  - It uses the same reason words as the refused card: pass.
  - No button is shown, because none would act: pass.
  - It is never paired with an "Update AutoByteus" or a minimum that points backwards: pass.
- Approved under the founder's standing word.
