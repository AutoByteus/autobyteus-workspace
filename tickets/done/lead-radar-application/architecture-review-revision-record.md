# Architecture Review Revision Record — lead-radar-application

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (2026-11-30) | SR-001, SR-002 | N/A | Fail (Design Impact) | N/A (before the scorecard) | AR-001..AR-006 |
| ARCH-REV-002 | Round 2 / SR-003 revision (2026-11-30) | SR-001, SR-003 | Fail (Design Impact) | Pass | N/A (before the scorecard) | AR-001..AR-006 resolved |
| ARCH-REV-003 | Round 3 / Architecture Design Complete, SR-005 (2026-12-03) | SR-004, SR-005 (SR-003 carried) | Pass | Fail (Design Impact) | 9.4; category 2 = 7 | AR-007 (High); AR-008..AR-012 (Low) |
| ARCH-REV-004 | Round 4 / SR-006 revision (2026-12-03) | SR-004, SR-006 | Fail (Design Impact) | Pass | 10; lowest 10 | AR-007..AR-012 resolved |
| ARCH-REV-005 | Round 5 / Architecture Design Complete, SR-008 (2026-12-04) | SR-007, SR-008 | Pass | Pass | 9.9; category 2 = 9 | AR-013, AR-014, AR-015 (Low, open, to implementation) |
| ARCH-REV-006 | Round 6 / SR-009 delta (2026-12-04) | SR-007, SR-009 | Pass | Pass | 10; lowest 10 | AR-013..AR-015 resolved |

## Revision Entries

### ARCH-REV-001 — Initial review: restart recovery and launch failure leave searches running

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/design-review-report.md`
- Review round and trigger: Round 1; Solution Designer's Architecture Design Complete (Large / High)
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` at `106af71ad6`; N/A
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What changed / baseline established: baseline review. The data contract, the AGENT slot, `launchRequestId = searchId`, the Principle 16 deviation and the platform-untouched scope are accepted. DS-006 (restart) and DS-001 (launch failure) leave searches stuck `running`.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Major, blocking), AR-002 (Major, blocking), AR-003, AR-004, AR-005, AR-006 (Minor)
- Material classification changes: None (Large / High confirmed)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: UNK-001 until step 1; lead count at the AC-004 minimum; MP-003's user-interrupt trigger not traced to the UI control

### ARCH-REV-002 — SR-003 resolves restart recovery, launch failure and the minor findings

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/design-review-report.md`
- Review round and trigger: Round 2; Solution Designer's SR-003 at `7f98b6ae9b`
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-003); AR-001..AR-006
- Relevant solution revision IDs: SR-001 (unchanged), SR-003
- Prior authoritative decision: Fail (Design Impact)
- Current authoritative decision: Pass
- What changed in the review result: every finding was verified against the current design spec and code. The added checks are `onStart` running before the engine is ready, the catalog routing of unrouted tool names, `search_web` failing at execution rather than at creation, diagnostic errors filtered from the app stream, and a worker stop on catalog transition (MP-004, accepted).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Major) | Resolved | SR-003; DS-006; failure-rules table | DS-006 fails every running search as `interrupted` and terminates attached bindings (`agentExecution.list`), with no re-subscription; `runOrphaned` → `interrupted`. `onStart` precedes serving (`application-backend-host.ts:72-83`). Principle 16 reasons updated. |
| AR-002 | Open (Major) | Resolved | SR-003; DS-001; contract walks | Order: `requireRunnable` (no row on refusal) → insert → `startAgent`; on a throw, `findByLaunchRequestId` → watch, or `launch_failed`. |
| AR-003 | Open (Minor) | Resolved | SR-003; failure-rules table | `TURN_INTERRUPTED` → `stopped`; stream `ERROR`, close or subscribe failure → `run_failed`; `stopSearch` writes first, then terminates; the absence branch is removed. |
| AR-004 | Open (Minor) | Resolved | SR-003; tool table | Refusals: more than 20 leads, duplicate URL, draft for a lead scoring below 5, draft count ≠ min(5, leads scoring ≥ 5). |
| AR-005 | Open (Minor) | Resolved | SR-003; DS-002, DS-003; step 1 (a)–(e) | Termination by the monitor at the turn end, outside the tool call; step 1 proves stream subscription, terminate and toolNames. |
| AR-006 | Open (Minor) | Resolved | SR-003; agent-config row | toolNames = 4 app tools + `search_web` + `read_url`; unrouted on Codex and Claude (`agent-tool-mcp-catalog.ts:129-162`, no adapter in `providers/`); `search_web` fails at execution only (`register-search-tool.ts`). |

- New or remaining finding IDs: None
- Material classification changes: None (Large / High)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: UNK-001 until step 1; lead count at the AC-004 minimum; MP-004 message wording (suggestion)

### ARCH-REV-003 — SR-005 (own repository, settings, Tavily) is sound but drops the reviewed SR-003 rules from the canonical spec

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/design-review-report.md`
- Review round and trigger: Round 3; Solution Designer's Architecture Design Complete for SR-005 (Large / High). AutoByteus branch at `5a45fb677f`; new repository `AutoByteus/autobyteus-lead-radar` at `f23f52d`.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-005); N/A
- Relevant solution revision IDs: SR-004 (requirements), SR-005 (design); SR-003 carried by reference
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result:
  - Verified as sound:
    - the 5 settings and the vault use, re-parsed with the npm 0.1.1 parsers; `[]` is accepted for `platforms`;
    - SearchSettingsService and TavilySearchService as the single owners;
    - the per-search snapshot and stored mode;
    - the `queriesRun` guard, companies and the quote check;
    - DS-007's release recipe, exactly C-2 of `autobyteus-46`;
    - the clean move to the new repository.
  - The canonical spec no longer contains the SR-003 rules that AR-001..AR-006 established; it refers to them only as "as SR-003" (AR-007).
