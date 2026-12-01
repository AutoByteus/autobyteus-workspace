# Investigation Notes

## Investigation Meta

- Package identifier: `codex-client-cleanup-lock`
- Request / ticket: Project Task `autobyteus-43`
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock`
- Repository mode: `Git`
- Task worktree / branch: same path / `codex/codex-client-cleanup-lock`
- Resolved base: `origin/personal` at `b835c56f5c590f5e30e07f20019af99837924a8b` (fetched 2026-12-01)
- Finalization target: `origin` / `personal`
- Bootstrap result: worktree created
- Bootstrap blocker: None
- Current solution revision ID: `SR-002`
- Authorities read (requirements gate, 2026-12-01): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md` (updated package re-read). Architecture gate: see `design-spec.md`.
- Investigation status: Complete for SR-001.

## Initial Request And Clarifications

- Original request: Task autobyteus-43 (see `requirements-doc.md`).
- Task comment (the user, 2026-12-01): explain why close fails or hangs, why a failed close must mark the folder unusable, and whether this can be more resilient.
- Manager's leads (unverified): (1) `close` waits for stdio, so grandchildren holding pipes may prevent it; (2) the closing state is kept on purpose so two processes never run in one folder, but nothing retries.

## Product And Domain Understanding

- Product area: Codex runtime process management in `autobyteus-server-ts`.
- Terminology: *generation*: one `codex app-server` process and its manager entry, shared by all Codex runs and one-shot reads (`skills/list`, `account/read`, `model/list`, rate limits) in one folder. *Lease/holder*: `beginAcquire(cwd)` increments `holders`; `release()` decrements, and the last release closes the generation.

## Source Log

| Date | Type | Source / Command | Why | Finding |
| --- | --- | --- | --- | --- |
| 2026-12-01 | Code | `src/runtime-management/codex/client/codex-app-server-client-manager.ts` (121 lines) | Owner of the error | `beginAcquire:33` throws when `entry.closing`. `closeEntry:71-91` sets `closing` synchronously and deletes the entry only after `client.close()` and a 5 s startup race both succeed. `startClient:102-108` `onClose` sets `entry.closing = true` on any process close and leaves the entry in the map. `release:47-53`: the last holder calls `closeEntry`; on rejection `released` stays false, but no caller retries. |
| 2026-12-01 | Code | `src/runtime-management/codex/client/codex-app-server-client.ts:79-120` | Close proof | `closeProcess`: SIGTERM, SIGKILL after 2 s, reject at 5 s "exit could not be confirmed"; it waits for the `close` event (stdio closed), not `exit`. The process `close` handler (`:79-86`) sets `process = null` and emits `onClose(error)` for an unexpected close. |
| 2026-12-01 | Code | `src/agent-execution/backends/codex/thread/codex-thread-manager.ts:110-145, 150-160, 263-268` | Run lease lifecycle | `startThread` refuses when `preparations.has(runId)` ("Codex thread still owns preparation/cleanup."), then `beginAcquire`. `releasePreparation`: thread cleanup, then skills release, then `lease.release()` only `if (!errors.length)`; on error the preparation stays registered. `handleUnexpectedThreadClosure` runs `releasePreparation` when the client closes. |
| 2026-12-01 | Code | `codex-client-thread-router.ts:284-296`, `codex-thread.ts:387-430`, `codex-thread-release-scope.ts` | Cleanup after a client close | The router calls `thread.handleClientClosed` (→ `markRuntimeFailed`, clears `activeTurnId`) before `onThreadClientClosed`. `releaseRuntimeInput` still throws "Codex input outcome lacks canonical owned-turn proof." when `unknownInputOutcome` is set, and the lease is then not released. |
| 2026-12-01 | Code | `codex-agent-runtime-strategy.ts:19-31, 70-78`, `codex-workspace-skill-request-planner.ts:75-113`, `codex-model-catalog.ts:21-50`, `codex-agent-run-backend-factory.ts:34-55`, `available-agent-runtimes-service.ts:213-241` | Other lease holders | One-shot leases release in `finally`. The skill planner hands its lease to the preparation (`ownClient`), released in `releaseResources`. `holdClient` holds the home-folder generation during runtime availability reads and swallows release errors. |
| 2026-12-01 | Code | `claude-session-manager.ts:55-130`, `claude-session-process.ts`, `acp-agent-process.ts:43`, `agy-stream-process.ts:56` | Other runtimes (Task direction) | Claude: sessions keyed by run id; `restoreRunSession`/`createRunSession` first call `closeRunSession`, which retries the cleanup (attempts cleared on settle). ACP and Antigravity: process per run. No per-folder shared process, no permanent folder block. |
| 2026-12-01 | Runtime | `/home/autobyteus/data/logs/server.log` (103 MB, 280 server starts; current run from line 802586, 02:09 UTC) | Logs around the failures | No line for the user-facing error, for `CODEX_PREPARATION_RELEASE_FAILED` / `CODEX_THREAD_RELEASE_FAILED`, "exit could not be confirmed", "remains pending after close" or "closed unexpectedly" in the incident windows. Two older "closed unexpectedly (code=1)" GraphQL errors only. |
| 2026-12-01 | Data | Run traces (`grep -rl "has unresolved cleanup" /home/autobyteus/data`) | Incident times | `evidence/incident-timeline.md` |
| 2026-12-01 | Runtime | `/usr/bin/codex` → `@openai/codex/bin/codex.js` (0.171.0), `node --version` 22.23.5, `process.execve` present | Wrapper behavior | The wrapper `execve`s into the native binary when Node supports it (one process). Otherwise it spawns the native child with `stdio: "inherit"` and forwards SIGINT/SIGTERM/SIGHUP. A SIGKILL to the wrapper then orphans the native child, which keeps the inherited stdio open. |
| 2026-12-01 | Runtime | `supervisorctl status`, `ps` | Recovery path | `autobyteus_server` = starter (pid 44) supervising the server package process; restarting it restarts the server, and "Running runs after the restart: N brought back". |

