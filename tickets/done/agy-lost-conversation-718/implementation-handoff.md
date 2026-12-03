# Implementation Handoff — agy-lost-conversation-718 (autobyteus-718)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-lost-conversation-718`, branch `codex/agy-lost-conversation-718`, base: autobyteus-706's held branch `codex/agy-live-model-706` @ `156d677c8e`. Target `origin/personal`, after 706 merges and the release freeze ends. Nothing was pushed or merged.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route (`Small` / `Low`), no architecture review; `get_handoff_rules` → `/api_e2e_engineer`
- Requirements doc: `tickets/in-progress/agy-lost-conversation-718/requirements-doc.md` (SR-001, Approved; REQ-001..007, AC-001..009, DEC-001..004)
- Investigation notes: `tickets/in-progress/agy-lost-conversation-718/investigation-notes.md`
- Solution revision record: `tickets/in-progress/agy-lost-conversation-718/solution-revision-record.md` (SR-001)
- Design spec (required on every route): `tickets/in-progress/agy-lost-conversation-718/design-spec.md` (Ready)
- Supplemental task artifacts: `evidence/IMP-agy-unknown-conversation-probe-706.txt` (706's probe of the 1.5.22 answer)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial)

## Commits

| Commit | What |
| --- | --- |
| `849850edb1` | Red first: the unit cases, the fixture's 1.5.22 mode, the scripted LS-04/LS-05; `AgyStartupRefusedError` added but not yet used |
| `9402a94e93` | The fix (stream process, factory); `agy-restore-live`'s last step; LC-04 |
| the docs commit the handoff message names | `agent_execution.md`; this handoff, the revision record, evidence |

## Current Implementation Summary

- **The refusal error:** `src/agent-execution/backends/antigravity/stream/agy-startup-refused-error.ts` (new). `AgyStartupRefusedError(status, reason)`; its message is `AGY_STARTUP_REFUSED: <reason>`. `fromResult(result)` takes the CLI's `status` and `error`. With no `error` the reason is "Antigravity CLI ended with <status> before it started." It has its own module, so the factory's unit test (which mocks the stream process module) uses the real class.
- **The stream owner:** `agy-stream-process.ts`. A `result` before `init` now fails the start with `AgyStartupRefusedError.fromResult(...)`. Any other event before `init` stays `AGY_STREAM_BEFORE_INIT`. The first failure wins: `fail` rejects the start once, and the exit that follows does not replace it (unit-tested).
- **The factory:** `agy-agent-run-backend-factory.ts` `launch`. `process.start(...)` is followed by `.catch((error) => { throw lostSessionOr(error, expectedId); })`. When restoring `expectedId`, an `AgyStartupRefusedError` whose reason is exactly `conversation "<expectedId>" not found` becomes `SavedRuntimeSessionMissingError(ANTIGRAVITY_CLI, expectedId, { cause })`. Everything else is rethrown unchanged. The agy 1.5.14 branch (a different conversation plus the stderr warning) stays as it was (DEC-001).
- **Nothing else changed:** the renewal planner and the lifecycle services are untouched. Both renewals (standalone and member) start from the typed error, as on 1.5.14.
- **Tests:**
  - Unit, stream process (3 new):
    - a pre-init result gives the refusal with status and reason, and the close after it does not replace it;
    - a result with no reason states its status;
    - a pre-init `step_update` stays `AGY_STREAM_BEFORE_INIT`.
  - Unit, factory (5 new):
    - a refusal of the exact restored ID is a missing session; the preparation's release still stops the process;
    - not-found for another ID, another refusal, and another pre-init event each stay a failure with their own text;
    - a refusal of a new run stays the CLI's own.
  - Fixture `agy-failure-cli.mjs`: a lost-file line `gone:<id>` gives the probe's exact stderr, stdout and exit 1, before any `init`. Checked against the probe by hand.
  - Scripted, built server, `lost-session-renewal-built-server`:
    - LS-01 and LS-02 are now one body per path, run per CLI shape. LS-04 (standalone) and LS-05 (member) are agy 1.5.22's.
    - LS-01..LS-03 assertions are unchanged.
    - `LOST_SESSION_E2E_EVIDENCE_DIR` keeps what the chat received after the loss.
  - `agy-restore-live`: the last step expects `SavedRuntimeSessionMissingError` for `00000000-0000-4000-8000-000000000000`, releases the failed preparation and records the error and its cause. 706's "red until 718" comment is gone.
  - `lost-session-renewal-live` LC-04, new (gate `RUN_AGY_E2E=1`; the shared live AGY model):
    - era 1 answers; the server stops;
    - the run's own `platformAgentRunId` in the test-owned `run_metadata.json` is replaced with a never-used UUID (DEC-003; the user's agy folder is never touched); the server relaunches;
    - the next message is answered in a new conversation behind the 599 line, with the hand-over notice first.
    - A recorder (`ANTIGRAVITY_CLI_COMMAND`) shows that the replaced ID was tried and that a `--new-project` process took the message.
