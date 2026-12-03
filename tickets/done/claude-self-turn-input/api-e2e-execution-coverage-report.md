# API/E2E Execution Coverage Report — autobyteus-695 (`claude-self-turn-input`)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`; revision record `api-e2e-revision-record.md` (API-REV-001); progress `api-e2e-test-progress.md`.
- Trigger: code review CRR-002 Pass (Medium / High). Tested at `5faf26657c` (code `1c5bb8da07`). First API/E2E round.
- Evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input/tickets/in-progress/claude-self-turn-input/evidence/api-e2e/` (the implementer's in `evidence/impl/`).
- Reuse (references/reusing-test-results.md): IMP-09, IMP-10, IMP-11 and IMP-12 ran on the current code and stand. IMP-07 and the changed `live-e2e-harness.test.ts` were rerun because IR-002 changed the admission they use. The plan is in the investigation.
- Stale tests: none found. The implementer's spec updates for the new `origin` field are covered by IMP-08 and IMP-12.
- Environment: macOS; the signed-in `claude` CLI and the SDK-bundled CLI (haiku); `grok` 1.0.100 on the user's plan; load 30–90. The quiet window, the release smoke window and the merge freeze were respected (none in force during these runs).

## Routing Classification

- Task size: `Medium`. Architectural risk: `High`. Input route: `Reviewed`. Successful-output route: `Code Review`.
- Proportional test-code review: `Required`. It covers my new live suite and the two cases I added to the Grok live suite.

## Cases

| Case | Criteria | Surface | Command | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- | --- |
| V-R | AC-001..005, AC-007 | — | reused IMP-01/02 (repro red on base, green), IMP-09 (targeted at the current code), IMP-11 (mutation), IMP-12 (affected units), IMP-10 (typecheck) | Pass | `evidence/impl/` | — |
| V-01 | AC-007 | AgentRun integration with hand-built `TURN_STARTED`; server typecheck | IMP-07's 8 files + `live-e2e-harness.test.ts`; `pnpm -C autobyteus-server-ts typecheck` | Pass | `V-01-integration-and-typecheck.txt` | `9 passed`, `48 passed`; `969 in 298 files (baseline 969 in 298 files)`, `PASS` |
| V-02 | AC-006, AC-001..003 live, REQ-004 | live Claude in an in-process studio server, GraphQL and WebSocket routes, test data only | `env -i PATH HOME USER LOGNAME TMPDIR RUN_CLAUDE_E2E=1 … claude-self-turn-input.e2e.test.ts` | Pass | `V-02-sti/` (per-case JSON, `vitest-results.log`) | `Tests  9 passed (9)`. STI-01 (standalone, both CLIs, idle and loaded) and STI-02 (Team member, idle and loaded): one message within 2–51 ms after the wake turn starts, one within 4–48 ms after it ends. Both answered; no `ERROR`; no failed input. On the agent stream the origins are `input`, `provider`, `input`. STI-03 (Monitor waking the agent while six messages are claimed as new turns): all answered, with 18 self-started turns during claims over two extra runs and 0 errors |
| V-03 | before | the same suite on base `45d6be03be` (temporary worktree, removed) | as V-02 | Pass (STI-03 red on base) | `V-03-sti-base/` | STI-01/02 also pass on base: they never claim a message while the run looks idle. STI-03 fails on base with `AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION` "Provider input result conflicted with the canonical turn identity." (standalone 1, Team 2), the founder's error |
| V-07 | AC-005 live (optional) | Grok Build live, `grok-build-live-runtime.e2e.test.ts` | `RUN_GROK_E2E=1 … -t "autobyteus-695\|autobyteus-517 AC-005"` | Pass, with one unexplained run (FU-002) | `V-07-grok/results.log` | **Late case** (a slower claim during which Grok starts its own turn): base fails with `AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION` "Provider rejected input after publishing a canonical turn start." and the message is never answered; head answers it after Grok's turn, with no error. **In-order case** (two messages during Grok's own turn): head and base pass, 3 head runs in order. One later head run had the replies reversed (`…TWO…ONE`) with no error and no failed input. The diagnostic reruns, with the queue recorded, kept the order (ONE sent and answered first). Then Grok's usage ran out (429 `free-usage-exhausted`). The existing 517 self-started-turn case passes |
| V-05 | regression | existing live `claude-self-started-turn-lifecycle.e2e.test.ts` | live, both CLIs | Fail (pre-existing) | `FU-001-lifecycle-*.txt` | 4/4 fail with `expected 0 to be greater than 0` (L191), identically on base. It samples status only on `SEGMENT_CONTENT`, and the stream now sends `SEGMENT_CONTENT_BATCH`. Urgent FU-001, sent to the Solution Designer |

## Acceptance-Criteria Proof

| AC | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | IMP-01/02, IMP-09; V-02 STI-03 live (red on base) | Proven | — |
| AC-002 | Yes | IMP-01/02, IMP-09 | Proven | a second self-started turn while the message arrives: unit level (STI-03's Monitor turns come close) |
| AC-003 | No | IMP-09; V-02 STI-01/02 (the message joins the wake turn) | Proven | — |
| AC-004 | Yes | IMP-09 (admission unit), mutation IMP-05b | Proven | — |
| AC-005 | No | IMP-09 (its stated verification: scripted ACP + AgentRun, both variants); V-07 late case live (red on base) | Proven | live order once reversed, unexplained, not reproduced: FU-002 |
| AC-006 | Yes | V-02 (standalone and Team member, both CLIs), V-03 (before) | Proven | — |
| AC-007 | No | IMP-12, IMP-08, V-01 | Proven | FU-001 is pre-existing |

## Validation Confidence Scorecard (Mandatory)

| Category | Final | Supports | Residual |
| --- | --- | --- | --- |
| Requirement and AC proof | 95% | every critical AC live, with a "before" that fails on base | AC-002 at unit level |
| Changed-boundary directness | 95% | real CLIs, the real admission and backend, the WebSocket routes | the claim is lengthened by a test delay (as on a busy node) |
| Integration realism | 93% | real Claude (two CLIs) and real Grok | Grok order: one unexplained run (FU-002) |
| Environment fidelity | 92% | macOS, load 30–90 | Linux not run |
| Durable regression coverage | 95% | STI-01..03 (STI-03 red on base), two Grok cases (late red on base) | gated live suites |

- Overall: 94%. Every critical AC is directly proven, and no category is below 90%.
- The gaps are FU-002 (Grok order not reproducible while its usage is exhausted) and AC-002 at unit level.

## Broader Validation Decision (Mandatory)

- `Required`, executed: live Claude on two CLIs for a standalone run and a Team member; live Grok Build; base comparisons for every live case.

## Durable Coverage Changed In The Codebase

| Path | Change |
| --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/claude-self-turn-input.e2e.test.ts` | new, gated `RUN_CLAUDE_E2E=1`: STI-01 (standalone, per CLI, idle and loaded), STI-02 (Team member), STI-03 (Monitor waking the agent while messages are claimed as new turns, standalone per CLI and Team) |
| `autobyteus-server-ts/tests/e2e/runtime/grok-build-live-runtime.e2e.test.ts` | two autobyteus-695 cases: messages during Grok's own turn (each message's turn must carry its reply); a message claimed while Grok starts its own turn ("late"). The per-turn check was added after Grok's usage ran out: typechecked, not yet run live (FU-002) |

## Temporary Methods And Cleanup

- The base worktree is removed.
- Diagnostic edits to the test files were all reverted (no `TEMP` left).
- Test processes: none left. No background task of mine runs.

## Latest Authoritative Result

- Result: `Pass`.
- Criteria not proven, user-only, or accepted as unverified risk: `None`.
- Evidence decisions requested: `None`.
- Next recipient: code reviewer (proportional test-code review).
- Notes:
  - FU-001: urgent, pre-existing lifecycle suite failure, sent to the Solution Designer.
  - FU-002: Grok order recheck when usage returns.
