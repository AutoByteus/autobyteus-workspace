# API/E2E Execution Coverage Report: token-area-per-provider (autobyteus-687)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; source review passed (CRR-002)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the plan: API-15 and API-16 were added for the next round, after the two findings
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider/evidence/api-e2e-round-1`

## Routing Classification

- Task size: `Large`. Architectural risk: `High`. Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` in this round (Fail). It is `Required` when a round passes

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `cbac7983b4` (code `5932b76a2f`), fresh clone, plus the test changes below | macOS 26.6, arm64 | Node 22.23.1, Vitest, two workers | `env -i`; own home and temporary folder; made-up keys and answers |
| ENV-2 | Same | Same | Built server, `nuxt dev`, Google Chrome | As ENV-1; for API-21 and 22 the browser is set to German and a proxy of mine stands between page and server |
| ENV-3 | Same | Same | Packaged app of API-40 (unsigned), isolated instance | Data folder filled before by the released app 1.5.21-beta.3; agents are scripted Antigravity programs; window 1680 × 1000 |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 to 009 | Server unit, integration | `Reused`: handoff, Checks Run, rows of `e61f3bd83e` and `0cff88fece`; IR-002 | - | `Pass` | - | - | Later code commits touch only two split files, tested again, and web files |
| API-02 | AC-003; M-1 | Migration shapes | `Reused`: handoff, same table; "Start of a server on old data" | - | `Pass` | - | - | No migration file changed since; four shapes ran again in API-11 |
| API-03 | AC-001 to 016 | Web specs and guards | `Reused`: handoff, rows of `e61f3bd83e`; IR-002 | - | `Pass` | - | - | The fix's files were run again by the engineer |
| API-10 | UC-001 | Server start and stop | `pnpm exec vitest run <file> --no-watch --maxWorkers=2`; two files with `RUN_BUSY_STOP_NOW_E2E=1 RUN_NATIVE_STANDALONE_SHUTDOWN_E2E=1` | ENV-1 | `Pass` | `API-10-12-existing-e2e.txt` | "Test Files  2 passed (2)" at the end | Open point 2 of the review |
| API-11 | AC-001 to 010 | GraphQL over real storage | Same command, `tests/e2e/token-usage` and the earlier-usage startup file | ENV-1 | `Pass` | Same file | "Test Files  22 passed \| 2 skipped (24)" | The two skipped are the files of API-10, run after it |
| API-12 | AC-003, 005, 006, 028 | Changed e2e files without a recorded run | Same command, five files of the inventory | ENV-1 | `Pass` | Same file | "Tests  73 passed \| 3 skipped (76)" | |
| API-13 | UC-005; AC-009 to 011 | Token Statistics in a browser | `node autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs --skip-server-build` | ENV-2 | `Pass` | `API-13-statistics-probe.txt`, `API-13-run-details-by-cost.png` | "failures: []"; both orders below it | Open point 1 of the review. With the two web files as before `5932b76a2f` it fails |
| API-14 | UC-001 to 003; AC-001, 002, 004 to 006, 029 | Real server, sockets, Key Vault | `pnpm exec vitest run tests/e2e/token-usage/run-usage-notice-and-keys.e2e.test.ts --no-watch` | ENV-1 | `Pass` | `API-14-notice-and-keys.txt` | "Tests  3 passed (3)" | With the notice sent only to the calling run, 001 and 002 fail |
| API-15 | AC-002 | Web component | Spec for API-F-001 | - | `Next Round` | - | - | Waits for the fix |
| API-16 | AC-002, 004 | Server figures | Test for API-F-002 | - | `Next Round` | - | - | Waits for the decision which number is right |
| API-20 | UC-001, 003, 005; AC-002, 003, 009 | Packaged app, update from the release | Work with six agents and a Team in the released app; quit; start this build on the same data; open an earlier run and the earlier Team; send each a message; sort Run details by Est. cost; restart | ENV-3 | `Fail` | `API-20-*` | Finding: `API-20-6`, `7`, `8`, `9` and `API-20-part-without-price.txt`. Passed parts: "no difference" in `API-20-update-from-release.txt`; `API-20-4-*.png` | Passed: earlier usage unchanged, new calls added, same after a restart, sort by cost. Failed: usage without a price is not said (API-F-001, API-F-002) |
| API-21 | UC-002, 007, 008; AC-004, 005, 014, 015 | Browser, real server, lost connection | Team's Token tab open; the other member works; a delegated run works; the connection is cut, both work, it comes back | ENV-2 | `Pass` | `API-21-22-live-team-reconnect-locale.txt`, `API-21-page-reads.txt`, `API-21-1-team-live.png`, `API-21-3-reconnected.png` | "AFTER RECONNECT (0.2 s)" and the PASS lines | One read per notice and one per connection that returns; none while nobody works |
| API-22 | UC-005; AC-011 | Browser set to German | Token tab and Token Statistics in English, Statistics in Chinese | ENV-2 | `Pass` | `API-21-22-live-team-reconnect-locale.txt`, `API-22-statistics-en.png`, `API-22-statistics-zh.png` | "PASS Token tab in English: English numbers only" | |
| API-23 | AC-027 | Database and outputs | Search for the made-up key values and for account words | ENV-1 | `Pass` | `API-23-key-scan.txt` | 0 found; the control finds 9 files | Only the key's ID is stored |
| API-40 | Build inputs | Fresh-start build, macOS ARM64 | Clone; `pnpm install --frozen-lockfile`; hygiene; licensing; `pnpm build:electron:mac -- --arm64` with the release settings; verify steps | ENV-1 | `Pass` | `API-40-fresh-build.txt` | "Build completed:", "VERIFIED", "ok: node-pty spawn probe" | See below |

