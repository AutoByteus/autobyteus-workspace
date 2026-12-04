# Requirements Document — autobyteus-725 Round D (item D6)

- Status `Approved` (Solution Designer within the direction; user informed) · SR-001 · Package `small-reds-725-round-d` · Task autobyteus-725 · Requested by `/project_task_manager` (2026-12-04: "a test-only round can go now: small, one tree, one result")
- Base `origin/personal` @ `130b3056fa`

| ID | Item | Current (evidence) | Requirement |
| --- | --- | --- | --- |
| REQ-D6 | D6 (a red on the base from autobyteus-688 Part B; found by the Linux PTM's whole server unit run; the PM verified) | `autobyteus-server-ts/tests/unit/application-agent-streaming/application-agent-runtime-source.test.ts` case "attributes nested current team-agent events…" fails at L57: 688's `809acffadb` changed the Team observer in `src/application-agent-streaming/services/application-agent-stream-runtime-source.ts` from `({ event }) =>` to `(event) =>` (the Team run's `subscribeToEvents` now gives the event itself); the test's fake still calls back with `{ changeSequence, event }` (L9, L13, L25, L41); its `TURN_STARTED` fixtures (L34, L50) carry no `origin` | The fake gives the current shape (the event itself); add `origin` to the `TURN_STARTED` fixtures only if the code under test reads it (Round A A4's rule: every publisher that reaches the input lifecycle carries it); search every test fake of `subscribeToEvents` (server and web tests, gated files included) for the old `{ changeSequence, event }` envelope and fix same-cause ones; run the file, then the whole `tests/unit/application-agent-streaming` folder and the files fixed; list any other red. Test code only |

| AC | Expected |
| --- | --- |
| AC-D6 | The case green; every same-cause fake fixed or listed; one committed tree; server typecheck at baseline; nothing of the user's touched |

Size / risk: `Small` / `Low` (test code). A product cause: stop and report. No rule file.