- Score change and the resolved or new findings behind it: first scored round. Overall 9.4 / 10.
  - Category 2 = 7: AR-007 (High), AR-008 and AR-009 (Low).
  - Category 6 = 9: AR-010.
  - Category 7 = 9: AR-011.
  - Category 10 = 9: AR-012.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001..AR-006 | Resolved (ARCH-REV-002) | Resolved in substance. Their rules are no longer stated in the canonical spec; see AR-007. | SR-003 at `7f98b6ae9b`; SR-005 "as SR-003" | SR-005 states the lifecycle is unchanged except `tavily_failed`. In the current spec, `grep` finds 0 matches for `launch_failed`, `TURN_INTERRUPTED`, `min(5`, `Unknown leadUrl`, `incomplete` and `runOrphaned`. |

- New or remaining finding IDs:
  - AR-007 (High, Design Impact): restore SR-003's still-valid content into the SR-005 design spec;
  - AR-008 (Low): the disclosure rule vs REQ-005/AC-013 and the tool description;
  - AR-009 (Low): unmapped Tavily statuses;
  - AR-010 (Low): no terminology in the new `DESIGN.md`;
  - AR-011 (Low): `package-lock.json` missing from the file mapping;
  - AR-012 (Low): no keep or change decision on the WIP decisions 1–11.
- Material classification changes: None (Large / High)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty:
  - `autobyteus-46` is delivered (`a5922cedf4`) but not yet on `origin/personal`, and the spec still calls it "in progress";
  - validate on fresh test instances (the WIP migration `001` differs);
  - the untracked SDK `dist/` folders in the AutoByteus worktree;
  - a full Nebius run is unproven;
  - Tavily `content` length on X and LinkedIn is unmeasured.

### ARCH-REV-004 — SR-006 restores a self-contained spec and resolves AR-007..AR-012

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/design-review-report.md`
- Review round and trigger: Round 4; Solution Designer's SR-006 (AutoByteus branch at `227bf9e610`; new repository at `bdff5e0`)
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-006); AR-007..AR-012
- Relevant solution revision IDs: SR-004 (unchanged), SR-006
- Prior authoritative decision: Fail (Design Impact)
- Current authoritative decision: Pass
- What changed in the review result: each finding was verified against the spec, the re-run parsers, the new `DESIGN.md`, and `origin/personal` (`autobyteus-46` merged; contract versions 5/6/7; listing entry fields).
- Score change and the resolved or new findings behind it: 9.4 → 10.
  - Category 2: 7 → 10 (AR-007, AR-008, AR-009).
  - Category 6: 9 → 10 (AR-010).
  - Category 7: 9 → 10 (AR-011).
  - Category 10: 9 → 10 (AR-012).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open (High) | Resolved | SR-006; Data Contract, failure rules, DS-001/003/006/007, walks 1–40 | No "as SR-003" remains. Compared rule by rule with `7f98b6ae9b`: the failure table (+`tavily_failed`), refusal texts in check order, `ATTACHED`-only terminate, `onStart` recovery, `unwatch` and the draft fields are all present. "At most 20" became `max_leads`, as REQ-002 requires. |
| AR-008 | Open (Low) | Resolved | Disclosure rule; `agent-tools.json` | The rule requires the word, plus `disclosure_name` when set. The tool description and the launch message say the same. The parser re-run passes. |
| AR-009 | Open (Low) | Resolved | `search_tavily` outcomes table | 400 gets a "change the query" text. Any other status, a network error, the 30 s timeout or an unparsable body gets the retry text and writes nothing. |
| AR-010 | Open (Low) | Resolved | `DESIGN.md` `bdff5e0` | A Terminology section matches the spec. |
| AR-011 | Open (Low) | Resolved | File mapping | `package-lock.json` is committed and written only by `npm install`. |
| AR-012 | Open (Low) | Resolved | "WIP Implementation Decisions" | Decisions 1–8, 10 and 11 are kept; 9 is changed, with a reason. |

- New or remaining finding IDs: None
- Material classification changes: None (Large / High)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty:
  - the full Nebius native-runtime run;
  - Tavily `content` length on X and LinkedIn;
  - the run-monitor context after `startSearch` returns;
  - AC-015(b) waits for the release, and AC-010 needs a Claude login;
  - validate on fresh test instances;
  - the untracked SDK `dist/` folders.

### ARCH-REV-005 — SR-008 (hack-day behavior, Tavily required, no runtime search) passes with three Low findings

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/design-review-report.md`
- Review round and trigger: Round 5; Solution Designer's Architecture Design Complete for SR-008 (requirements SR-007; Ryan's explicit correction of 2026-12-04). AutoByteus branch at `f614ae9fd2`; implemented app at `54c3ee1`.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-008); N/A
- Relevant solution revision IDs: SR-007 (requirements), SR-008 (design)
- Prior authoritative decision: Pass (ARCH-REV-004)
- Current authoritative decision: Pass
- What changed in the review result:
  - The intended behavior changed. Tavily is required; there is no runtime search; the hack-day details are restored.
  - Verified:
    - the `prototype/sr008` declarations, with the real parsers;
    - the required-secret entry gate (docs);
    - every Tavily parameter, kind, signal and exclusion, and the quote rule, against the hack-day code;
    - the runtime-mode inventory, against the implemented app.
  - The three points asked about hold: the `posts` scope as one recorded query, the two writers of `target_domain`, and the names-product port.
