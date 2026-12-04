# Investigation Notes — small-reds-725 C1 (phase C-2)

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-c1`, branch `codex/small-reds-725-c1`, based on Round C's committed tree `c3407672f4` (itself on `origin/personal` @ `76049d5fe1`, 688 Part B); target `origin/personal` after Round C merges.
- `requirements-doc.md` here is a copy of Round C's canonical requirements at its SR-007 (REQ-C1, REQ-C2 and DEC-C1..C8 govern C1).

| Source | Finding | How |
| --- | --- | --- |
| `delegated-run-idle-shutdown.ts:44-74` | Agent owner's arming and fire path | Read |
| `delegated-team-idle-shutdown.ts:38-46`; `root-team-run.ts:207-210, 440-448` | Team owner, its feed, its ambiguous boolean | Read |
| `task-execution-idle-shutdown-schedule.ts` | Timer mechanics; `arm` replaces | Read |
| `lifecycle-status-event-transformer.ts:53` | Canonical status before every backend event | Read |
| `agent-run-termination.ts:72-90` | The guards, unchanged | Read |
| 701 `evidence/IMP-11-agy-m2-green.log` | The task-end branch is redundant today | Reproduced (701) |
| Round C `evidence/C1/IMP-C1-01`, `IMP-C1-02` | 16 pass, 4 red exactly at rules 1 and 3 (both owners), before and after 688 Part B | Reproduced |
| Round C `evidence/RC12/IMP-RC12-04-R1-*` | RC-12 passes at load 15.58 (152 s); beta's Team side not logged (WARN level) | Reproduced |
| 219 round-2 logs (Round A `evidence/source/219-impl-round-2/`) | RC-12 failed under loads 12-80, the Team never stopping within 346 s | Read |
