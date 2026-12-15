# Coverage investigation · autobyteus-124 / Task 98 Round 24
2026-12-15 · Small / Low. Base f1128b47c5 → 74a7dba764 test → 55fd331024 move → 882f0e0531 review. S = autobyteus-server-ts.

## Independent Group Pick
Recorded before opening the implementation handoff. Compared base and branch, scanned source and tests across layers for the moved symbol, module names, retired exports, run text/code and start error, launch check, signed_out, signedOutRuntimes and both phrases. Matched E9's 19 files. Root AGENTS.md, TESTING.md, S/AGENTS.md and TEST-CATALOG.md unchanged since Round 23. No closer guides. Ran pnpm test-catalog:files for the groups below.
- **runtime-management:** keep launch-usability-check including new literal table, availability vs facts, no model, other availability errors. Five external runtimes, not native AutoByteus. No change to login state, settings, registration or readiness.
- **collaboration / remote-collaboration:** keep four collaborator-launch-resolver suites, runtime-choice, remote-delegation-receiver. Check fallback note punctuation and admission. Keep contract-stories gated off per AC-004.
- **agent-runs / app-runtime:** keep command coordinator and binding continuation for start failure propagation. **teams / orgs / app-config:** consumers, no altered planner, membership, binding, permission, config or availability semantics. Check for presentation of signed-out details; no UI behavior changes.
- **acp-runtime / antigravity-runtime / claude-runtime / codex-runtime / grok-runtime:** keep ACP factory and missing session, AGY factory, Claude session and output events, Codex sign-in failure. Check Claude event conversion. Execute ungated Grok Build replay (GraphQL creation refused on simulated unsigned session); collect Claude auth-marker and Codex not-signed-in with native gates off. **deepseek-runtime / autobyteus-runtime / agent-tools:** external name in literal table; native never signed out. Tool only reports facts, no change to underlying runtime or live CLI.
- **others:** imports, graph, baselines, web guards and cheap gates. All remaining groups unaffected: only helper placement and two internal exports change. No new required input, stream/status change, persistence, release, packaging or public contract change. No legacy expectations, no live provider or browser need.

## Combined plan
SR-001 approved, SR-002 design, E1–13, solution handoff/record and ARCH-REV-001; AR-001 resolved in SR-003 (count wording and gate expectations). IR-001 and CRR-001 independently reviewed one helper move, private exports and one new test case. FU-001: existing shared settings location only, separate nonurgent follow-up. SD-01/02 trials not counted. Reuse 55fd331024 results (no merge; only ticket records since), and the before control at 74a7dba764. Claude converter covered in IMP-05. No extra permanent tests required: literal case plus remote, backend and delegation coverage valid. Supplement with a scratch composition check for detail punctuation, not a second literal table committed to the product.

## Execution discovery
Root/S manifests, S/vitest.config.ts, TS build config and E2E headers. env -i, scratch HOME/TMPDIR and offline pinned Corepack, private loopback, serial jobs and one worker. Prisma and shared packages prepared on this worktree. No external credentials, vault, live provider, user node or data. Grok replay uses fixture CLI, test-owned in-process server, GraphQL and WS; test handles teardown. No need for dist/app.js to collect the gated-off stories. No fresh-build trigger, operation, SDK or generated input change. Remove scratch outputs after preserving excerpts.

| ID | Trace | Method |
|---|---|---|
| API-01 | UC-001–003 REQ-001–005 AC-001–004 | Reused IMP-01/02,04–11 with pre-move literal test and negative control, E9 unit list, declarations and byte comparison, gates. |
| API-02 | UC-002/003 REQ-002/005 AC-004 | Run E9's four E2E files together; expect ungated Grok replay to pass, other three skipped per SR-003. Inspect unsigned GraphQL creation assertions. |
| API-03 | UC-002/003 REQ-002/003 AC-002/003 | Scratch tsc output and Node probe through actual check and note formatter: mixed launch batch with node facts, runtime-only defaults, AGY availability, retained run/start text. Existing note tests use other details; check the moved detail in this frame directly. |
| API-04 | UC-001 REQ-001/005 AC-001/004 | Ticket graph at review tip and three web guards. |
