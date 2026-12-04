# Handoff Summary

> **Ticket status: complete.** Delivered on `origin/personal` (merge commit in `release-deployment-report.md`); no release.

## Summary Meta

- Ticket: `native-app-tool-search` (Project Task `autobyteus-54`, Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`). Requested by `/project_task_manager` for Ryan; prerequisite P-1 of autobyteus-36 (Lead Radar).
- Date: `2026-12-04`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: `Direct Low-Risk` (no architecture review, no source review, no test-code review; API/E2E `API-REV-001` Pass, final confidence 95%).
- Current Status: `Verified from evidence; finalized on personal; no release`.
- Branch: `autobyteus-54-native-app-tool-search` (never pushed: `pushRemote = no_push`), bootstrap base `origin/personal` `8340b9069a`, integrated with `origin/personal` `c0f7cfe7b0` (48 commits, clean merge `6c0036cffc`). Product code `2a07accdb8`; tests `628fbd2e53`, `83f00682e7`, `59190665fe`, `6ea657fe3a`; delivery commits and the `--no-ff` merge into `personal`: ids in `release-deployment-report.md`.
- Delivery rounds: `DR-001` (`delivery-revision-record.md`).

## Delivery Summary

- **An application's agent on the native AutoByteus runtime now finds its application's tools.** The tool search described a tool by a node-wide registry lookup that knows only registered tools, so a per-run application tool was named in `search_tools`' list but never found, and models that call through search (local models, API-key models such as Nebius) gave up or looped at the first application tool call. Now each tool the agent has is described by the definition its own instance carries; the application tool carries its declaration as its definition; the registry is the fallback only for an instance with none.
- **A wrong `call_tool` call is answered with the schema.** When a tool called through `call_tool` finds its arguments do not fit, the tool result names the problems and carries that tool's definition as `search_tools` returns it (`The argument schema of '<tool>': {…}. Call it again through call_tool with arguments that match it.`). The tool throws one typed error (`ToolArgumentsError`) and the tool phase tests for it by type, never by message text. The server's application tool maps the shared gateway's `APPLICATION_TOOL_INVALID_INPUT` to it; the gateway and its text are unchanged, so Codex, Claude and Antigravity application runs read what they read before.
- **Nothing else moves:** the request's tools of a native run are the same six, byte for byte, in both list modes and for six provider formatters (`IMP-15`, `NAT-3`, live requests).
- **Real models (AC-005, the critical criterion), on an LM Studio host, with a node built from this branch, the real Lead Radar release and a logging proxy, no owner keys:** `qwen/qwen3.6-35b-a3b` searched `submit_profile`, got its schema and its `call_tool` call returned `Profile saved.`; `google/gemma-4-26b-a4b` called wrong twice (`submit_profile`, `report_search_failure`), each answer carried the missing properties and the schema, and the second call ran. On the base, qwen gave up with "No searchable tool matches" and gemma looped on the gateway's refusal (`API-27`). Both live runs end at the search step: this machine has no search provider, which is outside the ticket.
- **Durable test added:** `autobyteus-server-ts/tests/e2e/applications/native-application-tool-search.e2e.test.ts` (gated `RUN_NATIVE_APP_TOOL_SEARCH_E2E=1`, a built `dist`; command in its header): a real standalone application host, two fixture agents, a scripted OpenAI-compatible endpoint; 4 of 4 pass, five one-line mutations of the built output are each caught.
- **Docs:** `autobyteus-ts/docs/tool_schema_and_configuration.md` §4.4/§4.8 and `autobyteus-server-ts/docs/modules/agent_tools.md` (written by implementation, corrected by delivery where a listed tool called through `call_tool` also gets the schema line), `docs/custom-application-development.md` (what a native model reads from an application's declaration), and the comment above `withArgumentsHelp` (`docs-sync-report.md`).
- **Integration (delivery):** the base moved 48 commits, mostly the application configuration follow-ups (autobyteus-39); no file in common with this ticket, no conflict. Rerun plan and results: `release-deployment-report.md`, `evidence/DEL-01…DEL-10`.

## Verification Summary

- Evidence judged `Sufficient` by delivery from the evidence files; no user check is needed. Opened and read: the qwen and gemma exchange summaries and node logs, the base exchanges (`API-27`), the new E2E's run and its negative-control run, `IMP-15`, and the API/E2E report's cases and scorecard (95% final, every category 94% or above).
- Every acceptance criterion is `Proven` (AC-001…AC-007); the one critical one, AC-005, is proven on two real models. Detail per criterion: `release-deployment-report.md`, "Verification".
- **Accepted unverified risk:** `DEC-004`: a Nebius model's own tool-use quality was not run (no key may be used); it goes through the same OpenAI-compatible path as LM Studio. It stays autobyteus-36's check when the user assigns a key.
- **Delivery's own checks on the merged state** (all pass): `pnpm install --frozen-lockfile`; server typecheck `0` production errors, `925` test-file errors in `291` files (baseline `925`/`291`); web typecheck `0`, `85` in `35` (baseline `85`/`35`); server build; the library tool-search/loop/`BaseTool`/context units (21 files, 168 tests); the server native-backend and gateway units (13 files, 118 tests); the whole `tests/architecture` folder (15 files, 75 tests); the new gated E2E (4 of 4) and the existing real-node `autobyteus-native-tool-search` E2E (1 of 1) on the rebuilt server. Secret Gate, licensing and artifact hygiene: `release-deployment-report.md`.
- **Not this ticket's, do not read them as its failures:** the whole server unit suite fails 10 tests in 5 files and the whole server E2E suite 4 tests in 3 files in this root, container, no-`sqlite3` machine, each with a proven cause; the library whole suite failed 8 tests, 5 of which also fail on the base and 3 pass alone (`IMP-03`, `IMP-04`, `IMP-06`). All are urgent follow-ups `FU-002`…`FU-011` (below).

## Residual Risks For The User

- A Nebius run was not made (`DEC-004`); live Codex, Claude and Antigravity application runs were not made (their code and suites are unchanged and pass).
- The live runs stop at the search step (no search provider here), so the rest of a Lead Radar search is not exercised; it is outside this ticket.
- A restore of a stopped native run that holds an application tool is not exercised by any case (the restore case uses registered tools).
- A model may still guess arguments before searching; the schema in the answer recovers it in one step (gemma did, twice), but how many tries a weaker model needs is not measured (`FU-001`).
- The schema a model reads is what the application declared: generic text for an undescribed property (`Parameter 'x'.`) and `additionalProperties: false`. Better descriptions are the application's to write; the author guide now says so.
- The tests behind `FU-002`…`FU-011` stay red in a root container and can hide the next regression in what they test.

## Follow-ups

`follow-ups.md` holds eleven. **FU-001** (not urgent, not yet sent): system-prompt guidance on "search a tool before calling it through `call_tool`", to be measured before it is changed. **FU-002…FU-011** are urgent (a test that fails on the base commit or wherever its cause holds) and were already sent: library `run-bash` cwd tests (root user), node-pty `spawn-helper`, live LM Studio tests (`FU-002`…`FU-004`, implementation); server unit tests for unreadable folders and read-only files, the package folder watcher's fixed 50 event-loop turns, the same-mtime ETag, a stale team-event wrapper (`FU-005`…`FU-008`); server E2E tests that need `sqlite3`, a root-ignored `chmod 0o555`, and the container's open network admission (`FU-009`…`FU-011`, API/E2E). Delivery added none.

## Release

- No release: none was asked for, and `RELEASE.md` makes none the default. A release is available. `release-notes.md` (a `## Fixes` section; no user action needed) is archived with the ticket for the next beta or stable release.
