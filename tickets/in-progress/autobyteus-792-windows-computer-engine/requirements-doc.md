# Requirements Document — autobyteus-792 AutoByteus for Windows users through the Computer Engine

## Document Status

- Status: `Draft` (discussion with the founder first, as he asked; then investigation with one real Windows test)
- Current solution revision ID: none yet (SR-001 at the first coherent baseline)
- Package identifier: autobyteus-792-windows-computer-engine
- Request / ticket: Project Task autobyteus-792 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-12
- Approved by: not yet

## Problem And Desired Outcome

- The founder (2026-12-11): "the currently the Windows user cannot really use our product"; his idea: start a computer with AutoByteus from the UI and connect to it. Dispatched 2026-12-12 on his word: "I want to discuss with that team for the computer on Windows".
- Desired outcome: to be decided with the founder after investigation and one real Windows test (the Task's "Done when").

## Use Cases

To be written after the discussion and the investigation.

## Scope Guardrail (Mandatory)

- No build, merge or release before the founder approves requirements and design (Task constraint).
- Nothing bought or installed on the founder's machines without his word; a Windows VM on his Mac (M1 Max) needs a licence and cannot run WSL2 (no nested virtualization).
- Linux is Task autobyteus-800 (ryan-ai-linux); `computer-folders.ts` is not edited without checking with the PM (the Linux branch carries DEC-008).

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| DEC-001 | Who the Windows users are | Founder 2026-12-12: "a lot of Windows user they don't understand anything so it's just the normal user right … whatever user who is running the trying to install it". Everything works with clicks; no command for the user to type. | Founder | Decided |
| DEC-002 | What is built: AutoByteus itself runs inside the Linux the Computer Engine brings on Windows; the Windows app is the window to it | Founder 2026-12-12 (correcting my first reading, which was "computers for agents only"): "they need to run our application inside … the computer itself … because our runtime doesn't work on Windows … a lot of them don't know how to use a wsl … why not run our application inside … the computer uses Linux … and pair with or just have access control to it so that user can open a separate window … some users don't even know how to install docker". So: Task point 2 ("Run AutoByteus in Linux") is the goal; no Docker or WSL knowledge asked of the user; the app connects by itself. | Founder | Decided |
| DEC-003 | A real Windows PC (x64) for the WSL2 test | asked 2026-12-12; the founder's Mac cannot run WSL2 | Founder | Needs user |