## Relevant Existing Behavior And Supported Product Paths

See `requirements-doc.md` BEH-001..BEH-006 (each cites its OBS).

## Runtime, Probe, Or Reproduction Findings

| ID / Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| OBS-001 | event-networking timeline | Operator on Codex from 11-27 05:50 to 12-01 04:50:18 (last traces: `run_bash` "Waiting for Add Account", `send_message_to` delivered, no closing assistant message). Failures 04:50–05:38. Runtime switch 05:38 (works since). | Read (traces, manifest, server log) | Which mechanism hit cannot be told from the evidence | `evidence/incident-timeline.md` |
| OBS-002 | Logging gap | None of the manager/client failure paths log to `server.log`. The error goes only to the caller (UI or tool result). | Read + log search | REQ-006 | same |
| OBS-003 | ryan-job-applications | 11-30 14:53: first activation refused, the agent's retry went through (transient). 11-30 16:00, 12-01 06:16 (×2, 25 s apart): refused. | Read (traces) | M1 exists in production | same |
| OBS-004 | Real Codex close, idle | `CodexAppServerClient.close()` (deployed 1.5.15-beta.5 build) on real `codex app-server` 0.171.0: resolved in 38 ms. | Measured | Normal close is fast | `evidence/real-codex-close-idle.log`, `probes/close-probe.mjs idle` |
| OBS-005 | Real Codex close during an active turn | Turn running `/bin/bash -lc '(sleep 600 &) ; sleep 90'` (the background `sleep 600` reparented to pid 1): `close()` resolved in 322 ms; Codex ended both `sleep 90` and the background `sleep 600`; no leftover process. The manager's grandchild-holds-the-pipes lead did not reproduce with this Codex and Node. Read: with the spawn wrapper (Node without `execve`) a SIGKILL would orphan the native child holding stdio, so `close` would not fire. | Measured / Read | Close hang is possible (older Node, stuck Codex) but not the common path; proof should be `exit`, with a forced kill | `evidence/real-codex-close-during-turn.log`, `probes/close-probe.mjs turn` |
| OBS-006 | Deployed manager with scripted clients | M1: a start during an in-flight close (300 ms) is refused, then accepted after. M2: after an unexpected process close, refused at 0 / 1 / 5 s while a holder keeps its lease, accepted only after it releases. M3: `close()` rejects → refused at 0 and 6 s, no retry. M3b: startup pending 5 s after close → refused. | Reproduced | REQ-001..REQ-004; regression tests start from these | `probes/manager-lock-probe.mjs`, `evidence/manager-lock-probe.log` |
| OBS-007 | Lead "dead-client interrupt" | Suspected that releasing a run whose process died would call `turn/interrupt` on the dead client. Refuted: the router clears `activeTurnId` first (`codex-thread.ts:401` `markRuntimeFailed`). | Read | Not a cause | — |
| OBS-008 | Run-level stuck preparation | When the client closes and `unknownInputOutcome` is set (input sent, outcome not confirmed), or the skills release fails, `releasePreparation` keeps the lease (`if (!errors.length)`) and the preparation. That makes M2 permanent for the folder, and makes `startThread` refuse that run ("still owns preparation/cleanup") until restart. | Read | REQ-005 | — |
| OBS-009 | Other runtimes | No shared per-folder process; Claude retries a failed cleanup on the run's next start. | Read | BEH-006 | — |

