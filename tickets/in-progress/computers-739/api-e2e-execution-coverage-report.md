# API/E2E Execution Coverage Report: Computers (autobyteus-739)

## Round

- Coverage investigation: `tickets/in-progress/computers-739/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger:
  - Round 2: from `/code_reviewer` CRR-004 Pass, after the base merge. Merge `3a662cec26` of `origin/personal` `74c8df2408` (stable 1.5.15, 736 Your VPN), then `1884520f82` (the NAS-68/69 renumbering, tests and documents only). HEAD `ffa3b05565`; product code = `3a662cec26`. The rerun plan is in the investigation's Round 2 Rerun Plan.
  - Round 1: from CRR-001, code `e180c02607`.
- Prior round reviewed: round 1 (`API-REV-001`, Pass)
- Deviations from the investigation's plan:
  - API-R00 reuses IMP-01 for the server typecheck, but my new test file needed its own run (API-R01b).
  - API-R09 (skill review) added.
  - API-E01 (an RFB typing diagnostic for my own suite) added.
  - The whole E2E suite ran twice: the app restart (v1.5.15) stopped the first run after about 10 minutes.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-739/tickets/in-progress/computers-739/evidence/` (files `API-*`; the commit is in the handoff message)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review` (proportional test-code review)
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | code `e180c02607` (HEAD `2b5b27791c`) + this round's uncommitted test files | macOS 26 arm64, Node 22.23.1 | repository suites | E2E under `env -i … HOME=<fresh temp>`; machine load 27–60 (other agents' work) |
| ENV-2 | as ENV-1 | as ENV-1, Docker Desktop 29.0.1 (16 GiB, 10 CPUs) | In-process Studio server (`startStudioE2eRuntimeServer`: the real composition, gate and routes). Plain image mocked to `autobyteus-local/chrome-vnc:739-default` (c4fa37e080ba, browser-docker 186fbd6); idle time 2 min; node image `autobyteus-local/autobyteus-server:739` (3da7b7626151) | Test vault (no valid OpenAI key); scripted AGY; Claude `api-key` mode; skills from the skills worktree `a06a1eb` |
| ENV-3 | `2b5b27791c` (code `e180c02607`), fresh `git clone --no-local` | as ENV-1 | `pnpm install --frozen-lockfile`; release-desktop's macOS ARM64 build and verify steps | no signing (runner secrets) |
| ENV-5 (round 2) | HEAD `ffa3b05565` (product code = merge `3a662cec26`) | as ENV-2 | In-process host as ENV-2 (DSK), and a built host with `dist` built at HEAD (CMP). Node image `autobyteus-local/autobyteus-server:739-r2` = the implementation's `:739` with the merged `dist` layered over its server package. Dependencies are unchanged by the merge (no lockfile or server `package.json` change); Docker Hub did not answer, so no full image build | as ENV-2 |
| ENV-4 | ENV-3's `AutoByteus.app` (1.5.15-beta.14) | as ENV-2 | isolated instance (`isolated-app start --app … --data-root /tmp/i739-*`), its own data, the test vault; the window driven over raw CDP | node setting `AUTOBYTEUS_COMPUTER_NODE_IMAGE=autobyteus-local/autobyteus-server:739`; the plain pin as shipped |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R00 | all | implementation checks | Reused IMP-01..IMP-15; round 2 also IMP-16..IMP-19 (the merge's cheap gates, meeting-point tests, rename search, NAS IDs) | — | Pass (reused) | (implementation handoff, Checks Run) | — | Code unchanged since `e180c02607` (`git diff --name-only e180c02607 HEAD` outside tickets: the panel probe only). Includes the whole unit suite (IMP-02), web suites (IMP-05/06), live PLC (IMP-08), CMP (IMP-09), migration (IMP-10), panel probe (IMP-11), browser-docker (IMP-12/13), rename search (IMP-14) |
| API-R01 | REQ-001, REQ-007 | cheap gates not run by implementation | `pnpm -C autobyteus-web codegen:check`; `pnpm -C autobyteus-web guard:web-boundary` | ENV-1 | Pass | `API-R01-cheap-gates.log` | `autobyteus-web/generated/graphql.ts is current.`; `[guard:web-boundary] Passed.` | — |
| API-R01b | all | server typecheck with the new test file | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `API-R01b-server-typecheck.log` | `test-file errors: 924 in 291 files (baseline 924 in 291 files)` | — |
| API-R03 | all, tool units | whole `test:integration`, prerequisites prepared | `pnpm -C autobyteus-server-ts test:integration:prepare && pnpm -C autobyteus-server-ts test:integration` | ENV-1 | Pass | `API-R03-server-integration-suite.log` | `Test Files  99 passed \| 21 skipped (120)`, `Tests  572 passed \| 72 skipped (644)` | The reviewer's 21 ENOENT failures came from the missing prepare step |
| API-R04 | all | whole server E2E | `env -i PATH HOME=<fresh temp> TMPDIR pnpm test:e2e` | ENV-1 | Pass | `API-R04-server-e2e-suite-excerpt.log`, `API-R04-server-e2e-suite-full.log.gz` | `Test Files  147 passed \| 194 skipped (341)`, `Tests  674 passed \| 919 skipped (1593)` | — |
| API-R05 | REQ-001 | gated exact tool lists | `env -i … RUN_CODEX_E2E=1 … codex-agent-tools-empty-list`; `env -i … SEARCH_MEMORY_LIVE_E2E=agy ANTIGRAVITY_CLI_COMMAND=<fixture> … search-memory-default-tool-live` | ENV-1 | Pass | `API-R05-gated-tool-list-suites.log` | `accepts enabled_tools: []`; `SM-agy-list … search_memory once`; `Tests  3 passed (3)` | The search found no test naming the old sandbox tools |
| API-R06 | REQ-007 (phone label) | whole phone probe | `pnpm -C autobyteus-web build:mobile-web`; `pnpm -C autobyteus-web test:e2e:mobile-shell -- --output-dir=…` | ENV-1 | Pass | `API-R06-phone-probe/API-R06-phone-probe.log`, `mobile-shell-probe.json` | `mobile-shell probe: Pass`; 131 cases `Pass` | — |
| API-R07 | REQ-007 (tool card) | `test:conversation-order` | `pnpm test:conversation-order` | ENV-1 | Pass | `API-R07-conversation-order.log` | `Tests  76 passed (76)` | — |
| API-R08 | packaging | Fresh-start desktop build | `evidence/API-R08-fresh-start-desktop-build.sh` | ENV-3 | Pass | `API-R08-fresh-start-desktop-build.log` | `install exit 0`; `[typecheck] PASS`; `build exit 0`; `prisma verify exit 0`; `[terminal-runtime] ok: node-pty spawn probe`; `present and equal to the source: …/AutoByteus.app/Contents/Resources/server/docker/system-level.json` | Signing, notarization and the signing-policy check: Not Tested (runner secrets) |
| API-R09 | AC-011, REQ-012 | the skills PR vs. the tool contracts | comparison of `autobyteus-computers/SKILL.md` (`a06a1eb`) with the tool contract and manager | ENV-1 | Pass | `API-R09-skill-vs-tool-contracts.log` | `autobyteus-sandboxes: removed`; codes identical (the only diff, `COMPUTER_NODE_IMAGE`, is the setting's name); tool names match | Its live use: API-L07 |
| API-L01 | AC-006, AC-002 | DSK-01: real `GET /rest/computers` | `env -i PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault RUN_COMPUTER_LIVE_E2E=1 COMPUTER_DESKTOP_LIVE_E2E_IMAGE=autobyteus-local/chrome-vnc:739-default COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE=autobyteus-local/autobyteus-server:739 COMPUTER_DESKTOP_LIVE_E2E_SKILLS=<skills worktree> ANTIGRAVITY_CLI_COMMAND=<fixture> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-desktop-live.e2e.test.ts --no-watch` | ENV-2 | Pass (run 5) | `API-L-desktop-live/run5/DSK-01.json`, `run5-vitest.log` | own list `{"computers":[{"computerId":"cmp_…","state":"ready"}]}`; other run `{"computers":[]}`; `readyMs` 2219 | — |
| API-L02 | AC-006, AC-004 (use) | DSK-02: real `/ws/computer-desktop`, real RFB client | as API-L01 | ENV-2 | Pass (runs 3, 5) | `run5/DSK-02.json` | View: no `dsk02view` tab, `lastUsedAt` unchanged; Control: `about:blank#dsk02control` open, `lastUsedAt` advanced | Screen 1920×1080 streamed |
| API-L03 | AC-004 (watching is not use, typing is), SCN-A2 | DSK-03: real-time idle sweep | as API-L01 | ENV-2 | Pass (runs 3, 5) | `run5/DSK-03.json` | watched: `closeCode 4502 COMPUTER_DESKTOP_DISCONNECTED` at 166 s, record and container gone; typed: `ready` after the idle window, removed 76 s after typing stopped; folders kept | Idle time 2 min (mocked) |
| API-L04 | data-contract §2.1, QR-003 | DSK-04: phone, 4404, 4429 | as API-L01 | ENV-2 | Pass (runs 2, 5) | `run5/DSK-04.json` | phone list `403 NODE_ROUTE_NOT_PERMITTED`; phone stream closed `4403`; fifth viewer `4429 COMPUTER_DESKTOP_TOO_MANY_VIEWERS`; unknown and removed `4404 COMPUTER_DESKTOP_UNAVAILABLE` | — |
| API-L05 | AC-004 (limit), SCN-A1 | DSK-05: four at once | as API-L01 | ENV-2 | Pass (runs 2, 5) | `run5/DSK-05.json` | `fourAtOnce: [ready ×4]`, `aliveAtOnce: 4`, `fifth: COMPUTER_LIMIT_REACHED`, `recordsAfterDestroy: 0` | — |
| API-L06 | AC-004 (delegated work), SCN-A3 | DSK-06: node kind, long delegated run | as API-L01 | ENV-2 | Pass (run 4 alone, run 5) | `run5/DSK-06.json` | `workedS` 255 (> 120 idle), `aliveAtAnswer: ready`, `removedAfterAnswerS` 155, `peersLeft: 0` | Model `claude-haiku-5-5` through the relay |
| API-L07 | SCN-001, SCN-A4, AC-002, AC-011 (live), REQ-012 | DSK-07: Claude agent with the skills, login handoff | as API-L01 | ENV-2 | Pass (runs 3, 5) | `run5/DSK-07.json` | `toolsUsed: [Skill, create_computer, Bash, run_in_computer, destroy_computer]`; `browserRouteUsed: true`; `firstTurnAsksToSignIn: true`; `signedInByUserTyping: true` (`POST /login` from the computer); `secretReported: true`; `destroyed: true` | Model `sonnet`; the user's typing went over the real Control stream |
| API-L08 | SCN-A5, AC-006, REQ-007; packaged risks | packaged app (isolated instance) | `AUTOBYTEUS_TEST_VAULT=… node probes/api-e2e-packaged-app-computers.mjs --app=<fresh build's AutoByteus.app> --node-image=autobyteus-local/autobyteus-server:739 --output-dir=evidence/API-L08` | ENV-4 | Pass | `API-L08/API-L08-packaged-app-computers.json`, `.log`, `API-L08-tile-connected-view.png`, `API-L08-tile-control-typed.png` | `staged system-level.json: {"present":true,"equalToSource":true}`; `PATH resolves docker in: /usr/local/bin`; plain on the shipped pin `COMPUTER_START_FAILED` after 64 s (not DOCKER_UNAVAILABLE / IMAGE_UNKNOWN); tile `Connected · View only` → `Connected · Control`; `viewTypingReached: false`, `controlTypingReached: true` | The plain failure is the release gate (DEC-008); see Residual Risks |
| API-L09 | AC-003 (Codex) | CMP-01's Codex turn with paid inference | — | — | Accepted Unverified Risk (DEC-012) | IMP-09 log | — | The test vault's OpenAI key is refused (`expired_secret_key`, checked 2026-12-07T20:38Z) |
| API-E01 | — | diagnostic of my suite's RFB typing | `evidence/API-E01-rfb-typing-diagnostic/rfb-direct.mjs`, `click.mjs` against a test container's VNC port | ENV-2 | Cause found (test) | (scripts) | Chromium's window spans x 15..960 of 1920; the first click at 960 hit the desktop (`focus: Desktop`); inside the window, typing opens the address | Fixed in the suite (runs 3, 5) |
| API-R01c | all | server typecheck at HEAD (round 2) | `pnpm -C autobyteus-server-ts typecheck` | ENV-5 | Pass | `API-R01c-server-typecheck-round2.log` | `test-file errors: 924 in 291 files (baseline 924 in 291 files)` | The NAS test changes and my DSK-06 edit |
| API-L01..L07 (round 2) | as in round 1 | the whole DSK suite on the merged code | as API-L01, with `COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE=autobyteus-local/autobyteus-server:739-r2` | ENV-5 | Pass (run 6) | `API-L-desktop-live/run6-round2/run6-vitest.log`, `DSK-0*.json` | `Tests  7 passed (7)`; DSK-06 `"computerPeers": [{"computer": true, "provider": null}]`, `workedS` 255, `removedAfterAnswerS` 155; DSK-04 403/4403/4429/4404; DSK-07 `secretReported: true` | Every case goes through the merged network admission; DSK-06 pairs through the hand-resolved `peer-pairing.ts` |
| API-L10 | AC-004 (restart), 581 AC-003 (unpair), the shared-folder rule | CMP-05, CMP-07, CMP-08 of `computer-live.e2e.test.ts` on a built host | `env -i PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault RUN_COMPUTER_LIVE_E2E=1 COMPUTER_LIVE_E2E_IMAGE=autobyteus-local/autobyteus-server:739-r2 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-live.e2e.test.ts --no-watch -t "CMP-0[578]"` | ENV-5 | Pass | `API-L10-cmp-round2/cmp-vitest.log`, `CMP-05.json`, `CMP-07.json`, `CMP-08.json` | `Tests  3 passed \| 5 skipped (8)` | The real start path, `peer-directory.ts` removal on unpair and on the start sweep |
| API-L11 | AC-006 | the computers panel probe (both sides changed the file) | `node autobyteus-web/tests/e2e/computers-panel-probe.mjs --image=autobyteus-local/chrome-vnc:739-default --output-dir=…` | ENV-5 | Pass | `API-L11-panel-probe-round2/evidence.json`, `panel-probe.log`, `CP-*.png` | `"result": "Pass"`, `"failures": []` | Reruns IMP-11 at HEAD |

