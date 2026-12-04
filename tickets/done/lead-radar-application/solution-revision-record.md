# Solution Revision Record — lead-radar-application

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline: Task `autobyteus-36` (2026-11-30) | N/A | N/A | Approved (Solution Designer within the direction, user informed) | BEH-001..006; REQ-001..011; AC-001..012 | Architecture design next |
| SR-002 | Design | Completed design (data contract validated with real Codex) | N/A | Design N/A | Design Ready; Large / High | DS-001..DS-006 | Route per handoff rules |
| SR-003 | Design | Architecture review ARCH-REV-001 (Fail, Design Impact) | AR-001..AR-006 | Design Needs Revision | Design Ready; Large / High | DS-001, DS-002, DS-003, DS-006; failure kinds; tool acceptance rules; toolNames; step 1 | Back to architecture review |
| SR-004 | Requirements | Resumed after `autobyteus-37` merged on `origin/personal` (`393eb49593`) + step-1/WIP inputs (`implementation-handoff.md`) | N/A | Requirements SR-001 Approved / Design SR-003 Ready (Paused) | Requirements Approved (2026-12-02); Design `Needs Revision` | BEH-002, BEH-003; REQ-002..005, REQ-008, REQ-010..012; AC-002..004, AC-008, AC-012..014; DEC-001, DEC-007, DEC-008 | Waiting for user approval of `DEC-007`, `DEC-008` and SR-004 |
| SR-005 | Design | Requirements SR-004 approved; `autobyteus-45` done (SDKs on npm); own repository created | N/A | Design SR-003 `Needs Revision` | Design Ready; Large / High | DS-001, DS-002, DS-005, DS-007 (new), DS-008 (new); data contract (settings, 2 new tools, changed `submit_leads`/`submit_drafts`, 3 new tables, new columns, `getSettings`); file mapping into the new repository; removal plan; FW-014..016 | Architecture review |
| SR-006 | Design | Architecture review ARCH-REV-003 (Fail, Design Impact) | AR-007..AR-012 | Design SR-005 `Needs Revision` | Design Ready; Large / High | Whole data contract (self-contained), failure rules (+`tavily_failed`), DS-001/003/006/007 drawn, Ownership Map, file mapping (+`package-lock.json`, `company-result-service.ts`), WIP decisions 1–11, `getSettings` (`tavilyKey`) | Back to architecture review |
| SR-007 | Requirements | Ryan's correction (2026-12-04): convert without changing the behavior; Tavily required; no runtime search fallback | N/A | Requirements SR-004 Approved | Approved (Ryan's explicit direction; details by the Solution Designer within it, user informed) | BEH-002, BEH-003; REQ-002..006, REQ-008, REQ-011, REQ-012, REQ-014, REQ-015; AC-002..004, AC-008, AC-013, AC-014, AC-016, AC-017; DEC-001, DEC-005, DEC-013 revised; DEC-020 new | Design revision |
| SR-008 | Design | Requirements SR-007 | N/A | Design SR-006 Ready (ARCH-REV-004 Pass; implemented) | Design Ready; Large / High | Data contract (key required, Quora, `target_domain`, lead `kind`, two-value quote check, hack-day signals, `read_page`, `search_tavily` scopes posts/site/news/web, 7 failure kinds, one launch message, `getSettings` without mode); DS-001, DS-002, DS-008; Ownership; Removal Plan (runtime mode); file mapping; WIP decision 9; risks (credits, test key) | Architecture review |
| SR-009 | Design | Implementation engineer's Design Impact (node start refuses `read_page`, a platform tool name) + folding ARCH-REV-005's AR-013..AR-015 | AR-013..AR-015 | Design SR-008 Ready (ARCH-REV-005 Pass) | Design Ready; Large / High (the delta itself is Small / Low: a rename and three stated rules) | `read_page` → `read_web_page` (tool table, declarations `prototype/sr009/`, file `read-web-page.ts`); URL key keeps the query; names-product refusal only when every recorded result names the product; own-domain checks skipped while `target_domain` is null; URL-target rule; posts result order and 401/432/433 precedence; agent prefers discussion leads; company sources not on `target_domain`; FW-017 | Architecture review (delta) |

