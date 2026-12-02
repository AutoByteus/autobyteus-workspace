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
- Update 2026-12-02: evidence decision DEC-010: the Windows launcher workflow runs on the ticket branch before the merge (delivery: push, pull request to `personal`, name the passing run; no merge on failure).
- Update 2026-12-02: urgent follow-ups placed by the PM. FU-623-03 and FU-623-04 → Task autobyteus-697 (not dispatched; keep the API/E2E base clone and head/base probe logs until 697 closes). FU-623-02 is already fixed on personal (685 Round E2, 63ceab0627); the base refresh before delivery brings it in.

### SR-005 (open) — INC-4: launcher tests and the Docker daemon

- Trigger: incident INC-4 (investigation-notes.md); the PM: fake docker required in 623; the launcher root fix needs the founder's word.
- Added: REQ-013, AC-011 (fake docker cannot reach the daemon); design addition SR-005. Pending: the founder's answer on the launcher root fix (a). Architecture review of SR-005 after that answer, in one round.
- Update 2026-12-02: the founder delegated the open decisions ("you know the best, you will plan properly"). DEC-011: launcher ownership fix in 623 (REQ-014, AC-012, design SR-005). DEC-012: Docker allowed for three uses under rules. DEC-013: agent shells (FU-623-01) become their own Task, sent as urgent now. Next: architecture review of SR-005.
- Update 2026-12-02: FU-623-01 placed by the PM in the existing Task autobyteus-219 (retitled "One owner for what an agent process inherits from the server"; with 392, the same family), not dispatched. At 623's exit: tell the PM, and say whether this run should own 219.

### SR-006 — ARCH-REV-006 AR-004/AR-005: existing overridden-folder nodes; the default folder from the account record

- Phase and classification: Design Impact within DEC-011.
- AR-004 (users of `AUTOBYTEUS_DOCKER_STATE_DIR`): ownership now includes containers named in this state's node files. Identity names apply only to nodes created after the change. The node file gains `VOLUME_PREFIX`; when it is absent, the prefix is derived as today, so existing nodes keep their volumes. A transitional double claim (default and that folder) ends at the first recreate.
- AR-005 (scratch HOME): the default state folder is the default root under the account home from the OS record (bash `~$(id -un)`, PowerShell `GetFolderPath(LocalApplicationData)`), so a scratch-HOME run is a non-default identity and cannot claim unlabelled nodes.
- Changed: REQ-014, AC-012 (cases a–d), the design's launcher ownership section. Classification unchanged: Large / High. Next: round 7.

### SR-007 — ARCH-REV-007 (AR-005 narrowed)

- Bash account-home lookup fixed: `dscl` (macOS) / `getent passwd` (elsewhere), with the name quoted and no `eval`; `HOME` when there is no record (verified on this Mac; tilde expansion of `~$(id -un)` does not work).
- Test seam: a fake `id` with no account record makes the scratch HOME the account home in launcher tests; no test touches the real `~/.autobyteus/docker-server`; case (b) uses the real `id` and only computes the real path. AC-012(c) updated. Next: round 8.
- Update 2026-12-02: ARCH-REV-008 Pass (SR-001…SR-007). The reviewer sent the package to `/implementation_engineer`; no duplicate forwarding.
- Update 2026-12-02: origin/personal now carries autobyteus-691's TESTING.md/RELEASE.md rules (merge `ae07428de7`, record `b624aea78f`). Implementation asked to merge personal before code review, resolve TESTING.md, and reword the founder-requested Docker-launcher rule to the post-REQ-014 launcher (intent kept: fake docker only; never the launcher against the real daemon).
- Update 2026-12-02: implementation confirms the branch already contains origin/personal through `b624aea78f` (delivery merges `08b4e5c6c4`, `b09ef071e7`; FU-623-02 in), and the Docker-launcher TESTING.md rule already matches REQ-014 (IR-005 `294ded8254`, API-REV-002 `6a5935ecfb`). The ticket is with delivery after CRR-006 and API-REV-002.
- Update 2026-12-02: delivery under way: two base refreshes with no conflict; Windows run 46870077934 queued on draft PR #3 (no merge on failure); the stale isolation-test expectation (`AUTOBYTEUS_LIVE_STRICT`, added by 685 E2-6) goes as a one-line Local Fix with a test-code check. The buildx cache of 623's builds is removed by delivery with an exact-ID-filtered prune (DEC-012's allowed cleanup), recorded before and after.
