# Requirements Document — lead-radar-application

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-007 (revises SR-004: the Tavily key is required, there is no runtime web-search fallback, and the conversion keeps the hack-day behavior within the application framework)
- Package identifier: `lead-radar-application`
- Request / ticket: Project Task `autobyteus-36` — "Build Lead Radar as an AutoByteus application and use it to evaluate the application framework"
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), for the user (Ryan)
- Requirements owner: Solution Designer
- Date: 2026-11-30
- Approved by and reference: **SR-007: Ryan, explicitly, 2026-12-04, in the Solution Designer's conversation:** "yes, without it [the runtime-search fallback], because I think we are just converting, the behavior will not change"; "but of course, we live within the application framework"; "no runtime search fallback please". The hack-day details restored below (lead kind, company signals, Quora, own-domain and product-name exclusion, reading the site through Tavily) come from the hack-day code (`lead-radar/src/**`). They were approved by the Solution Designer within that direction, with the user informed. Earlier basis: SR-004, approved within the user's direction with the user informed (2026-12-02)
- Exact approved requirements baseline / solution revision: SR-007 (this document as committed on `codex/lead-radar-application`, 2026-12-04)
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: AutoByteus has an application framework (including `autobyteus-37` custom configuration and vault-backed secrets) but no real customer-style application yet, so nobody knows how well the framework holds up end-to-end. Lead Radar is a useful app, but today it only exists as a hack-day Node server with the owner's Tavily and Nebius keys.
- Affected actors: AutoByteus users who install Lead Radar; Ryan as the product owner; the AutoByteus application framework.
- Desired outcome: Lead Radar, the hack-day app, converted into an AutoByteus application with the same behavior, built the framework's way. On Studio's pre-entry setup page (and in the in-app Configure panel), the user picks their own runtime and model (a ChatGPT or Claude subscription, or their own provider key such as Nebius Token Factory) and fills in Lead Radar's settings. The settings are the draft disclosure name, draft tone, sites to search, maximum leads and **their own Tavily API key (required)**, which is stored in the platform secret vault. In the app, the user enters a company website or product name. As in the hack day, the product is read and the posts are found **through Tavily only**, and every quote is checked against what Tavily returned. The user gets sourced, kind-labelled, scored leads, target companies with buying signals, and reply drafts that they approve, edit, reject or copy. Nothing is sent automatically, no owner key is involved, no secret ever reaches the app's page or the AI model, and nothing is hosted. Building it produces a written, evidence-based evaluation of the framework, and every framework change found needed becomes its own Task.
- Observable definition of success: in AutoByteus built from this branch:
  - install the Lead Radar package;
  - configure the slot and settings (including a Tavily key) on the setup page, then enter;
  - run "cal.com", and see a profile, leads with source links, kinds and verified/unverified quote labels, target companies, and drafts with the chosen tone and disclosure;
  - all searching goes through the app's backend Tavily tools, and the key never appears in the page, model context or transcripts, storage, or logs;
  - the searches are still there after a restart.
  
  The evaluation document exists and the framework Tasks have been requested.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Scenario IDs | Current Behavior (evidence) | Desired Behavior | Preserved Behavior | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | Apps install by importing a prebuilt package | Lead Radar is such a package; importing it installs only Lead Radar | Import contract unchanged | import ecosystem ticket |
| BEH-002 | User | SCN-002 | The setup-first screen and in-app Configure panel configure the execution resource, runtime, model, and manifest-declared `configurationFields[]` (with secrets in the platform vault; `autobyteus-37` on `origin/personal` @ `393eb49593`) | Lead Radar declares one `AGENT` slot with a bundled default plus 5 settings (`disclosureName`, `draftTone`, `platforms`, `maxLeads`, and the **required** secret `tavilyApiKey`); the user configures them on the setup/Configure page, and entry is blocked until the Tavily key is set | Platform setup/vault contract unchanged | launch-setup ticket; `autobyteus-37` (`custom-application-development.md`); required secret accepted by the real parser (2026-12-04) |
| BEH-003 | User | SCN-003, SCN-004 | Only the hack-day Node app, with the owner's Nebius and Tavily keys, as a fixed pipeline (`lead-radar/src/pipeline.js`) | The same behavior as an agent on the user's runtime. Website or product name in; profile, kind-labelled scored leads (respecting `platforms` and `maxLeads`), target companies and drafts (respecting `draftTone` and `disclosureName`) out. Reading the product and finding posts and companies go **only** through Lead Radar's backend Tavily tools, using the user's vault key; there is no runtime web-search fallback | Hack-day repository and its demo untouched | lead-radar repo |
| BEH-004 | User | SCN-005 | Hack-day app: approve, edit, reject, copy; nothing sent | Same in the app | Nothing is ever posted or sent | hack-day README |
| BEH-005 | User | SCN-006 | — | Past searches, with their leads, drafts and decisions, remain after a restart | — | — |
| BEH-006 | Operational | SCN-008 | No evaluation of the framework exists | Written evaluation with evidence (including adoption of `autobyteus-37`); framework Tasks requested | — | Task |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| AutoByteus user | Find people who need their product | Leads and drafts using their own runtime login or model key and their own Tavily key, tuned to their tone, platforms and disclosure name | One free Tavily account per user (1,000 credits a month); the key stays in the local vault |
| Ryan | A real app on his framework (including `autobyteus-37` config/vault), and a verdict on the framework | App plus evaluation plus Tasks | No owner keys; nothing hosted |
| Framework maintainers | Know what to fix | Findings with evidence | Changes go through their own Tasks |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Scenario IDs |
| --- | --- | --- |
| UC-001 | Install Lead Radar from its package | SCN-001 |
| UC-002 | Configure runtime, model and Lead Radar settings (including the required Tavily key) in setup/Configure, then enter | SCN-002 |
| UC-003 | Start a search for a company website or product name and watch its progress | SCN-003 |
| UC-004 | Review the profile and the scored leads with their sources | SCN-004 |
| UC-005 | Approve, edit, reject or copy reply drafts | SCN-005 |
| UC-006 | Reopen earlier searches | SCN-006 |
| UC-007 | A search fails (Tavily key refused or out of credits, Tavily unavailable, a runtime error, nothing found) | SCN-007 |
| UC-008 | Evaluate the application framework from this build (including custom config & vault adoption) | SCN-008 |
| UC-009 | Install Lead Radar from the list of available applications, or by hand from its released package file | SCN-009 |
| UC-010 | See target companies that match the ideal customer and show a buying signal | SCN-004 |

