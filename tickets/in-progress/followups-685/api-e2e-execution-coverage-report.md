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

---

# API/E2E Execution Coverage Report — Round D2

## Round

- Trigger: IR-D2, head `863bc94abd`, direct. Revision `API-REV-D2`.
- Where I ran: my clone of `863bc94abd` (`/tmp/api685/clone-d2`): frozen install, server build, `build:mobile-web`,
  `test:integration:prepare`.
- How I ran: under `env -i`, with every heavy run started at load ≤ 40, one at a time, `--maxWorkers=2`.
- **Durable test change by me:** the probe case **MSP-685-3** (`autobyteus-web/tests/e2e/mobile-person-avatar-cases.mjs`,
  plus its line in `mobile-shell-probe.mjs`). It covers the handoff's two "Still Required" items. Its red/green is in
  API-E02.
- Temporary diagnostic, removed: one run of MSP-685-3 recorded the first frames of beta's `/ws/agent` stream and of alpha's
  `/ws/peer-run` stream (OBS-D2-1).

## Cases

| Case ID | Criteria | Command Or Steps | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- |
| API-E01 | AC-D2 specs | `UserMessage.spec`, `AgentEventMonitor.messageSender.spec`, `AgentConversationFeed.spec` on the branch; then with `UserMessage.vue`, `AgentConversationFeed.vue`, `AgentEventMonitor.vue` and `EventMonitorLatestRow.vue` at `9703e726de` | Pass | `API-E01-specs/` | green `35 passed`; red `6 failed` (the three D2 messageSender cases and the three peer-run `UserMessage` cases) |
| API-E02 | AC-D2 rendered | the phone probe `--cases=MSP-124,MSP-685-2,MSP-685-3` (run 3); then MSP-685-2 and MSP-685-3 with D2 undone and the phone bundle rebuilt; restored and rebuilt | Pass | `API-E02-probe/` | run 3: all three pass. Red: MSP-685-2 fails on the phone and desktop, live and reload; MSP-685-3 fails on the Team member (live, reload) and the queued rows. **My look:** desktop reloaded, alpha's rows with the amber picture and beta's with the icon; phone Team member "You" with the picture and "Owner of node beta-node" with the icon; phone queued, "You", picture, "Queued", and "Owner of node beta-node", icon, "Queued" |
| API-E03 | AC-D2 RC-35 | the whole `remote-delegation-two-server.e2e.test.ts` (RC-35 alone fails at setup: "Remote collaboration is turned off", an earlier case turns it on) | Pass | `API-E03-rc35/` | `62 passed (62)`; RC-35 ✓; no server file changed in D2 |
| API-E04 | regression | web `typecheck`, guards and audit, `vitest run --maxWorkers=2` | Pass | `API-E04-web-suite/` | typecheck `85 (baseline 85)` PASS; audit zero; `836 files, 6525 passed / 2 skipped` |

### How MSP-685-3 got to its final form (runs 1–3)

- **Run 1.** The Team member and the live queued rows passed. After a Stop and a reload, both queued messages were gone.
  - Cause: a Stop of the scripted AGY run ends it, and ending a run cancels undispatched input
    (`agent_execution.md` § Root Shutdown Fence and the termination rule).
  - So the expectation was wrong; the Stop is now only cleanup.
- **Run 2.** It reloaded while the turn was still held, and the queued rows were still missing. The diagnostic run found
  the cause, OBS-D2-1 below.
- **Run 3.** The rows after a reload are recorded, not asserted. Every row that is shown must keep its writer.

## OBS-D2-1 (follow-up candidate, outside D2's web-only scope): a peer run's queued messages disappear on a reload

- **Where.** Alpha's `/ws/peer-run` snapshot of beta's run has no `input_state` (`"input_state": "absent"`). Beta's own
  `/ws/agent` snapshot of the same run, taken at the same moment, lists the held entry and both queued entries. The queued
  entry from alpha carries `sender_peer_node: "alpha-node"` (`OBS-D2-1-snapshot-frames.json`).
- **What the user sees.** A window that opens or reloads a peer run while messages are queued there shows no queued rows
  until they are forwarded (`run2-MSP-685-3-queued-reloaded.png`: Running, the held turn, and no queued rows). Live, the
  rows show correctly.
- **Scope.** D2's design asks for step 1 live, and the server relay is outside D2's change scope. So it does not fail AC-D2.

## Other notes

