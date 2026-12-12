# Product Design Request — autobyteus-789 (Lead Radar: chat with the agent, free sentence, ranking with dates, phone settings screen)

- Purpose: `New Request`
- From: Solution Designer, Software Engineering Team (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), on the founder's direction in Task `autobyteus-789`
- Date: 2026-12-12
- Requirements (Draft, founder decisions recorded): `requirements-doc.md` in this folder
- Evidence: `investigation-notes.md` in this folder; the founder's phone screenshot `evidence/founder-phone-configure-4.jpg`

## The founder's requested outcome, in his words

- Process (Task, voice): "I guess it needs a UI designer, a product team to work on the UI first … After software engineering agent team work on finishing the investigation, then … ask for the solution designer to send to product UI to design the UI." Wanted: **one mock of the whole page** (the chat, the free sentence, the order, the cleaned-up settings, desktop and phone). He approves the mock before any build.
- Chat: "a better user experience is that the user can also open the assistant … the bot … inside the application, when they click it they can talk to it … the user maybe wants to ask an additional question, then the agent continues, updates the results, and a refresh on the new result." And: "it's actually quite universal, like currently a lot of AI applications, they want to … bring up the chat interface for the agent itself, so can talk to it." And: "so that … any user in the future … can … easily build … a vertical AI application, like our current one."
- Free sentence: "My own words means I want to put … a sentence which you possibly include the website itself. Because eventually … this was sent to the agent".
- Order and age: "it's better to be ordered by time … it doesn't make sense that you give like a poster from two years ago"; "posts older than 12 months never show up. And even six months … is already pretty old"; "the AI decides … newest plus best fit rank is higher … the agent is pretty smart. They can do ranking by themselves … it's just the pure text instructions"; "our applications basically trigger the agent and … display the agent's results."
- Phone settings: "on the phone I see this UI … with the option of not showing nice." (screenshot attached)

## Surfaces in question

