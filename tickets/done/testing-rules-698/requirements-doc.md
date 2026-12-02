# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-698.
- Approved by: **the founder delegated the decision** (2026-12-02: "I think you will understand the project the best, so you decide yes or no"), and the PM decided YES on the Package Creator's whole text with its recommendations (autobyteus-691). The Solution Designer applies it exactly. This ticket is about these two project rule files, so changing them is in scope (project-documents.md).

## Scope Guardrail

- **In scope:** TESTING.md T1–T8 and RELEASE.md R1, exactly as in `source/TESTING.proposed.diff` and `source/RELEASE.proposed.diff` (the Creator's text).
- **Out of scope:**
  - R2 and T9 (dropped by the founder);
  - any other change to TESTING.md, RELEASE.md or DESIGN.md;
  - product source, migrations, a release;
  - autobyteus-623's worktree.
- **Preserved:** RELEASE.md's audit rule itself; every other rule of both files.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | TESTING.md carries T1 (Rerun by impact: own changes and after a base refresh), T2 (Cheap gates and whole suites), T3 (Fresh-start build: what is not a build input), T4 (Machine load, no wait loops), T5 (`env -i` with an allowlist), T6 (a contract change runs its package's own suite), T7 (Rule 9: a whole-suite or whole-probe failure no ticket caused is reported the same day as an urgent item) and T8 (Rules 11 and 12, with the receiver sentence), in the Creator's words |
| REQ-002 | RELEASE.md carries R1 (after new base commits, delivery runs the merge's rerun plan) in the Creator's words; the audit rule is unchanged |
| REQ-003 | The project text agrees with `shared/reusing-test-results.md`, and every command, path, anchor and rule number it names exists |
| REQ-004 | Two commits: one `docs(testing): …` and one `docs(release): …`. No other project-rule change |

## Acceptance Criteria

| AC | Expected | Verification |
| --- | --- | --- |
| AC-001 | `git diff 45d6be03be -- TESTING.md` equals the Creator's TESTING diff applied to the current file (no other hunk), and likewise for RELEASE.md | Diff comparison |
| AC-002 | Every command, path and anchor in the new text exists (rechecked on the final tree); the TESTING.md rule numbers are unique and in order | A check script or a listed manual check |
| AC-003 | The branch's diff outside `tickets/` is exactly TESTING.md and RELEASE.md | `git diff --stat` |
| AC-004 | The Markdown renders: the new section's heading and table, and the anchors resolve | Rendered preview or link check |
