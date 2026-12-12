# Design Review Report — autobyteus-789

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-007 plus DEC-015..DEC-017; DEC-017 is now the founder's own choice: the latest instructions on restore)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-009)
- Reviewed Design Spec: `design-spec.md` (SR-009), section "Review Response (ARCH-REV-003)"
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review-round-4.md`; `code-review-report.md` (CRR-003) as context
- Relevant Solution Revision IDs: SR-008, SR-009
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: Solution Designer handoff, round 4, 2026-12-12. It answers ARCH-REV-003 AR-009.
- Prior Review Round Reviewed: 3 (`ARCH-REV-003`, Fail, AR-009)
- Latest Authoritative Round: 4
- Current-State Evidence Basis:
  - AutoByteus at `4e64142ecb` (0 behind `origin/personal`, unchanged since round 3).
  - Lead Radar at `7f027b8`.
  - Code opened at the lines below.
  - Load was about 100, so I ran reads only.

## Routing Classification Review

- `Large` / `High`, unchanged; review required.
- Approval: the founder's standing rule. DEC-017 is now explicitly his decision.

## Prior Findings Resolution

| ID | Status | Verified Against |
| --- | --- | --- |
| AR-001..AR-008 | Resolved (unchanged since ARCH-REV-002) | — |
| AR-009 | **Resolved** | See below |

**AR-009, one app turn end per turn.**
- Option (b) is written into contract A ("Turn ends"): every turn an app sees start ends with exactly one of `TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR`, and `ERROR` means "the turn failed and has ended".
- Per runtime, checked against the code:
  - **Codex:** the failed `turn/completed` gives one turn-terminal raw `ERROR` (`codex-turn-event-converter.ts:72-80`). The lifecycle emits `TURN_FAILED` before it (`lifecycle-status-event-transformer.ts`, failures before a terminal event). The projector sends `ERROR`, and the raw `ERROR` is no longer projected, so the app sees one end.
  - **Runtime-global `ERROR`:** it retires the active turn (`agent-turn-lifecycle-state.ts:246-251`), and its `TURN_FAILED` gives the one end the same way.
  - **Native:** `TURN_FAILED` comes before `TURN_COMPLETED`. The subscription drops that trailing `TURN_COMPLETED` (turn ID T or absent, until the next `TURN_STARTED`), so the app sees one end.
  - **Re-emitted `TURN_FAILED`** (usage-limit classification): dropped by the turn-ID memory.
- Readers aligned:
  - DS-F4 settles on all three ends, and `agent-chat-model.ts` is in the mapping. The implemented model already ends busy on `ERROR` (`agent-chat-model.ts:175-180`); returning `turn_ended` is the change.
  - The Lead Radar monitor maps each end to `turnEnded {interrupted, errorMessage}` with no pairing state. So a failed turn reads `run_failed` on every runtime, whichever of `turnEnded` and RUN_FAILED comes first.
- U-003 is restored:
  - RUN_FAILED runs `shutDownIfIdle` after its writes and unwatches only on `shutDown: true`. On `false`, the turn still running sends its end, and that end retries.
  - Worker start terminates FAILED bindings as well as ATTACHED ones.
  - Both handlers run in the per-search queue, so the second finds the binding already TERMINATED (`shutDown: false`, it unwatched before) and writes nothing.
- Walk rows added: Codex failed turn, runtime-global failure, native failed turn. API/E2E adds a Codex failed-turn case.
- Precedent: Socratic's `settleLiveTerminal` already treats `ERROR` as a terminal turn event, so the meaning is not new to app authors.

## Use Cases And Behavior Basis

`Confirmed`. The affected use cases are covered by the new walk rows:
- UC-005 / AC-005: a runtime error ends the turn, its reason is in the chat, and the chat is idle;
- UC-015 / AC-014: one turn end per turn for any app;
- UC-016: failure kinds unchanged;
- U-003: no failed run is left live.

## Data Contract Verdict

Pass. Contract A's turn-end rule is explicit and holds against every runtime's failure shape. Contracts B–G are unchanged.

## Spine Inventory Verdict

Pass:
- DS-F1 has the "One end per turn" off-spine rule in the subscription;
- DS-F4 settles on the three ends;
- DS-L2 and DS-L6 follow the rule table with RUN_FAILED → `shutDownIfIdle`.

## Ownership, Dependencies, Interfaces, Files, Removal

Pass.
- The subscription owns the one-end rule, so apps don't each de-duplicate.
- No new module edges.
- File mapping: `application-agent-stream-subscription.ts`, `agent-chat-model.ts`.
- The monitor's pairing state and the old "Turn-error pairing" off-spine row are removed.

## Design Walk Verdict

`Pass`. My walks:
- **Codex failed turn:** `TURN_FAILED` → app `ERROR` → panel settles; monitor `turnEnded {errorMessage}` → `shutDownIfIdle` → `run_failed` for a first search, chat work cleared, run ended.
- **Native failed turn:** `ERROR`; the trailing `TURN_COMPLETED` is dropped.
- **RUN_FAILED before the turn end:** writes, then `shutDownIfIdle`. `false` while the turn runs, so the watch stays and the turn's `ERROR` end retries. The second write finds nothing.
- **Worker restart with a FAILED binding:** terminated.

## Material Premise Validation

No finding rests on an assumed premise.

## Review Decision

**`Pass`.**

## Findings

None open. No `Low` findings.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10 / 10.

## Residual Risks And Suggestions (for implementation, code review and API/E2E; not findings)

1. **The settle re-read has no persistence barrier.**
   - The panel re-reads history at a turn's end, and the conversation read does not wait for the run's records to be written.
   - The desktop stream confirms a turn only after `whenPersisted` (`agent-stream-sequence.ts:115-124`).
   - Settling on `ERROR` moves the re-read slightly earlier for native: the `ERROR` comes from `TURN_FAILED`, before the `TURN_COMPLETED` at which the recorder flushes the turn's last segment.
   - If a read is early, the settled view can lack the turn's last text or `TURN_FAILURE` until the next settle or a reload.
   - Suggestion: the newest-page read awaits the run's existing `whenPersisted` (the memory recorder) before reading. Otherwise API/E2E should check that the native failed-turn panel shows the error line after the settle.
2. **The drop rule's window is per subscription.**
   - "Turn ID T or absent, until the next `TURN_STARTED`" relies on a member's `TURN_FAILED` and its trailing `TURN_COMPLETED` arriving together, which they do in one lifecycle batch.
   - On a team subscription, keying the drop by member and turn ID makes it independent of interleaving. Suggested for implementation.
3. Carried from earlier rounds:
   - round 2's `not_quiet` background-task case (CRR C-09, API/E2E);
   - Codex `baseInstructions` on `thread/resume` (AC-011 on Codex live);
   - the team `unrestorableRoot` text (follow-up candidate);
   - per-subscription `TURN_FAILED` de-duplication on reconnect (cosmetic).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 10.
- Notes:
  - Ready for implementation. One round carries AR-009, CR-005 (DEC-017), CR-006, CR-004 and CR-003.
  - The founder's standing rule counts this Pass as his design approval.
  - Releases follow DEC-016 and each RELEASE.md.
