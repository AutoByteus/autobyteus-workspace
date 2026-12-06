# Follow-ups — compaction-card-placement-60 (autobyteus-60)

Sent by the Solution Designer to `/project_task_manager` when the ticket leaves the team.

| ID | Finding | Evidence | Why not this ticket | Urgency | Status |
| --- | --- | --- | --- | --- | --- |
| FU-001 | The compaction card's look, for the user to decide. Possible changes: a divider instead of a full card; the time it happened; a short line saying what it means ("Earlier context was summarised to free space"); provider details hidden by default. | autobyteus-68 screenshots 9 and 11 (Task context files); the Task: "the look of the card … is NOT required; it may be recorded as a follow-up for the user" | Out of scope by the Task; a product decision for the user | Normal | Written down |
| FU-002 | The web's `AIMessage.reasoning` is written but never read (implementation engineer). `buildRetainedAIMessage` sets it (`autobyteus-web/services/eventMonitor/recentEventMonitorWindow.ts:121`); the field is declared in `autobyteus-web/types/conversation.ts`. | `git grep -nI "\.reasoning\b"` over `autobyteus-web/{components,composables,services,stores,types,utils}` on `f089860e40` finds only that write. | The writer is in a file this ticket does not change; the ticket's behavior works without it. Suggested Task: remove the field and its write, and check `retained.text` beside it for readers. | Normal | Written down |
