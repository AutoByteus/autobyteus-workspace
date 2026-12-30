# Handoff summary — autobyteus-927

**Parts 1 and 2 are delivered. Part 3, the page Agent Builder, is open.** The ticket folder stays in
`tickets/in-progress/`, and the worktree and branch stay.

On 2026-12-30 the ticket was to be closed without the page (DEC-049, SR-070). The same day, before anything was pushed,
the user withdrew that, as relayed by `/solution_designer`: "we still haven't finished with the UI. We should still
continue with the UI." The Solution Designer records this in its own documents; where they still say that the ticket is
closed, this summary is newer.

| Part | What | State |
| --- | --- | --- |
| 1 | Tools `start_evaluation_instance` and `stop_evaluation_instance` | Delivered: merged `1d6604be06`, beta `v1.5.22-beta.9` (`9ed7d842ee`) |
| 2 | The Agent Package Creator's evaluation skill uses the two tools | Delivered by the Agent Package Creator Team: merge `1a98f08` in `autobyteus-agents` (pull request 250) |
| 3 | The page Agent Builder | Not built. Requirements and a clickable design exist (FU-010) |

## What a user gets

Two opt-in tools. An agent that lists them starts a temporary second server with this node's keys and accounts in use,
loads agent packages into it, tests there and removes it. The Agent Package Creator now lists them; a user can also add
them to an agent himself. Module document: `autobyteus-server-ts/docs/modules/evaluation_instances.md`.

The tools are in the beta only. The latest stable release is `v1.5.21`; there the skill says that the evaluation could
not run (SR-058). No stable release was asked for.

## How it was checked

- Part 1: source review CRR-003, API/E2E API-REV-002 (`Pass`, 96%), test-code review CRR-004, reruns on the merged state.
- Part 2: the skill's runs on macOS (SR-058); the published installer on GitHub's `windows-2025`, 38 of 38 (API-REV-003,
  `evidence/R3-*`); one evaluation in the user's installed beta (SR-067).
- Delivery did not repeat part 2's checks. It confirmed that `1a98f08` is in `origin/main` of `autobyteus-agents`.

## Accepted and not proven

- DEC-037: a real provider accepting a copied key was not tried.
- DEC-038: met on the terms of DEC-045. Open on Windows: Windows 11 Home itself, a signed-in person's session, a runtime
  with a real sign-in, an upgraded installation, the first WSL setup's permission prompts and restart, a force quit.
- DEC-039: after a force quit of the desktop app while an agent works, the app's server can go on and the next start
  fails until it is ended, as today without a test (FU-004).
- DEC-040: the app deletes nothing in the folders of Claude, Codex, Grok and Antigravity; test chats stay there.
- DEC-042: a signed-in added Claude account or second Grok account was not run through the tools.

## Base integration

| Round | `origin/personal` merged | Rerun | Result |
| --- | --- | --- | --- |
| 1 (part 1) | `9e355bd872` as `71ec60d9f0`, then `04aee530c8` as `4c24a39ccc` | Cheap gates, and the tests that either side's changes reached: 104 in all | Pass; one passed after the `brief-studio` package was built (`evidence/DEL-01` to `DEL-03`) |
| 2 (records) | `e34ade4fb5` as `92b374bc85`, no conflicts | No tests: the ticket differs from `personal` only in its own folder. Document checks only | Pass |

`build-studio-server.ts` was at exactly 500 non-empty lines when part 1 was merged: the next line added there breaks the
limit.

## Commit IDs changed before the first push (round 1)

107 of the branch's commits carried this computer's name in the author address, and one line of
`solution-revision-record.md` carried its home-network address. This repository is public and the branch was unpushed, so
delivery rebuilt the commits: names, messages, dates and trees are the same except that one line. Earlier reports cite
the old IDs; the full map is `evidence/DEL-04-commit-id-map.txt`.

| Cited as | Now |
| --- | --- |
| `43a6ebb553` (delivery package) | `8d32777637` |
| `556e7b04d2` (reviewed source) | `2c9cc776dd` |
| `d64b6d8f88` (tests) | `a92ee2764f` |
| `6d5ade92b9` (round 1 source) | `5cf055824c` |
| `dda247df18` (SR-055) | `5dd7edc084` |

## Left open

- Part 3. Its design is in `autobyteus-web-design`, worktree `evaluations-927`, commit `990fc206`, not merged; the user
  has not given his final yes. Its sample questions (REQ-026) must fit what the builder does without REQ-025 (SR-069).
- Follow-ups in `follow-ups.md`. FU-010 describes the page; with part 3 staying in this ticket, what happens to that row
  is the Solution Designer's to say.