## Revision Entries

### SR-001 — Lead Radar as an AutoByteus application, plus a framework evaluation

- Phase and classification: Requirements, Initial Baseline
- Trigger: Task `autobyteus-36`, from Ryan's direction in the Solution Designer's conversation (2026-11-30); it replaces the cancelled `ai-builders-commit-hack-day-berlin-2026-7`, whose evidence is under `evidence/predecessor-public-demo/`
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements Approved; design not yet written
- IDs affected: all (baseline)
- Scenario basis: SCN-001..SCN-008, all Supported Normal
- Why recorded: first coherent baseline
- Sections: all of `requirements-doc.md` and `investigation-notes.md`
- Supplements: `evidence/codex-web-search-probe-output.json`; `evidence/predecessor-public-demo/*` (evidence only)
- Intended behavior changed: N/A (baseline)
- Approval: Solution Designer within the direction. Every decision (DEC-001..006) is a solution detail within the Task's direction; none changes scope or costs money, and none is hard to undo. User informed in the conversation on 2026-11-30
- Design/review basis: N/A
- Classification: N/A before design
- Handoff: none yet
- Remaining gaps: UNK-001 and UNK-002, verified in design and validation
- Next action: architecture design (data contract first)

### SR-002 — Architecture design (data contract first, validated with real Codex)

- Phase and classification: Design, Refinement
- Trigger: approved SR-001
- Triggering finding IDs: N/A
- Prior status: requirements Approved, design N/A
- Current status: design Ready; requirements unchanged (Approved)
- IDs affected: all REQ/AC mapped to DS-001..DS-006
- Scenario-basis changes: none
- Why recorded: completed design
- Sections: `design-spec.md` created; `prototype/` added (agent prompt, tool schemas, validator, real Codex output on cal.com: 217 s, about 156K tokens, 0 schema errors, 8 leads, 5 drafts)
- Intended behavior changed: No
- Approval impact: none (design approval not required by the direction)
- Classification: task_size Large, architectural_risk High (new app store, new tool/command contracts, async run lifecycle, first AGENT-slot app)
- Handoff: per handoff rules (recorded in `handoff.md`)
- Remaining gaps: UNK-001 (AGENT-slot run plus Codex app-tool calls inside AutoByteus; implementation step 1 proves it first)
- Next action: architecture review or implementation per the rules

### SR-003 — Design revision for ARCH-REV-001

- Phase and classification: Design, Design Impact
- Trigger: `/architecture_reviewer` round 1, `design-review-report.md` (ARCH-REV-001, Fail)
- Triggering finding IDs: AR-001 (Major), AR-002 (Major), AR-003..AR-006 (Minor)
- Prior status: design SR-002, Needs Revision
- Current status: design Ready; requirements unchanged (SR-001 Approved)
- Changes:
  - AR-001: DS-006 now fails every still-running search as `interrupted` and terminates leftover attached runs, with no re-subscription; `runOrphaned` maps to `interrupted`.
  - AR-002: DS-001 order is `requireRunnable` (no row on refusal), then insert, then `startAgent`; on a throw, `findByLaunchRequestId` decides between watching and failing with the new kind `launch_failed`.
  - AR-003: one failure-rules table covering `TURN_INTERRUPTED` and stream close/error; `stopSearch` writes first, then terminates; the "stopped if the user stopped it" branch is removed.
  - AR-004: tool refusals for more than 20 leads, duplicate URLs, drafts below score 5, and a draft count other than min(5, leads scoring ≥ 5).
  - AR-005: termination moved out of the tool call to the run monitor at the turn end; step 1 also proves the backend stream subscription and termination.
  - AR-006: `toolNames` decided as the 4 app tools plus `search_web` and `read_url`, with routing evidence for Codex and Claude.
  - Also: one conditional update per writer (`WHERE status = 'running'`); Principle 16 deviation reasons updated; FW-009 and FW-010 added; `prototype/` listed in the investigation notes' inventory.
