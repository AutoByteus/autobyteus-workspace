# API/E2E Execution Coverage Report — Round A

## Round

- Coverage investigation: `tickets/in-progress/followups-685/api-e2e-coverage-investigation.md` (summarized below).
- API/E2E revision record and current revision ID: `tickets/in-progress/followups-685/api-e2e-revision-record.md`, `API-REV-A1`
- Test progress log: `tickets/in-progress/followups-685/api-e2e-test-progress.md`
- Round and trigger: Round A, round 1; IR-A1 (head `5b0a723b0d`, test commit `2d3a437925`), direct from implementation.
- Prior round reviewed: none.
- Deviations from the plan:
  - A copy of the scripted CLI under `/tmp` made every AGY call fail (two runs: `delegate_task` never completed).
  - The same copy beside the original in `tests/fixtures/` ran normally, so the failure was the copy's location, not the
    branch. The copy was a temporary untracked file, removed after each run; the tracked fixture was never edited.
  - My first RC run used a wrong receipt variable and was stopped after a minute; its orphaned load sampler was stopped too.
- Evidence folder: `tickets/in-progress/followups-685/evidence/api-e2e/`
- Isolation: every run under `env -i` with an allowlist (PATH, a fresh HOME, TMPDIR, USER and the gate variables). The two
  server files' own guard refuses `~/.autobyteus`.
- Shared worktree: the implementer's Round B run (`tests/e2e/projects/ad-hoc-task-delegation`) was running in this
  worktree at the same time; I left it alone.

## Coverage Investigation (Round A)

