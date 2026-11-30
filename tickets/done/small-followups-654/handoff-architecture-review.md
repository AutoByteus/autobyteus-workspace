# Handoff — autobyteus-654 Architecture Design Complete (SR-001)

- Package `small-followups-654`. Task autobyteus-654 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), from `/project_task_manager`, carrying the founder's merged small follow-ups.
- Result: `Architecture Design Complete`, task_size `Large`, architectural_risk `High`. Route: `/architecture_reviewer`.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/small-followups-654`, branch `codex/small-followups-654`, base `origin/personal` `0fdf69b620`. Ticket docs only; not pushed.

## What it is

About 30 small independent items (web, server, autobyteus-ts, probes, docs), each verified against the base. Each item's verdict is in requirements-doc.md "Item verdicts".

- **Dropped with evidence:** O, J2, N.
- **Not started:** F, G.
- **Done elsewhere:** H1.
- **Rounds:**
  1. web and test fixes;
  2. larger items;
  3. P, after the founder chooses between two runnable layouts.

## Look closely at (the High items)

1. **I1:** native ingest stops storing the hand-over preface as a notice, and the projection hides stored old ones through one predicate shared with the live stream's marker-echo rule. No migration.
2. **K1:** `read_file` checks size first, refuses whole-file text reads over 2 MiB (DEC-004), and streams line ranges.
3. **H2–H4:** the Team stream recovery state machine (invalid snapshot → `reopen_required`; the recovery wait is not a failure; the link retries on the new context).
4. Single-owner moves: **L1** (status icons), **L2** (run-ended tasks in the run status state).

## Documents

All under `tickets/in-progress/small-followups-654/`:

- requirements-doc.md
- investigation-notes.md
- design-spec.md
- solution-revision-record.md
- follow-ups.md
