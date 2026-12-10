# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer, `implementation-handoff.md` (IR-001), round 1, direct route (`Small` / `Low`) | SR-001, SR-002 (SR-003 committed during the round; not validated here); IR-001; ARCH-REV `N/A`, CRR `N/A`, DR `N/A` | N/A | Pass for IR-001 against SR-002, 94.6% (default 95% target not met by 0.4 point; no category below 90%; every critical criterion directly proven); not forwarded to delivery because SR-003 revises the implementation |
| API-REV-002 | Implementation Engineer, `implementation-handoff.md` (IR-003), round 2, direct route (`Small` / `Low`); Solution Designer's decision on FU-007 | SR-004 (SR-003 withdrawn); IR-002 (Design Impact, no code), IR-003; ARCH-REV `N/A`, CRR `N/A`, DR `N/A` | Pass, 94.6% (API-REV-001; sent to the Solution Designer because SR-003 revised the implementation) | Pass, 94.9% (default 95% target missed by 0.1 point; no category below 90%; every critical criterion and DEC-004 directly proven); next recipient `/delivery_engineer` |

## Revision Entries

### API-REV-001 — Baseline validation of JSON text for list/object arguments and the plain refusal message

- Triggering role, report path, and round: Implementation Engineer; `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/implementation-handoff.md`; round 1
- Triggering finding or case IDs: none (first validation); the handoff asked for the whole server E2E suite and an independent coverage investigation of AC-001..AC-006
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, IR-001
- Why this baseline or coverage/execution revision was recorded: first API/E2E round of the ticket
- Coverage decisions or durable test paths changed: `send-message-json-text-reference-files-built-server.e2e.test.ts` updated (AJT-E2E-003 asserts the stream event and the persisted trace; AJT-E2E-004 added for a real array); no test removed (the stale-assertion search found none); the real-MCP-server probe stays temporary
- Cases added, changed, removed, or rechecked: API-01..API-05 reused from IMP-01..IMP-10 (commit `99b5d5457e`, nothing but `tickets/` changed since); API-06 (real-tool sweep), API-07 (real MCP server), API-08 (built-server stream/trace/real array), API-09 (whole server E2E), API-10 (stale-assertion search), API-11 (built description), API-12 (server typecheck) run this round
- Commands, environment, fixture, or broader-validation delta: dist rebuilt from the code; `env -i` with a temporary `HOME`; broader validation `Not Required` (the built server already runs the changed boundary)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-007..FU-011), `evidence/API-06..API-12`
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 94.6%
- New or remaining failure IDs: none in scope. Out of scope and recorded: FU-007 (12 tools run their own parser first; scope decision), FU-008 (pre-existing MCP schema-builder crash), FU-009..FU-011 (urgent: three E2E files red for machine causes), FU-002..FU-006 (implementation's, base-red)
- Recommended owner: Solution Designer (already acted: SR-003 folds FU-007's tools in, application tools to FU-012); the next API/E2E round (API-REV-002) validates the Implementation Engineer's IR-002 by the rerun plan at the end of the execution report
- Remaining risks, blocked evidence, or untested scope: the model is scripted; a live model's choice to write text for a list is not exercised; the machine is a root container (three unrelated E2E files red); team and Org member runs not driven (same runtime path); the tool card was not rendered (no web change)

### API-REV-002 — Round 2: JSON text in the tools' shared parsers (SR-004, DEC-004); FU-007 covered

- Triggering role, report path, and round: Implementation Engineer; `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/implementation-handoff.md` (IR-003); round 2. The Solution Designer's decision on my FU-007 (SR-003, then SR-004 after IR-002) is the origin.
- Triggering finding or case IDs: FU-007 (API-06: 12 of 33 tools run their own parser before `BaseTool`, so they refused JSON text); the Solution Designer asked me to rerun the sweep (API-06) on the revised code and to count FU-007 as covered by the revision
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, SR-004 (SR-003 withdrawn); IR-001, IR-002, IR-003; API-REV-001
- Why this revision was recorded: validation of the revised implementation by the rerun plan; the code now has one owner of the JSON-text rule (`autobyteus-ts/src/tools/tool-argument-json-text.ts`), called by `BaseTool` and applied first by the project-task, computer and `send_message_to` parsers that their MCP adapters share
- Coverage decisions or durable test paths changed: added `agent-tools-mcp-json-text-lists.e2e.test.ts` (AMJ-E2E-001, 002) and the case JTX-E2E-001 in `project-task-boundaries.e2e.test.ts`; the implementation's rewrite of E-006 and its unit parity cases judged `Still Valid` (`""` stays refused, so it never unlinks every workspace); the stale-assertion search found nothing left; `create_computer` on the MCP surface stays a probe (a passing call starts a container on a Docker Desktop host)
- Cases added, changed, removed, or rechecked: reused IMP-12, IMP-13, IMP-14, IMP-15 (API-01..API-05; I read their headers and key lines, and verified by search that no integration test imports a changed module); my own API-04b (whole `autobyteus-ts` suite: IMP-12 did not name its failures); API-06 rerun (`accepted` 10 → 16); API-07 rerun (`BaseTool` changed); API-10 rerun; new API-13, API-14, API-15 (by-impact E2E, 92 files), API-16; API-08..API-09 (round 1) stand with the AJT file rerun inside API-15; API-11 stands (contract file unchanged)
- Commands, environment, fixture, or broader-validation delta: dist rebuilt once, cleanly, from the tested commit (an earlier build of mine raced a second and left `dist` incomplete; recorded in the report); each new test shown red by putting the three parser files back to `99b5d5457e` and restoring them (`cmp`); broader validation still `Not Required`

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| FU-007 (API-06: tools that run their own parser before `BaseTool` refuse JSON text) | Follow-up from round 1; the Solution Designer ruled it this ticket's (Design Impact: SR-003, then SR-004) | covered: the project-task, computer and `send_message_to` parsers accept JSON text on both surfaces; `search_memory` has no list or object parameter; application tools are FU-012 | API-06 (round 2 `accepted=16`), API-13, API-14 |
| First JTX-E2E-001 run failed (round 2) | my test's wrong expectation (not a product failure) | the patch acknowledgement names the Task's existing relations; expectation corrected; cause read in `project-task-tool-manifest.ts:47` | API-13 |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Round 2 section), `api-e2e-execution-coverage-report.md` (whole report, round 2 is the current result), `api-e2e-test-progress.md`, `evidence/API-04b`, `API-06-r2`, `API-07-r2`, `API-10-r2`, `API-13`, `API-14`, `API-14d`, `API-15`, `API-16-r2`
- Prior result and confidence: Pass, 94.6% (API-REV-001)
- Current result and confidence: Pass, 94.9%
- New or remaining failure IDs: none in scope. Out of scope and in `follow-ups.md`: FU-008 (pre-existing MCP schema-builder crash), FU-012 and FU-001 (application tools; the other MCP adapters), FU-009..FU-011 (autobyteus-16), FU-002..FU-006 (implementation's, base-red)
- Recommended owner: none for the result; delivery next
- Remaining risks, blocked evidence, or untested scope: the scripted model and the MCP session in place of the runtimes' CLIs; the root-container host and 73 gated files skipped in the by-impact run (live runtimes, Docker); the project-task gated suites through live models; `create_computer` past its platform check; `autobyteus.agentPackages` as nested text (not designed; refused as before); `workspaces: "[]"` now unlinks all links on both surfaces, as `[]` does

