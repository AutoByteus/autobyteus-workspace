# Three update-pass e2e suites describe a user-install node on every host

## Document Status

- Status: **Approved** (SR-001, 2026-12-21; revised SR-003, 2026-12-21) by the Solution Designer, within Task autobyteus-149's direction (the Project Task Manager's widening, quoted in investigation-notes.md). No decision needs the user. SR-003 does two things. It places the helper where every test can share it and records the existing unit-test pin (ARCH-REV-001 AR-001). It also adds the tick race that the pin uncovered in `agent-runtime-update-notifications` (E17–E19). The fix is test setup only and changes no assertion, so it stays within the Task's constraints. The Project Task Manager is informed.
- SR-005 (2026-12-21, delivery DR-001): on the new base the runtime suite must open the node's own vault, as server startup does (REQ-006). This is test setup only, within the Task's constraints. The Project Task Manager is informed.
- Task **autobyteus-149**: standalone, urgent (a test that fails on the base commit). Base origin/personal `61c1561f6d`; integrated with `37759a4616` by delivery (DR-001).
- Evidence: investigation-notes.md E1–E22.

## Problem And Desired Outcome

- **The problem:** on an AutoByteus image host, three e2e suites take the host's image facts. The server then checks agent runtimes against the real npm registry on every update pass. The suites fail on the base commit: 12/12, 3/7 and 3/3 (E5–E8). Once the facts are pinned, `agent-runtime-update-notifications` API-22 fails in about half of the runs. A tick jumps the fake clock past a running version read's 10 s limit (E17, E18). On the new base the runtime suite also fails API-21 and API-22 on every host. Its rows now read keys from a vault that its in-process server never opens (E20).
- **Desired:** the three suites describe the node they are about (user installs, not temporary) on every host. They pass reliably on this image host, reach no host but 127.0.0.1, and still fail as on base when the pin is flipped to an image node.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test run · Changed | A tester or agent runs `update-notifications-live.e2e.test.ts` on an image host | 12/12 fail (E5) | 12/12 pass, only 127.0.0.1 reached | Task text |
| UC-002 | Test run · Changed | The same for `package-personal-settings.e2e.test.ts` | 3/7 fail after 21–26 s time-outs; npm, nodejs.org and Antigravity hosts reached (E6, E8) | 7/7 pass, only 127.0.0.1 reached | Task text |
| UC-003 | Test run · Changed | The same for `agent-runtime-update-notifications.e2e.test.ts` | 3/3 fail (E7); once pinned, API-22 fails about half the time (E17); on the new base API-21 and API-22 fail with `SECRET_VAULT_UNAVAILABLE` on any host (E20) | 3/3 pass on every run, only 127.0.0.1 reached | Task text; E19 |
| UC-004 | Test run · Preserved | The same suites on a desktop host (no marker) | Pass | Pass; the pin equals the desktop's real facts | E1 |

## Scope Guardrail (Mandatory)

### In Scope

- One new shared test helper, `autobyteus-server-ts/tests/helpers/user-install-node-facts.ts`.
- One `vi.mock` block (with a two-line comment) in each of the three suites.
- In `agent-runtime-update-notifications.e2e.test.ts`, the suite's `nextTick` helper waits until no runtime check is running before it moves the clock.
- In `agent-runtime-update-notifications.e2e.test.ts`, the suite opens the node's own empty vault before its server starts and closes it afterwards.

### Out Of Scope

- Any production change. The policy's rule is right for an image node (E12). The 10 s command limit is right on a real clock (E18).
- Any assertion, time limit or case: none is changed, weakened or skipped.
- Other tests. These include the image-host container suite (E15) and `update-notifications-schema.test.ts`, which can adopt the helper later (follow-ups.md FU-002). A general network guard for e2e runs is also out (FU-001).
- The shared starter `startStudioE2eRuntimeServer` and the e2e harness. The vault read in `authOf` (FU-004). A shared vault-opening helper for the e2e suites (FU-005).
- Rule files.

### Preserved Behavior Boundary

- The server's behavior on every node kind. Unit coverage of the image defaults (E12).

### Review Authority

- Standing user rule: architecture review, then code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001–004 | The three suites pin the node policy's host facts to user installs, not temporary, through **one** shared test helper in `tests/helpers/`, where unit, integration and e2e tests can all use it. The helper keeps the policy's own rule functions (`installsAgentRuntimesByDefaultOf`, `checksAgentRuntimesOf`) and the real desktop flag; only the host facts are fixed. No suite keeps its own copy. | Task text; E1; E16 |
| REQ-002 | UC-001–003 | No production file changes. No assertion, time limit or case is changed, weakened or skipped. | Task text |
| REQ-003 | UC-001–003 | Run alone on an image host, each suite passes and reaches no host but 127.0.0.1. | Task text; E8 |
| REQ-004 | UC-001–003 | With the helper's facts flipped to an image node, each suite behaves as on base. The two update-notifications suites fail with the base counts. `package-personal-settings` reaches outside hosts again; its failures are network time-outs, so their count varies (SR-006). This proves the pin is what makes the difference. | Task text; E10 |
| REQ-005 | UC-003 | `agent-runtime-update-notifications` advances its fake clock for a tick only when no runtime check is running. A version read is then never cut off by a time jump. | E17–E19 |
| REQ-006 | UC-003 | `agent-runtime-update-notifications` opens the node's own vault, empty, before its server starts, as a real server's startup does: on the data folder's own migrated database, with no keys added. It closes the vault and restores the shared database binding after the suite. | E20–E22 |

## Acceptance Criteria

| ID | Requirement | Check |
| --- | --- | --- |
| AC-001 | REQ-001 | `git grep -n "user-install-node-facts" -- autobyteus-server-ts/tests` shows the helper and the same `vi.mock` in the three suites, each using `withUserInstallNodeFacts`. The helper is the only new place that states the facts. The existing pin in `update-notifications-schema.test.ts` is unchanged here (FU-002). |
| AC-002 | REQ-002, REQ-005 | `git diff --stat origin/personal` lists the helper (new) and the three suites, besides ticket records. No `src/` file changes. The runtime suite's diff adds only the pin block, the wait in `nextTick` and the vault lifecycle (two imports, one variable, the opening in `beforeAll`, the closing in `afterAll`). |
| AC-003 | REQ-003 | Each suite alone on this image host passes: 12/12, 7/7, 3/3. Run with the host recorder (evidence/SD-11 shows how): every recorded host is 127.0.0.1. |
| AC-004 | REQ-004 | With the helper's facts set to `{ mode: "node", temporary: false }` (not committed): `update-notifications-live` 12 failed and `agent-runtime-update-notifications` 3 failed, as on base. `package-personal-settings`, run with the host recorder, reaches at least `registry.npmjs.org` again, as on base (E8). Its pass/fail count is not a criterion: the reviewer saw 7 passed, then 2 failed / 5 passed. |
| AC-005 | REQ-005, REQ-006 | `agent-runtime-update-notifications` alone passes on at least 5 consecutive runs on this host, on the integrated base. Before the wait it failed 3 of 6; before the vault, API-21 and API-22 failed every run. |
| AC-006 | — | The typecheck gate (`pnpm typecheck`) passes at the baseline. The no-unused check reports nothing in the touched files. |
