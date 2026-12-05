# Design Review Report — lead-radar-application

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/lead-radar-application/requirements-doc.md` (SR-007, Approved: Ryan explicitly, 2026-12-04; the hack-day details within his direction, user informed)
- Upstream Investigation Notes: `tickets/in-progress/lead-radar-application/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/lead-radar-application/solution-revision-record.md` (SR-007, SR-008)
- Reviewed Design Spec: `tickets/in-progress/lead-radar-application/design-spec.md` (SR-009, a delta on SR-008; AutoByteus branch `codex/lead-radar-application` at `f74c9d9f8c`)
- Supplemental Task Artifacts Reviewed:
  - `prototype/sr009/configuration-fields.json` and `prototype/sr009/agent-tools.json` (SR-009; `sr008` is history);
  - the hack-day code (read only), the behavior authority: `lead-radar/src/{tavily.js,quote.js,steps/profile.js,steps/leads.js,steps/score.js,steps/companies.js}`;
  - the implemented app `AutoByteus/autobyteus-lead-radar` at `54c3ee1` (runtime-mode inventory; current `normalizeUrl`);
  - `handoff.md` ("What to review this round (SR-008)").
- Relevant Solution Revision IDs: SR-007, SR-008, SR-009
- Architecture Review Revision Record: `tickets/in-progress/lead-radar-application/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-006`
- Current Review Round: 6
- Trigger: Architecture Design Complete, SR-009 (delta on SR-008): `read_page` renamed `read_web_page` after a platform tool-name collision; AR-013..AR-015 folded in; FW-017. 2026-12-04
- Prior Review Round Reviewed: 5 (ARCH-REV-005, Pass on SR-008 with Lows AR-013..AR-015)
- Latest Authoritative Round: 6
- Current-State Evidence Basis:
  - Round 6 (SR-009 delta):
    - the platform refuses an app tool whose name equals a static Agent Tools MCP adapter tool (`application-definition-runtime-readiness.ts:47-55`; the names come from `catalog.listStaticAdapterToolNames()` in `agent-tools-mcp-host.ts:67`). `read_page` is `READ_PAGE_TOOL_NAME` (`browser-tool-contract.ts:8`);
    - none of the 7 SR-009 names appears as a string literal in `autobyteus-server-ts/src` or `autobyteus-ts/src`;
    - `prototype/sr009` re-run through the real parsers: 7 tools and 5 fields parse;
    - the spec diff `c0397b1315..f74c9d9f8c` was checked line by line: the rename is complete, and AR-013..AR-015 are folded in as resolved.
  - Round 5 basis, still valid:
  - Real parsers (npm contracts 0.1.1), re-run on `prototype/sr008`:
    - 7 tools parse;
    - 5 fields parse, `tavilyApiKey` is `secret` with `required: true`, and `platforms` has 9 options defaulting to all 9;
    - `platforms: []` is still accepted (FW-013).
  - Docs on `origin/personal` (`docs/custom-application-development.md:350-353`): Studio "blocks entry until every required field has a valid value"; secrets go only to the vault.
  - Hack-day code compared parameter by parameter:
    - `tavily.js`: search and `extract` (basic depth, `raw_content`);
    - `profile.js`: extract plus a site search with `include_domains: [domain]` and 5 results, text cut to 7,000 characters;
    - `leads.js`:
      - `DISCUSSION_SOURCES` (reddit, HN, indiehackers, stackoverflow, quora, x, twitter) with 8 results, and `ARTICLE_SOURCES` (linkedin, dev.to, medium) with 4, both advanced depth over the last year;
      - own-domain and names-product exclusions (whole word, names of at least 4 characters, case-insensitive, over title + content);
      - `normalizeUrl` = host without `www.` + path, lower-cased, **query dropped**;
      - discussion-first selection (14 of 20);
    - `score.js`: the kinds, the scale, and the quote checked over title + content;
    - `quote.js`: the rule;
    - `companies.js`: the four signals; basic depth, 8 results, one `topic: news` query; results on the product's domain filtered out; the company URL must be one of the results.
    
    All match SR-008 except the points in AR-013..AR-015.
  - Implemented app at `54c3ee1`:
    - `grep` finds the runtime-mode terms in 15 `src` files and 11 test files, all covered by the Removal Plan;
    - `quote-matcher.ts:32` `normalizeUrl` keeps the query string.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a changed persisted store and changed contracts, a required secret sent to an external service on every search, an asynchronous lifecycle, and a release artifact. Correct.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. Design approval is `Not required`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes.
  - REQ-001..015 and AC-001..017 (SR-007).
  - DEC-001 was revised by Ryan explicitly.
  - DEC-020 lists the restored hack-day details.
- Relevant existing behavior and evidence confirmed: Yes (hack-day code; implemented app)
- Scope guardrail confirmed: Yes. Runtime web search is out of scope. The hack-day repository and its `.env` stay untouched. The platform is not changed.
- Approved change, preserved behavior, and outside scope understood: Yes
- Every prospective blocking `Design Impact` finding is traceable: N/A (no blocking finding). AR-013..AR-015 trace to REQ-004, REQ-014, AC-016, AC-017 and QR-003.
- Remaining material ambiguity: None in the requirements.
- Statements about existing code, opened at their cited lines:
  - the required secret blocks entry: confirmed (docs and parser);
  - the hack-day parameters: confirmed, with exceptions in AR-013..AR-015;
  - the runtime-mode inventory: confirmed (15 `src` files plus `index.html` texts and `application.json`).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Pass | Pass | Pass (DS-007 unchanged) | Confirmed | — |
| BEH-002 | User | Pass | Pass | Pass (required key; `startSearch` refusals for `NOT_SET`/`UNAVAILABLE`; `getSettings` `tavilyKey`) | Confirmed | — |
| BEH-003 | User | Pass | Pass | Pass (DS-001, DS-008, DS-002, DS-003) | Confirmed | — |
| BEH-004 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-005 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-006 | Operational | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `prototype/sr008/configuration-fields.json` | Pass | Pass | Pass (re-run) | Pass | Pass | — |
| `prototype/sr008/agent-tools.json` | Pass | Pass | Pass (re-run) | Pass. Descriptions state the source, kind, quote, disclosure and retry rules | Pass | — |
| Hack-day code (behavior authority) | Pass | Pass | Pass | Pass (AR-013..AR-015 resolved in SR-009) | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Feature with a behavior correction | — |
| Root-cause classification is explicit and evidence-backed | Pass | `Requirement Gap` corrected by SR-007 (DEC-001, Ryan explicit) | — |
| Refactor decision is explicit | Pass | No; the owners stay, the removal shrinks them | — |
| Refactor decision is supported | Pass | `read_page` joins TavilySearchService; rules join SearchResultService | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Settings (5; key required; 9 sites with groups) | Pass | Pass | Pass | Pass (parser; docs) | Pass | Pass |
| `searches` (`target_domain`; no mode; 7 kinds) | Pass. Two writers of `target_domain` in a fixed order | Pass | Pass (walks 3–7, 9–10) | Pass | Pass | Pass (URL-target rule stated) |
| `leads` (`kind`; posts-only sources; two-value quote check) | Pass | Pass | Pass (walks 16–21) | Pass (query kept; "at least one non-naming result"; skipped while `target_domain` is null) | Pass | Pass |
| `companies` (hack-day signals; any recorded source) | Pass | Pass | Pass (walks 22–24) | Pass (own-domain sources refused) | Pass | Pass |
| `tavily_queries` (4 scopes), `tavily_results` | Pass | Pass (one `posts` query over two requests) | Pass | Pass (discussion first; 401 > 432/433 > answer) | Pass | Pass |
| Tools (7), outcomes, requests | Pass | Pass (caller binding) | Pass | Pass (hack-day parameters) | Pass | Pass |
| Queries, commands, launch message | Pass | Pass | Pass | N/A | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass (key refusals before `requireRunnable`) | Pass | Pass | Pass | Pass | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Return/Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-007 | Primary (operational) | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-008 | Primary | Pass (`search` / `readPage`) | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| SearchSettingsService | Pass | Pass | Pass | Pass | Only reader of the configuration; key-state refusals |
| TavilySearchService | Pass | Pass | Pass | Pass | Only owner of the key and of every Tavily call, `extract` included |
| SearchResultService / company result service | Pass | Pass | Pass | Pass | Read-only access to recorded results |
| SearchLifecycleService | Pass | Pass | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Services, monitor, lifecycle, Tavily | Pass | Pass | Pass | Pass | SearchLaunchService uses `quote-matcher.domainOf`. Suggestion: name the file for URLs as well, or split `url-rules.ts`, since it now holds URL and domain helpers |

Principle 16: `Pass — deviation recorded, reason holds` (run-monitor map; unchanged).

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `search_tavily` (4 scopes) | Pass | Pass | Pass (closed enum; domains and counts from the backend) | Low | Pass |
| `read_page` | Pass | Pass | Pass | Low | Pass |
| `submit_*`, `report_search_failure {message}` | Pass | Pass | Pass | Low | Pass |
| Queries and commands | Pass | Pass | Pass | Low | Pass |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Required secret, vault, run launch, storage, devkit, listing | Pass | Pass | N/A | Pass | — |
| Tavily search and extract | Pass | Pass (ported into the existing owner) | N/A | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/backend/*`, `src/frontend`, `src/agents` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Platform list with groups and domains | Pass | Pass (`platforms.ts`; manifest equality test) | Pass | Pass | — |
| URL, domain and quote helpers | Pass | Pass (`quote-matcher.ts`, pure) | Pass | Pass | Naming suggestion above |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `target_domain`, `kind`, `quote_check` (2), `signal` (4), `scope` (4) | Pass | Pass (`search_mode` and `unchecked` removed, no dead values) | Pass | N/A | Pass | — |