### Out Of Scope

- The two-model comparison and per-token cost display of the hack-day app (DEC-003): within the framework an agent run has one model, and per-token cost means little on a subscription.
- A runtime web-search mode, where the agent uses Codex's, Claude's or the node's own web search instead of Tavily (Ryan, 2026-12-04: "no runtime search fallback").
- Any hosted or public version, sample runs or feedback collection (cancelled Task `-7`).
- Framework changes themselves: they become their own Tasks (REQ-010), unless one blocks the main journey (a prerequisite, its own Task first).
- Building the Applications catalog itself and publishing the SDK packages: framework work in its own Task(s) (DEC-010, FW-002). This ticket provides Lead Radar's own repository and released package, and its catalog entry when the catalog exists.
- Shipping Lead Radar built into AutoByteus (Ryan 2026-12-02: no).
- Monitoring, alerts, scheduled searches, CRM export, sending or posting anything.
- Changes to the hack-day repository `ryan-zheng-teki/lead-radar` or its demo (Task `-8`).
- Pre-entry setup UI in the standalone host (`autobyteus-app start` has no setup page yet; `FU-002` in `autobyteus-37`).

### Non-Goals

- Matching the hack-day app's speed: agent runs on a subscription may take several minutes.
- Checking quotes against the live page: Reddit blocks fetching (Measured; DEC-005). As in the hack day, quotes are checked against the text Tavily returned.

### Preserved Behavior Boundary

- Framework contracts (import, launch setup, runtime bootstrap, `configurationFields` / vault contract) unchanged by this ticket; BEH-004's "nothing is sent".

### Prerequisites

- Framework Task A = `autobyteus-45` (an application can be built outside the AutoByteus repository: SDKs and devkit installable from npm; `autobyteus-36` depends on it), proposed 2026-12-02 in `framework-task-proposals-application-distribution.md`. It blocks only Lead Radar's own repository and release (REQ-013); everything else proceeds.
- Related, not blocking: framework Task B = `autobyteus-46` (Applications catalog), **delivered** on `origin/personal` (`4a8c53c0f4`, 2026-12-03); the listing is released and empty. AC-015(b) is checked after Lead Radar's first release and its listing entry.
- **Prerequisite P-1 (DONE 2026-12-04: `autobyteus-54` merged on `origin/personal` at `02f76dacb0`, finalization `130b3056fa`; native `search_tools` now finds per-run application tools and returns their schemas; proven by its team with a real local model):** on the native AutoByteus runtime an agent cannot discover its application's tools.
  - Cause: `autobyteus-ts/src/agent/tool-search/agent-tool-search.ts` `search()` (l.79-83) resolves names only through `defaultToolRegistry`. Application tools are per-run instances (`application-agent-tool-composer.ts`) that are never registered there.
  - Effect: `search_tools` lists the tools but answers "No searchable tool matches submit_profile". A schema mismatch on `call_tool` returns no schema.
  - Blocks: AC-008 a with a real agent, and DEC-009 (Nebius / API-key models).
  - Evidence: `evidence/api-e2e/API-27-*` (two real local models, both fail at the first tool call).
  - Platform functionality, not Lead Radar's: an `agent.md` workaround is ruled out by the design's escalation trigger.
- **Prerequisite P-2 (open, 2026-12-03, CRR-003 F3):** without a Codex login, an application whose bundled default slot cannot run is quarantined, and its setup cannot be reached.
  - Cause: `application-definition-runtime-readiness.ts:67-72` turns the non-runnable slot into a "setup required" diagnostic. `application-platform-lifecycle.ts:111-117` then quarantines the application (since `6950a24e1b`, autobyteus-296).
  - Effect: the slot GET/PUT, every query and command return 503, and Studio shows "Unable to load application setup …".
  - Blocks: AC-002 / SCN-002 for every user without a Codex login, AC-010 (Claude) and DEC-009 (API-key models).
  - Evidence: `evidence/api-e2e/API-24-no-codex-login-quarantine.log`, `screenshots/API-24-*`.
  - Platform functionality: it affects every application with a bundled default.
