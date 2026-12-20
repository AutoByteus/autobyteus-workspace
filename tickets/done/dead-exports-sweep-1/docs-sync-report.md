# Documentation review · autobyteus-141 · Round 31

Small / Low direct with standing reviews. Reviewed against origin/personal 4452aedf72 through eb65fc32db.

No long-lived edits needed. No project guide references the deleted imported-memory-explorer-adapter or the three deleted MCP reset hooks. The 28 declarations are internal to the server, not a supported SDK surface. Active memory exploration, MCP dispatch, startup and node access are unchanged. DESIGN.md, TESTING.md, RELEASE.md and TEST-CATALOG.md need no changes: no new convention, changed test, command or rollout. The node access model already documents NA-4 correctly.

The test host assumption (FU-001, urgent) and inaccurate runs-in-container.ts comment (FU-002) predate the sweep. Both now belong to autobyteus-142; see follow-ups.md. No policy, fixture or rule edits here.
