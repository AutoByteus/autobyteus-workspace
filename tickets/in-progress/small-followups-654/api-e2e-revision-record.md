# API/E2E Revision Record — small-followups-654 (autobyteus-654)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md` CRR-002 Pass, round 1 | SR-003, IR-002, CRR-002 | N/A | Pass / 93% |
| API-REV-002 | Code reviewer, `api-e2e-test-review-report.md` CRR-003 Fail (CR-654-T01, T02), round 2 | CRR-003 | Pass / 93% | Pass / 93% |
| API-REV-003 | Code reviewer, `code-review-report.md` CRR-005 Pass (P after DEC-002), round 3 | SR-004, IR-003, CRR-005 | Pass / 93% | Pass / 93% |
| API-REV-004 | Code reviewer, CRR-007 (IR-004 rename after delivery's base refresh; CR-654-T03), round 4 | IR-004, CRR-007 | Pass / 93% | Pass / 93% |

## Revision Entries

### API-REV-001 — Baseline: K1 through a real agent turn, I1 in the desktop window, J1 same size and second, H4 in a real long turn, the whole phone probe

- Trigger: the code reviewer's CRR-002 Pass (round 2 of review); API/E2E round 1. Code `06e8f976c1`.
- Triggering finding or case IDs: none (baseline); API-01 … API-12.
- Durable test paths changed (commits `d7bd55d7af`, `41baa7e362`):
  - RF-01, new built-server suite (K1);
  - RSW-02 in the runtime-switch probe (I1);
  - MSP-39's same-size, same-second rewrite (J1);
  - MSP-124, a new phone case (H4);
  - the node-files E2E: a stale ETag assertion rewritten to the new form (exact), and J1 at the phone's file route (`41baa7e362`).
- Cases: API-01 … API-10 run. API-11 (H2, H3 end to end) and API-12 (P, D, FU-006, the live-gated cases) are recorded as not run, with their reasons.
- New follow-ups: FU-007 (a live Team member's open loses to the history sync's mount, a base race) and FU-008 (a spec's Monaco import against a 10 s hook timeout).

#### Prior Failure Resolution

None.

- Canonical artifacts: the coverage investigation, the execution report, `api-e2e-test-progress.md`, `evidence/API/`, `follow-ups.md` (FU-007 new).
- Prior result and confidence: N/A. Current: Pass, 93%.
- New or remaining failure IDs:
  - MSP-82 and MSP-87 are FU-003 (urgent, known red).
  - MSP-105 failed once in the whole phone run, from an open race that predates this branch. It is now FU-007.
- Recommended owner: the code reviewer (test-code review), then delivery. P waits for the founder (DEC-002).
- Remaining risks:
  - H2 and H3 are proven by specs only.
  - FU-003 leaves an Org started from its own view without live output.
  - FU-007: a first tap on a live Team member can do nothing under load.

### API-REV-002 — CRR-003's two test-code Local Fixes

- Trigger: the code reviewer's CRR-003 (test-code review, Fail: two Local Fixes), committed at `cce22c91bc`. API/E2E round 2.
- Triggering findings: CR-654-T01 and CR-654-T02.
- Durable test paths changed (commit `a8c3a42abb`):
  - `read-file-large-built-server.e2e.test.ts` (RF-01): each part's text without the continuation note is at most 2 MiB, with no 64 KiB slack. The unused `modelListRequests`/`modelListDelayMs` and their comment copied from 638's suite are removed.
  - `mobile-team-stream-recovery-cases.mjs` (MSP-124): the temp folder prefix is `msp124-`.
- Cases rerun:
  - API-01, RF-01 (`env -i`, a real-path HOME): `Tests 1 passed`. Parts are 2097147, 2097179 and 1674722 bytes; the continuation note is 77 bytes. Without the note and its newline, the parts are 2097069 and 2097101 bytes, at most 2097152. Evidence: `evidence/API/API-01-read-file-rf-01-crr003.log`, `API-01-RF-01-crr003.json`.
  - MSP-124: `node --check` only, as the reviewer asked; only the prefix string changed.
- Everything else is still valid: no other file changed.

#### Prior Failure Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-654-T01 | The exact 2 MiB check; the dead fields removed; RF-01 re-run | `API-01-read-file-rf-01-crr003.log` |
| CR-654-T02 | Prefix `msp124-`; syntax check | `node --check` OK |

- Current result: Pass, 93% (unchanged).
- Recommended owner: the code reviewer, to recheck CR-654-T01 and T02.

### API-REV-003 — P after DEC-002: the compact node row

- Trigger: the code reviewer's CRR-005 Pass for item P (IR-003, SR-004; founder's choice (b)). Code `48e92a5677`. API/E2E round 3.
- Rerun by impact: `git diff --name-only 04764b0724 48e92a5677` lists P's files only:
  - `NodeRow.vue`;
  - `nodeRowLayout.ts` and its spec, removed;
  - `remote-nodes-page-probe.mjs`.

  No build input, server or shared code changed, so every earlier case stays valid (API-REV-001/002). Rerun:
  - the whole Nodes page probe (API-13);
  - the node specs, the web guards and literal audit, and the web typecheck, since a source file was removed (API-14);
  - a search for the removed names.
- **API-13, the Nodes page probe.**
  - Run 1 stopped at NP-02 (NP-01 had passed): "Timed out waiting for <beta> settled: locator.innerText: Timeout 30000ms exceeded … waiting for … node-line-<beta>".
  - Cause: the probe's `text()` helper (from autobyteus-363; P didn't change it) counted the element, then read it with Playwright's default 30 s wait. Beta's "Checking…" line (`<p v-if="view.checking">`) is removed when its check settles, and a healthy node then has no line. Removed between the count and the read, the read waited 30 s, past NP-02's 15 s settle bound. The product did what it should.
  - Fix (`1f643962da`): an element removed between the count and the read counts as not there (null), as a count of 0 already says. `innerText` waits only for attachment, so nothing is loosened.
  - Run 2: the whole probe, `14 × Pass`.
  - NP-P measures the one grid: below 48rem of the card the rows stack (`"name actions" "server server" "offer offer" "collab collab"`); at 2560 the grid is `"name name collab actions" "server offer offer offer"`. All 12 (two windows × three Display sizes × en and zh-CN) have `sideways: false`, `ok: true`. Screenshots are checked by eye. The add-node inputs at the smallest window with Extra large Chinese text are FU-005, outside P.
