# API/E2E Revision Record — conversation-order-688 (autobyteus-688)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation engineer, `implementation-handoff.md` IR-001 (Part A, direct route), round 1 | SR-011, IR-001 | N/A | Pass / 94% |
| API-REV-002 | Code reviewer, `code-review-report.md` CRR-002 Pass (Part B), round 1 of Part B | IR-005, IR-006, CRR-002, DEC-014 | N/A (Part B) | Fail (F-API-2 … F-API-5) |
| API-REV-003 | Code reviewer, CRR-004 Pass (IR-007), round 2 of Part B | IR-007, CRR-004, DEC-016, DEC-017, DEC-018, SR-019, SR-020 | Fail (F-API-2 … F-API-5) | Fail (F-API-6, F-API-7); interim |
| API-REV-004 | Code reviewer, CRR-006 Pass (IR-008), round 3 of Part B | IR-008, CRR-005, CRR-006, DEC-016, DEC-017, DEC-019 | Fail (F-API-6, F-API-7) | Fail (F-API-8, F-API-9) |
| API-REV-005 | Code reviewer, CRR-008 Pass (IR-009), round 4 of Part B | IR-009, CRR-007, CRR-008 | Fail (F-API-8, F-API-9) | Pass |
| API-REV-006 | Code reviewer, CRR-012 Pass (IR-010 merge, IR-011), round 5 of Part B | IR-010, IR-011, CRR-011, CRR-012, DEC-020 | Pass | Fail (F-API-10, F-API-11, intermittent) |
| API-REV-007 | Code reviewer, CRR-013 (failure-origin review of API-REV-006), round 6 of Part B | CRR-013 | Fail (F-API-10, F-API-11) | Fail (F-API-10: path found; F-API-11 resolved) |
| API-REV-008 | Code reviewer, CRR-015 Pass (IR-012), round 7 of Part B | IR-012, CRR-014, CRR-015 | Fail (F-API-10) | Pass |
| API-REV-009 | Code reviewer, CRR-017 Pass (merge `649ed9c482`), round 8 of Part B | IMP-28, CRR-016, CRR-017 | Pass | Pass |
| API-REV-010 | Delivery engineer, the base-probe evidence request, round 9 of Part B | `649ed9c482` | Pass | Pass (FU-006) |

## Revision Entries

### API-REV-001 — Part A baseline

- Trigger: IR-001 (`15a626a095`), Part A, direct route (Medium / Low). API/E2E round 1.
- Triggering finding or case IDs: none (baseline); API-01 … API-06.
- Durable test paths changed (`16cd2d4d70`): MS-E2E-005 in `message-sender-built-server.e2e.test.ts`. The suite's nodes carry the scripted AGY CLI.
- Cases: API-01 … API-06 run; AC-A4 is delivery's.

#### Prior Failure Resolution

None.