Suite runs that were not valid evidence (in the progress log):
- Run 1: the in-process host had no node identity readiness.
- Run 2: my click position, a record race and the host address.
- Each cause was in the test, not the product, and was fixed before runs 3 to 5.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-R00 (unit, IMP-14 search), API-R03, API-R04, API-R05 | Proven | — |
| AC-002 | Yes | API-R00 (PLC-01), API-L01, API-L07 | Proven (plain computer on the local base; see release gate) | — |
| AC-003 | Yes | API-R00 (CMP-01..05), API-L06 | Proven, except the Codex paid-inference turn | **Accepted Unverified Risk (DEC-012)**: the relay carried Codex's call to OpenAI and back (IMP-09); 581 proved a Codex turn through this relay code |
| AC-004 | Yes | API-L02, API-L03, API-L05, API-L06, API-R00 (PLC-03/04, CMP-04/06/07) | Proven | — |
| AC-005 | Yes | API-R00 (PLC-02) | Proven | — |
| AC-006 | Yes | API-L01, API-L02, API-L04, API-L08, API-R00 (IMP-11) | Proven | — |
| AC-009 | Yes | API-R00 (IMP-12, IMP-13, IMP-14) | Proven for the built image; publishing is DEC-008 | — |
| AC-010 | Yes | API-R00 (IMP-10, migration unit tests) | Proven | — |
| AC-011 | Yes | API-R09, API-L07 | Proven | — |
| AC-012 | Yes | review of data-contract §8 against API-L04 (owner-only gate), PLC-01 (loopback screen port, no credential), CMP-03 (value scan) | Proven | — |
| QR-001 | — | API-L01 (2.2 s), PLC-01 (3.2 s) | Proven (≤ 30 s) | — |
| QR-002 | — | IMP-09 (8.9 s), API-L08 (about 10 s) | Proven (≤ 90 s) | — |
| QR-003 | — | PLC-01, API-L04 | Proven | — |
| QR-004 | — | PLC-01 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | Every critical AC proven; the Codex part accepted (DEC-012) | — | — |
| Changed-boundary execution directness | 80% | 95% | Real gate, routes, RFB stream, Docker, the packaged Electron renderer and embedded node | — | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | Real models (Claude, haiku), real relay, the real Studio window in a package | The in-process host mocks only the plain image and the idle time (TESTING.md § Computers) | — |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | Local base and node images built from this branch; fresh-start package; isolated instance | The published base and the pin do not exist yet: plain computers on the shipped pin fail (DEC-008 release gate; delivery's step 11 check) | Re-run API-L08's plain path after publish and pin |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | Idle with View open and Control typing, the limit, phone refusal, 4404/4429/4502, delegated keep-alive, migration (reused) | — | — |
| User-surface, browser, and desktop-shell confidence | 80% | 95% | IMP-11 rendered states; API-L08 in the packaged app; the phone probe | — | — |
| Durable regression coverage quality and relevance | 85% | 95% | New gated suite DSK-01..07 green in one run; existing suites reused | Needs Docker Desktop, local images and the vault | — |

- Overall post-repository confidence: 81%
- Overall final confidence: **95%** (simple average)
- Every critical acceptance criterion directly proven, apart from accepted-risk parts: `Yes` (AC-003 Codex inference, DEC-012)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the release gate (below)

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Live API`, `Lifecycle`, `Worker or Distributed` (the node kind), `Project Desktop Validation` (the packaged app), `Browser` (the phone probe)
- Gap closed:
  - The real `/ws/computer-desktop` and `/rest/computers` through the gate.
  - Real-time idle removal; the limit with four alive.
  - A long delegated run.
  - The skill driving the browser with a real model.
  - The packaged app's PATH, staged pin and real Studio route.

## Desktop Application Validation

- Approach: an isolated instance of the fresh-start build. Its window was driven over raw CDP (the packaged window offers no `Browser` domain): rows, Open computer, the tile's mode button, and real mouse and key input on the noVNC canvas.
- Web-equivalent cases: API-L01..L04 (routes), IMP-11 (panel). Shell-specific: API-L08 (PATH, staged file, embedded node).
- Effect on the running desktop application: None. The user's AutoByteus was untouched; the instance used its own data root under `/tmp`, removed afterwards.

## Persisted-Data Transition Checks

- Approved decision: `Migration Required` (DEC-004 A).
- Cases: IMP-10 (MIG-01 live, twice) and the migration unit tests (IMP-02), reused. Code unchanged.
- Version-specific runtime fallback observed: `No`.

## Compatibility / Legacy Scope Check

- Backward compatibility in scope: `No`.
- Old tool names, codes and setting: absent (IMP-14; API-R05 search).
- The removed `ENABLE_REMOTE_COLLABORATION` switch (gone on the base) is not used by my new suite.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added: `Yes`

| Path / Test | Change | Case IDs |
| --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts` (new; gated `RUN_COMPUTER_LIVE_E2E=1` + `COMPUTER_DESKTOP_LIVE_E2E_IMAGE`, `ANTIGRAVITY_CLI_COMMAND`; DSK-06/07 also the vault and `…_NODE_IMAGE` / `…_SKILLS`). Round 2: DSK-06 also asserts the computer peer's `provider: null` | Added (round 1), Updated (round 2) | API-L01..L07 |

- Ticket probe (temporary, not a repository suite): `tickets/in-progress/computers-739/probes/api-e2e-packaged-app-computers.mjs`.
- Added paths attached for proportional test-code review: `Yes`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Plain computer image | `computer-images.js` mocked in the in-process host to the local base | The published base with the switch does not exist yet (DEC-008) | Covered by TESTING.md's method; recheck after publish |
| Idle time | `COMPUTER_LIMITS.idleMinutes` mocked to 2 | Real-time proof without 30-minute waits | The constant itself is unit-tested |
| The host's advertised address | a reserved port named in `.env`, forwarded to the in-process server's port | The shared helper listens on a random port and the base URL is read once at start | Pairing over Docker is unchanged (CMP, API-L08 real) |
| Evaluator in DSK-01..06 | scripted AGY calling the real tools | Deterministic tool calls | DSK-07 and API-L08 use real models |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Computer containers | Yes | destroy, idle removal, the suite's failsafe by exact name, the probe's failsafe | `docker ps -a --filter label=autobyteus.computer` empty after every run |
| Diagnostic containers (API-E01) | Yes | `docker rm -f -v` | none left |
| Isolated instances and data roots | Yes | `isolated-app stop`; data roots under `/tmp/i739-*` removed. One stray instance from a probe parse error was stopped by its ID | `isolated-app list` shows none of mine |
| Fresh-start clone `/tmp/cmp739api/fresh`, logs `/tmp/cmp739api` | Yes | removed after the evidence was copied | removed |
| Image `autobyteus-local/autobyteus-server:739-r2` (round 2) | Yes | kept with the implementation's images for delivery's reruns; remove with them | kept |
| Local images `autobyteus-local/chrome-vnc:739-default`, `:739-zh`, `autobyteus-local/autobyteus-server:739` | No (implementation's, kept for reruns) | kept for the test review round and delivery's step-11 checks | kept |

## Residual Risks

- **Release gate (DEC-008, step 11):** the shipped pin is the old base. In the packaged app a plain computer ends `COMPUTER_START_FAILED` after its 60 s readiness wait (API-L08), as expected. After the founder publishes browser-docker 1.5.0 and the pin moves, delivery reruns API-L08's plain path, or `plain-computer-live` with the published base, before release.
- **Build-only release run:** `pnpm release:test` is delivery's, before the merge (RELEASE.md). The gate's file lists changed: a renamed test file in `nuxt.config.ts` and `tsconfig.cross-package-tests.json`. The local fresh-start build passes.
- **Note for the reviewer:** "another run's computer answers 4404" is not the contract. data-contract §2.1 says the owning run is not checked. I tested the contract: another run lists none (DSK-01), and unknown or removed computers answer 4404 (DSK-04).
- FU-739-06 (new, not urgent): an isolated instance's default data root is too deep for the node's control socket on macOS.

## Latest Authoritative Result

- Result: **`Pass`** (round 2, after the base merge)
- Accepted Unverified Risk: AC-003's Codex paid-inference turn (**DEC-012**).
- Round 2:
  - The meeting point of 736's routed provider and 739's computer pairing is proven live (DSK-06 `provider: null`).
  - Every DSK case passes on the merged gate.
  - CMP-05/07/08 pass on a built host.
  - The panel probe passes.
  - Still valid by the plan: the whole suites, the phone probe, the fresh-start build, the skill review, the packaged app.
- Evidence decisions requested: CMP-01 Codex, 2026-12-07 → DEC-012.
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
