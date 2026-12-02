# Solution Revision Record — autobyteus-623

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-623 dispatched 2026-12-02 | INC-1…3, F-01…F-11, FAM-1 | N/A | Requirements Approved (within direction); design complete | BEH-001…006, REQ-001…009, AC-001…009 | Medium / High → architecture review |
| SR-002 | Mixed | ARCH-REV-001 | AR-001 | Design Fail | Requirements Approved (SR-002); design revised | REQ-001, REQ-008, AC-001, AC-002, DEC-002, DEC-006 | Medium / High → architecture review round 2 |
| SR-003 | Mixed | Founder's scope change (2026-12-02) | DEC-008 | Approved SR-002; design passed (ARCH-REV-002) | Requirements Approved by the user (SR-003); design revised | BEH-002, REQ-002, 008, 010, 011, AC-002, 003, 010 | Large / High → architecture review |
| SR-004 | Design | ARCH-REV-003 | AR-002, AR-003 | Design Fail | Design revised (settings contract) | REQ-002, 003, 012, AC-004, 010, SCN-002 | Large / High → architecture review round 4 |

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

### SR-003 — The founder's decision: the data folder is the single source of a server's state locations

- Phase and classification: Requirement change by the user (scope widened), with design impact.
- Trigger: the founder in this conversation (2026-12-02), after the root cause was explained (two sources for the database location; the inherited one wins): "The server computes the data folder and sets the database URL … We don't do it in follow-ups. We will just do it in this ticket directly."
- Inputs: implementation engineer's findings (in-process tests share one migrated database outside their data folders; `startBuiltTestServer` keeps databases under `<server>/db/`, with 49 callers passing `databaseUrlOverride`; `current-database-import-lifecycle` tests the old precedence; the standalone host and the desktop set `DATABASE_URL`; `APP_ENV=test` names `test.db`). `repository_prisma` reads `DATABASE_URL` itself unless given a URL; the server already gives one (`server-runtime.ts:136`).
- Changed: BEH-002, REQ-002 (replaced), REQ-008 (scope note), REQ-010, REQ-011 (new), AC-002, AC-003 (replaced), AC-010 (new), DEC-001 (superseded), DEC-008, DEC-009 (new); design DS-1/1b/1c, Change Scope, Persisted Data decision, removal plan, classification.
- Implementation state: the DS-1 guard is isolated in commit `b79ce6a949` and is dropped; the other commits stay valid (ec52666872, ac4debce3d, 85c55fe2de, 5a59c9a09d).
- Intended behavior changed: Yes, approved by the user (reference above).
- Classification: Large / High (was Medium / High). Next: architecture review of SR-003.
- Open: whether rule 2 (the live server stops passing its own settings to agent shells, FU-623-01) also joins this ticket. Asked the founder.

### SR-004 — ARCH-REV-003 AR-002/AR-003: the complete settings contract; SR-003 folded into the body

- Phase and classification: Design Impact (within the user's SR-003 decision; no new intent).
- Trigger: ARCH-REV-003 (Fail): AR-002, an incomplete launcher inventory (`pnpm dev` with `development.db` and four location variables, the release gate `verify-packaged-server-startup.mjs`, `DB_TYPE` in Docker files, the public launcher, the Android script, templates and docs); AR-003, the guard text still in the body.
- Decided:
  - the database file is named by `APP_ENV` (`development.db`, `test.db`, otherwise `production.db`), so `pnpm dev` keeps its data;
  - every writer of `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_DATA_DIR` is removed (contract table);
  - `AUTOBYTEUS_TEMP_WORKSPACE_DIR` stays a setting (where agents work; the sandbox sets it deliberately);
  - DEC-009 corrected (`pnpm dev` writes `AUTOBYTEUS_LOG_DIR`, equal to the derived path);
  - AC-010 carries the explicit "no `<server>/db/*.db`" check.
- Changed: requirements SR-004 (Desired outcome, success, BEH-002/003, REQ-002/003, new REQ-012, AC-004, AC-010, SCN-002, QR-001, ASM-001, DEC-009); design-spec rewritten (settings contract as the Data Contract, validation per launcher, spines, removal plan, sequence).
- Classification: Large / High. Next: architecture review round 4 (AR-002, AR-003).
- Update 2026-12-02: ARCH-REV-004 (Fail, AR-003 narrowed to two rows). My SR-004 edit had overwritten BEH-002 with the new SCN-002 text instead of SCN-002. Fixed: BEH-002 restored (with the `APP_ENV` naming), SCN-002 rewritten (no refusal; ignored settings), DEC-006 now governs only the helper and the e2e profile. The dev-launcher note was added to the design guidance.
- Update 2026-12-02: ARCH-REV-005 Pass (SR-001…SR-004; AR-003 resolved). The reviewer sent the package to `/implementation_engineer`; no duplicate forwarding. Still open with the founder: FU-623-01 (agent shells) in or out of this ticket.
