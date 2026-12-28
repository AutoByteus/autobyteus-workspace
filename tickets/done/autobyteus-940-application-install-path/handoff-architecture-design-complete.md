# Handoff — autobyteus-940, Architecture Design Complete

- Result: `Architecture Design Complete`, SR-004, answering ARCH-REV-001; task_size=Medium, architectural_risk=High
- Asked by Ryan (2026-12-23) through `/project_task_manager`, Task autobyteus-940: install an application by typing one absolute path, for a `.tar.gz` as well as for a folder. He removed the file button and asked for a beta in this ticket.
- Approval: Ryan, 2026-12-23, requirements baseline SR-002 (quote in `requirements-doc.md`)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-940-application-install-path`, branch `codex/autobyteus-940-application-install-path`, base and target `origin/personal` (base `959f3da568`)
- Ticket folder: `tickets/in-progress/autobyteus-940-application-install-path/`

## What Changed Since ARCH-REV-001

| Finding | Correction | Where in `design-spec.md` |
| --- | --- | --- |
| AR-001 | The path check lives in `services/`, beside its only caller | Ownership Map, Dependency Rules, Change Inventory |
| AR-002 | The path check opens the file (or folder) it found, before the consent question. Opening instead of `fs.access`: it tries the read itself. It comes after the file-kind and size checks | Ownership Map, Path Check rows 5 and 6, Tests, Design Walk |
| AR-003 | `ownerRefusal.ts` and its spec are in the inventory | Change Inventory, Tests |
| AR-004 | The stale words in `DESIGN.md:150` go; no rule changes | Change Scope, Change Inventory |
| AR-005 | The refusal's text is written down | Data Contract |

Also changed: Cases 48, 56 and 60 in `docs/design-cases.md` name this ticket. Approved behavior is unchanged.

## What To Review

1. The contract: two optional fields on `importApplicationPackage`, and two refusal codes that are questions to the owner.
2. The node alone decides whether a path is a file or a folder.
3. The removal of the upload route and its client, with nothing else calling it.
4. The published devkit's folder import stays as it is.

## Evidence And Limits

- The contract ran on a real built node with a throwaway patch, now reverted: `evidence/contract-prototype-output.txt`.
- Measured for AR-002: a file and a folder with mode 000 pass `stat` and fail on opening with `EACCES` (`investigation-notes.md`).
- Not run: the new path check as code, the dialog itself, and a node in a Linux container (AC-005, for validation).
- For AC-005: Docker's daemon was not running on this Mac on 2026-12-23. If no safe container is available at validation, API/E2E asks for an evidence decision instead of using one of Ryan's nodes.
- Applied route: `/architecture_reviewer` (architectural_risk=High).

## Decisions Already Made

- A file on the user's own computer can no longer be uploaded: Ryan's choice, with the cost explained (DEC-001).
- This dialog's Browse… goes too, and the install window stays (DEC-004, DEC-005): my reading of his answer, told to him.

## Open

- Risks: see the design's Tradeoffs And Risks. No blocked decision, no follow-up.
- Next: architecture review, then implementation. Beta after the merge, per RELEASE.md; no stable release.