- P-1 and P-2 were sent to the delegating agent as suggested Tasks on 2026-12-03. They are now **`autobyteus-54`** (P-1) and **`autobyteus-55`** (P-2): TODO, and dispatched to new team copies on Ryan's word. `autobyteus-36` depends on both and waits for them. The alternative is Ryan narrowing the first release to Codex users (a requirement change he would approve). It is not recommended: choosing the runtime is REQ-002's core, and Nebius was his explicit request.
- Done: `autobyteus-37` (configuration and vault) on `origin/personal` @ `393eb49593`; step-1 framework probe passed all five checks (`evidence/step1-framework-probe/README.md`).

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Lead Radar is an AutoByteus application package that passes the devkit validator and installs by import from a local path. Importing it installs Lead Radar and nothing else. | BEH-001 | Must | "Installable application" | Devkit pack/validate and import exist (doc) | Task (a); DEC-002 |
| REQ-002 | The app declares one `AGENT` execution-resource slot (`leadFinder`) with a complete bundled default, plus 5 `configurationFields[]`: `disclosureName` (text, optional, max 120); `draftTone` (choice: `friendly` / `professional` / `short`, required, default `friendly`); `platforms` (multiChoice over the 9 hack-day sites: Reddit, Hacker News, Indie Hackers, Stack Overflow, Quora, X, LinkedIn, dev.to, Medium; required, default all 9); `maxLeads` (integer 1–20, required, default 20); and `tavilyApiKey` (secret, **required**). Studio blocks entry until every required field, the Tavily key included, has a value; settings can be changed later in the Configure panel. In standalone mode the declared defaults apply, `tavilyApiKey` reads `NOT_SET`, and starting a search is refused with a message naming the missing key. | BEH-002 | Must | "Own keys or subscriptions on the configuration page"; Ryan 2026-12-04: Tavily is required, as in the hack day | `custom-application-development.md` (entry blocked until required fields are valid); required secret accepted by `parseApplicationConfigurationFields` (2026-12-04) | DEC-001, DEC-004, DEC-007, DEC-020 |
| REQ-003 | The app bundles no owner key or hardcoded secret anywhere. Each user enters their own `tavilyApiKey` on Lead Radar's Setup/Configure page. AutoByteus stores it in the platform secret vault (`applicationConfiguration`), and Lead Radar's backend Tavily tools resolve it only at the moment of use. Neither the app page, the AI model, notifications, app storage, logs, nor exported packages ever receive the key value. | BEH-002, BEH-003 | Must | Task constraint; Ryan: vault for app keys; agents never see secrets | `context.configuration.resolveSecret` + `WorkerOutputRedactor` (`autobyteus-37`); Tavily `/search` tested | DEC-001 |
| REQ-004 | Given a website URL or a product name, a search uses the saved settings (`platforms`, `maxLeads`) and produces, as the hack-day app did: (a) a product profile (what it does, problems it solves, ideal customer, how people describe the pain), read from the product's own site through Tavily (page read and site search) or, for a product name, through Tavily search; (b) leads: public posts from the last year on the selected `platforms`, found **only through Lead Radar's Tavily search**, discussion sites first. Each lead has platform, title, author and date if known, source URL, a short quote, and a kind: `asking`, `complaining`, `discussing`, `article` or `competitor`; (c) at most `maxLeads` leads (1–20). A lead is refused when its URL is not among the results this search's Tavily searches returned, is on the product's own domain, or its returned text names the product (own or already-aware content, as in the hack day). Starting a search refuses cleanly if `platforms` has 0 selected options. When submitting leads, the agent lists the `queriesRun` it executed. An empty lead list is refused if `queriesRun` is empty or no post search ran for that search. | BEH-003 | Must | Core value; hack-day behavior (`steps/profile.js`, `steps/leads.js`, `steps/score.js`); prevent silent skipped searches | Hack-day code; Tavily API measured | Task (a); DEC-006, DEC-007, DEC-008, DEC-020 |
| REQ-005 | Each lead gets a fit score from 0 to 10 with a one-line reason, on the hack-day scale: 9–10 for a person asking or complaining about exactly this problem; low scores for articles and competitors. Leads are listed by score. Reply drafts are written for the best leads (score ≥ 5, at most 5): short, specific to the post, matching the saved `draftTone`, and not salesy. Each draft includes an honest disclosure line containing the word "disclosure", using `disclosureName` when configured (otherwise `"disclosure: I work on <product>"`). | BEH-003 | Must | Hack-day behavior + personalized disclosure & tone | Hack-day `steps/score.js`, `steps/draft.js`; prototype; `autobyteus-37` | DEC-007 |
| REQ-006 | Every lead shows its source URL as a link the user can open, and its quote label from REQ-015 (`verified` or `unverified`). An unverified quote is shown as not found in the search text, so the user checks it at the source. | BEH-003 | Must | Trust, as in the hack day | Hack-day UI; `quote.js` | DEC-005, DEC-013 |
| REQ-007 | The user can approve, edit, reject and copy each draft, and the decision is saved. Neither the app nor its agents post, send or contact anyone. | BEH-004 | Must | Human in the loop | N/A | preserved |
| REQ-008 | While a search runs, the page shows its current stage and that it is working. A failed search shows a readable reason and what to do, without revealing the key. Failures include: the Tavily key is refused (401); the Tavily plan has no credits left (432/433); the key cannot be read; Tavily does not answer after retries; the run fails or is stopped; nothing is found. | BEH-003 | Must | Long agent runs; several failure kinds including Tavily key/quota errors | Tavily HTTP codes documented (401/429/432/433) | — |
| REQ-009 | Searches, with their profile, leads, drafts and decisions, are stored on the user's machine in the app's storage and are listed and reopenable after AutoByteus restarts. | BEH-005 | Must | A tool people come back to | App sqlite (Brief Studio) | — |
| REQ-010 | A framework evaluation document records, with evidence from this build (including adopting `autobyteus-37`): what worked, what was missing or awkward, and a recommendation for each finding. Every framework change judged needed is sent to the Project Task Manager as a proposed Task, with blocking ones first as prerequisites. | BEH-006 | Must | Task (b) | Findings FW-001..FW-013 already evidenced | Task (b) |
| REQ-011 | The app's README explains install, setup (runtime/model, Lead Radar settings, getting a free Tavily key, and how the key is stored in the vault), use, and limits (time per search, Tavily credits per search, quote labels). | — | Must | Users install it themselves | N/A | — |
| REQ-012 | Inside the app page, a concise summary of the active non-secret settings is visible: tone, sites, max leads, disclosure name, and the Tavily key's state (`Set` / `Not set` / `Cannot be read`) without ever showing the key. The user then knows what applies to a new search. When a search finishes with 0 leads, the detail view shows the queries tried and a "Run again" action. | BEH-002, BEH-003 | Should | Usability with Configure panel + skipped-search transparency | Backend reads `context.configuration.read()` | DEC-008 |
| REQ-013 | Lead Radar is its own project in `AutoByteus/autobyteus-lead-radar`, built with the published SDKs and devkit (`autobyteus-45`) and released there as an application package file in the Applications listing's format (a `.tar.gz` holding exactly `applications/lead-radar/`, `autobyteus-46` C-2), with its SHA-256. Users install it from the list of available applications once Applications is on (`autobyteus-46`, listing ID `autobyteus/lead-radar`). Until the listing carries it, the same released file installs by hand: extract it and import the folder in Settings → Application Packages (or "Install from a file" once `autobyteus-46` lands). | BEH-001 | Must | Ryan 2026-12-02: "I enable the application and I can see all the available applications … then I can install it … each application itself is its own project" | SDKs on npm 0.1.1 (verified 2026-12-03); devkit create/pack/validate from an empty folder (Measured 2026-12-03); listing and package formats (`autobyteus-46` design C-1, C-2); GitHub-link import needs a prebuilt package at the repository root and is removed by `autobyteus-46` | DEC-002, DEC-010, DEC-015, DEC-016 |
| REQ-014 | A search also lists up to 5 target companies, as the hack-day app did: organizations that would buy and use the product (buyer side), found through Lead Radar's Tavily search (including news), each with a signal (`hiring`, `adopting`, `struggling` or `funding`), a one-line reason and the source link of the result that names it. A company is accepted only with a source link this search's Tavily searches returned. If this part fails, the search still completes with its leads and drafts. | BEH-003 | Should | Hack-day feature ("Target companies (buying signals)") | Hack-day `src/steps/companies.js`, README | DEC-012, DEC-020 |
| REQ-015 | Every lead's quote is checked by the backend against the title and text that Lead Radar's Tavily search returned for that post, with the hack-day rule (normalized; at least 8 characters; parts joined by "…" each found). It is labelled `verified` or `unverified`. | BEH-003 | Must | The hack-day "verified quote", for every lead now that all leads come from Tavily | Hack-day `src/quote.js`, `steps/score.js` | DEC-013 |

