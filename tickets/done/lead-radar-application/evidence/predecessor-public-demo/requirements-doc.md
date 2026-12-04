# Requirements Document — public-demo

## Document Status

- Status: `Ready for Approval`
- Current solution revision ID: SR-001
- Package identifier: `public-demo`
- Request / ticket: Project Task `ai-builders-commit-hack-day-berlin-2026-7` — "Put Lead Radar on a free public URL so people can try it and give feedback, without exposing Ryan's API keys"
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`) on behalf of the user (Ryan)
- Requirements owner: Solution Designer
- Date: 2026-11-22
- Approved by and reference: pending — DEC-001, DEC-002, DEC-003 need the user
- Exact approved requirements baseline / solution revision: pending (SR-001 proposed)
- Behavior-defining supplements and their approved versions: None
- Direction change under discussion (user, 2026-11-22): Ryan thinks SaaS apps like this will die and proposes making Lead Radar a local AutoByteus application, bought once, where users use their own subscriptions or keys. Until he chooses (option A: drop the hosted app; option B: a keyless samples-only showcase plus the AutoByteus app as a separate Task), this baseline is on hold and DEC-001..DEC-003 are not asked further.

## Problem And Desired Outcome

- Problem: Lead Radar only runs where someone has a clone and a `.env`. Nobody outside Ryan's machine can try it, so there is no feedback. Putting the current server on a public URL as it is would let anyone spend Ryan's free credits without limit. One live run costs about 29 Tavily credits and the free plan has 1,000 a month, so about 34 runs would use up a month, and only about 2 runs are left until 2026-12-01. After that every visitor would see a raw provider error.
- Affected actors or systems: public visitors; Ryan as owner; Ryan's Tavily and Nebius accounts; a free hosting account (Ryan's).
- Desired outcome: a free public URL where anyone can see what Lead Radar does and leave feedback, and where live runs use only Ryan's free credits, in rationed amounts. Ryan's keys never leave the server. When the free credits are used up, the app still shows sample results and still collects feedback. Ryan can read the feedback and see how much free credit is left.
- Observable definition of success: from a network outside Ryan's, the URL loads, a sample run shows, a live run works while budget remains, the limit and out-of-credit states are clear messages, feedback submitted there appears on Ryan's owner page, and no key value appears in any page, response, repository file or log.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001, SCN-002 | Runs only on a local machine with `npm start`; no public URL | Reachable at a free public HTTPS URL from any network | Run pipeline, page layout, stream of stages, human approve/edit/reject (nothing is sent) | Task facts; README |
| BEH-002 | Operational | SCN-006 | Keys server-side from `.env`; not sent to the browser | Same, on the host: keys only in the host's secret environment settings, entered by Ryan; dedicated new keys | Keys never in repo, browser, logs or responses | `src/config.js`, `server.js` |
| BEH-003 | System | SCN-002, SCN-003 | Unlimited runs by anyone | Live runs rationed per visitor and overall; at most a small number at once | — | `server.js` |
| BEH-004 | System | SCN-004 | Provider out-of-credit shows a raw HTTP error | Clear "free credits used up" state with samples and feedback | — | `src/tavily.js`; Tavily 432 |
| BEH-005 | System | SCN-002 | Each run writes `runs/*.json` to local disk | Public deployment completes runs without needing a writable disk | Local `npm start` keeps writing `runs/` (used by `npm run compare`) | `src/pipeline.js` |
| BEH-006 | User | SCN-005 | No current supported behavior | Visitor leaves feedback in the page | — | — |
| BEH-007 | Operational | SCN-007 | No current supported behavior | Ryan reads feedback and credit status on a private owner page | — | — |
| BEH-008 | User | SCN-001 | No current supported behavior | Visitor can open a recorded sample run at no cost | — | `runs/*.json` |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Visitor | Understand and try Lead Radar, say what they think | Sample always; a live run when budget allows; easy feedback | No sign-up; no key needed |
| Ryan (owner) | Collect feedback, keep keys safe, spend nothing | Feedback and credit status in one private place; no charges | Free credits only; sets up his own accounts |
| Tavily / Nebius | Ryan's providers | Used only within free credits | Tavily 1,000 credits/month; Nebius promo balance, no balance API |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Visitor opens the public URL and views a sample run | SCN-001 |
| UC-002 | Visitor starts a live run within the budget | SCN-002 |
| UC-003 | Visitor hits a limit (own daily limit, overall daily limit, runs busy) | SCN-003 |
| UC-004 | Free credits are used up at a provider | SCN-004 |
| UC-005 | Visitor gives feedback | SCN-005 |
| UC-006 | Ryan sets up the deployment with his own accounts and new keys | SCN-006 |
| UC-007 | Ryan reads feedback and credit status | SCN-007 |

### Out Of Scope

- Visitors' own API keys (DEC-003; recorded as follow-up FU-001).
- Lead quality, scorer deadline, model choice, cheaper search settings (Task `-6` and later tickets).
- Accounts, sign-up, payments, a custom domain, paid plans of any provider.
- Sending messages to leads, storing visitors' run results for later.

### Non-Goals

- Serving many live runs: the free budget allows about 34 a month.
- Perfect protection against a determined attacker. The aim is that no one, and no bot, can spend money or use up more than the configured share of the free budget.

### Preserved Behavior Boundary

- The pipeline's output and NDJSON event contract, the page's existing run journey, and local `npm start` / `npm run compare` with `.env` (BEH-001, BEH-002, BEH-005 preserved columns).

### Prerequisites

None. Accounts and new keys are Ryan's actions within this ticket (UC-006), not other functionality.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Lead Radar runs at a free public HTTPS address on a free hosting plan owned by Ryan, with no domain purchase and no paid plan. | BEH-001 | Must | Ryan's direction | Vercel Hobby: 300 s max duration vs 27–83 s runs; free; zero-config Node server support (docs). Streaming to be verified in design (RSK-002) | Task; DEC-001 |
| REQ-002 | Ryan's keys exist only in the host's secret environment settings. They never appear in the repository, any HTTP response or page, the browser, or logs. The public deployment uses newly created keys, and the hack-day keys are revoked once it works. | BEH-002 | Must | Task constraint; hack-day keys were pasted in chat | N/A | Task; DEC-006 |
| REQ-003 | Public use costs Ryan nothing. Live runs use only the providers' free credits, and no path can cause a charge. | BEH-003 | Must | Ryan: "no paid spending" | Tavily free plan cannot charge without pay-as-you-go enabled; Nebius cannot charge without a card (docs); confirmed by Ryan's dashboards (UNK-003) | Task comment; DEC-002 |
| REQ-004 | Live runs are rationed: a per-visitor daily limit, an overall daily limit, and a cap on runs at the same time. All three are configurable without code changes, and the defaults are those in DEC-002. The limits hold across server instances and restarts. | BEH-003 | Must | One visitor or bot could otherwise use the month's budget in minutes | Shared store available free (Upstash, docs) | DEC-002, DEC-007 |
| REQ-005 | Before starting a live run, the app stops live runs when the remaining Tavily free credit is below what one run needs. If a provider refuses for lack of credit during a run (Tavily 432/433, Nebius balance errors), the app switches to the out-of-credit state for both providers until the next check shows credit again. | BEH-004 | Must | Either provider running out stops the app (manager) | Tavily `/usage` measured; 432 documented; Nebius has no balance API, so detection is by refusal | DEC-005 |
| REQ-006 | A visitor can always open at least two recorded sample runs (real past runs) shown in the same result layout, without spending any credit. | BEH-008 | Must | Value for every visitor despite ~34 live runs a month | Saved run files exist (14) | DEC-004 |
| REQ-007 | The page shows the visitor how many live runs are available to them now, and why runs are limited. When a limit or the out-of-credit state applies, it shows a clear message in place of a raw error, with sample runs, the feedback form and the link to run Lead Radar from the repository with one's own keys. | BEH-003, BEH-004 | Must | Ryan asked what visitors see when credits are gone | N/A | DEC-005 |
| REQ-008 | A visitor can submit feedback from the page (a rating, free text, and an optional contact) at any time: after a sample, after a live run, and in the limit and out-of-credit states. Feedback is stored durably until Ryan deletes it, and is rate-limited per visitor. | BEH-006 | Must | Ryan wants real feedback | Shared store (free) | DEC-004 |
| REQ-009 | Ryan has a private owner page, protected by a secret only he sets, that shows: feedback (newest first, with the company URL the visitor ran, if any); live runs today and this month; Tavily free credit used and left with the reset date; the Nebius balance status (last refusal, plus a link to the Nebius console, since there is no balance API); and the current limits. | BEH-007 | Must | "Ryan knows where to read it"; "how much is left" for both providers | Tavily `/usage` measured; Nebius no API (docs) | DEC-008 |
| REQ-010 | On the host, a live run completes, or fails with a clear message, within the host's maximum request duration, and does not need a writable disk. Local runs keep writing `runs/`. | BEH-005 | Must | Host limits | Runs 27–83 s measured; 300 s limit (docs) | — |
| REQ-011 | The page says briefly what is stored (entered company URLs, feedback, a short-lived anonymised visitor identifier for the limits), and keeps visitor IP addresses only in a form and for a time that the limits need. | BEH-003, BEH-006 | Must | GDPR (Ryan is in Berlin); minimal data | N/A | DEC-009 |
| REQ-012 | README and RELEASE.md describe the public setup: host, the environment settings and secrets Ryan sets, the limits and how to change them, where feedback and credit status are read, and how to revoke and rotate keys. TESTING.md covers checking the public deployment. | — | Must | Task constraint | N/A | Task |

## Acceptance Criteria

| AC ID | Related REQ | Related BEH / SCN | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 / SCN-001 | Deployed | The public URL returns the Lead Radar page over HTTPS when fetched from a network outside Ryan's machine | — | External fetch (a remote fetch service, not this container, which runs on Ryan's Mac) plus a browser load |
| AC-002 | REQ-006 | BEH-008 / SCN-001 | Any state, including out of credit | A sample run renders profile, leads, drafts and comparison; Tavily usage and run counters are unchanged | — | Tavily `/usage` before and after; owner-page counters |
| AC-003 | REQ-001, REQ-004, REQ-010 | BEH-001, BEH-003 / SCN-002 | Budget available | A live run on the public URL streams stages and finishes with leads and drafts in under 300 s; per-visitor and global counters go up by 1 | Provider failure mid-run gives a readable message | One gated live run on the public URL (≈ 29 credits) |
| AC-004 | REQ-004, REQ-007 | BEH-003 / SCN-003 | Visitor has used their daily live runs | Another live run is refused before any provider call, with a clear message, the next available time, and samples and feedback still available | The global daily cap and the concurrency cap behave the same way | Low limits set for the test, or a forced counter; Tavily usage unchanged on refusal |
| AC-005 | REQ-004 | BEH-003 / SCN-003 | Two server instances or a restart | Counters persist across a restart or redeploy, and a second instance sees the same counts | — | Redeploy or restart between two requests |
| AC-006 | REQ-005, REQ-007 | BEH-004 / SCN-004 | Remaining Tavily credit below one run's need, or a provider refusal | No live run starts. The page shows the out-of-credit message with samples, feedback and the repository link. No raw HTTP error text is shown | Nebius refusal is detected by its error; the state clears when credit is back | Real state (credits are ≈ 84 now) or a configured threshold above the remaining credit; a simulated provider refusal against a fake endpoint is acceptable for the Nebius path |
| AC-007 | REQ-008 | BEH-006 / SCN-005 | Any state | A submitted feedback entry appears on the owner page with rating, text, optional contact, time and the run URL, and is still there after a redeploy | Empty or oversize text is refused with a message; too many entries from one visitor are refused | Submit on the public URL, read on the owner page |
| AC-008 | REQ-009 | BEH-007 / SCN-007 | Owner opens the owner page with the secret | Shows feedback, runs today/month, Tavily used/left plus the reset date, the Nebius status plus the console link, and the limits | Without the secret, or with a wrong one: no data (401/404), and the secret is not in the page source | Public URL with and without the secret |
| AC-009 | REQ-002 | BEH-002 / SCN-006 | Deployed | Each key value counts 0 in: the repo (`git grep`), the page and every response captured during a run and on the owner page, the browser bundle, and the host logs Ryan can export | — | `grep -c -F` with keys loaded unechoed, as in TESTING.md; host logs checked by Ryan or via access he grants |
| AC-010 | REQ-003 | — / SCN-006 | Setup | Ryan confirms that Tavily pay-as-you-go is off and that no card or auto top-up exists at Nebius. Tavily `/usage` shows `paygo_usage` 0 | — | Ryan's confirmation plus the `/usage` probe |
| AC-011 | REQ-010 | BEH-005 | Local `npm start` | Local runs still write `runs/` and `npm run compare` works. Hosted runs do not depend on a writable disk | — | Local run plus code check |
| AC-012 | REQ-011 | — / SCN-005 | Page | The privacy note is visible. The store holds no raw IP address, and visitor identifiers expire within the limit period | — | Inspect the store keys and TTLs |
| AC-013 | REQ-012 | — | Delivery | README, RELEASE.md and TESTING.md describe the public setup as built | — | Docs review |
| AC-014 | REQ-002 | SCN-006 | After the public deployment works | Ryan has revoked the hack-day keys. A probe with the old Tavily key returns 401 | — | Probe with the old key from `lead-radar/.env` |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger / Entry | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Visitor | See what Lead Radar does | Opens the URL, chooses a sample | Any | Opens page → picks a sample → sees results → may give feedback | Full result view, no cost | — | Supported Normal Scenario | Task (people use it, feedback) | REQ-001, REQ-006; AC-001, AC-002 |
| SCN-002 | User | Visitor | Try it on their own company | Enters URL, Find leads | Budget available | Run streams → leads, drafts → may give feedback | Live result | Provider error → readable message | Supported Normal Scenario | Existing journey | REQ-004, REQ-010; AC-003 |
| SCN-003 | User | Visitor | Try again or try a second company | Find leads | Visitor/global/concurrency limit reached | Refused before spending | Clear message, samples, feedback | — | Supported Normal Scenario | Tiny budget (measured) | REQ-004, REQ-007; AC-004, AC-005 |
| SCN-004 | System | Provider | Free credit runs out | Pre-run check or provider refusal | Tavily below one run, or Nebius refuses | Live runs stop for everyone | Out-of-credit state | Clears when credits are back (Tavily on the 1st) | Supported Normal Scenario | Tavily 84 credits left now | REQ-005, REQ-007; AC-006 |
| SCN-005 | User | Visitor | Tell Ryan what they think | Feedback form | Any | Fill → submit → thanks | Stored, visible to Ryan | Validation / rate-limit messages | Supported Normal Scenario | Task | REQ-008, REQ-011; AC-007, AC-012 |
| SCN-006 | Operational | Ryan (with the team) | Set up the deployment safely | One-time setup | Ryan's accounts | Create hosting account and store → create new keys → enter them as host secrets himself → set the owner secret → deploy from `main` | Public URL live, keys only on the host | — | Supported Normal Scenario | Task constraints | REQ-001, REQ-002, REQ-003; AC-009, AC-010, AC-014 |
| SCN-007 | Operational | Ryan | Read feedback, watch credit | Opens the owner page | Has the secret | Views the page | Feedback and credit status | Wrong secret → no data | Supported Normal Scenario | Task | REQ-009; AC-008 |
| SCN-008 | User | Visitor | Use own API keys in the public app | — | — | — | — | — | Technically Possible but Unsupported here (DEC-003) | Ryan's comment | — |

## UI, Interaction, And Experience Requirements

- Applicable: Yes (small additions to the existing page; no Product Design request)
- Linked UI/UX supplement / Product artifacts: N/A — not applicable
- Required states: samples entry; "live runs available: n" line with a short why; limit-reached message (own daily, overall daily, busy); out-of-credit message; feedback form with thanks, validation and rate-limit states; privacy note; owner page (plain, private). Matches the existing visual style, works at 390 px.
- Product decisions that need the user: none beyond DEC-002 (numbers shown to visitors).

## Quality And Non-Functional Requirements

| Quality ID | Related REQ / AC | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-010 / AC-003 | Reliability | A live run ends (result or clear error) within 300 s | Hosted | Live run timing; code check of the overall deadline |
| QR-002 | REQ-002 / AC-009 | Security | 0 occurrences of each key value outside the host's secret settings | All surfaces | Leak counts |
| QR-003 | REQ-009 / AC-008 | Security | Owner data only with the owner secret; the secret is compared in constant time and never rendered | Owner page | Probe with and without the secret |
| QR-004 | REQ-003 | Operability | Monthly cost to Ryan: €0 | Tavily, Nebius, host, store | Free plans; AC-010 |
| QR-005 | REQ-011 / AC-012 | Privacy | No raw IP stored; identifiers expire ≤ 48 h | Store | Inspect keys and TTLs |
| QR-006 | REQ-001 | Compatibility | Zero npm runtime dependencies kept, or a recorded reason if the design needs one | Repo | `package.json` |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: Yes (new store)
- Must be preserved: feedback entries until Ryan deletes them.
- Acceptable loss: counters reset at day/month boundaries; hosted run files are not kept; local `runs/` are unaffected.
- Constraints: GDPR minimalism (REQ-011); store free tier 256 MB / 500K commands per month.
- Unknowns: None for requirements.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Tavily | 1,000 free credits/month, reset on the 1st; `/usage`; 432 at limit | Tavily docs; probe | UNK-001 (event credits) |
| Nebius Token Factory | Promo balance; no balance API; refuses when balance is gone | Nebius docs | UNK-002, error shape |
| Vercel Hobby | Free; 300 s; non-commercial; paused, not billed, on overuse | Vercel docs | RSK-001, RSK-002 |
| Upstash Redis (free) | 500K commands/month, 256 MB | Upstash docs | — |

## Supplemental Artifacts

| Artifact Path | Purpose | Related REQ / AC | Status | Approval Applicability |
| --- | --- | --- | --- | --- |
| `evidence/provider-credit-probe-2026-11-22.txt` | Tavily usage, Nebius key status | REQ-003, REQ-005 | Current | Evidence only |
| `evidence/saved-runs-cost-time.txt` | Cost/duration | REQ-004, REQ-010 | Current | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Ryan can create a Vercel account (GitHub sign-in) and add the free Upstash store from the Vercel Marketplace without a card | REQ-001, REQ-003 | Ryan at setup | Open |
| ASM-002 | Ryan enters keys and the owner secret himself in the Vercel settings, so the keys never pass through the team | REQ-002 | Setup guide | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which free host? | Ryan's account; fit for the app | **Vercel Hobby + free Upstash Redis** (from the Vercel Marketplace): no sleep, deploys from GitHub `main` automatically, 300 s is enough, runs the Node server with almost no change; non-commercial use only. **Render free**: runs as is, but sleeps after 15 min and takes up to ~1 min to wake, a poor first impression for feedback visitors. Neither has a durable disk, so both need the store | Recommend **Vercel + Upstash**, the host Ryan named. It fits this app, and its only drawback, non-commercial use, does not matter for a free feedback demo. Before charging money, move to Vercel Pro or another host (follow-up) | User | Needs user |
| DEC-002 | Budget and limits | Free credits only; ≈ 34 live runs/month (≈ 2 left until 2026-12-01) | Defaults: **1 live run per visitor per day, 3 live runs per day overall, 1 run at a time**; stop automatically when Tavily has less than one run's credit (35) or Nebius refuses; samples are always free | Recommend these defaults. 3/day spreads the ≈ 34/month over about 11 busy days instead of one; 1 at a time keeps a burst from passing the threshold. Ryan can change all three numbers in the host settings without code | User | Needs user |
| DEC-003 | Visitors' own API keys? | Ryan worried about safety and redesign | (a) **Not now**: the repo already offers "clone and run with your own keys", which has zero risk to anyone; (b) later, a design where the browser keeps the visitor's key for the session only, sends it over HTTPS with each run, and the server uses it in memory for that run and never stores or logs it. This is safe enough technically, but it is a redesign of the key handling (keys are process-wide today), and few visitors have both a Nebius and a Tavily key | Recommend **(a) now**, with (b) recorded as follow-up FU-001 if feedback shows demand. Visitors pasting keys into a stranger's demo is a trust hurdle that would cost more feedback than it brings | User | Needs user |
| DEC-004 | Sample runs and feedback channel | Value with tiny budget; Ryan reads feedback | Samples: 2–3 curated past runs (e.g. cal.com, plus one or two others) committed to the repo; they contain only public post URLs, short public quotes and drafts. Feedback: an in-page form stored privately (not GitHub Issues, which are public and need an account; not an external form, which needs another account and loses context) | In-page form plus private store, and samples from real runs | Solution Designer | Decided |
| DEC-005 | What visitors see when credits are gone | Ryan asked | Message: "Today's free live runs are used up" / "This month's free credits are used up — live runs return on <date>", then the samples, the feedback form and "run it yourself with your own keys" (repo link) | Keeps every visit useful and still collects feedback; no raw errors | Solution Designer | Decided |
| DEC-006 | Keys for the public app | The hack-day keys were pasted in chat and are still live | New dedicated keys entered by Ryan into Vercel; hack-day keys revoked after the switch (AC-014) | Limits the damage of any leak to the free credits | Solution Designer | Decided (Ryan's action at setup) |
| DEC-007 | Abuse protection | Tiny budget | Per-visitor, global and concurrency limits that hold across instances; feedback rate limit; no captcha now (add Cloudflare Turnstile later if abused: follow-up) | The limits already make abuse harmless to cost; a captcha adds friction | Solution Designer | Decided |
| DEC-008 | How Ryan sees credit left | Two providers | Owner page shows Tavily used/left from `/usage` (automatic) and app run counts; Nebius: last refusal plus console link, since no API exists | The best available: Nebius offers no balance API | Solution Designer | Decided |
| DEC-009 | Visitor data | GDPR | Store a salted hash of the IP per day for limits, with expiry; store feedback contact only if given; short note on the page | Minimal data | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs | Supplemental Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-002, UC-006 | BEH-001 | AC-001, AC-003 | SCN-001, SCN-002, SCN-006 | Vercel docs |
| REQ-002 | UC-006 | BEH-002 | AC-009, AC-014 | SCN-006 | — |
| REQ-003 | UC-006 | BEH-003 | AC-010 | SCN-006 | probe |
| REQ-004 | UC-002, UC-003 | BEH-003 | AC-003, AC-004, AC-005 | SCN-002, SCN-003 | — |
| REQ-005 | UC-004 | BEH-004 | AC-006 | SCN-004 | probe |
| REQ-006 | UC-001 | BEH-008 | AC-002 | SCN-001 | runs |
| REQ-007 | UC-003, UC-004 | BEH-003, BEH-004 | AC-004, AC-006 | SCN-003, SCN-004 | — |
| REQ-008 | UC-005 | BEH-006 | AC-007 | SCN-005 | — |
| REQ-009 | UC-007 | BEH-007 | AC-008 | SCN-007 | — |
| REQ-010 | UC-002 | BEH-005 | AC-003, AC-011 | SCN-002 | runs table |
| REQ-011 | UC-005 | BEH-003, BEH-006 | AC-012 | SCN-005 | — |
| REQ-012 | UC-006 | — | AC-013 | SCN-006 | — |

## Architecture Phase Input

- Scenario paths to map: SCN-001..SCN-007.
- Constraints: preserved pipeline/event contract and local mode; zero deps preferred; keys only in host env; free plans only.
- Deferred to architecture: Vercel entry style (zero-config `server.js` vs `api/`), store client (REST over `fetch`), counter keys/TTLs, Tavily pre-check caching (the `/usage` rate limit is 20), error mapping, overall deadline, sample format and location, owner page auth.
- Facts to verify: NDJSON streaming on Vercel; static file serving; Nebius error shape on zero balance; Upstash free via Marketplace.
- Risks: RSK-001, RSK-002; overlap with Task `-6` in `src/pipeline.js`.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: Yes
- Desired and preserved behavior are explicit: Yes
- Scope and non-goals are clear: Yes
- Requirements and acceptance criteria are testable and traceable: Yes
- Applicable scenarios are covered with validity and evidence: Yes
- Product design and supplemental evidence is integrated consistently: N/A
- Applicable UI/UX approval and final visual-reference basis are recorded: N/A
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: Yes
- Content ready for approval: Yes
- Remaining content blocker: DEC-001..DEC-003 need Ryan; UNK-001..UNK-003 are facts Ryan reads from his dashboards (they change numbers, not the design)

### Approved Basis Ready For Design

- Approval recorded: No
- Exact requirements and supplement approval basis recorded: No
- Approved requirements package ready for architecture design: No
- Remaining blocker: the user's approval
