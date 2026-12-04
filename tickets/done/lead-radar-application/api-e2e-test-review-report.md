# API/E2E Test Review Report — lead-radar-application (Task autobyteus-36)

## Round 3 — API-42 narrow-width re-shoot after CRR-010 (CRR-011, latest)

- Trigger: `/api_e2e_engineer`, Addendum 3 to API-REV-003. Pass, 56 of 56 checks. The release was rebuilt from `b573e86`, and its contents differ from `4346d7c`'s only by the one CSS line plus the generated README line.
- What it proves, in Studio's real window (beta.10):
  - At 1440, 1024, 560 and 390 px, `#target` and Find leads are each 52 px tall, the button is reachable, and nothing overflows horizontally.
  - With the Configure panel open at 1024 px, the canvas is 480 px and stays the same; the input there is 52 px tall.
  - API-41's header overlap stays at 0 px² everywhere.
  - One Codex search finished `done`.
  - The control run on `4346d7c` measures the input at 21 px, so the measurement can fail.
- Durable test files changed: **none** (API/E2E made no commit). The driver `evidence/api-e2e/scripts/api-40-addendum-beta10.ts` is a temporary probe kept as evidence, not durable test code.
- This resolves the search-box Local Fix noted in round 2, now proven in Studio.

### Latest Authoritative Result (round 3)

