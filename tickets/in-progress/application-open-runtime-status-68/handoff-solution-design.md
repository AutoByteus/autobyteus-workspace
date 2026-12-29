# Handoff: Architecture Design Complete

- Package: `application-open-runtime-status-68`, Task autobyteus-68 (urgent), requested by `/project_task_manager`
- Solution revision: SR-004 on requirements SR-004 (approved by the Solution Designer within the direction, user informed 2026-12-29)
- task_size: Medium; architectural_risk: High
- Route: architecture review round 2 (round 1: Fail, Design Impact, ARCH-REV-001), then implementation
- Worktree folder and branch: `autobyteus-68-application-open-runtime-status`, `fix/autobyteus-68-application-open-runtime-status`; base `origin/personal` at `aae0b37b50`; finalization target `personal` on origin

## Request

The user: opening an application is extremely slow because it checks the agent runtime every time; keep the status and reuse it. "How is for the Solution Designer to work out from the code."

## Solution in short

Opening reads what is saved and never waits for a runtime, whatever the runtime answers. The node keeps each runtime's answer (there, signed in, models) for the account in use, asks once at a time, and renews it without anybody waiting. The notice and the agent's start use the kept answer. A start of AutoByteus, an install or a reload asks no runtime.

## Resolution of round 1

All six findings are accepted; the requirements are unchanged. `solution-revision-record.md`, SR-003, says for each what was decided and where it stands in the design.

## Please look closely at

1. AR-004 is solved in another place than the finding suggests: the Application execution profile's backend factories, because every start of an application's agent passes there with its runtime kind, also a member that a teammate's message starts. What does not count is written beside it.
2. The table "Who begins a question" and the table of ends (DS-005). The 10-second rule is gone.
3. "What the person sees" (DS-003): during a check the person started, the notice stays as it was, marked "Checking…", until the node has the answer.
4. `savedSetupAllowsEntry` and the notice (off-spine section), and that unsaved changes do not change the text.

5. New with SR-004, on the user's word: a good answer is kept for a day, not 5 minutes, and `RUNTIME_NOT_SIGNED_IN` in a turn marks it outdated (DS-005).

## Constraints

- The repository is public: nothing of the private applications, not their names either; no absolute paths or account names in committed files.
- Never use or change the user's running AutoByteus or his accounts. Scripted programs and test-owned data folders only. No provider keys from `.env` files or the environment.
- One heavy test run at a time; Node 22.

## Evidence and open points

- Before: a setup read asked the model list 4 times and took 61 s when it was not answered (request limit set to 15 s); 0 of it is needed to open.
- Not proven: how much of the user's slowness is the application's own program start; AC-009 measures it.
- Follow-ups: none.

## Delivery conditions

Merged, verified, cleaned up; a beta release afterwards. No stable release. The user's own test is not a condition.

## Next expected action

Architecture review, round 2, of `design-spec.md` against `requirements-doc.md`. Findings come back to the Solution Designer.