1. **Lead Radar's page** (the application's own UI, desktop and phone). Source: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app/src/frontend/` (`index.html`, `styles.css`, `lead-radar-renderer.ts`, `results-renderer.ts`); public repository `AutoByteus/autobyteus-lead-radar`, version 1.1.0. Today: a hero with one search box ("cal.com, or a product name") and Find leads; a settings line; a Searches history on the left; the search's detail on the right (progress, profile, leads with score, kind, quote, date text, drafts with approve/reject/edit, companies). On a phone it is shown full screen inside the AutoByteus phone app's Applications page.
2. **The chat with the agent** — a new piece. It will be built as a ready-made chat panel in the AutoByteus application framework (any app can drop it in), and Lead Radar is its first user. So its look has to sit well inside Lead Radar and inside other apps (it takes the host app's look, not its own brand).
3. **AutoByteus's phone Configure screen** for an application (⋮ → Configure, autobyteus-781). The founder's screenshot is this screen, not Lead Radar's page. Source: `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-web/components/mobile/applications/MobileApplicationConfigure.vue`, `MobileApplicationSettingRow.vue`; agent rows from `components/mobile/newRun/MobileRuntimeModelRows.vue` (shared with the phone's New run). Desktop counterpart: `autobyteus-web/components/applications/setup/ApplicationConfigurationFieldInput.vue`. The fix applies to every application's Configure, not only Lead Radar's.

## Use cases, requirements and acceptance criteria in question

- UC-001 / REQ-001, REQ-002 / AC-001 — the free sentence in the one search box.
- UC-002, UC-003, UC-012 / REQ-003..REQ-005, REQ-011 / AC-002..AC-004 — the agent's ranking with dates and scores.
- UC-004..UC-011 / REQ-006..REQ-010 / AC-005..AC-011 — the chat.
- UC-015 / REQ-018..REQ-020 / AC-014 — the chat as a reusable framework panel.
- UC-014 / REQ-013..REQ-017 / AC-013 — phone Configure.

## Decisions already settled (do not reopen)

- DEC-001 (founder): framework improvements are in this ticket.
- DEC-002 (founder): **one search box** that takes a free sentence, which may include the website or product name. The whole sentence goes to the agent.
- DEC-003 (founder): **the agent ranks** the leads (newer and better fit higher); the page lists them in the agent's order and shows each lead's date and fit score. **No order switch**; another order is asked in the chat.
- DEC-004 (founder): posts older than 12 months never show up; the agent ranks posts older than about 6 months lower. A lead with no known date shows "date unknown".
- DEC-005: one chat per search (the agent of that search, with its results as context).
- DEC-006: the chat does not start a search for another target; the search box does.
- DEC-007: a draft the agent rewrites at the user's request goes back to "waiting for your decision".
- Phone Configure: every problem found is fixed; the founder did not single one out.

## Critical journeys and states the mock must cover

Lead Radar (desktop and phone):
- Start: the one box with a short target, a long sentence with a website in it, a sentence without a website; Find leads.
- A running search with the chat open: the agent's activity ("Searching Reddit for …"), leads appearing.
- A finished search: leads in the agent's order, each with date (or "date unknown") and score; drafts.
- The chat: closed (how it is opened), empty, the user's message, the agent replying as it writes, the agent working (activity lines) while results update beside it, waiting until the agent finishes, Stop, an error with its reason (e.g. Tavily key refused, runtime not signed in), a long conversation, reopening later with the earlier messages shown.
- Phone: the chat with the keyboard open; how the chat and the results share the small screen.
- Asking for more ("find 5 more from the last month"), asking to rewrite a draft, asking a question, asking for another order: the list updates.

Phone Configure (390 px wide, iOS and Android):
- Agent rows (Runtime, Model, the model's settings such as Reasoning Effort and Fast mode, Folder) and the app's settings in one consistent row style.
- Field kinds: text (empty and filled), number, choice, multi-choice (Lead Radar's 9 sites), key (Saved / Not set, changed on the computer), each with its help text (the desktop shows it).
- Long labels ("Your name in the disclosure line", "Maximum leads per search").
- Save: nothing changed, changed, saving, refused with the node's reason at the field.
- What is wrong today (from the screenshot and code): labels squeezed into a 96-px column (2–3 lines); Draft tone drawn as a native box wider than the rows above, with a thick blue outline when focused; Sites to search as a native multi-select list 44 px high that shows only two of nine sites on a grey block; the empty name field's hint "Enter" in link blue; no help text; Save pale only because nothing changed.

## Feasibility status (so nothing visible rests on an unproven claim)

- Chat replies streamed into the page, sending messages, continuing after the agent finished: feasible on today's framework (investigation notes, FG-2 for ended conversations is planned framework work).
- Earlier messages when reopening (FG-1) and the agent's activity lines (FG-3): not offered by the framework today; this ticket adds them (in scope, DEC-001). Design them.
- Dates: the search service can report a post's date (Tavily, beta); **how many posts come with a date is not measured yet** (U-001). Design "date unknown" as a normal, frequent state, not a rare error.
- Phone Configure: no technical uncertainty.

## Constraints and non-goals

- Lead Radar never posts or sends anything; the user approves drafts.
- Lead Radar runs on the user's own runtime and model (product strategy); nothing in the design hides or narrows that choice.
- The phone apps show the node's pages: no native-app change.
- Keys stay "show only" on the phone (781 DEC-017).
- Not in scope: AutoByteus's normal chat view for app runs; voice or images in the chat; changing settings from the chat; the desktop Configure screen.

## Expected output

- One mock of the whole Lead Radar page with the chat (desktop and phone) and the phone Configure screen, reviewed and approved by the founder (he reads English; he talks by voice, so ask back in one short plain question when a sentence has two readings; plain words, no jargon).
- The approved UI/UX specification, its reference screenshots and runnable reference, returned to the Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`) with the founder's approval reference.
- Machine: the Mac is busy; one heavy run at a time, none above load 20, no wait loops (AutoByteus TESTING.md "Machine load"). Do not touch the founder's running node or his installed Lead Radar.
