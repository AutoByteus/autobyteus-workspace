# Requirements Document — ONE Model Routing switch (autobyteus-675)

## Document Status

- Status: `Approved` (SR-002) — the founder's decisions DEC-001, 002, 005 (delegated), 006, 007 and his restatement of 2026-11-30: "when the model router feature is enabled … the event [is] being sent. But if it's turned off, then it's completely … the behavior before we introduce this automatic usage limit switch"; DEC-003/004 by the Solution Designer within that direction.
- Current solution revision ID: `SR-001`
- Package identifier: `one-model-routing-switch`
- Request: Project Task **autobyteus-675** (absorbs autobyteus-667); related: autobyteus-646 (done), autobyteus-314 (paused)
- Requested by: `/project_task_manager` for the founder
- Requirements owner: Solution Designer

## Direction (the founder, 2026-11-30)

One global switch. Model Routing ON = the router chooses the runtime and model in exactly two situations: (a) a delegated agent or Team member with no usable default; (b) a run whose runtime reached its usage limit. The separate usage-limit switch goes away. Other situations only as a list of options. Item 6: a "learn from history" start for the router's knowledge note, drafted by the router from statistics the node computes, read and edited by the founder.

## Decisions put to the founder (recommendations in the conversation message of 2026-11-30)

| ID | Question | Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | What OFF means | **Decided by the founder (2026-11-30):** switching is the router's own job ("I was actually thinking the switching model was done by the model router itself … due to the usage limit reached or due to … some other reasons"); with the switch off, a run that hits its usage limit behaves as before autobyteus-646 ("When the switch is off … it's the same behavior like the previous one before we introduced the usage limit … switching"): it stops in Error with the limit message; the person switches it by hand (316/348). Solution Designer's reading, put to the founder: OFF also stops the other automatic choices of 646 (skipping an exhausted default for a new delegation), i.e. OFF = no automatic choosing at all | Founder | Decided (B) |
| DEC-002 | Default | **Decided by the founder (2026-11-30): "Keep the switch off by default."** | Founder | Decided |
| DEC-003 | Router can't answer or fails | Follows from DEC-001 (switching is the router's job): while ON, the history → node's most-used → Error chain stays as the safety net inside routing; while OFF nothing switches | Founder (by DEC-001) | Decided |
| DEC-004 | The old stored usage-limit setting | **Solution Designer, within the direction (no data change; founder informed 2026-11-30):** no migration; the value stays in `.env`, read by nothing; where it was ever set it is listed as a custom setting (E-09), deletable | Solution Designer | Decided |
| DEC-005 | The router's "Switch requests" text | **Delegated by the founder to the Solution Designer (2026-11-30): "under router's instruction text, you will decide. I trust you can … write really good instruction."** The Solution Designer writes the final text (starting from 646 C-7) and records it in the design; `submit_runtime_switch` joins the router's tools | Solution Designer (delegated by the founder) | Decided |
| DEC-006 | "Learn from history" (item 6) | **Decided by the founder (2026-11-30): out of 675** ("The one switch doesn't need it"); its own Task, requested from the Project Task Manager | Founder | Decided |
| DEC-007 | Other situations | **Decided by the founder (2026-11-30):** only the two situations the router was designed for (no default at delegation; usage limit mid-run). Sign-out and missing model at delegation are already covered (autobyteus-32 U3/U4); mid-run sign-out/missing model stays manual, a later Task if seen in practice | Founder | Decided |
