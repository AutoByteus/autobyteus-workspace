# Mock Logic And Consistency Check — autobyteus-789 (design ticket lead-radar-chat-phone-789, round 2)

- Checked by: Solution Designer, 2026-12-12, on the founder's delegation: "send it back to solution designer to check the logic and consistency, if solution designer approves, then its automatic approval" (relayed by the Product UI/UX Designer, review-notes.md "Founder's approval route").
- Checked against: `requirements-doc.md` (SR-001 plus DEC-010..DEC-014), the Product Team's `review-notes.md` trace.
- Mocks checked:
  - Lead Radar: `http://127.0.0.1:4789/`, branch `design/lead-radar-chat-phone-789` at `0053fae`.
  - AutoByteus phone Configure: `http://127.0.0.1:3789/mobile`, branch `design/lead-radar-chat-phone-789` at `8d605a85`.
- What I exercised:
  - Lead Radar, phone width:
    - Tallyhook's chat: the first message, folded steps and the agent's summary.
    - "Find 5 more from the last month": the steps live, the round button turned into Stop, then a Show note.
    - Show: the new leads marked "New", merged into the agent's order with dates and FIT.
  - AutoByteus phone Configure for Lead Radar:
    - every kind is a row;
    - help text sits under its row;
    - "Sites to search · All 9";
    - long labels fit on one line;
    - keys are show-only.

## Result: Approved (counts as the founder's approval of the mock)

No visual change is required. The ui-ux-spec.md and the final screenshots must carry these points.

1. **Bottom sheet on the phone (UC-004): confirmed.** Recorded as DEC-010. The requirements now say so.
2. **First message = the user's search sentence: confirmed** (DEC-011). The chat shows the user's sentence, not the settings lines Lead Radar sends with it.
3. **What the framework chat panel needs: confirmed**, with these boundaries for the spec:
   - **Earlier messages:** the user's messages and the agent's replies come from the framework.
   - **"Agent busy":** comes from the framework.
   - **Activity steps:** come from the agent's tool calls. The plain-words text of a step (e.g. "Searching … for '…' (last month)") is supplied by the app for its own tools. The mock's step wording is illustrative: a real `posts` search covers all the chosen sites in one step, so the text names the query and the time window, not one site per step. Mark it illustrative in the spec.
   - **App notes with an action (Show):** belong to the app. The app adds them when its results change. The framework does not keep them in the conversation history.
4. **"New" / "Rewritten" marks for one day: confirmed** (DEC-012). **Revised 2026-12-12: dropped.** The founder asked whether the marks are needed. The chat note's Show already points at what changed, and a rewritten draft is visibly back to waiting for a decision. The build leaves out the "New" and "Rewritten · waiting for your decision" pills. The mock and the spec keep them as drawn; this record is the authority for the difference.
5. **Stop on the round button; typing turns it into Send; the message waits:** this is the founder's round-2 choice (DEC-013). It satisfies UC-008 and UC-009.
6. **1,000-character sentence limit: confirmed** (DEC-014).
7. **Phone Configure:** confirmed as drawn: every setting kind is a row that opens a sheet, help sits under the row, the multi-choice summary reads "6 of 9" or "All 9", Save shows only after a change, and a refusal shows at its setting. It meets REQ-013..REQ-017. The shared rows change phone New run's model settings too (UC-017). Accepted for consistency. **Clarified 2026-12-12 (SR-005):** the phone Run settings screen of an existing run shows the same component, so its model settings take the same rows (DC-P06 applies wherever the phone shows a model's settings). A live run's rows are shown disabled, as its inputs are today. No new visual rule; the validation adds Run settings screenshots (AC-015).

## To complete before the package returns (not changes, missing evidence)

- **Final screenshots of the states the round-2 notes list as unchecked:**
  - Lead Radar on a phone: Stop on the round button, and the chat error states (`tavily-refused`, `not-signed-in`).
  - AutoByteus: phone New run with the shared model-settings rows.
- **The search's status while the agent works from a chat message:** the spec says what the search's own status shows meanwhile (it shows the agent working, then returns to Done or Stopped). If the mock does not show this yet, add it.
