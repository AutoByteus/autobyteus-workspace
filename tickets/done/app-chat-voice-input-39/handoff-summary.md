# Handoff Summary: autobyteus-39 (app chat voice)

**State: merged into `origin/personal` as `8f2cc256e2`. Nothing released.**

**Before this ships in a release: try the microphone in the packaged app and on a real phone with a real microphone (FU-010).**

## What Changes For The User

- The shared chat inside an application (SDK `mountAgentChat`) has a microphone when Voice Input can dictate. Words go into that conversation's box and are never sent by themselves. Desktop and phone app.
- AutoByteus shows "Microphone on for <app>" with Cancel outside the app's page. The app receives only availability, busy, the state of its own dictation and the words.
- Each conversation keeps its own unsent text.

## What It Takes To Reach Users

Nothing is released. A user gets the microphone only with all of: an SDK release with dictation (later than 0.5.0), an AutoByteus release with the host change, the application rebuilt and reinstalled. Lead Radar 1.3.0 bundles SDK 0.5.x, so it has no microphone until then (FU-001). The SDK publication, the release and the app rollout are not authorized.

## Where

- Worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-39-app-chat-voice-input`, branch `feat/autobyteus-39-app-chat-voice-input`, finalization target `origin/personal`.
- Base integrated and checked: `origin/personal` @ `6303ae9239`, merge `0f4ddbb108`. Last product-or-test change `ff7a9bb2e5`; later commits are ticket documents.
- `task_size=Medium`, `architectural_risk=High`; architecture review, source review (CRR-004, 10/10), API/E2E (API-REV-002, 95.3%), test-code review (CRR-003 Pass; CRR-005 Not Applicable).

## Not Proven

- A real phone (the phone proof uses a recording shell), packaged macOS and Windows, a physical microphone (the desktop run used a virtual one with synthesized speech).
- The browser probe and the packaged Linux journeys ran before the base merge; the base changed nothing they exercise.
- One server architecture test fails on the merged tree and on the base (`NAS-86`, FU-902-05).

## Follow-ups

`follow-ups.md`, FU-001 to FU-010; FU-004 and FU-006 were already sent.

## Task Constraints, Word For Word

"I" and "me" are `/project_task_manager`. It cleared the merge on 2026-12-22, after the Mac Project Task Manager's GO for `33266190b5`; the rest still applies.

> Respect existing microphone permission, voice settings and application isolation. Follow repo and package AGENTS.md, DESIGN.md, TESTING.md (test vault and live gates only for real providers, never read keys from .env or environment) and RELEASE.md as applicable. Coordinator and Delivery: HOLD any workspace merge to origin/personal until I give explicit clearance after Mac coordination. Ask me before merging. No release, SDK publication or app rollout authorized.
