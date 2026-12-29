# Handoff — The SDK's ready-made parts in English and Chinese

- Package: `autobyteus-1029-sdk-parts-language`; Project Task autobyteus-1029
- Classification: `Architecture Design Complete`, `Medium` / `High` (new public members of the published SDK; the agent chat's model keeps facts in place of words)
- Current solution revision: `SR-002`; requirements Approved, design Ready
- Handoff rule applied: Architecture Design Complete with High risk → `/architecture_reviewer`
- Next action: architecture review, round 2 (AR-001 to AR-003); on Pass, implementation

## The Request

Delegated by the Project Task Manager (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). The user, 2026-12-29: "I want to support multi-language for different applications", "English and Chinese"; on doing this before the next application SDK release: "Yes, I agree".

Outcome: the agent chat, the computer viewer and the startup screen follow the page's `language` (autobyteus-1003) and its changes. Applications get it by rebuilding with the SDK that contains it.

Constraints:

- This repository is public: name no private application in code, documents, tickets or tests. Tests use invented data only.
- No release without the user's word. No application SDK release before this ticket is merged.
- The application owns its language; AutoByteus's is a suggestion (the user on autobyteus-1003, its DEC-007).

Done when: the three parts show in both languages and follow a change; merged into `personal`, verified and cleaned up; follow-ups recorded; the Project Task Manager told what an application has to do (the Solution Designer does the last).

## The Solution

Each part has one table of words per language and chooses it whenever it draws. The language is the one the application gives, else the page's, else the browser's. At a switch a part draws again in place. The entry the user was reading stays where it is. For that the chat keeps facts (which tool, which error, which refusal) in place of finished words. An error whose sentence the SDK wrote itself is marked where it is made, so the chat can word it; what the node sent stays as sent. New for applications: `language` as an option of the chat and the viewer, and `setTexts` on the chat for its own texts.

## Approval Basis

Approved by the Solution Designer within the direction, 2026-12-29; the user is informed in the conversation. DEC-001 to DEC-005 are in the requirements; none was left for the user.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1029-sdk-parts-language` (no `pnpm install` yet)
- Branch: `codex/autobyteus-1029-sdk-parts-language`, from `origin/personal` at `9e637a8631`
- Finalization target: `origin/personal`

## Known Limits

- No prototype was built. That a redraw keeps the focus and the box is read from the existing `draw`, which `setSubtitle` already uses.
- Work does not wait for the Mac's load: one heavy run at a time with capped workers, the load recorded (the user's standing word, 2026-12-12 and 2026-12-15).
- GitHub access for delivery is the Mac's configured git remote and `gh` login, as `RELEASE.md` describes (the user's standing decision).
- FU-001: the node's sentence under "Agent runtime changed" stays English. Not urgent, not sent yet.

## Documents

In `tickets/in-progress/autobyteus-1029-sdk-parts-language/`: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `design-review-report.md`, `architecture-review-revision-record.md`, `evidence/architecture-review-round-1.txt`.
