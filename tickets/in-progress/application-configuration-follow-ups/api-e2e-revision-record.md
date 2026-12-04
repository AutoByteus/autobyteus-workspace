# API/E2E Revision Record — application-configuration-follow-ups (autobyteus-39)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer / `code-review-report.md` (CRR-002) / Round A, round 1 | SR-001, SR-002, ARCH-REV-001, IR-001, IR-002, CRR-001, CRR-002 | N/A | Pass / 95% |
| API-REV-002 | Code Reviewer / `code-review-report.md` (CRR-005) / Round B, round 1 | SR-004, SR-005, ARCH-REV-002, ARCH-REV-003, IR-003, IR-004, CRR-004, CRR-005 | N/A (first Round B result; Round A was `Pass` / 95%) | Fail / 89% |
| API-REV-003 | Code Reviewer / `code-review-report.md` (CRR-007) / Round B rerun, round 2 | SR-006, ARCH-REV-004, IR-005, CR-005, CR-006, CRR-006, CRR-007 | Fail / 89% (API-REV-002: F-1, F-2) | Fail / 91% (F-1 and F-2 fixed; F-3 new) |
| API-REV-004 | Code Reviewer / `code-review-report.md` (CRR-009) / Round B rerun 2, round 3 | CR-007, CRR-008, IR-006, CRR-009 | Fail / 91% (API-REV-003: F-3) | Pass / 93% |
| API-REV-005 | Code Reviewer / `api-e2e-test-review-report.md` (CRR-010, test-code review `Fail`) / Round B rerun 3, round 4 | CRR-009, CRR-010 | Pass / 93% (API-REV-004) | Pass / 93% (TR-001, TR-002 fixed) |
| API-REV-006 | Code Reviewer / `code-review-report.md` (CRR-012 Pass, IR-007 and FU-014) / Round B rerun 4, round 5 | SR-007, SR-008, ARCH-REV-006, IR-007, CRR-011, CRR-012, DR-002 | Pass / 93% (API-REV-005) | Pass / 94% |

## Revision Entries

