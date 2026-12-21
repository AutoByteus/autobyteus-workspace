# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1; Architecture Design Complete, reviewed under the standing user rule | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.8; 8 | AR-001 (Medium) |
| ARCH-REV-002 | Round 2; Design Impact revision SR-003 (AR-001; the API-22 tick race) | SR-003 | Fail | Pass | 10; 10 | AR-001 resolved |
| ARCH-REV-003 | Round 3; Design Impact revision SR-005 (delivery's DR-001, the vault on the integrated tree) | SR-004, SR-005 | Pass | Pass | 9.95; 9.5 | AR-002, AR-003 (Low, new); DR-001 resolved |

## Revision Entries

### ARCH-REV-001 — Three update-pass e2e suites pinned to a user-install node: initial review, Fail

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host/tickets/in-progress/update-notifications-image-host/design-review-report.md`
- Review round and trigger: 1. The Solution Designer handed off SR-002 (`4e3c9a2c08`). The task is Small/Low and was reviewed under the standing rule.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result or what baseline was established:
  - **The fix works**, on this image host, with SD-10 and the recorder:
    - 12/12, 7/7 and 3/3 pass, reaching only 127.0.0.1;
    - with the facts flipped to an image node, 12 failed, 3 failed / 4 passed, and 3 failed (the base counts).
  - The pin covers all four fact-reading exports that `src` imports.
  - **AR-001 (Medium).** `update-notifications-schema.test.ts:17–24` already pins the same node (before `6d66a29b1c` it stated all four answers). The design's overlap check missed it, and the helper's place in `tests/e2e/helpers/` keeps that unit test from using it. Required: move the helper to `tests/helpers/`, record the existing pin, and add a follow-up for that unit test to adopt it (or record why the two are separate owners).

#### Prior Finding Resolution

N/A (first round).

- New or remaining finding IDs: AR-001
- Material classification changes: none
- Score change and the resolved or new findings behind it: initial 9.8 (10 applicable categories); Ownership Overlap And Reuse 8 (AR-001)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the recorder sees only `fetch` (FU-001 covers a general guard).

### ARCH-REV-002 — The helper is shared from tests/helpers, and the tick waits for running checks: re-review, Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host/tickets/in-progress/update-notifications-image-host/design-review-report.md`
- Review round and trigger: 2. The Solution Designer handed off SR-003 (`e464da1f75`) for ARCH-REV-001.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; AR-001
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail (ARCH-REV-001, 9.8)
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - **AR-001 resolved.** The helper is at `tests/helpers/user-install-node-facts.ts`, E16 records both existing policy mocks, and FU-002 is the unit pin's adoption.
  - **New REQ-005, the tick wait.** I checked it against the code: `runChange` → `check(row)` sets `checking` synchronously, and it stays until `finishCheck`. So there is no gap, the poll only reads, and no assertion changes.
  - **On SD-15** (4 files, + 47):
    - the runtime suite passes 5 of 5 at load average 6.4–10.6;
    - the other suites pass 12/12 and 7/7;
    - only 127.0.0.1 is reached;
    - the flip gives 12 failed, 3 failed / 4 passed, and 3 failed;
    - the gate passes (840 in 272), and the unused-name check is clean.
  - **Suggestion, not a finding.** A real version read that hits its 10 s limit marks the runtime not installed. That premise is not established, so it may go to triage.

#### Prior Finding Resolution

| Finding | Severity | Resolution | Verified |
| --- | --- | --- | --- |
| AR-001 | Medium | The helper moved to `tests/helpers/`; E16 records the existing pin; FU-002 | Yes: the SD-15 paths, E16 and FU-002, and my runs |

- New or remaining finding IDs: none
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: 9.8 → 10 (AR-001 resolved)
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: the recorder sees only `fetch` (FU-001).

### ARCH-REV-003 — The runtime suite opens its own empty vault on the integrated tree: re-review, Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host/tickets/in-progress/update-notifications-image-host/design-review-report.md`
- Review round and trigger: 3. The Solution Designer handed off SR-005 (`68d0b73352`, integrated with origin/personal `37759a4616`) for delivery's DR-001.
- Triggering role, report path, and finding IDs: Delivery Engineer, via the Solution Designer; `release-deployment-report.md`; DR-001
- Relevant solution revision IDs: SR-004, SR-005
- Prior authoritative decision: Pass (ARCH-REV-002, 10)
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - **Cause verified in the code.** `authOf` → `management()` = `requireService()` throws synchronously before `.catch`. Real startup opens the vault or stops (`server-runtime.ts:172–179`).
  - **Control without SD-19:** 2 of 3 fail with `SECRET_VAULT_UNAVAILABLE`.
  - **SD-19** follows the nine suites' vault pattern exactly. The reason for not changing the shared starter (126 suites) holds, and FU-005 records it.
  - **With SD-19:**
    - the runtime suite passes 5 of 5;
    - `update-notifications-live` 12/12 and `package-personal-settings` 7/7;
    - only 127.0.0.1 is reached;
    - the flip gives 12 failed and 3 failed with no vault error;
    - gate PASS at 840 in 272.
  - **AR-002 (Low).** The counts are + 12 and + 59, not + 11 and + 58.
  - **AR-003 (Low).** The flipped `package-personal-settings` count depends on the network (7 passed, then 2 failed / 5 passed). Its proof is the outside hosts it reaches (npm, nodejs.org, the Antigravity updater).

#### Prior Finding Resolution

| Finding | Severity | Resolution | Verified |
| --- | --- | --- | --- |
| DR-001 (delivery's) | — | SR-005: the suite opens its own empty vault (REQ-006) | Yes: control, then 5 of 5 runs |
| AR-001 | Medium | Resolved in round 2; unchanged | Yes |

- New or remaining finding IDs: AR-002, AR-003 (Low)
- Material classification changes: none. Still Small/Low.
- Score change and the resolved or new findings behind it: 10 → 9.95 (AR-002, AR-003 Low in Design Walk)
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: FU-004 (production `authOf`); FU-005 (one vault helper for ten suites).