- Intended behavior changed: No. Every change realises approved REQ-004, REQ-005, REQ-008, QR-002 and Data Continuity ("a search interrupted by a restart may be marked failed").
- Approval impact: none
- Classification: unchanged, Large / High
- Next action: return to `/architecture_reviewer` for round 2

- Review outcome (2026-11-30): ARCH-REV-002 Pass on SR-003; the reviewer sent it to `/implementation_engineer`.

### Pause (2026-11-30)

- The user decided to pause this ticket until autobyteus-37 (app configuration and secrets through the platform vault) is delivered. Lead Radar will then adopt the configuration feature: requirements and design revision in a new SR, renewed approval for the new settings behavior, and re-review.
- Implementation step 1 evidence: `evidence/step1-framework-probe/README.md` (all five framework checks pass; no prerequisite).
- Inputs gathered during the pause, for the resume SR and the framework evaluation (from `implementation-handoff.md`, 2026-11-30):
  - FW-011: the SDK startup screen wipes `#app-root`, so the page must be built in `onBootstrapped`; not documented.
  - FW-012: the devkit needs the server built first, and its bin links appear only after a second `pnpm install`.
  - Agent behavior: once the agent skipped the search and submitted an empty lead list, which the backend cannot tell from "nothing found" (a requirements/design question for the resume SR).
  - Implementation decisions 1-11 to keep or change.

### SR-004 — Resume after `autobyteus-37`: adopt custom configuration & vault secret (`Ready for Approval`)

- Phase and classification: Requirements, User-Directed Direction / Feature Adoption (`Requirement Gap` recovery on resume)
- Trigger: `/project_task_manager` resumed `autobyteus-36` after `autobyteus-37` merged on `origin/personal` @ `393eb49593` (merged into `codex/lead-radar-application` @ `a79068fdb9`), plus skipped-search finding from step-1 probe (`run2-events.jsonl`) and WIP `implementation-handoff.md`
- Triggering finding IDs: FW-001 (now resolved in `autobyteus-37`), FW-011, FW-012, FW-013, skipped-search observation
- Prior status: requirements SR-001 Approved; design SR-003 Ready (ARCH-REV-002 Pass); ticket Paused
- Current status: requirements SR-004 `Ready for Approval`; design `Needs Revision`
- IDs affected: `BEH-002`, `BEH-003`; `REQ-002..005`, `REQ-008`, `REQ-010..012`; `AC-002..004`, `AC-008`, `AC-012..014`; `DEC-001` (extended), `DEC-007`, `DEC-008`
- Scenario-basis changes: `SCN-002..SCN-004`, `SCN-007` updated to cover `configurationFields[]`, vault-backed `tavilyApiKey` via `search_tavily`, active settings visibility, and empty-search `queriesRun` guard
- Why recorded: `autobyteus-37` added manifest-declared `configurationFields[]`, Studio setup/Configure rendering, platform vault `applicationConfiguration` consumer, and `context.configuration` with `WorkerOutputRedactor`; Lead Radar adopts these as new visible behavior requiring user approval
- Sections changed: `requirements-doc.md` (SR-004), `investigation-notes.md` (resume entries + FW-011..013), `design-spec.md` marked `Needs Revision`
- Supplements: unchanged (`evidence/step1-framework-probe/*` confirmed still valid)
- Intended behavior changed: Yes (new Lead Radar settings on Setup/Configure, optional vault-stored `tavilyApiKey` via `search_tavily`, settings applied to search/drafts, active settings summary, and `queriesRun` / retry for 0-lead searches)
- Approval impact: prior SR-001 superseded; waiting for the user's explicit approval of `SR-004` (`DEC-007`, `DEC-008`) in conversation before revising `design-spec.md`
- Design/review basis: `design-spec.md` marked `Needs Revision` (will be revised and re-reviewed by `/architecture_reviewer` once SR-004 is approved)
- Classification: unchanged (`Large` / `High`, to be reconfirmed after design revision)
- Handoff: approval hold in user conversation (no downstream handoff)
- Remaining gaps: `DEC-007`, `DEC-008` pending user; `UNK-002` (time/quota); live Studio E2E with `configurationFields` + vault
- Next action: wait for Ryan's approval/answers on `DEC-007` and `DEC-008`, approve SR-004, then revise `design-spec.md` and send to `/architecture_reviewer`.

