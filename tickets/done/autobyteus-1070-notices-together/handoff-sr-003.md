# Handoff: Solution Designer → API/E2E Engineer

- Result: `Evidence Decision` (DEC-005, DEC-006) with a corrected criterion, SR-003. It answers code review CRR-003 (`CR-002`) on API-REV-001.
- Package: `autobyteus-1070-notices-together`; Task autobyteus-1070, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the user.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1070-notices-together`, branch `codex/autobyteus-1070-notices-together`, base and finalization target `origin/personal` (base `c73c82f468`).
- Task size `Medium`, architectural risk `High`, unchanged.

## Request and goal

The user's direction: "A run has the skill update when it starts to work again, not some time later." Done when a restored run gets every waiting notice with its first input, on every runtime; tested, merged, verified, cleaned up. No release is asked for.

## What is decided

| Point | Decision | Evidence to use |
| --- | --- | --- |
| API-04, DeepSeek (AC-005) | The criterion was wrong; the product is right. DeepSeek, Antigravity and Grok Build 1 (outside a turn it started itself) take no message into a running turn. There, the next turn carries all that still wait. Claude and native take both notices into the turn; Codex and Grok Build 2 or later take the skill notice, and the tool notice goes with the next turn start | `evidence/API-04.txt`, `evidence/API-07.txt`. No new run is needed |
| API-04, Antigravity (DEC-005) | Two notice turns after the work are accepted. Each service had already sent its notice, so neither was waiting for an input. The agent has both, once each, before its next message | `evidence/API-04.txt`, `evidence/API-07.txt` |
| API-08 (DEC-006) | AC-007 is about the input's row and the notice rows, which keep their order. The tool row is out of scope: follow-up FU-001, not urgent, not a prerequisite | `evidence/API-05.txt`, `API-06.txt`, `API-08.txt`, `evidence/code-review-002/results.txt` |
| Grok Build 1 | Accepted without a real run. It refuses the message in the same code as DeepSeek, which ran | `acp-agent-session.ts` `acceptsJoin`; the unit test `grok-build-running-turn-messages.test.ts` |

Decided by the Solution Designer within the direction; the user is informed in the Solution Designer's conversation, 2027-01-01.

## Why this comes to you and not to architecture review

The wording of AC-005, AC-007, UC-004 and UC-006 changed. What the product must do did not, and there is no design, source or test change. ARCH-REV-002 and CRR-002 still hold.

## Next

Judge API-04, API-07 and API-08 against `requirements-doc.md` at SR-003 from the evidence you have, update your reports, and continue on your normal route. If the new AC-005 asks for something your runs did not show, run only that.

Open risks: none beyond the Grok Build 1 row. Blockers and prerequisites: none. Follow-up FU-001 is sent when the ticket leaves the team. Untracked `dist/` folders are build output: stage files by name.
