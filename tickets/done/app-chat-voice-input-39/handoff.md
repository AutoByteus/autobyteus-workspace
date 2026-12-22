# Handoff — Architecture Design Complete, revised (Solution Designer, SR-002)

- Task: autobyteus-39 "Enable platform Voice Input in shared app agent chats, including Lead Radar", Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for Ryan
- Classification: `task_size=Medium`, `architectural_risk=High` (external contract grows; an app can ask for a recording and receive its words). Route: independent architecture review
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-39-app-chat-voice-input`
- Branch: `feat/autobyteus-39-app-chat-voice-input`, base `origin/personal` @ `e19bc82c07`; finalization target `origin/personal`
- Ticket folder: `tickets/in-progress/app-chat-voice-input-39/` in that worktree

## Constraints From The Task, Word For Word (every role carries them on)

> Respect existing microphone permission, voice settings and application isolation. Follow repo and package AGENTS.md, DESIGN.md, TESTING.md (test vault and live gates only for real providers, never read keys from .env or environment) and RELEASE.md as applicable. Coordinator and Delivery: HOLD any workspace merge to origin/personal until I give explicit clearance after Mac coordination. Ask me before merging. No release, SDK publication or app rollout authorized.

"I" and "me" are `/project_task_manager`. The hold was repeated on resume: "no workspace merge into origin/personal until I give explicit clearance." No clearance has been given.

## The Solution In Short

The app page keeps its isolation. Its chat panel asks AutoByteus to dictate. AutoByteus records with its existing Voice Input and returns only the state and the words. The words go into the box of the conversation that asked, and are never sent by themselves. AutoByteus shows its own "Microphone on for <app>" notice with Cancel, and discards the recording if one of its own menus, panels or questions opens over the app while the microphone is on. Unsent text is now kept per conversation. Lead Radar needs no source change, but needs a rebuild with the new SDK, and AutoByteus with this change.

## Changed Since ARCH-REV-001

All five findings and both Lows are accepted; `solution-revision-record.md` SR-002 lists the answer to each. The main additions are the Eligibility block in `design-spec.md` and DEC-005 in `requirements-doc.md`. The two messages, owners and deviations are unchanged.

## Please Look Hardest At

0. In this round: Eligibility (two conditions), DEC-005, and the move of `isSomethingOpen` to `applicationHostStore.isPageCovered`.
1. The two messages and their lifecycle (Data Contract; exactly one `ended` per dictation).
2. Who may start a recording, and DEC-001 (a notice instead of a consent question).
3. Late words after a change of conversation, app or page; the `busy` case.
4. The two deliberate deviations (client `WeakMap`; the small copy of the joining rule and status words in the SDK).

## What Is Established, And What Is Not

- Measured in Chrome 151 with production's sandbox and a fake microphone: the host can record on a click or key press in the page; the page itself cannot; a message without a click carries no user action; the contract carries the main flows and refusals (stub transcriber).
- Not run: product code (none is written), the packaged desktop, real phones, a real transcription.

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (FU-001, FU-002; none urgent), `evidence/design-probe/`.

## Temporary Things To Remove At Cleanup

`/home/ryan-ai/hdd_drive/autobyteus_org/scratch-39/` (a read-only Lead Radar clone and the install log) and `/home/ryan-ai/hdd_drive/t39/` (short TMPDIR for Chrome). Both are this ticket's.
