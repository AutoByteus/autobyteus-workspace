# Result — autobyteus-810 (SR-001)

- Package: `autobyteus-810-applications-typescript`; Task `autobyteus-810` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager` for the founder.
- Original request: the founder's question (verbatim in the Task): what is needed so vertical AI applications can be written in TypeScript. Investigate and report; build nothing yet; the founder decides.
- Status: **Report complete; requirements `Ready for Approval`; awaiting the founder's decision** (DEC-001 build/scope, DEC-005 publication timing with autobyteus-789). Not Blocked, not Terminal.
- Workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript`, branch `codex/autobyteus-810-applications-typescript`, base `origin/personal` @ `a8d348cd22`. Documents are in the worktree, uncommitted. Nothing pushed, published or released.
- Constraints kept: scratch folder `/tmp/ab810` with the published devkit 0.2.0; runtime probes on a copy of the released AutoByteus with scratch data (copy deleted, hosts stopped); the founder's running AutoByteus and data untouched; no secrets used.

## Artifacts (absolute paths)

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript/tickets/in-progress/autobyteus-810-applications-typescript/`

- `typescript-for-applications-report.md`: **the report** (evidence table, gaps G1–G8 ordered by value with sizes and where they change, recommendation, fit with autobyteus-789, decisions)
- `investigation-notes.md`: evidence E-01..E-14, sources, unknowns
- `requirements-doc.md`: proposed requirements if the founder says build (UC-001..UC-007, REQ-001..REQ-010, AC-001..AC-008, DEC-001..DEC-006)
- `solution-revision-record.md`: SR-001
- `follow-ups.md`: FU-001, FU-002 (not TypeScript)
- `evidence/`: probe app, logs, probe scripts

## Key findings

The starter's sources are TypeScript, but nothing checks types (no tsconfig; `build`/`validate`/`dev` ship type errors). A handler can't declare its input under `strict` (TS2322). The page's backend calls are `unknown`. Errors show only a message (a stack would point into `entry.mjs`). Two of three examples have JS frontends. End-to-end typing is feasible as a type-only SDK change (proved at type level).

## Recommendation

Build G1–G5 + G7 (checked types, typed handler inputs and page calls, type errors in `dev`, TS stack traces, TypeScript examples and docs, `.ts` config). G6 and G8 later. Build after autobyteus-789's SDK changes merge. Ship one SDK minor publication and one AutoByteus release for both when timing allows.

## Route

No team handoff rule applies before approval (rules cover only completed design, evidence decisions and releases). The result goes to `/project_task_manager`; the founder's decision is asked in the Solution Designer's conversation. Next: on "build", record approval, then architecture design (reading gate: design principles + `DESIGN.md`).

## Open risks / unknowns

R-001 (file overlap with 789), R-002 (typed input mistaken for validated), U-001 (TSX browser failure inferred), U-002 (autobyteus-787 content unknown to this ticket).
