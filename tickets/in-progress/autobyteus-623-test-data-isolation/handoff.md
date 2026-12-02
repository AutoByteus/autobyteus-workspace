# Handoff — autobyteus-623 → architecture review (SR-001)

- Package: `autobyteus-623-test-data-isolation`. Task autobyteus-623 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager` on the founder's dispatch (2026-12-02). URGENT data safety.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation`, branch `codex/autobyteus-623-test-data-isolation`, base `origin/personal` @ `fb5ee68322`. Finalization target `personal`. **No release.**
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/`.
- Classification: **Architecture Design Complete**, `task_size=Medium`, `architectural_risk=High` (a production startup refusal in the server's `AppConfig`; startup switches of the Electron e2e profile).
- Approval: requirements SR-001 approved by the Solution Designer within the Task's direction, user informed; no `Needs user` decision. Design approval not required by the direction.

## Goal

No test, probe or isolated desktop launch of this repository can reach the founder's live database, data or memory roots, agents repositories or keychain item through an inherited variable or a shared name. Incidents INC-1 (619), INC-2 (675), INC-3 (661).

## The design in one paragraph

Each existing owner gets the rule it lacks:
- `AppConfig` refuses startup when its database, memory, log or temp-workspace root is inside `<account home>/.autobyteus` while its own data directory is not. The account home comes from the OS account record, not `HOME`. This covers hand runs, which caused INC-2, as well as helpers, probes and in-process servers; the founder's app and Docker are unaffected.
- The vitest setup removes live-data variable classes in `tests/e2e` too.
- `startBuiltTestServer` refuses a runtime root or environment path inside that folder.
- The isolated launch gives the Electron main only the baseline environment.
- The e2e profile isolates the OS secret store (mock keychain on macOS, basic password store on Linux) and protects the account home's real paths as well as `HOME`'s.
- `CLAUDE_CONFIG_DIR` joins the isolated server baseline.

## Constraints for every later role

- TESTING.md is NOT edited (autobyteus-691 decides the wording).
- Tests use synthesized paths only. Never read `~/.autobyteus`, the keychain or the founder's `.env`.
- Every server or app a test starts runs under `env -i` with an allowlist.
- Load rule: one heavy suite at a time with capped workers, no wait-for-load loops.

## Open risk for review

- Whether `app.commandLine.appendSwitch('use-mock-keychain')` takes effect in the main process; the design has a stated fallback (design-spec Risks).

## Follow-ups

- FU-623-01: agent shells inherit the live server's operational variables. This is a product change across 8+ spawn owners; it is sent at ticket exit.

## Expected next step

Architecture review of SR-001. Findings return to the Solution Designer.

## Route

- 2026-12-02: rule "Architecture Design Complete … architectural_risk=High" → sent to `/architecture_reviewer` (run architecture_reviewer_f9a6f86c04c845a6bbcf992f372b835a).
- 2026-12-02: ARCH-REV-002 Pass (SR-001, SR-002; AR-001 resolved; the reviewer's own audit found no other caller input). The reviewer sent the package to `/implementation_engineer`; no duplicate forwarding.

## SR-003 (2026-12-02): the founder widened the ticket

- The server derives database, memory and log locations only from its data folder; `DATABASE_URL` is only an output for Prisma. This replaces the DS-1 guard (commit `b79ce6a949` is dropped). The desktop passes `--data-dir` only. Test infrastructure moves databases into data folders (REQ-002, 010, 011; DEC-008, 009).
- Classification: **Large / High**. Route: architecture review of SR-003. The other implementation commits stay valid.
- Open with the founder: whether "the live server stops passing its own settings to agent shells" (FU-623-01) also joins this ticket.
- 2026-12-02: ARCH-REV-003 Fail (AR-002, AR-003) → SR-004 sent back to `/architecture_reviewer`.
- 2026-12-02: ARCH-REV-004 Fail (two rows) → fixed, sent for round 5.
- 2026-12-02: ARCH-REV-005 Pass → implementation (sent by the reviewer).
- 2026-12-02: ARCH-REV-008 Pass → implementation (sent by the reviewer).
