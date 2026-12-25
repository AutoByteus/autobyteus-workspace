# API/E2E Execution Coverage Report: token-area-per-provider (autobyteus-687)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record: `api-e2e-revision-record.md`, `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 3; delivery's check before the beta tag failed on the merged code `5aba31aaea` (`evidence/delivery/release-smoke-failure.txt`)
- Prior round reviewed: 2 (API-REV-002, Pass)
- Base merged since the prior round: `Yes`, by delivery; its reruns are in `release-deployment-report.md`. Round 3 tested the merged code
- **Answer to delivery:** the failure is reproduced. The product is right and the tests were outdated. They are corrected in `8e4290d804`, and the whole file passes (54 of 54). No product code changed
- Evidence folders, in `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/done/token-area-per-provider/evidence/`: `api-e2e-round-3` (named R3 below), `api-e2e-round-2` (R2), `api-e2e-round-1` (R1)

## Routing Classification

- Task size: `Large`. Architectural risk: `High`. Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | Round 1: `cbac7983b4` (code `5932b76a2f`), fresh clone, plus the test changes below | macOS 26.6, arm64 | Node 22.23.1, Vitest, two workers | `env -i`; own home and temporary folder; made-up keys and answers |
| ENV-2 | Round 1: same | Same | Built server, `nuxt dev`, Google Chrome | As ENV-1; browser set to German, and a proxy of mine between page and server |
| ENV-4 | Round 2: `5233050c71` (code `200e79806a`), fresh clone | Same | Node 22.23.1, Vitest, two workers; for API-13 a built server, `nuxt dev`, Google Chrome | As ENV-1 |
| ENV-5 | Round 2: same | Same | Packaged app of API-40 (unsigned), isolated instance | Data folder filled before by the released app 1.5.21-beta.3; agents are scripted Antigravity programs; window 1680 × 1000 |
| ENV-6 | Round 3: `94f71da139` (the merged code), fresh clone, with the tests of `8e4290d804` | Same | Node 22.23.1, Vitest; the real Grok 1.0.116 and 2.0.25 and `dsh` 0.3.0-rc.4 | `env -i`; own homes; the models are stand-ins on this computer: no account, no cost |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 to 009 | Server unit, integration | `Reused`: handoff, Checks Run, rows IR-003 (all of `pnpm test:unit`, integration) | - | `Pass` | - | - | On the tree of `7b70bd37af`; after it only tests changed |
| API-02 | AC-003; M-1 | Migration shapes | `Reused`: handoff, same rows | - | `Pass` | - | - | The migration's own test ran again in API-16, four shapes in API-11 |
| API-03 | AC-001 to 016 | Web specs and guards | `Reused`: handoff, row IR-003 (all of the web's Vitest) | - | `Pass` | - | - | On the tested code. Its one red test, `server-setting-descriptions-catalog`, is red on the base too (FU-912-01) |
| API-10 | UC-001 | Server start and stop | Round 1: `pnpm exec vitest run <file> --no-watch --maxWorkers=2`; two files with `RUN_BUSY_STOP_NOW_E2E=1 RUN_NATIVE_STANDALONE_SHUTDOWN_E2E=1` | ENV-1 | `Pass` | R1 `API-10-12-existing-e2e.txt` | "Test Files  2 passed (2)" at the end | Still holds: stopping is not touched. The start with the new column is proven by API-11 and API-20 |
| API-11 | AC-001 to 010 | GraphQL over real storage; start on old data | `pnpm exec vitest run tests/e2e/token-usage <7 files> --no-watch --maxWorkers=2` | ENV-4 | `Pass` | R2 `API-11-12-14-e2e.txt` | "Test Files  21 passed (21)" | |
| API-12 | AC-003, 005, 006, 028 | Usage of real runs, upgrade of old data | Same run | ENV-4 | `Pass` | Same file | "Tests  71 passed (71)" | |
| API-13 | UC-005; AC-002, 009 to 011 | Token Statistics in a browser | `node autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs --skip-server-build --browser-executable <Chrome>` | ENV-4 | `Pass` | R2 `API-13-statistics-probe.txt` | "failures: []"; "remarks:" in English and Chinese | |
| API-14 | UC-001 to 003; AC-001, 002, 004 to 006, 029 | Real server, sockets, Key Vault | `run-usage-notice-and-keys.e2e.test.ts`, in the run of API-11 | ENV-4 | `Pass` | R2 `API-11-12-14-e2e.txt` | "RUN-USAGE-E2E-001" to "003" | Control in round 1: fails when only the calling run is told |
| API-15 | UC-001, 003, 005; AC-002 | Web components and queries | `pnpm test:nuxt components/workspace/usage components/settings/token-usage components/usage graphql/queries services/agentStreaming --run --maxWorkers=2` | ENV-4 | `Pass` | R2 `API-15-16-guards.txt` | "Tests  406 passed (406)" | With the five components as before the fix: 7 fail |
| API-16 | UC-001, 002, 005; AC-002, 004 | Count in fold, figures, migration, storage | `pnpm exec vitest run tests/unit/token-usage tests/app-data-migrations/token-usage-earlier-usage-rows tests/integration/token-usage` | ENV-4 | `Pass` | Same file | "Tests  210 passed (210)" | With the count rule of round 1: 13 fail |
| API-20 | UC-001, 003, 005; AC-002, 003, 009 | Packaged app, update from the release | Work with six agents and two Teams in the released app; quit; start this build on the same data; look at both pages; go on in the earlier Team; restart; sort by Est. cost | ENV-5 | `Pass` | R2 `API-20-24-update-and-new-calls.txt`, `API-20-1` to `API-20-4` | "259K tokens have no price" for the lead, "777K without a price" for the Team; Analytics 2.59M, then 2.85M | Failed in round 1. Earlier usage unchanged ("no difference"); same after a restart; the order is right both ways |
| API-21 | UC-002, 007, 008; AC-004, 005, 014, 015 | Browser, real server, lost connection | Round 1: Team's Token tab open; the other member works; a delegated run works; the connection is cut, both work, it comes back | ENV-2 | `Pass` | R1 `API-21-22-live-team-reconnect-locale.txt`, `API-21-page-reads.txt`, `API-21-1-team-live.png`, `API-21-3-reconnected.png` | "AFTER RECONNECT (0.2 s)" and the PASS lines | Still holds: notices, reads and streams are not touched. In API-20 and 24 an open page got new calls with the new field |
| API-22 | UC-005; AC-011 | Browser set to German | Round 1: Token tab and Token Statistics in English, Statistics in Chinese | ENV-2 | `Pass` | R1 `API-21-22-live-team-reconnect-locale.txt`, `API-22-statistics-en.png`, `API-22-statistics-zh.png` | "PASS Token tab in English: English numbers only" | Still holds: the remarks use the same number function; in Chinese they were seen in API-13 |
| API-23 | AC-027 | Database and outputs | Round 1: search for the made-up key values and for account words | ENV-1 | `Pass` | R1 `API-23-key-scan.txt` | 0 found; the control finds 9 files | Still holds: the new column is a number |
| API-24 | UC-001 to 003, 005; AC-002, 003; DEC-030 | Packaged app | In the released app: one run and one Team member work on a model without a price, then on one with a price. Update; look; go on in each. After the update one more run goes on, on a model that is not in the price list | ENV-5 | `Pass` | R2 `API-20-24-update-and-new-calls.txt`, `API-24-2` to `API-24-6` | "part has no price", without a number, for the run, the member and the Team total, also after new calls; for a run on two models "259K tokens have no price" | The run card, not seen in an app before, in all its forms |
| API-40 | Build inputs | Fresh-start build, macOS ARM64 | Clone; `pnpm install --frozen-lockfile`; hygiene; licensing; `pnpm build:electron:mac -- --arm64` with the release settings; verify steps | ENV-4 | `Pass` | R2 `API-40-fresh-build.txt` | "exit 0", "VERIFIED", "ok: node-pty spawn probe" | First try |
| API-41 | UC-001; REQ-030, AC-028, AC-006 | Real Grok 1.x and 2.x programs, real server | `RUN_GROK_VERSIONS_E2E=1 vitest run tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts --no-watch --maxWorkers=2` | ENV-6 | `Pass` | R3 `API-41-grok-real-versions.txt` | Before: "21 failed, 32 passed". After: "54 passed". "PROBE_NAMED": the numbers Grok itself named | New control "wrong call count": the check for the tag fails when only the count is wrong |
| API-42 | AC-006 | Real `dsh` program, real server | `RUN_DEEPSEEK_HARNESS_SCRIPTED_E2E=1 DEEPSEEK_HARNESS_COMMAND=<dsh> vitest run tests/e2e/runtime/deepseek-runtime/deepseek-harness-scripted-provider.e2e.test.ts` | ENV-6 | `Pass` | R3 `API-42-scripted-deepseek.txt` | "6 passed", before and after; its log line named no usage before | Only the log line was outdated |
| API-43 | AC-006 | Real server, scripted Antigravity program | `RUN_TOKEN_TPS_LIVE_E2E=1 TPS_LIVE_RUNTIMES=antigravity_cli vitest run tests/e2e/runtime/token-usage/token-meter-tps-live.e2e.test.ts` | ENV-6 | `Pass` | R3 `API-43-speed-suite.txt` | Before: 2 failed. After: 2 passed | Its cases for the other runtimes need an account or LM Studio |

**API-40, `Not Tested`:** the step "Verify macOS signing policy", because the build has no signing keys, and the other operating systems. The release pipeline checks both before tagging.

**`Not Tested`: corrected in round 3, but not run**, because they use an account or a paid key: `grok-build-live-runtime`, `claude-prompt-cache-ttl-live`, `deepseek-harness-live`, `codex-login-token-relay-docker`, `autobyteus-native-long-turn-live-built-server` (its case without a gate passes), `autobyteus-native-output-limit-recovery-live`. The typecheck covers them; what they now read was checked in free runs (R3 `other-checks.txt`, API-41). The other live suites of the handoff also need an account or key, or LM Studio, which does not run now (list in the investigation, "Round 3"). No criterion depends on any of them alone.

Rounds 1 and 2 said that every unrun live suite needs the founder's approval. That was wrong for `grok-build-real-versions`, and I had not checked it.

The signed-in Grok 2.x check before a tag uses `releaseTurn`, as the ten controls of API-41 do. It now passes only when the run's call count equals the number that Grok reported. If Grok names no number, it fails; it does not pass on a missing report. Delivery runs it.

## Why The Product Is Right

- REQ-030 and AC-028: a turn total with its number of calls is counted with that number.
- `grok-build-usage.ts` takes only `modelCalls` from Grok's report, and counts nothing when Grok names none.
- For each turn the number that Grok named equals the number of requests the stand-in model got: 5, 3, 9 and 6 calls in the four checked runs of 2.x.
- `docs/modules/token_usage.md` says the same. **`docs/modules/grok_build_runtime.md` does not:** its section on 2.x still says "no call count" and that a long turn can get a higher price step. For delivery's documentation sync.

## Findings

None open.

| Finding | Round 1 | Now |
| --- | --- | --- |
| API-F-001 | An amount for a part of the tokens stood there as if it were the whole | Resolved. The run card, its opened run, the Team table and Run details say how many tokens have no price, or that a part has none (API-15, API-20, API-24) |
| API-F-002 | Tokens without a price were missing from the count | Resolved. Each number on the pages equals the stored records: lead 259,000; Team 777,000; period 2,590,000, after a further call without a price 2,849,000 (API-16, API-20) |

One observation, no finding: a row of Detailed usage says "part has no price" without a number, although its number is known. That is the approved text for a row (UI design A-5; design spec, step 7); the number stands in the line above.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-14, API-01, API-03 | `Proven` | |
| AC-002 | Yes | API-20, API-24, API-15, API-16, API-13, API-14 | `Proven` | |
| AC-003 | Yes | API-20, API-24, API-11, API-02 | `Proven` | |
| AC-004 | Yes | API-14, API-21, API-20 | `Proven` | |
| AC-005 | Yes | API-14, API-21 | `Proven` | |
| AC-006 | Yes | API-01, API-12, API-14, API-41, API-42 | `Proven`; the real Grok and `dsh` programs ran, the others from recordings | |
| AC-007 | No | API-01, API-11 | `Proven` | |
| AC-008 | No | API-01 | `Proven` | |
| AC-009 | Yes | API-13, API-11, API-20 | `Proven` | |
| AC-010 | No | API-03, API-13 | `Proven` | |
| AC-011 | No | API-22, API-13, API-03 | `Proven` | |
| AC-012 | No | API-01, API-03, API-11 | `Proven` | |
| AC-013 | No | - | `Only The User Can Check` | The criterion is the founder's own confirmation. What he will look at was checked in the packaged app with made-up data (API-20, API-24) and is ready for him |
| AC-014 | Yes | API-03, API-21 | `Proven` | |
| AC-015 | Yes | API-21, API-03 | `Proven` | |
| AC-016 | No | API-03 | `Proven` | |
| AC-027 | Yes | API-23, API-14 | `Proven` | |
| AC-028 | No | API-01, API-12, API-41 | `Proven`: the count with the real Grok 2.x, the price step in unit tests | |
| AC-029 | Yes | API-14, API-03 | `Proven` | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 96% | Every criterion but AC-013, which is the founder's | Negligible | - |
| Changed-boundary execution directness | 91% | 96% | API-14, API-16, API-20, API-24 | Negligible | - |
| Cross-boundary integration realism and mock gap | 88% | 95% | Real server, sockets, vault and packaged app; the real Grok and `dsh` programs | Claude, Codex and paid models only from recordings, and from delivery's smoke check | Live suites, with approval |
| Environment, configuration, identity, and fixture fidelity | 88% | 95% | Data written by the released app; fresh clone | Made-up answers | Same |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 95% | API-02, API-10, API-11, API-21, restart in API-20 | Negligible | - |
| User-surface, browser, and desktop-shell confidence | 88% | 96% | API-13, API-20 to API-24 | Negligible | - |
| Durable regression coverage quality and relevance | 96% | 94% | API-13 to API-16 and API-41 fail when their rule is broken | Six corrected live suites did not run | Run each when its account is used anyway |

- Overall post-repository confidence: 90%. Overall final confidence: 95%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the real Claude and Codex could report usage in another form than their recordings; six corrected live suites did not run

## Broader Validation Decision

- Decision: `Required`; it ran
- Execution mode: `Browser` and `Project Desktop Validation`
- Gap it addressed: both findings had come from data a released app really wrote, and the corrected run card had been seen in component tests only. Both are now seen in the packaged app
- Browser validation needed: yes; the pages are the changed surface

## Desktop Application Validation

- Approach: as planned; the packaged app as an isolated instance on my own data folder, filled before by the released app started with that folder
- Web-equivalent behavior: API-20, API-24 (pages). Lifecycle: API-20 (update, restart). No Electron main or preload file changed
- Effect on any already-running desktop application: `None`
- Not directly proven: Windows, Linux and Intel packages; the pipeline builds them before tagging

## Persisted-Data Transition Checks

- Approved decision: `Migration Required` (M-1; it only adds)
- Existing data used: ten agent runs that the released app 1.5.21-beta.3 wrote, with a price, without one and with both; made-up shapes 1 to 14 (API-02, API-11), a price missing only in part among them
- Approved transition followed: `Yes`. Completion: API-20 (run records identical, one row per run). Failed first try and retry: API-02, API-11
- Version-specific runtime branch, dual read or write, or fallback observed: `No`
- Residual risk: none material. Data folders opened by an earlier build of this branch must be made again; no release has it

## Compatibility / Legacy Scope Check

- Backward compatibility in the reviewed scope: `No`. Observed in the implementation: `No`. Coverage only for it: `No`

## Durable Coverage Changed In The Codebase

- Changed in round 1: the first four rows; reviewed since (delivery merged them). Changed by me in round 2: `No`. **Changed in round 3 and not reviewed yet: the rows after them**, all in `8e4290d804`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/token-usage/run-usage-notice-and-keys.e2e.test.ts` | `Added` | API-14 | |
| `autobyteus-server-ts/tests/e2e/helpers/collaboration-root-harness.ts` | `Updated` | API-14 | |
| `autobyteus-web/tests/e2e/helpers/token-statistics-seed.mjs` | `Updated`; the engineer changed it again in `200e79806a` | API-13 | |
| `autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs` | `Updated`; the engineer changed it again in `200e79806a` | API-13 | |
| `autobyteus-server-ts/tests/e2e/helpers/grok-release-turn.ts` | `Updated`: the count must equal Grok's own number | API-41 | |
| `autobyteus-server-ts/tests/e2e/helpers/grok-provider-turns.ts` | `Updated`: calls are counted on both lines | API-41 | |
| `autobyteus-server-ts/tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` | `Updated`: same; control "wrong call count" added | API-41 | |
| `autobyteus-server-ts/tests/e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` | `Updated`: the count equals the sum of Grok's numbers | Not run | |
| `autobyteus-server-ts/tests/e2e/runtime/token-usage/token-meter-tps-live.e2e.test.ts` | `Updated`: reads each report from the server's record | API-43 | |
| `autobyteus-server-ts/tests/e2e/runtime/deepseek-runtime/deepseek-harness-scripted-provider.e2e.test.ts` | `Updated`: same, in its log line | API-42 | |
| `autobyteus-server-ts/tests/e2e/runtime/deepseek-runtime/deepseek-harness-live.e2e.test.ts` | `Updated`: same | Not run | |
| `autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-prompt-cache-ttl-live.e2e.test.ts` | `Updated`: same | Not run | |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts` | `Updated`: same | Not run | |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | `Updated`: the turn comes from the member's own stream | One case ran | |
| `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts` | `Updated`: prompt size from the run's summary, evidence only | Not run | |

- Attached for proportional test-code review: `Yes`, `8e4290d804`

## Proposed Change To `TESTING.md` (Needs The Founder's Agreement; Not Made)

A row for the table "The change affects… / Prove it with…":

> | What a runtime reports as usage, how calls and tokens are counted, or what the usage event (`TOKEN_USAGE_UPDATED`) carries | Search all tests, gated files included, for readers of the event and of the call count. Before the merge, run every gated suite among them that needs no account: always `grok-build-real-versions.e2e.test.ts` (the real Grok 1.x and 2.x with a local model, about 6 minutes). A suite counts as "needs approval" only when its header names an account or a paid key: decide it for each file, and name the reason |

Why this place: whoever changes the counting reads this table before the merge; the release guide is read after it. For `RELEASE.md` only delivery's own proposal is needed (the sentence "without inventing a model call count").

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Not Real | Confidence Limitation |
| --- | --- | --- | --- |
| Anthropic's address | Stand-in inside the test process | No billed call | The answer's form is made up from the documented one |
| Antigravity and Codex programs | The repository's scripted programs and recordings | No account, no billed call | A newer program could report differently |
| The models behind the real Grok and `dsh` programs | Stand-ins on this computer (API-41, API-42) | Same | The programs and their reports are real; the token numbers are made up |
| Lost connection | Own proxy that closes and refuses | Repeatable | None material |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/private/tmp/api687` (clone, app, data, scripts); round 3: `/private/tmp/api687r3` | `Yes` | Deleted after the commit | Done |
| My isolated app instances, test servers, browsers | `Yes` | Stopped | None runs |
| Other isolated instances and the user's app | `No` | Not touched | - |

For API-20 and API-24 the scripted Antigravity program was a copy whose step numbers go on after a restart, as the real one's do. The original counts from the start again, and the server then takes a call for one it already has.

## Preliminary Classification

- `N/A`: no failing case

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: `None`. Only the user can check: AC-013
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`. For the release failure that began this round: `Local Fix` in API/E2E's own tests, corrected
- Next recipient from `get_handoff_rules`: `/code_reviewer`, proportional test-code review
- Notes: delivery waits for this result: it merges the test fix, runs its checks before the tag again, the signed-in Grok check included, and makes the beta
