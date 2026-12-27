# Handoff Summary: autobyteus-979

An agent can list every account's usage limits and switch accounts when the user asks or agrees.

- Size / risk / route: Medium / High / independent reviews (design review, source review, API/E2E, test-code review)
- Delivery base: `origin/personal` at `23ac2b2fac`, merged into the ticket branch as `8569510320` (no conflicts)
- Finalized: merged into `personal` on `origin` as `ac4d0a881c`; ticket worktree and branches removed
- Release: none. The user has not asked for one; a release is available

## What changes for the user

- An agent that has `switch_agent_runtime_account` and `list_available_agent_runtimes` sees, for each runtime that runs on an account, the account in use and every other one, each with its own limits and resets.
- It switches when he asks or agrees. That is the page's Switch: working and limit-stopped agents continue on the new account.
- An agent that switches its own account finishes its answer first, at most one minute, then goes on with the new account.
- Such an agent sees the accounts' email addresses. No one else does, and they are in no log.
- Nothing switches by itself, and nothing else changes for other agents, the page or peers.

## What to tell the user

1. Only he can check a switch of his real accounts through an agent. It uses the same code as the page's Switch button; in testing his accounts were only read.
2. On Antigravity (and Grok when it takes nothing into a running turn), a message he writes while the switching agent is still answering is not answered directly: that turn is cut, and the continued agent finds the message in its work journal. It stays visible in the chat. Claude Code and Codex take it into the running turn.
3. Not checked: Windows, Linux, Intel Macs, and the Docker node-installs test.
4. To use it, an agent needs the two tools. The Project Task Manager does not have the new one yet (FU-001, after a release).

## Before a release that carries this ticket

Read the providers' terms again (QR-003; `evidence/terms-2026-12-27.md`).

## Verification

Verified from the evidence. Details and the post-merge rerun: `release-deployment-report.md`.

## Follow-ups (`follow-ups.md`)

| ID | State |
| --- | --- |
| FU-001 Give the Project Task Manager the new tool and say in its skill how to plan with several accounts | Not urgent; not sent yet: it makes sense once a release with the tool runs on the user's node |
| FU-002 The application account-switch test was red on the base | Fixed in this ticket, test code only, in `ba051d7d96` (pushed as `0c879adaaf`) |

## Commit IDs

Delivery changed one identity field (a committer carrying this computer's address) before the first push, which changed the IDs from that commit on. The ticket's reports cite the old IDs; `evidence/DEL-commit-id-map.txt` gives each pushed commit.
