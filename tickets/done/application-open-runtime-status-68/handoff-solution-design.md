# Handoff: Architecture Design Complete

- Package: `application-open-runtime-status-68`, Task autobyteus-68 (urgent), requested by `/project_task_manager`
- Solution revision: SR-006, requirements approved by the user on 2026-12-29 (SR-005); AC-007 and DEC-003 corrected within his direction. It replaces SR-001 to SR-004
- task_size: Medium; architectural_risk: High
- Route: architecture review round 4 (changed parts), then implementation
- Worktree folder and branch: `autobyteus-68-application-open-runtime-status`, `fix/autobyteus-68-application-open-runtime-status`; base `origin/personal` at `aae0b37b50`; finalization target `personal` on origin

## Request

The user: opening an application is extremely slow because it checks the agent runtime every time. On 2026-12-29 he decided: "we don't even need to check it … let the system handle it"; "as long as the agent shows error … the user will just go to the settings and log in their provider … Then I don't have to check it at all".

## Solution in short

- An application's setup view asks no agent runtime any more. Opening, Enter, the phone's list, Save, a start of AutoByteus, an install and a reload read only what is saved.
- An application's agent starts like every other agent, and says itself when its runtime cannot run it. This is there already; it was run with the check taken out (`evidence/start-without-check.json`).
- The standalone host's start keeps the check, called from there.
- What only showed the check's answer goes: the notice's runtime part with its sign-in button, "Check again", and `cause` in the contract.
- New: a Codex that is not installed gives a plain sentence, and a `codex` that ends at once no longer ends the server (reproduced, exists today).

## Findings of round 3

- AR-009: accepted, and settled by the requirements, not by a new check. A single agent's first start lets the runtime say that the model is gone, as for every run. A check there would read the runtime's model list at each first start, up to 8 s, which the user asked to leave out. Real Codex and Claude programs were run: each asks for exactly the saved model, fails the first message naming it, and takes no other; the other four runtimes refuse the start (finding 21, `evidence/model-not-offered.json`). AC-007 and DEC-003 say this now; the false evidence row, the walk row, "Deliberately left alone" and finding 12 are corrected.
- AR-010: accepted; the order is written.

## Please look closely at

1. Finding 21: is it enough evidence that no runtime takes another model at a single agent's first start?
2. AC-007 and DEC-003 in their new words, and the walk row "UC-004 model not offered".
3. The order of the remembered error in "Codex that is not installed".

## Constraints

- The repository is public: nothing of the private applications, not their names either; no absolute paths or account names in committed files.
- Never use or change the user's running AutoByteus or his accounts. Scripted programs, programs with an empty home and test-owned data folders only. No provider keys from `.env` files or the environment.
- One heavy test run at a time; Node 22.

## Evidence and open points

- Before: a setup read asked the model list 4 times and took 61 s when it was not answered (request limit set to 15 s). Without the check: 0.01 to 0.03 s.
- Not proven: how much of the user's slowness is the application's own program start; AC-009 measures it.
- The agents area was judged by the run's own record and the component that draws it, not by a screenshot; AC-003 asks for one.
- Grok, DeepSeek Harness and Antigravity were not run on a missing model in this ticket; code and earlier tests only.
- Follow-ups: none.

## Delivery conditions

Merged, verified, cleaned up; a beta release afterwards. No stable release. The user's own test is not a condition.

## Next expected action

Architecture review, round 4, of the changed parts of `design-spec.md` against `requirements-doc.md`. Findings come back to the Solution Designer.
