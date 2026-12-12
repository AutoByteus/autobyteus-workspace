# Investigation Notes — autobyteus-789 (Lead Radar: chat with the agent, newest first with a free sentence, the phone settings screen)

## Investigation Meta

- Package identifier: `autobyteus-789-lead-radar-chat-order-phone`
- Request / ticket: Project Task `autobyteus-789` (807 and 809 merged into it, 2026-12-12), Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar` (ticket documents, AutoByteus changes)
- Repository mode: `Git`, two repositories:
  - AutoByteus workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar`, branch `codex/autobyteus-789-lead-radar-chat-order-phone`
  - Lead Radar (`AutoByteus/autobyteus-lead-radar`, public on GitHub): clone `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app`, branch `codex/autobyteus-789-chat-order-phone`
- Resolved base:
  - AutoByteus: `origin/personal` `a8d348cd22` (fetched 2026-12-12)
  - Lead Radar: `origin/main` `bbf2ced` = tag `v1.1.0` (the version installed on the founder's node)
- Finalization target: AutoByteus `origin/personal` (RELEASE.md); Lead Radar `origin/main` (its RELEASE.md). Publication of any of them only on the founder's word (Task constraint).
- Bootstrap result: Completed (both checkouts isolated; nothing in the shared main checkout written)
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate, 2026-12-12): `references/requirements-engineering.md`; also `references/ticket-scope.md`, `references/handoff.md`, `references/finding-the-cause.md`; AutoByteus `AGENTS.md`; Lead Radar `DESIGN.md`, `RELEASE.md`, `TESTING.md` (relevant parts); global memory (founder rules); own lessons (L1–L17)
- Investigation status: Requirements-level investigation complete except the reproductions on the iOS Simulator and Android emulator (machine load 33–41 on 10 cores all session; TESTING.md "Machine load": none above 20, no wait loops) and the Tavily date measurement (no Tavily key available for tests: U-001)

## Initial Request And Clarifications

- Original request: the Task text (three asks: chat with the agent inside Lead Radar; newest-first leads and a free sentence for the agent; the phone settings screen). Order the founder gave: investigate first, then trigger the Product Team (`/product_team`) for one mock of the whole page, he approves requirements and mock, then build in this ticket.
- Clarifications received (the founder, in this conversation, 2026-12-12):
  - C-1 (voice): "after user put a sentence there, it's just a website, maybe they have some personal words … it's still triggering the agent … after agents submit as the tool and the UI was updated … the user can also bring up [a chat] inside the application itself … send additional input … if it's not well supported … we have to do additional improvements of framework to make it possible. Because it's actually quite universal … a lot of AI applications … want to … bring up the chat interface for the agent itself".
  - C-2 (voice): "If for something, our framework is not good enough, we need to improve it in these tickets … so that … any user in the future … can … easily build … a vertical AI application, like our current one." → framework improvements are in this ticket's scope (DEC-001).
- PM's message (2026-12-12): answer the founder in plain words; machine-load rule; do not touch his node or installed copy (Lead Radar 1.1.0 in his `application-packages`); isolated test instances; tell the PM when the Product Team is triggered; no follow-up tickets (list them in the terminal result).
- Initial ambiguity: the free sentence (one box with website plus own words, or a second box), which phone-screen problems bother him most, the old-post rule and the default order (his decisions per the Task).

## Product And Domain Understanding

