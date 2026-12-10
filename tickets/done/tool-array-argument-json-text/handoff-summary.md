# Handoff Summary

## Ticket

- Ticket: `tool-array-argument-json-text` (Project Task `autobyteus-88`, from FU-003 of autobyteus-83; the user asked to fix it at once)
- Route: `Small` / `Low`, direct low-risk route (no architecture review, no code review, no test-code review)
- Solution revisions: SR-001, SR-002, SR-004 (SR-003 withdrawn); implementation `IR-003`; API/E2E `API-REV-002`; delivery `DR-001`

## What Changed (final integrated state)

- A list or object that a model writes as JSON text is accepted as the list or object it spells, on every native tool (`BaseTool`) and on the project-task, computer and `send_message_to` parsers that their Agent Tools MCP adapters share, so the native runtime and the Codex/Claude MCP surface behave alike.
- Text that is not JSON of the declared type is refused as before. `""` is still refused for `workspaces` (it never unlinks every workspace); `"[]"` is accepted as `[]` and unlinks as `[]` does (designed, DEC-004).
- Every refusal of a native tool's arguments reaches the model as one plain message (what each parameter must be, a JSON example for a list or object, what was sent, call again), not the internal `Error preparing tool … Error:` text. The log and the diagnostic event keep the full text.
- `send_message_to`'s `reference_files` description gives its example as a JSON list.
- One owner of the rule: `autobyteus-ts/src/tools/tool-argument-json-text.ts`; one owner of the refusal wording: `autobyteus-ts/src/tools/tool-argument-feedback.ts`.
- Code: 9 source files (5 in `autobyteus-ts`, 4 in `autobyteus-server-ts`), none above 450 lines. Code commits `7919927519` (parsers) and `afc4f61649` (one e2e assertion), on `99b5d5457e` (IR-001).

## Integration And Checks

- Base: `origin/personal` `0d5ff8db68`, not advanced since bootstrap; refreshed at the start of delivery and again before the final merge (see the release/deployment report). No merge of base commits happened, so no rerun plan applies.
- Validated state: API/E2E round 2 `Pass`, overall confidence 94.9%, every critical criterion and DEC-004 directly proven (the default 95% target is missed by 0.1 point; no category below 90%).
- Delivery ran the project's cheap local gates on the ticket branch: `scripts/check_secrets.sh origin/personal..HEAD` `PASS`, `check_repository_artifact_hygiene.py` passed, `check_licensing.py` consistent.

## Docs Synced

`autobyteus-ts/docs/tool_schema_and_configuration.md` (new §4.9, §4.8 corrected), `autobyteus-server-ts/docs/modules/agent_tools.md` (new section), `projects.md`, `computers.md`, `agent_communication.md`. `DESIGN.md`, `TESTING.md`, `RELEASE.md`: no change. Details: `docs-sync-report.md`.

## Release

No release: the user did not ask for one and `RELEASE.md` makes none the default. The change ships with the next release; `release-notes.md` is written for it.

## Residual Risks And What Was Not Tested

- The model is scripted; the runtimes' CLIs (Codex, Claude, Grok, DeepSeek harness) were not driven (their MCP session was, over HTTP). 73 gated E2E files (live providers, CLIs, Docker) skipped. `create_computer` past its platform check was not run.
- The machine is a root container: base-red tests FU-002..FU-006 and three E2E files red for machine causes (FU-009..FU-011) are filed under autobyteus-16 by the Solution Designer; none reaches the changed code.
- Not changed, by design: application tools (FU-012) and the other Agent Tools MCP adapters (FU-001). FU-008 (an MCP tool whose array-of-objects item properties lack descriptions crashes in `BaseTool`, on the base too) is pre-existing.
- The model still reads `Error: ` before the plain message (the prompt renderers label every failed result); judged by the Solution Designer.
- No accepted unverified risk (`DEC-*`): none of the approved criteria was accepted as unverified.

## Where Things Are

- Ticket folder (archived): `tickets/done/tool-array-argument-json-text/`
- Execution report: `api-e2e-execution-coverage-report.md`; evidence: `evidence/` (IMP-* and API-*)
- Follow-ups: `follow-ups.md` (the Solution Designer sends them)