Vocabulary (Principle 15): `Pass`. Target domain, Platform group, Page read and Lead kind are added. Search mode is removed. `DESIGN.md` is to be updated.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches The Intended Owner/Boundary? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New repository files (SR-008 marks; `read-page.ts` new; `tool-call.ts` kept) | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Devkit canonical layout | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Runtime search mode (column, type, mode decision, launch variant, `no_web_search`, `reason` input, "in tavily mode" conditions, `unchecked`, fallback texts, `search_web`/`read_url`, agent text, tests) | Pass | Pass | Pass. A completion grep is given; the inventory matches my grep (15 `src` + 11 test files) | Pass | — |
| Company signals `launch`, `other` | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Runtime-search fallback; single-value `search_mode`; `unchecked` | No | Pass (rejection log) | Pass | — |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Lead Radar app SQLite | Not Affected (never released; `001` rewritten; fresh test instances) | Pass | Pass | N/A | Pass | API/E2E round-2 databases are disposable |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–9 from `54c3ee1` | Pass | Pass | Pass (completion grep) | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Posts search I/O, lead refusal, disclosure, rows, `getSettings` without a key; good and avoided shapes (missing key, posts search, lead source) | Yes | Pass | Pass | Pass | — |

## Material Premise Validation

- MP-001..MP-004: unchanged, and answered in the spec (failure rules, DS-006, walks 35–37).
- New premise, verified: a required `secret` blocks Studio entry until set (docs `:350-353`; the parser accepts `required: true`), and standalone mode reads `NOT_SET`. `startSearch` still refuses both `NOT_SET` and `UNAVAILABLE`, so the design does not depend on the host gate alone.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None open. AR-013, AR-014 and AR-015 are resolved in SR-009 (revision record ARCH-REV-006):
- AR-013: the URL key keeps the query string. A names-product refusal applies only when every recorded result for the URL names the product, and the quote check uses any non-naming result. Own-domain checks are skipped while `target_domain` is null. The URL-target rule is stated.
- AR-014: the `posts` result lists discussion results first, and `agent.md` prefers discussion leads. A 401 in either request wins, then 432/433, then an answer.
- AR-015: a company `sourceUrl` on `target_domain` is refused, with its own text.