- **Docs:** `autobyteus-server-ts/docs/modules/agent_execution.md` (the missing-session paragraph): both agy shapes, the refusal error, and the rule for what counts as a missing session.

- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/agy-lost-conversation-718/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## What The Person Sees (AC-008)

Both are recorded from the scripted built server, which answers agy 1.5.22's way (`evidence/IMP-03-*` on the red-first build, `evidence/IMP-08-*` on the fix).

| Path | Before (base behavior) | After (the fix) |
| --- | --- | --- |
| Standalone run | The message is refused: command ack `ACTIVATION_FAILED`, message `AGY_STREAM_BEFORE_INIT`, and the run's status turns to `error` with `AGY_STREAM_BEFORE_INIT`. No answer. | The chat shows the line "The saved Antigravity CLI session of this run was no longer available, so a new session continues from the work journal." The message is answered in a new conversation of the same runtime and model, and after a server restart the renewed conversation is resumed (LS-04) |
| Team member | Two errors for the member: `COLLABORATION_AGENT_ACTIVATION_FAILED` and `TEAM_SEND_MESSAGE_REJECTED` (details `AGENT_RUN_ACTIVATION_FAILED`), both with message `AGY_STREAM_BEFORE_INIT`; status `error`. No answer | The same line in the member's history; the member answers; the Team tree takes the new conversation, the other member is untouched, and a later activation resumes it (LS-05) |

Live (LC-04, real agy 1.5.22): the same line came first in the run, and the agent answered "I have read the work journal and am ready to continue."

## Other CLI Drift Before `init` (REQ-007; probes, no inference)

`evidence/IMP-09-agy-pre-init-probes.log`. Each probe used the restore's argv with `--new-project`, empty stdin (no turn) and a throwaway cwd. agy 1.5.22, host login.

| Probe | agy 1.5.22 answers | What the server shows now |
| --- | --- | --- |
| P0 control (valid arguments) | `init`, exit 0 | — (normal start) |
| P1 retired model `gemini-3.8-flash-low` | Before `init`: `result` ERROR `invalid model selection (--model "gemini-3.8-flash-low" --effort ""): model … is not recognized …` plus the list of available models; exit 1 | Normally never reached: the product checks `agy models` first (`AGY_MODEL_UNAVAILABLE` / RUN_MODEL_NOT_OFFERED, 706). If reached: `AGY_STARTUP_REFUSED: invalid model selection …` (was `AGY_STREAM_BEFORE_INIT`) |
| P2 never-offered model | The same refusal | The same |
| P3 `--add-dir` that does not exist | `init`, exit 0 (no refusal) | — (the server makes the workspace itself) |
| P4 unknown `--agent` | Before `init`: `result` ERROR `unknown agent "no-such-agent-718" (no custom agents are available)`; exit 1 | `AGY_STARTUP_REFUSED: unknown agent "…" (…)` (was `AGY_STREAM_BEFORE_INIT`) |
| Signed out | Not probed: that would mean signing the user's agy out | The product checks sign-in through `agy models` before any start (`AGY_SIGN_IN_REQUIRED`, "Not signed in on this node. Run `agy` to sign in.") |

Every pre-`init` event seen is a `result` ERROR refusal. No flow sends normal output before `init`, so the design's escalation trigger does not apply.

