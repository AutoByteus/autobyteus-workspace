# Implementation Revision Record — one-model-routing-switch (autobyteus-675)

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-implementation.md` (Architecture Design Complete, direct route), round 1 | N/A | `Initial Baseline` | SR-002 | Implemented; handed to API/E2E (direct route, Medium/Low) |

## Revision Entries

### IR-001 — One Model Routing switch; the router answers switch requests

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/one-model-routing-switch/handoff-implementation.md`, round 1
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: `AUTOBYTEUS_MODEL_ROUTING_ENABLED` is the only switch. The usage-limit detector and
  switch listener read it at each event; the delegation's exhaustion verdict applies only with the delegation's
  `routing` (null while off). The usage-limit setting, its status field, mutation, page row and copy are gone. The
  router template lists `submit_runtime_switch` and carries the "Switch requests" section as written in the design.
- Related solution revision IDs: SR-002
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: initial implementation of the approved design.
- Approved behavior or requirement IDs affected: DEC-001…DEC-005, DEC-007; design W1…W9, DS-A, DS-B.
- Implementation delta: see `implementation-handoff.md` § Reviewed Behavior Implementation Trace and § Key Files.
- Changed files or areas: server `model-routing` settings/status/GraphQL, `run-events` detector and listener,
  `compositions/run-events-composition.ts`, `launch-preferences/launch-usability-check.ts`, the collaborator launch
  resolver and catalog, the Team membership planner call, the router template; web Model Routing page, mutation,
  type, generated GraphQL, demo operation list, en/zh-CN copy; docs (`model_routing.md`, `run_events.md`,
  `settings.md`, `GLOSSARY.md`); unit, web and e2e tests.
- Local validation and result: see `implementation-handoff.md` § Checks Run (IMP-01…IMP-14; IMP-11…14 on autobyteus-677's
  `1131b41003`, the final base).
- Next recipient or routing: API/E2E (direct route).
- Remaining limitations or risks: see `implementation-handoff.md` § Known Risks.
