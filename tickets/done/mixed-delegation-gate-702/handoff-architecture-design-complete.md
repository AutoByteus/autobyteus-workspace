# Architecture Design Complete — mixed-delegation-gate-702 (Project Task autobyteus-702)

- From: Solution Designer, 2026-12-02 · To: `/implementation_engineer` (direct route: task_size `Medium`, architectural_risk `Low`)
- Requested by: `/project_task_manager` (Task autobyteus-702: urgent FU-001 of autobyteus-701, plus 701 FU-005)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/mixed-delegation-gate-702` · Branch: `codex/mixed-delegation-gate-702` · Base: `origin/personal` @ `f50a80e57e` · Finalization target: `origin/personal`
- Ticket folder: `tickets/in-progress/mixed-delegation-gate-702/` — `requirements-doc.md` (Approved, SR-001), `investigation-notes.md`, `design-spec.md` (Ready), `solution-revision-record.md`

## The request

`autobyteus-server-ts/tests/e2e/runtime/mixed-task-delegation.e2e.test.ts` can never pass: its Team coordinator delegates to its own members (refused, CM-1) and waits for `TASK_EXECUTION_STARTED` (removed). Rework it like 701's gates, reusing 701's helper; prove red on the base and green after with the test vault (live Codex, live Claude; LM Studio only without touching the founder's models); say plainly whether the delegated-copy path works today on each runtime (a product defect: stop and report urgently). Also correct `docs/modules/codex_integration.md` (Validation Notes, about 734-743), which presents the suite as a working proof (701 FU-005).

## What I found beyond the Task (requirements DEC-003)

The suite also asserts behavior autobyteus-461 replaced: copies in the root Team's stored tree (`rootTeam.taskExecutions`, no task-record files; CM-8 says the delegating run stores nothing about its delegated runs) and "stopping the root stops every child" (LIVE-005; CM-7 says stopping a delegating run stops nothing it delegated to). These are rewritten to the Collaboration Model, not kept.

## What to build (design spec)

- **Cases** (each runtime gated on its own: `RUN_CLAUDE_E2E`, `RUN_CODEX_E2E`, `RUN_DEEPSEEK_E2E`):
  - UC-001 per runtime (Codex, Claude, AutoByteus on DeepSeek): spawn → reply on the delegator's own stream → idle shutdown in the window → an unrelated standalone run's message by run ID refused as not running, nothing woken → the delegator's message wakes the copy, which replies with its recall code (AC-001..004).
  - UC-002: a copy waiting for tool approval past the grace period is not shut down, then completes (AC-005).
  - UC-003: a catalog Team copy idles out as a whole, wakes through its coordinator's run ID; a grandchild wakes its shut-down delegator (AC-006, AC-007).
  - UC-004 (replaces LIVE-005): stopping the delegator stops nothing delegated; the restored delegator wakes an earlier, idle-shut-down copy with its conversation (AC-008).
- **Helper:** extend 701's `tests/e2e/helpers/delegated-copy-live-gate.ts` only as options of its one capability (a Team worker; delegator `autoExecuteTools: false` and an approval command; more than one copy per delegator or one call per copy; no case assertions in it). 701's two gates keep their behavior and typecheck.
- **Files:** each test file under 500 lines; split by case group.
- **Remove** the Team-root plumbing and replaced assertions, each with its reason in your handoff (REQ-006, design Removal plan).
- **Runtimes (DEC-002):** Claude in `api-key` mode from the test vault (throwaway `CLAUDE_CONFIG_DIR`); Codex with a throwaway `CODEX_HOME` linking the user's `auth.json`, `gpt-6.1-terra` medium; AutoByteus on DeepSeek from the test vault (pattern of `delegated-run-outlives-delegator-live.e2e.test.ts`), model overridable by env. **LM Studio is not run**: it runs on the founder's Mac with no model loaded, and a run would load `qwen3.6-35b-a3b` into it; record "not run: needs the founder's OK to load it just-in-time and unload after".
- **Doc (UC-005):** rewrite the `codex_integration.md` entry: what the suite proves after the rework, gates, credentials, and which runtimes were actually run.

## Proof (AC-010, AC-011)

- Base red by reading (the base suite cannot start without LM Studio; its first delegation is refused by CM-1, reproduced for the same pattern by 701 IMP-02).
- Green per runtime.
- One temporary, never-committed mutation per case group, on Claude (M-A..M-E in the design spec's Concrete Examples); each diff and log in `evidence/`, reverted, `git diff -- autobyteus-server-ts/src` empty. A mutation that leaves a case green is a Design Impact to me (701's M2 lesson: find the rule's real owner first).
- Verdict per runtime in the handoff.

## Stops

- A product-caused red on unmutated code: stop and report it to me as an urgent product defect; no product fix.
- ASM-001 (manual approval inherited from the delegator's launch) or ASM-002 (the Team copy's coordinator delegates a grandchild with its own default launch) false: Design Impact to me.

## Constraints and the founder's rules

TESTING.md and DESIGN.md. `env -i` with an allowlist; one live run at a time, each started at a 1-minute load ≤ 40 (701 DEC-005), `uptime` before and after, no wait loops; no Docker against the real daemon; nothing of the user's `~/.claude`, Codex config, LM Studio models, app, data or nodes touched; no credential in logs. One result per round, then stop; stop every background task before routing; one committed tree per validation round in the validating stage's own checkout. No release.

## Route

- 2026-12-02: `Architecture Design Complete` → `/implementation_engineer`.

## Revision SR-002 (2026-12-03): Design Impact IR-001 on AC-010 (M-C)

- Decision: option (b), DEC-007 in the requirements. UC-002's ability to fail is its red on the base (by reading, as every case) plus its `offline` observation, the same read M-A, M-D and M-E turned red. The three-layer finding (IMP-16..18) is recorded; it is defense in depth (each layer owns a different concern), not a defect, and no follow-up.
- Not taken: (a) a three-place product mutation that may throw at settle instead of shutting down; (c) as a product question.
- Your next round: record SR-002/DEC-007 in your handoff (Checks Run and Verdict: M-C's runs stay as the evidence of the finding), commit the documents, and route as usual. No more runs needed for this decision.
- For validation (API/E2E): the helper `delegated-copy-live-gate.ts` changed, and 701's two gates use it but were not rerun live; rerun 701's Claude gate once on the final commit (cheaper) and judge whether the AGY gate needs a run.
- FU-001 (Claude allows a run's own Agent Tools without asking under manual approval) is recorded; I send it with the result.