- Result: `Not Applicable` (no durable test changed). The durable-test result of record stays round 1's `Pass` (CRR-007).
- Unresolved finding IDs: None
- Recommended Recipient: `delivery_engineer`
- Notes: the release gates are unchanged.
  - DEC-021: a real Tavily run is a release gate.
  - P-2 (`autobyteus-55`).
  - DEC-016 and DEC-019 (Ryan's).
  - AC-015 b after `autobyteus-46`.
  - API/E2E's documents and evidence for addenda 1–3 are uncommitted, waiting for the user's go-ahead.


## Round 2 — API-41 re-shoot after IR-007 / CRR-008 (CRR-009)

- Trigger: `/api_e2e_engineer`, the re-shoot addendum (Addendum 2 to API-REV-003): Pass, 35 of 35 checks.
- What it checked:
  - the release was rebuilt from `4346d7c`;
  - its contents differ from API-40's release only in `ui/styles.css`, plus one generated README line;
  - in Studio's real window, the header pill and `application-immersive-trigger` have 0 px² of overlap at 1440, 1024, 560 and 390 px;
  - the control run on the old release measures 723 px² of overlap at 1440 px.
- Durable test files changed in this addendum: **none**. API/E2E made no commit.
- Test-code result for this round: `Not Applicable`.

### The search-box observation (API-41): this ticket, Local Fix, implementation

- **Observation:** at 560 px and narrower, `#target` collapses to a strip about 20 px tall, in both the old and the new release (`screenshots/API-41-ir007-{new,old}-open-390px.png`).
- **Cause:** in the 560 px rule, `.search { flex-direction: column; }` combined with `.search input { flex: 1; height: 52px; }`. In a column, a flex basis of 0 overrides the height.
- **Supported scenario, independent of the page's own CSS:**
  - Studio's Configure panel (`ApplicationImmersiveControlPanel.vue`: default 560 px, minimum 420 px, `MIN_REMAINING_CANVAS_WIDTH = 480`) narrows the application canvas. On a window of about 1,050 px or less with the panel open, or with the panel widened, the canvas is between 480 and 560 px.
  - A user who changes a setting there (SCN-002, AC-002's in-app Configure panel) and then types a target (SCN-003) meets the collapsed box. This is a Supported Normal Scenario.
  - Consequence: the main journey's input is barely usable (placeholder clipped). Typing is still possible.
- **Kind:** this ticket's own code. Lead Radar is new, so this change caused it. It is not a follow-up.
- **Classification:** `Local Fix`, owned by the implementation engineer.
- **Status:** already being fixed. Application `b573e86` (pushed, no IR-008 documents yet):
  - `.search input { flex: none; }` inside the 560 px rule;
  - a third CSS-text guard in `tests/topbar-style.test.ts`.

  It returns through targeted source review (IR-008), then an API/E2E re-shoot at narrow widths that measures the input's height, then this review.

### Result (round 2, superseded by round 3)

- Result: `Not Applicable` (no durable test changed in the addendum)
- Unresolved finding IDs: None in the durable tests. The source Local Fix above is tracked in `code-review-report.md` when IR-008 arrives.
- Recommended Recipient: no delivery handoff yet. The package changes again at `b573e86`. Delivery follows after IR-008 passes source review and the re-shoot.


This is a proportional review of the durable test code that API/E2E added and changed. It is separate from `code-review-report.md`.

## Review Meta

- Review Round: 1 (test-code review), after API/E2E round 3 (API-REV-003) Pass
- Trigger: `/api_e2e_engineer`, 2026-12-04
- Requirements Doc Reviewed As Context: `requirements-doc.md` SR-007 (DEC-021 noted)
- Investigation Notes Reviewed As Context: N/A (used in earlier rounds; no change bears on the tests)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-007..SR-009)
- Design Spec Reviewed As Context: `design-spec.md` (§3 tools, Tavily requests and outcomes; §4; failure rules; Removal Plan)
- Supplemental Task Artifacts Reviewed As Context: `prototype/sr009/*.json`
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-005, ARCH-REV-006 (by reference)
- Implementation Revision Record Reviewed As Context: IR-006
- Original Code Review Report: `code-review-report.md` (CRR-006, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-007`
- Coverage Investigation: `api-e2e-coverage-investigation.md` (uncommitted in the shared worktree, API/E2E's hold)
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (uncommitted, same reason)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-003)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 85% (API/E2E's figure)
- Prior unresolved test-review findings rechecked: none; this is the first test-code review
- Project testing guideline applied: the application's `TESTING.md` at `f401f16`. No conflict with this skill. Its rules apply here:
  - run the real-node file whole, because the byte search runs late;
  - hold the scripted model rather than race a delay;
  - a browser wait is for what the case caused;
  - synthetic keys only;
  - two halves for the key check and for the busy timeout.
- Supported Product Scenario Basis Confirmed: `Yes`
- Code under test: application `bd9f1b7` (CRR-006). Tests at `66b3b37` and `f401f16`. The earlier API/E2E test commits `73875c9` and `54c3ee1` are covered through the current state of the same files.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `tests/e2e/lead-radar.e2e.test.ts` | Added (`73875c9`), Updated (`66b3b37`) | SCN-001..SCN-007; AC-001..AC-003, AC-007..AC-009, AC-013, AC-014, AC-016, AC-017 | The application on a real node: 15 cases, API-10..API-22, API-31, API-32 | 816 lines, one surface. The header names every case and the gate |
| `tests/e2e/lead-radar.ui.e2e.test.ts` | Added, Updated (API-39 new) | SCN-002..SCN-005, SCN-007; AC-002, AC-003, AC-006, AC-009, AC-012..AC-014 | Studio's setup page, the Configure panel and the results page in Chromium: 5 cases | — |
| `tests/e2e/support/harness.ts`, `scripted-model.ts`, `studio-node.ts`, `studio-web.ts` | Added, harness Updated | — | Node, model and browser fixtures | `PROFILE_WITH_SITE`; Quora in `ALL_PLATFORMS` |
| `tests/e2e/support/corpus.ts` | Added, Updated | AC-017 | Fictional posts, each named for the rule it provokes (`namesProduct`, `ownSitePricing`, `companyHiring`, the product page) | — |
| `tests/e2e/support/tavily-stub.ts`, `tavily-redirect.mjs` | Added, Updated (`66b3b37`, `f401f16`) | AC-003, AC-008 | Tavily stand-in for `/search` and `/extract`; a preload that redirects only the application worker's two Tavily URLs | `f401f16`: the page read matches with or without a closing slash |
| `tests/e2e/live/live-full-run.ts` | Added (`54c3ee1`), Updated | AC-004, AC-005, AC-010, DEC-018, DEC-021 | One live script for Codex and native; Tavily `stub` or `real` (a key assigned for testing) | Manual, not in CI |
| `tests/e2e/live/lm-proxy.mjs` | Added, Updated | — | A logging proxy for live runs | References now point at `live-full-run.ts` |
| `tests/e2e/live/live-run.mjs` | Removed (`66b3b37`) | — | — | Replaced by `live-full-run.ts` |
| `TESTING.md` | Added, Updated | — | The project testing guideline | Names the layers, gates, environments and the two-half rules |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each case is `API-NN: <behavior>`. API-15 numbers its 36 planned steps, one comment each. Corpus entries are named by the rule they provoke |
| Assertions prove approved requirements, not incidental details | Pass | Exact tool and refusal texts from design §3. Stored kind and quote check (API-12). Tavily request parameters per scope, including the grouped 8/4 `posts` requests (API-12). Outcome precedence: 401 over 432; one request of two failing (AR-014, API-14). The 7,000-character cut. `startSearch` refusal order and "no row, no model call, no Tavily call" (API-11, API-16). Start button off, key-state and problem lines (API-39). Byte search plus the vault entry count (API-13, API-36) |
| Fixtures, setup and helpers reuse meaningful repetition | Pass | `freshSettings`, `setKey`, `leadOf`, `draftFor`, `completeTavilyRun`; `runSearch`, `waitRunFreed`, `gate` / `heldBy` in the harness; one corpus shared by the suites and the live script |
| Isolation and determinism fit the boundary | Pass | Each suite starts its own node (temp data folder, own port, `APP_ENV=test`) and stops it. Timing-sensitive steps are held by gates (API-12, API-14, API-18, API-20, API-31). The order dependence of API-13 and API-22 is intended (a byte search over the whole run; removal last) and `TESTING.md` states it. Two remaining fixed waits are negative checks of "nothing happened" (API-18 3 s, API-39 1 s). API-17's provider case accepts `incomplete` or `run_failed` on purpose, tied to FU-006 |
| Large files stay coherent and navigable | Pass | Both suite files cover one surface each, with a header index of cases |
| No stale, duplicated, disabled-without-reason or compatibility-only tests | Pass | `git grep` over `tests/e2e` and `TESTING.md` finds no `NOT UPDATED` headers, no runtime-mode remnants (`searchMode`, `no_web_search`, `unchecked`, `reason: "other"`, `read_page`) and no `.skip`/`.only`/`.todo`. Only the documented `skipIf` gates remain. `live-run.mjs` was removed, not kept. API-27 is retired with the mode |
| Coverage agrees with the investigation and the evidence | Pass | The execution report's case rows match the suites. The round-3 logs exist under `evidence/api-e2e/*round3*` |
| Test callers exercise an independently established scenario | Pass | Every case maps to an SR-007 AC or SCN row. The corpus and stand-in reproduce Tavily's documented response shape; they do not define behavior |
| Each test enters through the real trigger and follows the real steps | Pass | The release file is imported. Settings and the key go through the node's configuration routes and vault. `startSearch` and `stopSearch` go through the node's command route. The agent's calls go through the native runtime's `call_tool`. The page is Studio in Chromium. Only inference and Tavily are emulated, and the preload changes only the worker's network destination, never application code |

## Findings

None.

Two non-blocking notes for the API/E2E engineer (clarity only; neither affects proof):
- `tests/e2e/support/tavily-stub.ts` lines 1–3 still describe the stand-in as serving only `POST …/search` ("sends that one call here"). It serves `/search` and `/extract`, as `TavilyCall.path` and `tavily-redirect.mjs` say.
- `samePage` in the stand-in says the real service treats a closing slash as the same page. That fits Tavily's extract, but it is the stand-in's assumption; the real-key run under DEC-021 is where it gets confirmed.

## Follow-ups

- Follow-ups this review added: None. API/E2E's observations (no search time limit, a refused `startSearch` as HTTP 500, the devkit's missing `config` command, the tarball's checksum not reproducible) are in its execution report for the Solution Designer.

## Latest Authoritative Result (round 1, superseded by round 2 above)

- Result: `Pass`
- Changed durable test paths reviewed: the table above; the current state at `f401f16`
- Unresolved finding IDs: None
- Recommended Recipient: `delivery_engineer`
- Notes:
  - Pending gates that delivery must respect, from the ticket documents:
    - DEC-021: a real Tavily run is a release gate, and no key has been assigned yet;
    - P-2 (`autobyteus-55`, API-24);
    - DEC-016 (licence) and DEC-019 (no push; squash decision), both Ryan's;
    - AC-015 b after `autobyteus-46`.
  - API/E2E's ticket documents are uncommitted under its hold. This review did not commit them.