## Acceptance Criteria

| AC ID | REQ | BEH / SCN | Trigger | Observable Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 / SCN-001 | Pack, validate, import the package into AutoByteus built from the branch | Validator passes; Lead Radar appears under Applications; no other application is added | Invalid manifest/config rejected at pack/import | Devkit commands; isolated Studio instance |
| AC-002 | REQ-002 | BEH-002 / SCN-002 | Open Lead Radar on Studio's setup page and in-app Configure panel | The setup screen shows the `leadFinder` slot and all 5 `configurationFields` (`disclosureName`, `draftTone`, `platforms`, `maxLeads`, `tavilyApiKey` badge/actions). Entry is blocked until the Tavily key is set; with it and the defaults, saving lets the user enter; edits save and persist; invalid values or unsaved edits block entry with a message | Standalone host: declared defaults, `tavilyApiKey` `NOT_SET`, `startSearch` refused naming the key; 0 selected `platforms` refused cleanly on `startSearch` | Studio browser/API test + standalone host check |
| AC-003 | REQ-003 | — | Configure a synthetic `tavilyApiKey` in the vault, run a search whose Tavily calls go to a local test HTTP endpoint (and/or a live run), then inspect package, repo diff, page traffic/DOM, agent run trace/tool output, app storage, and server/worker logs | 0 occurrences of the key value anywhere outside the encrypted vault (`<redacted-secret>` only if ever logged/returned); `Authorization: Bearer <key>` reaches only the Tavily endpoint, from the app backend; removing the app package removes its vault secret | An unset key: entry blocked in Studio; `startSearch` refused in standalone; no Tavily call | `scripts/check_secrets.sh` + E2E byte search across package, storage, logs, HTTP payloads, and agent run trace |
| AC-004 | REQ-004, REQ-005, REQ-006, REQ-015 | BEH-003 / SCN-003, SCN-004 | Run "cal.com" on Codex (ChatGPT subscription) with default settings and a Tavily key | A profile is shown, with at least 8 leads (≤ `maxLeads`). Each lead has platform, kind, source link and quote, a 0–10 score with a reason, and a verified/unverified label, and the list is sorted. Drafts exist for leads with score ≥ 5 (max 5). Every lead URL is one of the search's Tavily results | Fewer than 8 leads is a failure to investigate, not a pass | Live run in an isolated instance |
| AC-005 | REQ-004 | SCN-003 | Run with a product name only ("Cal.com scheduling") | Same outcome class as AC-004 | — | Live run |
| AC-006 | REQ-007 | BEH-004 / SCN-005 | Approve one draft, edit and approve one, reject one, copy one | States saved and shown again after reload; copied text matches; no outbound post or message by the app or its agents | — | UI plus run transcript check (no posting tool used) |
| AC-007 | REQ-009 | BEH-005 / SCN-006 | Restart AutoByteus | The earlier search is listed and reopens with its leads, drafts and decisions | — | Restart the isolated instance |
| AC-008 | REQ-008 | SCN-007 | (a) Tavily refuses the key (401) or has no credits (432/433); (b) runtime run failure / stop; (c) nothing found; (d) Tavily does not answer (429/5xx/timeout) | Readable message naming the cause and the fix; no raw stack trace or key value; the app stays usable. For (d), the agent retries, then reports the failure | — | (a) stubbed Tavily 401/432; (b) stopped run; (c) nonsense target; (d) stubbed Tavily 503 |
| AC-009 | REQ-008 | SCN-003 | During a run | Stage and "working" state visible until done or failed | — | UI observation |
| AC-010 | REQ-002, REQ-004 | SCN-003 | Run on Claude (Claude subscription), if Ryan's Claude login is available in the test instance | Same outcome class as AC-004 | If no Claude login is available: Evidence Decision | Live run |
| AC-011 | REQ-010 | BEH-006 / SCN-008 | Delivery | Evaluation document exists with evidence for each finding (including `autobyteus-37` adoption); every needed change sent as a proposed Task | — | Document plus message record |
| AC-012 | REQ-011 | — | Delivery | README covers install, setup per runtime, Lead Radar settings & vault behavior, standalone defaults, use, limits | — | Docs review |
| AC-013 | REQ-002, REQ-003, REQ-004, REQ-005, REQ-012 | BEH-002, BEH-003 / SCN-002, SCN-003 | Save custom `disclosureName`, `draftTone: "short"`, restricted `platforms`, `maxLeads: 5` and the Tavily key, then run a search | The active settings summary is visible on the page (Tavily shown as `Set`, no key shown). The Tavily searches are restricted to the chosen sites; ≤ 5 leads are returned; drafts reflect the short tone and the configured disclosure name | — | Isolated Studio E2E (with stubbed Tavily server or live) |
| AC-014 | REQ-004, REQ-012 | BEH-003 / SCN-003, SCN-007 | Agent calls `submit_leads` with `leads: []` | Refused if `queriesRun` is empty or no post search ran for the search. Accepted when post searches ran with 0 matches; the UI then shows the queries tried, "No matching public posts found" and "Run again" | — | Unit/integration test + UI check |
| AC-015 | REQ-013 | BEH-001 / SCN-009 | (a) In a clean clone of `AutoByteus/autobyteus-lead-radar`: `npm ci --include=dev`, `npm run build`, validate, pack the release file; extract it and import it on an isolated AutoByteus; (b) once `autobyteus-46` lands and the listing carries Lead Radar (or a test listing per its DEC-012): turn Applications on, open the list, Install | (a) builds with no AutoByteus checkout; the file holds exactly `applications/lead-radar/`; import installs only Lead Radar, which opens its setup page and runs a search after setup. (b) the same from the list | — | Isolated AutoByteus instance; (b) after `autobyteus-46` |
| AC-016 | REQ-014 | BEH-003 / SCN-004 | Run "cal.com" | 0–5 target companies, each with a signal (`hiring` / `adopting` / `struggling` / `funding`), a reason and a source link from the search's Tavily results. A forced failure of this part still leaves leads and drafts | — | Live run + unit test |
| AC-017 | REQ-004, REQ-015 | BEH-003 / SCN-004 | Run a search | Every lead shows verified or unverified per the quote check. A lead whose URL is not among the search's Tavily results, is on the product's domain, or whose result text names the product is refused | — | Unit test on the check and the refusals + live run |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Start | Steps | Outcome | Alternate / Error | Validity | Evidence | REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | AutoByteus user | Install | Import package | AutoByteus running | Import → listed | Installed | Invalid package rejected (existing) | Supported Normal | import contract | REQ-001; AC-001 |
| SCN-002 | User | User | Configure runtime, settings and the Tavily key | Open the app / Configure panel | Installed | Choose runtime/model + fill/accept settings + enter the Tavily key → save → Enter | In the app; settings stored; key in vault | Missing Tavily key or invalid required setting → entry blocked; standalone: defaults, search refused without a key | Supported Normal | `autobyteus-37` | REQ-002, REQ-003; AC-002, AC-003 |
| SCN-003 | User | User | Find leads | Website or product name → Find leads | In the app | App reads settings → agent reads the product through Tavily, searches posts and companies through Tavily, scores, drafts; progress shown | Results matching settings | See SCN-007 | Supported Normal | hack-day app + step-1 probe | REQ-004, REQ-005, REQ-008, REQ-014, REQ-015; AC-004, AC-005, AC-009, AC-010, AC-013, AC-016, AC-017 |
| SCN-004 | User | User | Judge leads | Results view | Search done | Read profile, leads, sources | Knows whom to reply to | 0 leads → shows queries tried + Run again | Supported Normal | hack-day app | REQ-005, REQ-006, REQ-012; AC-014 |
| SCN-005 | User | User | Prepare replies | Drafts | Search done | Approve, edit, reject, copy | Decisions saved; nothing sent | — | Supported Normal | hack-day app | REQ-007; AC-006 |
| SCN-006 | User | User | Come back later | Open app | Earlier searches | List → reopen | Same results | — | Supported Normal | — | REQ-009; AC-007 |
| SCN-007 | System | Runtime / Tavily | Failure | Run error / Tavily 401, 432 or unavailable / skipped search / nothing found | — | — | Readable message, no secret leaked | — | Supported Normal | Tavily docs + step-1 probe | REQ-008; AC-008, AC-014 |
| SCN-008 | Operational | Solution Designer and team | Evaluate framework | During and after build | — | Record findings with evidence → propose Tasks | Evaluation | — | Supported Normal | Task (b) | REQ-010; AC-011 |
| SCN-009 | User | AutoByteus user | Discover and install Lead Radar | Applications on → available applications → Install | AutoByteus installed | Turn on Applications, open the list, install | Lead Radar installed and ready for setup | Before the listing carries it: install the released file by hand | Supported Normal | Ryan 2026-12-02 | REQ-013; AC-015 |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. No Product Design request; the hack-day page's layout (hero input, stepper, profile, lead cards, draft cards with actions) is the reference, adapted to the app's iframe, plus Studio's `ApplicationConfigurationSection` on setup/Configure.
- Required states: empty (no searches yet); input (with non-secret active settings summary); running with stage; results; 0-lead done state (with queries tried and "Run again"); failed with reason; search history list; draft states (new, approved, edited, rejected, copied).
- Product decisions that need the user: DEC-016 (licence) and DEC-019 (squash), before the first release; they do not change behavior or the design. DEC-001 was revised by Ryan explicitly on 2026-12-04 (SR-007). DEC-003, DEC-005, DEC-007..009, DEC-012..014 and DEC-020 use the recommended options within his direction, and he was informed.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-003 / AC-003 | Security | 0 key values in package, repo, app storage, notifications, agent trace/tool results, logs | Secret gate plus E2E byte search |
| QR-002 | REQ-008 | Reliability | A run that fails or stops leaves the app usable and the search marked failed, never stuck "running" after its run ends | Stop a run (AC-008b) |
| QR-003 | REQ-006, REQ-015 | Integrity | No lead without a source URL from the search's Tavily results; every quote labelled by the backend check | Data inspection |
| QR-004 | REQ-004 | Performance | Measured and reported, not gated: time per search on Codex | Validation timing |

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes, new app data only (searches, profiles, leads, drafts, decisions) in `app.sqlite` plus host-managed settings in `platform.sqlite` and secret in vault.
- Preserve: all searches, leads, drafts, and decisions across restarts. Note: WIP commit `80c1fa36f5` on this unmerged branch is not released data; clean-cut schema/migration updates before merge are fine.
- Acceptable loss: none for saved searches; a search interrupted by a restart may be marked failed.
- Hack-day `runs/` files are not imported.