## Release-Note Line

"Antigravity: a run whose saved Antigravity conversation is gone (for example after the CLI's history was cleared) continues again in a fresh session, as it did before Antigravity CLI 1.5.22; you see the usual note that the earlier session was no longer available." (the requirements' draft, unchanged; true as measured)

## Checks Run

Every run went through the guarded runner (it refuses above load 40), one at a time, under `env -i` with an allowlist. Logs are in `evidence/`, each with a header and `uptime` before and after.

| ID | What | Result |
| --- | --- | --- |
| IMP-01-unit-red-base | New unit cases on the red-first commit `849850edb1` | Red as designed: 3 failed (the exact-ID mapping; the two refusal cases), 53 passed; `AGY_STREAM_BEFORE_INIT` received |
| IMP-02-build-red-base | Build of `849850edb1` | Pass |
| IMP-03-scripted-red-base | Scripted suite on that build | Red as designed: LS-04, LS-05 failed with `AGY_STREAM_BEFORE_INIT`; LS-01, LS-02, LS-03 passed |
| IMP-04-unit-green | All AGY unit suites plus `tests/unit/e2e-helpers`, the fix uncommitted | 449 passed, 1 failed: `os-file-event-probe` (OS file-watch timing, not AGY, not touched) timed out at 5 s under the parallel run |
| IMP-04b | That file alone, same tree | 4/4 passed: a timing flake |
| IMP-05-typecheck | Server typecheck | PASS: src 0 errors; tests 965 in 296 files = baseline |
| IMP-06-build-fix | Build of `9402a94e93` | Pass |
| IMP-07-unit-green-committed | All AGY unit suites plus `agy-live-model.test.ts` on `9402a94e93` | 417 passed, 6 skipped (the live gates) |
| IMP-08-scripted-green | Scripted suite on the fix build | 5/5: LS-01..LS-05 |
| IMP-09-agy-pre-init-probes | The probes above | Recorded |
| IMP-10-agy-restore-live | Live 1 of 2: `AGY_LIVE=1`, `gemini-4-hydrogen-medium` | 1/1. The last step: `SavedRuntimeSessionMissingError … '00000000-…'`, cause `AGY_STARTUP_REFUSED: conversation "00000000-…" not found` |
| IMP-11-lc04-agy-live | Live 2 of 2: LC-04 `RUN_AGY_E2E=1` on the fix build | 1 passed, 3 skipped (Claude, Codex not gated); lost `617d8ace-…` tried once, fresh `8b280204-…`, same model |

- Evidence JSON copies (headered): `IMP-03-LS-0{1,2,4,5}-after-the-loss.json.txt`, `IMP-08-LS-0{1,2,4,5}-after-the-loss.json.txt`, `IMP-10-factory-restore-live.json.txt`, `IMP-11-LC-04-agy.json.txt`. A scan of the evidence for credential patterns found only migration names.
- **The user's agy history:** the probes P0 and P3, `agy-restore-live` and LC-04 used the host agy login and added about five conversations to the user's agy history (two probes, one for restore-live, two for LC-04). The refused probes and restores made none. Nothing in the user's agy folder was edited or deleted.
- All three live runs and the builds had finished before the Solution Designer's beta.8 smoke-window signal arrived. Nothing live or heavy has started since.

## Notes For API/E2E

- Live gates: `agy-restore-live` needs `AGY_LIVE=1`; LC-04 needs `RUN_AGY_E2E=1` and a built server (`pnpm -C autobyteus-server-ts build`). Both use the shared live AGY model (`AGY_E2E_MODEL`, default `gemini-4-hydrogen-medium`) and the host login.
- Scripted: `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$PWD/tests/fixtures/agy-failure-cli.mjs` with a private `HOME`, plus a build.
- Docs note for delivery: TESTING.md's recorder line lists `CLAUDE_CODE_EXECUTABLE_PATH`, `CODEX_APP_SERVER_COMMAND` and `GROK_BUILD_COMMAND`. LC-04 also uses `ANTIGRAVITY_CLI_COMMAND` as a recorder. I left TESTING.md unedited.
- Scope: no follow-ups found.