- Product area: Lead Radar, an AutoByteus application (own repository and listing), and the AutoByteus application framework (backend SDK, frontend SDK, server) and the phone `/mobile` web shell.
- Actors: the founder as Lead Radar user (desktop and phone); the Lead Finder agent (bundled, runs on the user's own runtime); application developers who build on the framework (C-2).
- Existing purpose: a website or product name goes in; public posts by people with the problem come out, scored, with reply drafts the user approves. Nothing is posted.
- Terminology: Lead Radar `DESIGN.md` Terminology (Search, Target, Settings, Platform, Lead, Draft, Disclosure line, Tavily query…). AutoByteus: application, binding (an app's agent conversation), Configure (the app's setup screen).

## Source Log

| Date | Type | Exact Source / Command | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-12 | User | Task autobyteus-789 text and 3 comments (`get_project_task`) | Direction | Three asks, decisions marked his | — |
| 2026-12-12 | Data | `~/.autobyteus/server-data/application-packages/registry.json` (read only) | Installed version | Lead Radar `1.1.0`, listing `autobyteus/lead-radar` | Not touched |
| 2026-12-12 | Code | Lead Radar `git describe` → `v1.1.0` at `bbf2ced` | Base = installed | HEAD of main is the installed version | — |
| 2026-12-12 | Code | Lead Radar `src/backend/repositories/lead-repository.ts:66-71` | Order | `ORDER BY score DESC, position` | REQ-004 |
| 2026-12-12 | Code | Lead Radar `src/backend/services/tavily-search-service.ts:44-63` | Dates | `posts` = two Tavily requests with `time_range: "year"`, `search_depth: advanced`, discussion and article domains; `news`/`web`/`site` have no time limit | REQ-005 |
| 2026-12-12 | Code | Lead Radar `src/backend/services/tavily-client.ts:38-46` | Dates | Only `url`, `title`, `content` are kept from Tavily's results; no date asked or kept | REQ-005 |
| 2026-12-12 | Code | Lead Radar `src/backend/migrations/001_create_lead_radar_tables.sql` | Data | `leads.posted_at` TEXT nullable (the agent's own value); `tavily_results` has no date column | Data contract |
| 2026-12-12 | Code | Lead Radar `src/agents/lead-radar/agent.md` | Agent | "Give the author and the date only when you know them"; results only through tools; no plain-text result | REQ-005, REQ-010 |
| 2026-12-12 | Code | Lead Radar `src/frontend/results-renderer.ts:44-59` | Page | The lead's `postedAt` shown raw as the agent wrote it | REQ-005 |
| 2026-12-12 | Code | Lead Radar `src/backend/services/search-launch-service.ts:20-35` | Message | Launch message: target, sites, max leads, tone, disclosure, web-access line; no free-text field; target ≤ 300 characters | REQ-001 |
| 2026-12-12 | Code | Lead Radar `src/backend/services/search-lifecycle-service.ts` (`onStreamSignal` → `endRun`) | Chat | Every turn end (done or not) terminates the search's run: no conversation remains after a search | REQ-008 |
| 2026-12-12 | Code | Lead Radar `src/backend/services/search-result-service.ts`, `tool-call.ts` (`NOT_RUNNING`) | Chat | Every app tool refuses unless the search's status is `running`; `submit_leads` replaces the list only until drafts are submitted | REQ-009 |
| 2026-12-12 | Code | Lead Radar `lifecycle.recoverOnStart` | Chat | At worker start every ATTACHED binding is terminated and running searches failed | REQ-008 |
| 2026-12-12 | Code | AutoByteus `autobyteus-application-sdk-contracts/src/index.ts:230-254` | Framework | `agentExecution`: startAgent, sendInput, subscribeEventStream, terminate, delete, get, list, findByLaunchRequestId; no history read, no reopen | FG-1, FG-2 |
| 2026-12-12 | Code | AutoByteus `autobyteus-server-ts/src/application-orchestration/services/application-agent-target-authorization-service.ts:163-176` | Framework | A TERMINATED or ORPHANED binding refuses input (`TARGET_NOT_AVAILABLE`) | FG-2 |
| 2026-12-12 | Code | AutoByteus `autobyteus-server-ts/src/agent-execution/services/agent-run-service.ts:218-230` (`resolveAgentRun`) via `application-execution-scope.ts:163-174` | Framework | Input to an ATTACHED binding whose run is not live restores the run from its history first | REQ-008 feasible |
| 2026-12-12 | Code | AutoByteus `autobyteus-application-sdk-contracts/src/application-agent-events.ts:7-11` | Framework | Page/backend events: TURN_STARTED, TEXT_DELTA, TURN_COMPLETED, TURN_INTERRUPTED, ERROR only: no tool activity, no user-message echo | FG-3 |
| 2026-12-12 | Code | AutoByteus `autobyteus-application-frontend-sdk/src/application-client.ts`, `application-agent-connection.ts` | Framework | `agentCommunication.connect(address)` gives live events from the moment of connecting and `sendInput`; no earlier messages | FG-1 |
| 2026-12-12 | Code | AutoByteus `autobyteus-application-frontend-sdk/src/computer-screen.ts` | Framework | Precedent for a ready-made UI piece in the SDK: the `computer-screen` entry draws a computer's screen into an element (autobyteus-752) | FG-4 |
| 2026-12-12 | Code | `applications/socratic-math-teacher/frontend-src/socratic-tutor-session.js` (≈330 lines), `backend-src/services/lesson-runtime-service.ts` | Framework | The working chat example: the app wrote its own session state machine and keeps its own message table for history | FG-1, FG-4 |
| 2026-12-12 | Code | AutoByteus `autobyteus-web/components/mobile/applications/MobileApplicationConfigure.vue`, `MobileApplicationSettingRow.vue` | Phone screen | The founder's screenshot is this AutoByteus screen (autobyteus-781 UC-012), not Lead Radar's page | REQ-013..017 |
| 2026-12-12 | Code | AutoByteus `autobyteus-web/components/applications/setup/ApplicationConfigurationFieldInput.vue` | Desktop parity | Desktop shows each field's description and a multi-choice as a list of checkboxes; phone shows neither | REQ-015, REQ-016 |
| 2026-12-12 | Doc | `tickets/done/autobyteus-781-applications-on-phone/` requirements (UC-002, UC-012, DEC-016..018), `evidence/api-e2e/MSP-781/r8/MSP-781-3-configure.png` | Phone history | 781's Configure was proven with a text field and a key only; no choice, multi-choice, number, long label or model settings | Why it was missed |
| 2026-12-12 | Doc | `autobyteus-ios/README.md`, `autobyteus-android/README.md`, 781 `release-notes.md` | Delivery path | The phone apps show the node's `/mobile` pages: a phone-screen fix ships with the node (AutoByteus release), no phone-app update | Release plan |
| 2026-12-12 | Web | https://docs.tavily.com/documentation/api-reference/endpoint/search (WebFetch) | Dates | `include_published_date` (beta; `null` when no date is detected) gives `published_date` per result; `time_range` and `start_date`/`end_date` filter by publish date; `filter_by_published_date` also drops results with no detectable date | U-001 |
| 2026-12-12 | Command | `curl -A Mozilla/5.0 https://www.reddit.com/r/SaaS/new.json` → 403; `https://hacker-news.firebaseio.com/v0/item/8863.json` → 200 with `time` | Dates | Reddit refuses unauthenticated JSON; HN's public API gives exact times | Reddit dates only through Tavily |
| 2026-12-12 | Command | `node autobyteus-server-ts/dist/secret-management/cli/test-vault-cli.js status` (AUTOBYTEUS_TEST_VAULT set) | Keys | Test vault has no Tavily key and no catalog name for one | U-001, DEC-009 |
| 2026-12-12 | Command | `uptime` 07:54, 07:56, 07:59 | Load | 33.8, 34.1, 40.9 (10 cores) | Reproductions deferred |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Trigger | Current Path | Current Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Type a target, Find leads | `startSearch` → settings snapshot → agent run with launch message | Target ≤ 300 chars; no free words field (a sentence typed in the box becomes the target text) | `search-launch-service.ts` | High |
| UC-002 | User | Open a finished search | Leads by score then submission order; `postedAt` raw text from the agent | Not ordered by time | `lead-repository.ts` | High |
| UC-003 | System | Agent's posts search | Tavily `time_range: year` (filter by publish date, behavior for undated pages not stated) | A post the founder judged two years old reached his list; cause unknown (U-002) | Tavily docs, Task | Medium |
| UC-004..UC-012 | User | Chat with the agent | No current supported behavior | The run is terminated at the search's end | `search-lifecycle-service.ts` | High |
| UC-013 | User | Delete a search | Run deleted through AutoByteus, then rows | — | Lead Radar DESIGN.md | High |
| UC-014 | User | Phone ⋮ → Configure | `MobileApplicationConfigure.vue` | See Runtime findings below | Screenshot, code | High (Android, from his screenshot and code) |
| UC-015 | Contract | A developer builds a chat into an app | Only by hand (Socratic: ≈330-line session + own message table) | No ready-made piece, no history, no reopen | SDK sources | High |

## Relevant Codebase And Technical Facts

| Path / Component | Current Behavior | Requirement Implication | Design Question |
| --- | --- | --- | --- |
| Lead Radar search lifecycle | One search = one run; any turn end ends the run; tools only while `running` | A chat needs the search's conversation to stay usable after the search's first result, and tools that accept follow-up work | Search state after the first result ("done" but able to work again); how follow-up results change leads (add vs replace); drafts' decisions preserved |
| Lead Radar `recoverOnStart` | Terminates every ATTACHED binding at worker start | Conversations of finished searches must survive restarts | Only searches that were mid-work are failed |
| AutoByteus binding states | TERMINATED refuses input; ATTACHED with a non-live run is restored on input | Feasible to keep a finished search's conversation open; old (1.1.0) searches have TERMINATED bindings | FG-2: reopen in the framework, or a new conversation carrying the search's context |
| Agent events to app | Text and turn markers only | A chat that shows "searching…" while the agent works needs tool activity | FG-3 |
| Frontend SDK | `agentCommunication.connect` live only | Reopening the chat must show earlier messages | FG-1: history read |
| Lead Radar agent instructions | "Never write the result as plain text" | In a chat the agent must answer the user in words, and still deliver results through tools | Instruction change (agent.md) |
| Tavily client | Drops `published_date`, never asks for it | Dates must come from a source, not the model's guess | Ask `include_published_date`, record it per result |
| Phone Configure row | Label column `w-24` (96 px); native `<select>` and `<select multiple>` with transparent, right-aligned styles; text placeholder "Enter" in blue; no field description; Save `disabled:opacity-50` while nothing changed; model settings drawn by the desktop's `ModelConfigSection` (boxed selects) | Each symptom in the screenshot has a code cause (Runtime findings) | Shared with phone New run (`MobileRuntimeModelRows.vue` → `ModelConfigSection`) |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Lead Radar `app.sqlite` (searches, leads, drafts, companies, tavily_queries, tavily_results), numbered migrations; released schema never edited (Lead Radar DESIGN.md).
- The launch message and the agent instructions (`agent.md`); the manifest's tool schemas (`application.json`).
- Framework contracts: `@autobyteus/application-sdk-contracts` (events, agentExecution), frontend SDK entries; published on npm (0.2.0 latest, Lead Radar 1.1.0 uses ^0.1.3).

### Structural Surfaces

- AutoByteus server application orchestration (bindings, input, event stream to app backend and page WebSocket), the app run history (run memory), the `/mobile` web shell.
- Existing surfaces that support the behavior: input restore of ATTACHED bindings; page WebSockets open to phones (781 UC-002); `computer-screen` precedent for a UI entry in the SDK.

### Potential Structural Impacts To Investigate (design phase)

- API/contract: new SDK capability (conversation history; tool-activity events; possibly reopening an ended conversation); a new frontend SDK entry (chat panel). Published SDK versions; Lead Radar moves to them.
- Persistence: Lead Radar schema (a lead's date from Tavily, the date's source, the user's free words, conversation state of a search); new migration file.
- Concurrency/lifecycle: a search that works again after its first result; two inputs at once (page chat and a running turn); restarts.
- Security: the free words go to the agent as the user's words; the backend keeps enforcing the source and quote rules; Tavily key handling unchanged.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Requirement Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| The founder's screenshot (Android phone, his node, Lead Radar 1.1.0) read against `MobileApplicationSettingRow.vue` | Phone Configure | (a) "Your name in the disclosure line", "Sites to search", "Maximum leads per search" wrap to 2–3 lines: label column fixed at 96 px. (b) Draft tone box wider than the rows above, thick blue outline: a native `<select>` with `flex-1` from the 96-px column, drawn focused (`focus:ring-2 focus:bg-slate-50`) — the rows above (Reasoning Effort, Fast mode) are another component (`ModelConfigSection`, boxed). (c) "Sites to search" grey block with two names: a native multi-select listbox 44 px high; Android shows the two selected rows highlighted; the other 7 sites are hidden inside it. (d) "Enter" in blue: the empty text field's placeholder (`placeholder:text-blue-700`), looks like a link. (e) Save pale: disabled because nothing changed (`disabled:opacity-50`). (f) The disclosure-name help text exists in the manifest and on the desktop but is not drawn on the phone | Reproduced from the user's own device screenshot plus code (cause per symptom); not yet re-run on the simulators | REQ-013..017 | `evidence/founder-phone-configure-4.jpg` |
| 781's own Configure evidence | Phone Configure | Proven only with a text field holding a value and a key; no choice/multi-choice/number/empty field/long label | Read | Coverage gap explains the escape: the new checks need Lead Radar's real field set | `tickets/done/autobyteus-781-applications-on-phone/evidence/api-e2e/MSP-781/r8/MSP-781-3-configure.png` |
| Reddit / HN date endpoints | Dates without Tavily | Reddit 403; HN 200 | Measured | Dates for Reddit only from Tavily or the page; the backend cannot check Reddit itself | Command above |
| Pending | iOS Simulator, Android emulator, desktop: Configure with Lead Radar's fields; Lead Radar's own page on a phone | Not run: load 33–41 | — | Run before the Product handoff when load ≤ 20, or in the mock/validation stage | — |

- Temporary diagnostics: None.
- Reproduction for implementation: the screenshot and the per-symptom causes above; an executable reproduction comes from the phone preview harness of 781 (`tickets/done/autobyteus-781-applications-on-phone/evidence/implementation/preview/phone-preview.mjs`) with Lead Radar's real fields, when load allows.

## Stakeholder And User Evidence

| Source | Need | Strength | Implication | Open Question |
| --- | --- | --- | --- | --- |
| Founder (Task, 2026-12-11/12) | Talk to the agent inside the app; ask more; results refresh | Direct, repeated | UC-004..UC-012 | — |
| Founder (C-1, C-2) | Framework must make this easy for any app developer; improve the framework in this ticket | Direct | DEC-001, UC-015 | — |
| Founder (Task) | Newest first: "doesn't make sense that you give like a poster from two years ago" | Direct | UC-002, UC-003 | Limit vs mark (DEC-004), default order (DEC-003) |
| Founder (Task, C-1) | Any sentence in the search area: website plus personal words | Direct | UC-001 | One box or two (DEC-002) |
| Founder (Task, screenshot) | The phone settings "not showing nice" | Direct | UC-014 | Which parts bother him most (asked) |

## External Contracts, Standards, And Dependencies

| Dependency | Authority | Behavior | Evidence | Risk |
| --- | --- | --- | --- | --- |
| Tavily Search API | docs.tavily.com (2026-12-12) | `include_published_date` beta, null when undetected; `time_range`/`start_date`/`end_date` filter by publish date; `filter_by_published_date` drops undated | WebFetch | Coverage of dates on Reddit/HN/X results unmeasured (U-001) |
| Reddit | public JSON | 403 for unauthenticated clients | curl | No backend-side date check for Reddit |
| AutoByteus application SDK packages | npm `@autobyteus/application-*` 0.2.0; Lead Radar on ^0.1.3 | Lead Radar builds only on published packages (its DESIGN.md) | package.json | A framework change reaches Lead Radar only after an SDK publication (release decision: global memory "the Solution Designer decides releases" for SDK on npm; the Task: no publication without his word) |

## Persisted Data And State Facts

- Affected: Lead Radar `app.sqlite` on every installed node (the founder's has real searches since 2026-12-04).
- Shape: see migration 001. `leads.posted_at` = agent text; no Tavily date stored.
- Volume: small (tens of searches, ≤ 20 leads each).
- Readers/writers: Lead Radar backend only.
- Must be preserved: every existing search, lead, draft, the user's draft edits and approve/reject decisions; old leads keep their agent-written date text (no source date exists for them).
- Acceptable: old searches show "date unknown"/their old text and sort after dated leads; old searches' conversations (TERMINATED) may need a fresh conversation to chat.
- Constraints: released schema files never edited; new numbered migration.
- Gap: none for requirements.

## Product Design Request Context

- Product Design request: `Present` (Task: "trigger the PRODUCT TEAM (/product_team) to design the UI: one mock of the whole page (the chat, the free sentence, the order, the cleaned-up settings, desktop and phone)").
- To be sent after the founder answers DEC-002..DEC-004 and the reproduction runs (see requirements doc).

## Product Design Findings

- None yet.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/founder-phone-configure-4.jpg` | Founder (copied from the Task context) | The phone screen as he saw it | UC-014 | REQ-013..017 | Final | Evidence only |
| `product-design-request.md` | Solution Designer | Brief to the Product Team | UC-001..UC-015 | all | Sent 2026-12-12 | — |
| `mock-consistency-check.md` | Solution Designer | Logic and consistency check of the mock (round 2), the founder's delegated approval | UC-001..UC-017 | DEC-010..DEC-014 | Approved 2026-12-12 | Counts as the founder's mock approval |
| Product mock (Lead Radar) `/Users/normy/autobyteus_org/lead-radar-design-worktrees/lead-radar-chat-phone-789` @ `0053fae`; (AutoByteus) `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/lead-radar-chat-phone-789` @ `8d605a85` | Product Team | Runnable references | UC-001..UC-017 | — | Approved (round 2); final spec pending | Behavior-defining once the spec returns |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-001 | Unknown | How many Reddit/HN/X/LinkedIn results carry a Tavily `published_date` | Newest-first and an age limit are only as good as the dates; if most posts have no date the order means little | Measure with a real Tavily key: needs a test key (DEC-009) | Open |
| U-002 | Unknown | Why a two-year-old post reached his list despite `time_range: year` | Decides whether the backend must check dates itself | Likely an undated or misdated page passing Tavily's filter; settle with the same measurement | Open |
| U-003 | Unknown | Whether an idle open conversation holds a runtime process on the node (Codex app server, Claude) | Many finished searches kept open could hold resources | Settled by design, not measured: Lead Radar releases a conversation's run when it is idle and reopens it on the next message (design-spec C, DS-L2). Nothing is kept open idle | Closed by design |
| U-004 | Unknown | Lead Radar's own page on a phone (beyond the Configure screen) | The Task asks for the whole page on the phone | Simulator reproduction when load allows | Open |
| R-001 | Risk | Framework changes need an SDK publication and an AutoByteus release before Lead Radar can ship | Order of releases; his word for publication | Release plan in design | Open |

## Architecture Investigation Findings

- To be extended after approval.

## Requirement Implications

- The chat is feasible on today's framework, but three framework gaps make it hard for every app (FG-1 history, FG-3 tool activity, FG-4 no ready-made panel) and one blocks chatting on searches whose conversation ended (FG-2). Under DEC-001 they are this ticket's.
- Newest first needs a real date per lead; today the only date is the model's own text. Tavily can return dates (beta); the share of dated posts is unknown until measured.
- The phone screen is AutoByteus's, so this ticket changes three code bases: AutoByteus (framework + phone Configure), the SDK packages, Lead Radar.

## Notes For Architecture Design

- Lead Radar's "one owner per rule", "the model never names a search", conditional status writes and Tavily-key rules stay.
- The search state machine gains a phase in which a finished search can work again; every status write stays conditional.
- `submit_leads` after drafts: follow-up results must not lose the user's draft edits and decisions.
- Keep the AutoByteus phone Configure consistent with the desktop's field behavior and the phone's own row style (781 VIS rules).

## Design-phase prototype (2026-12-12)

- `evidence/prototype/result.md`: on an isolated built node (native runtime, scripted model), tool events, ending then reopening one app binding, continuing with memory, the stored history and the refusals all passed. Reopen must resolve after ATTACHED is persisted (contract detail added).
