# Docs Sync Report — compaction-card-placement-60 (autobyteus-60)

## Scope

- Ticket: `compaction-card-placement-60` (autobyteus-60), `Small` / `High`, reviewed route.
- Trigger: test-code review CRR-003 Pass after API-REV-002 Pass.
- Bootstrap base reference: `origin/personal` `db4d07c775`.
- Integrated base reference used for docs sync: `origin/personal` `e649c44e69`, already merged into the branch as `89a7a07962`; it had not moved at delivery start.
- Post-integration verification reference: `release-deployment-report.md`; `evidence/API-18-ac008-after-merge.log`.

## Why Docs Were Updated

- Summary: the web's architecture document stated the block rule of autobyteus-681 without its new exception. A block a provider compaction ended is no longer continued, and nothing outside the code said where the compaction card comes from.
- Why this should live in long-lived project docs: the earlier change to this rule (681) caused this regression. The next change to block continuation or to the snapshot fold has to know that the compaction close and the cleared compaction state are part of it.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | Owns the block rule (Run Reopen) and the compaction card (Compaction Lifecycle Activity And Center Feed) | `Updated` | Below |
| `docs/design-cases.md` (`DESIGN.md`'s design cases) | The ticket's two design lessons | `No change` in delivery | The Solution Designer added the Case 34 entry and Case 41 on this branch; both match the code. No duplicate case number after the base merge |
| `DESIGN.md` | Architecture and conventions | `No change` | The change adds no component, boundary or convention |
| `TESTING.md` | Test commands, compaction proof, phone probe, Rules 9 and 12 | `No change` | The commands the reports used are the documented ones; the new phone case uses the `MSP-<ticket>-<n>` form |
| `RELEASE.md` | Finalization and release | `No change` | No release step changed |
| `test-support/conversation-order/README.md` | The new durable suite | `No change` in delivery | Updated by API/E2E on this branch |
| `autobyteus-server-ts/docs/modules/run_history.md` | What a reload serves after a compaction (FU-003) | `Needs follow-up` | Its archive rule holds. Two other sentences are stale for behavior this ticket does not change: `FU-006` |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | Added paragraph and one rule | A provider compaction ends the agent's block (`AIMessage.endedAtCompaction`), the card is placed by its time, a snapshot fold clears the view's compaction state, and what a view shows after a stored successful compaction; the Run Reopen block rule names the exception | The old text said a block of the same turn is always continued |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Compaction card placement | Where a block ends, and why the turn id alone does not separate the parts | `design-spec.md` (D-1..D-4), `implementation-handoff.md` | `agent_execution_architecture.md` |
| Reload after a successful compaction | The view starts at the last card because the node serves only that | `api-e2e-execution-coverage-report.md` ("What A Reload Shows") | `agent_execution_architecture.md` (the behavior itself is documented in `run_history.md`) |
| Design lessons | Widened meaning of a field; two forms of a reload | `solution-revision-record.md`, ARCH-REV-001 | `docs/design-cases.md` (Solution Designer) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `AIMessage.imageUrls`, `audioUrls`, `videoUrls` (no writer, no reader) | Nothing | No long-lived document named them |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification from the evidence, archive, finalize.
- Notes: documentation only; no source or test file changed by delivery.
