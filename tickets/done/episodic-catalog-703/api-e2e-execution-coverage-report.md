# API/E2E Execution Coverage Report — autobyteus-703

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision: `API-REV-001`. Progress log: `api-e2e-test-progress.md`.
- Round and trigger: Round 1, IR-002 (code `d4bf21186d`, documents `3113204da8`), direct. Deviations: none.
- **Validated tree:** my own checkout of `3113204da8` (`/tmp/api703/clone`): frozen install (`CI=true`),
  `prepare:source`, the server build, `test:integration:prepare`.
- Evidence folder: `tickets/in-progress/episodic-catalog-703/evidence/api-e2e/`.
- Load: `uptime` before each run, one heavy run at a time, no wait loops. The whole E2E started at 19; the unit and
  integration suites at 12–13; narrow runs at 12–39.

## Routing Classification

- Medium / Low, `Direct Low-Risk`, output `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | gates | typecheck, web guards | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | own checkout | Pass | `API-001-gates.txt` | `production errors: 0`, `965 (baseline 965)`, `PASS`; three "Passed" | — |
| API-002 | AC-002 (first half), regression | whole server E2E | `pnpm test:e2e`, `env -i`, `RUN_AGY_FAILURE_E2E=1`, `ANTIGRAVITY_CLI_COMMAND=<checkout>/…/agy-failure-cli.mjs` | own checkout | Pass (one environment failure, below) | `API-002-server-e2e.txt` | `✓ tests/e2e/memory/episodic-catalog.e2e.test.ts (7 tests)`; `Test Files 1 failed \| 221 passed \| 99 skipped (321)`; 12:58–14:37 | the one failure is DCF-E2E-007, `ENVIRONMENT: the OS delivered no file event … within 30000 ms` (TESTING.md "File watching on a busy Mac"); its file alone: `8 passed \| 2 skipped`. It failed the same way in 708's whole run; this ticket changes no file-watching code |
| API-003 | AC-002 (second half), AC-006 repeats | server E2E, built server | `tests/e2e/memory/episodic-catalog.e2e.test.ts` alone, gated as above | own checkout | Pass | `API-003-episodic-catalog-alone.txt` | `Tests 7 passed (7)`; `✓ EC-05 …`, `✓ EC-06 …` | with IMP-07 ×3 and IMP-08 (Reused), EC-05 has passed 6 of 6 runs of the whole file on the fix, against 3 of 6 failures at the base (IMP-03) |
| API-004 | AC-006 red first | server unit | the two new tests with the base's `run-folder-discovery.ts` and `episodic-catalog.ts` checked out, then with the fix's restored | own checkout | Pass (red on base, green on fix) | `API-004-ac006-red-first.txt` | base: `2 failed \| 1 passed`, `expected '# Episodic catalog: org_one-analyst-d…' to be '# Episodic catalog: analyst…'`, "an active Org's direct-agent unit: the same record as the full pass"; fix: `3 passed (3)` | the fallback case passes on both, as expected: the base has no Org read to fail |
| API-005 | regression | server unit, integration | `pnpm test:unit`; `pnpm test:integration` | own checkout | Pass | `API-005-server-unit-integration.txt` | unit `1151 passed \| 5 skipped`, `9581 passed`; integration `96 passed \| 21 skipped`, `551 passed` | implementation's row, not run by implementation (three suites only, IMP-09) |
| API-006 | AC-001, AC-003, AC-004 | bisect; report; diff | Reused IMP-02a/b; the handoff's 527 statement checked against the code; `git show 7e56118ea8`; `git diff --name-only 251999bb7f 3113204da8` | — | Pass | `API-006-ac004-comment-diff.txt`; `evidence/implementation/IMP-02a…`, `IMP-02b…` | the commit changes one comment in `project-tasks.ts` (5+/1−); no `TESTING.md` in the branch's diff | AC-003: see "The Memory page" below |

## The Memory page: a reader the handoff did not name

- The handoff says the Memory page uses `findRuns()` only. That holds only for a remote node. On the local node,
  `AgentMemoryExplorerService.listOwners`/`candidatesOf` read the catalog's in-memory entries (`catalog.runsOf(id)`,
  `agentDefinitionIds()`), and the card's name is `newestName(entries)`.
- So this change reaches the Memory page. Its effect follows the fix: a refresh now leaves an Org unit's entries as
  the start pass wrote them, so the Agents card and its runs no longer change after a journal change.
- Proof: AC-006's catalog test compares the catalog files byte for byte with the start pass's. Those files are written
  from the same entries the Memory page reads. The memory GraphQL E2E files passed in the whole run, but none stages
  an Org unit with a journal refresh.
- AC-003's sentence stands as written ("no code in the repository reads the catalogs" means the catalog files; the
  Memory page reads the entries, not the files). The handoff's line on the Memory page is inaccurate, but no
  requirement depends on it.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-006 (IMP-02a/b Reused), the EC-06 diff | Proven | — |
| AC-002 | Yes | API-002, API-003 | Proven | — |
| AC-003 | Yes | API-006; "The Memory page" above | Proven | sending it to 527's owner through the PM is the Solution Designer's |
| AC-004 | Yes | API-006 | Proven | — |
| AC-005 | Yes | every run under `env -i`; test data only; no Docker; load notes | Proven | — |
| AC-006 | Yes | API-004, API-003 (+ IMP-07/08 Reused) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | AC-001…006 proven; red first reproduced in my checkout | — | — |
| Changed-boundary execution directness | 95% | 95% | EC-05/EC-06 on a real built server, the whole run and alone | — | — |
| Cross-boundary integration realism and mock gap | 94% | 94% | real server processes, GraphQL deletes, restarts, the scripted AGY actor | — | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | `env -i`, temp homes, own checkout | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 94% | 94% | a damaged unit record (EC-06), the family-root fallback (unit), stop-after-resolve guarded (`if (this.stopped) return`) | the fallback is proven in a unit test, not on a server | — |
| User-surface, browser, and desktop-shell confidence | 92% | 92% | the Memory page reads the entries the fixed refresh writes; the memory GraphQL E2E files pass | no test reads the Memory page for an Org unit after a journal refresh | a memory-explorer GraphQL case with an Org unit and a journal change |
| Durable regression coverage quality and relevance | 95% | 95% | EC-06 restated to what hides a unit today; two new unit tests, red on the base | — | — |

- Overall: 95%. Every critical criterion proven: `Yes`. Any category below 90%: `No`.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`. The whole server E2E, unit and integration suites ran on this tree; the catalog's E2E is the
  realistic layer.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| the base's two source files checked out in my checkout for API-004 | Yes | `git checkout 3113204da8 -- <the two files>` | restored; `git status` shows no tracked change |
| `/tmp/api703` (the checkout, homes, logs) | Yes | kept until the ticket is Terminal; removed by that exact path | — |
| background runs | Yes | each ended by itself | `pgrep -f api703`: none |

## Latest Authoritative Result

- Result: **`Pass`**, 95%. 696 FU-003 (EC-06, and EC-05's flake) is resolved on this branch. New follow-ups: none.
- Next recipient: `/delivery_engineer`.
