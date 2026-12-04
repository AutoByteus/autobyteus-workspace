# Architecture Design Complete — small-reds-725 Round D (autobyteus-725, item D6)

- From: Solution Designer, 2026-12-04 · To: `/implementation_engineer` (direct route: `Small` / `Low`, test code only)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-round-d` · Branch: `codex/small-reds-725-round-d` · Base: `origin/personal` @ `130b3056fa` · Target: `origin/personal`
- Ticket folder: `tickets/in-progress/small-reds-725-round-d/` — `requirements-doc.md` (REQ-D6 holds the whole design), `solution-revision-record.md`

D6: `application-agent-runtime-source.test.ts` (L57) red since 688's `809acffadb`: the Team observer now receives the event itself, the test's fake still sends `{ changeSequence, event }`. Fix the fake to the current shape; `origin` on its `TURN_STARTED` fixtures only if the code under test reads it; grep every `subscribeToEvents` fake for the old envelope (server and web tests, gated files included) and fix same-cause ones; run the file, its folder and the fixed files; list any other red. One committed tree, one result, background tasks stopped. Do not touch the C1 worktree (`small-reds-725-c1`). A product cause: stop and report.
