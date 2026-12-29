# Handoff: Architecture Design Complete

- Package: `application-open-runtime-status-68`, Task autobyteus-68 (urgent), requested by `/project_task_manager`
- Solution revision: SR-002 on requirements SR-001 (approved by the Solution Designer within the direction, user informed 2026-12-29)
- task_size: Medium; architectural_risk: High
- Route: independent architecture review, then implementation
- Worktree folder and branch: `autobyteus-68-application-open-runtime-status`, `fix/autobyteus-68-application-open-runtime-status`; base `origin/personal` at `aae0b37b50`; finalization target `personal` on origin

## Request

The user: opening an application is extremely slow because it checks the agent runtime every time; keep the status and reuse it. "How is for the Solution Designer to work out from the code."

## Solution in short

Opening reads what is saved and never waits for a runtime, whatever the runtime answers. The node keeps each runtime's answer (there, signed in, models) for the account in use, asks once at a time, and renews it without anybody waiting. The notice and the agent's start use the kept answer. A start of AutoByteus, an install or a reload asks no runtime.

## Please look closely at

1. The changed meaning of `readiness` in the setup view and its readers (Data Contract).
2. The rules of the kept state (DS-005): identity by account and sign-in revision, late answers, 5 minutes and 10 seconds, the outdated mark.
3. The start with a good kept answer (DEC-003, DEC-005) and refusing only for the asked entry.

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

Architecture review of `design-spec.md` against `requirements-doc.md`. Findings come back to the Solution Designer.