- Score change and the resolved or new findings behind it: 10 → 9.9.
  - Category 2: 10 → 9, for the new Lows AR-013 (URL key, several results per URL, null `target_domain`), AR-014 (discussion first; mixed outcomes of the two `posts` requests) and AR-015 (company sources on the product's own domain).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001..AR-012 | Resolved | Still resolved | SR-008 keeps the self-contained spec, the failure rules (7 kinds), the disclosure rule, the Tavily outcome defaults, the file mapping and the WIP decisions | Spec sections Failure rules, §3, Final File Responsibility Mapping, WIP Implementation Decisions |

- New or remaining finding IDs: AR-013, AR-014, AR-015 (Low, Design Impact, non-blocking). Implementation resolves them as stated; the Solution Designer folds them into the next spec revision.
- Material classification changes: None (Large / High)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty:
  - live runs need a Tavily key assigned for testing (never the hack-day keys);
  - credits per search;
  - X and LinkedIn excerpt length;
  - the run-monitor context;
  - AC-010 and DEC-018.

### ARCH-REV-006 — SR-009 renames read_page to read_web_page and resolves AR-013..AR-015

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/design-review-report.md`
- Review round and trigger: Round 6; Solution Designer's SR-009, a delta on SR-008, at `f74c9d9f8c`. The platform had refused the app tool `read_page` when the node started.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-009); AR-013..AR-015
- Relevant solution revision IDs: SR-007 (unchanged), SR-009
- Prior authoritative decision: Pass (ARCH-REV-005)
- Current authoritative decision: Pass
- What changed in the review result:
  - Verified the collision rule in the platform code (`application-definition-runtime-readiness.ts:47-55`; static adapter names from `agent-tools-mcp-host.ts:67`; `READ_PAGE_TOOL_NAME`).
  - The 7 new names appear nowhere as literals in the server or `autobyteus-ts`.
  - `prototype/sr009` passes the real parsers.
  - The spec diff is consistent throughout.
- Score change and the resolved or new findings behind it: 9.9 → 10. Category 2: 9 → 10 (AR-013, AR-014, AR-015 resolved).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-013 | Open (Low) | Resolved | SR-009: `tavily_results.url`, `searches.target_domain`, `leads.quote_check`, `submit_leads` | The query string is kept, and the hack day's query drop is explicitly not ported. Names-product applies only when every recorded result names the product; the quote check uses a non-naming result. The own-domain check is skipped while `target_domain` is null. The URL-target rule covers a scheme, or a bare `name.tld` without spaces. |
| AR-014 | Open (Low) | Resolved | SR-009: `posts` request row, outcomes, decision 9 | Discussion results come first; `agent.md` prefers discussion leads. 401 (either request) > 432/433 > answer. |
| AR-015 | Open (Low) | Resolved | SR-009: `companies.source_url`, `submit_companies` | A `sourceUrl` on `target_domain` or a subdomain is refused (skipped while null), with its own text. |

- New or remaining finding IDs: None. FW-017 (reserved tool names not checked by the parser or `validate`) is a framework finding for REQ-010, not a design finding.
- Material classification changes: None (Large / High)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty:
  - static adapter names are assembled at runtime, so the node start in validation is the final proof;
  - the SR-008 residual risks (Tavily test key, credits, excerpt length, run-monitor context, AC-010, DEC-018).
