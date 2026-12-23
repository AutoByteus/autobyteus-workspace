# Docs Sync Report: autobyteus-49

## Scope

- Ticket: autobyteus-49, application messages get their own pipe. `task_size` Medium, `architectural_risk` Low, direct route (architecture review ARCH-REV-002 covered the reviewed design; code review and test-code review `N/A — not applicable`).
- Trigger: API/E2E Pass (API-REV-001) at `c07dab4b1f`.
- Bootstrap base reference: `origin/personal` `0b243f0d3e`.
- Integrated base reference used for docs sync: `origin/personal` `8a5a843427`, merged as `d973312b31`.
- Post-integration verification reference: `evidence/DEL-01-merge-gates.log`.

## Why Docs Were Updated

- Summary: the worker's messages moved from standard output to a pipe of their own, so what each pipe carries and what the two worker logs hold changed. The implementation commits updated the two module documents; delivery checked them against the merged code and made no further change.
- Why this should live in long-lived project docs: a later change to the engine must keep messages off the streams that are logged.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/application_engine.md` | Engine streams, redaction, logs | `Updated` | In `b3ab3ab142`: "Worker Streams" section |
| `autobyteus-server-ts/docs/modules/application_storage.md` | What the log files hold | `Updated` | In `b3ab3ab142`; says old logs keep their content |
| `docs/custom-application-development.md`, `autobyteus-application-devkit/README.md`, `autobyteus-server-ts/docs/modules/applications.md` | Mention `worker.stderr.log` | `No change` | Still true |
| `DESIGN.md` | Architecture rules | `No change` | No project-wide rule changed |
| `TESTING.md`, `TEST-CATALOG.md` | New test file; umask failure seen in C-05 | `No change` | The test is in a catalogued folder (`check:test-catalog` passes). The umask failure is a test-setup defect (FU-005), not a testing rule |
| `RELEASE.md` | Release or finalization steps | `No change` | Unaffected |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `application_engine.md` | New section and corrections | Four pipes, what is logged, `error` listeners on the output streams | The channel changed |
| `application_storage.md` | Correction | Logs hold printed output only | Same |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Message channel | Messages use descriptor 3 and are never logged; a child process gets no descriptor 3 | design-spec.md, IMP-07 | `application_engine.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Messages on the worker's standard output, mixed into `worker.stdout.log` | A message pipe of its own | `application_engine.md`, "Worker Streams" |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization, held until the Project Task Manager clears the merge.
- Notes: release notes written (`release-notes.md`) for the next release; no release from this ticket.
