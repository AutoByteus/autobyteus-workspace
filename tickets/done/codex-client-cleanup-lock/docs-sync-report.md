# Docs Sync Report — codex-client-cleanup-lock (autobyteus-43)

## Scope

- Ticket: `codex-client-cleanup-lock`, Project Task `autobyteus-43`. `task_size` `Medium`, `architectural_risk` `High`, route `Reviewed` (ARCH-REV-003 → IR-002 → CRR-002 → API-REV-002 Pass 95% → CRR-004).
- Trigger: code reviewer's CRR-004 pass (API/E2E test-code review), 2026-12-01.
- Bootstrap base reference: `origin/personal` `b835c56f5c`.
- Integrated base reference used for docs sync: `origin/personal` `b0b34c8fe0`, merged as `3f051b01f7`. Checkpoint commit `b6d74ad462` added the review chain's uncommitted ticket documents.
- Post-integration verification reference: `evidence/delivery/DEL-01..03` (see `release-deployment-report.md`).

## Why Docs Were Updated

- Summary: the ticket replaces how a folder's Codex app-server is retired, stopped and replaced. No long-lived doc described this. `codex_integration.md` only said that client reuse is scoped by folder, and `agent_runtimes.md` still described the removed refusal for the Codex client hold (and pointed to an earlier ticket's follow-up for it).
- Why this should live in long-lived project docs: operators read the five new log events in `server.log`; developers changing the manager or client need the lifecycle rules (no successor before the predecessor is gone; a refusal is per attempt), the stop and exit-proof mechanics, and the RSK-003 consequence (Ctrl+C no longer reaches Codex on a dev server); and the measured behavior of real Codex (commands in their own groups, the native process exits with its wrapper, the lock needed an input in flight) explains the tests.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/codex_integration.md` | Owner doc of the Codex runtime and its client | Updated | New subsection; Validation Notes entry |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | "Codex client hold" paragraph (the `holdClient` null path this ticket removed, AR-003) | Updated | The "still gives that step's reason" sentence was stale |
| `DESIGN.md` | Project design rules | No change | No rule changed; the design follows rules 1, 4, 5, 11 and 13 as the design spec records |
| `docs/design-cases.md` | Case 21 was extended by the Solution Designer (`ca5dc5709f`, Codex launch forms) | No change | Accurate against the final code (the two launch forms; the stop reaches the native child through the group) |
| `TESTING.md` | Test layers; gated runtime suites | No change | The "Gated runtime suites" row says that the gate and command are in the test file, and the new live suite's header has both. No discrepancy was recorded by the ticket's reports. FU-003 (a flaky user-file ETag test) is a test defect, not a guideline gap |
| `RELEASE.md` | Release guide | No change | No release step, workflow or packaging change |
| Other `*.md` outside `tickets/` | `git grep -iE 'unresolved cleanup|holdClient|CodexAppServerClientManager|client generation'` | No change | Only the two docs above refer to the changed behavior |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/codex_integration.md` | New subsection "App-server generations per folder" (under Native Runtime Architecture) | One generation per folder and its three exits (last holder, unexpected exit, shutdown). A successor starts only after every predecessor is gone, closing it and waiting (a failed close is retried once). The refusal text, which applies per attempt. The run-level leftover cleanup retry in `startThread` and the release scope's gone-process rule (REQ-005). The stop: `detached` group, stdin EOF + SIGTERM, 2 s force (group SIGKILL / `taskkill /T /F`), 5 s reject, `isGone` latched, the Windows logic-only coverage (RSK-002), and the detached session / Ctrl+C note (RSK-003). API/E2E's three observations of real Codex. A table of the five `[CodexAppServerClientManager]` events with level and fields, plus the line format and a real example from AE-05 | CRR-004 docs-sync items; verified against `codex-app-server-client-manager.ts`, `codex-app-server-client.ts`, `codex-thread-manager.ts`, `codex-thread-release-scope.ts` at `3f051b01f7` |
| `autobyteus-server-ts/docs/modules/codex_integration.md` | Validation Notes | The gated live suite `codex-app-server-lost-process-live.e2e.test.ts` (gate, POSIX, build first, command in header), the AC-006 client integration cases (ungated on POSIX), and the manager unit tests | So the next change finds the proofs |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | Corrected paragraph | "Codex client hold": a hold taken while another user's close runs is on the next generation; the step waits for the close and goes on instead of being refused | The null path and refusal were removed (design AR-003; test "a hold during a close holds the successor and the read goes on") |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Generation lifecycle | No refusal during a close; successor waits for the predecessor to be gone; a refusal applies to one attempt | `design-spec.md` SR-003, `requirements-doc.md` DEC-001..003 | `codex_integration.md` |
| Exit proof | `exit` + empty process group (POSIX), not stdio close; latched against pgid reuse | `design-spec.md` (RSK-004, AR-005), DEC-002 | `codex_integration.md` |
| Log events | Five events, levels (DEC-004), fields | `implementation-handoff.md`, AE-01, AE-03..05 | `codex_integration.md` |
| Detached session | Ctrl+C on a dev server does not reach Codex (RSK-003) | `design-spec.md` Risks | `codex_integration.md` |
| Real Codex behavior | Commands in own groups; native exits with its wrapper; the lock needed a pending input | `api-e2e-execution-coverage-report.md` (AE-03, AE-04, AE-06) | `codex_integration.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The `closing` refusal "Codex client generation for '<folder>' has unresolved cleanup" in `beginAcquire` | A successor generation that waits for its predecessors; the last-resort refusal per attempt | `codex_integration.md` § App-server generations per folder |
| The `close`-event-only exit proof and single-pid SIGKILL | `isGone` (exit + empty group) and the group/tree forced stop | Same |
| The 5 s "startup remains pending after close" wait | A hung startup's client is closed with its generation | Same |
| `holdClient`'s `null` path (`RuntimeClientHold \| null`) | `holdClient?(cwd): RuntimeClientHold` | `agent_runtimes.md` § Codex client hold |

## No-Impact Decision

- Not applicable: docs were updated.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, verification record, ticket archive, repository finalization (no release).
- Notes: no new follow-up from docs sync.
