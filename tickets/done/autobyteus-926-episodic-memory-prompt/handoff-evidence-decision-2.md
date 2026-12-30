# Evidence Decision DEC-007: autobyteus-926

- Package: `autobyteus-926-episodic-memory-prompt`, `SR-004`; requirements approval and design unchanged (`SR-002`)
- Request: API/E2E, API-REV-001: the test vault is offline, so the native and test-owned Claude live runs cannot start.
- Criterion: AC-003.
- Decision: the proposed replacement evidence is accepted.
  1. The real installed CLIs against a scripted model on this computer: capture the instructions in the request of a later run (exact section, own catalog path), then a tool call that opens that catalog and a reply. For Claude and for native AutoByteus's provider request.
  2. The ungated Claude interrupt and signed-out checks.
  3. `agent-semantic-memory-live` on Codex: `RUN_CODEX_E2E=1` with a throwaway `CODEX_HOME` that links to the host's `auth.json` (`TESTING.md`, "Test-only runtime CLI settings"); never copy or print it.
- Do not start the vault or another build on its data, and do not use the host's Claude login instead.
- Decided by: Solution Designer (low, bounded risk).
- Accepted untested scope: how a real Anthropic model reacts to the section, on Claude and native AutoByteus. Report it as unproven, not as passed.
- Follow-up for this ticket: none; the broken vault start script is not caused by it.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-926-episodic-memory-prompt`, branch `codex/autobyteus-926-episodic-memory-prompt`, base `origin/personal`
- Next: finish the round and hand on by your rules. DEC-006 (the load) still holds.
