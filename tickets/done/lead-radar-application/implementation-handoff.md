# Implementation Handoff — lead-radar-application (Task autobyteus-36)

Implementation of design SR-008 and its tool-name delta SR-009 (requirements SR-007) is complete up to what can be proved without a live model run. Route: Code Review (Large / High). Live agent runs and live Tavily calls are not done (see "Not run"). The SR-006 sections below are kept as history where they still hold.

## Rework Note (IR-007, API-40 addendum)

A page-only Local Fix on top of IR-006 (CRR-006 passed): the header pill no longer sits under Studio's floating configure button at 1440 px, and it wraps below the title's line on narrow widths. App repo head `b573e86` (pushed; `4346d7c` was the header fix reviewed in CRR-008), from base `49ace5c`. Rendered check with a stand-in button at the host's geometry (1440 and 390 px) and a clean-clone run: `evidence/implementation/ir007-topbar-measure.txt`, `clean-clone-run-ir007.txt` (183 passed, 20 skipped; build, validate, package, gate pass). Not checked in real Studio: API/E2E re-shoots. **API-41 folded in:** the search box kept `flex: 1` in the narrow column layout and collapsed to about 20 px at 560 px and narrower; `.search input { flex: none; }` fixes it (head `b573e86`, pushed; measured 52 px at 560 and 390 px; `ir007-search-box-measure.txt`, `clean-clone-run-ir007-search-box.txt`: 184 passed, 20 skipped). See `implementation-revision-record.md` IR-007. Rerun plan: only `styles.css` and one new test changed, so IMP-17..IMP-24 stand except IMP-23, which the new clean-clone run supersedes for the head. No base merge this round.

## Rework Note (IR-006, design SR-008 / SR-009)

ARCH-REV-005 passed design SR-008 (requirements SR-007: the Tavily key is required, no runtime web search, the hack-day behavior restored). Implemented on the app repo from `54c3ee1` (API/E2E's round-2 commits on top of IR-005's `d84d105`), as the review said. Commits: `5af8891` (SR-008), `3e992aa` (the rename below), `bd9f1b7` (a test-list fix); all pushed. Summary of the change: see `implementation-revision-record.md` IR-006.

- **Design impact found at node start.** The tool `read_page` collided with the platform's own browser tool; the node refuses such an application ("Application setup is required: lead-radar: application tool 'read_page' collides with a platform/static Agent Tools MCP adapter"). Pack, validate and the unit tests do not see it. The Solution Designer answered with SR-009: the tool is `read_web_page` (`agent-tools/read-web-page.ts`, service method `readWebPage`). Recorded as FW-023 in `framework-evaluation.md` (the Solution Designer called it FW-017, which is already taken). A manifest test now lists the platform's reserved tool names.
- **Gated e2e and live scripts are not updated.** `tests/e2e/**` and `tests/e2e/live/**` keep the SR-006 shape (runtime mode, `unchecked`, six tools, a stub that serves only `/search`). The design's Removal Plan gives these to API/E2E; each file has a header saying so. The completion grep is clean over `src`, `tests` (without `e2e`), `application.json`, README and DESIGN.md (`evidence/implementation/removal-grep-ir006.txt`) and still matches those five files. API/E2E also needs: the redirect preload to route `/extract`, the stub to answer it, leads that carry `kind`, recorded `posts` results behind every lead, and the new messages.
- **No push to the AutoByteus branch** (`pushRemote=no_push`); `origin/personal` is not touched.

## Resume Note (IR-005, after P-1)

The Solution Designer resumed the ticket after prerequisite P-1 (`autobyteus-54`, merged at `02f76dacb0`). Requirements SR-004 and design SR-006 are unchanged. Application repo head is now `d84d105` (pushed; release file SHA-256 `c065f4565c606d1481566d56fc305368da95ef74d1691f5c8c000abbfde303b4`). The only code change is the nothing-found text, now AC-014's "No matching public posts found". The AutoByteus branch merged `origin/personal` `1fd5d41883` (merge commit `1e70dac1ff`; not pushed, by instruction). See `implementation-revision-record.md` IR-005. Rerun plan: base merged this round, see the last bullets under Checks Run.

## Rework Note (IR-003, after CRR-001)

CRR-001 failed IR-002 with three findings (a Local Fix). All three are fixed at application repo head `7f07190` (pushed); see `implementation-revision-record.md` IR-003 for the delta. Rerun plan: IMP-01, IMP-02, IMP-04 and IMP-05 are superseded by IMP-11 (below), which ran the same clean-clone sequence on `7f07190`. The changes touch `scripts/check_secrets.sh`, the settings service, the search repository and tests only, so IMP-06..IMP-10 (import, rendered page, lockfile) exercise code this fix did not change and stand; the three CR-002/CR-003 edits change no behavior the page uses. No base merge this round.