- 2026-12-02 (same SR, before approval): Ryan asked for Nebius Token Factory (DEC-009), the hack-day application's functionality (REQ-014 target companies, REQ-015 verified quotes where measurable, DEC-003 reconfirmed), and distribution: first read as built in (REQ-013 v1, DEC-010/011), then corrected by Ryan to "each application is its own project, installed from a list of available applications like Extensions" (REQ-013 v2, DEC-002 revised, DEC-010, DEC-011 withdrawn, DEC-014). Framework Tasks A (SDKs/devkit installable outside the repository, prerequisite of the own repository) and B (Applications catalog) proposed to the Project Task Manager in `framework-task-proposals-application-distribution.md`.
- Approval: SR-004 approved by the Solution Designer within the user's direction, user informed (2026-12-02). Next: revise `design-spec.md` (SR-005) and return to `/architecture_reviewer`.

### SR-005 — Design for SR-004: own repository, settings, Tavily search tool, companies, quote checks

- Phase and classification: Design, Feature (solution revision for approved requirements SR-004)
- Trigger: SR-004 approved (2026-12-02); the Project Task Manager reported `autobyteus-45` DONE (SDKs 0.1.1 on npm), which unblocks the own repository (DEC-002, DEC-014)
- Prior status: design SR-003 `Needs Revision`
- Current status: design SR-005 `Ready`; classification `Large` / `High`
- What changed in the design:
  - **Repository.** Lead Radar moves to `AutoByteus/autobyteus-lead-radar` (private, DEC-015), in the devkit's canonical layout, on npm SDKs `^0.1.1`. The AutoByteus branch drops `applications/lead-radar/**` and its lockfile importer.
  - **Settings.** 5 `configurationFields`; `SearchSettingsService` is the only reader. Settings are stored per search, and the search mode is stored (`tavily` | `runtime`); `getSettings` gives the summary.
  - **Tavily.** `search_tavily` (scope `posts` | `web`); `TavilySearchService` is the only code that resolves the key; queries and results are recorded; a key refusal fails the search with `tavily_failed`.
  - **Result rules.** `submit_leads` requires `queriesRun`, with the empty-list guard and the search's own lead limit. The quote check is `verified` | `unverified` | `unchecked`, against recorded Tavily `content`. `submit_companies` takes 0–5 companies, with a source rule in Tavily mode. Drafts must contain the disclosure line.
  - **Release.** DS-007: CI check, the `package:release` script, and the release file in the listing's format (`autobyteus-46` C-2). The release itself is delivery's, on Ryan's word.
  - **Licence.** No `LICENSE` and `"license": "UNLICENSED"` until DEC-016.
- Validation: settings and tool declarations through the real parsers (`prototype/sr005/`). The tool parser refused `minLength`, so lengths and list sizes became handler refusals (FW-016). Also run: one Tavily search (response shape) and the devkit from an empty folder.
- Project documents: **created** `DESIGN.md` in the new repository (branch `codex/lead-radar-application`). `TESTING.md` (API/E2E) and `RELEASE.md` (delivery) are still to come.
- Framework findings added: FW-014 (link import vs source repositories), FW-015 (page not told of settings saves), FW-016 (tool schema limits). FW-002 resolved by `autobyteus-45`.
- Approval impact: none. The design stays within the approved SR-004 behavior, and no contract decision needs Ryan.
- Handoff: `/architecture_reviewer` (Large / High), per `get_handoff_rules`
- Remaining gaps: DEC-016 (licence, Ryan, before the first release); AC-015 b waits for `autobyteus-46`; AC-010 needs a Claude login; a full Nebius-model run is not yet proven (single tool calls are)

### SR-006 — Design revision for ARCH-REV-003

