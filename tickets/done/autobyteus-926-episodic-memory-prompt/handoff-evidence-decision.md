# Evidence Decision DEC-006: autobyteus-926

- Package: `autobyteus-926-episodic-memory-prompt`, `SR-003`; requirements approval and design unchanged (`SR-002`)
- Request: API/E2E, API-REV-001: the build-dependent checks are held because the load is above 20.
- Criteria: AC-003, AC-004, and the repository gates.
- Decision: run every remaining check on this Mac now. Do not wait for a lower load, use another host, or mark a check unverified because of load.
- How: one heavy run of yours at a time; web suites with `--maxWorkers=2`; one browser probe at a time; read `uptime` before each heavy run and record it in the evidence. No wait loops.
- Decided by: Solution Designer, on the user's standing rule: `/Users/normy/.autobyteus/server-data/memory/semantic-global/founder-rule-machine-load.md`. It names this case: `TESTING.md`'s "start a narrower check" branch does not make a run wait.
- A timeout under load: rerun that file alone once and record both. If it fails again, judge it as usual.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-926-episodic-memory-prompt`, branch `codex/autobyteus-926-episodic-memory-prompt`, base `origin/personal`
- Accepted untested scope, blockers, follow-ups: none.
- Next: finish the round and hand on by your rules.
