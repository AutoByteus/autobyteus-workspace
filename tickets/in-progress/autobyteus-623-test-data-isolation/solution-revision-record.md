# Solution Revision Record — autobyteus-623

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-623 dispatched 2026-12-02 | INC-1…3, F-01…F-11, FAM-1 | N/A | Requirements Approved (within direction); design complete | BEH-001…006, REQ-001…009, AC-001…009 | Medium / High → architecture review |
| SR-002 | Mixed | ARCH-REV-001 | AR-001 | Design Fail | Requirements Approved (SR-002); design revised | REQ-001, REQ-008, AC-001, AC-002, DEC-002, DEC-006 | Medium / High → architecture review round 2 |

## Revision Entries

### SR-001 — Baseline: guards and isolation for tests, probes and isolated launches

- Phase and classification: Initial Baseline (requirements and design).
- Trigger: Task autobyteus-623 (description + 4 comments), the founder's dispatch through `/project_task_manager`.
- Prior status: N/A. Current: requirements Approved by the Solution Designer within the direction (user informed 2026-12-02); design complete.
- Affected IDs: all.
- Investigation highlights: the server prefers an inherited `DATABASE_URL` / `AUTOBYTEUS_MEMORY_DIR` over `--data-dir` (F-01, the INC-2 mechanism); `tests/e2e` keeps inherited live roots (F-03), and 19 e2e files spawn servers with `...process.env` (F-04: message-sender-built-server, org-container-package, org-follows-definition, team-run-follows-definition, three app-data-migration startups, helpers/private-network-test-network, three memory-sync, delegated-copy-project-folder, get-project-task-worker-scope, unclean-shutdown-delegated-team-restore, list-running-agents-native-and-mcp, pairing-requests-real-servers, remote-delegation-two-server, org-container-live, team-run-follows-definition-live); the isolated Electron main gets the whole shell environment (F-06); protected paths follow `HOME` (F-07, a new same-family gap); no test runs `tailscale serve` (F-09).
- Decisions: DEC-001 server-side guard plus the helper check; DEC-002 class removal in e2e; DEC-003 no Windows switch; DEC-004 account home from the OS record; DEC-005 FAM-1 as follow-up FU-623-01.
- Intended behavior changed: N/A (baseline).
- Classification: Medium / High (production startup refusal in the server; Electron e2e startup switches).
- Next action: architecture review.

### SR-002 — ARCH-REV-001 AR-001: audit every covered folder; explicit kept knobs

- Phase and classification: Refinement (design impact with a requirement-wording refinement; intent unchanged).
- Trigger: ARCH-REV-001, finding AR-001 (Fail, Design Impact): the strip would remove `AUTOBYTEUS_VOICE_INPUT_REAL_E2E` and the catalog overrides of `tests/real-release` and skip AC-002 of autobyteus-516 silently. Residual notes taken: no account record (DEC-006), segment-wise "inside", one per-platform protected-path list, Desired Outcome aligned with REQ-002.
- Audit (SR-002): names read without being set by the test, in `tests/{e2e,real-release,release,architecture,agent-work-journal,fixtures,helpers}` and `test-support`, including through constants. Found besides the kept prefixes: `AUTOBYTEUS_LIVE_STRICT` (read via `LIVE_STRICT_GATE`, also missed by F-11), `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`, `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY`. F-11 is corrected by this entry.
- Changed: requirements REQ-001, REQ-008, AC-001, AC-002 verification, DEC-002 (revised), DEC-006 (new), Desired outcome; design DS-1 (account home, segments), DS-2 (kept knobs), DS-4 (one protected-path list), removal plan, tests.
- Intended behavior changed: No (the same intent, made precise). Approval: Solution Designer within the direction, user informed.
- Classification unchanged: Medium / High. Next: architecture review round 2 (AR-001).

- Update 2026-12-02: ARCH-REV-002 Pass (`design-review-report.md`). Implementation started by the reviewer's handoff.