- **API-14:**
  - node specs `Tests 69 passed (69)`;
  - `guard:web-boundary` and `guard:localization-boundary` `Passed`;
  - the literal audit "zero unresolved findings";
  - web typecheck `PASS` (test-file errors 85, equal to the baseline);
  - `git grep` finds no `nodeRowLayout`, `data-layout` or `localStorage` in `components/settings/nodes` (the "columns" hits are CSS `grid-template-columns`).
- Evidence:
  - `evidence/API/API-13-nodes-probe-run-1-np-02-race.log`, `API-13-nodes-probe-run-2.log`;
  - `API-13-nodes-probe/` (the probe JSON, node IDs shortened, peer secrets already "…"; the 12 P screenshots);
  - `API-14-p-specs-guards-typecheck.log`.

#### Prior Failure Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| NP-02 run 1 (probe race, test code) | `text()` no longer waits 30 s for an element removed after its count; whole probe re-run | `API-13-nodes-probe-run-2.log` |

- Current result: Pass, 93% (unchanged; P adds no residual).
- Recommended owner: the code reviewer (test-code review of `1f643962da`), then delivery. The base is 40+ commits ahead (autobyteus-546 removed `restoreAgentRun` and `agentRunCollaborationMemberProjection`), and delivery refreshes it.

### API-REV-004 — H4 on the merged branch; MSP-124 renamed MSP-654-1; CR-654-T03

- Trigger: the code reviewer's CRR-007. Delivery's base refresh (merge `e751b8b6bc`) brought the base's autobyteus-674 MSP-124, so H4's phone case was renamed MSP-654-1 (IR-004, `b947069a37`). API/E2E round 4. In this record's earlier entries and in the round 1–3 evidence, "MSP-124" for H4 means this case. The base's MSP-124 is autobyteus-674's.
- CR-654-T03 (`3621336e81`): the case list at the top of `mobile-shell-probe.mjs` now names `MSP-654-1 autobyteus-654 H4` after MSP-119/120 (same case file). `node --check` OK.
- Builds: the server `dist` (21:38:36) and the phone bundle (21:39:02) were built after the merge (21:28:46). Only test files and docs changed since.
- Rerun on the merged branch:
  - the Team stream recovery phone cases (`--cases=MSP-119,MSP-120,MSP-654-1`): **3 × Pass**.
    - MSP-654-1: `holdMs 40000, readsDuringTurn 5, failuresDuringTurn 0, noticeDuringTurn 0, replacedDuringTurn false`, `replacedAfterEndMs 9855`, `failedAttempts 0`; the reply shown, the member Idle.
    - MSP-119 recovered with no notice.
    - MSP-120: `failuresAtNotice 5`, `noticeAfterGapMs 15087`, recovered after the reads passed.
  - H4's specs: `teamStreamAutoRecovery.spec.ts`, `services/liveStreamLifecycle`, `runHistorySelectionActions.spec.ts`: `Tests 60 passed (60)`.
- Evidence: `evidence/API/API-15-h4-on-merge.log`, `API-15-h4-on-merge/` (the probe JSON with node IDs shortened, the four screenshots), `API-15-h4-specs.log`.
- Everything else stands: the code reviewer verified the merge as an exact union of both sides (CRR-007). Delivery owns the merged branch's broader rerun (IMP-27 and the delivery report).

#### Prior Failure Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-654-T03 | MSP-654-1 listed in the probe's case list | `3621336e81` |

- Current result: Pass, 93% (unchanged).
- Recommended owner: the code reviewer (test-code check of `3621336e81`), then delivery.

