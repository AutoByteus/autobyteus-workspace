# API/E2E Test Review Report — autobyteus-741 (tool-list-vanished-tools)

## Review Meta

- Review Round: `1`
- Trigger: API/E2E round 1 Pass (API-REV-001) from `/api_e2e_engineer`; one new durable gated suite
- Requirements Doc Reviewed As Context: `tickets/in-progress/tool-list-vanished-tools/requirements-doc.md` (SR-001)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, as cited by the suite and the coverage investigation
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-003)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed As Context: `evidence/CMR-01-CODEX-diagnosis.md`, `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-002, ARCH-REV-003
- Implementation Revision Record Reviewed As Context: IR-001
- Original Code Review Report: `tickets/in-progress/tool-list-vanished-tools/code-review-report.md` (CRR-001, Pass)
- Code Review Revision Record: `tickets/in-progress/tool-list-vanished-tools/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Coverage Investigation: `tickets/in-progress/tool-list-vanished-tools/api-e2e-coverage-investigation.md`
- Execution Coverage Report: `tickets/in-progress/tool-list-vanished-tools/api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: `Pass`
- Final Validation Confidence: 95% (API/E2E's)
- Prior unresolved test-review findings rechecked: None (first test review)
- Project testing guideline(s) applied: `TESTING.md` (worktree root), as the coverage investigation records: built server, `env -i` with an allowlist, a throwaway `HOME`/`CLAUDE_CONFIG_DIR`/`CODEX_HOME`, the vault for Claude, per-runtime gates. Conflicts or discrepancies: None.
- Supported Product Scenario Basis Confirmed: `Yes`. Studio restart with restored runs before the background MCP load (BEH-001/BEH-002); a slow or failing MCP server start (RSK-001, the founder's droplet SSH server); Tools-page re-discover, disable, enable and delete (BEH-003, BEH-005); a definition save during a re-discovery (REQ-003).

Branch reviewed: `codex/tool-list-vanished-tools-741-api-e2e`, commits `be3af4b688`, `9e4c3d09f5`, `6d3de2c0be` (test), `fcdc0bd528` (docs and evidence). Source under test is unchanged (`690eaaed10`).

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts` | Added | CMR-01 (AC-001/003/004/005/008), CMR-02 (AC-004 alternate), CMR-03 (AC-002/007), CMR-04 (AC-006), CMR-05 (REQ-003/RSK-001), CMR-01-CLAUDE, CMR-01-CODEX | Configured MCP tools reaching running agents across a real restart of the built server and later changes | About 470 lines. One per-runtime node factory, then one gated `describe` per runtime. |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | The header maps each CMR ID to its ACs. `it` titles state the outcome. Every `expect` carries a message naming its case and AC. |
| Assertions prove approved requirements, not incidental details | Pass | Assertions are on the run's own session tool list (`LIST_TOOLS`), the notice rows in the run's history (by notice sender), `seen_tool_names.json`, and a real `cmr_echo` call returning its token. REQ-007 is proven by asserting the load's completion line is absent while the restored run answers. CMR-BASE shows CMR-01 is red on base with the founder's notice. |
| Fixtures, setup, helpers and data builders reuse meaningful repetition | Pass | One `configuredMcpNode` factory serves all three runtimes. `restartJourney` is shared by CMR-01 and the two live variants. Shared helpers come from `test-runtime-bootstrap.mjs`, `websocket-command-helpers`, `agent-stream-frames` and `history-entries`, and the real fixture is `mcp-stdio-fixture-server.mjs`. Local `until`/`wait` follow the existing e2e pattern. |
| Test isolation and determinism fit the boundary | Pass | Each runtime runs on its own built node, data root, HOME and CLI home. The gate holds by file presence rather than by timing, and the window is checked rather than assumed (`loadDoneInWindow`, `stillHeld`, `gate.starts()`). `PASS_MS` (3 s) before positive notice assertions follows `live-tool-list-updates`. A slow pass would fail loudly, not pass falsely. Cases CMR-02…CMR-05 build on CMR-01's runs in one `describe`, as a sequential journey; vitest runs them in order within the file. |
| Large file stays coherent and navigable | Pass | One behavior surface; three runtime blocks over one factory |
| No stale, duplicated, disabled-without-reason or compatibility-only tests | Pass | New file. The `runIf` gates are the documented gates, not disabled tests. |
| Coverage agrees with the coverage investigation and execution evidence | Pass | CMR-01…05, CMR-01-CLAUDE, CMR-01-CODEX and CMR-BASE are recorded with evidence. The Codex prompt change (`6d3de2c0be`) matches `CMR-01-CODEX-diagnosis.md`. |
| Callers and fixtures exercise an independently established scenario | Pass | The gate script stands in for a slow or failing external MCP server start, an established scenario (RSK-001, E-16), and the real fixture server answers behind it. |
| Each test enters through the real trigger and follows the real steps | Pass | The process is restarted with SIGTERM, and the built app's own startup order restores runs before the background task. Every change goes through the GraphQL mutations the Tools page and definition editor use, and every input through the run's WebSocket. The live cases ask the model in natural language and read the tool call from the run's history. |

## Findings

None.

Non-blocking notes (no action required):
- The Codex live prompt has no "if you do not have it" escape (`:214-217`). A truly absent tool still fails the case, because no successful call carrying the token is recorded, so the change does not weaken the proof.
- `pickModel` is local rather than `helpers/live-model-choice.ts`. It reads the node's own catalog by fragment, which is a different purpose. Not worth a change.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts`
- Unresolved finding IDs: None
- Recommended Recipient: `delivery_engineer`
- Notes: No rerun; the changed assertions can be judged from the diff and the recorded evidence (CMR-*, CMR-BASE).
