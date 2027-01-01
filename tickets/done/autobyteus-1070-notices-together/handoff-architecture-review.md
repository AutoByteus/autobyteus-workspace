# Handoff: Solution Designer → Architecture Reviewer

- Result: `Architecture Design Complete`, SR-002 (answers ARCH-REV-001), `task_size=Medium`, `architectural_risk=High`. Route: architecture review (rule: Large or High).
- Package: `autobyteus-1070-notices-together`; Task autobyteus-1070, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the user.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1070-notices-together`, branch `codex/autobyteus-1070-notices-together`, base `origin/personal` at `c73c82f468`, finalization target `origin/personal`.
- Ticket folder: `tickets/in-progress/autobyteus-1070-notices-together/` in the worktree.

## The request

The user, 2027-01-01: "the software engineering team worked for a while and then ... I send a message and then the skill update was shown. ... Why wasn't it there when the team just started to work? It should immediately have this skill update." Direction: a run has the skill update when it starts to work again; how is the designer's. Done when a restored run with changed skills, changed tools and any other pending notice gets all of them with its first input, on every runtime; tested, merged, verified, cleaned up. He gave it much higher priority. No release is asked for.

## The solution in short

- Two gaps, both reproduced. An input carries only the first waiting notice. And the wake after an update, itself a notice, carries no other at all; the same holds for finished background tasks, a skill or tool notice to a busy run, and Model Router requests.
- An input carries every waiting notice. The five writers of a "notice-only" input change to the existing "shown as a notice" form, which already carries others; the notice-only form goes.
- Native AutoByteus stores the input and then its notices, as shown live. Replay reorders only what the two old writers stored notice first. No stored shape changes, no migration.

## What changed since SR-001

- **AR-001, accepted.** `isPrefaceOfInput` asks who wrote the input; the file is now `Modify`. Data Contract, "Which Stored Order", says how the reader tells the orders apart. Confirmed: no older external writer used another value than `AgentRun.postUserMessage` (git since the first version, 12,177 stored files).
- The "same millisecond" row is gone from the rejected scenarios; the case is part of UC-006 and AC-007. No change of intended behavior.
- Guidance: fixed clock or no wait, native and external. The native probe uses a fixed clock.
- **AR-002, accepted.** Three compositions listed as comment-only changes.

## To judge

- The tag `platform_input_preface` with `notices[]` (Data Contract), and the source type beside the port.
- D-3: removing the notice-only form for all five writers, and the member handle's filter.
- D-4: native's new record order and source event, with the narrowed replay rule.

## Good to know

- Approval: requirements approved by the Solution Designer within the direction; the user is informed.
- Source is unchanged. The prototype (production typecheck 0 errors, reproduction green) was removed again. `probes/all-notices…` fails on the current code; `probes/native-several…` needs the new names.
- Untracked `dist/` folders in the worktree are build output: stage files by name.
- Open risk R-1: no real runtime was run yet; API/E2E does it. Prerequisites, blockers, follow-ups: none.
- Next: architecture review, then implementation.