### API-REV-001 — Round A baseline: application pages isolated from the node (real Electron, real Chromium, built server, whole integration suite)

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-follow-ups/code-review-report.md` (CRR-002 Pass), round 1
- Triggering finding or case IDs: CRR-002 Pass; implementation handoff "Downstream Coverage Hints" and "Still Required": the Electron desktop run (AC-001…AC-007), the two escalation triggers, the AC-006 devkit run, the whole `test:integration`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, ARCH-REV-001, IR-001, IR-002, CRR-001, CRR-002
- Why this baseline or coverage/execution revision was recorded: first API/E2E validation of Round A; the design left the Electron-specific premises (`Origin: null` from the sandboxed frame, the desktop's credential attacher on that frame) and the maintained apps to this stage
- Coverage decisions or durable test paths changed:
  - Added `autobyteus-server-ts/tests/e2e/applications/application-page-isolation.e2e.test.ts` (built server, real worker and sockets; 8 cases; mutation-checked)
  - Added `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` and the script `test:e2e:application-page-isolation` in `autobyteus-web/package.json` (promotes the implementation's IMP-11 and adds the top-level, reload and removal cases)
  - Updated `TESTING.md` with two general rules learned running Electron in a root container
  - Ticket-owned automation (not repository coverage): `probes/API-desktop-probe.mjs`, `probes/API-desktop-lib.mjs`, `probes/devkit-owner-credential-preload.mjs`
- Cases added, changed, removed, or rechecked: planned `API-01…API-06`, `API-10`, `API-11`, `API-12`, `API-20…API-26`; added `API-10m`, `API-21-top-level`, `API-23-extension`, `API-24-failload`; the plan's `API-40` (fresh-start build) was replaced by the release build command run on this commit (`API-20`, `BUILD_EXIT=0`), since no build-input path changed
- Commands, environment, fixture, or broader-validation delta: not applicable (first round). Environment: Linux aarch64 container, root for build and repository suites; Electron run as unprivileged uid 20391 with the Chromium sandbox on, in an owned Xvnc display; fake LM Studio model; devkit credential by preload

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all, including Plan Updates During Execution), `api-e2e-execution-coverage-report.md` (all), `api-e2e-test-progress.md`, `follow-ups.md` (FU-001…FU-003), `evidence/API-*`
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Pass`, overall final confidence 95% (every category 93–97%)
- New or remaining failure IDs: none. Pre-existing, out of scope, recorded: FU-001 (quarantined app, unreachable setup page), FU-002 (the devkit cannot authenticate), FU-003 (Electron's stderr names a failed frame URL); `NAS-07` and `NAS-29` (container)
- Recommended owner: `/code_reviewer` for proportional test-code review of the two new durable files; the Solution Designer for the follow-ups
- Remaining risks, blocked evidence, or untested scope: only Linux arm64 Electron was run; the model is emulated; the devkit's credential is attached by preload; the extension page was planted rather than installed from the signed catalog; the stderr line of FU-003

### API-REV-002 — Round B baseline: `autobyteus-app config`, secrets of gone applications, setup header (real terminal, host under write load, built Studio, rendered probe, whole integration suite)

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-follow-ups/code-review-report.md` (CRR-005 Pass), Round B, round 1
- Triggering finding or case IDs: CRR-005 Pass; the implementation handoff's "Downstream Coverage Hints" and "Still Required": the TTY path, `config` under write load (the design's escalation trigger), AC-010…AC-012 in Studio, AC-013 rendered, the whole `test:integration`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-004, SR-005, ARCH-REV-002, ARCH-REV-003, IR-003, IR-004, CRR-004, CRR-005
- Why this baseline or coverage/execution revision was recorded: first API/E2E validation of Round B
- Coverage decisions or durable test paths changed:
  - Added `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (real pseudo-terminal, 8 cases; 4 red until F-1 is fixed) and its name in the devkit `test` script
  - Added `API-31` to `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` (a deleted application folder, a single-application reload of a deleted app, a deleted package folder)
  - Added `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` and the script `test:e2e:application-setup-header`
  - Ticket-owned: `probes/API-B-config-load-probe.mjs` (a timing measurement, not a durable test)
- Cases added, changed, removed, or rechecked: planned `API-B01…API-B16`; `API-B15` (packaged devkit outside the repository, optional) `Not Tested`; the gated real-host shutdown E2E added to `API-B05`
- Commands, environment, fixture, or broader-validation delta: Round A's Electron build was not repeated (no shell change); my Round A build output under `autobyteus-web/resources/` and `electron-dist` was removed because the demo-coverage web spec reads it (FU-005)

#### Prior Failure Resolution

None (Round A had no open failure).

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Round B part), `api-e2e-execution-coverage-report.md` (Round B part above Round A's record), `api-e2e-test-progress.md`, `follow-ups.md` (FU-008, FU-009), `evidence/B-*`
- Prior result and confidence: N/A for Round B (Round A: Pass, 95%)
- Current result and confidence: `Fail`, overall final confidence 89% (requirement proof 85%, failure and edge-case evidence 80%)
- New or remaining failure IDs: F-1 (hidden prompt puts arrow keys, Delete, Ctrl-D and Ctrl-U into the secret; `Local Fix`), F-2 (busy lines while the host's agents work: 8 of 146 commands; the design's trigger; `Design Impact` for the Solution Designer)
- Recommended owner: F-1 implementation engineer; F-2 Solution Designer
- Remaining risks, blocked evidence, or untested scope: only Linux; the terminal was a pseudo-terminal in a container; the model of the load probe is fake; the packaged devkit outside the repository not run; the gated shutdown E2E cannot pass in this container (FU-009)

### API-REV-003 — Round B rerun: the fixes of F-1 (`HiddenLineEditor`) and F-2 (the 5 s wait on a locked application database), DEC-009 rendered

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-follow-ups/code-review-report.md` (CRR-007 Pass for IR-005), Round B rerun, round 2
- Triggering finding or case IDs: CRR-007 Pass; API-REV-002's F-1 (fixed by CR-005) and F-2 (fixed by CR-006 / SR-006 / ARCH-REV-004); the reviewer's list: the unchanged B-11 load probe (0 busy answers and 0 host busy lines expected), the B-10 terminal tests in a real pseudo-terminal, AC-013 rendered (the card pill and the entry gate, settings-only, slots-only, both, both locales: DEC-009, my FU-008), the busy-lock CLI case after the 5 s wait, and "rerun only what the delta reaches"
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-006, ARCH-REV-004, IR-005, CR-005, CR-006, CRR-006, CRR-007
- Why this coverage/execution revision was recorded: the delta (25 files: the devkit's hidden prompt, `openApplicationDatabase` and its seven consumers, the web setup header, docs) made API-REV-002's `B10`, `B11` and `B13` results stale and added claims no case covered
- Coverage decisions or durable test paths changed:
  - Updated `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (8 → 28 cases): 15 exact-value cases for the editor's rules, a split escape sequence, a split multi-byte character, Ctrl-D on an empty line; **5 bare-Escape cases, red on the code under test (F-3)**; the pty driver interrupts a command that did not reach the expected output
  - Added `autobyteus-application-devkit/tests/application-config-lock-wait.test.mjs` (a lock waited out, a lock held past the wait refused with the fixed line) and its name in the devkit `test` script; proven by a negative control on the built server
  - Updated `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` (the card pill, the entry gate, the starting canvas, both locales, loading)
  - Ticket-owned: `probes/API-B-config-load-probe.mjs` gained `--mode=holds` (an exclusive lock on every application database while the host's agents work), the feeder statistics and the host-side read; its default mode is unchanged
- Cases added, changed, removed, or rechecked: rerun `API-B01…B05`, `B10`, `B11`, `B13`, `B14` (reread); added `API-B10-wait`; reused `API-B12`, `B16`; `API-B15` stays `Not Tested`. Failures outside the change were run on the base `9cd1281f13` (FU-009, FU-010, FU-011: urgent rows; all fail there with the same error)
- Commands, environment, fixture, or broader-validation delta: the base commit built in a detached worktree (`pnpm install --frozen-lockfile --offline`, `test:integration:prepare`); the Node of the desktop shell checked directly (`ELECTRON_RUN_AS_NODE=1`, Electron 42.11.16 = Node 24.19.0, the busy wait honoured); same container, root

#### Prior Failure Resolution

- **F-1** (API-REV-002; the hidden prompt put arrow keys, Delete, Ctrl-D and Ctrl-U into the secret): **resolved and verified.** The four red cases are green; 15 cases prove the exact saved value for 12 editing keys; `B-rerun-10-terminal-tests.log` (23 of 23 before the Escape cases were added)
- **F-2** (API-REV-002; 8 of 146 commands busy while the host's agents worked; the design's escalation trigger): **resolved and verified.** The unchanged probe: 0 busy answers in 163 commands, 0 host busy lines, `orphanEntries` 0. The host side: twelve 1.5 s exclusive locks gave 0 failed calls on the fixed build and 117 on the base build; the CLI's lock-wait file passes 2 of 2 and fails 2 of 2 without the wait. No Design Impact
- **FU-008** (API-REV-002 observation; the card pill and the entry gate said "launch setup" for a settings-only app): **resolved by DEC-009 and verified rendered** in both locales

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (the rerun plan and its plan updates, at the top), `api-e2e-execution-coverage-report.md` (the rerun part above the first run's), `api-e2e-test-progress.md`, `follow-ups.md` (FU-010, FU-011 urgent; FU-012 taken into this ticket; FU-008 and FU-009 annotated), `evidence/B-rerun-*`
- Prior result and confidence: `Fail` / 89% (API-REV-002)
- Current result and confidence: `Fail`, overall final confidence 91% (requirement proof 88%, failure and edge-case evidence 88%)
- New or remaining failure IDs: **F-3** (a bare Escape key at the hidden prompt swallows the next typed character or the first Enter, and the command still prints `Set`; `Local Fix`; first filed as FU-012, taken into this ticket by the Solution Designer's ruling)
- Recommended owner: F-3 implementation engineer, through failure-origin review by `/code_reviewer`
- Remaining risks, blocked evidence, or untested scope: only Linux; the terminal is a pseudo-terminal in a container with emulated key timing; the load and holds probes use a fake model; the Electron window was not run for the header or the lock; the packaged devkit outside the repository was not run; the gated shutdown E2E cannot pass in this container (FU-009); the synchronous wait can stall the host's event loop for up to the hold (the design's accepted residual risk: health 1.5 s under a 1.5 s lock)

### API-REV-004 — Round B rerun 2: F-3 fixed (a bare Escape key at the hidden prompt has no effect)

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-follow-ups/code-review-report.md` (CRR-009 Pass, a Targeted Delta Review of IR-006), Round B rerun 2, round 3
- Triggering finding or case IDs: CRR-009 Pass; API-REV-003's F-3 (CR-007); the reviewer's list: `API-B10` (`application-config-terminal.test.mjs`, all 28 cases in the real pseudo-terminal); nothing else is reached by the delta
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: CR-007, CRR-008, IR-006, CRR-009
- Why this coverage/execution revision was recorded: the delta (`git diff --name-only 4d90554c67 012edc4ef5 -- . ':!tickets'`: `hidden-line-editor.ts` and its unit test) made `API-B10` of API-REV-003 stale; every other case is not reached (`reusing-test-results.md`)
- Coverage decisions or durable test paths changed: none; the five bare-Escape cases added in API-REV-003 (cases 22-26 of `application-config-terminal.test.mjs`) are the regression check and are now green. A throwaway exploration of eleven more reflex keys was run and deleted
- Cases added, changed, removed, or rechecked: rerun `API-B10` (28 of 28), the whole devkit script (`API-B02`, 68 of 68 with none skipped); added `API-B10-explore` (throwaway, evidence only); reused every other case of API-REV-003
- Commands, environment, fixture, or broader-validation delta: devkit rebuilt with `pnpm build` (the build is byte-identical to the implementation's: sha1 `51cf242d17`); the same Linux aarch64 container, root; no tmux, screen, expect or pyte exists here for a terminal-emulator run

#### Prior Failure Resolution

- **F-3** (API-REV-003; a bare Escape key swallowed the next typed character or the first Enter, and the command printed `Set`): **resolved and verified.** The five red cases (`abc`, Esc, `de` → `abcde`; Esc first; `Ocd`; `[x`; Esc then Enter) are green with exact saved values; the 23 other cases stay green, among them the sequence split across two writes (case 21) and Alt-b (case 13); eleven more reflex keys behave as intended (`B-rerun2-10-reflex-key-exploration.log`). Evidence: `B-rerun2-10-terminal-tests.log`, `B-rerun2-02-devkit-tests.log`. The accepted limit: an ESC separated from its `[` by a pause reads as a bare Escape followed by text
- F-1, F-2, FU-008 (API-REV-002/003): verified in API-REV-003, not reached by this delta

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (the rerun 2 plan, at the top), `api-e2e-execution-coverage-report.md` (the rerun 2 part, above the rerun's), `api-e2e-test-progress.md`, `follow-ups.md` (FU-012 resolved), `evidence/B-rerun2-*`
- Prior result and confidence: `Fail` / 91% (API-REV-003)
- Current result and confidence: `Pass`, overall final confidence 93% (every category 90–95%; the lowest is environment fidelity at 90%: a Linux container only)
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer` for proportional test-code review (the carried classification is Medium / High, route Code Review): the three durable files of Round B (`application-config-terminal.test.mjs`, `application-config-lock-wait.test.mjs` with its name in the devkit `package.json` test script, the extended `application-setup-header-probe.mjs`)
- Remaining risks, blocked evidence, or untested scope: only Linux; the pseudo-terminal's key bytes are written by hand and its timing is emulated; the packaged devkit outside the repository was not run; the gated shutdown E2E cannot pass in this container (FU-009, also on the base); FU-010 and FU-011 (urgent, sent) are not this ticket's; the synchronous busy wait can stall the host for up to the hold (the design's accepted residual risk)

### API-REV-005 — Round B rerun 3: the test-code corrections of CRR-010 (TR-001, TR-002)

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-follow-ups/api-e2e-test-review-report.md` (CRR-010 `Fail`: two `Local Fix` findings owned by API/E2E), Round B rerun 3, round 4
- Triggering finding or case IDs: TR-001 (stale and duplicate cases in `application-config-terminal.test.mjs`), TR-002 (a non-deterministic timing assertion in `application-config-lock-wait.test.mjs` case 2); non-blocking: the comment of `API-31`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: CRR-009, CRR-010 (product code unchanged: `421cc837a6`)
- Why this coverage/execution revision was recorded: the reviewer found two weaknesses in my durable tests; product behavior and results are unchanged
- Coverage decisions or durable test paths changed:
  - `application-config-terminal.test.mjs`: the four loose control-key cases removed (28 → 24); their keys were already in the exact-value table
  - `application-config-lock-wait.test.mjs`: case 2 measures the wait inside the locked run (from the command's `Secret vault:` line to its exit, at least 5000 − 500 ms); no unlocked timing baseline; `startCli` records `openedAt()`; a diagnostic prints the measured wait
  - `application-configuration.e2e.test.ts`: one comment corrected (D's and E's)
- Cases added, changed, removed, or rechecked: rerun `API-B10` (24 of 24) and `API-B10-wait` (2 of 2, with a negative control: 0 of 2 without the wait); everything else reused
- Commands, environment, fixture, or broader-validation delta: none; the same container; the negative control mutated and restored the built server file

#### Prior Failure Resolution

- **TR-001:** resolved. Evidence: `B-rerun3-10-terminal-tests.log` (24 of 24; the four keys are asserted by the exact-value cases)
- **TR-002:** resolved. Evidence: `B-rerun3-10-lock-wait-tests.log` (`the command refused 5209 ms after its data dir was open (the bound is 5000 ms)`, 2 of 2) and `B-rerun3-10-lock-wait-negative-control.log` (`the command refused 30 ms after its data dir was open: it did not wait the 5000 ms bound out`, 0 of 2)

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (the rerun 3 plan, at the top), `api-e2e-execution-coverage-report.md` (the rerun 3 part, above rerun 2's), `api-e2e-test-progress.md`, `evidence/B-rerun3-*`
- Prior result and confidence: `Pass` / 93% (API-REV-004)
- Current result and confidence: `Pass`, overall final confidence 93%
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer` for the second pass of the test-code review
- Remaining risks, blocked evidence, or untested scope: as API-REV-004; the implementation's own busy-lock case overlaps lock-wait case 2 (the reviewer's note; both kept)

### API-REV-006 — Round B rerun 4: the merged base and `config` through the engine boundary

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-follow-ups/code-review-report.md` (CRR-012 Pass for IR-007 and FU-014), Round B rerun 4, round 5
- Triggering finding or case IDs: Delivery's `DR-002` (the base merge blocked as a Design Impact: the command imported the server, which the base's autobyteus-45 no longer lets the devkit do), answered by SR-007 and SR-008 (ARCH-REV-006 Pass); IR-007 implements them on the merged base. The reviewer's list: AC-009 through a real engine (a built server folder and, if possible, an installation), the capability refusal on an engine without the export, list/set/set-secret/clear, the busy and lock-wait cases, the secret in no output, argv or log, stdout carrying only the command's lines, my terminal and lock-wait tests under `test:engine-config`, AC-010 with the `update` kind
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-007, SR-008, ARCH-REV-006, IR-007, CRR-011, CRR-012, DR-002 (merge `f3dc779d18`; code `f9d039de28`; FU-014 `822638dd26`; commit tested `6a7f979178`)
- Why this coverage/execution revision was recorded: the command's boundary and the base under it both changed; the earlier results had to be sorted by what the delta reaches (`reusing-test-results.md`, four groups) and the new boundary proven on real engines
- Coverage decisions or durable test paths changed:
  - No repository test file added or changed by me. The implementer's engine-boundary tests ran (plain gate 99/99, `test:engine-config` 32/32 including my terminal and lock-wait files unchanged)
  - Ticket-owned automation added: `probes/API-B20-config-engine-scenarios.mjs` (18 checks), `probes/API-B21-engine-installations.mjs` (an older engine, 6 checks; a packaged installation, 15 checks); changed: `probes/API-B-config-load-probe.mjs` (through `--autobyteus <server folder>`, `APP_ENV=test`)
- Cases added, changed, removed, or rechecked: added `API-B20`, `API-B21`, `API-B22`, `API-B23`; rerun `API-B02`, `API-B03`, `API-B04`, `API-B05` (`API-29`, `API-31`, `API-46-11`, page isolation), `API-B10`, `API-B10-wait`, `API-B11` (3 samples), `API-B13`, `API-B14`; `API-B24` folded into the plain gate (case 8, cases 11–14) and `API-B20` S3; reused API-REV-002…005 for what the delta does not reach
- Commands, environment, fixture, or broader-validation delta: the engine is now the built server folder (`--autobyteus`), an older engine from a detached worktree of `76049d5fe1` and an extracted Linux AppImage of the merged build; `APP_ENV=test` for commands and hosts that share a data dir (autobyteus-623); TESTING.md Rule 13 for the installation

#### Prior Failure Resolution

- None open from API-REV-005 (Pass). The two failures seen on this commit (`FU-013`, `FU-010`) fail on the base alone (`B-rerun4-30-failures-on-base.log`) and are already recorded and sent; the new row `FU-015` (the base's engine tests leave temp folders) is not urgent

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (the rerun 4 plan, at the top), `api-e2e-execution-coverage-report.md` (the rerun 4 part, above rerun 3's), `api-e2e-test-progress.md`, `follow-ups.md` (`FU-015`), `evidence/B-rerun4-*`
- Prior result and confidence: `Pass` / 93% (API-REV-005)
- Current result and confidence: `Pass`, overall final confidence 94% (below the 95% target: the packaged proof is Linux aarch64 only, the terminals are pseudo-terminals)
- New or remaining failure IDs: none (the two base failures are `FU-010`, `FU-013`)
- Recommended owner: `/code_reviewer` for the proportional test-code review of the cumulative package (High risk), with one non-blocking note: `application-config-engine.test.mjs` leaves `abx-config-engine-*` temp folders
- Remaining risks, blocked evidence, or untested scope: macOS and Windows installations and terminals; the Electron window of the merged build was not launched this round; a real model under `config`

Keep prior entries. Add a new entry for later rework instead of rewriting history, except to correct a factual error.
