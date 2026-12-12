# Lead Radar page render check (implementation self-check)

- Date: 2026-12-12. Load at the start: about 21 (one light run: esbuild and a static file server).
- What ran: Lead Radar's real `src/frontend/app.ts`, renderers, styles and `index.html`, with the real chat panel
  (`@autobyteus/application-frontend-sdk/agent-chat`, from the locally packed 0.2.0 tarball). Only `startApplication`
  was replaced (`fake-sdk.ts`): a fake backend and a fake agent conversation that scripts one chat turn (a posts search
  with `timeRange: month`, `submit_leads` +2, `rewrite_drafts` 1, a streamed reply).
- How: `node build.mjs <lead-radar checkout>` → `out/`; served at 127.0.0.1 and opened in the agent browser tab, desktop
  width (about 1280 px) and two 390 px iframes (`phone.html`). Interaction was driven by clicks and key events; the
  states were read from the DOM. The screenshots lag the DOM by a few seconds, so the DOM reads are the record.
- Not what this proves: the host bootstrap, the real backend, the node's conversation routes, the Studio iframe. Those
  are the browser suite's (`tests/e2e/lead-radar.ui.e2e.test.ts`), which needs a built node, Nuxt and Chromium (heavy;
  not run: load above 20).

| State | Seen | Evidence |
| --- | --- | --- |
| Done search, desktop | Title = product name; "You asked: “…”" in full; ages "3 days ago", "12 days ago", "5 weeks ago", "Date unknown" (grey, no icon), "7 months ago" (amber); FIT caption; "5 found · in the agent's order"; chat button | `desktop-done-full.png` |
| Chat open, desktop | Docked right below the top bar, page re-centred beside it; Lead Radar's colours; first message is only the sentence (prefix and settings lines dropped); "5 steps" folded | `desktop-chat-docked.png` |
| Chat message sent | Search pill and list pill "Working", "took …" hidden; panel "Working" pill; step "Searching posts for “late invoice freelancer” (last month)"; round button is Stop | `desktop-chat-working.png` |
| Changes noted | "2 new leads added" and "1 draft rewritten · waiting for your decision again", each with Show; list went to 7 leads; pills back to Done at the turn end | DOM read |
| Show | Scrolls to the first new lead (`data-lead-id` lead-6, "Designer here: agency hasn't paid in 2 months") and adds `flash` | DOM read |
| Defect found and fixed | A note that arrived while the reply streamed cut the reply in two ("I " / note / "added 2 posts …"). Fixed in the panel model (`agent-chat-model.ts`: a delta continues the streaming reply past local notes); unit test added; after the fix the reply streams whole with the notes after it | `desktop-note-split-before-fix.png`, DOM read after the fix |
| Phone, 390 px | Chat is a bottom sheet with its handle, size and close buttons; the page stays in view above | `phone-sheet-and-stopped-list.png` |
| Stopped first search | List pill "Stopped" (amber); detail pill "Stopped", no failure alert; leads card "Stopped before any leads were found. Ask the agent in the chat to go on." with the queries and Run again | `phone-sheet-and-stopped-list.png` (list), DOM read (detail) |
| Request box | 1,040 characters: the box stops at 122 px (four lines) and scrolls; the count reads "1,040 / 1,000" in the over-limit style | DOM read |
