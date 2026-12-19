# Investigation Notes

## Investigation Meta

- Package identifier: `compaction-and-token-meter-880`
- Request / ticket: autobyteus-880 (Project AutoByteus)
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/compaction-and-token-meter-880`
- Repository mode: `Git`
- Task worktree / branch: the root above, `codex/autobyteus-880-compaction-and-token-meter`
- Resolved base: `origin/personal` @ `90da83f64fbdf147877a30ecfa0ea38d5fc91a0f`
- Finalization target: `origin/personal`
- Bootstrap result: worktree created, `pnpm install --frozen-lockfile --prefer-offline` and `nuxt prepare` succeeded
- Bootstrap blocker: None
- Current solution revision ID: SR-007
- Authorities read: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`; root `DESIGN.md`, `TESTING.md` (2026-12-19)
- Investigation status: complete for requirements and design

## Initial Request And Clarifications

- Original request: the saved Task, read in full with its comments. Primary: a native compaction failed with `post_compaction_target_exceeded` on a long tool-heavy run; find the cause and what follows, keep repeated compactions within budget, preserve continuity and tool history, avoid retry loops, report failure and recovery clearly. Secondary: the Token Meter's "Latest prompt" stayed at 70.0 % (700,080 / 1,000,000) after a completed compaction; say what it is and when it updates, for Team members and standalone runs, and make it update without a reload.
- Clarifications (Task comments): dispatch authorized, the earlier hold is superseded. Tell summary retries inside one operation from a new attempt after a failed final validation; explain why nothing retries at once above the threshold; check waiting under repeated failures; make the next attempt visible to users; the summary's length is not the size of the next prompt.
- Constraints: no live run edits, no private traces or publication, screenshots internal only, no release, live data change, paid provider test or model substitution without separate approval.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-19 | Runtime (read-only) | The node's `server.log` and the run's trace times and types | Three operations (table below); the retry timeline; the attempt modes and codes |
| 2026-12-19 | Data (read-only) | The run's `token_usage_run_records` row | The server's value was newer than the card in the screenshot |
| 2026-12-19 | Code | Files named below, at the base revision | The paths below |
| 2026-12-19 | Command | `git log -S` on the web stream files | Member streams came with `4deb95fa7e` (2026-12-01, autobyteus-688 C-6); the shared seen-set is older (`cd28a009e4`) |
| 2026-12-19 | Command | `probes/` | Both causes reproduced; both core fixes tried, then reverted |

## Existing Use Cases And Supported Product Paths

| UC ID | Current path and outcome | Evidence |
| --- | --- | --- |
| UC-001 | A model call's prompt reaches the trigger; the next request boundary (or the end of the turn) plans, summarizes, validates and commits. An otherwise valid summary larger than the reserve plus slack is thrown away | Reproduced |
| UC-002 | A failed attempt that still fits the budget continues the turn with its full history; the next attempt waits for growth of 10 % of the trigger, or the hard input cap. The message names an internal code, not what happens next | Measured (log), Reproduced |
| UC-003 | A failed attempt whose next request cannot fit holds the turn until the user sends a message | Reproduced; existing tests |
| UC-004 | Team member card: reads the Team stream's summary; goes stale when the member's own stream delivers first | Reproduced |
| UC-005 | Org member and standalone cards: read the agent stream's summary (standalone through the roll-up) | Read |
| UC-006 | After a compaction the note "Compacted — updates on the next model call" shows only in the window that saw the completion live on the member's own stream; not after a reload, and not for a member that was not shown | Read; approved as a limit in `token-meter-accuracy` AC-012, before Team members had their own streams |
| UC-007 | After a reconnect the card keeps the value from before, until the run's next call | Read (`applyAgentStreamSnapshot` re-reads file changes, not usage; a loaded summary is never fetched again) |

## Runtime, Probe, Or Reproduction Findings

### The three compactions of the reported run (token counts only)

| Operation | Observed prompt | Calibration scale | Summary, raw estimate | Calibrated | Over the 8,192 reserve | Result |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 700,080 | 1.8562 | 4,921 | 9,135 | 943 | completed; next prompt 245,776 |
| 2 (reported) | 699,687 | 1.6383 | 7,584 | 12,425 | 4,233 | `post_compaction_target_exceeded` |
| 3 | 769,586 | 1.6527 | 5,083 | 8,401 | 209 | completed; next prompt 258,716 |

