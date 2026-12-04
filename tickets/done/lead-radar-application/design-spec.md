# Design Spec — lead-radar-application

## Solution And Approval Basis

- Current solution revision ID: `SR-009`. It revises SR-008 (ARCH-REV-005 Pass) in two ways: the page-reading tool is renamed `read_web_page`, because `read_page` is a platform tool name and the platform refuses an app tool with that name (found when the node started, 2026-12-04); and the choices for ARCH-REV-005's AR-013..AR-015 are folded in. SR-008 revised SR-006 for requirements SR-007: Tavily is required, there is no runtime web search, and the hack-day details return (DEC-001, DEC-020).
- This spec is self-contained. Earlier revisions are history only; nothing here depends on them.
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` SR-007. Ryan gave the direction explicitly on 2026-12-04 in the Solution Designer's conversation: "yesss without it, becasue i think we are just converting, the behavior will not change", "but of course, we live within the application framework", "no runtime search fallback please". The Solution Designer approved the detailed requirements within that direction and informs Ryan. DEC-016 (licence) is Ryan's at the first release and does not affect this design.
- Behavior-defining supplements and their approval references: the hack-day code `aibuilders-hackday-berlin-2026-11-20/lead-radar/src/{tavily.js,quote.js,steps/*.js}` (read only) defines "the behavior does not change" (DEC-020).
- User approval of the design, when the direction requires it: `Not required` (the Task does not ask for design approval)
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/investigation-notes.md`
- Authorities read (design reading gate):
  - Team references, 2026-12-03: `references/architecture-design.md`, `references/design-principles.md` (in full), `references/handoff.md` and `references/ticket-scope.md`.
  - AutoByteus `DESIGN.md`, read in full at SR-002/003, for the framework evaluation and the ticket branch.
  - `docs/custom-application-development.md` on `origin/personal` @ `4a8c53c0f4`: the outside-repository path, required configuration fields (entry blocked until they are valid), and publishing to the listing.
  - The listing repository's README (`tickets/done/applications-catalog/applications-repository/README.md` on `origin/personal`): entry fields and the pull-request route.
  - Lead Radar's own `DESIGN.md` (branch `codex/lead-radar-application` of `AutoByteus/autobyteus-lead-radar`, head `54c3ee1`).
  - `references/design-examples.md`: not needed.
- Project design-principle conflicts or discrepancies: None. Three discrepancies are recorded as framework findings:
  - FW-014: the docs' canonical layout ignores `dist/`, while GitHub-link import needed a prebuilt package at the repository root.
  - FW-015: the app page is not told when its settings are saved.
  - FW-016: tool input schemas cannot state lengths or list sizes.

## Current-State Read

- **What exists.** The SR-006 design is implemented in its own repository, `AutoByteus/autobyteus-lead-radar`, branch `codex/lead-radar-application` (local, private; head `54c3ee1`):
  - code review passed (CRR-005, targeted delta after P-1), and API/E2E round 2 is in progress on that head;
  - the code follows the SR-006 owners: 10 services, 6 repositories, 7 tool files, 1 event handler, 1 migration, the page (7 files), unit and real-node tests, including a local Tavily stub (`tests/e2e/support/tavily-stub.ts`);
  - it has the **runtime search mode** that SR-008 removes: `search_mode` / `searchMode`, the `no_web_search` failure kind and reason, the `runtime` launch-message variant, `search_web` and `read_url` in `agent-config.json`, and the "remove it to use your runtime's own search" texts. Files: `search-settings-service.ts`, `search-launch-service.ts`, `search-repository.ts`, `lead-radar-model.ts`, migration `001`, `report-search-failure.ts`, `search-result-service.ts`, `search-read-service.ts`, `search-lifecycle-service.ts`, `tavily-search-service.ts`, `company-result-service.ts`, `index.html`, `lead-radar-renderer.ts`, `results-renderer.ts`, `agent.md`, `agent-config.json`, and the tests that cover those paths;
  - `tavily-client.ts` sends every scope as one advanced request with 8 results; `platforms.ts` has 8 sites (no Quora); leads have no kind; companies have SR-006's signals `hiring` / `launch` / `funding` / `other`, not the hack day's; the quote check has a third value `unchecked` and reads `content` only.
- **The hack-day behavior** (`lead-radar/src`, read 2026-12-04), which the conversion keeps:
  - profile (`steps/profile.js`): Tavily `extract` of the URL (basic depth, `raw_content` cut to 7,000 characters) and a site search (`include_domains: [domain]`, `max_results: 5`);
  - leads (`steps/leads.js`): per query, Tavily advanced depth, `time_range: year`, discussion sites with `max_results: 8` and article sites with `max_results: 4`; candidates from the product's own domain or naming the product are dropped; at most 20 candidates, discussion first;
  - scoring (`steps/score.js`): kinds `asking`, `complaining`, `discussing`, `article`, `competitor`; 9–10 for asking or complaining about exactly this problem; quote 5–25 words verbatim, checked by `quote.js` against title + content;
  - drafts (`steps/draft.js`): the top 5 with score ≥ 5;
  - companies (`steps/companies.js`): buyer side; signals `hiring`, `adopting`, `struggling`, `funding`; basic searches with 8 results, one of them `topic: news`; the company's URL must be one of the results.
- **Framework surface the app uses** (Read and Measured at SR-002/003, step-1 probe; unchanged by `-37`, `-45`, `-46` and the P-1 fix):
  - **Runs.** An AGENT slot resolves the user's saved runtime and model: `agentResources.requireRunnable(slot)` refuses with a message when it cannot run. `agentExecution.startAgent({launchRequestId, executionResourceRef, launch, initialInput})` starts a run. `findByLaunchRequestId`, `get(bindingId)`, `list({status})` and `terminate` manage runs, and `subscribeEventStream` offers turn, text and error events plus `onClosed` / `onError`.
  - **Tools and events.** App-owned agent tools receive `context.caller.bindingId` and `context.configuration`. Run events (`runFailed`, `runTerminated`, `runOrphaned`) arrive at least once. On the native runtime, `search_tools` finds per-run app tools since `autobyteus-54` (`02f76dacb0`).
  - **Settings.** `configurationFields` with `required: true` block entry in Studio until set; a required `secret` parses (2026-12-04). Standalone mode reads `NOT_SET` for an unset secret.
  - **Restart.** After an AutoByteus restart, runs are restored idle with the binding still `ATTACHED` (review MP-001).
  - **Distribution.** `autobyteus-46` is merged (`4a8c53c0f4`) and the empty listing is released: one package file `<id>-<version>.tar.gz` holding exactly one `applications/<id>/` folder, ≤ 100 MiB, downloadable without sign-in; entries by pull request; a maintainer releases on Ryan's word.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale and supporting evidence:
  - a complete application in a new repository: manifest with 5 settings and 7 tools, 6 stored tables, about 30 source files over backend, page and agent;
  - SR-008 itself touches about 20 of those files (runtime mode removed; page reads, posts groups, lead kind, product refusals, Quora, company signals);
  - the project scaffolding, the move out of the AutoByteus repository, and the framework evaluation.
- Architectural risk: `High`
- Risk rationale and supporting evidence:
  - a changed persisted store and changed contracts (tools, queries, settings);
  - a secret crosses the backend boundary into an external service (Tavily) on every search;
  - asynchronous run lifecycle with at-least-once events;
  - a new repository and a release artifact the listing consumes;
  - the user's Tavily credits are spent on every search.
- Escalation trigger if implementation or validation discovers new impact: a framework behavior that blocks a main journey is a prerequisite: its own Task first, not an app workaround. Examples: a required secret not blocking entry, or `resolveSecret` failing inside a tool handler.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Framework contracts, Brief Studio | contracts `execution-resources.ts`, `applications/brief-studio/**` | AGENT slot, app tools, run events, per-call services | Spines DS-001..DS-006 | — |
| Real-Codex contract prototype | `prototype/` (SR-002) | The result tools' shapes with 0 schema errors (8 leads, 5 drafts) | Tool shapes | — |
| Step-1 framework probe | `evidence/step1-framework-probe/` | AGENT slot, app tools in a Codex run, stream subscription, terminate all work. Run 2 submitted `[]` without searching | Spines; `queriesRun` guard | — |
| Restart behavior | `application-platform-lifecycle.ts:92`, `application-orchestration-recovery-service.ts:93-110`, `agent-run-service.ts:195-257` (MP-001) | Runs come back idle with `ATTACHED` bindings | DS-006 fails and terminates, with no re-subscription | — |
| npm registry; devkit from an empty folder | `npm view @autobyteus/application-*`; `/tmp/lr-devkit-probe/probe-app` (2026-12-03) | All four at 0.1.1; package valid; the tar lists exactly `./applications/probe-app/…` | Own repository with npm dependencies; release file recipe; lockfile committed | The engine check needs an AutoByteus installation (CI uses an extracted AppImage) |
| Environment quirk | `NODE_ENV=production` in this container | `npm install` skips devDependencies | README and CI use `npm ci --include=dev` | — |
| Settings declarations against the real parser | `prototype/sr009/configuration-fields.json`; `parseApplicationConfigurationFields`, `validateApplicationConfigurationValue` (contracts 0.1.1), 2026-12-04 | 5 fields parse, `tavilyApiKey` with `required: true`; 9 platform options. Earlier (sr005): refused `maxLeads` 0 and 2.5, an unknown platform, a tone outside the options, a 121-character name; **accepted** `platforms: []` | Required key; the app refuses an empty platform list at `startSearch` (FW-013) | — |
| Tool declarations against the real parser | `prototype/sr009/agent-tools.json`; `parseApplicationAgentToolDeclarations` (`application-agent-tools.js:86-152`), 2026-12-04 | Strings allow only `type`, `description`, `enum`, `pattern`; arrays only `items`. All 7 parse |
| Tool names against the platform's own tools | Standalone host start (implementation engineer, 2026-12-04): "application tool 'read_page' collides with a platform/static Agent Tools MCP adapter"; `application-definition-runtime-readiness.ts:47-55`; `browser-tool-contract.ts:8` (`READ_PAGE_TOOL_NAME`); the 30 `*TOOL_NAME*` constants in `autobyteus-server-ts/src` | The platform refuses to run an app whose tool name equals a static platform tool. Neither the parser nor `validate --target package` checks this. None of the 7 SR-009 names is among the 30 | `read_web_page`; FW-017 | The constants list may not be complete; the node start in validation is the proof | Lengths and list sizes are handler refusals (FW-016) | — |
| Tavily search | `POST https://api.tavily.com/search` (basic, 5 results, `include_domains` reddit/HN, `time_range` year), 1.3 s, 2026-12-03 | Results carry `url`, `title`, `content` (110–145 characters at basic depth), `score`, `raw_content` | Store `url`/`title`/`content` per result; quote check against title + content; advanced depth for posts | Advanced-depth `content` length on X and LinkedIn; measured in validation |
| Hack-day pipeline | `lead-radar/src/tavily.js`, `steps/profile.js:9-16`, `steps/leads.js:51-54`, `steps/companies.js:15-17`, `steps/score.js`, `quote.js` (read 2026-12-04) | Every Tavily parameter, the source groups, the own-domain and names-product exclusions, the kinds, signals and score scale, the quote rule (normalize case, quotes, ellipses, markdown; the quote, or each `…`-separated part of at least 8 characters, inside title + content) | The Tavily request table, the `posts` groups, the lead refusals, `read_web_page`, kinds and signals, the ported quote rule | — |
| Settings visibility to the page | `docs/custom-application-development.md` (configuration section) | A save "is seen on the next call, without reloading the application"; no frontend configuration API | The page re-reads `getSettings` on load, on focus and before starting (FW-015) | — |
| Required fields | the same docs page; contracts `parseApplicationConfigurationFields` | Studio blocks entry until required fields are valid; standalone mode reads an unset secret as `NOT_SET` | `startSearch` still refuses `NOT_SET` (standalone, and a key removed after entry) | — |
| The listing, merged | `origin/personal` @ `4a8c53c0f4`: the listing README; docs "Ask for a listing entry"; `gh release view listing -R AutoByteus/autobyteus-applications` | Entry fields: `id`, `name`, `description`, `publisher`, `version`, `icon` (data URL ≤ 65,536 characters), `translations`?, `requires` {`manifestVersion`, `frontendSdkContractVersion`, `backendDefinitionContractVersion`}, `packageUrl`, `sha256`. Pull request with checks; a maintainer releases on Ryan's word | DS-007's last steps; the repository is public at the first release (DEC-015) | — |
| The implemented app | `autobyteus-lead-radar` @ `54c3ee1`; `grep -rln "search_mode\|searchMode\|no_web_search\|search_web\|read_url"` (2026-12-04) | The runtime-mode code lives in the 16 source files listed under Current-State Read; a Tavily stub already exists for tests | Removal Plan; tests keep using the stub | — |

## Intended Change

Lead Radar is the hack-day app converted into an AutoByteus application, **with the same behavior** (DEC-001, DEC-020). It lives in its own repository, `AutoByteus/autobyteus-lead-radar`, builds on the published SDKs and releases a package file that the AutoByteus listing installs.

- Every web access goes through Lead Radar's Tavily tools, with the user's own Tavily key from the vault. The key is required; there is no runtime web search and no fallback.
- The agent on the user's chosen runtime and model does what the hack day's LLM steps did (profile, queries, scoring, drafts, companies). Lead Radar's backend does what the hack day's code did: the Tavily calls with the hack day's parameters, the source rules, the quote check.
- Kept from SR-006: settings, search lifecycle, restart recovery, drafts with decisions, the `queriesRun` guard, the disclosure rule, companies, the listing release.
- Within the framework the two-model comparison and its cost stay out (DEC-003).

The AutoByteus branch keeps only the ticket documents and the framework evaluation.

## Change Scope (Mandatory)

- In scope: UC-001..UC-010.
  - Repository `AutoByteus/autobyteus-lead-radar`: the whole application, `DESIGN.md`, README, a CI check, the release recipe. `TESTING.md` comes from API/E2E and `RELEASE.md` from delivery. SR-008 changes the implemented app as listed in the Removal Plan and the file mapping.
  - AutoByteus branch `codex/lead-radar-application`: `applications/lead-radar/**` and its `pnpm-lock.yaml` importer are removed (moved); the ticket folder (documents, `framework-evaluation.md`).
  - Lead Radar's listing entry (a pull request on `AutoByteus/autobyteus-applications`), made by delivery at the first release, on Ryan's word.
- Derived consumers: N/A. No released stored or shared structure changes (Persisted Data below).
- Deliberately left alone:
  - the platform (server, web, SDKs, devkit, the listing's code and checks);
  - Brief Studio and Socratic Math Teacher;
  - the hack-day repository `ryan-zheng-teki/lead-radar`, its `.env`, and Task `-8`'s demo.
- Follow-ups: framework findings FW-001..FW-016 are REQ-010 deliverables. `follow-ups.md` FU-001..FU-007 (none urgent).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC | Trigger | Existing Behavior | Change | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001, REQ-013 / AC-001, AC-015 | Install from the list or from a file | Listing and file install (`-46`) | New repository, release file, listing entry | DS-007 |
| BEH-002 | User | REQ-002, REQ-003, REQ-012 / AC-002, AC-003, AC-013 | Setup page, Configure panel; page load | Host setup renders `configurationFields` (`-37`); SR-006 app has an optional key | Key required; Quora; `getSettings` without a mode | Host (unchanged) → DS-005 |
| BEH-003 | User | REQ-004..006, REQ-008, REQ-014, REQ-015 / AC-004, AC-005, AC-008, AC-009, AC-013, AC-014, AC-016, AC-017 | Find leads | SR-006 app: runtime or Tavily mode | Tavily only; `read_web_page`; `posts` groups; lead kind; own-domain and names-product refusals; hack-day company signals; quote check over title + content for every lead | DS-001, DS-008, DS-002, DS-003 |
| BEH-004 | User | REQ-007 / AC-006 | Draft actions | Implemented | Unchanged | DS-004 |
| BEH-005 | User | REQ-009 / AC-007 | Reopen; AutoByteus restart | Implemented | Unchanged rules; kind shown | DS-005, DS-006 |
| BEH-006 | Operational | REQ-010 / AC-011 | Build | Findings FW-001..016 | Evaluation written | Document |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `prototype/` (SR-002) | Contract validation against real Codex | REQ-004..006 | The agent side of the result tools | Evidence |
| `prototype/sr009/configuration-fields.json` | The 5 settings (key required, 9 sites), checked with the real parser | REQ-002 | Copied into `application.json` | Current |
| `prototype/sr009/agent-tools.json` | The 7 tool declarations, checked with the real parser | REQ-004, REQ-005, REQ-014, REQ-015, AC-014, AC-017 | Copied into `application.json` | Current |
| `prototype/sr008/*` | SR-008's declarations (`read_page`) | — | Replaced by `sr009` (the rename only) | History |
| `prototype/sr005/*` | SR-006's declarations | — | Replaced by `sr008` | History |
| `evidence/step1-framework-probe/` | AGENT slot, app tools, stream, terminate | UNK-001 | Proves the framework paths the design rests on | Evidence |
| The hack-day code (read only) | The behavior being converted | DEC-020 | Source of every Tavily parameter and rule | Authority for behavior |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature` (a converted application in its own project), with a behavior correction to the implemented SR-006 app.
- Current design issue found: `Yes`, in SR-006's intended behavior, not its structure: the runtime-search mode and the optional key changed the hack-day behavior. Ryan corrected it (DEC-001). The owners stay.
- Structural triggers that fire:
  - **Data contract (17):** a required secret, a new tool, changed tool inputs, changed and removed columns. Designed and validated first (below).
  - **Persisted-data transition (5):** migration `001` changes. `Not Affected`: no released data exists (below).
  - **Repeated coordination (13):** "the settings for a new search" is needed at start, the page summary and the Tavily tools. One owner, `SearchSettingsService`, reads the configuration. After start, tools read the search's **snapshot**.
  - **Derived data (11):** one owner each for the quote check (`SearchResultService`), the stage (`SearchReadService`) and the platform groups and domains (`domain/platforms.ts`).
  - **Behavior by absence (13):** a missing or unreadable key is a refusal at start and a `tavily_failed` during a search, never a silent switch to another search. `target_domain` absent means "site search not possible yet", refused with a reason, not guessed.
  - **Legacy cleanup (8):** the runtime mode is removed everywhere, with no flag, column or branch left (Removal Plan). The copy under the AutoByteus repository is removed.
  - **Capability-area reuse (4):** `context.configuration` for settings and the vault; the devkit's pack for the release file.
  - **Hidden dependency (16):** services are created per call from the handler context. The one module-level map, in the run monitor, is the deviation below.
- Deliberate deviations:
  - **Principle 16:** `SearchRunMonitor` keeps a module-level map of open stream subscriptions per watched search, inside the worker. Accepted in ARCH-REV-002: the worker process is the subscriptions' real lifetime; only `watch` fills the map; `unwatch` of an absent entry is an idempotent no-op; it hides no cycle.
- Root cause classification: `Requirement Gap` (intended behavior), corrected by SR-007.
- Refactor needed now: `No`. The removal shrinks owners; `read_web_page` joins TavilySearchService, the only owner of Tavily calls.
- Evidence: the ARCH-REV-004 pass; the implemented app's grep; the hack-day code.
- Design response: remove the mode; extend TavilySearchService (`read_web_page`, `posts` groups, `site`, `news`) and SearchResultService (kind, refusals); change platforms and signals.
- Intentional deferrals and residual risk:
  - live activity display (FW-005);
  - the Claude-runtime proof depends on a Claude login (AC-010);
  - a search interrupted by a restart is failed, not resumed (accepted in SR-001).

## Terminology

App-domain words, used the same in code, tables, tools and UI. The list is also in the new repository's `DESIGN.md` (Terminology), which implementation updates.

| Word | Meaning |
| --- | --- |
| **Search** | One Lead Radar request for one target; owns one agent run |
| **Target** | What the user typed: a website URL or a product name |
| **Target domain** | The product's own domain, from the target URL or the profile's website; used for the site search and the own-site refusal |
| **Settings** | The user's Lead Radar configuration: tone, disclosure name, platforms, max leads, Tavily key |
| **Platform** | A site to search (Reddit, Hacker News…). Inside this app, never the AutoByteus platform |
| **Platform group** | `discussion` or `article`: how many results a posts search asks for per site group (the hack day's source groups) |
| **Profile** | The agent's description of the target product |
| **Page read** | One `read_web_page` call: the text of one page through Tavily, for the profile only; not recorded |
| **Stage** | Where a running search is: `reading_product`, `finding_posts` or `writing_drafts`. Derived, not stored |
| **Lead** | One public post by a person, with source URL, kind, quote, score, reason and quote check |
| **Lead kind** | `asking`, `complaining`, `discussing`, `article` or `competitor` |
| **Quote check** | `verified` \| `unverified`: whether the quote was found in the title and text that Lead Radar's Tavily search returned for that URL |
| **Company** | A target company (buyer side) showing a buying signal: `hiring`, `adopting`, `struggling` or `funding` |
| **Draft** | A suggested reply to one lead, with a decision |
| **Disclosure line** | The sentence in every draft that says the writer works on the product |
| **Tavily query** | One `search_tavily` call (scope `posts`, `site`, `news` or `web`) and its results, recorded for source and quote checks and for the skipped-search guard |
| **Failure kind** | Why a search failed; one per cause (table below) |

## Section Fill Order

Followed: contract, then spines, then owners and files.

## Legacy Removal Policy (Mandatory)

- Obsolete paths and files in scope:
  - the runtime search mode in the implemented app (every item in the Removal Plan);
  - `applications/lead-radar/**` in the AutoByteus repository and its `pnpm-lock.yaml` importer (moved; nothing keeps a second copy);
  - none for the licence: DEC-016 is Apache-2.0 (Ryan, 2026-12-04).
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`. No runtime search remains as a fallback (Ryan, 2026-12-04).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. The settings and tool declarations are also in `prototype/sr009/*.json` (checked with the real parsers, 2026-12-04), which implementation copies into `application.json`.
- Shown to the user: the behavior (Tavily required, no runtime search, the hack-day details) was approved by Ryan on 2026-12-04. No contract decision needs him: nothing is hard to undo (no released data).

### 1. Settings (`application.json` `configurationFields`; boundary: Studio setup → platform storage/vault → backend)

| Key | Kind | Rule | Default | Read by |
| --- | --- | --- | --- | --- |
| `disclosureName` | text | optional, ≤ 120 | none | SearchSettingsService → search snapshot → launch message, disclosure rule |
| `draftTone` | choice `friendly` \| `professional` \| `short` | required | `friendly` | SearchSettingsService → snapshot → launch message |
| `platforms` | multiChoice of `reddit`, `hackernews`, `indiehackers`, `stackoverflow`, `quora`, `x`, `linkedin`, `devto`, `medium` | required. **The app refuses an empty list** at start, because the platform accepts `[]` (FW-013) | all 9 | SearchSettingsService → snapshot → launch message, TavilySearchService (domains) |
| `maxLeads` | number, integer 1–20 | required | 20 | SearchSettingsService → snapshot → launch message, `submit_leads` limit |
| `tavilyApiKey` | secret | **required**: Studio blocks entry until it is set | — | SearchSettingsService (state only); TavilySearchService (`resolveSecret`, the only reader of the value) |

Platform → group and domains (owned by `domain/platforms.ts`; the groups are the hack day's `DISCUSSION_SOURCES` and `ARTICLE_SOURCES`):

| Platform | Group | Domains |
| --- | --- | --- |
| `reddit` | discussion | `reddit.com` |
| `hackernews` | discussion | `news.ycombinator.com` |
| `indiehackers` | discussion | `indiehackers.com` |
| `stackoverflow` | discussion | `stackoverflow.com` |
| `quora` | discussion | `quora.com` |
| `x` | discussion | `x.com`, `twitter.com` |
| `linkedin` | article | `linkedin.com` |
| `devto` | article | `dev.to` |
| `medium` | article | `medium.com` |

### 2. Stored records (app SQLite; one migration `001_create_lead_radar_tables.sql`)

`searches`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `search_id` TEXT PK | UUID of the search; also the agent run's `launchRequestId` | startSearch | everything; tool and event handlers via `binding.launchRequestId` |
| `target` TEXT | What the user typed (trimmed, 1–300 characters) | startSearch | UI list and detail; launch message |
| `target_domain` TEXT NULL | The product's own domain, lower case, without `www.`. Set at start when the target is a URL target: it has an `http(s)://` scheme, or it is a bare `name.tld` without spaces (`cal.com`, `cal.com/pricing`); anything with a space is a product name. Otherwise set from `submit_profile`'s `website` | startSearch; submit_profile (only while null) | `search_tavily` scope `site`; the own-domain lead refusal |
| `status` TEXT | `running` \| `done` \| `failed` | startSearch (`running`), submit_drafts (`done`), failure rules (`failed`) | UI; state rules in all writers |
| `created_at` TEXT | ISO time started | startSearch | UI list order and duration |
| `finished_at` TEXT NULL | ISO time it became done or failed | the same writers as `status` | UI duration |
| `failure_kind` TEXT NULL | One of 7 kinds (failure-rules table): `launch_failed`, `agent_reported`, `incomplete`, `run_failed`, `stopped`, `interrupted`, `tavily_failed` | failure rules (one kind per cause) | UI chooses the message and fix text per kind |
| `failure_message` TEXT NULL | Detail (fixed text, the agent's message or the run error) | failure rules | UI |
| `draft_tone` TEXT | Tone used for this search | startSearch (from settings) | launch message; UI detail |
| `disclosure_name` TEXT NULL | Name used for this search | startSearch | launch message; disclosure rule; UI detail |
| `platforms_json` TEXT | JSON array of the platform values used (≥ 1) | startSearch | launch message; TavilySearchService (`posts` domains); UI detail |
| `max_leads` INTEGER 1–20 | Lead limit for this search | startSearch | `submit_leads` limit; launch message; UI detail |
| `product_name`, `summary`, `ideal_customer` TEXT NULL | Profile | submit_profile | UI profile; stage; the product-name lead refusal |
| `problems_json`, `pain_phrases_json` TEXT NULL | Profile lists (JSON arrays of strings) | submit_profile | UI profile |
| `website` TEXT NULL | The product's own site, as the profile gave it (`^https?://`) | submit_profile | `getSearch` `profile.website`; source of `target_domain` while it is null |
| `leads_submitted_at` TEXT NULL | When the lead list arrived (it may be empty) | submit_leads | stage; submit_drafts precondition |
| `queries_run_json` TEXT NULL | JSON array of the queries the agent reports it ran | submit_leads | UI ("Queries tried", shown with 0 leads) |

There is no `stage` column: one owner, `SearchReadService`, derives it as `reading_product` (`product_name IS NULL`), `finding_posts` (`leads_submitted_at IS NULL`) or `writing_drafts`. There is no `binding_id` either: `findByLaunchRequestId(search_id)` finds the run. There is no search-mode column: every search uses Tavily.

`leads`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `lead_id` TEXT PK | UUID | submit_leads | drafts FK; UI keys |
| `search_id` TEXT FK | Owning search | submit_leads | reads |
| `position` INTEGER | Order the agent submitted it (tie-break) | submit_leads | ordering |
| `url` TEXT | Source URL, `^https?://`; unique per search; one of this search's recorded `posts` result URLs | submit_leads | UI link; submit_drafts lookup |
| `platform`, `title`, `quote`, `reason` TEXT | As shown | submit_leads | UI card |
| `kind` TEXT | `asking` \| `complaining` \| `discussing` \| `article` \| `competitor` (the hack day's kinds) | submit_leads | UI chip |
| `author`, `posted_at` TEXT NULL | Optional | submit_leads | UI card |
| `score` INTEGER 0–10 | Fit score | submit_leads | ordering; UI pill; draft rules |
| `quote_check` TEXT `verified` \| `unverified` | `verified`: the quote is found (hack-day rule) in the title + content of any recorded result for this URL that does not name the product; otherwise `unverified` | submit_leads (SearchResultService, the one owner of the check) | UI label |

`drafts`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `draft_id` TEXT PK | UUID | submit_drafts | commands |
| `lead_id` TEXT FK UNIQUE | One draft per lead | submit_drafts | UI pairs the draft with its lead |
| `text` TEXT | The agent's draft | submit_drafts | UI; copy |
| `edited_text` TEXT NULL | The user's edit | saveDraftEdit | UI shows and copies this one when present |
| `decision` TEXT | `pending` \| `approved` \| `rejected` | submit_drafts (`pending`), setDraftDecision | UI |
| `decided_at` TEXT NULL | Last decision time | setDraftDecision | UI |

`companies`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `company_id` TEXT PK | UUID | submit_companies | UI key |
| `search_id` TEXT FK | Owning search | submit_companies | reads |
| `position` INTEGER | Agent's order | submit_companies | ordering |
| `name` TEXT | Organization name | submit_companies | UI |
| `website` TEXT NULL | `^https?://`, when known | submit_companies | UI link |
| `signal` TEXT `hiring` \| `adopting` \| `struggling` \| `funding` | Buying signal (the hack day's signals) | submit_companies | UI chip |
| `reason` TEXT | One line, based on the source result | submit_companies | UI |
| `source_url` TEXT | One of this search's recorded result URLs (any scope), not on `target_domain` | submit_companies | UI link |

`tavily_queries`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `tavily_query_id` TEXT PK | UUID | TavilySearchService | — (key) |
| `search_id` TEXT FK | Owning search | TavilySearchService | guard, checks |
| `scope` TEXT `posts` \| `site` \| `news` \| `web` | What was searched (outcomes table below) | TavilySearchService | `submit_leads` (leads only from `posts` results; empty-list guard) |
| `query` TEXT | The query text | TavilySearchService | — (an audit record in the DB; the UI shows the agent's `queriesRun`) |
| `ran_at` TEXT | Time | TavilySearchService | ordering |

Only answered searches are recorded. A `posts` search is one query with up to two Tavily requests (discussion and article groups); both requests' results go under that one query. `read_web_page` is not recorded: its text informs the profile only, and leads and companies cannot cite it.

`tavily_results`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `tavily_query_id` TEXT FK | The query that returned it | TavilySearchService | scope lookup |
| `search_id` TEXT FK | Owning search (denormalized for the lookup by URL) | TavilySearchService | lead and company source checks; quote check; product-name refusal |
| `url` TEXT | Result URL as returned | TavilySearchService | the URL match, after normalizing: lower-case scheme and host without `www.`, no fragment, no trailing `/`, **query string kept**. The hack day's `normalizeUrl` also dropped the query, which would make every Hacker News `item?id=N` one URL; that part is not ported |
| `title` TEXT | Result title | TavilySearchService | quote check; product-name refusal; returned to the agent |
| `content` TEXT | The excerpt Tavily returned (what the agent saw) | TavilySearchService | quote check; product-name refusal |

### 3. Agent tools (`application.json` `agentTools`; boundary: agent run → app backend)

Declarations: `prototype/sr009/agent-tools.json` (7 tools). Common rules for every tool:
- The handler resolves the search through `agentExecution.get(caller.bindingId).launchRequestId`. An unknown binding throws (a loud error).
- Every other refusal is an `isError: true` result with the refusal text, and nothing is written.
- "Not running" means the search's status is not `running`; its text is "This search is no longer running." It is checked first.
- Each successful write notifies `search-changed`.

| Tool | Input | Accepted when (checks in this order) | Effect | Refusal (tool error text) |
| --- | --- | --- | --- | --- |
| `submit_profile` | `productName`, `summary`, `idealCustomer`: string; `problems`, `painPhrases`: string[]; `website`? (pattern `^https?://`) | running; `leads_submitted_at` null | Sets the profile (a repeated call replaces it). Sets `target_domain` from `website` while it is null | not running / "Leads were already submitted." |
| `read_web_page` | `url` (pattern `^https?://`) | running | TavilySearchService calls Tavily extract (basic) and returns the page text, cut to 7,000 characters. Not recorded | not running / "Tavily could not read this page." (no content) / Tavily outcomes below |
| `search_tavily` | `query`: string (pattern `\S`; ≤ 400 characters, checked by the handler); `scope`: `posts` \| `site` \| `news` \| `web` | running; query ≤ 400 characters; for `site`, `target_domain` is set | Calls Tavily (table below); on an answer records the query and results and returns `[{url, title, content}]` as JSON text | not running / "The query is longer than 400 characters." / "The product's website is not known yet: search the web for it, or put it in your profile." |
| `submit_leads` | `leads`: [{`url` (pattern `^https?://`), `platform`, `title`, `quote`, `reason`: string; `kind`: `asking` \| `complaining` \| `discussing` \| `article` \| `competitor`; `score`: integer 0–10; `author`?, `postedAt`?: string}]; `queriesRun`: string[] (required) | running; profile set; at most `max_leads` leads; URLs unique; every URL is a recorded `posts` result of this search; no URL on `target_domain` or a subdomain (skipped while `target_domain` is null); for each lead, at least one recorded result for its URL does not name the product in its title + content (`product_name` of ≥ 4 characters as a whole word, case-insensitive), so a lead is refused only when every recorded result for it names the product, as in the hack day, where one non-naming result let a post in; when `leads` is empty: `queriesRun` non-empty and at least one `posts` query recorded | Replaces the lead list, with each lead's `quote_check`; stores `queries_run_json`; sets `leads_submitted_at` | not running / "Submit the profile first." / "At most N leads; you sent M." / "Duplicate url: …" / "Not from your posts searches: …. Use a url from search_tavily scope posts." / "This post is on the product's own site: …" / "This post already names the product: …" / "Run your searches first: an empty list needs the queries you ran." / "Search with search_tavily scope posts before reporting no leads." |
| `submit_companies` | `companies`: [{`name`, `reason`: string; `signal`: `hiring` \| `adopting` \| `struggling` \| `funding`; `sourceUrl` (pattern `^https?://`); `website`? (pattern `^https?://`)}] | running; profile set; at most 5 companies (handler); every `sourceUrl` is a recorded result URL of this search (any scope); no `sourceUrl` on `target_domain` or a subdomain (skipped while it is null), because the hack day dropped the product's own pages before picking companies | Replaces the company list | not running / "Submit the profile first." / "At most 5 companies; you sent M." / "Use a source link from your search results: …" / "This source is on the product's own site: …. Use a result about the company." |
| `submit_drafts` | `drafts`: [{`leadUrl`, `text`: string}] (may be empty) | running; leads submitted; every `leadUrl` is a submitted lead's URL; every drafted lead scores ≥ 5; no lead drafted twice; every draft has the disclosure line; the number of drafts is min(5, number of leads scoring ≥ 5) | Inserts the drafts (`pending`); sets `done` and `finished_at`. The run monitor terminates the run at the turn end, not inside this call | not running / "Submit the leads first." / "Unknown leadUrl: …" / "Lead … scores below 5." / "Duplicate draft for leadUrl: …" / "Each draft needs a disclosure line containing the word 'disclosure'." / "Each draft's disclosure line must name NAME." / "Write exactly K drafts, one for each of the best leads scoring 5 or more." |
| `report_search_failure` | `message`: string (pattern `\S`) | running | `failed` with `failure_kind` `agent_reported`, through the single conditional writer of the failure rules. The run monitor terminates the run at the turn end | not running |

**Disclosure rule (REQ-005, AC-013).** Each draft text must contain the word "disclosure" (case-insensitive). When the search's `disclosure_name` is set, it must also contain that name (case-insensitive).

**Tavily requests** (`TavilySearchService`; the hack day's parameters):

| Call | Request |
| --- | --- |
| `search_tavily` `posts` | Up to two requests, both `search_depth: advanced`, `time_range: year`: the selected discussion-group domains with `max_results: 8`, and the selected article-group domains with `max_results: 4`. A group with no selected platform is skipped. The tool result lists the discussion-group results before the article-group results (the hack day's discussion first) |
| `search_tavily` `site` | `include_domains: [target_domain]`, `max_results: 5`, basic |
| `search_tavily` `news` | `topic: news`, `max_results: 8`, basic |
| `search_tavily` `web` | unrestricted, `max_results: 8`, basic |
| `read_web_page` | `extract`, `extract_depth: basic`, one URL; the result's `raw_content` |

**Tavily outcomes** (for `search_tavily` and `read_web_page`; timeout 30 s per request):

| Outcome | What the service does | Tool result |
| --- | --- | --- |
| 200 with a parsable body | `search_tavily`: records the query and all results; `read_web_page`: nothing recorded | Results as JSON / the page text. For `posts`, the answer counts when at least one of the two requests answered and neither got 401, 432 or 433. An empty result list is a valid answer, and is recorded |
| Key `NOT_SET` or `UNAVAILABLE` at call time | Fails the search `tavily_failed`: "Lead Radar could not read your Tavily key during this search. Check it in Lead Radar's settings." | "The search has stopped: " + that message |
| 401 (in either `posts` request, even if the other answered; it wins over 432/433) | Fails the search `tavily_failed`: "Tavily refused your API key. Replace it in Lead Radar's settings." | "The search has stopped: " + that message |
| 432, 433 (in either `posts` request, even if the other answered) | Fails the search `tavily_failed`: "Your Tavily plan has no credits left. Add credits at Tavily, or try again when your credits renew." | "The search has stopped: " + that message |
| 400 | Nothing written | "Tavily could not run this query; change the query." |
| Any other status (403, other 4xx, 429, 5xx), a network error, a timeout or an unparsable body | Nothing written | "Tavily did not answer; try again in a moment. After three failed tries, call report_search_failure." |

No outcome returns or logs the key or Tavily's error body.

Order the agent follows (instructions):
1. Read the product: `read_web_page` on the target URL, plus `search_tavily` `site` (or `web` for a product name).
2. `submit_profile`.
3. 4–6 `search_tavily` `posts` queries in the people's own words, without the product name (the hack day's query rule).
4. `submit_leads`.
5. `search_tavily` `news` / `web` for companies, then `submit_companies` (optional; a refusal does not stop the search).
6. `submit_drafts`.

### 4. Frontend ↔ backend (queries, commands, notification)

| Name | Input | Output |
| --- | --- | --- |
| query `getSettings` | — | `{draftTone, disclosureName, platforms, maxLeads, tavilyKey: "set" \| "notSet" \| "unavailable"}`: what a new search would use; a new search is refused unless `tavilyKey` is `set`. The key itself is never returned |
| query `listSearches` | — | `[{searchId, target, productName, status, createdAt, finishedAt, leadCount}]`, newest first |
| query `getSearch` | `{searchId}` | `{searchId, target, status, stage, createdAt, finishedAt, failureKind, failureMessage, settings: {draftTone, disclosureName, platforms, maxLeads}, profile: {productName, summary, problems, idealCustomer, painPhrases, website} \| null, queriesRun: string[] \| null, leads: [{leadId, url, platform, kind, title, author, postedAt, quote, quoteCheck, score, reason, draft: {draftId, text, editedText, decision, decidedAt} \| null}], companies: [{companyId, name, website, signal, reason, sourceUrl}]}`. Leads are ordered by score descending, then position; companies by position |
| command `startSearch` | `{target}` | `{searchId}`, also when the launch then failed (the search shows `failed` / `launch_failed`). Refusals, checked in this order, write no row: empty target or longer than 300 characters ("Type a website or product name, up to 300 characters."); no platform selected ("Choose at least one site to search in Lead Radar's settings."); Tavily key `NOT_SET` ("Add your Tavily API key in Lead Radar's settings."); Tavily key `UNAVAILABLE` ("Lead Radar cannot read your Tavily key right now. Try again in a moment."); slot not runnable (the message from `requireRunnable`) |
| command `stopSearch` | `{searchId}` | — ; writes `failed` / `stopped` first (only if `running`), then terminates the run |
| command `saveDraftEdit` | `{draftId, text}` (non-empty) | — |
| command `setDraftDecision` | `{draftId, decision: approved \| rejected \| pending}` | — |
| notification topic `search-changed` | `{searchId}` | The page re-reads `getSearch` / `listSearches` |

Copy is a browser action (the clipboard gets `editedText ?? text`); nothing is stored for it.

### 5. The launch message (boundary: backend → agent; text)

`SearchLaunchService` builds it from the search row only:

```text
Find leads for this target: https://cal.com
Settings for this search:
- Sites to search: reddit.com, news.ycombinator.com, indiehackers.com, quora.com
- Maximum leads: 10
- Draft tone: short
- Disclosure line: put a line starting "disclosure:" in every draft, naming yourself as Ryan, who works on the product.
- Web access: only Lead Radar's tools read_web_page and search_tavily. Do not use any other web search or page reader.
```

Without a disclosure name, the disclosure line reads: "put a line starting "disclosure:" in every draft, saying you work on the product."

### Identities, relationships, invariants

- **Identity.** `search_id` identifies a search and its one agent run (`launchRequestId`).
- **References** are stored on the child side:

  | Child | Parent | Cardinality |
  | --- | --- | --- |
  | `leads.search_id` | searches | 1:0..20 |
  | `drafts.lead_id` | leads | 1:0..1 |
  | `companies.search_id` | searches | 1:0..5 |
  | `tavily_queries.search_id` | searches | 1:n |
  | `tavily_results.tavily_query_id` | tavily_queries | 1:0..12 |
- **Settings are fixed at start.** Later changes in the Configure panel affect only new searches.
- **Every lead and company cites a recorded Tavily result of its own search.** Leads cite `posts` results only; companies may cite any scope.
- **The quote check is computed once,** when leads are written, from the rows recorded before that write.
- **The key value** exists only inside `TavilySearchService` calls, between `resolveSecret` and the `fetch`. It is never stored, logged, returned or put in an error message.
- **Lifecycle.** `running` → `done` (only via `submit_drafts`) or `failed` (one of 7 kinds). Terminal states never change:
  - every writer of the status is one conditional statement, `UPDATE searches SET … WHERE search_id = ? AND status = 'running'`;
  - a writer notifies only when it changed a row, and every transition notifies;
  - leads, companies, drafts, Tavily rows and `target_domain` are written only while `running`;
  - draft decisions can change at any time after the search is done.
- **Deletion:** none in scope.

#### Failure rules: one cause, one kind

| Signal (while the search is `running`) | Kind | Message shown | Then |
| --- | --- | --- | --- |
| `startSearch` refusal (target, platforms, key not set or unreadable, `requireRunnable`) | — (no row written) | the refusal text, in the form | — |
| `startAgent` throws, and `findByLaunchRequestId(searchId)` finds no binding | `launch_failed` | the error | — |
| `startAgent` throws, but a binding exists | none (stays `running`) | — | watch the binding |
| `report_search_failure` | `agent_reported` | the agent's message | terminate at the turn end |
| `search_tavily` or `read_web_page`: key missing or unreadable, Tavily 401, 432 or 433 | `tavily_failed` | the fixed message for the cause | terminate at the turn end |
| stream `TURN_COMPLETED` | `incomplete` | "The agent finished without delivering results." | terminate the run |
| stream `TURN_INTERRUPTED` | `stopped` | "The run was interrupted." | terminate the run |
| stream `ERROR`, or the stream closes (`onClosed` / `onError`) | `run_failed` | the stream's message or close reason | terminate the run |
| `subscribeEventStream` itself throws | `run_failed` | "Lead Radar could not follow the run." | terminate the run |
| run event `runFailed` | `run_failed` | `binding.lastErrorMessage` | — |
| run event `runTerminated` | `run_failed` | "The run ended before delivering results." | — |
| run event `runOrphaned` | `interrupted` | "The search was interrupted: AutoByteus or the Lead Radar app restarted while it was running." | — |
| `stopSearch` | `stopped` | "You stopped this search." | terminate the run |
| worker start (`lifecycle.onStart`) | `interrupted` | the same text as `runOrphaned` | terminate its run if a binding is `ATTACHED` |

When the search is already `done` or `failed`, a stream turn end (`TURN_COMPLETED` / `TURN_INTERRUPTED`) makes the monitor terminate the run and stop watching. This is how a completed or agent-failed search frees its run outside the tool call. Every other signal for a terminal search changes nothing.

`terminate` is called only for a binding whose status is `ATTACHED`. After any end of a run, the stream closes and a `runTerminated` event follows; those later signals find a terminal search and do nothing.

### Examples

```json
// search_tavily posts input and result text
{"query": "looking for a scheduling tool that handles time zones", "scope": "posts"}
[{"url":"https://www.reddit.com/r/globalwork/comments/1tda0xy/tools_for_managing_time_zones/","title":"Tools for managing time zones…","content":"…we keep double-booking calls because nobody knows whose 9am it is…"}]
```

```json
// submit_leads input (shortened)
{"leads":[{"url":"https://www.reddit.com/r/globalwork/comments/1tda0xy/tools_for_managing_time_zones/","platform":"Reddit",
 "title":"Tools for managing time zones","quote":"we keep double-booking calls because nobody knows whose 9am it is",
 "kind":"complaining","score":9,"reason":"Team lead describing the exact scheduling pain"}],
 "queriesRun":["looking for a scheduling tool that handles time zones","booking software for salons recommendation"]}
```

```json
// submit_leads with a url that no posts search returned: refused
{"leads":[{"url":"https://www.reddit.com/r/foo/comments/abc/","…":"…"}],"queriesRun":["…"]}
// → "Not from your posts searches: https://www.reddit.com/r/foo/comments/abc/. Use a url from search_tavily scope posts."
```

```json
// a draft for a search with disclosure_name "Ryan": accepted
{"leadUrl":"https://www.reddit.com/r/globalwork/comments/1tda0xy/tools_for_managing_time_zones/",
 "text":"We had the same 9am mess across time zones… (disclosure: I'm Ryan and I work on Cal.com)"}
```

```text
searches row, Tavily edge state:
  status=failed, failure_kind=tavily_failed,
  failure_message="Tavily refused your API key. Replace it in Lead Radar's settings."
leads rows: url=…/1tda0xy/…, kind=complaining, quote_check=verified
            url=…/news.ycombinator.com/item?id=…, kind=asking, quote_check=unverified
```

```json
// getSettings, key not set (standalone host)
{"draftTone":"friendly","disclosureName":null,"platforms":["reddit","hackernews","indiehackers","stackoverflow","quora","x","linkedin","devto","medium"],"maxLeads":20,"tavilyKey":"notSet"}
```

### Data Contract Validation

| # | Use Case / Scenario | Flow Step (refusals included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- | --- |
| 1 | UC-002 / SCN-002 | Page load: `getSettings` | configuration snapshot | — | Yes |
| 2 | UC-002 | Studio: Tavily key empty → entry blocked (host rule for a required field) | — | — | Yes (docs; required secret parses) |
| 3 | UC-003 / SCN-003 | startSearch("https://cal.com"), key `SET`: settings → `requireRunnable` → insert `running` (snapshot, `target_domain` cal.com) → `startAgent(launchRequestId = searchId)` → watch | configuration, slot | `searches` running | Yes |
| 4 | UC-003 | startSearch("Cal.com scheduling"): `target_domain` null until the profile gives `website` | configuration | `searches` running | Yes |
| 5 | UC-007 | startSearch: empty target / `platforms` `[]` / key `NOT_SET` / key `UNAVAILABLE` / slot not runnable → refused | configuration, slot | nothing | Yes (FW-013 measured) |
| 6 | UC-007 | startSearch, `startAgent` throws, no binding | `findByLaunchRequestId` | failed / `launch_failed` | Yes |
| 7 | UC-007 | startSearch, `startAgent` throws after a binding was made | `findByLaunchRequestId` | stays running; watched | Yes |
| 8 | UC-003 | `read_web_page(https://cal.com)` | key | — (text returned) | Yes (hack-day `extract`) |
| 9 | UC-003 | `search_tavily(site)` with `target_domain` set; refused while it is null | `target_domain` | `tavily_queries`, `tavily_results` | Yes |
| 10 | UC-003 | agent `submit_profile` with `website` | search | profile fields; `target_domain` if null | Yes |
| 11 | UC-003 | `submit_profile` after leads → refused | `leads_submitted_at` | — | Yes |
| 12 | UC-003 | `search_tavily(posts)` with 4 platforms selected (both groups) | platforms | one query; results of both requests | Yes (Tavily shape measured; hack-day parameters) |
| 13 | UC-007 | `search_tavily`/`read_web_page`: Tavily 401, 432 or 433, or key removed | — | failed / `tavily_failed`; terminated at the turn end | Yes |
| 14 | UC-003 | `search_tavily`: Tavily 400, 403, 429, 5xx or a timeout | — | nothing; the agent retries or changes the query | Yes |
| 15 | UC-003 | `submit_leads` before the profile → refused | `product_name` | — | Yes |
| 16 | UC-003 / AC-004 | `submit_leads` with 12 leads from recorded `posts` results, with `queriesRun` | results by URL | 12 `leads` with kind and quote check; `leads_submitted_at`, `queries_run_json` | Yes |
| 17 | UC-003 / AC-013 | `submit_leads` with 11 leads when `max_leads` is 10, or a duplicate URL → refused | search | — | Yes |
| 18 | UC-003 / AC-017 | `submit_leads` with a URL from no `posts` result, from a `news` result, on `cal.com`, or whose result names "Cal.com" → refused | `tavily_results`, `tavily_queries.scope`, `target_domain`, `product_name` | — | Yes (hack-day `collect` rules) |
| 19 | UC-004 / AC-017 | quote in the result's content → `verified`; quote paraphrased → `unverified` | `tavily_results` | `quote_check` | Yes (hack-day `quote.js`) |
| 20 | UC-007 / AC-014 | `submit_leads([])` with `queriesRun` `[]`, or with no `posts` query recorded → refused | `tavily_queries` | — | Yes |
| 21 | UC-007 / AC-014 | nothing found: `submit_leads([])` after `posts` searches → accepted; `submit_drafts([])` → done; the UI shows "No matching public posts found", the queries tried and "Run again" | search | done | Yes |
| 22 | UC-010 / AC-016 | `search_tavily(news)` then `submit_companies` with 3 entries citing recorded results | `tavily_results` | `companies` | Yes |
| 23 | UC-010 | `submit_companies` with an unrecorded source, a signal outside the four, or 6 entries → refused | — | — | Yes |
| 24 | UC-010 | the agent skips companies; `submit_drafts` → done | — | done, no companies | Yes |
| 25 | UC-005 | `submit_drafts` with 5 drafts, each matching, with the disclosure line and the name | leads by URL | 5 `drafts` pending; done | Yes |
| 26 | UC-005 | `submit_drafts` refused: before the leads, an unknown URL, a lead scoring < 5, a lead twice, a missing disclosure line or name, the wrong count | leads, `disclosure_name` | — | Yes |
| 27 | UC-005 | turn ends after `submit_drafts` (search `done`) | status | nothing; the monitor terminates the run | Yes |
| 28 | UC-005 | `saveDraftEdit`, `setDraftDecision(approved)`, copy | drafts | `edited_text`, `decision`, `decided_at` | Yes |
| 29 | UC-004 | `getSearch`: settings, profile, queries, sorted leads with kind and quote check, companies, drafts | all | — | Yes |
| 30 | UC-006 | after a restart: `listSearches`, `getSearch` | all | — | Yes (SQLite file) |
| 31 | UC-007 | `report_search_failure("Tavily did not answer three times")` | search | failed / `agent_reported`; terminated at the turn end | Yes |
| 32 | UC-007 | the agent ends its turn without submitting drafts | search | failed / `incomplete`; terminate | Yes |
| 33 | UC-007 | turn interrupted | search | failed / `stopped`; terminate | Yes |
| 34 | UC-007 | stream `ERROR` or the stream closes | search | failed / `run_failed`; terminate | Yes |
| 35 | UC-007 | run event failed / terminated / orphaned | `binding.launchRequestId` → search | failed / `run_failed`, `run_failed`, `interrupted` | Yes |
| 36 | UC-007 | the user stops: `stopSearch` | search, `findByLaunchRequestId` | failed / `stopped` first, then terminate | Yes |
| 37 | UC-006 | worker start after a restart while running: `onStart` | running searches; `agentExecution.list({status: "ATTACHED"})` | every running search → failed / `interrupted`; attached bindings terminated (MP-001: restored runs are idle) | Yes |
| 38 | any | duplicate (at-least-once) run event for a done or failed search | status | nothing | Yes |
| 39 | UC-001 / AC-015 a | clean clone: `npm ci --include=dev` → build → validate → `tar -C dist/importable-package -czf lead-radar-<v>.tar.gz .` | `package-lock.json` | release file | Yes |

- Checks run:
  - the 5 settings, with the Tavily key required and 9 sites, and the 7 tool declarations, through the real parsers (`prototype/sr009/`, 2026-12-04);
  - the Tavily search response shape (measured 2026-12-03);
  - the hack-day pipeline read for every Tavily parameter and rule (`lead-radar/src/steps/*.js`, `tavily.js`, `quote.js`).
- Contract changes the validation caused:
  - `report_search_failure` keeps only `message`: with the runtime search gone, no `no_web_search` reason remains.
  - The `posts` scope runs the hack day's two grouped requests under one recorded query, so the empty-list guard and the lead source check stay one rule each.

## Persisted Data / State Transition Decision

- Stored subject: the Lead Radar app database, only in the new release.
- Change: migration `001` of the implemented app changes: `search_mode` is removed; `target_domain` (searches) and `kind` (leads) are added; `quote_check` loses `unchecked`; the company `signal` values change. The app was never released or installed by a user; only isolated test servers ran it.
- Decision: `Not Affected`. One migration, `001_create_lead_radar_tables.sql`, holds the final schema. Validation uses fresh test instances: earlier test databases ran the old `001` and are disposable.
- Migration convention: from the first release on, schema changes are new numbered migrations (Lead Radar's `DESIGN.md`).

## Data-Flow Spine Inventory

| Spine ID | Scope | Behavior | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-003 | Find-leads form | Running search shown | SearchLaunchService | Key required; settings snapshot; run start |
| DS-002 | Primary | BEH-003 | Agent result tool call | Updated search shown | SearchResultService | Results enter only through validated tools; source rules; quote check |
| DS-003 | Return/Event | BEH-003 | Run event or stream signal | Search failed (if running); run terminated | SearchLifecycleService | No search stuck "running" (QR-002) |
| DS-004 | Primary | BEH-004 | Draft action | Decision saved and shown | DraftDecisionService | Human in the loop |
| DS-005 | Primary | BEH-002, BEH-005 | Page load / focus / notification | Settings, history and detail shown | SearchReadService; SearchSettingsService | Reopen; know what applies |
| DS-006 | Bounded local | BEH-005 | Worker start | Running searches failed as `interrupted`; leftover runs terminated | SearchLifecycleService | Restart recovery |
| DS-007 | Primary (operational) | BEH-001 | Developer runs the build | Release file, SHA-256 and listing entry | Repository scripts and CI; delivery | Install from the list or from a file |
| DS-008 | Primary | BEH-003 | Agent `search_tavily` or `read_web_page` call | Results or page text returned to the agent (search results recorded) | TavilySearchService | The only web access; the key stays in the backend; checks get their evidence |

## Primary Execution Spine(s)

- **DS-001** (the target check, the settings with the key state, and `requireRunnable` each refuse without writing a row):

  ```text
  Search form (app.ts)
  -> command startSearch
  -> SearchLaunchService.start
  -> target check
  -> SearchSettingsService.forNewSearch()   (refusals: no platform, key NOT_SET, key UNAVAILABLE)
  -> agentResources.requireRunnable("leadFinder")
  -> SearchRepository.insertRunning(target, target_domain from a URL target, settings snapshot)
  -> agentExecution.startAgent(launchRequestId = searchId, executionResourceRef,
       launch = buildEffectiveAgentRunLaunch(slot),
       initialInput = launch message built from the row)
       (throws: findByLaunchRequestId → watch the binding,
        or SearchLifecycleService fails the search launch_failed)
  -> SearchRunMonitor.watch(searchId, bindingId)
  -> publishNotification("search-changed")
  -> page re-reads
  ```

- **DS-008:**

  ```text
  Agent
  -> search_tavily / read_web_page
  -> handler (input parse)
  -> TavilySearchService.search / readWebPage:
       resolve the search; running check; query length; site needs target_domain;
       configuration.resolveSecret("tavilyApiKey");
       tavily-client: search (the scope's request or the two posts requests) / extract;
       outcome mapping: answer, refuse, or SearchLifecycleService.failTavily
  -> search only: TavilyQueryRepository.record (while running)
  -> tool result text
  -> Agent
  ```

- **DS-002:**

  ```text
  Agent (user's runtime)
  -> submit_* tool
  -> agent-tools handler (input parse)
  -> SearchResultService (company-result-service for companies):
       resolve the search via agentExecution.get(caller.bindingId).launchRequestId;
       checks in the stated order;
       for leads: limit = max_leads; each URL a recorded posts result;
         not on target_domain; the result does not name the product;
         the empty-list guard; the quote check via quote-matcher over title + content;
       write in one transaction
  -> publishNotification
  -> page
  ```

- **DS-004:** `Draft card -> command saveDraftEdit / setDraftDecision -> DraftDecisionService -> drafts row -> notification -> page`
- **DS-005:** `page (load, focus, before start, notification) -> query getSettings / listSearches / getSearch -> SearchSettingsService / SearchReadService (derives the stage) -> render`
- **DS-007:** the steps up to `package:release` run on every build; the rest is delivery's, on Ryan's word.

  ```text
  npm ci --include=dev
  -> autobyteus-app pack
  -> autobyteus-app validate   (devkit checks; the engine check in CI with an extracted AppImage)
  -> npm run package:release   (cp LICENSE dist/importable-package/ ; tar -C dist/importable-package -czf release/lead-radar-<version>.tar.gz . ; sha256sum)
  -> make the repository public; tag v<version>; GitHub release with both files
  -> pull request on AutoByteus/autobyteus-applications adding entry autobyteus/lead-radar
       (name, description, publisher, version, icon = src/frontend/icon.svg as a data URL,
        requires {manifestVersion "5", frontendSdkContractVersion "6",
                  backendDefinitionContractVersion "7"}, packageUrl, sha256)
  -> the pull-request check downloads and verifies the package
  -> merge
  -> a maintainer runs "Release the listing"
  ```

## Spine Narratives (Mandatory)

| Spine | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The user types a target. SearchSettingsService reads the configuration once and turns it into the settings for a new search, refusing an empty platform list, a key that is not set and a key that cannot be read. The launch service asks the framework for the user's saved runtime and model for the `leadFinder` slot; a refusal goes back to the form and writes nothing. It then writes a `running` search with the settings and, for a URL target, its domain, and starts the agent with the search ID as `launchRequestId` and a launch message built from the row. If the start throws, it looks the binding up: with a binding it watches it, without one the search fails as `launch_failed`. It watches the run's stream and notifies the page | Search, Settings, Run | SearchLaunchService | settings service, repositories, run monitor, notifications |
| DS-008 | The agent reaches the web only through Lead Radar. To read the product it reads a page and searches the product's site; to find posts it searches with scope `posts`, which runs the hack day's two grouped requests over the search's own sites; for companies it searches news or the web. The service resolves the key at that moment, calls Tavily with the hack day's parameters, records every answered search and returns the results. A page read only returns text. When the key is gone, refused, or out of credits, the search fails with a message that says what to fix | Search, Tavily query, Page read | TavilySearchService | Tavily client, repository, lifecycle service |
| DS-002 | The agent delivers each result through a tool. The handler resolves the search from the binding and applies the rule, refusing out-of-order, out-of-limit or unsourced input with a reason the agent can act on. A lead must come from a recorded posts result, not from the product's own site, and not from a post that already names the product, as in the hack day. Each lead's quote is checked against that result's title and text. `submit_drafts` ends the search; the run monitor terminates the run when the agent's turn ends | Search, Profile, Lead, Company, Draft | SearchResultService | repositories, quote matcher, notifications |
| DS-003 | A run event, a stream turn end, a stream error or close, or a Tavily key failure while the search is still running fails it with the kind from the failure-rules table. Repeated deliveries do nothing (conditional update). After a terminal state, the next turn end terminates the run | Search | SearchLifecycleService | run monitor |
| DS-004 | The user edits, approves or rejects; each is saved and shown | Draft | DraftDecisionService | repositories |
| DS-005 | The page shows what a new search would use and whether the key is set (`getSettings`). It re-reads that on load, on focus and before starting (FW-015). It lists searches and opens one. A search's detail shows that search's own settings; the stage is derived when reading | Settings, Search | SearchSettingsService, SearchReadService | repositories |
| DS-006 | At worker start, every search still `running` fails as `interrupted`, and every still-attached run of the app is terminated. No re-subscription: a restored run is idle | Search, Run | SearchLifecycleService | repositories |
| DS-007 | The repository builds with the published devkit only, packs, validates and produces the release file in the listing's format. At the first release, delivery publishes the file and asks for the listing entry | Package | scripts / CI; delivery | — |

## Spine Actors / Main-Line Nodes

Page (`src/frontend/app.ts`) · backend entry (`src/backend/index.ts`, thin) · SearchSettingsService · SearchLaunchService · TavilySearchService · SearchResultService · SearchLifecycleService · SearchRunMonitor · DraftDecisionService · SearchReadService · the bundled agent (on the user's runtime).

## Ownership Map

- **SearchSettingsService:** reads `context.configuration` and interprets it.
  - It produces the settings for a new search, refusing an empty platform list, a key `NOT_SET` and a key `UNAVAILABLE` (texts in the `startSearch` row).
  - It reports `tavilyKey: set | notSet | unavailable` in `getSettings`.
  - It is the only reader of the configuration snapshot, and never resolves the secret.
- **SearchLaunchService** owns creating a search: the target check, `target_domain` from a URL target, the settings snapshot, the launch message built from the row, starting its run and the launch-failure rule. Stop is a command that calls `SearchLifecycleService.stop` (write first, then terminate).
- **TavilySearchService:** the only code that resolves `tavilyApiKey` and calls Tavily.
  - `search`: maps scope, the search's platforms (by group) and `target_domain` to the requests (table above); records each answered query and its results while the search runs.
  - `readWebPage`: one extract; returns at most 7,000 characters; records nothing.
  - Maps Tavily outcomes (table above), the same for both.
- **SearchResultService** owns the result rules (which submit is accepted when, in the stated order) and their writes:
  - the profile, with `target_domain` from `website` while it is null;
  - leads: the search's limit, the posts-source rule, the own-domain and names-product refusals, the empty-list guard, and the quote check (via `quote-matcher.ts`);
  - the disclosure rule and the draft count;
  - `report_search_failure`, through the lifecycle service's single conditional writer;
  - completion.

  Companies, with their source rule, are in `company-result-service.ts` (file split below).
- **SearchLifecycleService** owns the failure-rules table and terminating runs: run events, stream signals and stop; `failTavily` and agent-reported failures; startup recovery. It is idempotent through the conditional update.
- **SearchRunMonitor**: the open stream subscriptions per watched search (`watch`, `unwatch`). It forwards every stream signal to SearchLifecycleService.
- **DraftDecisionService**: draft edits and decisions.
- **SearchReadService**: list and detail shapes; stage derivation.
- **`domain/platforms.ts`**: platform values, labels, groups and domains; `target_domain` normalization helper lives in `quote-matcher.ts` next to `normalizeUrl`.
- **Repositories** (`search`, `lead`, `draft`, `company`, `tavily-query`): SQL for their tables; no rules.

## Thin Entry Facades / Public Wrappers

| Facade | Owner Behind | Why | Must Not Own |
| --- | --- | --- | --- |
| `src/backend/index.ts` (`defineApplication`) | services | Framework composition point | Rules |
| `src/backend/agent-tools/*.ts` (7) | SearchResultService, company result service, TavilySearchService | Input parsing → service; result text | State rules, Tavily calls |
| `src/backend/event-handlers/on-run-ended.ts` | SearchLifecycleService | Framework event entry | Rules |

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `searches.search_mode`, `SearchMode` type, `searchMode` in `getSettings` / `getSearch` and the settings line | No runtime search (DEC-001) | — (every search uses Tavily) | Migration `001`, `search-repository.ts`, `lead-radar-model.ts`, `search-settings-service.ts`, `search-read-service.ts`, frontend renderers |
| Mode decision `NOT_SET → runtime` in SearchSettingsService | Key required | `startSearch` refusal for `NOT_SET` | — |
| The runtime launch-message variant | One way to search | One launch message (Data Contract §5) | `search-launch-service.ts` |
| `search_tavily`'s refusal "This search does not use Tavily…" | No mode | — | `tavily-search-service.ts` |
| Failure kind `no_web_search`, `report_search_failure`'s `reason` input and its "other" texts | No runtime search to be missing | 7 kinds; input `{message}` | `lead-radar-model.ts`, `report-search-failure.ts`, `search-result-service.ts`, `search-lifecycle-service.ts`, page fix texts, `application.json` |
| The "in `tavily` mode" conditions in the lead and company rules, and `quote_check` `unchecked` | Every search records its results | Unconditional source rules; `verified` \| `unverified` | `search-result-service.ts`, `company-result-service.ts` |
| "…or remove it to use your runtime's own search" in the three Tavily messages and the page | No fallback | The messages in the Tavily outcomes table | `tavily-search-service.ts`, page |
| `search_web`, `read_url` in `agent-config.json` `toolNames` | The agent must not use other web access | `read_web_page`, `search_tavily` | The launch message and `agent.md` also say so |
| `agent.md`'s runtime-mode instructions | Same | Tavily-only instructions (decision 9) | — |
| Tests of the runtime mode (settings, launch, lifecycle, result rules, e2e scripted model and corpus) | Same | Tests of the required key and the new rules | API/E2E updates its e2e and live scripts |
| Company signals `launch`, `other` | The hack day's signals | `adopting`, `struggling` (with `hiring`, `funding`) | — |
| AutoByteus `applications/lead-radar/**` and its lockfile importer (branch only, never merged) | The app lives in its own repository (DEC-002) | `AutoByteus/autobyteus-lead-radar` | Already done in the implementation round if `pnpm install --frozen-lockfile` passes; otherwise before finalization |

## Return Or Event Spine(s)

- Run events:

  ```text
  Runtime -> framework run event (at least once)
  -> eventHandlers.runFailed / runTerminated / runOrphaned
  -> on-run-ended.ts
  -> SearchLifecycleService.onRunEnded(binding)
  -> searches (if running)
  -> notification
  ```

- Stream signals (the run is terminated also when the search is already terminal, on a turn end):

  ```text
  Runtime -> agent stream TURN_COMPLETED / TURN_INTERRUPTED / ERROR / close
  -> SearchRunMonitor
  -> SearchLifecycleService.onStreamSignal(searchId, signal)
  -> searches (if running: failure rule)
  -> terminate the run
  -> SearchRunMonitor.unwatch
  -> notification
  ```

- A Tavily key failure: `search_tavily / read_web_page -> TavilySearchService -> SearchLifecycleService.failTavily(searchId, message) -> searches (if running) -> notification`. The agent's turn then ends, and the stream-signal spine terminates the run.

## Bounded Local / Internal Spines

- DS-006 (parent: SearchLifecycleService, via `lifecycle.onStart`): `list running searches -> fail each (interrupted) -> agentExecution.list({status: "ATTACHED"}) -> terminate each`.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| `domain/platforms.ts` | DS-001, DS-008 | settings, Tavily, renderer, launch message | Platform values, labels, groups, domains; `domainsOf(platforms, group?)` | One owner of the platform list. The manifest options equal it; a unit test checks this | Domains or groups duplicated in the tool and the launch message |
| `services/quote-matcher.ts` | DS-002, DS-001 | SearchResultService, SearchLaunchService | `normalizeText`, `quoteFound(quote, title + content)`, `normalizeUrl`, `domainOf(url)` (lower case, no `www.`), `namesProduct(text, productName)` | Pure functions ported from the hack day, unit-tested | — |
| `services/tavily-client.ts` | DS-008 | TavilySearchService | The HTTP calls `search` and `extract` and their parses (`fetch` passed in for tests); 30 s timeout | The only I/O boundary to Tavily | Key handling spread over files |
| `repositories/app-database.ts` | all | repositories | Open the SQLite file per call; busy wait; transactions; JSON helpers | Storage access | — |
| Notifications (`context.publishNotification`) | all | services | Tell the page what changed | Framework capability | — |
| Agent instructions (`src/agents/lead-radar/agent.md`) | DS-002, DS-008 | the agent | The order (read the product, profile, 4–6 posts queries in the people's words without the product name, leads with kind and the hack-day score scale, quotes 5–25 words verbatim, companies on the buyer side, drafts), `queriesRun`, the disclosure line, Tavily-only web access, the retry limit, never post | Agent behavior | — |

## Ownership Boundaries

- The backend services are the only writers of the database.
- The agent reaches the app and the web only through the seven tools, and the page only through the queries and commands.
- `TavilySearchService` is the only owner of the key in use and of Tavily calls; `SearchSettingsService` is the only reader of the configuration.
- The framework owns setup, the vault and run launch. The app asks `requireRunnable` and never reads setup storage.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| SearchSettingsService | `context.configuration.read()` | SearchLaunchService, `getSettings` | Any other service reading the configuration | Add a method |
| TavilySearchService | `resolveSecret`, `tavily-client`, `tavily-query-repository` writes | `search_tavily` and `read_web_page` handlers | A handler or another service resolving the key or calling Tavily | Add a method |
| Services | repositories, `app-database` | `index.ts`, tool and event handlers | A handler calling a repository | Add a service method |
| Tools | the result services, TavilySearchService | agent | The agent writing files the app reads | — |

## Dependency Rules

- `index.ts` → services; tool and event handlers → services; services → repositories → `app-database`.
- Services may use `context.agentExecution`, `context.agentResources` and `context.publishNotification`. Only the settings and Tavily services use `context.configuration`.
- SearchLaunchService → SearchSettingsService, SearchLifecycleService (launch failure), SearchRunMonitor, `quote-matcher` (`domainOf`).
- TavilySearchService → `tavily-client`, `platforms`, TavilyQueryRepository, SearchLifecycleService (`failTavily`).
- SearchResultService and the company result service → TavilyQueryRepository (read only: results by URL with their scope; whether a `posts` query is recorded), `quote-matcher`, SearchLifecycleService (`report_search_failure`).
- SearchRunMonitor → SearchLifecycleService. SearchLifecycleService reaches `unwatch` only through the callback the monitor passes in, so there is no import cycle.
- Services receive `context` per call and are created per call. Process-wide state: only SearchRunMonitor's subscription map (the deviation above).
- Frontend → only `client.query`, `client.command` and `client.subscribe`.
- Forbidden:
  - any code other than TavilySearchService calling `resolveSecret` or Tavily;
  - logging a Tavily request's headers;
  - returning a Tavily error body to the agent (outcomes are fixed texts).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `getSettings` | Settings | What a new search uses; the key's state | — | Never the key |
| `startSearch` / `stopSearch` | Search | Start / stop | `target` / `searchId` | — |
| `listSearches` / `getSearch` | Search | Read | — / `searchId` | — |
| `saveDraftEdit` / `setDraftDecision` | Draft | Edit / decide | `draftId` | Two commands for two acts |
| `search_tavily` | Tavily query of the caller's search | Search through Lead Radar | caller binding | `scope` is a closed enum; domains come from the search, never from the model |
| `read_web_page` | Page read for the caller's search | Read one page through Lead Radar | caller binding | Not recorded; for the profile only |
| `submit_profile`, `submit_leads`, `submit_companies`, `submit_drafts`, `report_search_failure` | Search results by caller binding | Deliver | caller binding | The model never passes a search ID |

Each interface owns one subject. `tavily-client` is the I/O boundary, with a fake in tests.

## Interface Boundary Check

All singular, with explicit identity; ambiguous-selector risk Low.

## Main Domain Subject Naming Check

Search, Target, Target domain, Settings, Platform, Platform group, Profile, Page read, Stage, Lead, Lead kind, Quote check, Company, Draft, Disclosure line, Tavily query and Failure kind are natural names, with one meaning each. "Platform" means a site to search, never the AutoByteus platform, inside this app's code and UI. The key's state is `tavilyKey`, in `getSettings` only.

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision |
| --- | --- | --- |
| Runtime and model choice, run launch | AGENT slot, `agentExecution` | Reuse |
| User settings and key storage; entry blocked until the key is set | `configurationFields` + vault (`-37`), `required: true` | Reuse |
| Key use | `resolveSecret` + `ApplicationSecret` | Reuse |
| App storage and migrations | application storage and migration service | Reuse |
| Build, validate, package | devkit 0.1.1 | Reuse |
| Release file format and listing | `autobyteus-46` (merged) | Reuse |
| Web search and page reading | the hack day's Tavily calls | Port into TavilySearchService. The runtime's own web search is not used (DEC-001) |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `src/backend/services` | rules and sequences | DS-001..006, DS-008 | Change (remove the mode; extend Tavily and result rules) |
| `src/backend/repositories` | SQL | all | Change |
| `src/backend/agent-tools` | tool entry | DS-002, DS-008 | Change (+ `read-web-page.ts`) |
| `src/backend/domain` | types, platforms | all | Change |
| `src/frontend` | page | DS-004, DS-005 | Change |
| `src/agents/lead-radar` | agent | DS-002, DS-008 | Change |
| repository root, `.github/workflows` | build, check, release recipe | DS-007 | Keep |

## Final File Responsibility Mapping

Repository `AutoByteus/autobyteus-lead-radar`, in the canonical devkit layout. **SR-008** marks the files this revision changes.

| File | Concern |
| --- | --- |
| `package.json` | Dependencies: `@autobyteus/application-*` `^0.1.1`, typescript, vitest. Scripts: `build` (pack), `validate`, `dev`, `start`, `typecheck`, `test`, `package:release` (copies `LICENSE` to the root of `dist/importable-package`, next to the devkit's `README.md`, then tar and SHA-256 into `release/`). `"license": "Apache-2.0"` (DEC-016) |
| `LICENSE` | Apache-2.0, the same text as the SDKs' and the sample applications' (DEC-016). Apache-2.0 §4(a) asks that every copy carry it, so the release file holds it at its root (plain root files are allowed by the listing's package rule) |
| `package-lock.json` | Committed; written only by `npm install`. `npm ci` needs it (AC-015 a) |
| `pnpm-workspace.yaml`, `.gitignore` | From the starter; `.gitignore` adds `release/` |
| `autobyteus-app.config.mjs` | The starter's source dirs. Exposures: queries, commands, notifications and event handlers on; routes, graphql and webSockets off |
| `application.json` | **SR-008.** Manifest v5: slot `leadFinder`; `agentTools` = `prototype/sr009/agent-tools.json`; `configurationFields` = `prototype/sr009/configuration-fields.json` |
| `tsconfig.json`, `vitest.config.ts` | Typecheck and tests |
| `src/agents/lead-radar/agent.md` | **SR-008.** Instructions (Off-Spine row; decision 9) |
| `src/agents/lead-radar/agent-config.json` | **SR-008.** `toolNames`: exactly the 7 app tools. Default runtime: `codex_app_server` |
| `src/backend/index.ts` | **SR-008.** `defineApplication`: 4 queries, 4 commands, 7 tools, event handlers, `onStart` |
| `src/backend/domain/lead-radar-model.ts` | **SR-008.** Types and enums: Status, Stage, FailureKind (7), LeadKind, QuoteCheck (2), CompanySignal (hack day's 4), TavilyScope (4), Decision. No SearchMode |
| `src/backend/domain/platforms.ts` | **SR-008.** Platform values, labels, groups, domains (9, with Quora); `domainsOf(platforms, group?)` |
| `src/backend/domain/lead-radar-context.ts` | `Pick` of the handler context the services use |
| `src/backend/repositories/{app-database,search,lead,draft,company,tavily-query}-repository.ts` | **SR-008** for `search` (`target_domain`, no mode), `lead` (`kind`), `company` (signals), `tavily-query` (results by URL with scope). SQL per table |
| `src/backend/services/search-settings-service.ts` | **SR-008.** Settings for a new search; key-state refusals; `getSettings` |
| `src/backend/services/search-launch-service.ts` | **SR-008.** Start; snapshot; `target_domain`; the one launch message; launch failure |
| `src/backend/services/search-result-service.ts` | **SR-008.** Result rules for profile (`target_domain`), leads (kind, source and product refusals, quote check), drafts and the failure report |
| `src/backend/services/company-result-service.ts` | **SR-008.** The `submit_companies` rule (hack-day signals, any recorded result), in its own file so that no file passes 400 lines |
| `src/backend/services/quote-matcher.ts` | **SR-008.** Quote check over title + content; URL and domain normalization; `namesProduct` |
| `src/backend/services/tavily-search-service.ts` | **SR-008.** `search` (scopes, posts groups, `site` refusal) and `readWebPage`; key use; outcome mapping; recording |
| `src/backend/services/tavily-client.ts` | **SR-008.** Tavily `search` and `extract` requests and responses |
| `src/backend/services/search-lifecycle-service.ts` | **SR-008** (no `no_web_search`). Failure rules, `failTavily`, terminate, startup recovery |
| `src/backend/services/search-run-monitor.ts` | Stream subscriptions |
| `src/backend/services/draft-decision-service.ts` | Draft edits and decisions |
| `src/backend/services/search-read-service.ts` | **SR-008.** List and detail shapes (kind, `website`; no mode); stage |
| `src/backend/services/tool-call.ts` | Shared tool-call helpers: resolve the caller's search, the not-running text, accept / refuse results (kept from the implementation, code-reviewed) |
| `src/backend/agent-tools/{submit-profile,read-page,search-tavily,submit-leads,submit-companies,submit-drafts,report-search-failure,tool-result}.ts` | **SR-008** (`read-web-page.ts` new; inputs changed). Thin handlers; `tool-result.ts` builds `isError` and text results |
| `src/backend/event-handlers/on-run-ended.ts` | Run events → lifecycle |
| `src/backend/migrations/001_create_lead_radar_tables.sql` | **SR-008.** The schema above |
| `src/frontend/index.html`, `styles.css`, `icon.svg` | **SR-008** for `index.html` (settings line, key state, no mode text). The page shell and the icon, also the listing icon |
| `src/frontend/app.ts` | **SR-008** (start refusals shown in the form). Bootstrap; calls; the settings re-read on load, on focus and before start; the notification subscription; copy |
| `src/frontend/{lead-radar-renderer,results-renderer,view-model,dom}.ts` | **SR-008.** History; progress (stage); the settings line with the key state (`Set` / `Not set` / `Cannot be read`) and a disabled start while not set; profile; lead cards with kind chip and quote label; companies with the four signals; drafts with actions; queries tried with "Run again"; the failure message and fix per kind (7). `view-model.ts` shapes, `dom.ts` element helpers (kept from the implementation) |
| `tests/**` | **SR-008.** Unit tests per service, for the matcher, the platform list and groups, and the new refusals. Tavily uses a fake `fetch` (unit) or the local stub (e2e); a synthetic key is asserted absent from all outputs |
| `.github/workflows/check.yml` | On push and PR: `npm ci --include=dev`, typecheck, test, build, `validate --target package` |
| `README.md` | **SR-008.** Install; setup per runtime (Codex; Claude; AutoByteus with a provider key such as Nebius Token Factory); **getting a free Tavily key (required)** and where it is stored; settings; use; limits; privacy; Tavily credit cost per search |
| `DESIGN.md` | **SR-008.** Terminology updated (Target domain, Platform group, Page read, Lead kind; no Search mode) |

AutoByteus branch:
- `applications/lead-radar/**` deleted and `pnpm-lock.yaml` updated (if not already done);
- `framework-evaluation.md` in the ticket folder.

Each source file stays under 500 lines.

## WIP Implementation Decisions (AR-012)

The implementation engineer's gap decisions, from `implementation-handoff.md`, "Important Assumptions":

| # | Decision | SR-008 |
| --- | --- | --- |
| 1 | `submit_drafts` before the leads: "Submit the leads first." | Kept (tool table) |
| 2 | "Duplicate draft for leadUrl: …"; the check order | Kept. Order: not running, leads not submitted, unknown leadUrl, score below 5, duplicate draft, disclosure word, disclosure name, count |
| 3 | The count rule checks only how many drafts, not that they are the top leads | Kept: the agent picks, and the rule enforces the number (REQ-005) |
| 4 | `terminate` only for `ATTACHED` bindings; later signals do nothing | Kept (failure rules) |
| 5 | The `interrupted` text, shared by `runOrphaned` and `onStart` | Kept (failure rules) |
| 6 | A stream `onError` is terminal (`run_failed`) | Kept (failure rules) |
| 7 | Refusals are `isError: true` results; an unknown binding throws | Kept (common tool rules) |
| 8 | `report_search_failure` is handled by SearchResultService through the single conditional writer | Kept (Ownership Map) |
| 9 | Tightened prompt: "at least six searches", "aim for at least 12", "never submit an empty list for a search you did not run" | **Changed again.** The hack day's order and wording: read the product (`read_web_page`, `search_tavily` `site`/`web`); 4–6 `posts` queries in the people's own words, without the product name; prefer discussion leads and fill with articles, as the hack day did; aim for the search's maximum (up to `max_leads`); kind and the hack-day score scale; quotes 5–25 words copied verbatim from the result; companies on the buyer side with the four signals, from `news`/`web` results; the empty-list sentence (enforced by the `queriesRun` guard); only Lead Radar's tools for the web; after three failed Tavily tries, `report_search_failure` |
| 10 | The page builds its shell in `onBootstrapped` from a `<template>` (FW-011) | Kept |
| 11 | Copy uses the async clipboard API with an `execCommand("copy")` fallback | Kept |

## Reusable Owned Structures Check

- The platform list is the one shared structure: `domain/platforms.ts`, read by settings, Tavily, the launch message and the renderer's labels. The manifest options equal it, and a unit test checks this.
- The failure kinds live in `lead-radar-model.ts` and their messages in the lifecycle and Tavily services. The page owns only the fix text per kind.
- `app-database.ts` still repeats Brief Studio's helper (FW-006, unchanged).

## Shared Structure Tightness Check

- One meaning per field.
- The quote check is stored once, with two values.
- Settings are stored per search as columns, not as an opaque JSON blob. The only exception is the platform list, a JSON array.
- `target_domain` has one meaning (the product's own domain) and two writers in a fixed order (start, else the profile while null).

## Applied Patterns

- A state machine for the search status, with conditional writes.
- A repository per table.
- An adapter at the Tavily boundary (`tavily-client`).

## Target Subsystem / Folder / File Mapping

As in the Final File Responsibility Mapping. The layout is the devkit's canonical one (`src/frontend`, `src/backend`, `src/agents`), with `domain`, `repositories`, `services`, `agent-tools`, `event-handlers` and `migrations` inside `src/backend`.

## Folder Boundary Check

Each concern has its own folder, so the risk is Low:
- transport: `agent-tools`, `event-handlers`, `index.ts`;
- domain control: `services`;
- persistence: `repositories`, `migrations`;
- domain types: `domain`.

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Using the key | `const key = await ctx.configuration.resolveSecret("tavilyApiKey"); await tavily.search({ apiKey: key.reveal(), … })`, inside TavilySearchService only | Passing the key to the agent, storing it, or reading it at start | The secret never leaves the backend call |
| Missing key | `startSearch` refuses "Add your Tavily API key in Lead Radar's settings." | Starting anyway and letting the agent use another search | No fallback (DEC-001) |
| Posts search | One `search_tavily` call → the discussion request (8) and the article request (4) over the search's selected sites, both recorded under one query | The model passing domains or result counts | The hack day's parameters stay in the backend |
| Lead source | `tavily_results` joined to `tavily_queries` with `scope = 'posts'`, matched by normalized URL | Accepting any URL the agent saw elsewhere | Leads come only from the search's posts results |
| Settings in tools | Read the search row (`max_leads`, `disclosure_name`, `platforms_json`) | Read the live configuration in a tool | A settings change mid-search must not change that search |
| Quote check | Computed in `submitLeads` from recorded rows (title + content), then stored | Recomputed by the page | One owner per fact |
| Status writes | `UPDATE searches SET status='failed', … WHERE search_id=? AND status='running'`; notify only if a row changed | Read, check in code, then write | At-least-once events and races |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keeping the runtime web search as a fallback when no key is set | SR-006 had it; users without a Tavily account | Rejected (Ryan, 2026-12-04: "no runtime search fallback please") | Key required; standalone refuses with a message |
| Keeping `search_mode` with a single value, or `unchecked` as a dead value | Fewer changes | Rejected | Removed (no dead fields) |
| Keeping `applications/lead-radar` in the AutoByteus repository as a sample | Samples live there | Rejected | One source, in its own repository |
| The hack-day Tavily/Nebius pipeline as backend code | It already works | Rejected (within the framework) | The agent on the user's runtime does the LLM steps; Tavily via Lead Radar's tools; Nebius as the user's model provider |
| Migrating earlier test databases | They exist on test servers | Rejected | Never released; disposable |

## Change / Refactor Sequence

On branch `codex/lead-radar-application` of `AutoByteus/autobyteus-lead-radar`, from `54c3ee1` (after API/E2E's round-2 commits, if any):

1. Domain: `platforms.ts` (Quora, groups), `lead-radar-model.ts` (kinds, signals, 7 failure kinds, no mode), migration `001`, repositories.
2. Settings and launch: manifest from `prototype/sr009/`, key-state refusals, `target_domain`, the one launch message; remove the mode.
3. Tavily: `tavily-client` (`extract`; per-scope requests), TavilySearchService (`posts` groups, `site`, `news`, `web`, `readWebPage`), `read-web-page.ts`; the new messages.
4. Result rules: `target_domain` from the profile; lead kind, posts-source, own-domain and names-product refusals; quote check over title + content; company signals and any-scope source; `report_search_failure {message}`.
5. Page: settings line with the key state, start disabled while the key is not set, kind chips, signals, 7 failure kinds; no mode text.
6. Agent: `agent.md` (decision 9), `agent-config.json` (7 tools).
7. Tests: remove runtime-mode tests; add the refusals, groups, extract and key-state tests; e2e uses the existing Tavily stub.
8. README, `DESIGN.md` terminology; clean-clone proof (AC-015 a).
9. AutoByteus branch and framework evaluation, as before.

The release is delivery's, on Ryan's word (DEC-015, DEC-016): the licence, making the repository public, tag `v1.0.0`, the release file, and the listing pull request.

## Key Tradeoffs

- **The hack day's behavior over zero setup.** Every user needs a Tavily account (free tier: 1,000 credits a month). In exchange, every lead is a real post from the selected sites in the last year, with a checked quote, exactly as in the hack day.
- **One agent with backend Tavily tools, rather than a backend pipeline.** The LLM steps run on the user's runtime and model (within the framework); the deterministic parts (requests, source rules, quote check) stay in the backend, so the agent cannot bypass them.
- **Settings snapshot per search.** A few more columns, in exchange for every tool rule using one fixed basis.
- **The disclosure rule checks words, not an exact sentence.** The agent writes the line in the draft's tone.

## Risks

- **Credits.** A search costs about 20–30 Tavily credits: 4–6 `posts` queries × 2 advanced requests × 2 credits, plus the page read, a site search and 2–3 company searches. That is about 35–50 searches a month on the free 1,000 credits. The README states this; a plan without credits fails the search with `tavily_failed`.
- **Testing needs a Tavily key.** Live runs need a key assigned for testing (the test vault), never the hack-day keys. Without one, validation uses the local Tavily stub (it proves Lead Radar's path, not Tavily's answers). This also applies to DEC-018 (the Nebius run).
- Tool use on the native runtime with a Nebius model (DEC-009) is proven only for single calls; a full run needs a Nebius key (DEC-018). API/E2E round 2 runs full native runs with local models (API-38).
- Advanced-depth `content` on X and LinkedIn may be short, which means more `unverified` labels. That is honest, not a defect.
- The listing entry depends on a maintainer merging the pull request and releasing the listing on Ryan's word.
- The run monitor's stream callbacks use the context of the `startSearch` call after the command returned. It worked live but is not a documented guarantee. Validation covers a long run.

## Guidance For Implementation

- Start from `prototype/sr009/*.json` (settings and tool declarations, checked with the real parsers), the hack-day code for every Tavily parameter and the quote rule, and the implemented app at `54c3ee1`.
- Remove every runtime-mode item in the Removal Plan; `grep -rn "search_mode\|searchMode\|no_web_search\|runtime's own\|search_web\|read_url\|unchecked" src tests` must find nothing afterwards (except the word "runtime" for the agent runtime).
- `NODE_ENV=production` is set in this container, so use `npm ci --include=dev`.
- The key never appears in a log, an error, a tool result, a notification or a test fixture. Tests use a synthetic key and assert it appears nowhere in outputs (AC-003). Never use the hack-day `.env` keys.
- Validate on fresh test instances (migration `001` changed).
- Do not commit the untracked SDK `dist/` folders in the AutoByteus worktree. In the shared worktree, commit only your own paths (`git add -- <paths>`, `git commit --only -m "… [implementation]: …" -- <paths>`).
- Keep each file under 500 lines, and follow Lead Radar's `DESIGN.md`. API/E2E updates its `TESTING.md`.

## Framework Findings (input to `framework-evaluation.md`, REQ-010)

FW-001..FW-013 are recorded in `investigation-notes.md` (FW-001 resolved by `-37`, FW-002 by `-45`, FW-003 by `-46`). Added at SR-005/006 (unchanged by SR-008):

| ID | Finding | Evidence | Blocks? |
| --- | --- | --- | --- |
| FW-014 | The docs' canonical project ignores `dist/`, but GitHub-link import needed a prebuilt `applications/` folder at the repository root, so an app in its own source repository could not be installed by link | Installer + `application-package-root-summary.ts:29-53`; docs layout | No (`-46` replaced it with list and file install) |
| FW-015 | The app page is not told when its settings are saved; it must re-read them itself | Docs configuration section; no frontend configuration API | No (re-read on focus) |
| FW-016 | App tool input schemas cannot state string lengths or array sizes (`minLength`, `maxLength`, `maxItems` are refused), so the model does not see the limits in the schema and the handler must refuse | `prototype/sr005/agent-tools.json` against `parseApplicationAgentToolDeclarations` (2026-12-03) | No (handler refusal; the description states the limit) |
| FW-017 | An app tool whose name equals one of the platform's own tools (`read_page`, `open_tab`, `screenshot`, …) is refused only when a node starts the app ("collides with a platform/static Agent Tools MCP adapter"). The SDK parser and `autobyteus-app validate --target package` accept it, and the docs do not list the reserved names, so a developer learns it after packaging | Standalone host start, 2026-12-04; `application-definition-runtime-readiness.ts:47-55` | No (renamed `read_web_page`). Suggest: `validate` checks the reserved names, or app tools get their own namespace |
| FW-018 | `autobyteus-app pack` carries no licence or notice file: it packs only `application.json`, `ui/`, `backend/` and `agents/` and writes its own root `README.md`. An open-source app must add `LICENSE` to the package with its own script | `package-assembler.js` (devkit 0.1.1), 2026-12-04 | No (`package:release` copies it to the package root). Suggest: pack copies `LICENSE`/`NOTICE` from the project root |
