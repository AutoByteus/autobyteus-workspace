# Implementation handoff · autobyteus-142 · node-access-e2e-container-host

## Test Impact Plan

Before edits at `9dbe659e27`. [IMP-00](evidence/IMP-00-impact.log) lists the catalog selection and search hits. The server tree, shared test support and lock match Round 31 API-02 at `441ad036eb`: the container admitted the outside address (200, not 403) and produced no refusal log. Reuse that failing baseline rather than repeat it.

- **Update setup only** in `node-access`'s existing model suite. Keep all 23 cases and assertions. Its in-process node needs a computer's fact to exercise NA-3. Verify the added block, source comment and unchanged emitted JS; run both typecheck gates, committed-tree cycles, architecture and `others` gates. No new test, changed rule, catalog edit or production injection point.
- **Keep and run** `node-access`'s network-admission unit (actual NA-4 logic with injected facts) and `remote-collaboration`'s private-network-resolver unit (same mock precedent). API/E2E owns the clean and inherited model runs, the temporary refusal mutation and restoration proof, and `server-lifecycle`'s studio HTTP contract integration with its unmocked container branch. Record the computer-host limitation per AC-005.
- **Keep, no other behavior reached.** Other hits in those groups and in `remote-access`, `extensions`, `migrations` and `computers` read the unchanged real fact, provide their own facts, or refer to related scenarios. The suite-local mock cannot affect those files or the Docker probe. No removed names, changed owners, shared setup, production edges or runtime changes; other groups and broad live or Docker runs are not selected.