| Item | Change under test | How I check it independently |
| --- | --- | --- |
| A-1 (REQ-A1) | `languageDetector.spec.ts`: the Monaco import's hook gets 120 s | run under the machine's load and at a lower load |
| A-2 (REQ-A2) | RC-50: no spacing (ties forced); the expected order computed from the product's rule in the test (newest `createdAt`, then message ID), not by calling the product | read the oracle; the RC file's receipt counts the ties |
| A-3 (REQ-A3) | RC-35 sets up its own run; RC-31 records its run early; RC-37 names its precondition; RC-12 wakes the coordinator and asserts its premise | the whole RC file once, with the load sampled |
| A-4 (REQ-A4) | PRS-01 waits for the `assistant` `CALLED:` trace | PRS without and with 677's 600 ms CLI delay (my own copy of the edit); the base's test file with the same delay |
| AC-A5 | no product code | the diff from the base |

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not required` by policy

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `5b0a723b0d` (the worktree's server `dist/` built at 06:12, after the base; Round A changes no product code) | macOS arm64, Node 22 | vitest; the two-server files with the scripted AGY CLI (`RUN_AGY_FAILURE_E2E=1`) | `env -i`, HOME fresh; the machine's own load (no burners) |

## Cases

| Case ID | Criteria | Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-A1 | web spec | `vitest --run utils/highlighting/__tests__/languageDetector.spec.ts` at 07:55 (load 222/322/341) and 08:14 (load 54/52/122) | ENV-1 | Pass | `API-001-a1/*` | `Tests 38 passed (38)` both; durations 9.7 s and 3.7 s | at 07:55 the import finished inside 10 s (warm cache), so my runs do not themselves show the old timeout; the implementation's IMP-A1-01 shows the base's "Hook timed out in 10000ms" at load 274–322 |
| API-002 | AC-A4 | two-server E2E | `peer-runtime-switch-two-server.e2e.test.ts`: (a) plain CLI; (b) a delayed CLI copy beside the original (the CALL_TOOL answer 600 ms after the call for the two PRS replies; `delay-edit.diff`); (c) the base's test file with the same delayed CLI | ENV-1 | Pass | `API-002-a4/*` | (a) `2 passed`, PRS-01 2779 ms; (b) `2 passed`, PRS-01 3320 ms (the delay applied); (c) base PRS-01 `the Antigravity agent answered: expected false to be true` at `:359`, PRS-02 passes | (b) first from `/tmp`: both failed at `delegate_task` (the copy's location; `a4-delayed*.txt`) |
| API-003 | AC-A2, AC-A3 | two-server E2E | the whole `remote-delegation-two-server.e2e.test.ts`, `REMOTE_E2E_EVIDENCE_DIR` set | ENV-1 | Pass | `API-003-rc/rc-file-summary.txt`, `remote-two-server-receipt.json`, `rc-load-samples.txt` | `Tests 62 passed (62)` in 743.6 s; RC-50 `"ownLog": 59, "ownLogTies": 46, "mateRowTies": 36`, pages 50 + 9; RC-12 `teamLiveAtStart` and `teamLiveAtBusy` both live; RC-31, RC-35, RC-37 recorded | the 1-minute load fell from 82 to 18 during the run (other work ended): a moderate-load confirmation; the implementation's four runs (165–485) cover heavy load, with RC-57, RC-33 and RC-60 classified as FU-A1, FU-A3 and FU-A4 |
| API-004 | AC-A5 | diff | `git diff --stat b835c56f5c..5b0a723b0d -- ':!tickets'` | — | Pass | (this row) | 3 files: the two two-server test files and `languageDetector.spec.ts` | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-A1 | Yes | API-001, IMP-A1-01/02 | Proven | the hook's own 120 s timeout; passes under load and quiet |
| AC-A2 | Yes | API-003 (46 and 36 ties), the code | Proven | the oracle is the test's own statement of the rule |
| AC-A3 | Yes | API-003, IMP-A3 runs | Proven | 62/62 here; the remaining heavy-load failures are classified with follow-ups |
| AC-A4 | Yes | API-002 | Proven | 677's reproduction is red on the base and green on the branch |
| AC-A5 | Yes | API-004 | Proven | |

## Confidence

- Result: **Pass**. Confidence: **95%**.
- What lowers confidence:
  - my runs were at moderate load. Heavy load rests on the implementation's runs, where three cases still fail and are
    followed up (FU-A1, FU-A3, FU-A4);
  - my A-1 runs did not hit the old 10 s limit.

---

# API/E2E Execution Coverage Report — Round B

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`, section "Round B".
- Revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-B1`.
- Test progress log: `api-e2e-test-progress.md`.
- Round and trigger: Round B, round 1; IR-B1 (head `5ea653f641`, code `e470f42603`), direct from implementation.
- Prior round reviewed: Round A (API-REV-A1, Pass), not affected by Round B.
- Where I ran: my own `git clone --no-local` of `5ea653f641` at `/tmp/api685/clone-b`. The shared worktree holds the
  implementer's uncommitted Round C web work. Steps: frozen install, `prepare:source`, `build`, `test:integration:prepare`.
- Isolation: every run under `env -i` with an allowlist (PATH, a fresh HOME, TMPDIR, USER, the gates, and the vault for
  the live runs).
- Durable test change by me: in `collaboration-contract-stories.e2e.test.ts`, §5.3's `sees` now reads the named receiver's
  conversation (see API-B02). It is committed with this report.
- Deviations: none. The fake-key and no-key controls are my additions; they cost no tokens, because authentication fails
  first.

## Routing Classification

- Task size: `Medium`. Architectural risk: `Low`. Input route: `Direct`. Successful-output route: `Delivery`.
- Proportional test-code review decision: `Not required` by policy. My change is test-only: a receiver-specific
  assertion, proven red/green below.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-B1 | `5ea653f641` (my clone; server built 09:36) | macOS arm64, Node 22 | vitest; in-process Studio server; scripted AGY CLI (`RUN_AGY_FAILURE_E2E=1`) | `env -i`; machine load 18–92 during the 26-minute run |
| ENV-B2 | the same | the same | Claude Code 2.1.332 (`path-claude`) and the SDK-bundled CLI; haiku | `RUN_CLAUDE_E2E=1`, `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` or a control vault I made under `/tmp/api685` |

## Cases

| Case ID | Criteria | Command Or Steps | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| API-B01 | AC-B1, AC-B3, AC-B4 | the five files: `project-change-feed`, `owner-scoped-member-file-changes`, `collaboration-contract-stories`, `ad-hoc-task-delegation`, `task-existing-copy-assignment` | Pass | `API-B01-org-journeys/` | `Test Files 5 passed (5)`, `Tests 22 passed / 2 skipped (24)`; every Org root, `EXC-E2E-003`, `§5.3` (11 s) and "Agent Org root" ✓ | 09:38–10:03; the 2 skips are the file's own, as before |
| API-B02 | AC-B4 | §5.3 (`-t "§5.3"`): (a) with my receiver check; (b) NC-1, O2's header checked on `qa`; (c) NC-2, O2 sends nothing, on the **old** check; (d) NC-2 on the **new** check; (e) NC-3, O5 expects `{ kind: "agent_org" }` | Pass | `API-B02-section-5-3/` (each run and its diff) | (a) ✓; (b) `qa_8e9f sees: … expected false`; (c) **✓, the old check passes with nothing sent**; (d) `dev_lead_4c3d sees: … expected false`; (e) `expected { kind: 'agent' } to deeply equal { kind: 'agent_org' }` | every control was reverted and `cmp`-checked; the implementer's own control was O8 |
| API-B03 | AC-B3 | the fix reverted in my clone (`fix-reverted-for-red.diff`): `ad-hoc-task-delegation` and `tests/unit/projects/ad-hoc-tasks.test.ts`; restored: the unit spec again | Pass | `API-B03-org-delete/` | red: "Agent Org root" `Error: Timed out waiting for own ad-hoc Tasks deleted` (the Agent and Team roots ✓); unit `2 failed`; green: unit `13 passed`, journey ✓ in API-B01 | the journey runs the in-process server from `src`, so no rebuild was needed |
| API-B04 | AC-B2 | the three live suites: (a) vault + gate; (b) gate without a vault; (c) vault without the gate; (d) gate + a vault with a fake Anthropic key; (e) gate + a vault without the Anthropic key | Pass | `API-B04-live-claude/` | (a) `22 passed` (9 + 8 + 5; both CLIs); (b), (c) `1 passed / 21 skipped` (the 1 is the fake-client test); (d) `21 failed`; (e) `21 failed`, `CLAUDE_RUNTIME_API_KEY_UNAVAILABLE` and "No Claude runtime model…" | (a) took 2.5 min; see "Proof that `~/.claude` is not used" below |
| API-B05 | regression | the whole server unit suite (`test:unit`'s paths); `pnpm -C autobyteus-server-ts typecheck` | Pass | `API-B05-unit-typecheck/` | `Test Files 1126 passed / 5 skipped`, `Tests 9382 passed / 9 skipped`; typecheck `production errors: 0; test-file errors: 969 … (baseline 969)`, `PASS` | the typecheck includes my test change |
| API-B06 | AC-B5 | `git diff --stat b835c56f5c..5ea653f641 -- ':!tickets'`, excluding test paths | Pass | (this row) | only `agent-org-run-service.ts` (+ `typecheck-baseline.json`, 41 → 39 for the factory suite) | |

### Proof that `~/.claude` is not used (API-B04)

- **Where the CLIs wrote.** I sampled the suites' throwaway config folders every 2 s
  (`b2-live-throwaway-config-listing.txt`). They hold each test's `projects/-private-tmp-api685-tmp-…` session folder,
  `sessions/<pid>.json`, `.claude.json` and `.last-cleanup`: the suites' CLIs used the throwaway config.
- **`~/.claude/projects`.** No folder was added in any run (`home-claude-check.txt`).
- **Other changes in `~/.claude`.** Its only changed entries were `sessions/{14717,49740,85559}.json` and `.last-cleanup`.
  The three PIDs are the team's long-running Claude agents (cwd = the superrepo, started before the run).
- **The key.** The suites pass with the vault's key and fail with a fake one, the only difference between the runs. So the
  key in use is the vault's.
- **No fallback.** Without an Anthropic key they fail; they never pass on the user's sign-in. A direct CLI call on a
  throwaway home says "Invalid API key" with the fake key and "Not logged in" with none (`cli-direct-key-check.txt`).

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-B1 | Yes | API-B01; the trace notes (causes written down for §5.3, the ad-hoc journey and EXC-E2E-003) | Proven | each changed expectation cites its CM section (read in the diff) |
| AC-B2 | Yes | API-B04 | Proven | all three suites run and pass, none retired; the user's `~/.claude` is not used; they skip without the gate or without a vault |
| AC-B3 | Yes | API-B01, API-B03 | Proven | the journey is red without the fix and green with it, unchanged; the unit spec likewise |
| AC-B4 | Yes | API-B01, API-B02; the trace notes' map | Proven | with my fix, O2's and O7's receiver headers are proven too; S and U still compare with the model (`compareModel` defaults to true; both passed in API-B01) |
| AC-B5 | Yes | API-B06 | Proven | |

## Observations (not failures)

- **OBS-B1 (follow-up candidate).** With a vault that lacks `provider.anthropic.api-key`, the three live suites **fail**
  (21 failed: `CLAUDE_RUNTIME_API_KEY_UNAVAILABLE`, "No Claude runtime model was returned…").
  - TESTING.md § Test vault says a missing key "is reported as a skip with its reason (`missing capability …`)".
  - This is safe, because it is never a pass, and outside AC-B2. But it differs from the convention the other live suites
    follow (`live-provider-test.ts`).
  - Suggestion: gate on the capability as well, through the test-vault helper.

## Lessons For The Project Documents (PM rule: not edited; for the Solution Designer to put to the founder)

- **TESTING.md, assertions.** A "the receiver saw it" check must read **the named receiver's** conversation (or the run
  the message targeted), not search every agent. A story that sends the same header twice passes the second check on the
  first message. NC-2 shows the old check passing with nothing sent.

## Confidence

- Result: **Pass**. Confidence: **95%**.
- What lowers confidence:
  - B-3's Team-unit case (an `agent_team` unit's Tasks) is proven by the unit spec with the real task service; no E2E
    journey deletes an Org whose Team unit delegated.
  - The live suites ran once on haiku.

---

# API/E2E Execution Coverage Report — Round C

## Round

- Trigger: IR-C1, head `700ed967d8` (code `1e65bd1989`), direct. Revision `API-REV-C1`. Prior rounds A and B are unaffected.
- Evidence decision: DEC-C2 (Solution Designer, `dcc2d33854`).
  - AC-C1: the deterministic specs plus MSP-105 at load ≤ 40. The "about 100" clause is not run, under the PM's load rule.
  - AC-C3: the implementer's IMP-C3-05 (load 166–335, before the rule) plus my quiet run.
- Where I ran: my own clone of `700ed967d8` (`/tmp/api685/clone-c`). Frozen install, server `build`, `build:mobile-web`.
- How I ran: under `env -i` with an allowlist. Every heavy run started at 1-minute load ≤ 40 (the start load is in each
  `.time` file), one at a time, vitest with `--maxWorkers=2`, one browser probe at a time.
- Durable test changes by me: none.
- Temporary harness edit: one line in `mobile-shell-probe.mjs`, which dumps the phone wire's log for AC-C4
  (`temporary-wire-log-dump.diff`). It was reverted and `cmp`-checked.

## Routing

- Small–Medium / Low, direct. Output: Delivery. Test-code review: not required.

## Cases

| Case ID | Criteria | Command Or Steps | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- |
| API-C01 | AC-C1, AC-C3 (specs), AC-C4 (spec) | the 7 spec files (`teamRunOpenCoordinator`, `workspaceNavigationService`, `delegatedRunsStore`, `runHistorySelectionActions`, `runHistoryStore`, `projectTaskStore`, `stop-generation-wire`) on the branch; then with the 7 product/fixture files at `1e65bd1989^` (the new error module kept) | Pass | `API-C01-specs/` | green `148 passed`; red `13 failed`: C-1's 9 (both race points, desktop, mobile, at start, rejected inspection, Team-only link, delegated runs, the sync), C-3's 3, C-4's 1 |
| API-C02 | regression | web `vitest run --maxWorkers=2` (NUXT_TEST); `pnpm typecheck`; `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | Pass | `API-C02-web-suite/` | `836 passed (836)`, `6515 passed / 2 skipped`; typecheck `85 … (baseline 85)`, `PASS`; audit "zero unresolved findings" |
| API-C03 | AC-C2 | the whole nodes probe (`remote-nodes-page-probe.mjs`) | Pass | `API-C03-add-node-form/` (16 pictures, `NP-C2-facts.json`) | `NP-C2 Pass` and 15/15 cases; **my look at the pictures:** at 800 px with Extra Large, en and zh-CN, the address and name inputs are full width and readable, then the switch and Add node on one line (before, IMP-C2-01: slivers); at 2560 px one line; first one-line width 1420 px (48.25rem, form 1015 px) in both languages, placeholders whole |
| API-C04 | AC-C3 | the projects probe, `--skip-server-build`, started at load 37 | Pass | `API-C04-projects-probe/` | 17/17; PT-E2E-008 `backgroundTaskReadsInWindow: 0`, prior rows retained |
| API-C05 | AC-C4 (unchanged counts) | the whole desktop stop probe, twice; SGD-06 alone three times | Pass | `API-C05-stop-probe/` | run 2 `result Pass`, 8/8; run 1 7/8, with SGD-06 (b) failing (see the classification below); SGD-06 alone 3/3 |
| API-C06 | AC-C1, AC-C4 | the phone probe `--cases=MSP-105,MSP-82`; then MSP-82 again with the temporary wire-log dump | Pass | `API-C06-phone/` | both pass; the MSP-82 log: 338 entries, **160 `ROOT_EXECUTION_EVENT`** on `/ws/agent-org/…`, each only `{at, dir, link, url, type, eventKind}` (`agent_presentation`), no content; MSP-82's Stop and message counts pass |

### SGD-06 in the first desktop run: classified as a probe timing race, not Round C

- **What happened.** In (b), the Stop is lost on the way. The button showed "Stopping…" at 45 ms and "Stop generation"
  again at 263 ms, after the rebind.
- **Why it failed.** The probe reads `duringLoss` once, at a fixed 300 ms, and expects "Stopping…". The reconnect simply
  finished before the sample.
- **The product was right.** Its sequence was the required one: Stopping, then Stop offered again, then the next Stop
  `accepted`.
- **Not C-4.** C-4 changes only what the wire log keeps. The desktop agent and Team sockets carry no
  `ROOT_EXECUTION_EVENT` (0 in 449 entries), and (b) reads only the button and the `DROPPED` entry.
- **Reruns.** SGD-06 passed 3/3 alone, and the whole probe passed 8/8 on the next run.
- This is a follow-up candidate (OBS-C1): sample `duringLoss` from the button history.

## Acceptance-Criteria Proof

| AC | Proven By | Result | Notes |
| --- | --- | --- | --- |
| AC-C1 | API-C01 (9 red/green), API-C06 MSP-105 | Proven per DEC-C2 | **"about 100" load clause: Not run** (the PM's machine-load rule; DEC-C2). Load only made the race likely; the specs drive the same path at both race points. Remaining risk: low |
| AC-C2 | API-C03 | Proven | smallest window and largest Display size, en and zh-CN, before and after; wide one line |
| AC-C3 | API-C01 (3 red/green), API-C04; IMP-C3-05 (accepted) | Proven | the original under-load trigger: not reproduced (the implementer's record; 0 background reads here too) |
| AC-C4 | API-C06 (the log), API-C01 (spec), API-C05 and MSP-82 (counts) | Proven | |

## Observations

- **OBS-C1 (follow-up candidate):** the desktop stop probe's SGD-05/06 (b) samples the button once at 300 ms. A reconnect
  faster than that fails the case even though the product's sequence was right. Sample from the recorded button history
  instead.

## Confidence

- **Pass, 95%.**
- What lowers it:
  - the AC-C1 load clause was not run (DEC-C2);
  - the SGD-06 flake.

---

# API/E2E Execution Coverage Report — Round D1

## Round

- Trigger: IR-D1, head `3fabaf9827` (code `da270178b0`), direct. Revision `API-REV-D1`.
- Where I ran: a fresh clone of `3fabaf9827` (`/tmp/api685/fresh-d1`): the fresh-start build, then the server build,
  `build:mobile-web` and `test:integration:prepare` in the same clone.
- How I ran: under `env -i`, with every heavy run started at load ≤ 40, one at a time, `--maxWorkers=2`.
- **Durable test change by me:** one case in `autobyteus-web/components/workspace/agent/__tests__/AgentConversationFeed.spec.ts`.
  It renders a browse page's background-task notice and its "New task" notice with the real `SystemTaskNotificationSegment`.
  - Check: their labels are "New task" and "Background tasks finished".
  - Red/green: green on D1; red without the feed change (`TypeError … 'phase'`: the old feed draws the notice as a compaction row).
- **Correction to Round B.** `autobyteus-server-ts/typecheck-baseline.json` (Round B) is a fresh-start build input, and my
  Round B check missed it. This fresh-start build of `3fabaf9827` contains it and passes.

## Cases

| Case ID | Criteria | Command Or Steps | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- |
| API-D01 | build (TESTING.md fresh-start) | `git clone --no-local`, checkout `3fabaf9827`, `pnpm install --frozen-lockfile`, then `build:electron:mac -- --arm64` with the job's variables; then "Verify bundled Prisma ARM64" and "Verify packaged terminal runtime ARM64" (with the Electron `--spawn-probe`) | Pass | `API-D01-fresh-start/` | `build exit 0` (13:35–13:44, start load 39); `schema-engine-darwin-arm64 ok`, `libquery_engine-darwin-arm64 ok`; `resources ok`, `app ok`, `ok: node-pty spawn probe`. Signing and notarization: not tested (they need the runner) |
| API-D02 | AC-D1 specs | the server unit and GraphQL e2e files, and the web presentation and feed specs; then the same with the 7 D1 product files at `700ed967d8`; my new feed case green and red | Pass | `API-D02-specs/` | green: server 23, web 26; red: server 8 failed (the e2e file's query names the new type, so its cases fail), web 2 failed; my case 1 ✓, then `TypeError … 'phase'` without the feed change |
| API-D03 | AC-D1 rendered | the phone probe `--cases=MSP-102,MSP-685-1`; then MSP-685-1 with only the 4 web files at `700ed967d8` (server kept, phone bundle rebuilt) | Pass | `API-D03-probe/` (pictures green and `red-…`) | green: both pass. **My look:** desktop en "New task" and zh-CN "新任务" as the first row, the packet body, then the agent's "OK"; phone 390 px the same. Red: `MSP-685-1 Fail` on the desktop en, zh-CN and phone checks, while the API check held; the red phone page starts at the first filler message, with no notice and no first "OK" |
| API-D04 | regression | server `typecheck`; web `typecheck`; `codegen:check`; guards; the whole server unit suite; web `vitest run --maxWorkers=2` | Pass | `API-D04-suites/` | both `PASS` at baseline (969, 85); "generated/graphql.ts is current"; audit zero findings; server `9406 passed / 9 skipped`; web `836 files, 6520 passed` (with my case) |

## Acceptance-Criteria Proof

| AC | Proven By | Result | Notes |
| --- | --- | --- | --- |
| AC-D1 | API-D02, API-D03; the background-task notice by the server projection spec and my feed case | Proven | a synthetic delegated run past 100 events shows "New task" as its own row on its first page, on desktop (en, zh-CN) and phone. A real background-task notice was not produced in a run: that needs a live Claude background task |

## Confidence

- **Pass, 95%.**
- What lowers it: the background-task notice is proven at component level, not in a rendered run.