- **Cause (Reproduced).** The planner keeps recent history until `target − reserve` is full (`message-budget-strategy.ts`, `working-context-message-window-planner.ts` `selectRecentSuffix`). The reserve is capped at 8,192 (`compaction-planning-budget.ts`). A real nine-section summary costs more than that after calibration, so the final size passes the target unless the last unit left room. The validator then rejects the whole result (`working-context-compaction-output-validator.ts`, `normal` branch). All three operations passed the reserve; two fitted only by leftover room.
- **What was lost.** The rejected result was at most about 4,233 tokens over a 305,110 target, with a 697,395 trigger and an 871,744 input budget. The target is a planning goal; passing it slightly breaks nothing. The other plan shapes already use looser limits (`no_recent`: the input budget; `partial`: smaller than before).
- **Two kinds of retry (Measured).** Inside operation 2, cached attempts 1 and 2 returned `invalid_summary` and transcript attempt 3 was valid. The final validation failed after that, so no further attempt was made in that operation. The new operation is a separate decision of `CompactionThresholdGate`.
- **Why nothing retried at once (Measured).** After the failure at 699,687 the gate waits for 699,687 + 69,740 = 769,427. Observations from 701,585 to 768,650 gave `none`; 769,586 started operation 3. This is the documented rule and it worked. An immediate retry would have repeated a nearly identical plan and paid for another summary.
- **Repeated failures (Reproduced).** Attempts at +10 % steps, then one at the hard cap, which holds the turn. No loop. The full history is kept each time.
- **Why the cached replies were invalid:** unknown. `logSummaryAttemptFailed` logs only the code; `invalid_summary` stands for about six different checks.
- **The size of the next prompt** is not the summary's length: it is system prompt + tool schemas + summary + retained messages (245,776 and 258,716 above).

### Token Meter

(Out of this ticket since SR-007. Kept as the evidence of F-004, with the meter parts of the sections below.)

- **Meaning.** "Latest prompt" is the measured prompt of the run's latest model call that reported one (`token-usage-run-record-state.ts`, `latestReading`). A compaction does not change it; a compaction's summary call carries no reading. It changes when the next model call's usage event is saved. The native runtime sends that event when the call completes, before its tools run (`llm-phase.ts` `settleCompleted`).
- **Cause of the stale card (Reproduced).** A Team member's event reaches the page twice: on the member's own stream (`applyTokenUsageUpdated` → run summary) and on the Team stream (`applyTeamTokenUsage` → member summary and Team total). Both share one `seenUsageKeys`. When the member's stream is first, the Team copy is dropped, so the card and the Team total do not move, and the note is cleared.
- **The screenshot fits (Measured).** The first call after the compaction had already run tools about 80 s before the screenshot, so the server had 245,776 while the card showed 700,080 with no note.
- **Since when.** Two deliveries exist since `4deb95fa7e` (2026-12-01).
- **Note scope.** `markCompactionCompleted` is called only by `handleCompactionStatus`, from the member's own stream; native compactions are not in the stored history. So the fact is lost on reload and never known for a member that is not shown.

### Other finding

- Transcript rendering time grows with the square of the length of an unbroken run of letters: 2,000 → 9 ms, 4,000 → 30 ms, 8,000 → 119 ms, 16,000 → 445 ms; 60,000-character runs stalled the probe for minutes. Prose and base64 stay linear. Source: the redaction expressions in `readable-value-renderer.ts`. Recorded as F-001.

- Temporary diagnostics: the two trial edits (validator limit, per-stream seen-sets) were reverted with `git checkout`; no diagnostic remains in source.
- Reproduction for implementation to start from: `probes/README.md`

## Persisted Data And State Facts

- Subject: `token_usage_run_records` (SQLite, Prisma), one row per agent run; written by `TokenUsageRunAccumulator`, read through `token-usage-run-record-codec.ts` and `token-usage-run-aggregate.ts`; `token-usage-current-schema-readiness.ts` lists its required columns at startup.
- Must be preserved: every total, cost and reading.
- The compaction threshold episode is process memory, not stored (`agent_memory_design.md` §3).

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `probes/` | Solution Designer | Reproductions and their results | Current |
| Three screenshots in the Task's context folder | Task | Reported symptoms | Private; not copied here |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| U-001 | Unknown | Why the cached summary replies were invalid | REQ-004 makes the next case visible; no paid test here |
| R-001 | Risk | The calibrated estimate can differ from the provider's count. After both successes the real prompt was below the estimate | Covered by the trigger limit's distance and the existing post-success gate |

## Architecture Investigation Findings

- **Server path:** `AgentRunEventPipeline` runs its transformers in order; `TokenUsageEventEnrichmentTransformer` and then `TokenUsageRunPersistenceTransformer` see every event of a run, `COMPACTION_STATUS` included, and may add events. A usage event without tokens or a model call is already a supported save (Codex's post-compaction reading): it advances `revision` and touches no totals or analytics (`tokenUsageObservationContributes`).
- **Completed means** `phase: "completed"` (native) or `status: "compacted"` (Claude); every event of a Claude operation shares `provider_event_id`, a native one `compaction_operation_id`.
- **Both web intakes** receive the saved summary inside the event; Org members and standalone runs use the agent stream only.
- **Contracts** for summaries are strict Zod objects in two packages with committed `dist`; app and server versions always match (`DESIGN.md` rule 9), so a new field is a clean cut.
- **Reconnect:** `applyAgentStreamSnapshot` is the one place that replaces a view after a connect; it already re-reads file changes by `AgentRunReadSubject`.
- **Which card reads what (Read, SR-003):** Team member → Team member summary (Team stream); standalone run → roll-up, refetched when its run summary's revision moves (agent stream); every other card, the member of a delegated Team included → run summary (agent stream, for an Org's members also the Org stream).
- **Reads that meet a disconnect (Read, SR-003):** a failed first read is not repeated; `fetchStandaloneRunSummary` gives a newer ask the running read's answer; the Team total is read again only when its state or generation changes, and not at all when the running read fails.
