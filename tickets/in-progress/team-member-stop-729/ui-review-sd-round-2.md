# Solution Designer UI review: team-member-stop-729, final package (round 2)

- Date: 2026-12-16. The founder asked for it ("review the product UI for consistency and correct logical flow"); the architecture re-review of SR-006 is paused until this passes.
- Reviewed: `ui-ux-spec.md` at design repository `personal` e068727a, and all 33 final references (VIS-001…020, VIS-101…113), against requirements-doc SR-005/006.
- Result: **changes needed** (UIR-01…UIR-05). Sent to the Product UI/UX designer.

## What holds

- **The stop follows the view.** "Stop researcher" appears in the member view and "Stop Product Review Team" in the Team view. The Team stop is shown while the Team runs, even when every member is stopped (VIS-111).
- **Stopping and failure states.** "Stopping…" and the failed-stop note behave correctly on the desktop and the phone.
- **A member changed alone while the Team runs.** It is saved alone, the started-again lock keeps the edit, and the "Saved. …" texts show.
- **The confirmation.** It has two lists in the agreed order, and "…, except reviewer" works. After a refused save the updated working list shows (VIS-108). After a confirmed change only the working member is stopped and the Team stays Running (VIS-011).
- **Team stop.** Stopping the Team turns every dot grey and removes the stop (VIS-013, VIS-110).
- **Model menu.** It opens runtimes in place (VIS-017/018).
- **Chinese texts.** They are present.

## Findings

| ID | Severity | What is inconsistent or illogical | Evidence | Requested change | Protects |
| --- | --- | --- | --- | --- | --- |
| UIR-01 | Must | A setting is written three different ways. The member lines in the Team view, both current and preview, show "<model> · <runtime>" with no thinking level and no options. The confirmation shows "· Thinking: High". The lead drops "Fast" although Fast was set. As a result, a Team change that only changes thinking or options shows no preview at all, and a member that will change can look unchanged | VIS-007/105: writer and code_reviewer lines have no "Thinking: High"; VIS-009/107 show it. VIS-008 sets Fast, but neither VIS-009's lead nor the preview shows it. VIS-106: code_reviewer's blue preview "mock/reasoning-prototype · AutoByteus" reads the same as its current setting, yet it changes from Thinking High to off | Use one setting text everywhere a setting is shown (member line, preview, lead, "Will lose their own setting"), following the spec's own rule: "<model> · <runtime>", then "Thinking: <level>" when on, then the options that are set (for example "Fast"). Desktop lines may keep the grey "· Ask first" after it | REQ-014 (the preview must show each member's resulting setting); REQ-011; decision 1 |
| UIR-02 | Must | The Reset references show a different case from the one specified. VIS-019→020 resets an unsaved edit back to the saved value, so no Save bar appears. TR-013 and AC-024 describe resetting a saved own setting, which must leave an unsaved edit with the Save bar | VIS-019, VIS-020; TR-013 "Edited (Save bar)" | Add a reference for a saved own setting: writer (Customized) → Reset → the Team's setting, with the Save bar "Unsaved changes · writer uses them from its next message". In TR-013, state both cases: resetting a saved own setting gives an edit; resetting an unsaved edit gives no change | REQ-016, AC-024 |
| UIR-03 | Should | On the desktop an idle member reads "Running", while the phone says "Idle" (and the spec's text table lists Idle). A person sees "Running" on writer, yet writer is not listed under "Working now, will be stopped", which looks contradictory | VIS-001 (badge Running/Stopped only); VIS-101 "Idle · in Software Engineering Team"; spec text table "Running / Idle / Stopped / Stopping…" | On the desktop member header, use the same words as the phone: "Idle" for an idle member (with the green dot colour), "Running" only while it works. Add one desktop reference of an idle member's view. The Team badge stays "Running" | REQ-011 (who counts as working); consistency between desktop and phone (DEC-003) |
| UIR-04 | Should | The source labels differ between a Team you started and a Team copy, although one rule now applies to both. Copy members show "Team default"; started-Team members show nothing. In the copy member card (VIS-014), "Team default" is a loose line between Tool approval and the lock note | VIS-007 vs VIS-015; VIS-001 vs VIS-014 | Use one presentation for both kinds of Team. I recommend: a member that follows the Team shows no source label, and only an own setting shows "Customized". Remove the loose "Team default" line from the copy member card | REQ-009 (one rule for both kinds of Team) |
| UIR-05 | Minor | In the started-again state the Save bar says "researcher uses them from its next message", but Save is off and the next message has already started researcher on its old setting | VIS-006 | While Save is off because the member started again, the bar shows only "Unsaved changes" (the amber line already says what to do). Give the text in English and Chinese | AC-025 |

## Not raised (pre-existing or outside scope)

- The phone's Effort row is shown while Thinking is off. This is the product's existing rows.
- "Fast mode" is untranslated in Chinese. This is a product label, illustrative in the spec.
- The panel title is kept on purpose.

## Round 2 result (2026-12-16)

The Product designer's round 2 is design repo `personal` 184c5aab (DC-10…DC-13; new references VIS-021, VIS-022, VIS-023). I checked VIS-001, 006, 007, 008, 009, 014, 015, 021, 022, 023, 105 and 106.

- UIR-01 resolved (DC-10): one setting text in every place.
- UIR-02 resolved (DC-09): Reset shows both cases (VIS-019/020 and VIS-022/023).
- UIR-03 resolved (DC-11): Idle on the desktop. A working member's "Running" badge is blue, matching the dots; accepted.
- UIR-04 resolved (DC-12): one source presentation.
- UIR-05 resolved (DC-13).
- The Fast chip in VIS-008 is off, so the lead is correct.

**Approved.** The designer was asked to mark the spec Approved and move the ticket back to `tickets/done/`. Then the requirements and design are updated, and the architecture re-review resumes.
