# Docs Sync Report — autobyteus-790

## Scope

- Ticket: `autobyteus-790-windows-start-failure` (Windows desktop does not start since 1.5.9)
- Trigger: API/E2E `Pass` (API-REV-001, 95%) on the direct low-risk route (`task_size=Small`, `architectural_risk=Low`),
  delivery round 1 (`DR-001`)
- Bootstrap base reference: `origin/personal` `de5fcf8d3b`
- Integrated base reference used for docs sync: `origin/personal` `de5fcf8d3b` (fetched 2026-12-11 after API/E2E; the base
  has not moved, so nothing was merged in and nothing needed a rerun)
- Post-integration verification reference: `Not needed — already current`; the ticket branch at `3514a3e1d2` (product
  code unchanged since `1232d78433`; only the new E2E file and ticket documents came after it)

## Why Docs Were Updated

- Summary: the shutdown owner's readiness rule changed. The IPC `ready` message has no time limit, a send error is
  logged as one line, and a stop waits at most 250 ms for a confirmation still missing. The server's own module document
  describes this owner, its bounds and its worst-case stop time, so it states the new rule and the new worst case.
- Why this should live in long-lived project docs: the next change to the shutdown owner or to server start-up must know
  that the `ready` send cannot carry a timer (start-up blocks synchronously right after it, and on Windows the pipe
  confirms only after the timers that fell due meanwhile), and which exit-code and log-line rules a self-ended server
  follows. The ticket's investigation notes hold the story; the module document holds the rule.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_execution.md` ("Bounded server shutdown") | Describes `ServerProcessShutdown`, its bounds, exit-code rule and worst-case stop time | `Updated` (by implementation, commit `1232d78433`; checked by delivery against the final code) | Readiness rule, the Windows exit-code clause and 14.25 s → 14.5 s checked against `server-process-shutdown.ts`: 10 s + 2 s + 1.5 s + 0.5 s + 0.25 s readiness wait + 0.25 s result flush = 14.5 s, inside the desktop's 20 s |
| `autobyteus-web/docs/electron_packaging.md` ("Confirmed backend and application shutdown") | Describes the shell side of the same `shutdown.v1` ready/request/complete/failed protocol and the 20 s wait | `No change` | Protocol, wire literals, readiness-separate-from-health and the 20 s wait are all unchanged and still accurate; the shell is not changed |
| `DESIGN.md` | Project design rules (rule 9: shell and server are one release; rule 11 dead code) | `No change` | The change keeps rule 9 (wire literals and pairing test unchanged) and leaves no dead code (`cleanupWithinBound` and the old `send` timer body are replaced, not kept) |
| `TESTING.md` | Test layers, built-server suites, whole-suite rows, desktop-shell row | `No change` | The new E2E follows the existing rules (it spawns `dist/app.js` after a build, adds `builtServerLaunchEnvironment()`, runs under `env -i`). The durable check for the lesson is a test (REQ-004's unit test, AC-001), which is where `project-documents.md` places it; a Windows-runner start check is FU-001 and needs the founder's yes, so no rule is written ahead of that decision. API/E2E's whole-suite deviation is recorded below as a ticket deviation, not a rule change |
| `RELEASE.md` | Finalization, release decision, checks before tagging | `No change` | This delivery followed it as written (Finalization Target, Secret Gate, no release without the user's word). Proposal in the release/deployment report (Proposed guide fixes), none applied |
| `autobyteus-server-ts/docs/design/startup_initialization_and_lazy_services.md` | Start-up order, which the fix must not change | `No change` | Start-up order is unchanged (a non-goal); the document does not mention the shutdown owner's readiness send |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Behavior description | "Bounded server shutdown": the IPC `ready` message has no time limit of its own and why; a send error ends the server with exit 1 and the logged line `Shutdown IPC readiness failed: <error>`; a stop waits at most 250 ms for a confirmation still missing, then ends with exit 1 and `failed`; the Windows exit-code clause now includes the IPC; worst case 14.25 s → 14.5 s | The module document is the owner's long-lived description; it would otherwise keep the old bounded-at-construction understanding |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A timer must not be armed before a synchronous start-up block | The `ready` send happens right before the synchronous migrations; a timer armed there is overdue at the first event-loop turn, and on Windows the pipe's confirmation arrives in a later event-loop phase than the overdue timer. Only a send error is an IPC failure | `investigation-notes.md` (Cause, RUN-2 to RUN-4, PRB-1), `design-spec.md` | `agent_execution.md` (Bounded server shutdown) and the code comment at the constructor |
| A self-ended server says why | Every IPC failure that ends the server writes one reason line (`Shutdown IPC readiness failed`, `Shutdown IPC readiness unconfirmed after 250ms`) | `requirements-doc.md` (REQ-003, DEC-002) | `agent_execution.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| A 250 ms bound on the readiness send, armed at construction (`send()` with an inline timer, `cleanupWithinBound`) | `deliver()` (settles on the send's callback only), `withinBound(work, ms)` shared by the cleanup, the stop-time readiness wait and the result send | `agent_execution.md` and the module's code comments |

## Deviations From The Project Testing Guideline, Recorded For The Archive

- API/E2E did not run the whole `test:integration` and the whole server E2E suite (TESTING.md whole-suites rows), by the
  founder's decision of 2026-12-11 (execution report, Deviations). Delivery checked the stated reason independently:
  only `autobyteus-server-ts/src/server-runtime.ts` (`startConfiguredServer`, called from `app.ts`) constructs
  `ServerProcessShutdown`; the macOS and Linux server managers spawn the server without an `ipc` channel
  (`stdio: ['ignore', 'pipe', 'pipe']`), so the owner sends nothing there; the E2E files that do spawn children with `ipc`
  start the standalone application host or `build-studio-server` through other entry points, which never construct the
  owner. The whole server unit suite did run (9243 passed). No `DEC-*` row covers this; it is not an acceptance
  criterion and nothing is open because of it.

## No-Impact Decision

Not used: one long-lived document was updated.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verify from the evidence (recorded in the release/deployment report), archive the ticket,
  finalize into `origin/personal`, bring the user's checkout up to date, clean up
- Notes: no release was asked for; none is made (release/deployment report, Release Decision)
