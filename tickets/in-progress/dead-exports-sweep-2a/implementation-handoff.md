# Implementation handoff · autobyteus-143 · Round 32

## Test Impact Plan

Before source edits, at `27851dd432` (base source `1b4121f8d3`). [IMP-00](evidence/IMP-00-impact.log) lists groups, reference checks and the API subset of the [98 approved files](evidence/SD-01-test-files.txt).

- **Update** only `tests/unit/agent-tools/mcp/agent-tool-mcp-run-session-id.test.ts`: remove the unused predicate's import and three direct checks, rename the remaining empty-input case. Keep derivation vectors, normalization, length and blank-input assertions. The registry looks up session keys without this predicate. No other test names a removed export or deleted declaration.
- **Keep** every other test. Primary groups: `agent-tools`, `mcp-and-tool-lists`, `server-lifecycle` (config) and `node-access` (credential proxy). Include all 28 groups mapped in IMP-00 to cover consumers, including application integration with the server and Brief Studio built. Use two workers for AC-003: local unit and focused integration files (88); API/E2E owns the nine API integrations and agent status WebSocket (10). No new behavior or assertion gap. Keep prior gates, no skips added.
- The additional module-path hits include gated E2E, migration and release tests and helpers/fixtures. None imports a removed name; typecheck consumers, do not launch live or unrelated suites. Other groups have no changed feature, owner, required input, tool list, exposure, route or data path. Web and script namesakes are independent declarations.
- **Structural proof:** check the anchored declaration forms, removed names and remaining flags; compare every affected JS module with the base and verify declaration emit and unused locals. Run `others` architecture checks, committed cycles, both typechecks, hygiene and web guards.
