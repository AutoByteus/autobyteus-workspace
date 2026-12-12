# Requirements Document — autobyteus-789

## Document Status

- Status: `Approved` (DEC-009, a Tavily key for tests, stays open as a validation-evidence matter; it changes no intended behavior)
- Current solution revision ID: `SR-009` (DEC-017 confirmed by the founder: a continued conversation follows the agent's latest instructions). Earlier: `SR-005` (SR-003: DEC-012 revised, no "New"/"Rewritten" marks; SR-005: UC-017 names the phone Run settings screen, which shows the same shared rows, and AC-011 also checks the restored 1.1.0 agent's instructions and tools. Both are clarifications within the approved direction; no intended behavior changed)
- Package identifier: `autobyteus-789-lead-radar-chat-order-phone`
- Request / ticket: Project Task `autobyteus-789` (with 807 and 809 merged in)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's word
- Requirements owner: Solution Designer (Software Engineering Team `software_engineering_team_68f812f8726d47838c4a1c11acdb6948`)
- Date: 2026-12-12
- Approved by and reference: the founder's own decisions DEC-001..DEC-004 and DEC-013 (this conversation, 2026-12-12); the mock approved by the Solution Designer on his delegation ("if solution designer approves, then its automatic approval", `mock-consistency-check.md`); the remaining decisions (DEC-005..DEC-008, DEC-010..DEC-012, DEC-014) by the Solution Designer within his direction, the founder informed in this conversation 2026-12-12
- Exact approved requirements baseline / solution revision: this document at SR-002 (UC-001..UC-017, REQ-001..REQ-022, AC-001..AC-015, DEC-001..DEC-017)
- Behavior-defining supplements: Lead Radar UI/UX spec `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (design repo `/Users/normy/autobyteus_org/lead-radar-design` main `f9ebb80`, record `2195152`) and AutoByteus phone UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (design repo `/Users/normy/autobyteus_org/autobyteus-web-design` personal `ecff7f53`, record `6d5de884`), both approved 2026-12-12 via `mock-consistency-check.md`

## Problem And Desired Outcome

- Problem: (1) In Lead Radar the agent works in the background and the user cannot talk to it: no way to add his own words, ask a question or ask for more after the results arrive. (2) Leads are ordered by fit score, and an old post (about two years) reached the list; dates are only what the model wrote. (3) The phone's settings screen for an application looks broken (squeezed labels, a box drawn past the edge, a grey block hiding seven of nine sites, a blue "Enter" that looks like a link, a pale Save). (4) The framework gives app developers no ready-made way to put a chat with their agent into an app.
- Affected: Lead Radar users (desktop and phone), the Lead Finder agent, AutoByteus application developers, every application's Configure screen on the phone.
- Desired outcome: the user can type his own words with a search, open a chat with the search's agent at any time, ask questions or ask for more, and see the results update; leads come newest first with real dates and no stale posts; the phone settings screen is clean and usable; any app developer can add the same chat with a few lines.
- Observable success: the founder, on his desktop and phone, chats with Lead Radar's agent about a search, sees new or changed leads appear without reloading, sees leads newest first with dates, and finds the phone Configure screen clean; a sample app adds the chat panel with the SDK alone.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Founder as Lead Radar user | Steer and question the agent; recent leads | Chat, free words, newest first, clean phone screen | Nothing posted; runs on his own runtime and Tavily key |
| Lead Finder agent | Do the work the user asks | Receives the user's words and follow-ups; delivers through tools | Tools keep the source and quote rules |
| Application developer | Build a vertical AI app with a chat | A ready-made chat panel and the conversation's history from the framework | Only published SDK packages |
| AutoByteus node owner | Configure an app on the phone | Every field type drawn cleanly, as on the desktop | Keys still changed on the computer (781 DEC-017) |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | User starts a search by typing a free sentence in the search box (it may include the website or product name) | Types the sentence (DEC-002: one box), Find leads → the agent gets the words as the user's own instructions and follows them within its rules | Too long: the limit is named; no target recognizable: as today's empty-target refusal | Changed | Target only, ≤ 300 chars, no words field (`search-launch-service.ts`) | As stated | Supported Normal (Task §2, C-1) |
| UC-002 | User | User opens a search's results | Leads listed in the agent's ranking (newer and better fit higher, DEC-003); each shows its date (or "date unknown") and its fit score | — | Changed | `ORDER BY score DESC, position`; date = model text (`lead-repository.ts`) | As stated | Supported Normal (Task §2, DEC-003) |
| UC-003 | System | The agent searches for posts | The agent sees each post's source date and delivers only posts at most 12 months old, ranking older than about 6 months lower (DEC-004) | — | Changed | Tavily `time_range: year`, no date given to the agent; a ~2-year-old post reached the list | As stated | Supported Normal (Task §2, DEC-004) |
| UC-004 | User | User opens the chat on a search (running or finished) | A chat panel opens beside the results: docked on the right on a desktop; on a phone a bottom sheet (half height, full height while typing, a thin bar after Show so the results stay visible) (DEC-010) showing the conversation so far with this search's agent | Agent cannot be reached: the reason and Try again | New | No current supported behavior (run ends at the search's end) | As stated | Supported Normal (founder, Task, C-1) |
| UC-005 | User | User asks a question in the chat | The agent answers in words in the chat, as it writes | Runtime refuses (not signed in, model gone): the node's reason in the chat | New | No current supported behavior | As stated | Supported Normal |
| UC-006 | User | User asks for more or different leads (e.g. "find 5 more from the last month", "focus on agencies") | The agent searches again; while it works the chat shows what it is doing; new leads appear in the list without reloading; existing leads and the user's draft edits and decisions stay | Tavily key refused / no credits: the reason in the chat, existing results unchanged | New | No current supported behavior | As stated | Supported Normal (founder: "the agent continues … updates the results … refresh on the new result") |
| UC-007 | User | User asks to change a draft (tone, shorter, another angle) | The agent rewrites that draft; the draft updates in the list; its approve/reject decision resets to pending for a new text (DEC-007) | Draft not found: the agent says so | New | No current supported behavior | As stated | Supported Normal |
| UC-008 | User | User sends a message while the agent is still working (first search or a follow-up) | The message is taken and the agent takes it into account; the chat shows it is waiting | — | New | No current supported behavior | As stated | Supported Normal (his "pay attention to…" during work) |
| UC-009 | User | User stops the agent's current work from the chat or the search | Work stops; results so far stay; the chat stays usable for the next message | — | Changed | Stop fails the search and ends the run | As stated | Supported Normal |
| UC-010 | User | User comes back later (page closed, app reloaded, AutoByteus restarted) and opens the chat | The earlier conversation is shown; a new message continues the same conversation with its context | — | New | No current supported behavior | As stated | Supported Normal |
| UC-011 | User | User opens the chat on a search made before this version (its conversation ended) | The chat works; the agent knows the search's target, profile and results | — | New | Runs of 1.1.0 searches are terminated | As stated | Supported Explicit Edge (data continuity: his existing searches) |
| UC-012 | User | User asks in the chat for another order | The agent re-ranks; the list updates live | — | New | No current supported behavior | As stated | Supported Normal (DEC-003) |
| UC-013 | User | User deletes a search | The search, its leads, drafts, its conversation and runs are deleted | As today (refused run delete leaves the search) | Changed | Deletes the one run and rows | As stated, with every run of the search | Supported Normal (autobyteus-80) |
| UC-014 | User | Node owner opens ⋮ → Configure for an application on the phone | Every setting is a clean row: readable labels, the field's help text, choices in the phone's choice sheet, a multi-choice showing every option with its state, a text field that looks like a field, a clear Save state | Save refused: the node's reason at the field (as 781) | Changed | See investigation notes Runtime findings (a)–(f) | As stated, per the approved mock | Supported Normal (781 UC-012; founder's screenshot) |
| UC-015 | Contract | An application developer adds a chat with the app's agent to the app's page | With the frontend SDK: one call puts a ready-made chat panel for a given agent conversation into an element; it shows earlier messages, streams the agent's reply, shows the agent's activity, sends messages, works on a phone; the backend SDK lets the app keep or reopen the conversation | Conversation not the app's: refused as today | New | Only by hand (Socratic ≈330-line session and own message table) | As stated | Supported Normal (founder C-1, C-2: framework for any app) |
| UC-016 | User | Lead Radar on the desktop and the phone: search, progress, results, drafts, Stop, Delete, Configure on the desktop | Same as current except the changes above | — | Passing through | autobyteus-36, -77, -80 | Same as current | Supported Normal |
| UC-017 | User | Phone New run's model settings rows, and the phone Run settings screen of an existing run, which shows the same rows (the same component as Configure's Reasoning Effort / Fast mode) | Changed only so far as the approved Configure design changes the shared rows (DC-P06); New run and Run settings stay consistent with Configure. Run settings keeps its rules: a live run's rows are shown disabled (Stop first), and the run's saved settings are shown and saved as today | A live run: rows disabled; the node's refusal shown as today | Passing through (shared component) | `MobileRuntimeModelRows.vue` → `ModelConfigSection`; used by New run (`MobileRunSetup.vue`) and Run settings (`views/MobileRunSettings.vue`, `disabled: !canEdit`) | Same, or the approved shared look | Supported Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why Not | Evidence |
| --- | --- | --- | --- |
| Continue an app's conversation in AutoByteus's normal chat view | Technically Possible but Unsupported (not for now) | Founder's words are "inside of this application"; the normal view is read-only for app runs (autobyteus-732); PM: not for now | Task §1 |
| Starting a new search for another target from the chat | Unsupported (DEC-006) | One search = one target; the search box starts searches | — |
| The agent posting or sending replies | Unsupported | Lead Radar never posts (product rule) | Lead Radar DESIGN.md |
| Voice or image messages in the chat | Unsupported | Text only (framework input today) | Task §1 |
| Changing the user's settings (tone, sites, keys) from the chat | Unsupported | Settings are changed in Configure; the free words and the chat steer one search only | Lead Radar DESIGN.md "Settings are fixed per search" |

## Scope Guardrail (Mandatory)

### In Scope

UC-001..UC-015 in three code bases: Lead Radar (search, chat, order, dates, agent instructions); the AutoByteus application framework (SDK contracts, backend and frontend SDK, server: what UC-015 and UC-010/UC-011 need); the AutoByteus phone Configure screen (UC-014). Framework improvements are in scope where Lead Radar's chat needs them and they serve any app (DEC-001).

The releases are in scope (DEC-016, the founder, 2026-12-12: "this ticket needs to release"): after the merge, in the release order R-001 and each repository's RELEASE.md: (1) an AutoByteus release with the SDK packages published to npm (contracts, backend SDK, frontend SDK, devkit); (2) Lead Radar 1.2.0 built on those published packages, released, and its listing entry updated. The ticket is done only when both are out.

### Out Of Scope

- AutoByteus's normal chat view for app runs (autobyteus-732), voice/images in app chats.
- The desktop Configure screen (unchanged), the phone apps' native code (pages come from the node).
- Lead Radar's sites list, scoring rules, companies, Tavily-only rule, key handling.

### Non-Goals

- A general "assistant" that works across searches or apps.
- Exact post dates for sources that give none (shown as unknown).

### Preserved Behavior Boundary

UC-016, UC-017; Lead Radar's rules in its DESIGN.md (the model never names a search, conditional status writes, the Tavily key never leaves `TavilySearchService`, quotes checked against recorded results, nothing posted); 781's phone rules (keys shown only, phone-bound page pass); existing searches, leads, drafts, edits and decisions are kept.

### Prerequisites

None found. (A Tavily key for tests is a resource decision, DEC-009, not other functionality.)

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The search box accepts a free sentence (DEC-002), which may name the website or product; the whole sentence goes to the agent as the user's request for this search; the website for the own-site check is taken from a web address in it, else from the agent's profile; the sentence is kept with the search and shown in it | UC-001 | Must | Founder's ask | N/A | Task §2, C-1 |
| REQ-002 | The user's sentence and chat messages steer what the agent searches, ranks and writes; Lead Radar's existing tool checks stay as they are (leads only from recorded posts searches, quotes checked, nothing posted, Tavily only); no new checks are added | UC-001, UC-005..UC-008 | Must | The app triggers the agent and displays its results (founder) | Checks are in the backend tools today (`search-result-service.ts`) | Task §2, founder |
| REQ-003 | The posts search gives the agent each result's date as the search source (Tavily) reports it; the agent reports a lead's date from it; the page shows the date the agent delivered, or "date unknown" | UC-002, UC-003 | Must | Ranking by time needs the real date in the agent's hands; the app only displays (DEC-004) | Tavily `include_published_date` exists (beta); coverage unmeasured: U-001, DEC-009 | DEC-003, DEC-004 |
| REQ-004 | Leads are listed in the order the agent ranked them; the agent's instructions rank newer posts and better fits higher (DEC-003); each lead shows its date (or "date unknown") and fit score; there is no order switch | UC-002 | Must | Founder: the AI decides by instructions | Model behavior: judged on a live run (AC-003) | DEC-003 |
| REQ-005 | The agent's instructions: never deliver a post older than 12 months; rank posts older than about 6 months lower; narrow the window when the user asks ("last month"); the posts search asks the source for the last 12 months (as today) | UC-003, UC-006 | Must | "posts older than 12 months never show up … six months is already pretty old"; the agent does the work | Tavily `time_range`/`start_date`; model adherence judged on a live run | DEC-004 |
| REQ-006 | Each search has a chat with its agent, available while the search runs and after it finished, on desktop and phone | UC-004, UC-008 | Must | Founder's ask | Framework: input to an ATTACHED binding restores the run (`agent-run-service.ts:218`) | Task §1 |
| REQ-007 | The agent answers in the chat as it writes; while it uses tools the chat shows what it is doing in plain words | UC-005, UC-006 | Must | Long tool work would look frozen | FG-3: needs framework events | C-1 |
| REQ-008 | A finished search's conversation continues with its context after closing the page, reloading the app or restarting AutoByteus; searches made before this version can also be chatted with, with their target, profile and results known to the agent | UC-010, UC-011 | Must | Continuity | ATTACHED restore exists; TERMINATED refuses (FG-2) | C-1 |
| REQ-009 | Work the agent does from the chat updates the search's results live: new leads appear, changed drafts update; the user's draft edits and approve/reject decisions are kept unless that draft's text is rewritten at his request (DEC-007) | UC-006, UC-007 | Must | "updates the results … refresh" | Notification path exists (`search-changed`) | Task comment 1 |
| REQ-010 | Stop ends the agent's current work without losing the results so far and without closing the chat | UC-009 | Must | Control | N/A | — |
| REQ-011 | Asking in the chat for another order ("newest first", "best fit first") makes the agent re-rank the list, which updates live | UC-012 | Should | DEC-003 | N/A | DEC-003 |
| REQ-012 | Deleting a search deletes its conversation(s) and every run with it | UC-013 | Must | No leftovers | `agentExecution.delete` | autobyteus-80 |
| REQ-013 | Phone Configure: labels are readable (no three-line wrapping of the current Lead Radar labels at 390 px width) and each field shows its help text as the desktop does | UC-014 | Must | Screenshot (a), (f) | N/A | Task §3 |
| REQ-014 | Phone Configure: a choice and a multi-choice open in the phone's choice sheet (as Runtime, Model, Folder); a multi-choice shows every option and which are chosen, and its row summarizes the choice | UC-014 | Must | Screenshot (b), (c) | Desktop draws checkboxes | Task §3 |
| REQ-015 | Phone Configure: a text or number field looks like a field to type in (no link-like placeholder); rows of all kinds share one style with the agent rows above | UC-014 | Must | Screenshot (b), (d) | N/A | Task §3 |
| REQ-016 | Phone Configure: Save's state is understandable (when nothing changed it does not look broken) | UC-014 | Should | Screenshot (e) | N/A | Task §3 |
| REQ-017 | The phone fixes apply to every application's Configure, not only Lead Radar's | UC-014 | Must | It is AutoByteus's screen | N/A | Investigation |
| REQ-018 | Framework: an app's page can show the earlier messages of one of its agent conversations (the user's messages and the agent's replies) | UC-015, UC-010 | Must | Every chat needs history; Socratic built its own table | FG-1 | DEC-001 |
| REQ-019 | Framework: an app's backend and page receive the agent's activity (a tool started / finished, by name) during a turn | UC-015, UC-006 | Must | REQ-007 | FG-3 | DEC-001 |
| REQ-020 | Framework: the frontend SDK offers a ready-made chat panel for one agent conversation (history, streaming reply, activity, send, busy/stop state, phone-friendly), styled to fit inside the app | UC-015 | Must | "any user in the future … easily build" | Precedent `computer-screen` entry | C-2 |
| REQ-021 | Framework: an app can continue a conversation after the agent's turn ended, including after a restart, and — for conversations already ended — continue with the earlier context (design decides reopen vs. a new conversation with context) | UC-015, UC-011 | Must | REQ-008 | FG-2 | DEC-001 |
| REQ-022 | The framework changes are documented for app developers (custom application guide) and shown working in Lead Radar | UC-015 | Must | C-2 | N/A | DEC-001 |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | Start a search with target and words "focus on agencies" | The launch message carries the words as the user's instructions; the search shows them; leads still pass the source/quote checks | Over the limit: refusal names it | Unit (launch message), real-node case with the scripted model |
| AC-002 | REQ-003 | UC-002, UC-003 | A posts search whose Tavily results carry dates and one without | The agent receives each result's date; the leads show the dates the agent delivered; an undated lead shows "date unknown" | — | Unit with recorded Tavily results (the tool's output carries the date); one real Tavily search (DEC-009) |
| AC-003 | REQ-004, REQ-011 | UC-002, UC-012 | A finished search; then "best fit first" in the chat | The list shows the agent's order with dates and scores; on a live run recent good posts rank above older ones; after the chat request the list re-ranks without reload | — | Unit (order = agent's order), live run with a real model (judged), browser case |
| AC-004 | REQ-005 | UC-003 | A live run whose posts results include one dated 13 months ago | The app's part: the agent's first input carries the age rule (never deliver a post older than 12 months; older than about 6 months ranks lower) and the post's date reaches the agent; the app adds no filter. Whether the model obeys is recorded, not judged as an app failure (DEC-019) | — | Instruction text unit-checked; live run with a real model and recorded or real Tavily results, the model's adherence recorded per model |
| AC-005 | REQ-006, REQ-007 | UC-004, UC-005 | Open the chat on a finished search, ask a question | The reply streams into the chat; nothing else changes | Runtime not signed in: the reason in the chat | Real-node + browser, desktop and phone |
| AC-006 | REQ-006, REQ-007, REQ-009 | UC-006 | Ask "find 3 more" | Activity lines show the work; new leads appear without reload; earlier leads, edits and decisions are unchanged | Tavily key refused: reason in the chat, results unchanged | Real-node + browser with the Tavily stand-in |
| AC-007 | REQ-009 | UC-007 | Ask to rewrite a draft shorter | That draft's text changes in the list; its decision per DEC-007; other drafts unchanged | — | Real-node |
| AC-008 | REQ-006 | UC-008 | Send a message during the first search | Accepted; the agent takes it into account in the same run | — | Real-node |
| AC-009 | REQ-010 | UC-009 | Stop during chat work | Work stops; results kept; the next message works | — | Real-node |
| AC-010 | REQ-008, REQ-018, REQ-021 | UC-010 | Chat, restart the node, reopen | The earlier messages are shown; a new message continues with context | — | Real-node with restart |
| AC-011 | REQ-008, REQ-021 | UC-011 | A search created by 1.1.0 (ended run), upgrade, open its chat | The chat works; the agent knows the target, profile and leads; it follows the 1.2.0 instructions and can call the new tools (`rank_leads`, `rewrite_drafts`) | — | Real-node: install 1.1.0, search, upgrade; ask for a re-rank |
| AC-012 | REQ-012 | UC-013 | Delete a search after chatting | Search, rows, every run gone | Refused run delete: search stays | Real-node |
| AC-013 | REQ-013..REQ-017 | UC-014 | Phone Configure for Lead Radar (390×844, iOS Simulator and Android emulator) and for another app | Matches the approved mock: labels, help text, choice sheets, multi-choice with all 9 sites, field look, Save state | Save refused: reason at the field | Phone preview + iOS Simulator + Android emulator screenshots |
| AC-014 | REQ-018..REQ-020, REQ-022 | UC-015 | A minimal sample page uses the SDK chat panel only | History, streaming, activity, send, stop work; the guide documents it | Conversation of another app: refused | SDK tests + real-node case + docs review |
| AC-015 | REQ-* | UC-016, UC-017 | Existing Lead Radar flows, phone New run and phone Run settings (a stopped run: edit and Save; a live run: rows disabled) | Unchanged (except approved changes) | — | Existing suites + phone screenshots of Run settings |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX supplement: Lead Radar `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (UC-001..UC-013, UC-015, UC-016); AutoByteus phone `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (UC-014, UC-017).
- Runnable UI references: `/Users/normy/autobyteus_org/lead-radar-design` (`npm install && npm run dev` → `http://127.0.0.1:4789/`), `/Users/normy/autobyteus_org/autobyteus-web-design` (`pnpm install && pnpm dev` → `/mobile`). Product tickets: `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/product-ticket.md`, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/product-ticket.md`. Revisions: Lead Radar design `f9ebb80` (base `8633404`, source pin Lead Radar `bbf2ced`); AutoByteus web design `ecff7f53` (base `d2e42d21`, source pin `a8d348cd22`). Confirmation: `mock-consistency-check.md` (the founder's delegated approval). Final references: `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/visual-references/VIS-L01..L29` (L03, L19 unused), `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/visual-references/VIS-W01..W10`. Normative: every visible detail unless the specs mark it illustrative (agent replies, step wording, fixture names and posts).
- Required states: chat closed/open; empty conversation; agent writing; agent working with activity; waiting for the agent to finish; error with reason; stopped; long conversation; phone keyboard open; results updating while the chat is open; dates known/unknown; the free sentence (short, long, with and without a website); Configure field kinds (text empty/filled, number, choice, multi-choice, secret Saved/Not set, model settings), long labels, Save idle/changed/saving/refused.
- Product decisions: DEC-002 (one box), DEC-003 (the agent's ranking, no switch), DEC-004 (12 months, by instruction) decided by the founder; phone screen: every problem found is fixed (he did not single any out).

## Quality And Non-Functional Requirements

| QR ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002 | Security | The user's words and chat text never reach the Tavily key path; the key never appears in any chat event, history or log | Every new path | Byte search in the real-node suite (Lead Radar TESTING.md) |
| QR-002 | REQ-018..021 | Security | An app reads and talks only to its own conversations | Framework | Server tests (as today's target authorization) |
| QR-003 | REQ-006, REQ-014 | Accessibility | Chat and Configure usable with the phone keyboard open, 44-px touch targets, readable at 390 px | Phone | Simulator screenshots |
| QR-004 | REQ-020 | Compatibility | Apps that do not use the chat panel are unaffected; existing SDK calls keep working | SDK | SDK tests, Socratic and Brief Studio builds |

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes` (Lead Radar `app.sqlite`; possibly AutoByteus app binding records).
- Preserve: every search, lead, draft, edit, decision; deletion still complete.
- Acceptable: leads of older searches have no source date ("date unknown"); older searches' chats start from their stored results rather than the original conversation, if the design chooses so.
- Constraints: released Lead Radar schema is never edited; a new numbered migration.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Tavily Search API | Published date per result, time windows | docs.tavily.com | Beta; coverage unknown (U-001) |
| `@autobyteus/application-*` on npm | Lead Radar uses only published packages | Lead Radar DESIGN.md | Publication order (R-001) |
| AutoByteus node version | Lead Radar's new version requires the AutoByteus version with the framework changes | README "AutoByteus version" | The founder's node must be updated first |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/founder-phone-configure-4.jpg` | The phone screen as he saw it | REQ-013..017 | Final | Evidence |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The founder confirmed option (a), a chat inside the app (C-1: "inside the application itself") | Scope | His words this session | Confirmed |
| ASM-002 | Page WebSockets for agent conversations work on phones | Chat on phone | 781 UC-002, PROBE-01 | Holds (evidence from 781) |

## Decisions

| DEC ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Improve the framework in this ticket? | Scope | Build only in Lead Radar vs. framework pieces any app uses | Founder: "If for something, our framework is not good enough, we need to improve it in these tickets … so that … any user in the future … can easily build … a vertical AI application" (2026-12-12) | Founder | Decided: framework improvements in scope (REQ-018..REQ-022) |
| DEC-002 | Where the user's own words go | Visible behavior | (a) one box: a free sentence that may include the website; (b) the website box plus a second box | The founder (2026-12-12, voice): "My own words means I want to put … a sentence which you possibly include the website itself … eventually … this was sent to the agent". One box. The whole sentence goes to the agent as the user's request (which product, what to pay attention to); the target domain for the own-site check comes from a web address in the sentence, else from the agent's profile (today's fallback); the length limit grows beyond 300 characters (design sets it) | Founder | Decided: one box with a free sentence |
| DEC-003 | Order of the leads | Visible behavior | Newest first; best fit first; a switch; the agent ranks | The founder (2026-12-12, voice): "newest first by default … the AI decides … newest plus best fit rank is higher … the agent is pretty smart. They can do ranking by themselves … it's just the pure text instructions"; and: "We handle all those like basically the agent is doing the work … our applications basically trigger the agent and … display the agent's results". The agent ranks the leads by its instructions (newer and better fit higher); Lead Radar lists them in the agent's order and shows each lead's date and fit score; no order switch; another order is asked in the chat | Founder | Decided: the agent's ranking, no switch |
| DEC-004 | Old posts | Visible behavior | Hard limit vs mark; 12 vs 6 months; who enforces | The founder (2026-12-12): "posts older than 12 months never show up. And even six months … is already pretty old"; The founder (2026-12-12, voice): "We handle all those like basically the agent is doing the work … our applications basically trigger the agent and … display the agent's results". The agent's instructions: never deliver a post older than 12 months; rank posts older than about 6 months lower; a post with no known date only when it is clearly recent from its text, else leave it out. The posts search keeps asking Tavily for the last 12 months and gives the agent each result's source date. Lead Radar adds no age check of its own | Founder | Decided |
| DEC-005 | One conversation per search | Chat scope | Per search vs. one app-wide assistant | "the agent continues … updates the results": the agent of that search with its context. Per search | Solution Designer | Decided |
| DEC-006 | Can the chat start a search for another target? | Scope | Yes / no | One search = one target keeps history, results and deletion clear; the search box is one tap away. No: the agent says to use the search box | Solution Designer | Decided |
| DEC-007 | A draft the user had approved is rewritten at his request | Data | Keep decision vs reset | The approved text is no longer the text; resetting to pending avoids approving unseen words. Reset to pending; his own manual edits are replaced only when he asked for the rewrite | Solution Designer | Decided |
| DEC-008 | Order asked in the chat | UC-012 | — | Superseded by DEC-003: no switch; asking in the chat makes the agent re-rank the list | Founder (via DEC-003) | Decided |
| DEC-009 | A Tavily key for tests | Proof of real dates (U-001) and Lead Radar's existing release gate (its DEC-021) | (a) a separate free Tavily key for tests in the AutoByteus test vault (needs a `search.tavily.api-key` name); (b) none: dates proven with recorded Tavily results only | Not needed for the mock or the build; needed before a release can claim real dates work. Recommend (a); asked 2026-12-12, raised again before validation | Founder (credentials) | Needs user (not blocking the mock) |
| DEC-010 | The chat's shape on a phone | UC-004 said "full height" | Full height vs. a bottom sheet | The mock's bottom sheet keeps the results visible beside the chat, which is the point of "the agent … updates the results"; it goes full height while typing. Approved in the logic and consistency check | Solution Designer (founder's delegated mock approval, 2026-12-12) | Decided |
| DEC-011 | The chat's first message | Continuity of the conversation | — | The user's search sentence is the conversation's first message, so the chat starts where the search started. The chat shows the user's sentence, not Lead Radar's settings lines that go with it to the agent | Solution Designer (mock check) | Decided |
| DEC-012 | "New" and "Rewritten" marks on leads and drafts | Visible behavior | Until seen vs. for a day vs. none | **None** (revised 2026-12-12, SR-003). The founder asked whether they are needed; the Solution Designer advised dropping them and the founder was told. The chat's note with Show already points at what changed: Show scrolls to the changed leads or drafts and briefly highlights them, on the page only, with nothing stored. A rewritten draft shows as waiting for a decision through its reset decision (DEC-007). No stored "added"/"rewritten" times | Solution Designer, on the founder's question | Decided (revised) |
| DEC-013 | Stop and messages sent while the agent works | UC-008, UC-009 | — | Founder (round 2): Stop on the chat's send button while the agent works and the box is empty; typing turns it back into Send and the message waits until the agent reads it next; Stop also stays on the search page as in 1.1.0 | Founder | Decided |
| DEC-014 | Length of the search sentence | REQ-001 | — | Up to 1,000 characters; the count shows near the limit | Solution Designer (mock check) | Decided |
| DEC-017 | Which instructions does a continued old conversation follow? (CRR-003 CR-005) | UC-011, AC-011: a 1.1.0 search's chat must follow the 1.2.0 instructions | (a) the runtime restores with the agent's current instructions (Codex and Claude already do; the native runtime kept the stored ones); (b) Lead Radar starts a fresh run seeded with the search's data; (c) nothing: an old conversation keeps its first instructions | (a): one rule for every runtime and every app (a restored run follows its agent's current instructions), and the agent keeps its memory of the conversation; (b) loses that memory and needs a second binding per search. Also affects the user's own native runs: after an agent's instructions are edited, a continued run follows the new ones, as Codex and Claude runs already do. The founder (2026-12-12, SR-009) first leaned to (c), then chose (a): "if we can use the latest instruction that's much better … if it is really doable I would go for it" | Founder | Decided: (a) |
| DEC-016 | Does this ticket release? | Done criteria, delivery route | Release in this ticket vs. merge only | The founder (2026-12-12): "this ticket needs to release", and the release belongs in the requirements. Both releases are in scope (Scope Guardrail). Lead Radar's RELEASE.md requires one real search with a real Tavily key before its release, so DEC-009's key is now needed before Lead Radar can release (not optional). AutoByteus RELEASE.md: beta or stable is the founder's choice at verification (Delivery asks then) | Founder | Decided: release; the Tavily key Needs user |
| DEC-015 | Evidence for AC-002's real-Tavily part (API/E2E request, 2026-12-12) | The test vault has no Tavily key, and the only other path (the `LEAD_RADAR_TAVILY_KEY` environment variable) is forbidden (AGENTS.md, FU-002), so no real Tavily call can run safely | (a) a test-only Tavily key in the vault (DEC-009 a); (b) accept the real date coverage as unverified; (c) the founder checks one search after release | **Use other evidence now; the real part stays with DEC-009.** AC-002's code path is proven by the unit tests on recorded Tavily answers and the real-node cases over the Tavily stand-in (`include_published_date` sent; `publishedDate` reaches the agent; `postedAt` stored; age or "Date unknown" shown), and AC-003/AC-004 by live Codex runs over a dated stand-in corpus. Unproven: how often real Tavily fills `published_date` for posts on the nine sites (U-001). Not accepted as a low risk, because the founder's age rules (DEC-004) depend on it; a key is a credential, so the founder decides: with a key, API/E2E runs one real posts search and reports the coverage; without one, the coverage stays unproven in this ticket's result and Lead Radar's own release gate (a real Tavily search) must show it before any release | Solution Designer (evidence route); founder (the key) | Decided for this round; the real part Needs user (DEC-009) |
| DEC-018 | A native app-bound run is not woken when its background task ends (API/E2E round 2, Known Risk 1) | U-003 idle shutdown for apps whose native agent starts a background `run_bash`; Lead Radar only if its agent did so, which no supported scenario asks for | (a) follow-up FU-007; (b) in this ticket: deliver the background-task notice turn to application-bound native runs | (a). The gap exists on the base `a8d348cd22` (API-13 probe) and is not caused by this ticket's idle shutdown (control without the turn-end check: same result). Corrected in SR-010 (API/E2E premise check, `API-10n-tools.log`): Lead Radar's native agent does have `run_bash`, because the native runtime always adds its default tools (`AUTOBYTEUS_DEFAULT_TOOL_NAMES`, unchanged from the base). The decision rests on scenarios and scope, not on the tool being absent: no supported search or chat scenario needs background shell work, and the instructions name the app's tools for the web and the results. Codex has no background tasks; Claude starts its own turn. What this ticket must hold does hold: `shutDownIfIdle` answers false while the task runs and true at the next check after it ends (CONV-08). Accepted effect: such an app keeps its run until the user's next message, as on the base. For Lead Radar, if its native agent ever started a background command, that search or chat would stay "working" until the user's next message or Stop (Stop stays, DEC-013); 1.1.0 ended the run at the turn's end instead. Likelihood low, recovery in the user's hands. (b) would widen the scope into the background-task notice path, which no requirement here covers | Solution Designer (low risk, pre-existing, within the Scope Guardrail); founder informed | Decided: follow-up FU-007 |
| DEC-019 | A model delivers a post older than 12 months although the rule and the date reached it (API/E2E round 2, AC-004) | AC-004, REQ-005, DEC-004 | (a) the app filters old posts; (b) the model's adherence is the model's: recorded, not an app failure | (b). The founder (2026-12-12, to API/E2E): "if … it's included the 400 Days post … it's not our application problem … belongs to the model itself"; no filter, no demand for model perfection. Consistent with DEC-004 (the agent does the work, the app displays). Evidence: native gpt-5.4-mini delivered a 400-day-old post with `ageRule: true` in its first input and the date supplied; Codex left it out (`API-10n-with-today.log`, `API-10n-reverse.log`) | Founder | Decided: (b) |

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001, 002 | UC-001 | AC-001 | Launch message |
| REQ-003 | UC-002, 003 | AC-002 | Tavily docs |
| REQ-004, 011 | UC-002, 012 | AC-003 | DEC-003 |
| REQ-005 | UC-003 | AC-004 | — |
| REQ-006, 007 | UC-004, 005, 008 | AC-005, AC-008 | — |
| REQ-008, 021 | UC-010, 011 | AC-010, AC-011 | FG-2 |
| REQ-009 | UC-006, 007 | AC-006, AC-007 | — |
| REQ-010 | UC-009 | AC-009 | — |
| REQ-012 | UC-013 | AC-012 | — |
| REQ-013..017 | UC-014 | AC-013 | Screenshot |
| REQ-018..020, 022 | UC-015 | AC-014 | SDK sources |

## Architecture Phase Input

- Use cases to map: UC-001..UC-015; preserved UC-016, UC-017.
- Constraints: Lead Radar DESIGN.md rules; 781 phone rules; published-SDK-only for Lead Radar; both releases in scope (DEC-016), per each RELEASE.md; machine-load rule.
- Deferred to design: search state model for follow-up work; reopen vs. new conversation for ended ones (FG-2); whether idle open conversations hold processes (U-003); the shape of history and activity events; the chat panel's styling hooks; the release order (SDK, AutoByteus, Lead Radar).
- Technical facts to verify: U-001 (dates), U-003 (idle runs), the page WebSocket for agent conversations on phones with a real app.

## Readiness Check

### Content Ready For Approval

- Use cases listed with status, current and desired behavior: `Yes`
- Scope and non-goals clear: `Yes`
- Testable and traceable: `Yes`
- Scenario basis recorded, rejected scenarios recorded: `Yes`
- Product design evidence integrated: `Yes` (both specs, SR-002)
- UI/UX approval basis: `Yes` (`mock-consistency-check.md`, the founder's delegated approval)
- Decisions visible with reasoning: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none (DEC-009 before validation; simulator runs in validation)

### Approved Basis Ready For Design

- Approval recorded: `Yes`
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