The rename `read_page` → `read_web_page` is complete across the contract, spines, ownership, file mapping and sequence. FW-017 records the gap: the SDK parser and `validate` accept a reserved platform tool name, and only a node start refuses it.

## Review Scorecard

| # | Category | From the verdicts above (Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Behavior Basis And Product Reality` | (1, 6) | 10 | — |
| 2 | `Data Contract And Persisted-Data Transition` | (17, 5) | 10 | — |
| 3 | `Data-Flow Spine Inventory and Clarity` | (2, 4) | 10 | — |
| 4 | `Ownership Clarity and Boundary Encapsulation` | (3, 9, 13, 16) | 10 | — |
| 5 | `API / Interface / Query / Command Clarity` | (10, 13) | 10 | — |
| 6 | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | (4, 11, 15) | 10 | — |
| 7 | `Separation of Concerns and File Placement` | (12) | 10 | — |
| 8 | `No Backward-Compatibility / No Legacy Retention` | (8) | 10 | — |
| 9 | `Cleanup Completeness` | (7, 8) | 10 | — |
| 10 | `Design Actionability` | (14) | 10 | — |

- Overall: 10 / 10.

## Classification

N/A (Pass)

## Recommended Recipient

Implementation Engineer

## Residual Risks

- Live validation needs a Tavily key assigned for testing (the test vault). The hack-day `.env` keys must never be used. Without a key, the local stub proves Lead Radar's path, not Tavily's answers. This also limits DEC-018.
- Credits are about 20–30 per search, roughly 35–50 searches a month on the free tier; the README must say so.
- Advanced-depth `content` on X and LinkedIn may be short, which means more `unverified` labels.
- The run-monitor context after `startSearch` returns remains undocumented; a long run covers it.
- AC-010 needs a Claude login. The full Nebius run needs a key (DEC-018).
- API/E2E round-2 results on runtime-mode paths become obsolete; results on unchanged paths stay reusable.
- Suggestions (not findings):
  - `read_page` accepts any URL. Its description limits it to understanding the product, which is acceptable, but the README's credit estimate should allow for extra page reads.
  - Consider renaming or splitting `quote-matcher.ts` now that it holds URL and domain helpers.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 9 (9.9 → 10: AR-013..AR-015 resolved).
- Notes:
  - SR-009 is a correct, complete delta. The rename avoids the platform's reserved `read_page`, and the folded choices match ARCH-REV-005's required updates.
  - The node start in validation is the final proof that the names are accepted, because the static adapter names are assembled at runtime.