- Phase and classification: Design; `Design Impact` findings from architecture review (no requirement change)
- Trigger: ARCH-REV-003 Fail on SR-005 (`design-review-report.md`); also `autobyteus-46` merged on `origin/personal` (`4a8c53c0f4`) and its Solution Designer's message that the listing is ready for its first entry
- Prior status: design SR-005 Ready → `Needs Revision`
- Current status: design SR-006 `Ready`; classification `Large` / `High` unchanged; requirements SR-004 unchanged (approved)
- Changes per finding:
  - **AR-007 (High).** `design-spec.md` is self-contained again. It carries every rule from SR-003, edited where SR-005 changed it:
    - the full stored records;
    - 8 failure kinds and the failure-rules table, with a `tavily_failed` row;
    - all six tools' acceptance rules (in check order) and their refusal texts;
    - all queries and commands;
    - DS-001, DS-003, DS-006 and DS-007, drawn in call order;
    - run-monitor ownership;
    - 40 contract walks (SR-003's 22, merged with the new ones).

    The terms the reviewer checked are present: `launch_failed`, `TURN_INTERRUPTED`, `min(5`, `Unknown leadUrl`, `incomplete`, `runOrphaned`. No "as SR-003" reference remains.
  - **AR-008.** The disclosure rule requires the word "disclosure" in each draft, and also `disclosure_name` when it is set. The tool description says the same, and the launch message names the name. Revalidated with the real parser.
  - **AR-009.** Tavily 400 is refused as "change the query". Any other status (403, other 4xx, 429, 5xx), a network error, a 30 s timeout or an unparsable body gets "did not answer", with nothing written. The agent calls `report_search_failure(other)` after three tries.
  - **AR-010.** `DESIGN.md` gained a Terminology section and the listing-entry rule (`bdff5e0`).
  - **AR-011.** `package-lock.json` is in the file mapping: committed, written by `npm install`, required by `npm ci`.
  - **AR-012.** A "WIP Implementation Decisions" table: decisions 1–8, 10 and 11 kept; 9 (prompt) changed for the search's maximum, both modes, companies, disclosure and the Tavily retry limit.
  - **Suggestion adopted.** `getSettings` returns `tavilyKey: set | notSet | unavailable` separately; `searchMode` keeps two values (or `null` when a search would be refused).
- Also updated:
  - DS-007 now ends with the listing pull request and the maintainer's release, with the entry fields and `requires` 5/6/7;
  - `autobyteus-46` is shown as merged, and the requirements' prerequisite line is updated (a fact, not a behavior change);
  - `submit_companies` is in its own file, `company-result-service.ts`.
- Approval impact: none (no requirement change)
- Handoff: `/architecture_reviewer`, round 4

### Evidence decisions DEC-017, DEC-018 (2026-12-03, no new SR)

- Trigger: an evidence-decision request from API/E2E (API-REV-001): AC-010 (Claude) and the full Nebius run (DEC-009)
- Classification: Evidence Decision. The requirements and the design are unchanged: AC-010 itself names this alternative, and the design's "validation runs one" is a risk check, not behavior.
- DEC-017: AC-010 is accepted as unverified for now. The Claude Code session's login is not used.
- DEC-018: the full Nebius run is accepted as unverified for this round. API-27's native-runtime tool-discovery failure blocks it independently of the key, and that failure follows the failure-origin review.
- Both: the README and release notes must not claim the untested paths.
- Noted for the failure-origin review, not decided here: API-24 (with no Codex login, the node quarantines Lead Radar and its setup page cannot be reached) and API-27.
- Handoff: `/api_e2e_engineer`

### Failure-origin review CRR-003: prerequisites P-1, P-2 (2026-12-03, no new SR)

- Trigger: the code reviewer's failure-origin review of API-REV-001. F1 was a Local Fix (CR-004), done in the app repository at `73d78aa`. F2 and F3 are Requirement Gaps that are prerequisites.
- Classification: two prerequisites, P-1 (native-runtime tool discovery) and P-2 (quarantine blocks setup without a Codex login). Both are platform functionality and need no Lead Radar change. Written into `requirements-doc.md` Prerequisites with their evidence, and suggested to the delegating agent as two Tasks. The ticket waits.
- Also settled:
  - **AC-014's wording.** The requirements' "No matching public posts found" is the approved text. Design walk 22 was corrected; the page string follows in the next implementation round.
  - **`DESIGN.md`.** It gained the busy-database rule (`f49c9bc`).
  - **DEC-019.** The public ticket branch was removed; squashing at finalization is recommended, for Ryan to decide.
- Requirements and design: unchanged in behavior.

### Resume after P-1 (2026-12-04, no new SR)

- Trigger: the manager reported `autobyteus-54` (P-1) merged on `origin/personal` (`02f76dacb0`) and asked to continue the unblocked work. The shared-worktree git hold is lifted for this work: every role commits with `--only`, its own paths and its role in the message.
- Requirements and design: unchanged. P-1 marked done. DEC-018 revised: the native path is now provable with the local real models; Nebius-specific evidence still needs Ryan's key.
- Next round, sent to `/implementation_engineer` at the delegating agent's explicit request:
  1. merge `origin/personal` into the AutoByteus branch (design sequence step 8);
  2. change the page string to AC-014's "No matching public posts found", with its test;
  3. then the normal route: code review, then API/E2E, which reruns API-24 and API-27 and the native full run.
- Still waiting: P-2 (`autobyteus-55`, not dispatched). It blocks AC-002 for users without Codex and AC-010. Delivery cannot start before P-2, DEC-016 (licence) and DEC-019 (squash) are settled.

### SR-007 — Requirements: the hack-day behavior, Tavily required (2026-12-04)

- Trigger: Ryan asked why Lead Radar no longer searched through Tavily and whether the behavior had changed. It had: SR-004 made runtime search the default and Tavily optional. His direction, explicit: "yesss without it, becasue i think we are just converting, the behavior will not change", "but of course, we live within the application framework", "no runtime search fallback please".
- Classification: Requirement Gap. SR-004 read "no owner keys, no extra accounts" as "no Tavily account needed"; Ryan meant only that the app holds no owner keys. The user's own key in the setup page and vault is what he wants.
- Changes: the key is required (Studio blocks entry; standalone refuses); no runtime web search; the hack-day details return (DEC-020): reading the product through Tavily, the lead kinds and score scale, Quora, leads only from the search's posts results without own-site or already-aware posts, buyer-side companies with the hack-day signals, advanced depth and the last year. Every lead is verified or unverified against title + content. The two-model comparison stays out (DEC-003, within the framework).
- Approval: Ryan's explicit direction; the Solution Designer approved the details within it and informs Ryan.

### SR-008 — Design for SR-007 (2026-12-04)

- Trigger: requirements SR-007.
- The SR-006 owners stay. Changes:
  - SearchSettingsService refuses `NOT_SET` and `UNAVAILABLE` at start and no longer decides a mode;
  - TavilySearchService gains `read_page` (extract, not recorded) and the scopes `posts` (the hack day's two grouped requests under one recorded query), `site` (needs `target_domain`), `news`, `web`;
  - SearchResultService: lead `kind`; leads only from recorded `posts` results, not on `target_domain`, not naming the product; quote check over title + content with two values; `target_domain` from the profile's `website`;
  - companies: the hack day's four signals, sourced from any recorded result;
  - `report_search_failure {message}`; 7 failure kinds; one launch message; `toolNames` exactly the 7 app tools.
- Removal Plan: the implemented runtime mode in 16 source files and their tests (`autobyteus-lead-radar` @ `54c3ee1`).
- Declarations checked with the real parsers: `prototype/sr008/*.json`.
- Classification: Large / High (unchanged). Route: architecture review.
- Effect on the running round: API/E2E round 2 validates SR-006 code at `54c3ee1`; its results for unchanged paths (lifecycle, drafts, restart, listing package) stay reusable; runtime-mode results become obsolete.

### ARCH-REV-005 Pass on SR-008 (2026-12-04, no new SR yet)

- Verdict: Pass, 9.9 / 10 (`design-review-report.md`, reviewer commit `c0397b1315`). The reviewer routed the package to `/implementation_engineer`; recorded here as information, nothing forwarded.
- Three Low findings, resolved by the implementation engineer as the report states, with each choice recorded in the implementation handoff:
  - AR-013: the URL key keeps the query string (the hack day's `normalizeUrl` is not ported verbatim); any vs all for a URL recorded more than once; the own-domain check is skipped while `target_domain` is null; the URL-target rule (for example a scheme, or a bare `name.tld` without spaces).
  - AR-014: the `posts` result lists discussion results before article results; `agent.md` prefers discussion leads and fills with articles; a 401/432/433 in either request fails the search `tavily_failed`.
  - AR-015: a company `sourceUrl` on `target_domain` is refused.
- To do: fold the implementer's recorded choices into `design-spec.md` at the next revision. Until then, the report's text and the implementation handoff are the authority for these points.

### SR-009 — Rename `read_page`; fold AR-013..AR-015 (2026-12-04)

- Trigger: the implementation engineer started the standalone host on `5af8891`. The platform refused Lead Radar: "application tool 'read_page' collides with a platform/static Agent Tools MCP adapter". `read_page` is the platform's browser tool (`browser-tool-contract.ts:8`), and the runtime readiness check rejects app tools with static platform names. Unit tests and `validate --target package` do not see it.
- Classification: Design Impact (my tool name), not a requirement change: the behavior is the same.
- Decision: `read_web_page`. It is checked against the 30 `*TOOL_NAME*` constants in the server and parsed with the real parser (`prototype/sr009/agent-tools.json`).
- Also folded, matching the review's resolutions and the code at `5af8891`:
  - AR-013: the URL key keeps the query string; a lead is refused as product-naming only when every recorded result for its URL names the product; own-domain checks are skipped while `target_domain` is null; a URL target has an `http(s)://` scheme or is a bare `name.tld` without spaces.
  - AR-014: discussion results before article results in the `posts` result; 401/432/433 in either request fails the search; `agent.md` prefers discussion leads.
  - AR-015: company sources on `target_domain` are refused.
- Framework finding FW-017: reserved platform tool names are checked only at node start, not by the parser, `validate` or the docs.
- Route: architecture review of the delta. The implementation engineer applies the rename meanwhile (light work during the smoke freeze) and hands off to code review after the pass.

### Contract table correction (2026-12-04, within SR-009)

- Code review CRR-006 (C-14): the `searches` table in Data Contract §2 lacked the `website` column. `submit_profile` writes it and `getSearch` returns it, and migration `001` already has it. Row added; no behavior change.

### Evidence decision DEC-021 (2026-12-04, no new SR)

- API/E2E (API-REV-003) asked how to prove real Tavily behavior with no test key.
- Decision: in round 3, these parts are recorded as Not Proven, not as failures. Before the first release, one real Tavily run is a gate: by API/E2E with a test key Ryan assigns (preferred), or by Ryan himself with the result file recorded. Releasing unverified is not accepted.
- Requirements and design are unchanged.

### DEC-016 decided: Apache-2.0 (2026-12-04, no new SR)

- Ryan, explicit, in the Solution Designer's conversation: "The lead radar is free, open sourced."
- Recorded as Apache-2.0, the licence of the SDKs and the sample applications. The design's file mapping gains `LICENSE` and `"license": "Apache-2.0"`; the README says the app is free and open source. Behavior is unchanged.
- DEC-019 re-read: the Apache-2.0 `LICENSE` in the branch history now matches the decision, so a normal merge exposes nothing. Squash or merge, and pushing `personal`, stay Ryan's word.
- Follow-up the same day: the devkit's pack carries no `LICENSE`. `package:release` copies it to the release file's root (allowed by the listing's package rule), so every copy carries the licence as Apache-2.0 §4(a) asks. Framework finding FW-018.

### Release decisions (2026-12-04, no new SR)

- Ryan: publish now, and he sets his own Tavily key in the setup page; technical choices are the team's.
- DEC-019: squash at finalization; push `personal` after the manager lifts the merge freeze.
- DEC-021 revised: Ryan's first own search after the release is the real-Tavily proof (option 3); the release is not held for a test key; the claims limits stay.
- DEC-022 (new): the first release does not wait for P-2; the README states the Codex-login limit until `autobyteus-55` lands.
- Requirements and design are otherwise unchanged.