| OBS-010 | Codex app-server on stdin EOF (execve form) | Exits 36 ms after stdin ends (exit 0) | Measured | A graceful stop that needs no signal and reaches the native process | `evidence/codex-stop-forms.log`, `probes/stdin-eof-probe.mjs` |
| OBS-011 | Wrapper form (stand-in of `codex.js:246-272`) | stdin EOF ends wrapper and native in 23 ms. SIGKILL to the wrapper pid leaves the native child alive at the wrapper's `exit` (here it died 27 ms later; not guaranteed off Linux). SIGKILL to the process group (detached spawn) ends both. Confirms ARCH-REV-001 AR-004 | Measured | Stop = stdin EOF + SIGTERM; forced = signal the group (POSIX) / end the tree (Windows); proof = the group is empty | same, `probes/fake-codex-wrapper.mjs`, `probes/wrapper-form-probe.mjs` |
| OBS-012 | Process-group utilities and shutdown sweep | `src/utils/process-tree.ts` (`signalProcessGroups`, `processGroupsInactive`, POSIX only; used by Antigravity `agy-stream-process.ts:5-6,124-142`). `src/shutdown/server-process-tree-sweep.ts:65` signals groups led by descendants of the server, excluding its own; a detached Codex group stays covered | Read | Reuse for the forced stop and proof | — |
| OBS-013 | `holdClient` (ARCH-REV-001 AR-003) | Only Codex implements it (`codex-agent-runtime-strategy.ts:71`); with `beginAcquire` no longer throwing, its try/catch and null, the service's try/catch (`available-agent-runtimes-service.ts:236-241`), the `| null` return (`agent-runtime-strategy.ts:43`) and the test "a closing generation gives no hold" (`available-agent-runtimes-concurrency.test.ts:130-145`) become dead | Read | Removal plan | — |

- Temporary diagnostics: None in the repository; probes ran from `/tmp/ac43-probe-scripts` against the deployed build and copies are in `probes/`.
- Reproduction for implementation: `node probes/manager-lock-probe.mjs <dist>/runtime-management/codex/client/codex-app-server-client-manager.js` prints REFUSED for M1–M3b today; the regression tests express the same cases and must pass.

## External Contracts, Standards, And Dependencies

| Contract | Version | Behavior | Evidence | Risk |
| --- | --- | --- | --- | --- |
| Codex CLI | 0.171.0 | SIGTERM ends app-server and its command children quickly | OBS-004/005 | Older Node or a stuck Codex: no quick exit |
| Node child_process | 22.23.5 | `exit` vs `close` | Node docs | — |

## Persisted Data And State Facts

- None (in-memory only).

## Product Design Request Context

- `Not stated`.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Related IDs | Status |
| --- | --- | --- | --- | --- |
| `evidence/incident-timeline.md` | SD | Incident evidence | REQ-007 | Current |
| `probes/manager-lock-probe.mjs`, `evidence/manager-lock-probe.log` | SD | M1–M3b reproduction | AC-001..AC-005 | Current |
| `probes/close-probe.mjs`, `evidence/real-codex-close-idle.log`, `evidence/real-codex-close-during-turn.log` | SD | Real Codex close timing | AC-006 | Current |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| UNK-001 | Unknown | Which mechanism (M2 or M3, possibly after an unexplained Codex exit) locked event-networking on 12-01 | Not determinable: no logs (OBS-002). The design covers all; REQ-006 makes the next incident visible | Open (accepted) |
| RSK-001 | Risk | Concurrency in the manager (start, release, crash interleaving) | Design with one owner per generation; tests with interleavings | Open → design |

## Requirement Implications

- The block needs no failed close (M1, M2), so the fix must change when a folder is refused, not only how close fails.
- The run-level stuck preparation shares the cause (REQ-005).

## Architecture Investigation Findings

(Extended in design; see `design-spec.md` evidence table.)