- **Existing 677 content, unchanged by D2, for the designer (the implementer's note).** Alpha's own rows on a peer run
  show beta's stored prefix "From the owner of node "alpha-node": …" under "You". It is visible in the pictures.

## Acceptance-Criteria Proof

| AC | Proven By | Result | Notes |
| --- | --- | --- | --- |
| AC-D2 | API-E01, API-E02, API-E03; 677's label specs green in the whole suite (API-E04) | Proven | standalone and Team member peer runs, live and reload, desktop and phone; queued live on the phone |

## Confidence

- **Pass, 95%.**
- What lowers it:
  - the queued step after a reload is not shown at all (OBS-D2-1, outside D2);
  - the Team member and queued steps were rendered on the phone only, though the desktop uses the same
    `AgentEventMonitor` rule as MSP-685-2.

---

# API/E2E Execution Coverage Report — Round E (E-1…E-9)

## Round

- Triggers:
  - IR-E1, `71851cea6e`;
  - E-7/E-8, `960a28f887` (SR-012);
  - E-9, `c4fbff6be3` (SR-014; IR-E3).
- Revision `API-REV-E1`.
- **Validated commits:**
  - E-1…E-8 at `960a28f887`;
  - E-9, and the RC file, the suites and the repeated checks, at `c4fbff6be3`.
  - Between them: the base merge `98530a1f99` (`origin/personal` `fb5ee68322`) and the merge fix `3890401ff3`.
  - No Round E file changed in the merge (`git diff 960a28f887 c4fbff6be3` on every file E-1…E-8 touches: empty).
- Where I ran: my clone `/tmp/api685/clone-e`: a frozen install (`CI=true` after the merge, for pnpm 10.28.2), the server
  build, `test:integration:prepare`.
- A machine restart at 16:38 on 12-01 wiped `/tmp`. The clone, the logs and the two control vaults were recreated; each
  run's evidence is now copied into the ticket as soon as the run ends.
- **Load (the PM's rule as corrected on 12-01):** one heavy run at a time, `--maxWorkers=2`, `uptime` checked before each,
  no wait loops, no induced load. Start loads were 13–41, except stop-probe run 3 at 67 (from other sessions).
- Durable test changes by me: none. Temporary: my addition to the trace script (`API-F03`, kept in the evidence).

## Cases

| Case ID | Criteria | Command Or Steps | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- |
| API-F01 | AC-E2, AC-E8 | `process-tree.test.ts`, `agy-stream-process.test.ts` at `960a28f887`; then with `process-tree.ts` and `agy-stream-process.ts` at `b35ca9c69b` | Pass | `API-F01-ps-cause/` | green `33 passed`; red `10 failed` (the three named causes; first timeout then an answer; two timeouts; exit and spawn error not retried; timeout told apart) |
| API-F02 | AC-E1, AC-E3, AC-E9, AC-E10 (RC) | the whole `remote-delegation-two-server.e2e.test.ts` at `c4fbff6be3`, `REMOTE_E2E_EVIDENCE_DIR` set | Pass | `API-F02-rc-file/` (summary, load, receipt) | `Tests 61 passed (61)`, peer WebSockets included (05:45–05:59, load 7–43); RC-57 ✓ (asserts `413` and `FST_ERR_CTP_BODY_TOO_LARGE`); RC-33 ✓, receipt `coordinatorLiveAtStart: true`; RC-60 ✓, `answeredAfterRestart: ["200 beta"]`, its first attempt |
| API-F03 | AC-E4 | the implementer's `peer-restart-trace.mjs` against my clone (`960a28f887`): run 1 unmodified, 3 rounds; run 2 with my client forwarding as E-8 does (`agent: false`), 6 rounds | Pass (led to SR-014) | `API-F03-peer-restart-trace/` | blocked client: global `fetch` **failed 3 of 18** (`fetch failed [ECONNRESET]`; the trace notes then said 0/12); `http` global agent 18/18 failed; `agent: false` 0/12 failed; unblocked 0 failures |
| API-F04 | AC-E5 | the three live Claude suites under `env -i`, at `71851cea6e` (E-5's files are unchanged to `c4fbff6be3`): (a) gate with the no-key vault; (b) gate with no vault; (c) the real vault without the gate; (d) (a) with `AUTOBYTEUS_LIVE_STRICT=1`; (e) gate with the real vault. Then (a) and (e) again at `c4fbff6be3` | Pass | `API-F04-live-claude/` | (a) `21 skipped`, "missing capability provider.anthropic.api-key (test vault /tmp/api685/vault-nokey)"; (b) 21 skipped, "(run database; …)"; (c) 21 skipped; (e) `22 passed`; again at `c4fbff6be3`: 21 skipped with the reason, 22 passed; no `~/.claude/projects` folder for the suites' workspaces. **(d) still 21 skipped**: OBS-E1 |
| API-F05 | AC-E6 | `stop-generation-wire.spec.ts`; the desktop stop probe three times at `960a28f887` and once at `c4fbff6be3`; `lostStopSequence` on the eight real (b) recordings and on 24 copies I mutated (Stop offered before the drop, Send between, never "Stopping…", no drop), plus Round C's falsely failed recording | Pass | `API-F05-stop-probe/` | spec `12 passed`; probe `8/8` in all four runs; every (b) `sequence.ok: true` (Stopping 40–52 ms, drop 55–74 ms, offered 755–1104 ms); the mutated copies are all rejected with a reason; Round C's recording (Stop offered at 263 ms) is accepted |
| API-F06 | regression | at `c4fbff6be3`: server `test:unit` paths with `--maxWorkers=2`; server and web `typecheck` (web also at `960a28f887`) | Pass for Round E; **one base failure** | `API-F06-suites/` | `9522 passed, 1 failed` (BASE-E1); server typecheck `969 (baseline 969)` PASS; web `85 (baseline 85)` PASS |
| API-F07 | AC-E10 | `peer-connector.test.ts` at `c4fbff6be3`, then with `peer-connector.ts` and `peer-run-observation-client.ts` at `c4fbff6be3^`; the trace (the implementer's third client is the built `PeerConnector` direct target), `--rounds 12` | Pass | `API-F07-e9-connector/` | spec green `7 passed`, red `4 failed`; trace (load 35): blocked client, **connector 0 of 24**, global `fetch` 11 of 24 (`ECONNRESET`, `UND_ERR_SOCKET`), `http` 24 of 24; unblocked 0 failures; the next request always ok |

## BASE-E1: a server unit test fails on the base branch (reported to the Solution Designer)

- **The failure.** `tests/unit/app-data-migrations/app-data-migration-registry-order.test.ts:57`, "AC-009 … appending one
  dated earlier breaks the rule". The test's made-up later entry `20261130_a` now dates before the newest released
  migration, `20261201_peers_to_node_keys`, which v1.5.15-beta.7 released (661).
- **On the base too.** The test file and `released-migration-order.json` are identical on `origin/personal` `fb5ee68322`,
  so it fails there as well. It is not Round E.
- **The fix,** test only: derive the synthetic dates from `RELEASED`. Decided (a) by the Solution Designer: fixed in
  Round E2 (SR-015, REQ-E2-5 / AC-E2-6), and validated with E2.

## Observations

- **OBS-E1 (follow-up candidate):** `AUTOBYTEUS_LIVE_STRICT=1` has no effect in the server's integration live suites.
  - Cause: `tests/setup/test-environment-isolation.ts` deletes every variable outside its allowlist in `tests/integration`
    files, and `AUTOBYTEUS_LIVE_STRICT` is not on it.
  - So TESTING.md's "`AUTOBYTEUS_LIVE_STRICT=1` turns them into failures" does not hold there, and `live-claude-home.ts`'s
    comment ("`AUTOBYTEUS_LIVE_STRICT=1` fails it instead") is inaccurate.
  - This predates Round E.
- **RC-33's wake-from-idle path was not exercised:** the coordinator was live at the case's start in my run, as in the
  implementer's. The premise is asserted either way.
- **Not repeated:** the fake-key control of the live suites. It was interrupted, and Round B (API-B04) already proved the
  key comes from the vault.

## Acceptance-Criteria Proof

| AC | Proven By | Result |
| --- | --- | --- |
| AC-E1 | API-F02 RC-57 | Proven |
| AC-E2 | API-F01 | Proven |
| AC-E3 | API-F02 RC-33 (premise asserted; the idle path not exercised) | Proven |
| AC-E4 | API-F03; the trace notes, as corrected; led to SR-014 | Proven: reproduced, so fixed by E-9 |
| AC-E5 | API-F04 | Proven (strict mode: OBS-E1) |
| AC-E6 | API-F05 | Proven |
| AC-E7 | every `.time` file's start load; no induced load | Proven |
| AC-E8 | API-F01 | Proven |
| AC-E9 | API-F02 (RC 61/61); the code (`agent: false`); API-F03 (`agent: false` 0/12) | Proven |
| AC-E10 | API-F07 (spec; trace 0/24), API-F02 (RC with peer WebSockets) | Proven |

## Confidence

- **Pass, 94%.**
- What lowers it:
  - BASE-E1 keeps the server unit suite red on the base and the branch until E2 fixes it;
  - OBS-E1;
  - RC-33's idle path was not exercised.

---

# API/E2E Execution Coverage Report — Round E2 (E2-1…E2-6)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`, section "Round E2".
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-E2`.
- Test progress log: `api-e2e-test-progress.md`, section "Round E2".
- Round and trigger:
  - IR-E2-1, head `a6ce3141e1`, with E2-5 `1d7b13c589`;
  - then the complete round at `770cc00f6f` (E2-6 `fe3f7a5c1f`, E2-5 refined).
- Prior round reviewed: Round E (`API-REV-E1`). BASE-E1 is fixed by E2-5, and OBS-E1 by E2-6.
- Deviations from the plan: none. Two checks are `Reused` under the skill's rule; their code is unchanged since they ran.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685/tickets/in-progress/followups-685/evidence/api-e2e/` (`API-G01…G07`).
- Load: no wait loops; `uptime` before each heavy run (start loads 10–42; at 42 I did the light citation check first).

## Routing Classification

- Task size: `Small`. Architectural risk: `Low`. Input route: `Direct Low-Risk`. Successful-output route: `Delivery`.
- Proportional test-code review decision: `Not Required — direct low-risk route`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-G1 | `770cc00f6f` (server `dist` and phone bundle built at `1d7b13c589`; no source or web change since) | macOS arm64, Node 22 | vitest; the mobile-shell probe (Chrome, the phone bundle, `nuxt dev`) | `env -i` with an allowlist, fresh HOME; my clone `/tmp/api685/clone-e` |
| ENV-G2 | the same | the same | the same, with `PATH=<node dir>:/usr/bin:/bin` | `lsof` only at `/usr/sbin`, not on PATH |
| ENV-G3 | the same | the same | the three live Claude suites | `RUN_CLAUDE_E2E=1`, `AUTOBYTEUS_TEST_VAULT=/tmp/api685/vault-nokey` (a synthetic vault without the Anthropic key) |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-G01 | AC-E2-1 | unit | `vitest run tests/unit/sandboxes/sandbox-manager.test.ts` ×5 (at `1d7b13c589`; the file is unchanged to the head) | ENV-G1 | Pass | `API-G01-sandbox/sandbox-manager-5-runs.txt` | `Tests  10 passed (10)` ×5 | the code waits with `vi.waitFor(… toEqual([]), { timeout: EXPIRY_REMOVAL_LIMIT_MS })` (line 215); no tick count |
| API-G02 | AC-E2-2 | unit | `vitest run tests/unit/e2e-helpers/process-liveness.test.ts` | ENV-G2 | Pass | `API-G02-liveness/process-liveness-spec-minimal-path.txt` | `Tests  5 passed (5)` | covers "a missing `lsof` fails with the tool named, also when nothing matches", a missing `pgrep`, and a tool that does not run |
| API-G02b | AC-E2-2 | two-server E2E | Reused: IMP-E2-2-02 (the whole RC file under `env -i PATH=<node dir>:/usr/bin:/bin`, 61/61 at `c66b5f09a2`) | — | Pass (Reused) | (implementation evidence `IMP-E2-2-02-rc-minimal-path.log`) | `Tests  61 passed (61)` | since `c66b5f09a2`, only `tests/helpers/live-claude-home.ts` changed among the server's src, e2e, fixtures and helpers, and the RC file does not use it; my own RC run at `c4fbff6be3` (API-F02) passed 61/61 with the full PATH |
| API-G03 | AC-E2-3 | phone probe | `node tests/e2e/mobile-shell-probe.mjs --cases=MSP-105,MSP-688-1,MSP-124,MSP-685-2,MSP-685-3` (661's failing selection) | ENV-G1 | Pass | `API-G03-probe-order/selection.txt`, `MSP-124-own-run-picture.png` | all five `Pass`; MSP-124, after MSP-688-1, opens the PTM from the run list with "You" and alpha's picture | each case alone: Reused from IMP-E2-3-01 (5 runs, each Pass); no web change since `a6ce3141e1`. Red: 661's `m4-05-phone.log` (MSP-124, 685-2 and 685-3 fail at their first step after MSP-688-1) |
| API-G04 | AC-E2-4 | docs | read `private_network.md`'s new subsection and 661's REQ-014; fetched each cited file with `gh api` at `AutoByteus/autobyteus-network@25f22aa` and `tailscale/tailscale@v1.106.1` | — | Pass | `API-G04-docs-citations/cited-lines.txt` | e.g. `relay.go:104 net.Listen("tcp", "127.0.0.1:0")`, `tsnet.go:1349 // Listen announces only on the Tailscale network.`, `magicsock.go:2354 payload, ok := di.sharedKey.Open(sealedBox)`, `go.mod: tailscale.com v1.106.1` | all 18 citations match their line; REQ-014 carries "*Clarified 2026-12-02 (autobyteus-685): …*" (dated, not a silent edit) |
| API-G05 | AC-E2-6 | unit | `vitest run …/app-data-migration-registry-order.test.ts` at `770cc00f6f`; earlier at `1d7b13c589` and with the old file from `c4fbff6be3`; `-t AC-009` with `20271231_api685_future_release` appended to a temporary copy of `released-migration-order.json` (restored) | ENV-G1 | Pass | `API-G05-registry-order/e25b-green.txt`, `e25b-future.txt`, `e25-red.txt` | `Tests  6 passed (6)`; future `Tests  1 passed`; old file `Tests  1 failed` | the rule cases use `["20200101_a" … "20200105_e"]`, defined in the test; every `expect` is unchanged (the diff shows only the list and the dates) |
| API-G06 | AC-E2-7 | integration (live suites) | the three live Claude suites with `AUTOBYTEUS_LIVE_STRICT=1`; without it; with it and `tests/setup/test-environment-isolation.ts` at `1d7b13c589` (restored); `vitest run tests/unit/test-setup/test-environment-isolation.test.ts` | ENV-G3 | Pass | `API-G06-strict/e26-strict.txt`, `e26-nostrict.txt`, `e26-strict-red.txt`, `e26-spec.txt` | strict `21 failed`, `LIVE_PROVIDER_UNAVAILABLE: missing capability provider.anthropic.api-key (test vault /tmp/api685/vault-nokey)`; not strict `21 skipped` with the reason; strict without the allowlist line `21 skipped`; spec `2 passed` | |
| API-G07 | AC-E2-5, regression | unit, typecheck | the whole server unit suite (`test:unit` paths, `--maxWorkers=2`) and `pnpm typecheck` at `770cc00f6f` | ENV-G1 | Pass | `API-G07-suites/server-unit.txt`, `server-typecheck.txt`; `API-G05-registry-order/server-unit-suite.txt` (at `1d7b13c589`) | `Tests  9530 passed \| 9 skipped`; `[typecheck] PASS` (969 = baseline) | BASE-E1 is gone; E2's commits hold no product source and no project rule file (each commit's files listed in the progress log) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-E2-1 | Yes | API-G01 | Proven | — |
| AC-E2-2 | Yes | API-G02, API-G02b | Proven | — |
| AC-E2-3 | Yes | API-G03 (and IMP-E2-3-01's alone runs, reused) | Proven | — |
| AC-E2-4 | Yes | API-G04 | Proven | — |
| AC-E2-5 | Yes | API-G07; the commit file lists | Proven | — |
| AC-E2-6 | Yes | API-G05 | Proven | — |
| AC-E2-7 | Yes | API-G06 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 96% | 96% | API-G01…G07 | E2-1's original flake was load-dependent; five passes do not prove its absence under load, but the fixed tick count is gone | repeated runs under natural load |
| Changed-boundary execution directness | 96% | 96% | API-G02 (minimal PATH), G03 (the real probe and selection), G06 (the real suites, real vault runtime) | API-G02b is reused, not rerun | rerun the RC file under the minimal PATH |
| Cross-boundary integration realism and mock gap | 95% | 95% | G02b (two real servers), G03 (two nodes, Chrome) | — | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | `env -i`, minimal PATH, synthetic key-less vault | macOS only (the Linux `lsof`/`pgrep` paths are not exercised) | a Linux run |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | the red runs in G05, G06; 661's red for G03; the spec's missing-tool cases | — | — |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | G03 (phone) | E2 changes no product UI | — |
| Durable regression coverage quality and relevance | 96% | 96% | the new specs; G05's synthetic list cannot go stale | — | — |

- Overall post-repository confidence: 95%. Overall final confidence: 95%.
- Calculation method: a simple average of the seven categories, rounded down.
- Every critical acceptance criterion directly proven: `Yes`. Any final applicable category below `90%`: `No`.
  Default final confidence target of `95%` met: `Yes`.
- Confidence-limiting residual risks: E2-1's flake under load is not re-tested under load; Linux tool paths.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`. Execution mode: `None` beyond the probe already run.
- The real boundaries are already exercised: G03 runs the real phone probe across two nodes; G02b the real two-server file
  under the minimal PATH; G06 the real live suites. E2 changes no product behavior.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed by me this round: `No` (the round's test changes are
  the implementer's).

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| temporary copy of `released-migration-order.json` with a future entry | Yes | `git checkout` | restored (`git diff --quiet`) |
| `test-environment-isolation.ts` at `1d7b13c589` | Yes | `git checkout` | restored |
| `/tmp/api685/cite/` (the fetched source files) | Yes | kept until the ticket is Terminal | the cited lines are in the evidence |

## Latest Authoritative Result

- Result: `Pass`.
- Criteria not proven, user-only, or accepted risk: `None`. Evidence decisions requested this round: `None`.
- Next recipient: `/delivery_engineer`.
- Notes:
  - Validated head: `770cc00f6f`.
  - BASE-E1 (Round E) is resolved by E2-5, and OBS-E1 by E2-6.

---

# API/E2E Execution Coverage Report — Round E3 (E3-1, E3-2)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`, section "Round E3".
- Revision: `API-REV-E3`.
- Progress log: section "Round E3".
- Trigger: IR-E3-1, `8754accb99`.
- Prior round: Round E2 (`API-REV-E2`, Pass).
- Deviations: none.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685/tickets/in-progress/followups-685/evidence/api-e2e/` (`API-H01…H04`).
- Load: one heavy run at a time, `--maxWorkers=2`, no wait loops.
  - **One slip of mine:** the web suite started at a 1-minute load of 100. I chained it after `uptime` without reading the
    value, where the rule says to run something narrower when the load is high.

## Routing Classification

- Task size: `Medium`. Architectural risk: `Low`. Input route: `Direct Low-Risk`. Successful-output route: `Delivery`.
- Proportional test-code review decision: `Not Required — direct low-risk route`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-H1 | `8754accb99` (my clone `/tmp/api685/clone-e`, server built) | macOS arm64, Node 22 | vitest (web, electron, server); the nodes probe (Chrome, `nuxt dev`, test servers) | `env -i`, fresh HOME |
| ENV-H2 | `8754accb99`, packaged desktop built in its own clone (`/tmp/api685/clone-desk`, `build:electron:mac -- --arm64`) | macOS arm64 | AutoByteus 1.5.15-beta.7 (Electron 42) as an isolated instance (`isolated-app start --from-worktree`, data root `/private/tmp/api685-desk-data`), driven over its loopback control port with Playwright `connectOverCDP`, window 1440×900 | node B: `dist/app.js` from ENV-H1 under its own data dir, HOME and launch owner credential (never printed); the access code from B's `node-access-cli.js access-code`, held in memory only |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-H01 | AC-E3-1, AC-E3-2 (specs) | unit (web, electron, server) | the 6 web, 3 electron and 1 server spec files E3 touches; then with the 15 product files at `770cc00f6f` | ENV-H1 | Pass | `API-H01-specs/*` | green `81` / `22` / `13 passed`; red `9 failed` / `9 failed` / `2 failed` | the specs cover: `PEER_NOT_FOUND` done; refused with its reason; unreachable; a failed revocation; en and zh-CN |
| API-H02 | AC-E3-1, AC-E3-2 (rendered) | browser probe, two and more test nodes | `node tests/e2e/remote-nodes-page-probe.mjs` (whole) | ENV-H1 | Pass | `API-H02-nodes-probe/summary.txt`, `MN-06-*.png`, `MN-E3-2-desktop-node-version.png` | all 11 cases `Pass`, including MN-06 (no failed step, no record on either side) and MN-E3-2 ("Server 9.9.9-probe", no update button; gamma "Server version unknown") | the browser has no desktop credential, so there is no revocation step here (API-H03) |
| API-H03 | AC-E3-1 (desktop, revocation), AC-E3-2 (packaged) | the real desktop app and a second node | `desk-remove.mjs` (run 3): the Nodes page; add `nodeb` with its access code; Pair; Remove → Confirm; a MutationObserver records every step line. Then: B's `peerNodes`, the desktop node's `peerNodes` (from its window), and B's owner-credential rows. Also `cdp-remove-row.mjs`: Remove a node that no longer answers. And `GET /rest/node-update` on the embedded server | ENV-H2 | Pass | `API-H03-desktop-remove/run3-paired-then-removed/` (`facts.json`, `04-paired.png`, `05-remove-dialog.png`, `07-after-remove.png`), `unreachable-node/remove.json`, `remove-result.png`, `embedded-node-update.txt` | before: B's peers `[{name:"Embedded Node", paired:true}]`, B's credential rows `["MacBookPro"]`; after: B's peers `[]`, the desktop node's peers `[]`, **B's credential rows `[]`**, the row gone, no failed summary (run 2 the same). Unreachable: "✓ Remove nodeb from your list / ✗ Revoke this app's access on nodeb — Nothing answers at that address and port." Embedded: `{"inPlaceUpdate":"unavailable","version":"1.5.15-beta.7"}`, the app's version | see OBS-E3-1. Run 1 stopped at the pair step and left a `nodeb` whose B was gone; that became the unreachable case |
| API-H04 | AC-E3-3, regression | suites | web `vitest run --maxWorkers=2`; `vitest run --config ./electron/vitest.config.ts`; server `test:unit` paths; both `typecheck`; the guards and audit | ENV-H1 | Pass | `API-H04-suites/*` | web `6617 passed \| 3 skipped`; electron `576 passed`; server `9533 passed`; typecheck `969` and `85`, both PASS; guards "Passed" | the diff from `770cc00f6f` touches no `prisma/`, app-data migration, contract package or project rule file; the C1 route keeps its shape and fills `version` |

## OBS-E3-1 (for the Solution Designer; not a failure)

- **What I saw.** On a **successful** Remove the dialog closes in under a second without listing its steps. Nothing is
  shown "Done", the new revocation step included.
- **Why.** `NodeChangeDialog.vue:19` shows a removal's steps only when it failed. That has been the design since
  autobyteus-661 T-6 (`d6c28430ee`, 2026-11-30), and E3 did not change it.
- **How the steps were proven instead.** I checked the result itself (API-H03): B lost the desktop's credential and
  neither side keeps a record.
- **Failure path.** A failed revocation is shown as a failed step with its reason (API-H03, the unreachable node).
- **The question.** If REQ-E3-1's "shown as a step with its real outcome" was meant to include success, that is a design
  question for the Solution Designer.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-E3-1 | Yes | API-H01, API-H02 (MN-06), API-H03 | Proven | the success display is the existing design (OBS-E3-1); a real "refused: <reason>" was not produced (no real refusal can be induced from the UI); it is proven by the specs |
| AC-E3-2 | Yes | API-H01, API-H02 (MN-E3-2), API-H03 (packaged embedded server) | Proven | — |
| AC-E3-3 | Yes | API-H04 (the diff) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | H01 red/green; H02; H03 | OBS-E3-1 is a reading question | the designer's reading |
| Changed-boundary execution directness | 85% | 96% | H03 runs the real desktop main process (IPC, `nodeConnectService`, revocation on B) | — | — |
| Cross-boundary integration realism and mock gap | 85% | 95% | H03: real nodes, a real access code, real pairing, B's credential store read directly | the "refused" path only by spec | a node that refuses a removal |
| Environment, configuration, identity, and fixture fidelity | 92% | 95% | isolated instance, `env -i`, its own data root; the packaged build | macOS only | — |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 95% | H01 red runs; H03 unreachable revocation | refused only by spec | — |
| User-surface, browser, and desktop-shell confidence | 85% | 95% | H02 browser; H03 the desktop window | — | — |
| Durable regression coverage quality and relevance | 95% | 95% | the new specs and MN cases | the desktop journey is temporary (my script, kept in the evidence) | a durable Electron probe for Remove |

- Overall post-repository confidence: 89%. Overall final confidence: 95%. Calculation: a simple average.
- Every critical acceptance criterion directly proven: `Yes`. Any final category below `90%`: `No`. Target met: `Yes`.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, run. Execution mode: `Project Desktop Validation` (the isolated instance) and `Browser` (the nodes
  probe).
- Gap it closed: the revocation step exists only in the desktop app's main process, which the browser probe cannot reach.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| isolated instances `iso-50813-9ce6`, `iso-57557-d58d` | Yes | `isolated-app stop` | stopped, ports released |
| node B processes and data (`/private/tmp/api685-nodeb-*`) | Yes | the script kills B and removes its folder | none left |
| `desk-remove.mjs`, `cdp-remove-row.mjs`, `cdp-node-update.mjs` | Yes | kept in the evidence | — |
| `iso-55616-43f3` (another agent's instance, listed by `isolated-app list`) | No | left alone | — |

## Latest Authoritative Result

- Result: `Pass`.
- Not proven, user-only or accepted risk: `None`.
- Next recipient: `/delivery_engineer`.
- Notes: validated commit `8754accb99`. OBS-E3-1 is for the designer.

---

# API/E2E Execution Coverage Report — Round H (H1, H2)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`, section "Round H".
- Revision: `API-REV-H`. Progress log: section "Round H".
- Trigger: IR-H1, `c63eb934eb` (fix `19d57ba0d5`), base `origin/personal` `f40cb87d18`.
- Prior round: Round E3 (`API-REV-E3`, Pass).
- Evidence folder: `evidence/api-e2e/` (`API-I01…I07`).
- Load: one heavy run at a time, `--maxWorkers=2`. The machine's load was 35–160 throughout, mostly from system daemons. Every
  run records its load.
  - I held my real-stack run while another agent's phone probe (`/private/tmp/api749r2`) was running.
  - **The B-008 failure shows only under this load.** It is a real timing gap in the product, not a slow test (API-I03).

## Routing Classification

- Task size: `Small`. Architectural risk: `Low`. Input route: `Direct Low-Risk`.
- Result: **Fail** → `/code_reviewer` (failure-origin review). My classification: **Local Fix**. The requirement and the
  design's fix rule are clear; the chosen identity for "the open" (the selection intent token) is cleared about 10 ms before
  that open's scope arrives.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-I1 | `c63eb934eb`, my `git clone --no-local` at `/tmp/api685h/clone` (server built, Nuxt prepared) | macOS arm64, Node 22 | vitest (web); guards | `env -i`, a fresh HOME per run |
| ENV-I2 | the same | macOS arm64 | `owner-scoped-file-reads-probe.mjs`: the server's `dist/app.js`, Nuxt dev, the system **Google Chrome** (`--browser-executable`), 1600×1000 | a synthetic seed under `/private/tmp/api685h/seed` (copied per run); `env -i`; the probe's node credential is never printed |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-I01 | AC-H1 (red first) | unit (web) | `useRightSideTabs.contextualDefault.spec.ts` at the fix, and with `useRightSideTabs.ts` from the base | ENV-I1 | Pass | `API-I01-specs/spec-fix.txt`, `spec-base.txt` | fix `8 passed`; base `1 failed \| 7 passed` (`expected 'teamMembers' to be 'artifacts'`) | the spec reproduces the order "open begins → pick → scope arrives" only while the token is still set |
| API-I02 | AC-H1 (the token's lifetime) | unit (web), throwaway | `useRightSideTabs.apiProbe.spec.ts` (copied in, run, removed): X1, X2, **X3** | ENV-I1 | X3 **Fail** (a defect); X1, X2 observations | `API-I02-token-lifetime/*` | X3: token begun, token cleared (the route guard), pick, scope arrives → `expected 'teamMembers' to be 'artifacts'` | X3 is the deterministic form of API-I03's failure. X1/X2: see OBS-H-1 |
| API-I03 | AC-H1 (rendered) | browser, real stack | B-008 (Org: member click, then Artifacts at once) alone ×4, after B-003 ×3, with B-003 and B-009 ×1; two instrumented runs (d1, d2) | ENV-I2 | **Fail** | `API-I03-real-stack/<run>/run.txt`, `evidence.json`, `B-008-*.png`; `d1/`, `d2/diag-B-008.json`, `d2/diag-instrumentation.diff` | B-008 failed **3 of 9** (probe-h5, seq-r2, d2; 1-min loads 160, 144, 149): the panel shows the Org's Messages at 0.3, 3 and 15 s. It passed alone 4 of 4 | see "The failure" below. The d2 trace shows the pick landing between the token's clearing and the scope |
| API-I04 | all | guards | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-I1 | Pass | `API-I04-guards/*` | "Passed"; "Passed with zero unresolved findings" | — |
| API-I05 | regression | web, whole | `NUXT_TEST=true vitest run --maxWorkers=2` | ENV-I1 | Pass (1 unrelated flake, OBS-H-3) | `API-I05-web-suite/test-nuxt-summary.txt`, `projectStore-alone-x3.txt` | `1 failed \| 860 passed \| 1 skipped` files; `1 failed \| 6751 passed \| 3 skipped` tests; the failed file passes alone 3/3 (13/13) | due once per ticket (web source); started at a 1-minute load of 161 |
| API-I06 | regression | phone bundle, whole | `pnpm -C autobyteus-web test:e2e:mobile-shell` | ENV-I1 | Pass | `API-I06-phone/phone-summary.txt`, `mobile-shell-probe.json` | `mobile-shell probe: Pass`, 131 cases Pass, none failed (14:49–15:51, start load 69); system Chrome; `build:mobile-web` in my clone first | due: `stores/agentTeamRunStore.ts` imports `useRightSideTabs` |
| API-I07 | AC-H2, AC-H3 | diff | the bullet against `agentRunStreamReconnection.ts` (header comment, `attempt()`) and the section's table; `git diff --stat f40cb87d18 c63eb934eb` | — | Pass | this report | the bullet says what `attempt()` does (open the socket; the first snapshot is the catch-up), as the table's row does | product files: `useRightSideTabs.ts`, its spec, two docs, the probe. No server, stored data or rule file |
| API-I08 | AC-H1 (the Team case, requested as optional) | browser, real stack | **new durable case B-009**: a Team member click, then Artifacts at once; samples at 0.3, 3, 15 s | ENV-I2 | Pass (1 run) | `API-I03-real-stack/probe-h5/evidence.json`, `B-009-team-open-artifacts-pick.png` | Artifacts selected at every sample and the member's file listed | pick 489 ms after the click |

## The failure (API-I03, API-I02 X3)

- **What the user sees.** In the Workspaces view, the user unfolds an Org, clicks a member, then picks Artifacts at once. The
  right panel goes back to the Org tab (Messages) and stays there (0.3 s, 3 s, 15 s). This is REQ-H1's exact case. It happened
  in 3 of 9 runs at the fix, under a 1-minute load of 144–160.
- **Why (the d2 trace, ms after the trace began).**

  | ms | Event |
  | --- | --- |
  | 46 | the member click; the open begins its intent token T1 |
  | 83 | `router.beforeEach` to the Org route; **the token is cleared** (`useWorkspaceRouteSelection`'s `onBeforeRouteUpdate` → `invalidateSelectionIntent`, because `memberAddress` and `orgRunId` change the route key) |
  | 84 | **the Artifacts click**; `selectTabExplicitly` records `explicitTabIntent = null` |
  | 86 | the Artifacts tab is selected |
  | 93 | `router.afterEach`; the Org's scope arrives (`agent_org_direct_agent`, `agent_org:<id>`) |
  | 119 | the contextual default applies: `teamMembers` |

  - `useWorkspaceHistorySubjectActions.execute` commits the open, then `router.push`es the Org route. The route update's guard
    clears the token **before** the route, and so the scope, is updated. That gap was 8–10 ms in d1 and d2 and
    spans real time: the click at 84 ms is a separate browser task.
  - A pick inside the gap has no token. `applyContextualDefault` then sees `explicitTabIntent === null` and applies the
    default.
  - The code comment in `useRightSideTabs.ts` (lines 29–30) assumes "the selection clears its token when it commits, which is
    when the scope arrives". The trace shows otherwise.
- **d1, for contrast.** The open finished by 91 ms and the pick came at 122 ms, after the scope, so it held. A pick **before**
  83 ms holds too (the implementer's spec). Only the gap loses, and load widens it.
- **The base** loses every pick made before the scope arrives (the implementer's H-04 base Fail; API-I01 red). The fix narrows the loss to the gap; it
  does not close it.
- **Where the gap applies (from the code, not run).** It applies to any open that changes the route key. On a plain
  `/workspace`, a Team member click pushes no route (`AppLeftPanel.onRunningRunSelected` returns on the current route), so its
  token stays set and B-009 has no gap. A Team member opened **while an Org is shown** does push `/workspace`, and the
  active target follows the route first. So the same guard-then-scope order applies there.
- **For the fix (a suggestion, not a design).** The design's fix rule offers "the selection the run-tree click starts, or the
  target's root run" as the open's identity. A pick made while the open's token is already cleared but its scope has not
  arrived should still belong to that open. X3 (`API-I02`, kept as `useRightSideTabs.apiProbe.spec.ts.txt`) is a ready red
  spec for it.

## Observations

- **OBS-H-1 (hardening, not a failure).** With the fix, a pick is never released. A later scope change with no observed new
  intent keeps the picked tab, where the default would apply (X1: an open begun and committed while no tabs host is mounted;
  X2: a scope change with no new open). I found no reachable real path for either. Navigation and opens begin an intent while
  the host is mounted (`AppLeftPanel`, the run tree, `chatLaunchService`). If the identity is revised, releasing the pick once
  its scope applies would remove the question.
- **OBS-H-2 (environment, for the probe's users).** With Playwright's Chrome for Testing 1208/1217, every `/ws` upgrade was
  refused (`NODE_CREDENTIAL_REQUIRED`): that browser did not send the context's extra HTTP header on WebSocket upgrades. The
  page showed "AgentRun … could not be opened: its node refused it" (`API-I03-real-stack/env-probe-h3/`). With the system
  Google Chrome (`--browser-executable`), all cases ran. The earlier runs probe-h and probe-h2 also hit a Vite cold optimize
  (`504 Outdated Optimize Dep`) and a strict-mode locator in my first B-009; they are kept as `env-probe-h*` and are not
  product results.

- **OBS-H-3 (a follow-up candidate, outside this ticket).** In the whole web suite, `stores/__tests__/projectStore.spec.ts`
  "clears the cache when the bound node changes and ignores late responses" failed once (`:164`, the cache still held p1
  after the node switch). It passes alone 3 of 3. The test assumes one `nextTick()` is enough for the store to react to
  `bindNodeContext`, which is a timing assumption under a loaded whole-suite run. Round H touches neither the store nor its
  spec, and `projectStore` does not import `useRightSideTabs`. It is not urgent: no security or data risk, and I did not run
  it on the base.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-H1 | Yes | API-I01, API-I02, API-I03, API-I08 | **Not proven: Fail** | red-first spec Pass; the rendered check fails 3 of 9 (the gap) |
| AC-H2 | Yes | API-I07 | Proven | — |
| AC-H3 | Yes | API-I07 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 55% | the spec red/green; the rendered failure | AC-H1 fails | a fix for the gap |
| Changed-boundary execution directness | 90% | 95% | the real stack and an in-page trace of the token, route, scope and tab | — | — |
| Cross-boundary integration realism and mock gap | 85% | 95% | the real router guard, stores and Org open | — | — |
| Environment, configuration, identity, and fixture fidelity | 90% | 92% | `env -i`, a synthetic seed, the system Chrome | the failure needs load to show | — |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | the gap reproduced and explained (d2), with a deterministic spec (X3) | — | — |
| User-surface, browser, and desktop-shell confidence | 80% | 90% | B-003, B-008, B-009 rendered; screenshots | — | — |
| Durable regression coverage quality and relevance | 85% | 85% | B-008 catches the gap only under load; B-009 added | no deterministic durable case for the gap yet | X3 as a durable spec with the fix |

- Overall final confidence in the **finding**: 95%; in the change as delivered: **Fail** (AC-H1 not met).
- Every critical acceptance criterion directly proven: `No` (AC-H1).

## Broader Validation Decision (Mandatory)

- Decision: `Required`, run. Execution mode: `Browser` (the desktop real stack), plus the phone probe.
- Gap it closed: the spec reproduces only a pick made while the token is set. Only the real router shows when the token is
  cleared.

## Durable Coverage Changed In The Codebase

- `autobyteus-web/tests/e2e/owner-scoped-file-reads-probe.mjs`: **new case B-009**, the Team case of B-008 (the implementer
  asked for it as optional). It uses `:not([inert])`, because two member rows share the `data-test` while the tree animates.
- No test-code review is needed for a Fail round. Re-review it with the next round.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `useRightSideTabs.apiProbe.spec.ts` (X1–X3) | Yes | copied into the clone, run, removed; kept as evidence (`.txt`) | removed |
| `zz-api685h-diag-probe.mjs` (the instrumented copy) | Yes | moved out of the clone to `/tmp/api685h/probe`; its diff kept as evidence | removed from the clone |
| `/private/tmp/api685h` (clone, seed, runs, homes, logs) | Yes | removed by its exact name at Terminal | kept until Terminal |
| `/private/tmp/api749r2` (another agent's phone probe) | No | left alone | — |

## Latest Authoritative Result

- Result: **Fail**.
- Not proven: AC-H1 (the rendered check).
- Next recipient: `/code_reviewer` (failure-origin review). Classification: Local Fix.
- Notes: validated commit `c63eb934eb`. OBS-H-1 and OBS-H-2 are not failures.

---

# API/E2E Execution Coverage Report — Round H, round 2 (IR-H2: CR-H-001)

## Round

- Coverage investigation: section "Round H, round 2". Revision: `API-REV-H2`. Progress log: section "Round H, round 2".
- Trigger: IR-H2, `577287feed` (fix `79b4426c67`), validated in my clone `/tmp/api685h/clone` at that commit.
- Prior round: `API-REV-H` (Fail, CR-H-001).
- Load: 7–24 for every run this round (low). So the gap was forced on purpose (API-J03 gap-*), not waited for.

## Routing Classification

- Task size: `Small`. Architectural risk: `Low`. Input route: `Direct Low-Risk`.
- Result: **Fail** → `/code_reviewer` (failure-origin review). My classification: **Local Fix**.

## Tested Builds And Environments

As Round H (ENV-I1, ENV-I2), at `577287feed`. The server `dist` is unchanged: the round changes no server file.

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-J01 | AC-H1 (specs) | unit (web) | the 11 spec files that reference `useRightSideTabs`; the contextual-default spec with `useRightSideTabs.ts` from `19d57ba0d5` | ENV-I1 | Pass | `API-J01-specs/*` | fix `11 passed`, `131 passed`; at `19d57ba0d5` the two new cases fail (`2 failed \| 8 passed`) | the implementer's 9 files plus `ToolCallIndicator.spec.ts` and `localizationLiteralAudit.spec.ts` |
| API-J02 | AC-H1, D-17 (unchanged) | unit (web), throwaway | `useRightSideTabs.apiProbe.spec.ts`: X1–X5 at the fix, the base and `19d57ba0d5` | ENV-I1 | **Fail** (X4, X5) | `API-J02-token-lifetime/*` | fix: X1–X3 ✓, **X4, X5 ×** (`expected 'artifacts' to be 'progress'`); base: X4, X5 ✓; `19d57ba0d5`: X4 ✓, X5 × | X4/X5: an open settles with no pick; then the user picks Artifacts; then a scope change that begins no token |
| API-J03 | AC-H1 (rendered; CR-H-001) | browser, real stack | B-003, B-008, B-009 ×3 (the committed probe); **gap variant**: a one-shot `router.beforeResolve` hook clicks Artifacts after the update guard cleared the token and before the route updates; no probe click (`gap-fix/gap-variant.diff`) | ENV-I2 | Pass | `API-J03-real-stack/h2-seq-1..3/`, `gap-fix/`, `gap-prev/` (`diag-B-008.json`) | ×3: all Pass (B-008 picks 84–101 ms after the click; B-009 402–502 ms). Gap at the fix: forced pick at 108 ms (token `null`), scope at 112, **Artifacts at 0.3/3/15 s**. Gap at `19d57ba0d5`: the same order, then `teamMembers` at 140 ms | CR-H-001 resolved, deterministically on the real router |
| API-J04 | D-17 (unchanged by REQ-H1) | browser, real stack, throwaway case B-010 | open the Org member (the Org's default applies), open the Team member (its default applies, settled 3 s), pick Artifacts, `page.goBack()` to the Org route; the selected tab at +0.3 and +3 s | ENV-I2 | **Fail** | `API-J04-back-navigation/back-fix/`, `back-base/` (`evidence.json`, `B-010-back-to-org.png`), `b010-throwaway-case.diff` | fix: `artifacts`, `artifacts` (the Org's manager shown, its file listed); base: `teamMembers`, `teamMembers` | the real path of X4 |
| API-J05 | regression | typecheck | `pnpm typecheck` (web) | ENV-I1 | Pass | `API-J05-typecheck/web-typecheck.txt` | `production errors: 0`; test-file errors 85 = baseline; PASS | — |
| API-I05, API-I06 | regression | whole web suite; whole phone probe | — | — | Pass (reused) | Round H | — | the change stays in `useRightSideTabs.ts` |

## The failure (API-J02 X4/X5, API-J04)

- **What the user sees.** The user opens an Org at a member: the Org tab shows, as D-17 says. They open a Team member: the
  Team tab shows. They pick Artifacts, then press Back. The Org shows again, still on Artifacts. On the base, the Org gets its
  default (the Org tab).
- **Why (the code at `79b4426c67`).**
  - `followOpen` begins an open at a new token and commits it when the token is cleared.
  - The open is ended (`openInProgress = null`) **only inside the branch where the user picked during it**
    (`explicitTabOpen === openInProgress`). An open whose scope arrives with no pick is never ended.
  - A later pick records `explicitTabOpen = openInProgress`, the stale open. The next scope change (here the Back
    navigation, which begins no token) is then taken as that open's own scope: `pickedScopeKey` is set, and the default is
    skipped.
  - X5: for an open whose token is never cleared (a Team member on plain `/workspace` pushes no route), `openCommitted` stays
    `false`. The explicit branch then returns without ending it, so the pick holds across every token-less scope change.
- **Against what.** The module comment's own rule: "Once the open's scope has applied, that scope coming back keeps the
  pick; another scope releases it and gets its default." Also REQ-H1's "Unchanged" list (D-17) and the base's behavior.
- **What is not affected.** CR-H-001 is resolved (API-J03). A pick during an open, before or inside the gap, holds.
- **For the fix (a suggestion).** End the open when its scope applies, picked or not. An open that never clears its token
  needs its own end. If the Solution Designer instead wants a pick to survive Back, that is a requirement change to D-17,
  not this fix.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-H1 | Yes | API-J01, API-J02, API-J03, API-J04 | **Not proven: Fail** | the pick during an open: proven (J03). The unchanged D-17 default after a later scope change: broken (J02 X4/X5, J04) |
| AC-H2 | Yes | API-I07 | Proven (unchanged) | — |
| AC-H3 | Yes | API-I07; the round's diff (`useRightSideTabs.ts`, its spec, ticket documents) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 60% | the gap fixed; the D-17 regression shown | AC-H1 fails | ending the open when its scope applies |
| Changed-boundary execution directness | 95% | 95% | the real router, a forced gap pick, real Back navigation | — | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | real stores, guards and history | — | — |
| Environment, configuration, identity, and fixture fidelity | 92% | 92% | `env -i`, a synthetic seed, the system Chrome | load was low this round; the gap was forced | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | X1–X5 at three commits; gap and Back on the real stack at two | — | — |
| User-surface, browser, and desktop-shell confidence | 90% | 92% | screenshots of B-008/B-009/B-010 | Back in the packaged desktop app not tried | — |
| Durable regression coverage quality and relevance | 85% | 85% | the two new spec cases discriminate; B-009 | no durable case for X4/X5 | X4/X5 as spec cases with the fix |

- Overall final confidence in the **finding**: 95%. The change as delivered: **Fail** (AC-H1).

## Broader Validation Decision (Mandatory)

- `Required`, run: `Browser` on the desktop real stack. Only the real router shows when the token is cleared and that Back
  begins no token.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `useRightSideTabs.apiProbe.spec.ts` (X1–X5) | Yes | copied in, run, removed; kept as `.txt` | removed |
| `zz-api685h-gap-probe.mjs`, `zz-api685h-back-probe.mjs` | Yes | run from the clone, moved out; kept as diffs | removed from the clone |
| `useRightSideTabs.ts` swapped to the base / `19d57ba0d5` for red runs | Yes | `git checkout --` after each | clone clean at `577287feed` |
| `/private/tmp/api685h` | Yes | removed by its exact name at Terminal | kept until Terminal |

## Latest Authoritative Result

- Result: **Fail**. CR-H-001: resolved. New: the D-17 default is skipped after a pick made once an open has settled (X4/X5, B-010).
- Next recipient: `/code_reviewer` (failure-origin review). Classification: Local Fix.
- Notes: validated `577287feed`. B-009 still awaits the test-code review with the passing round.

---

# API/E2E Execution Coverage Report — Round H, round 3 (IR-H4, SR-020)

## Round

- Coverage investigation: section "Round H, round 3". Revision: `API-REV-H3`. Progress log: section "Round H, round 3".
- Trigger: IR-H4, `34ecd8c636` (code `0575203b85`), validated in my clone `/tmp/api685h/clone` at that commit.
- Prior round: `API-REV-H2` (Fail). The rule is now SR-020's revised REQ-H1 and AC-H1.
- Load: 7–12 for every run (low). The gap was forced on purpose, as in round 2.

## Routing Classification

- Task size: `Small`. Architectural risk: `Low`. Input route: `Direct Low-Risk`.
- Result: **Pass**. Durable test code changed in this ticket by me: B-009 (Round H) and B-010 (this round). The code
  reviewer's CRR-002 plan asks to review them after a pass, so the result goes to `/code_reviewer`.

## Tested Builds And Environments

As Round H (ENV-I1, ENV-I2), at `34ecd8c636`. The round changes no server file.

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-K01 | AC-H1 (specs) | unit (web) | the contextual-default spec at the fix and with the base's composable; my throwaway X1–X5; the 11 spec files that reference `useRightSideTabs` | ENV-I1 | Pass | `API-K01-specs/*` | fix `14 passed`; base `4 failed \| 10 passed` (the B-008 order, the gap, the null interim, the empty workspace); X1–X5 `5 passed`; `135 passed` | X4/X5 check outcomes only (an ordinary pick, then a token-less scope change → the default), so they still apply |
| API-K02 | AC-H1 (rendered), D-17 | browser, real stack | B-003/B-008/B-009 ×2; the forced-gap variant (round 2's `gap-variant.diff`); B-010 throwaway, then **durable** B-010 at the fix and with `79b4426c67`'s composable; the whole owner-scoped probe | ENV-I2 | Pass | `API-K02-real-stack/h4-*/` (`evidence.json`, screenshots, `diag-B-008.json`) | B-008 Artifacts at 0.3/3/15 s (picks 102–103 ms after the click); B-009 Pass; gap: forced pick at 107 ms with the scope null, Artifacts at 0.3/3/15 s; B-010 at the fix: `teamMembers` at +0.3 and +3 s; **B-010 with `79b4426c67`: Fail** (`artifacts`); the whole probe: 11/11 Pass (T-API, B-001…B-010) | the accepted residual (a pick while Org A is shown, during an open of Org B) is not tested: SR-020 accepts it |
| API-K03 | regression | typecheck | `pnpm typecheck` (web) | ENV-I1 | Pass | `API-K03-typecheck/web-typecheck.txt` | `production errors: 0`; test-file errors 85 = baseline; PASS | — |
| API-I05, API-I06, API-I07 | regression; AC-H2; AC-H3 | whole web suite; whole phone probe; diff | — | — | Pass (reused) | Round H | — | one flag in one composable; `chat.md` gains one paragraph; no server, stored data or rule file |

## Reading the code against SR-020

- `selectTabExplicitly` sets `pickHeldForNextScope` only when the scope key is null. `applyContextualDefault` consumes it at
  the next new non-null key. Nothing reads a token.
- Paths where the scope is null while the user can pick are all "no run shown" under SR-020's wording:
  - an open still arriving;
  - a New chat or Team draft before its first message (the selection is no run);
  - a delegated run still opening (`isSelectedChildOpening`).

  A pick there holds for the run that follows. That is the revised rule, not a gap.
- The extra line (a no-host pick applied at mount to a shown run clears the flag) matches "a pick made while a run is shown
  is ordinary": the pick is applied to that run's scope.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-H1 (SR-020) | Yes | API-K01, API-K02 | Proven | the Org-A-to-Org-B residual is accepted by SR-020 and not tested |
| AC-H2 | Yes | API-I07 | Proven | — |
| AC-H3 | Yes | API-I07 and this round's diff | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | 96% | the specs red on the base; B-008, the forced gap and B-010 on the real stack | the accepted residual | — |
| Changed-boundary execution directness | 92% | 96% | the real router: a forced gap pick and real Back navigation | — | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | real stores, guards and history | — | — |
| Environment, configuration, identity, and fixture fidelity | 92% | 92% | `env -i`, a synthetic seed, the system Chrome | load low this round; the gap was forced | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | X1–X5; red runs at the base and `79b4426c67` | — | — |
| User-surface, browser, and desktop-shell confidence | 90% | 94% | screenshots of B-008/B-009/B-010; the phone probe (Round H) | Back in the packaged desktop app not tried | — |
| Durable regression coverage quality and relevance | 92% | 95% | the spec's new cases; B-009; **B-010 (red on round 2's code)** | — | — |

- Overall post-repository confidence: 91%. Overall final confidence: 95%. Calculation: a simple average, rounded.
- Every critical acceptance criterion directly proven: `Yes`. Any final category below `90%`: `No`. Target met: `Yes`.

## Broader Validation Decision (Mandatory)

- `Required`, run: `Browser` on the desktop real stack. Only the real router shows the null scope during an open and that
  Back begins no open.

## Durable Coverage Changed In The Codebase

- `autobyteus-web/tests/e2e/owner-scoped-file-reads-probe.mjs`:
  - **B-010 (new):** Org member → Team member (settled) → Artifacts → Back. It asserts the Org's default at +0.3 s and +3 s.
    It waits on the URL, not on time, for each navigation. It uses `:not([inert])` for the Team member row, like B-009.
  - **B-009 (Round H):** unchanged.
  - Both are for the code reviewer's test-code review.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| X1–X5 spec, gap and back probe copies | Yes | copied into the clone, run, removed | removed; the clone is clean at `34ecd8c636` apart from the B-010 probe file (the same file as committed) |
| `useRightSideTabs.ts` swapped to the base / `79b4426c67` for red runs | Yes | `git checkout --` after each | restored |
| `/private/tmp/api685h` | Yes | removed by its exact name at Terminal | kept until Terminal |

## Latest Authoritative Result

- Result: **Pass**, 95%.
- Not proven, user-only or accepted risk: the Org-A-to-Org-B residual (accepted by SR-020).
- Next recipient: `/code_reviewer` (the test-code review of B-009 and B-010), then delivery.
- Notes: validated `34ecd8c636`. OBS-H-2 (Chrome for Testing) and OBS-H-3 (the `projectStore` flake) stand.

## Addendum: CR-T-001 (B-010 timing), after CRR-003

- **Changed (test code only, B-010):**
  - The preconditions are observed: the collaboration tab's label ("Org" / "Team", from the shown target's root kind) with
    its default selected, after each open.
  - "Team" on Artifacts is asserted just before Back.
  - After Back: bounded waits for the Org's scope (30 s), then for its default (10 s), then the default asserted at
    +3 s from the Org being shown.
- **API-K04** (`evidence/api-e2e/API-K04-b010-review-fix/`):
  - at `53e3884c3e` (product = `34ecd8c636`): Pass ×2 (loads 6–7);
  - with `79b4426c67`'s composable: **Fail** ("Back to the Org shows its default…"). The Team was shown before the pick,
    and the tab stayed `artifacts` through the 10 s limit.
- The result stands: **Pass**, 95%. Next: `/code_reviewer` for the re-review of B-010.

