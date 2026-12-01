# Handoff Summary — codex-client-cleanup-lock (autobyteus-43)

## What Changed

A failed, hung or interrupted Codex app-server cleanup can no longer lock a workspace folder. Before this change, every message in the folder was refused with "Codex client generation for '<folder>' has unresolved cleanup" until the server restarted.

- `CodexAppServerClientManager` keeps one app-server generation per folder. A generation leaves the folder's slot when its last holder releases it, when its process exits on its own, or at server shutdown. The next run always gets a new generation. That generation starts its process only after every earlier one is gone, closing it and waiting; a failed close is retried once. A close in progress no longer refuses runs. The one remaining refusal (an earlier app-server still alive after two forced stops) is actionable and applies to that attempt only.
- `CodexAppServerClient` stops the whole app-server. On POSIX it runs in its own process group (`detached`). The stop is stdin EOF plus SIGTERM, then group SIGKILL after 2 s (`taskkill /T /F` on Windows), and rejects at 5 s. "Gone" means the process exited and its group is empty, and that proof is latched.
- A run whose app-server died with an input in flight can be resumed. `startThread` retries its leftover cleanup, and the release scope no longer needs the input's outcome once the app-server is gone.
- Five `[CodexAppServerClientManager]` log events go to the server log.
- The dead `holdClient` null path was removed (`agent-runtime-strategy.ts`, the Codex strategy, the availability service).
- Tests: a new gated live suite `tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts` (`RUN_CODEX_E2E=1`), a new `codex-thread-manager-lost-process.test.ts`, rewritten client and manager unit tests, the `holdClient` availability case, and AC-006 client integration cases.

## Classification And Route

- `task_size` `Medium`, `architectural_risk` `High`. Route: `Reviewed`.
- Chain: SR-001..SR-003 → ARCH-REV-003 Pass (N-1) → IR-001 → CRR-001 (CR-001 Local Fix) → IR-002 → CRR-002 Pass (9.5/10) → API-REV-001 → CRR-003 (TR-001, TR-002) → API-REV-002 Pass (95%) → CRR-004 Pass → delivery DR-001.

## Integration

- Bootstrap base: `origin/personal` `b835c56f5c`. Latest checked: `origin/personal` `b0b34c8fe0`, which adds the v1.5.15-beta.6 release bump, Org composer and web test changes, and two remote-collaboration e2e test edits. None of these touch Codex code.
- Merged as `3f051b01f7` with no conflicts. Checkpoint commit `b6d74ad462` added the uncommitted architecture review report, its revision record and a routing note in `handoff-sr003.md`.
- Rerun on the merged state, per TESTING.md "Rerun by impact": every API/E2E case stays valid. The four unit files of AE-01 were rerun, along with the web and server typechecks (`evidence/delivery/DEL-01..03`).

## Verification

Verified from the evidence, with no user check needed. Details are in `release-deployment-report.md` § Verification.

## Accepted Unverified Risks

None. No evidence decision was requested. The Windows forced stop is logic-tested only (RSK-002). This is AC-006's alternate outcome, recorded upstream.

## Residual Risks

- RSK-002: the Windows stop is logic-tested only.
- RSK-003: on POSIX the app-server runs in its own session, so a terminal Ctrl+C on a dev server no longer reaches Codex. Server shutdown closes it.
- These are proven by unit tests only, because real Codex does not reach them:
  - N-1's immediate close of a surviving group;
  - the forced close;
  - the refusal;
  - four of the five log events (`start-waited-for-previous`, `generation-close-failed`, `generation-forced-exit`, `start-refused`).
- UNK-001: the exact 2026-12-01 incident path is unknown. All known paths are covered and now logged.

## Docs

- `autobyteus-server-ts/docs/modules/codex_integration.md`: new "App-server generations per folder" subsection and a Validation Notes entry.
- `autobyteus-server-ts/docs/modules/agent_runtimes.md`: the stale Codex client hold sentence is corrected.
- Details: `docs-sync-report.md`.

## Release

No release. Requirements Out Of Scope says "A release (the user's decision)", and the release guide's default is no release. The change ships with the next beta or stable, and `release-notes.md` is ready for it. Until then, a running node recovers from a locked folder only by a server restart (REQ-007, the Solution Designer's result to the user).

## Follow-ups (sent by the Solution Designer when the ticket leaves the team)

- FU-001: split `codex-thread.ts` (561 lines).
- FU-002: split `codex-thread-manager.test.ts` (512 lines).
- FU-003: the flaky user-file ETag test.
