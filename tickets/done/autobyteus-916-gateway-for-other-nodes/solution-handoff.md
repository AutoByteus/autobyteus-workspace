# Solution Handoff: autobyteus-916

- Result: `Architecture Design Complete`, SR-007 (corrects the design after code review CRR-001). Task size `Medium`, architectural risk `High` (evidence in `design-spec.md`)
- Request: Ryan wants the MCP Gateway page to show the addresses other nodes can use, first of all his Linux node on the same network, and wants those connections over https as in Key Vault. His words are in `investigation-notes.md`
- Approval: requirements SR-004, by Ryan. No open `Needs user` decision
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-916-gateway-for-other-nodes`, branch `codex/autobyteus-916-gateway-for-other-nodes`; base `origin/personal` @ `08e2a74b86`; finalization target `origin/personal`. After the merge: a new beta release (REQ-007, Ryan, SR-006)
- Documents, in this folder: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`; evidence in `evidence/`

## What To Review

Third round, after CRR-001, changed parts: "What Admission Answers", rules 2 and 5, `close()` under Pinned Connection, and the rows they touch (SR-007 in `solution-revision-record.md`). The code is implemented up to SR-005 (`a6bf3377fe`).

Earlier rounds, already passed:

Second round, changed parts: AR-001 to AR-006, listed in `solution-revision-record.md` under SR-005, plus one new rule: no row for an address the server does not listen on. First round's list:

- The certificate check and that nothing is sent before it (`design-spec.md`, Pinned Connection)
- The address form `#cert-sha256=…` as a contract
- Creating the node's certificate when the owner opens the gateway page, and the first point under Risks
- The moved address list and shared fingerprint function: Key Vault must not change

## Constraints

- Network admission and the token rule do not change.
- Never print or commit a real gateway token. Isolated data and test nodes only.

## What Is Proven And What Is Not

- Proven (EV-3): a Docker node on macOS imports the https config, discovers and calls a tool; another certificate gets no request; works on Node and on the app's Electron runtime.
- Not proven: a second machine (AC-002). Docker with the Windows app is untested, so its row is left out. The second machine needs a test-owned virtual machine with a bridged network card.
- No unit tests, builds or type checks were run for this design.

## Route

Handoff rule for High risk: `/architecture_reviewer`.

## Next

Architecture review; on pass, implementation.
