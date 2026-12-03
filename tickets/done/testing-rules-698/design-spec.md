# Design Spec

## Basis

- `requirements-doc.md` SR-001 (`Approved` by the founder's delegation and the PM's decision).
- `investigation-notes.md`.

## Task Size And Architectural Risk

- `task_size`: **Small**. Two documents, applying text that is already decided.
- `architectural_risk`: **Low**. Docs only: no code, no contract, no data.
- Route: **direct to implementation** (`get_handoff_rules`).
- Owners (project-documents.md): TESTING.md is the API/E2E engineer's, and its validation round checks the TESTING text. RELEASE.md is the delivery engineer's, and its delivery round checks R1.

## Design

1. Apply `source/TESTING.proposed.diff` to `TESTING.md` with `patch` (it applies cleanly at `45d6be03be`). Commit only `TESTING.md` as `docs(testing): rerun by impact after a merge, cheap gates and whole suites once per ticket, machine load without waiting, env -i for test servers, contract suites, a red no ticket caused, rules 11 and 12 (autobyteus-698, from autobyteus-691)`.
2. Apply `source/RELEASE.proposed.diff` to `RELEASE.md` the same way. Commit only `RELEASE.md` as `docs(release): after new base commits delivery runs the merge's rerun plan (autobyteus-698, from autobyteus-691)`.
3. Do not edit the text. If a hunk no longer applies (the base moved before the work starts), rebase the hunk's words onto the current lines without changing them, and say so in the handoff. If 623's bullet has reached personal by then, keep it intact.
4. Recheck AC-002 on the final tree (the commands and paths in `investigation-notes.md`, the anchors, the rule numbers).
5. Commit the ticket documents separately (`docs(testing-rules-698): …`).

## Change Scope

- **Changed:** `TESTING.md` and `RELEASE.md`, plus the ticket folder.
- **Not changed:** product source, other docs, DESIGN.md, AGENTS.md.

## Notes for delivery

- No fresh-start build: no build input changes.
- No suite is needed beyond the docs checks.
- After the merge, the Solution Designer tells autobyteus-623's Solution Designer (`solution_designer_b2b085ced16d45479c46350d19ae49a2`) to merge personal into 623's branch and keep its Docker-launcher bullet.
