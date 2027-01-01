# Implementation Handoff · autobyteus-163 (Round 38) · claude-shared-owner

## Upstream Artifact Package

All in `tickets/in-progress/claude-shared-owner/`.

- Upstream review applicability and handoff-rule result: architecture review passed (ARCH-REV-002, 9.95, AR-003 Low) under the user's standing rule that every design is reviewed. The same rule asks for an independent code review after implementation.
- Requirements doc: `requirements-doc.md` (Approved, SR-001, widened by SR-003)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001 to SR-003)
- Design spec: `design-spec.md`
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01` to `SD-03`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: N/A (first implementation round)

## Test Impact Plan

Written before any code change, from `TEST-CATALOG.md`. S = `autobyteus-server-ts`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `claude-runtime` | All 21 source files are the Claude SDK client and the Claude backend | 3 (the interrupt outcome loses `stillQueued`; a streaming session loses `requestClose`) |
| `work-journal` | Its stopped-call suite fakes the interrupt outcome and drives the Claude session | 3 |
| `secrets` | A live suite there closes its session with the removed method | 3 |
| `token-usage` | Seven tests import a touched file (token usage reading) | — |
| `teams`, `agent-runs`, `user-files` | Their tests import a touched file | — |
| `llm-providers` | The Claude model catalog reads through the SDK client (`claude` in the path, AC-003) | — |
| `others` | Every ticket; holds `test-support/conversation-order`, which imports the Claude event converter and compaction tracker (TESTING.md asks for `test:conversation-order`), and architecture tests | — |

Unaffected areas: the groups not picked.

- No changed name, contract or owner reaches their tests (search below): every other group.
- Named `claude` but not loading server source, or live-gated only: `app-pages`, `autobyteus-runtime`, `runtime-accounts`, `ts-llm`, `ts-agent`, `build-release` (their server files, where there are any, are still in the run below and skip by their gates).

Search: `git grep -lw <name> -- S/tests autobyteus-web/tests autobyteus-web/stores test-support autobyteus-ts/tests`.

| Name Or Owner | Tests Found |
| --- | --- |
| `claude-runtime-shared` (moved: the four readers, the package name, `ClaudeSdkPermissionMode`, `toLowerTrimmed`, `logger.error`) | 4 tests import it, only for `logger` and `ClaudeSessionEvent`, which stay |
| `resolveClaudePermissionMode` | `claude-session-config.test.ts` |
| `requestToolApprovalDecision` | `claude-session-tool-gating.test.ts` (a stand-in) |
| `stillQueued` | `claude-sdk-streaming-session.test.ts`, `claude-session.test.ts`, `work-journal-claude-stopped-call.test.ts`, `tests/helpers/fake-claude-streaming-sdk.ts` |
| `requestClose` | `real-e2e-provider-capabilities.e2e.test.ts`, `claude-sdk-client.integration.test.ts`, `claude-sdk-streaming-session.test.ts`; the test double's own member, read by `claude-session.test.ts` and `claude-session-manager.test.ts` |
| `CLAUDE_AGENT_SDK_MODULE_NAME`, `ClaudeSdkPermissionMode`, `toLowerTrimmed`, `resolveClaudeIncrementalDelta`, `createStatusEvent` | None |
| `debugFile` | `claude-sdk-session-opening.test.ts` (the SDK's own option) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `claude-sdk-values.test.ts` | `claude-runtime` | Add | REQ-001, REQ-002 | The readers get their own owner; no test read them directly |
| Two cases for the result's remaining text | `claude-runtime` | Add | AC-002 | The one rewritten function |
| A case for what `release()` closes | `claude-runtime` | Add | DEC-005 | It is now the only way to close a session |
| The `resolveClaudePermissionMode` case | `claude-runtime` | Stale / Remove | E9 | The function goes; the bootstrapper's tests hold the value |
| Stand-ins and expectations with `stillQueued`, `requestClose`, `requestToolApprovalDecision` | `claude-runtime`, `work-journal`, `secrets` | Needs Update | E9, DEC-005 | Removed members |
| The test double's `requestClose` | `claude-runtime` | Still Valid | AR-003 | Its own record that a session was closed |
| All other tests of the picked groups and the search's hits | the groups above | Still Valid | UC-002, UC-003 | Behaviour is unchanged |

- Selected to run: every server test with `claude` in its path or importing a touched file, `tests/architecture`, and `pnpm test:conversation-order`. Live-gated suites are not run: they spend the user's credits.

### Group Evaluation

To be filled when the tests are in place.