## Rework Note (IR-004, after CRR-003)

CRR-003 found CR-004 (every `app.sqlite` connection waited 0 ms for a lock the server process also takes) as the failure origin of API-31 and API-32. Fixed at application repo head `73d78aa` (pushed): see `implementation-revision-record.md` IR-004. Rerun plan: the change is in `app-database.ts` only (plus one new test file), which every repository uses, so IMP-01, IMP-02, IMP-04 and IMP-05 are superseded by IMP-13 on `73d78aa`. IMP-06..IMP-10 (import, rendered page, lockfile) do not depend on connection settings and stand; API/E2E reruns its real-node cases (API-31, API-32 and the rest) on a release file built from `73d78aa`. No base merge this round.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High, independent architecture review required and passed (ARCH-REV-004, 10/10, design SR-006 against requirements SR-004). Route after implementation: Code Review.
- Requirements doc: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/requirements-doc.md` (SR-004)
- Investigation notes: `.../investigation-notes.md`
- Solution revision record: `.../solution-revision-record.md`
- Design spec: `.../design-spec.md` (SR-006)
- Supplemental task artifacts: `prototype/sr005/agent-tools.json` and `prototype/sr005/configuration-fields.json` (copied into the app's `application.json`), `framework-evaluation.md` (new this round), `evidence/step1-framework-probe/`
- Design review report: `.../design-review-report.md` (ARCH-REV-004 Pass; the reviewer's edits are uncommitted, I left them out of my commits)
- Architecture review revision record: `.../architecture-review-revision-record.md` (same note)
- Triggering rework report, revision record, or evidence: the ARCH-REV-004 pass message. The earlier paused work (IR-001, SR-003 WIP) is the baseline that was ported

## Current Implementation Summary

- Implementation cycle: `Initial` for SR-008 / SR-009 on top of the SR-006 implementation (IR-006); IR-002 was the full SR-006 implementation
- Implementation revision record: `.../implementation-revision-record.md`
- Current implementation revision ID: `IR-006`
- Related solution revision IDs: SR-008 and SR-009 (design), SR-007 (requirements)
- Related architecture-review revision IDs: ARCH-REV-005 (SR-009's delta is with the architecture reviewer)
- Related code-review revision IDs: CRR-001..CRR-005 for the SR-006 code; none yet for IR-006
- Related API/E2E revision IDs: API-REV-001 (SR-006 code); none for IR-006
- Related delivery revision IDs: N/A
- Triggering finding IDs: AR-013, AR-014, AR-015 (Lows, resolved below)

Where the work is (the commit list below is the SR-006 history; the IR-006 commits are in the Rework Note above):

- **Application repository** `AutoByteus/autobyteus-lead-radar` (private), branch `codex/lead-radar-application`, **pushed**. Local clone: `/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar`. Commits: `09de317` bootstrap and port of the WIP, `98cf009` backend (settings, Tavily, result rules), `a1c779d` page, agent, CI, release and secret-gate scripts, `221d909` README (head). Author: the team identity (AutoByteus Delivery Engineer).
- **AutoByteus branch** `codex/lead-radar-application` in `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application`: `5e856c05a3` removes `applications/lead-radar/**` and restores `pnpm-lock.yaml` to the merge base; `2f414b9d49` merges `origin/personal` (`4a8c53c0f4`) cleanly. This round also adds the ticket documents (this file, the revision record, `framework-evaluation.md`, `follow-ups.md` rows FU-001..FU-004, `evidence/implementation/`), in the commit that follows this file.

What was built (design steps 1–9):

1. **Bootstrap**: devkit starter, the WIP ported to `src/**` with npm dependencies, baseline proven.
2. **Settings**: manifest `configurationFields` (5) and `agentTools` (6); `SearchSettingsService` is the only configuration reader; the settings snapshot and `search_mode` are stored per search; the launch message is built from the stored search; `getSettings` returns the summary and the key state (`set`/`notSet`/`unavailable`).
3. **Tavily**: `tavily-client` (advanced depth, 8 results, include_domains and a one-year range for posts, 30 s timeout, five outcomes), `TavilySearchService` (the only resolver of the key; records queries and results while the search is running; fixed messages), `search_tavily`, failure kind `tavily_failed`.
4. **Result rules**: the `queriesRun` guard on `submit_leads([])`; the lead limit from the stored settings; quote check `verified|unverified|unchecked` computed once at `submit_leads` from the recorded Tavily results (hack-day `normalizeText`/`quoteFound` and URL normalization); `submit_companies` (≤5; in tavily mode the source must be a recorded result URL); the disclosure rule (the word "disclosure" plus the name when set, checked before the count).
5. **Page**: settings line (re-read on load, focus, visibilitychange and before start), quote-label pills, companies card, queries tried with "Run again", per-kind failure texts including `tavily_failed`.
6. **Agent instructions** for both search modes.
7. **CI workflow, README, `package:release` script, secret gate**; clean-clone proof of the new repository.
8. **AutoByteus branch** as above; fresh-clone `pnpm install --frozen-lockfile --offline` proved.
9. **`framework-evaluation.md`** (FW-001..FW-022) and the proposed framework Tasks as `follow-ups.md` rows.

## Choices For The Architecture Reviewer's Lows (ARCH-REV-005)

| ID | Choice | Where |
| --- | --- | --- |
| AR-013 (a) | What counts as a URL target. A target is a website when it has an `http(s)://` scheme, or is a bare `name.tld` with no spaces (`cal.com`, `cal.com/pricing`). Anything with a space is a product name. `startSearch` stores `target_domain` from it; otherwise it stays null until the agent's profile gives a `website` (one conditional write, `COALESCE`, so a stored domain is never overwritten). Known edge: `Node.js` reads as a website (`node.js`); `site` then searches that domain and finds nothing, the agent corrects it with `web`. A `website` column on `searches` keeps what the profile said | `quote-matcher.ts` `isUrlTarget`, `search-launch-service.ts`, `search-repository.ts` `setProfile` |
| AR-013 (b) | "Names the product". A post is refused only when every recorded result for its URL names the product (whole word, at least 4 characters, any case). The quote check runs over the results for that URL that do not name it. Same URL under two spellings: URLs are normalized (scheme, host without `www.`, no fragment, no trailing `/`, query string kept) | `search-result-service.ts` `eligibleResults`, `quoteCheckOf` |
| AR-013 (c) | A null `target_domain` skips the own-site refusal (for leads and companies), and `search_tavily` scope `site` refuses with "The product's website is not known yet: search the web for it, or put it in your profile." | `search-result-service.ts`, `company-result-service.ts`, `tavily-search-service.ts` |
| AR-014 | A `posts` call is two requests (discussion first, then article). It counts as answered when either request answered; a key refusal (401) or no credits (432/433) in either request fails the search `tavily_failed` even when the other request answered, and the key refusal wins over no credits. The results of the answered requests are recorded as one query, discussion results first | `tavily-search-service.ts` `decisiveFailure` |
| AR-015 | A company whose `sourceUrl` is on the product's domain is refused: "This source is on the product's own site: URL. Use a result about the company." The source must also be a recorded result of this search (any scope) | `company-result-service.ts` |

Confirmation for ARCH-REV-006 (SR-009 wordings against the code at `bd9f1b7`): the URL key keeps the query string and drops `www.` (`normalizeUrl`, tested); the names-product refusal applies only when every recorded result for the URL names the product, and the quote check uses the results that do not (`eligibleResults`); own-domain checks are skipped while `target_domain` is null (leads, companies); the URL-target rule is a scheme or a bare `name.tld` without spaces (`isUrlTarget`); `posts` results are listed discussion first and `agent.md` prefers discussion leads; 401 in either request wins, then 432/433, then an answer (`decisiveFailure`); a company `sourceUrl` on `target_domain` is refused. The tool is `read_web_page` in the handler file, service method, `agent-config.json` `toolNames`, launch message, `agent.md`, `application.json` (identical to `prototype/sr009/agent-tools.json`, checked by a script), README and DESIGN.md.

Extra decisions I made inside the design: `read_web_page` maps Tavily's 400 to "Tavily could not read this page." (not "change the query"), and an empty page text gets the same message; `startSearch` refuses an unreadable key with its own text ("Lead Radar cannot read your Tavily key right now. Try again in a moment."); the page disables **Find leads** while the key is not set; the lead card shows its kind as a pill.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the implementation touched the boundaries the design names (manifest and settings, a vault-resolved secret, a new external HTTP service, stored records and a migration, a run lifecycle with asynchronous events, a new repository and release). Nothing turned up that makes it smaller or lower risk.
- Selected route: `Code Review` (unchanged for SR-008 / SR-009)
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. Small decisions made inside the design are under Important Assumptions.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 (REQ-001, 011, 013) | A valid, installable package in its own repository; release file with README and SHA-256 | `application.json`, `package.json`, `scripts/package-release.mjs`, `.github/workflows/check.yml`, `README.md` | Clean clone: `npm ci --include=dev`, typecheck, 121 tests, build, `validate --target package`, `package:release`, secret gate all pass (IMP-05). The extracted tarball imports into an isolated server and shows the app with its 5 fields (IMP-06). The CI workflow itself has not run on GitHub |
| BEH-002 (REQ-002, 003, 012) | Five settings, the key in the vault, the summary visible on the page | `application.json`, `search-settings-service.ts`, `tavily-search-service.ts`, `getSettings` in `index.ts`, `view-model.ts`, `app.ts` | Unit tests (a synthetic key is asserted absent from every output); `GET /configuration` on the isolated server returns the 5 fields with defaults (IMP-06); settings line rendered (IMP-08). `resolveSecret` inside a real tool handler: not run live |
| BEH-003 (REQ-004, 005, 006, 008, 014, 015) | Search uses the stored settings; profile, leads, companies, drafts; quote labels; failure kinds; the `queriesRun` guard | `search-launch-service.ts`, `search-result-service.ts`, `company-result-service.ts`, `tavily-search-service.ts`, `quote-matcher.ts`, `search-lifecycle-service.ts`, `search-run-monitor.ts`, `agent-tools/*`, `agents/lead-radar/*` | 121 unit tests with a fake app context and a stubbed Tavily client; rendered states from seeded data (IMP-08); a real launch from the standalone host reached the runtime and failed at the Codex usage limit with the designed message (IMP-09). A full live run: not run |
| BEH-004 (REQ-007) | Approve, edit, reject, copy; nothing posted | `draft-decision-service.ts`, `draft-repository.ts`, `results-renderer.ts` | Unit tests; rendered: edit and save, approve persists across reload, copy toast (IMP-08) |
| BEH-005 (REQ-009) | Searches kept and listed after restart; searches a restart interrupted are failed on start | `app-database.ts`, `search-repository.ts`, migration `001`, `onStart` recovery in `index.ts` | Unit tests against a fake framework; data kept across a page reload (IMP-08). Restart with a running search live: not run |
| BEH-006 (REQ-010) | Framework evaluation | `framework-evaluation.md`, `follow-ups.md` FU-001..FU-004 | Written; the Solution Designer sends the Tasks |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. No platform code changed; the hack-day repository was not touched.

## Key Files Or Areas

New repository, `src/backend`: `domain/` (platforms, model, context), `migrations/001_create_lead_radar_tables.sql` (final schema), `repositories/`, `services/` (settings, launch, result, company, Tavily search and client, quote matcher, lifecycle, run monitor, read, draft decision, `tool-call.ts`), `agent-tools/`, `index.ts`. `src/frontend` (`app.ts`, `view-model.ts`, two renderers, `index.html`, `styles.css`). `src/agents/lead-radar/` (`agent.md`, `agent-config.json`). `tests/` (8 files, 121 tests, fake context in `tests/support/`). `scripts/` (`package-release.mjs`, `check_secrets.sh`). Also `application.json`, `package.json`, `package-lock.json`, `README.md`, and `DESIGN.md` (pre-existing, followed).

AutoByteus branch: the deletion of `applications/lead-radar/**`, the lockfile restore, and the ticket documents.

## Important Assumptions

1. **Null or invalid settings values**: a stored `draftTone` or `maxLeads` that is null or invalid makes `forNewSearch()` refuse with a message to set it in the Configure panel; no hidden default is applied. The manifest defaults normally prevent it.
2. **Empty `platforms`** (the platform accepts `[]`, FW-013): refused at the search with "Choose at least one site to search in Lead Radar's settings." (the reviewer's optional suggestion).
3. **Vitest ^3.2.4**, not 4: vitest 4 crashes npm 10.9.9's install. Recorded in the evaluation.
4. **The Tavily endpoint is fixed in the client** (no base-URL setting). Tests stub the client, not the network. A live Tavily check needs a network stub or a real key.
5. **Module-level subscription map** in the run monitor: the accepted Principle-16 deviation.
6. The agent's default runtime is `codex_app_server` with `gpt-5.6-luna`, as in the WIP.
7. Query and text limits that the tool schema cannot state (FW-016) are enforced by the handlers with a refusal the model can read, and the tool description names each limit.

## Known Risks

IR-006 (SR-008 / SR-009):

- No live model run and no live Tavily call. A live run needs a Tavily key assigned for testing (never the owner's keys); one search uses about 20 to 30 credits (the README says so).
- Tavily `content` length on X and LinkedIn is unmeasured, so more of their quotes may read "not found" (the README says so).
- The run monitor keeps using the `startSearch` context after the call returns (the module-level subscription map); one long run proves it.
- The gated e2e and live scripts still have the SR-006 shape (see the Rework Note); until API/E2E rewrites them no real-node case of this design has run.
- The agent's behavior under the new prompt (hack-day order, discussion first, kinds, names-product refusals, `read_web_page` use) is unmeasured on a live model.
- The `Node.js` target edge (AR-013 a) above.

SR-006 history:

- A full native-runtime run with a Nebius model is unproven.
- Tavily advanced-depth `content` length on X and LinkedIn is unmeasured; more of their quotes may read "not found".
- The run monitor's stream callbacks keep using the `startSearch` context after the call returns; cover with one long run (3–5 minutes).
- The GitHub Actions workflow has not run.
- Live agent behavior under the new prompt (skipped searches, disclosure wording, honest `queriesRun`) is unmeasured.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: a new application in its own repository, ported from the WIP, with settings, a second search source and result rules added
- Reviewed root-cause classification: N/A (feature work with a repository move)
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: one owner per concern as designed (`SearchSettingsService` the only configuration reader, `TavilySearchService` the only key resolver, one conditional `UPDATE … WHERE status='running'` per status writer). Unit tests cover each owner's rules.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (`platforms.ts` is the single platform list; a test checks that the manifest options equal it)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation: `None` beyond the design's own accepted one (module-level subscription map in the run monitor, Principle 16)
- Changed source implementation files stayed within size guardrails: `Yes`. Largest source files: `lead-radar-renderer.ts` 229 lines (just over 220: one renderer, assessed and left), `app.ts` 190, `search-repository.ts` 190. Largest test file 296 lines
- Notes: none

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: `design-spec.md`, "Persisted Data / State Transition Decision" (one migration `001` with the final schema; validation on fresh test instances)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result: every check ran on fresh instances and fresh data directories
- Migration implementation and focused checks: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- `NODE_ENV=production` is set in this container: use `npm ci --include=dev`.
- `vitest` ^3.2.4 because of the npm 10.9.9 arborist crash with vitest 4.
- AutoByteus checks used an isolated server (port 18731, own data directory) and the devkit standalone host (port 18741). The production node (port 8000, `/home/autobyteus/data`) was not touched. Both servers are stopped. No credential was printed; the launch credential was only in a 0600 file under `/tmp`.
- The untracked SDK `dist/` folders in the AutoByteus worktree were not committed.
- A corepack `pnpm` shim at `/tmp/sm-bin` (no corepack download here).
- Node v22.23.5, npm 10.9.9.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `npm run typecheck` (backend and tests, then frontend) | `221d909` | Linux container, Node 22, npm 10.9.9; fresh clone | all `src/**`, `tests/**` | all | Pass | `evidence/implementation/clean-clone-run.txt` | no `error TS` lines |
| IMP-02 | `npm test` (`vitest run --no-watch`) | `221d909` | same | services, repositories, tool handlers, manifest, quote matcher, Tavily client outcome mapping, result rules | BEH-002..005; AC-003, 008, 013, 014, 016, 017 at unit level | Pass | same file | `Test Files  8 passed (8)`, `Tests  121 passed (121)` |
| IMP-03 | Ten temporary hand mutations of production rules, each followed by the suite | `a1c779d` | same container | the result, lifecycle and settings rules | BEH-003 | Pass (all ten caught by a failing test; each reverted) | none saved | to repeat: break one rule, expect a failing test |
| IMP-04 | `scripts/check_secrets.sh` (key-pattern scan of the tracked files and the package) | `221d909` | same | tracked files, `dist/importable-package` | AC-003, REQ-003 | Pass | same file | `No secret-like value in 76 files.` |
| IMP-05 | Clean clone of the pushed branch: `npm ci --include=dev`, typecheck, test, `npm run build`, `npm run validate -- --target package`, `npm run package:release`, `sha256sum -c` | `221d909` | fresh clone in `/tmp` | whole repository | BEH-001; AC-015 (a), build part | Pass | same file | `Package is valid`, `lead-radar-1.0.0.tar.gz: OK`, sha256 `163e8534debb93fbd9eecca763c471d6202eebb0588dd2ec42a4f3517e087156` |
| IMP-06 | Extract the release tarball; import it by local path into the isolated server (`importApplicationPackage`); `GET /rest/applications/<id>/configuration` | `221d909` | isolated AutoByteus server, own port and data directory (its build commit is not recorded) | package contents, manifest, configuration route | BEH-001, 002; AC-001, 002, 015 (a), import part | Pass | none saved (interactive) | "Lead Radar" listed; 5 fields with `source` `DEFAULT` or `NONE`, no key value. Not covered: the Studio setup page itself |
| IMP-07 | `autobyteus-app validate` against the built `autobyteus-server-ts` folder (engine target) | `a1c779d` | same | the manifest against the real engine contract | BEH-001; AC-001 | Pass | none saved | validator reports valid |
| IMP-08 | Rendered page in the devkit standalone host with seeded data: empty; running with the stepper; done with the three quote labels, companies and drafts; nothing found with queries tried and "Run again"; `tavily_failed`. Interactions: edit and save a draft, approve and reload, copy | `a1c779d` | standalone host (port 18741), Chromium through the browser tool | `src/frontend/**` and the read queries | BEH-003, 004, 005; AC-006 (partly), AC-009 | Pass | `evidence/implementation/screenshots/shot-empty.png`, `shot-running.png`, `shot-done.png`, `shot-empty-result.png` | the three quote pills, the companies card, the "Run again" button, the tavily_failed alert |
| IMP-09 | "Find leads" for `cal.com` in the standalone host with the real Codex runtime | `a1c779d` | same | `startSearch`, launch, monitor, failure path, failure card | BEH-003; AC-008 (b), partly | Pass for the failure path; no success path | `evidence/implementation/screenshots/shot-after-start.png` | "The run failed … Details: You've hit your usage limit" after "took 4 s" |
| IMP-10 | Fresh clone of the AutoByteus branch: `pnpm install --frozen-lockfile --offline` | `2f414b9d49` | fresh clone in `/tmp`, pnpm 10.28.2 | `pnpm-lock.yaml`, workspace | design step 8 | Pass | `evidence/implementation/autobyteus-branch-fresh-clone-frozen-lockfile.txt` | `Done in 1.8s`; `applications/` lists only `brief-studio` and `socratic-math-teacher` |
| IMP-11 | Clean clone of the pushed branch: `npm ci --include=dev`, typecheck, test, build, `validate --target package`, `package:release`, `scripts/check_secrets.sh` (IR-003) | `7f07190` | fresh clone in `/tmp`, Node 22, npm 10.9.9 | whole repository, the gate, the settings service, the repository writers | CR-001..003; AC-003 | Pass | `evidence/implementation/clean-clone-run-ir003.txt` | `Test Files  9 passed (9)`, `Tests  129 passed (129)`, `Package is valid`, `No secret-like value in 77 files.` |
| IMP-12 | `tests/secret-gate.test.ts` with the Tavily pattern reverted and the `v1.` pattern removed (temporary) | `7f07190` plus the edit, reverted | same container | the gate | CR-001 | Pass (two tests fail as they should) | none saved | `Tests  2 failed | 5 passed (7)` |
| IMP-13 | Clean clone of the pushed branch: `npm ci --include=dev`, typecheck, test, build, `validate --target package`, `package:release`, gate (IR-004) | `73d78aa` | fresh clone in `/tmp`, Node 22, npm 10.9.9 | whole repository, `app-database.ts`, `tests/busy-database.test.ts` | CR-004; AC-009 | Pass | `evidence/implementation/clean-clone-run-ir004.txt` | `Tests  131 passed | 19 skipped (150)`, `Package is valid`, `No secret-like value in 90 files.` |
| IMP-14 | `tests/busy-database.test.ts` with the timeout removed (temporary) | `73d78aa` plus the edit, reverted | same container | `app-database.ts` | CR-004 | Pass (both tests fail with `database is locked`) | none saved | `Tests  2 failed (2)` |
| IMP-15 | Fresh clone of the merged AutoByteus branch: `pnpm install --frozen-lockfile --offline` (IR-005) | `1e70dac1ff` | fresh clone in `/tmp`, pnpm 10.28.2 | `pnpm-lock.yaml`, workspace | design step 8 | Pass | `evidence/implementation/autobyteus-branch-fresh-clone-frozen-lockfile-ir005.txt` | `Done in 3.5s`; `applications/` lists only `brief-studio` and `socratic-math-teacher` |
| IMP-16 | Clean clone of the pushed branch: `npm ci --include=dev`, typecheck, test, build, `validate --target package`, `package:release`, gate (IR-005) | `d84d105` | fresh clone in `/tmp`, Node 22, npm 10.9.9 | whole repository, `results-renderer.ts` | AC-014 (text); all | Pass | `evidence/implementation/clean-clone-run-ir005.txt` | `Tests  131 passed | 19 skipped (150)`, `Package is valid`, `No secret-like value in 90 files.` |

| IMP-17 | Clean clone of the pushed branch: `npm ci --include=dev`, typecheck, `npm test`, build, `validate --target package`, `package:release`, `sha256sum -c`, gate (IR-006, design SR-008, tool still `read_page`) | `5af8891` | fresh clone in `/tmp`, Node 22, npm 10.9.9 | whole repository | BEH-001..006; AC-003, 004, 005, 008, 013, 014, 016, 017 (unit level) | Pass | `evidence/implementation/clean-clone-run-ir006.txt` | `Tests  180 passed | 19 skipped (199)`, `Package is valid`, `No secret-like value in 92 files.`. Superseded by IMP-23 for the head |
| IMP-18 | `npx tsc --noEmit -p .` over `src/backend`, `tests` (including the e2e files) | each step of IR-006 | same container | all | all | Pass | none saved | no output |
| IMP-19 | Single test files while the heavy-work freeze held: `tavily`, `quote-matcher`, `result-rules`, `search-result-service`, `search-lifecycle-service`, `search-settings`, `read-and-decision`, `manifest`, `busy-database`, `secret-gate` | between `5af8891` and `bd9f1b7` | same | each service and rule | AC-003..005, 008, 013, 014, 016, 017 | Pass | none saved | each file `passed` |
| IMP-20 | `scripts/check_secrets.sh` on the 41 changed files | before `5af8891` | same | the changed files | AC-003 | Pass | none saved | `No secret-like value in 41 files.` |
| IMP-21 | Devkit `autobyteus-app start --autobyteus <built autobyteus-server-ts> --data-dir <fresh> --port 18741` on `5af8891` | `5af8891` | built server folder from before P-1 (smoke) | the manifest against the node's readiness check | BEH-001; AC-001 | **Fail, found a defect**: "application tool 'read_page' collides with a platform/static Agent Tools MCP adapter" | `evidence/implementation/node-start-read-page-collision-ir006.txt` | the message; fixed by the rename (SR-009) |
| IMP-22 | The Removal Plan completion grep (`search_mode\|searchMode\|no_web_search\|runtime's own\|search_web\|read_url\|unchecked`) | `bd9f1b7` | same | `src`, `tests` (not `e2e`), `application.json`, README, DESIGN.md | Legacy cleanup | Pass (no match); still matches the five gated e2e/live files that API/E2E rewrites | `evidence/implementation/removal-grep-ir006.txt` | no match outside `tests/e2e` |
| IMP-23 | Clean clone of the pushed head: `npm ci --include=dev`, typecheck, `npm test`, build, `validate --target package`, `package:release`, `sha256sum -c`, gate (IR-006, after the rename) | `bd9f1b7` | fresh clone in `/tmp`, Node 22, npm 10.9.9 | whole repository | all | Pass | `evidence/implementation/clean-clone-run-ir006-head.txt` | `Test Files  10 passed | 2 skipped (12)`, `Tests  181 passed | 19 skipped (200)`, `Package is valid`, `lead-radar-1.0.0.tar.gz: OK` (sha256 `14c71105b49047388b11261319f8fe93c30e5b6235d3f6ddf31067d302388194`), `No secret-like value in 92 files.` |
| IMP-24 | The devkit `autobyteus-app start` as IMP-21, with the renamed tool, on a fresh data directory; then `GET /` | `bd9f1b7` | the same built `autobyteus-server-ts` folder (built before P-1, so a smoke result), port 18741; stopped and its temp folders removed afterwards | the manifest against the node's readiness check (ARCH-REV-006's final proof of the rename) | BEH-001; AC-001 | Pass: no collision or setup diagnostic (0 lines), "Standalone application ready", the app page answers HTTP 200 with the title "Lead Radar" | `evidence/implementation/node-start-ir006-head.txt` | no `collides` line. **Not done:** the rendered page (settings line, the start button off while the key is not set, the kind pill): the browser tool timed out connecting to its browser twice (`connect_over_cdp`, 180 s), which I took as the shared browser being busy; I did not start my own. These changes are covered by typecheck only; API/E2E's UI case rewrite covers them |

- Base merged in IR-006: `No` (the AutoByteus branch is untouched except ticket documents; the application repository imports no platform code).
- Base merged in IR-005: `Yes`. `origin/personal` `1fd5d41883` (includes `02f76dacb0`, P-1) was merged into the AutoByteus branch as `1e70dac1ff`; before it the branch was at `c6471fa0e6`. The application repository is separate and imports no platform code, so IMP-01..IMP-05, IMP-11..IMP-14 stand (the later IMP-16 reran the full clean-clone sequence on `d84d105`). IMP-06..IMP-09 ran against a server built before P-1; API/E2E reruns its real-node cases on a node built from `1e70dac1ff`. IMP-15 reran the lockfile proof on the merge commit.
- Base merged in IR-002: `Yes`. `origin/personal` `4a8c53c0f4` was merged into the AutoByteus branch (merge commit `2f414b9d49`, from `5e856c05a3`). The application is in its own repository and imports no platform code, so the merge cannot change IMP-01..IMP-05 (they run on the application repository alone). IMP-10 depends on the merged tree and was run on the merge commit. IMP-06, 07, 08 and 09 ran against a server or devkit built before the merge was finished, and were not rerun on a server built from `2f414b9d49`: API/E2E should run the import and the live checks on a server built from it and treat IMP-06 to IMP-09 as smoke results.
- Not run, and why:
  - IR-006: the rendered page of SR-008 (see the Frontend section); the live runs of SR-008 (a Tavily key assigned for testing is needed), the gated real-node and browser suites (SR-006 shaped until API/E2E rewrites them), the native Nebius run, long-run callbacks, Claude, and the rendered page for narrow widths.
  - SR-006 list: a full live agent run (AC-004, 005, 009 over time, 016, 017): the ChatGPT usage limit was reached (it resets about 8:25 PM on 2026-12-03). I did not use other credentials.
  - The Claude runtime (AC-010): no Claude login for the test instance was available to me.
  - A search through Tavily end to end, and `resolveSecret` inside a real tool handler (AC-003 live part, AC-017 live part): these need a model run and a Tavily endpoint or key.
  - Restart with a running search, `stopSearch`, a no-web-search runtime, and a refused Tavily key, all live (AC-007 live part, AC-008 a, c, d).
  - A long run for the monitor's stream callbacks.
  - The GitHub Actions workflow.
  - The Studio setup page and the Configure panel in a real Studio window (the page and the REST view were checked, not the host UI).

## Frontend Rendered-Result Check

**IR-006 (SR-008): not rendered.** The page changed (the start button is off until the key is set, the key-state lines, the kind pill, the nine-site list, no `unchecked` label, no runtime-mode text). I could not render it: the browser tool timed out connecting to its browser (IMP-24). Those changes are checked by typecheck and by the unit tests of the view model only. The check should be done in the rewritten UI e2e (API/E2E) or by the code reviewer's choice. The notes below are the SR-006 check.

- Affected surfaces / journeys: the app page (start a search, watch progress, read results, decide drafts, read a failure, see the settings line)
- Approved UI/UX, interaction, requirement, or design references: design spec SR-006 (page rules, quote labels, failure texts); the page structure carried over from the WIP
- Existing design system, shared components, and adjacent product surfaces reviewed: the page keeps the WIP's look; no shared component library applies to an app page
- Testing guideline or development / preview instructions and rendered surface used: the devkit `autobyteus-app start` standalone host with seeded data, viewed in Chromium
- States, layouts, viewports, and interactions inspected: the states and interactions in IMP-08 and IMP-09, at a wide viewport only (about 2000 px)
- Visual or interaction issues found and corrected: none in the page (one stale element reference in my test script, fixed there)
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-08, IMP-09. Not inspected: narrow width, keyboard use, the page inside the real Studio frame, very long product names

## Downstream Coverage Hints / Suggested Scenarios

IR-006 additions: rewrite the gated e2e and live scripts for the new design (redirect `/extract`, stub it, leads with `kind` and recorded `posts` results, no runtime-mode cases, the new messages); a start with no key (refused, nothing written), an unreadable key, a refused key (`tavily_failed`), a key removed during a search; a `posts` call where one of two requests fails; a lead on the product's own site, a post that names the product, a company on the product's own site; scope `site` with no known website; `read_web_page` on a real page (7,000-character cut); Quora in the site list; the start button off with no key. No Grok in any live probe (its quota is used up).

- Run `cal.com` on Codex with default settings, then with a custom `disclosureName`, `draftTone: short`, two platforms and `maxLeads: 5`. Check the settings snapshot stored on the search and that the draft disclosure follows.
- Tavily mode with a key (a synthetic key and a local HTTP stub through a fetch preload, or a real key): quote labels, `tavily_failed` on 401 and 432, recorded queries and results, and the key absent from page traffic, DOM, logs, database and package.
- `submit_leads([])` with an empty `queriesRun` (must be refused) and with queries (accepted); an agent that skips its search (probe run 2 did).
- Restart during a running search (DS-006); `stopSearch`; a long run for the stream callbacks.
- `platforms: []` on a new search.
- Claude, if a login exists; a Nebius model on the AutoByteus runtime with and without a Tavily key.
- A clean clone of the application repository, and import of the extracted release file on a server built from the merged AutoByteus branch.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required: the live checks in "Not run" and the scenarios above. The implementation-level checks here are not API/E2E sign-off.
