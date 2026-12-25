# Handoff: autobyteus-72, An application can require an extension

- Result: `Architecture Design Complete`, SR-002 (answers ARCH-REV-001: AR-001, AR-002). `task_size=Medium`, `architectural_risk=High` (new key in the public package contract, SDK method, routes and phone permissions).
- Route: `/architecture_reviewer` (rule: Architecture Design Complete with architectural_risk=High).
- Requested by: Project Task Manager, run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`; part of autobyteus-28.
- Requirements: approved by the Solution Designer within the direction; the user approved the plan on 2026-12-25 and is informed of the contract and the picture in the conversation.
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-72-app-requires-extension`, branch `codex/autobyteus-72-app-requires-extension`, base and finalization target `origin/personal` (created at `1ef51a4a18`). Dependencies are installed there and the server's Prisma client is generated.

## What it does

`"requiredExtensions": ["computer-engine"]` in `application.json`. The configuration page (desktop, inside the application, phone) says which required extension is missing and links to its card in Settings → Extensions. Nothing is blocked. The application's page can ask with `applicationClient.requiredExtensions.list()`.

## Please look at first

1. The status has its own service and routes and is not part of the launch configuration view, so no launch depends on an extension (design-spec.md, Current-State Read, Dependency Rules).
2. The six states and their rule, tried on the real extension manager (Data Contract; probe).
3. The settings link for a not installed extension (DS-003) and its unchanged uses (UC-008).

## Constraints

- The repository is public: name no private application in code, documents or commit texts. The sample is `applications/computer-desk`.
- Test-owned instances and data only; never the user's running AutoByteus (`~/.autobyteus`, port 8000). Provider keys only through the test vault.
- Done when: merged into `origin/personal` (newest first, overlap checked; Project Task Manager told afterwards), an AutoByteus beta released, then the SDK packages published, cleaned up. No stable release.

## Open

- ASM-001 (coming back from Settings reads the status again): rendered check.
- FU-001 (listing), FU-002 (readiness notice in another node's window): not urgent.

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `ui/configuration-page-mock.png`, `probes/required-extension-state-probe.test.ts.txt`, all in this folder.

Expected next: architecture re-review of SR-002.
