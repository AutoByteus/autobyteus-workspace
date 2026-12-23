# Follow-ups — autobyteus-930

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, `investigation-notes.md` I-10 | The chat panel's input box is about twice as tall (90 px instead of 45 px) in an application whose page has no `box-sizing: border-box` rule: `.abc-input` in `agent-chat-styles.ts` does not set it itself | Rendered in Chromium, 390×844 | Older than this change. Lead Radar and the starter have the rule, so no current application of ours shows it | No | Let the chat panel set `box-sizing: border-box` for its own elements, so it looks the same in every application's page | |
