# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Implementation Engineer, implementation-handoff.md | Earlier trace pages (the event monitor's browse view, `event-monitor-active-trace-page-projection.ts`) have no notice visual: every `system_task_notification` trace is left out there. A delegated run's "New task" notice is therefore not shown when its first turn is on an earlier page; before 677 the packet showed there as a "You" row | Code read: the projection's visual kinds are user, inter_agent, assistant_text, thinking, tool_card, media and compaction | Existing behavior for every notice; the conversation and the latest pages show the notice | No | Show notices on earlier trace pages as the latest feed does (a notice visual with its sender, labelled by the same rule) | |