- Canonical artifacts: the coverage investigation, the execution report, `api-e2e-test-progress.md`, `evidence/API/`.
- Prior result and confidence: N/A. Current: Pass, 94%.
- New or remaining failure IDs: none. The whole phone probe is 122/122.
- Observation for Part B: F-4 was already reachable on standalone runs through the cross-run delivery (see the execution report).
- Recommended owner: delivery (the merge waits for the PM's word on beta.6, SR-011).
- Remaining risks: F-1's direct post isn't driven on a built node; DEC-010's untested phone shapes.

### API-REV-002 — Part B round 1: the suites rewritten to the history read; four product findings

- Trigger: CRR-002 Pass for Part B (code `6819358de4`). DEC-014: the IMP-18 server suites and IMP-19 web probes move to `agentRunHistoryPage`.
- Durable test changes: `c335d858bb` (128 files) and `511d082d47` (two-server `receives` and peer reads, the order-aware member turn end, the peer-switch evidence values). Two-server suite 62/62.
- Result: Fail. F-API-2 (switch markers missing from an active run's view), F-API-3 (a Team member's stream opened before its start never goes live), F-API-4 (a stored failed tool call loses its result), F-API-5 (Org root: a delegated Team member's failed-start error card missing). F-API-1 closed (not a defect).
- Open: Q-1 (the sidebar's member-open failure path), an evidence decision on the live-provider suites, the remaining web reworks.
- Recommended owner: the code reviewer (failure-origin review).


### API-REV-003 — Part B round 2: the F-API fixes rechecked; DEC-016 probed

- Trigger: CRR-004 Pass (code `dcd3419f89`, IR-007; review `dc76ec37c6`). DEC-016 (Q-1), DEC-017 (live evidence), DEC-018 (F-API-5).

#### Prior Failure Resolution

| Prior ID | Rerun | Result |
| --- | --- | --- |
| F-API-2 | RS-01 … RS-09, MS-01 … MS-05, MH-01 … MH-06, PRS-01/02 | Pass |
| F-API-3 | CF-005, PNI-02 (PNI-01/03 too) | Pass |
| F-API-4 | AGY MCP tool calls, live and in reopened history | Pass, after the shared history-entry helpers read `result` from every outcome frame (server and web helpers) |
| F-API-5 / DEC-018 | DTL-003 restated: the card on the member's own stream, unnumbered, not on the Team stream, not stored | Pass (Org root; the Agent and Team roots cannot place a failing copy member: see the report) |

- New finding: F-API-6 (DEC-016 not met: a Team member's open commits before its stream's first snapshot; a refused open shows no error or Retry and does not keep the earlier selection). Evidence `evidence/API-B2/F-API-6-member-open-before-first-snapshot.txt`.
- Durable test changes this round: `delegated-team-lazy-member-activation` (DTL-003), `tests/helpers/history-entries.ts` and the web's `history-entries.mjs` (outcome results), `task-agent-sibling-sidebar-probe.mjs` and its fixture (C-6, 461 tree, DEC-016; SIBLING-004 new), `fixtures/agent-stream-emulation.mjs` (new), `agent-org-draft-retention-probe.mjs`, `event-monitor-file-preview-probe.mjs`, `interrupt-result-presentation-probe.mjs`, `delegated-copies-large-hub-probe.mjs` (member streams).

### API-REV-004 — Part B round 3: F-API-6/7 fixed; F-API-8 (Org member view), F-API-9 (member stream reconnects after 4401)

- Trigger: CRR-006 Pass (code `c9572600a4`, IR-008, web only). Validated in my own worktree (`conversation-order-688-api-e2e`), its own install, builds and data.

#### Prior Failure Resolution

| Prior ID | Rerun | Result |
| --- | --- | --- |
| F-API-6 | SIBLING-001 … 004; large-hub L-011 (a delegated copy row) | Pass |
| F-API-7 | draft retention 003-B; LRL-001/002's file-change counts | Pass (LRL-002 fails on F-API-8) |

- New findings: F-API-8, F-API-9 (evidence in `evidence/API-B3/`). Follow-up: FU-004 (urgent, sent).
- Round 2's "interim" result was sent before its runs ended; this round is one finished result.

### API-REV-005 — Part B round 4: F-API-8, F-API-9 fixed; Pass

- Trigger: CRR-008 Pass (code `605a13ff9d`, IR-009, web only). My worktree reset to it (it carries my round 3 commits, cherry-picked).

#### Prior Failure Resolution

| Prior ID | Rerun | Result |
| --- | --- | --- |
| F-API-8 | DCR-002, DCR-003, LRL-002; draft retention; the Org cases of response-blocks, person-avatar, stopped-delegator-views, task-closure | Pass |
| F-API-9 | phone MSP-13, MSP-21 … 23, MSP-32 | Pass (no socket after the revocation) |

- No durable test change this round.

### API-REV-006 — Part B round 5: the merge and the pending tray; two intermittent findings

- Trigger: CRR-012 Pass (code `012a434a38`). My worktree reset to it, the AGY proof cherry-picked (`61e2317c00`), a fresh install and builds.
- Prior failures: none open (round 4 Pass).
- New: F-API-10 (DCR-002, Org send after resume reported lost), F-API-11 (SDD-15, member view after an exhausted Team recovery); each failed once and passed on a rerun.
- Test fixes: SDD-10 (a Team member's own stream), large-hub storeState (pending input in the tray).
- DEC-020: DEC-009's evidence is the spec.

### API-REV-007 — Part B round 6: F-API-11 was test timing; F-API-10's path found

- Trigger: CRR-013. Same code (`012a434a38`), my worktree.

#### Prior Failure Resolution

| Prior ID | Rerun | Result |
| --- | --- | --- |
| F-API-11 | send-delivery full run with SDD-15's bounded wait | Pass 17/17 (test timing) |
| F-API-10 | DCR-002 + LRL-002 under load with the console and Org frames recorded | Fail on run 1; path: `failClosed` on an Org root stream sequence gap (41 missing after the base-40 snapshot) at the stopped Org's restore |

### API-REV-008 — Part B round 7: F-API-10 fixed; Pass

- Trigger: CRR-015 (code `20e6791725`, IR-012, server only).

#### Prior Failure Resolution

| Prior ID | Rerun | Result |
| --- | --- | --- |
| F-API-10 | DCR-002 + LRL-002 four times (loads 18 … 79), console recorded | Pass 4/4; no sequence gap |

- Membership-change Team cases (server and web): Pass. No test change.

### API-REV-009 — Part B round 8: the second base refresh; Pass

- Trigger: CRR-017 (merge `649ed9c482`). Reran what the three hand resolutions touch: LRL-001, message-sender-upgrade's gate (v1.5.15-beta.4 base app), the AGY delegated gate (701's version). All Pass. No test change.

### API-REV-010 — Part B round 9: the base's probes on the merged tree; Pass

- Trigger: delivery's request (seven probes). Six pass as they are; `runtime-switch-members` needed a C-6 test fix for its Team cases (`3bc865078f`); its Org cases are FU-006 (stale since 1c77d18f56, failing on the base). SDV-06 passes: FU-003 can close.

### API-REV-011 — Part B round 10: the fourth base refresh's live suites; Pass

- Trigger: CRR-020 (merge `2ee980e082`, `93c0f97868`, IMP-29). `claude-self-turn-input`'s Team cases were stale since C-6 (they read the lead's turn on the Team stream) → fixed to its own stream (`7ae1e5b8aa`); the suite now asserts 695's row placement in C-3's row step (`ba177da1cc`). Whole suite Pass 9/9; the two live AGY suites Pass (host login, real HOME).

### API-REV-012 — Part B round 11: the last base refresh; Pass by reach

- Trigger: CRR-022 (merge `41dc2ade92`, IMP-30). The merge changed no Part B source; the base's changes are off the paths API/E2E ran; IMP-30 reran the both-side suites and RSM-01…07 with 725's probe, which supersedes mine (not re-applied). Server typecheck with my re-applied test commits: PASS. Round 10's live results stand.

### API-REV-013 — Part B round 12: the seventh base refresh; Pass

- Trigger: CRR-024 (merge `b730f7fbdf`, IMP-31). Ran where the sides meet: `claude-self-started-turn-lifecycle` 4/4 on the test vault (after `0b95f30d00`, the suite's vault initialization); the resolved AGY process-restart probe to its model preflight (as intended). The org probe stops at its stale mounted-skill precondition, on the base too: FU-007 (urgent, sent). The four both-side live suites: reuse (reader-only merge lines; DEC-017).