## External Contracts And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Codex runtime | Runs the agent on the user's ChatGPT login; its own web search is not used | Probe + step 1 | Quota and time per run |
| Claude runtime | Runs the agent on the user's Claude login; its own web search is not used | Code | Not probed live yet (DEC-017) |
| Native runtime | Runs the agent with the user's model key (for example Nebius); needs no search provider, because searching goes through Lead Radar's Tavily tools | Code; P-1 fixed tool discovery | DEC-018 |
| Tavily Search and Extract API (`POST https://api.tavily.com/search`, `/extract`) | Required; the user's own key from the vault. Search: basic = 1 credit, advanced = 2. Extract: 1 credit per 5 pages. Error codes 401/429/432/433 | Measured + Tavily docs | Credit/rate exhaustion |
| Application framework | Manifest v5 (`configurationFields[]`), frontend SDK v6, backend definition v7 (`context.configuration`, `WorkerOutputRedactor`) | `autobyteus-37` merged on `origin/personal` | Findings feed REQ-010 |

## Supplemental Artifacts

| Artifact | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/codex-web-search-probe-output.json` | Search feasibility | REQ-004, REQ-006 | Current | Evidence only |
| `evidence/predecessor-public-demo/*` | Evidence from the cancelled Task | Background | Historical | Evidence only |
| `evidence/step1-framework-probe/*` | Proof of AGENT slot, app tools, event stream, terminate, unrouted `toolNames` | BEH-002, BEH-003 | Current | Evidence only |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | An isolated AutoByteus instance built from the branch can use Ryan's Codex login for validation runs | AC-004 | API/E2E setup | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Tavily key or the runtime's own web search? | First read (SR-004): no owner keys and no extra accounts for users, so runtime search was the default and Tavily optional. Ryan 2026-12-04: convert the hack-day app without changing its behavior, within the framework; "no runtime search fallback" | A required secret setting works (the parser accepts it; the setup page blocks entry until it is set); users bring their own key, so no owner key is involved | **Revised (SR-007): the Tavily key is required, and all searching goes through Lead Radar's backend Tavily tools. There is no runtime web-search mode.** | **Ryan (explicit)** | Decided (2026-12-04) |
| DEC-002 | Where the source lives | Ryan 2026-12-02: each application is its own project | (a) `applications/lead-radar` in the AutoByteus repository with workspace SDKs; (b) its own repository, which needs the SDK packages installable from outside (FW-002: not on npm) | Revised to (b): its own repository, released as a package; making the SDKs installable from outside is part of the catalog Task or its own Task | Ryan (direction) | Decided (revised 2026-12-02) |
| DEC-003 | Keep the two-model comparison and cost? | Hack-day judging features; Ryan 2026-12-02 asks for the hack-day application | Per-token cost means little on a subscription; a second scorer doubles the run time; the agent has one model per run | Keep dropped (recommended; user informed, may reverse) | Solution Designer within direction | Decided (2026-12-02) |
| DEC-004 | Bundled default runtime | Entry must work after one save | Codex like Brief Studio (Measured search); the user can switch | Codex default | Solution Designer | Decided |
| DEC-005 | How to show quote trust | Hack-day promised "verified" | Checking the live page is blocked for Reddit (Measured); Tavily returns the post text | Check every quote against Tavily's returned text and label it verified or unverified (REQ-015), plus the source link always | Solution Designer, revised within Ryan's SR-007 direction | Decided (2026-12-04) |
| DEC-006 | Input: URL only, or also a product name? | Ryan: "usually just the product name or the website" | The agent can search by name | Both | Solution Designer | Decided |
| DEC-007 | Which custom settings to expose on Setup/Configure, and should `disclosureName` be required or optional? | Sets visible setup UX and whether first-time users can enter Lead Radar immediately after picking a runtime | (a) 5 fields: `disclosureName` (text, optional, fallback `"disclosure: I work on <product>"`), `draftTone` (`friendly` / `professional` / `short`, default `friendly`), `platforms` (8 platforms, default all 8), `maxLeads` (1–20, default 20), `tavilyApiKey` (secret, optional); (b) make `disclosureName` required with no default (blocks entry until typed) | Recommend **(a)**: users can enter immediately with sensible defaults (and standalone mode keeps working without a setup page), while anyone can personalize their disclosure, tone, platforms, lead count, and optional Tavily key | User | Decided (recommended option, within direction, 2026-12-02) SR-007: `tavilyApiKey` is now required (DEC-001 revised by Ryan), and `platforms` has 9 options with Quora (DEC-020). |
| DEC-008 | How to handle an agent returning 0 leads (preventing/surfacing skipped searches) | In step-1 probe run 2, Codex skipped searching and submitted `[]`; backend cannot observe Codex/Claude internal search tool calls (`FW-005`) | (a) Require `queriesRun` on `submit_leads`; refuse `leads: []` if `queriesRun` is empty (or if `tavilyApiKey` is set and `search_tavily` was never called); show queries tried + "No matching public posts found" + "Run again"; (b) prompt instruction only + "No public posts found" | Recommend **(a)**: forces the agent to account for its searches, enforces real `search_tavily` usage when Tavily is enabled, and gives the user transparent feedback and a one-click retry | User | Decided (recommended option, within direction, 2026-12-02) |
| DEC-009 | Support Nebius Token Factory as a provider (Ryan, 2026-12-02)? | Ryan has Nebius credit; it was the hack-day model provider; users without a ChatGPT/Claude subscription need an API-key path | AutoByteus already accepts Nebius as a custom OpenAI-compatible provider (Settings → API Keys; base URL `https://api.tokenfactory.nebius.com/v1`); gpt-oss-120b, DeepSeek-V4.1-Flash and GLM-5.3 made correct tool calls (Measured 2026-12-02). The native runtime has no built-in search, so search comes from `tavilyApiKey` (`search_tavily`) or a Settings search provider | Recommend: (a) a supported, tested path (README setup steps, one recommended Nebius model, an acceptance run on the native runtime with Nebius + Tavily), no platform code; (b) a built-in Nebius provider in AutoByteus as a separate framework Task, only if (a) proves too awkward | Ryan | Decided (recommended option, within direction, 2026-12-02) |
| DEC-010 | How users find and install applications | Ryan 2026-12-02: a list of available applications to install, like Extensions; more applications later | AutoByteus has the Extensions catalog but applications install only by local path or GitHub link | Framework Task B (Applications catalog), sent to the Project Task Manager; Lead Radar is its first entry. Outside this ticket | Ryan (direction) | Decided (2026-12-02) |
| DEC-011 | Should a new install start with Applications on? | Raised only for a built-in Lead Radar | — | Withdrawn: Lead Radar is not built in | Solution Designer | Withdrawn (2026-12-02) |
| DEC-014 | Lead Radar's repository | Ryan 2026-12-02: each application is its own project | `AutoByteus/autobyteus-lead-radar` (organisation-owned like the other AutoByteus projects); the hack-day repository `ryan-zheng-teki/lead-radar` stays untouched | `AutoByteus/autobyteus-lead-radar` (recommended; user informed, may change) | Solution Designer within direction | Decided (2026-12-02) |
| DEC-015 | Repository visibility | Listing entries must download without a login (`autobyteus-46` C-1 `packageUrl`); Ryan sees business potential in Lead Radar | Private now; public at the first release | Created private on 2026-12-03 (reversible); made public at the first release, which needs Ryan's word anyway (release decision) | Solution Designer within direction; Ryan at release | Decided (2026-12-03) |
| DEC-016 | Licence of the Lead Radar repository | Public source; Ryan sees business potential; the SDKs are Apache-2.0; the hack-day repository has no licence | (a) No open-source licence (all rights reserved; can be opened later); (b) Apache-2.0 like the SDKs (cannot be withdrawn from released versions) | **Decided (Ryan, explicit, 2026-12-04: "The lead radar is free, open sourced."): open source, Apache-2.0**, the licence of the AutoByteus SDKs and the sample applications (Brief Studio, Socratic Math Teacher). The repository gets the Apache-2.0 `LICENSE` and `"license": "Apache-2.0"`; the README says it is free and open source. Users still pay Tavily for their own searches (free tier available) and their own model provider. The earlier recommendation (a) assumed a commercial product; Ryan chose otherwise | Ryan | Decided (2026-12-04) |
| DEC-017 | Evidence decision: AC-010 (Lead Radar on Claude) with no Claude login assigned to the test (API/E2E request, API-REV-001, 2026-12-03) | The only Claude login in the environment belongs to the Claude Code session running the agents. Using it would copy another account's credentials into a test node and spend that account | (a) Ryan assigns a Claude login for a throwaway node; (b) accept AC-010 as unverified | **(b), decided by the Solution Designer within AC-010's stated alternative ("If no Claude login is available: Evidence Decision"); Ryan informed 2026-12-03.** AC-010 stays unverified, and the README and release notes must not state that Claude runs were tested. That session's login must not be used. API/E2E runs AC-010 if Ryan later assigns a login. The Claude path's app side is covered by the scripted runs (every tool call) |
| DEC-018 | Evidence decision: the full Nebius run on the native runtime (DEC-009, design "Risks": "validation runs one") (API/E2E request, API-REV-001, 2026-12-03) | No Nebius key is assigned to the test; the hack-day keys are Ryan's own and must not be used. Independently, API-27 shows the native runtime cannot reach the app's tools with any real model: `search_tools` answers "No searchable tool matches submit_profile" | (a) after the native tool-discovery problem is fixed, Ryan supplies a Nebius key through the test vault and API/E2E runs it; (b) accept it as unverified, with the single-call probes | **(b) for this round, decided by the Solution Designer; Ryan informed 2026-12-03.** Not running it hides nothing: API-27's finding blocks every native model, whatever the key. That finding goes through the code reviewer's failure-origin review, and its outcome decides how it is fixed. Until a full native run passes, the README and release notes must not say that Lead Radar works with Nebius or any API-key model on the native runtime. The recorded single tool-call probes (gpt-oss-120b, DeepSeek-V4.1-Flash, GLM-5.3) stay evidence of the provider path only Revised 2026-12-04, after P-1: API/E2E reruns API-27 and runs a full native-runtime search with the real local models on this environment's LM Studio host. That proves the native path for AC-008 a and DEC-009 with no key. The **Nebius-specific** full run stays unverified until Ryan assigns a key through the test vault. The README may say that Lead Radar works on the native runtime with a tool-capable model only once that run passes, and still not name Nebius as tested. SR-007: the native runtime needs no search provider any more, because searching goes through Lead Radar's Tavily tools. The native full run with the local models also needs a Tavily key for the test (the test vault, assigned by Ryan), or a local Tavily stub, which proves the path but not Tavily itself. |
| DEC-019 | The unreleased Lead Radar code in the public AutoByteus repository's history | The AutoByteus ticket branch was pushed to the public `AutoByteus/autobyteus-workspace` on 2026-12-03 (`1345842fc2`). Its history holds the WIP app, including an Apache-2.0 `LICENSE` file at `80c1fa36f5`, while the licence is undecided (DEC-016) and the app repository is private (DEC-015). A normal merge at finalization would put that history into `personal` permanently | (a) Remove the public branch and squash the ticket branch at finalization, so `applications/lead-radar` never enters `personal`'s history; (b) merge normally | **Removed the public branch at once (2026-12-03, the Solution Designer; reversible, since the local branch holds every commit; no secret was in it: scan of the pushed tree).** Squashing at finalization was recommended because of the undecided licence. **DEC-016 is now Apache-2.0 (2026-12-04), so the Apache-2.0 `LICENSE` in that history matches the decision and the app becomes public at its first release: a normal merge no longer exposes anything.** **Decided by the Solution Designer (2026-12-04), on Ryan's word to publish and to leave technical choices to the team ("You're doing software engineering"): squash at finalization, so `personal`'s history holds the ticket documents, not an app that lives in its own repository. Delivery pushes `personal` when the manager's merge freeze is lifted.** Until he decides, the ticket branch is not pushed (`pushRemote` set to a non-existent remote) |
| DEC-020 | Which hack-day details does the conversion restore? (Ryan 2026-12-04: "the behavior will not change", within the framework) | The hack-day code, `lead-radar/src/steps/{profile,leads,score,companies}.js` | Restore: (1) reading the product through Tavily (page read + site search); (2) the lead kind (`asking`, `complaining`, `discussing`, `article`, `competitor`) and the hack-day score scale; (3) Quora among the sites; (4) leads only from the search's Tavily results, excluding the product's own domain and posts that name the product; (5) buyer-side companies with the hack-day signals (`hiring`, `adopting`, `struggling`, `funding`), including news search, with a source link that the search returned; (6) advanced depth and the last year for posts. Within the framework the two-model comparison and cost stay out (DEC-003): an agent run has one model | Restored as listed | Solution Designer within Ryan's explicit direction; user informed | Decided (2026-12-04) |
| DEC-021 | Evidence decision: real Tavily (AC-004's 8-lead count, AC-005, AC-008 a/d beyond the 401, AC-016/AC-017 against real responses) (API/E2E request, API-REV-003, 2026-12-04) | Every search in round 3 runs the real node, worker, vault and tools with a local Tavily stand-in (7 eligible posts, so 8 leads cannot be reached). The one real Tavily answer is a 401 for a synthetic key (API-37). No key is assigned for testing; the owner and hack-day keys are off limits. The whole feature depends on real Tavily answers | (1) Ryan assigns a Tavily test key (test environment `LEAD_RADAR_TAVILY_KEY`, stored only in the throwaway node's vault, never printed; about 60–90 credits for three runs) and API/E2E runs `live-full-run.ts … real`; (2) accept as unverified risk, Ryan runs one search after delivery; (3) Ryan runs the search and sends the result file | **Revised 2026-12-04 on Ryan's direction to publish first and set his own key in the setup page: option (3), done after the release. Ryan's first search with his own key is the real-Tavily proof; its result is recorded when he reports it. The release is not held for a test key. The claims limits stay: no lead count in the README or release notes until a real search has passed.** Original decision: decided by the Solution Designer; Ryan informed 2026-12-04. Round 3: these parts are recorded as `Not Proven` (pending this decision), not as failures; the round result goes to the code reviewer as usual. Before the first release, real-Tavily evidence is a release gate: option (1) as soon as Ryan assigns a key, otherwise option (3). Option (2), releasing without one real search, is not accepted: the core feature depends on it.** When the key arrives, API/E2E runs the real search on Codex (AC-004 a, AC-005) and one local model, and checks AC-016/AC-017 on the real results; 429/5xx stay covered by the stand-in and unit tests (AC-008 d). No README or release-note claim about lead counts until a real run passes | Solution Designer (evidence); Ryan (the key) | Decided (2026-12-04); key pending |
| DEC-022 | Does the first release wait for P-2 (`autobyteus-55`)? | Until P-2 lands, a node without a Codex login quarantines Lead Radar (its bundled default slot is Codex), so its setup page cannot be reached there. P-2 is a platform fix: Lead Radar needs no change when it lands | (a) wait; (b) release now, with the limit stated in the README until P-2 lands | **Reversed by Ryan (2026-12-04, after P-2 was explained: "the task is still not done yet. Ask a delivery engineer to stop there"): (a), the first release waits for P-2.** Earlier the same day: (b), decided by the Solution Designer on Ryan's direction to publish. README Setup states: "Until AutoByteus fixes it (autobyteus-55), Lead Radar's setup page opens only on a node signed in to Codex; after it, any runtime." No new Lead Radar version is needed when P-2 lands; AC-002's no-Codex part is then proven by API-24 | Ryan | Decided (2026-12-04): the release stays public and listed (Ryan: "it's in public, that's what I want"); finalization does not wait for P-2 either (Ryan: "go ahead"). The no-Codex check (API-24 rerun) and the README note's removal go to FU-008, under `autobyteus-55`'s acceptance |
| DEC-012 | Include target companies (buying signals)? | Hack-day feature; Ryan wants the exact application | Agent can run the extra searches; costs some time and search credits | Yes, as Should (REQ-014) | Solution Designer within direction | Decided |
| DEC-013 | Restore verified quotes? | Hack-day feature | All leads now come from Lead Radar's Tavily search | Yes, for every lead (REQ-015) | Solution Designer within Ryan's SR-007 direction | Decided (2026-12-04) |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001 | SCN-001 |
| REQ-002 | UC-002 | BEH-002 | AC-002, AC-010, AC-013 | SCN-002 |
| REQ-003 | UC-002, UC-003 | BEH-002, BEH-003 | AC-003, AC-013 | SCN-002, SCN-003 |
| REQ-004 | UC-003 | BEH-003 | AC-004, AC-005, AC-010, AC-013, AC-014 | SCN-003 |
| REQ-005 | UC-004 | BEH-003 | AC-004, AC-013 | SCN-004 |
| REQ-006 | UC-004 | BEH-003 | AC-004 | SCN-004 |
| REQ-007 | UC-005 | BEH-004 | AC-006 | SCN-005 |
| REQ-008 | UC-003, UC-007 | BEH-003 | AC-008, AC-009 | SCN-003, SCN-007 |
| REQ-009 | UC-006 | BEH-005 | AC-007 | SCN-006 |
| REQ-010 | UC-008 | BEH-006 | AC-011 | SCN-008 |
| REQ-011 | UC-001, UC-002 | — | AC-012 | SCN-001, SCN-002 |
| REQ-012 | UC-002, UC-004 | BEH-002, BEH-003 | AC-013, AC-014 | SCN-002, SCN-004 |
| REQ-013 | UC-009 | BEH-001 | AC-015 | SCN-009 |
| REQ-014 | UC-010 | BEH-003 | AC-016 | SCN-004 |
| REQ-015 | UC-004 | BEH-003 | AC-017 | SCN-004 |

## Architecture Phase Input

- Scenario paths: SCN-001..SCN-008.
- Constraints: no owner keys; no secret ever exposed outside vault/backend resolution; framework contracts unchanged; nothing sent; hack-day repo untouched.
- To revise in `design-spec.md` for SR-007:
  - remove the runtime search mode (`search_mode`, its launch-message variant, the `no_web_search` path, `search_web`/`read_url` in the agent's tool list);
  - make `tavilyApiKey` required, and refuse at start when it is `NOT_SET` or `UNAVAILABLE`;
  - a Tavily page-read tool for the product profile, and a news scope for companies;
  - leads only from recorded results, excluding the product's domain and posts that name the product;
  - the lead `kind`;
  - quote checks over title + content, two labels;
  - the hack-day company signals;
  - Quora in the platform list.
- Facts to verify: UNK-002 (time and quota); secret redaction and vault resolution in real Studio E2E (`AC-003`, `AC-013`).
- Risks: RSK-001 quote accuracy; long runs; standalone host has no setup UI yet (`FU-002` in `autobyteus-37`).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: Yes
- Desired and preserved behavior are explicit: Yes
- Scope and non-goals are clear: Yes
- Requirements and acceptance criteria are testable and traceable: Yes
- Applicable scenarios are covered with validity and evidence: Yes
- Product design and supplemental evidence is integrated consistently: N/A
- Applicable UI/UX approval and final visual-reference basis are recorded: N/A
- Material assumptions and decisions are visible, each with reasoning and recommendation: Yes
- Content ready for approval: Yes
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: Yes. SR-007 approved by Ryan explicitly (2026-12-04); earlier basis within the user's direction, user informed (2026-12-02)
- Exact requirements and supplement approval basis recorded: Yes (SR-007)
- Approved requirements package ready for architecture design: Yes
- Remaining blocker: none for design. P-2 (`autobyteus-55`) blocks AC-002 for users without Codex and AC-010; DEC-016 and DEC-019 block the release
