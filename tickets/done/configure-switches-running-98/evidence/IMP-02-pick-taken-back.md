# IMP-02: two picks before a message, and a pick taken back

- Command: `vitest run tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts --no-watch` (built server)
- Commit: server source `91d6daa465`; the test file at that commit still expected autobyteus-844's rows
- Environment: Linux 7.0.0-48, Node 22.23.2, clean environment, scripted Codex app server and scripted AutoByteus models
- Date: 2026-12-26
- Full log: the implementer's scratch folder; excerpt below (colour codes removed)

## What differs from autobyteus-844

| Step | autobyteus-844 | Now (autobyteus-98) |
| --- | --- | --- |
| Codex → AutoByteus model 1 → model 2, no message between (SW-03, SW-04) | one row "from Codex to model 2" | two rows: "Codex → model 1", then "model 1 → model 2" |
| Pick another runtime, pick the first one back, no message between (SW-06) | no row; the old session goes on (844 UC-013, `design-spec.md` "Pending switch") | two rows; a new session, and the next message carries the runtime hand-over |

Cause: a live switch now starts the new runtime at once (`standalone-agent-run-lifecycle-service.ts`, design-spec line "an activation with a pending switch writes the marker and starts the new runtime, without an input"), so there is no pending switch left to re-edit.

## Excerpt

```
✓ SW-01: the usage limit fails the first turn; version 1 is today's page, version 2 carries the switching facts  4262ms
✓ SW-02: the options leave out what cannot run and the failed model; a refused switch changes nothing  377ms
✓ SW-03: the switch starts the new runtime under the same binding (autobyteus-98); a second pick before any message switches again  6092ms
× SW-04: reopen, watch, continue: the agent gets the hand-over and the continue sentence once, on the second pick 913ms
✓ SW-05: a switch while a turn runs is WORKING and changes nothing  8511ms
× SW-06: a header switch taken back before any message leaves no trace; one that stays reaches the next message 4849ms
× SW-07: a new thinking level on the same model is a switch too, with no model change row 134ms
✓ TM-01: the member switches without a notice while the Team runs on, then continues; its events still arrive  9863ms
✓ TM-02: an ended Team is restored for a member switch, and ends by the app's usual idle shutdown  4277ms

AssertionError: expected [ Array(6) ] to deeply equal [ Array(5) ]

- Expected
+ Received

  [
    "USER_MESSAGE",
    "TURN_FAILURE",
    "NOTICE:MODEL_CHANGED",
+   "NOTICE:MODEL_CHANGED",
    "NOTICE:CONTINUED",
    "AGENT_TEXT",
  ]

 ❯ tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts:293:36
    291|       expect(kinds((await read(bindingId, 1)).entries)).toEqual(["USER…
    292|       const after = await read(bindingId, 2);
...
AssertionError: expected '[System: runtime hand-over]\nAnother …' not to match /\[System: runtime hand-over\]/

- Expected:
/\[System: runtime hand-over\]/

+ Received:
"[System: runtime hand-over]
Another agent worked on this run before you and kept a work journal as it went. You are taking over.

```
