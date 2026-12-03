# Architecture Design Complete — small-reds-725, Round A (Project Task autobyteus-725)

- From: Solution Designer, 2026-12-03 · To: `/implementation_engineer` (direct route: Round A `Medium` / `Low`)
- Requested by: `/project_task_manager` (the founder: "Merge small tickets into one and dispatch.")
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725` · Branch: `codex/small-reds-725` · Base: `origin/personal` @ `4a8c53c0f4` · Target: `origin/personal`
- Ticket folder: `tickets/in-progress/small-reds-725/` — `requirements-doc.md` (Round A Approved), `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`; source evidence copied into `evidence/source/` (219's logs and scripts, 688's RSM log)

## Round A only (B and C come later)

- **A4 (FIRST, added by the PM):** `tests/agent-work-journal/services/work-journal-run-updater.test.ts` N1 red since 695 (`TURN_STARTED` without `origin`). Product producers all set `origin` (DEC-A4, my reading): fix the fixture and every other test publisher of `TURN_STARTED` without `origin`; run the WHOLE server unit suite once (load ≤ 40), fix same-cause failures, list other reds; name the effect of the resolver's throw in dispatch and propose the safest behavior (no product change this round). If you find a real producer without `origin`, stop and report it to me at once.

- **A1 (714):** `remote-delegation-two-server` RC-12/RC-13 at a 1-minute load ≤ 20 (whole file; its cases share state). Green → name the load-slow step and make its wait load-safe from its cause. Red at normal load → find the cause (temporary diagnostics on beta's Team idle schedule and the delegator wake); product → stop, report. Answer whether the local and remote delegated-Team paths apply the same idle rule. Plus `os-file-event-probe.test.ts:33` and `DCF-E2E-007` (load-sensitive): causes, load-safe fixes.
- **A2 (715):** credential-proxy Team cells: first hypothesis, they send on `/ws/agent-team` before `CONNECTED` (lines ~391-393; 706's LIVE-CF-003 fix); second, the probe CLI's per-run folder for a member. Run with the local fake GitHub and a made-up token (219's scripts in `evidence/source/219-api-e2e/`); the vault's GitHub token is expired: do not touch the vault. A lead whose turn runs without the variables is a product defect: stop.
- **A3 (711):** `autobyteus-web/tests/e2e/runtime-switch-members-probe.mjs`: Org members through `units` (a Team unit through its Team file), a member's turn by its status; RSM-01..07; per case, does switching the runtime work (Org direct agent, Org Team member)? 688 Part B is not merged yet: work on this base, refresh onto it when it lands before A3's final run. Broken switching is a product defect: stop.

Every cause named (test stale / product broken). New base reds found: one list in your result. Rule files (TESTING.md, RELEASE.md, DESIGN.md): no change; a proposal only as its own unmerged commit with exact wording.

## Constraints

Load: A1 at ≤ 20, others ≤ 40; one heavy run at a time; no wait loops (load was 72 at 16:35: do the reading and A3's code first). `env -i` allowlist; no Docker; evidence only in `evidence/`; delete only your own files by exact name. One committed tree for the round; one result; stop background tasks before routing.

## Route

- 2026-12-03: Round A `Architecture Design Complete` → `/implementation_engineer`.

## Revision SR-003 (2026-12-03, the PM's decisions)

- Round A = A4, A2, A3's probe fix (Org members through `units`; turns by status), A1b, RC-13. Test code only: say so in the handoff. Commit and hand off now, after refreshing onto the current `origin/personal` head (if 688 Part B landed and touches the probes, resolve and say so).
- RC-12 moves OUT to Round C with C1 (same subject). Keep the log-only diagnostics out of every commit (remove them from `src`/`dist` before committing; keep the patch in `evidence/` for Round C).
- FU-001 = autobyteus-727 (product; not fixed in 725). FU-002 = a Round C design note.