**API-40.** The first packaging run stopped at the disk image: "hdiutil: resize: failed. Resource temporarily unavailable (35)". The packaging command alone, run again, was complete. That is the computer, not the change. `Not Tested`: the step "Verify macOS signing policy", because the build has no signing keys, and the other operating systems. The release pipeline checks both before tagging.

**Not run.** The live suites with paid models or real programs (handoff's list; open point 3 of the review) need the founder's approval. No criterion depends on them alone: what each runtime reports is proven from recordings (API-01, API-12).

## Findings

Both come from one everyday sequence: usage from before the update has no price, and the same model has a price now. Every Antigravity model whose name ends in its effort (`gemini-3.8-flash-low`) is in this situation, because this ticket gives those names their price (REQ-008). Whoever goes on in such a conversation, or looks at a period with days from before and after the update, sees it.

### API-F-001: an amount for a part of the tokens stands there as if it were the whole

- **Case and criteria:** API-20; AC-002; REQ-004 (Must): "partly priced (named missing parts)".
- **Steps:** the lead of a Team makes one call in the released app (250,000 in, 9,000 out, no price). Update. One more call of the same size, now priced.
- **Expected:** UI design A-5: "a price for only a part: 'part has no price' under the amount".
- **Observed:** the Token tab says "$0.22 · Billing unknown · 2 calls" and "Uncached input 500,000 · $0.75 · $0.19", and nothing about the missing half. 500,000 at $0.75 per million would be $0.38. The opened run in Run details shows the same (`API-20-6`, `API-20-9`).
- **The server is right:** it answers `partly_priced`, `model_not_found`, unit price `partial_missing`.
- **Cause:** with one runtime model the row has no numbers of its own. `RunUsageFigures.vue` passes `names-only`, and `RuntimeModelUsageList.vue` then drops the cost cell together with its remark. `RuntimeModelUsageParts.vue` has a text only for `no_price`. Where rows keep their numbers, the remark is there (opened Team total, `API-20-7`; Detailed usage, `API-20-8`).
- **Preliminary classification:** `Local Fix`, implementation engineer.

### API-F-002: tokens without a price are missing from the count

- **Case and criteria:** API-20; AC-002, AC-004; REQ-003 (Must): "the tokens without a price stated as a count".
- **Observed, Team:** mate's 518,000 tokens read "No price". The total below them, "1M · 36K · $0.22 Billing unknown", says nothing of a missing price until it is opened (`API-20-6`).
- **Observed, Token Statistics:** "1.04M tokens have no price". The daily records hold 2,849,000 such tokens: 1,036,000 of `claude-sonnet-4-6` and 1,813,000 of `gemini-3.8-flash-low` from before the update (`API-20-8`, `API-20-part-without-price.txt`).
- **Cause:** `buildUsageFigures` (`autobyteus-server-ts/src/token-usage/projections/usage-figures.ts`) counts after usage of one runtime model is added up, and takes only rows that have no price at all.
- **Why not simply a code error:** the data contract, C-5, defines the count this way ("Tokens of rows with `price_status: no_price`"). The code follows the contract; the contract does not give what REQ-003 asks. The tokens could be counted from the stored records, each of which knows its own state.
- **What speaks for the present state:** Detailed usage does say "part has no price" for that model, without a number. The number above it is still too small.
- **Preliminary classification:** `Design Impact`, Solution Designer.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-14, API-01, API-03 | `Proven` | |
| AC-002 | Yes | API-14, API-03; API-20 fails | `Not Proven`: API-F-001, API-F-002 | |
| AC-003 | Yes | API-20, API-11, API-02 | `Proven` | |
| AC-004 | Yes | API-14, API-21 | `Proven`: rows and sums. The missing remark on the total is counted under AC-002 | |
| AC-005 | Yes | API-14, API-21 | `Proven` | |
| AC-006 | Yes | API-01, API-12, API-14 | `Proven`, from recordings for the real programs | |
| AC-007 | No | API-01, API-11 | `Proven` | |
| AC-008 | No | API-01 | `Proven` | |
| AC-009 | Yes | API-13, API-11, API-20 | `Proven` | |
| AC-010 | No | API-03, API-13 | `Proven` | |
| AC-011 | No | API-22, API-13, API-03 | `Proven` | |
| AC-012 | No | API-01, API-03, API-11 | `Proven` | |
| AC-013 | No | - | `Only The User Can Check` | The criterion is the founder's own confirmation. What he will look at was checked in the packaged app with made-up data (API-20) and is not ready for him before API-F-001 is fixed |
| AC-014 | Yes | API-03, API-21 | `Proven` | |
| AC-015 | Yes | API-21, API-03 | `Proven` | |
| AC-016 | No | API-03 | `Proven` | |
| AC-027 | Yes | API-23, API-14 | `Proven` | |
| AC-028 | No | API-01, API-12 | `Proven` | |
| AC-029 | Yes | API-14, API-03 | `Proven` | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 50% | All criteria but AC-002 | AC-002 fails | The two corrections |
| Changed-boundary execution directness | 90% | 95% | API-14, API-20, API-21 | Negligible | - |
| Cross-boundary integration realism and mock gap | 85% | 93% | Real server, sockets, vault and packaged app | Real programs and paid models only from recordings | Live suites, with approval |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | Data written by the released app; fresh clone | Made-up answers | Same |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | API-02, API-10, API-12, API-21 | Negligible | - |
| User-surface, browser, and desktop-shell confidence | 80% | 70% | API-13, API-20, API-21, API-22 | API-F-001 and API-F-002 are on the main pages | The two corrections |
| Durable regression coverage quality and relevance | 90% | 90% | API-13 and API-14 fail when the rule is broken | No test yet for the two findings | API-15, API-16 |

- Overall post-repository confidence: 86%. Overall final confidence: 84%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `No` (AC-002)
- Any final applicable category below `90%`: `Yes`: requirement proof, user surface
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: only the two findings; beside them the real programs, which need approval

## Broader Validation Decision

- Decision: `Required`; it ran
- Execution mode: `Browser` and `Project Desktop Validation`
- Gap it addressed: the sort by cost, the live Team table, a returning connection, and data a released app really wrote had not been seen in a running app. It closed all of these and brought up both findings
- Browser validation needed: yes; the pages and their connections are the changed surface

## Desktop Application Validation

- Approach: as planned; the packaged app as an isolated instance on my own data folder, filled before by the released app started with that folder
- Web-equivalent behavior: API-20 (pages). Lifecycle: API-20 (update, restart). No Electron main or preload file changed
- Effect on any already-running desktop application: `None`
- Not directly proven: Windows, Linux and Intel packages; the pipeline builds them before tagging

## Persisted-Data Transition Checks

- Approved decision: `Migration Required` (M-1; it only adds)
- Existing data used: eight runs that the released app 1.5.21-beta.3 wrote; made-up shapes 1 to 14 (API-02, API-11)
- Approved transition followed: `Yes`. Completion: API-20 (run records identical, one row per run). Failed first try and retry: API-02, API-11
- Version-specific runtime branch, dual read or write, or fallback observed: `No`
- Residual risk: none material

## Compatibility / Legacy Scope Check

- Backward compatibility in the reviewed scope: `No`. Observed in the implementation: `No`. Coverage only for it: `No`

## Durable Coverage Changed In The Codebase

- Changed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/token-usage/run-usage-notice-and-keys.e2e.test.ts` | `Added` | API-14 | |
| `autobyteus-server-ts/tests/e2e/helpers/collaboration-root-harness.ts` | `Updated` | API-14 | |
| `autobyteus-web/tests/e2e/helpers/token-statistics-seed.mjs` | `Updated` | API-13 | |
| `autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs` | `Updated` | API-13 | |

- Attached for proportional test-code review: `Not Applicable` in this round. Server typecheck and the test catalog's check pass with them; the other suite that uses the changed helper passes

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Not Real | Confidence Limitation |
| --- | --- | --- | --- |
| Anthropic's address | Stand-in inside the test process | No billed call | The answer's form is made up from the documented one |
| Antigravity, Grok and Codex programs | The repository's scripted programs and recordings | No account, no billed call | A newer program could report differently |
| Lost connection | Own proxy that closes and refuses | Repeatable | None material |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/private/tmp/api687` (clone, app, data, scripts), `/tmp/api687-*` | `Yes` | Deleted after the commit | Done |
| Isolated app instance `iso-61117-7d17`, test servers, browsers | `Yes` | Stopped | None runs |
| Other isolated instances and the user's app | `No` | Not touched | - |

For the next round: Antigravity's scripted program begins to count its steps again after a restart, and the server then takes a call for one it already has. A copy that goes on counting is needed for "work on after an update".

## Preliminary Classification

- What API-20 scripted: only the agents' answers. Nothing was held or delayed. This agrees with its Reality Checks row
- API-F-001: `Local Fix`, implementation engineer
- API-F-002: `Design Impact`, Solution Designer. The failure-origin review decides

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-002. Only the user can check: AC-013
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: API-F-001 `Local Fix`, implementation engineer; API-F-002 `Design Impact`, Solution Designer
- Next recipient from `get_handoff_rules`: `/code_reviewer`, focused failure-origin review
- Notes: everything else passed, all open points of the source review that can be tested without the founder included
