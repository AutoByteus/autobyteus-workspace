# API/E2E Execution Coverage Report — release v1.5.15-beta.9 (autobyteus-730): the pre-tag release smoke failure

Latest result: **Round 2 (API-REV-002): Pass** — the API/E2E test fix `bc375a61c7` on `codex/autobyteus-730-smoke-member-streams` (from `1fd5d41883`), after the code reviewer's CRR-001 (origin: stale test code, a Local Fix owned by API/E2E). Round 1: Fail (reproduced).

## Round 2 (API-REV-002) — the fix `bc375a61c7`: Pass

- Tree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-730-smoke-member-streams`, branch `codex/autobyteus-730-smoke-member-streams`, from `origin/personal` `1fd5d41883`; one commit, test code only (`git show --stat bc375a61c7`: the two smoke files). Not pushed. Validated in the fresh `1fd5d41883` clone with the two files copied in (`cmp`: identical to the commit).
- The change: a member's turn is read from its own stream (`/ws/agent/<member>?root_kind=agent_team|agent_org&root_run_id=<root>`), opened before the message is sent on the root stream (commands stay on the root stream). AGY file: a `memberStream` helper; E04 (the lead), E05 (the Org director), E06 (the coordinator's delegation result), E10 (the designer; its text and the "Failed to prepare" check also on the member stream; the root's check kept). Live file: `ask(sender, runId, content, stream = sender)`; the team-member case passes the designer's own stream. Every assertion kept; the identity checks stay where a frame names its run.

| Case ID | What | Result | Evidence → look for |
| --- | --- | --- | --- |
| API-730-01 (rerun) | The smoke's antigravity step, the whole file | **Pass** | `fix-agy.log`: `Tests  10 passed (10)` (before the fix `4 failed \| 6 passed`) |
| API-730-02 (rerun) | The live team-member case, Claude and Codex (no Grok: its quota; the PM) | **Pass** | `fix-live-claude-codex.log`: `Tests  2 passed \| 4 skipped (6)` |
| API-730-06 | The whole live file on Claude and Codex (`ask` is shared) | **Pass** | `fix-live-claude-codex-whole.log`: `Tests  6 passed (6)` |
| API-730-07 | Both typechecks | **Pass** | `fix-server-typecheck.log`: `test-file errors: 925 in 291 files (baseline 925 in 291 files)`; `fix-web-typecheck.log`: `85 in 35 files (baseline 85 in 35 files)` |
| Not run | Grok's cases; the autobyteus smoke step (its file is unchanged) | — | Delivery runs the full smoke after the merge, Grok last (the PM) |

- Durable test changes: the two smoke files (`bc375a61c7`); test-code review requested. Secret gate: PASS.
- Follow-ups: FU-730-01 (the TESTING.md check), FU-730-02 (the other stale waits, for carrier 725).

## Round 1 — origin/personal 1fd5d41883

- Environment: macOS; fresh clones (`git clone --no-local`, `pnpm install --frozen-lockfile`, `prepare:source`, `build`, `test:integration:prepare`, `scripts/setup.sh`); each test step under `env -i` as `release_smoke.py`'s `step_environment` gives it. Grok never ran (its free quota; the PM).
- Evidence: `evidence/api-e2e/` (`repro-agy.log`, `pre688-agy.log`, `repro-live-claude.log`, `suspects/`, `team-org-socket-files.txt`, `scripts/`). Not committed: the release branch is frozen; the folder is the release ticket's.

| Case ID | What | Result | Command / environment | Evidence → what to look for |
| --- | --- | --- | --- | --- |
| API-730-01 | The smoke's antigravity step from a fresh start | **Fail (reproduced)** | `scripts/repro-agy.sh`: PATH, TMPDIR, a scratch HOME, `RUN_AGY_FAILURE_E2E=1`, `ANTIGRAVITY_CLI_COMMAND=<clone>/tests/fixtures/agy-failure-cli.mjs`; `vitest run tests/e2e/runtime/agy-linked-skills-transport.e2e.test.ts` | `repro-agy.log`: `Tests  4 failed \| 6 passed (10)`: E04 (`expected '[{"type":"AGENT_STATUS"…' to contain 'TURN_COMPLETED'`), E05 (`Timed out waiting for director turn`, the Org stream), E06 (`Timed out waiting for delegation result`), E10 (`Timed out waiting for designer TURN_COMPLETED`); E09 (the single-run smoke case) passes |
| API-730-02 | The live step's team-member case | **Fail (reproduced)** | `scripts/repro-live-claude.sh`: the real HOME/USER/LOGNAME, `RUN_CLAUDE_E2E=1` only, `workspace-skill-links-live` `-t "team member"` | `repro-live-claude.log`: `Turn did not end for link_probe_agent_… tail=AGENT_STATUS…` (only status frames on the Team stream); Codex and Grok use the same `ask` (L163-175) on the same Team socket (L300) |
| API-730-03 | Origin | **Pass before 688** | a fresh clone of `464bda0e9b` (688's merge `03d32aac3d`, first parent), its own install and build; the same step | `pre688-agy.log`: `Tests  10 passed (10)` (E04 944 ms, E05 385 ms, E06 739 ms, E10 629 ms) |
| API-730-04 | Other stale waits (scripted, run on the release head) | 7 of 11 fail, each in a Team or Org member case | `scripts/suspects.sh` (each file alone, its documented gate) | `suspects/summary.txt` and the table below |
| API-730-05 | Why 688 missed them | Recorded | 688's records | below |

### The smoke's consumers to fix (730)

- `autobyteus-server-ts/tests/e2e/runtime/agy-linked-skills-transport.e2e.test.ts`: E04 (Team socket L286, wait L299-300), E05 (Org socket L328, wait L334-335: the director's `TURN_COMPLETED` inside `ROOT_EXECUTION_EVENT`), E06 (Team socket L367, the delegation result wait), E10 (Team socket L532, wait L535).
- `autobyteus-server-ts/tests/e2e/runtime/workspace-skill-links-live.e2e.test.ts`: the "brand-new team member" case (Team socket L300; `ask` L163-175 waits for the member's `TURN_COMPLETED`/`ERROR`) for claude, codex and grok.
- The rule the fix follows (the PM's conditions): the member's conversation from `/ws/agent/<memberRun>?root_kind=agent_team&root_run_id=<team>` (Org: `root_kind=agent_org`), every assertion kept, the Team/Org view's status and token assertions kept. `claude-self-turn-input.e2e.test.ts` L90-91 already does it (the Team socket for status, the member's own stream for its conversation).

### Other stale waits (FU-730-02, one list for carrier 725)

| File | Gate | How known | Failing cases |
| --- | --- | --- | --- |
| `runtime/agy-interrupt-resend-transport` | scripted AGY | **ran: fail** | "restarts a Team member interrupted on AGY…" (AC-006) |
| `runtime/agy-native-image-multi-artifact-preview` | scripted AGY | **ran: fail** | E-002/E-004 Team member |
| `runtime/agy-switch-back-built-server` | scripted AGY | **ran: fail** | SB-01 (Org member), SB-03 (Team member): "turn end" timeouts |
| `runtime/lost-session-renewal-built-server` | scripted AGY | **ran: fail** | LS-02, LS-05 (Team member): "worker era 1: outcome" |
| `llm-management/on-demand-stored-models-startup` | scripted AGY | **ran: fail** | ODM-1 ("ODM-first-lead: answered or refused", Team frames only) |
| `runtime/runtime-switch-members-extended-built-server` | scripted AGY | **ran: fail** | EX-01 (Org members), EX-04, EX-05 (Team members) |
| `runtime/agy-runtime-stop-recovery-live` | live AGY | read | Team socket L498-525 and L721-742: member `TURN_COMPLETED`/`SEGMENT_CONTENT` by `agent_run_id`; Org L171-173 |
| `runtime/agy-switch-back-live`, `runtime/runtime-switch-members-live` | live | read | `teamStream`/`orgStream` `turnEnded` on the root socket (L106-109 / L107-110) |
| `runtime/claude-team-inter-agent-roundtrip`, `runtime/codex-team-inter-agent-roundtrip` | live | read | `SEGMENT_CONTENT`/`ASSISTANT_COMPLETE`/`TURN_COMPLETED` of members on the Team socket (e.g. L850-864; L1304-1314) |
| `runtime/autobyteus-team-runtime-graphql`, `runtime/mixed-team-runtime-graphql`, `runtime/all-runtime-send-message-matrix` | live (LM Studio/Codex/Claude) | read | members' `ASSISTANT_COMPLETE`/`TURN_COMPLETED` on the Team socket (e.g. autobyteus L819; mixed L853, L981; matrix L856) |
| `runtime/team-busy-member-mid-turn-delivery` | live | read | the worker's `TURN_COMPLETED` on the Team socket (L177, L235) |
| `runtime/agent-semantic-memory-live` | live | read | the Team case: `ask` on the Team socket (L475) waits for the keeper's `TURN_COMPLETED` (L257) |
| `runtime/claude-team-member-background-task` | live | read (to confirm) | opens the Team socket (L108) and reads content there |
| Passing (no stale wait seen): `delegated-run-own-attachment-links-startup`, `stopped-run-edit-root-built-server`, `running-runs-built-server`, `read-file-large-built-server`, `background-task-status-count` (scripted part) | | ran: pass | |

Not counted as stale: `credential-proxy/github-credential-proxy-runtime-shells` opens the Team stream but waits for the probe's file (its two team cells fail since before 688: FU-219-05). The scripted failures are judged stale by their symptom (a member's turn end never seen on the root socket) and the smoke file's pre-688 control; each was not run on `464bda0e9b` separately.

### Why 688's checks did not catch it (API-730-05)

- 688's implementation listed the e2e suites to rewrite by **the queries it removed** ("Server e2e suites that still use the removed queries", `evidence/IMP-18-e2e-suites-for-api-e2e.txt`, 93 files). The smoke's two files use none: they only wait on the root socket for a member's frames, which 688 moved. Neither file is on the list.
- 688's API/E2E ran the ungated whole suite (`pnpm test:e2e`, which skips gated files) and the 76 scripted suites **of that list** (APIB-01); its live suites were compiled, not run (implementation-handoff L38).
- TESTING.md's "A behavior removed or replaced…" row (2026-11-29, before 688's merge on 2026-12-03) asks to find stale tests by what they assert, gated files included; the selection by removed names did not reach assertions on frame delivery.
- The release smoke runs only at the pre-tag check (RELEASE.md), so it was the first run of those files on 688's code.

### The durable local check (FU-730-01)

- The earliest stage that reproduces it is a local machine before the merge (API-730-01 needs no provider). The check belongs in TESTING.md: a "Choosing the path" row for a change to which stream carries a run's or a member's frames (`src/services/agent-streaming/`), requiring every socket-reading test in every layer to be read for what it waits for, the scripted ones run with their gates, and the release smoke's suites run before delivery. Not in the 730 carrier (the PM's conditions exclude rule files): FU-730-01.

## Result

**Fail.** Preliminary classification: **Local Fix (test code)**, owner implementation; failure-origin: tests made stale by autobyteus-688 (`03d32aac3d`); the product behaves as designed. Grok "new run + restore" (429 quota) is not part of this failure.
