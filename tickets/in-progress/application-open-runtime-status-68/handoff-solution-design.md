# Handoff: Architecture Design Complete

- Package: `application-open-runtime-status-68`, Task autobyteus-68 (urgent), requested by `/project_task_manager`
- Solution revision: SR-005, requirements approved by the user on 2026-12-29. It replaces SR-001 to SR-004
- task_size: Medium; architectural_risk: High
- Route: architecture review round 3, then implementation
- Worktree folder and branch: `autobyteus-68-application-open-runtime-status`, `fix/autobyteus-68-application-open-runtime-status`; base `origin/personal` at `aae0b37b50`; finalization target `personal` on origin

## Request

The user: opening an application is extremely slow because it checks the agent runtime every time. On 2026-12-29 he decided: "we don't even need to check it … let the system handle it"; "as long as the agent shows error … the user will just go to the settings and log in their provider … Then I don't have to check it at all".

## Solution in short

- An application's setup view asks no agent runtime any more. Opening, Enter, the phone's list, Save, a start of AutoByteus, an install and a reload read only what is saved.
- An application's agent starts like every other agent, and says itself when its runtime cannot run it. This is there already; it was run with the check taken out (`evidence/start-without-check.json`).
- The standalone host's start keeps the check, called from there.
- What only showed the check's answer goes: the notice's runtime part with its sign-in button, "Check again", and `cause` in the contract.
- New: a Codex that is not installed gives a plain sentence, and a `codex` that ends at once no longer ends the server (reproduced, exists today).

## Findings of round 2

AR-007 and AR-008 concern the kept answers, which are dropped. Nothing of SR-002 to SR-004 remains to review.

## Please look closely at

1. The Codex client: the remembered error, exit code 127, `ENOENT` with an existing folder (design, "Codex that is not installed").
2. What `readiness` and `requireRunnable` mean after the change (Data Contract).
3. The removals: is anything left that reads what goes?

## Constraints

- The repository is public: nothing of the private applications, not their names either; no absolute paths or account names in committed files.
- Never use or change the user's running AutoByteus or his accounts. Scripted programs, programs with an empty home and test-owned data folders only. No provider keys from `.env` files or the environment.
- One heavy test run at a time; Node 22.

## Evidence and open points

- Before: a setup read asked the model list 4 times and took 61 s when it was not answered (request limit set to 15 s). Without the check: 0.01 to 0.03 s.
- Not proven: how much of the user's slowness is the application's own program start; AC-009 measures it.
- The agents area was judged by the run's own record and the component that draws it, not by a screenshot; AC-003 asks for one.
- Follow-ups: none.

## Delivery conditions

Merged, verified, cleaned up; a beta release afterwards. No stable release. The user's own test is not a condition.

## Next expected action

Architecture review, round 3, of `design-spec.md` against `requirements-doc.md`. Findings come back to the Solution Designer.
