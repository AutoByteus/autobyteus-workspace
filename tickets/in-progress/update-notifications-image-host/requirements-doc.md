# Three update-pass e2e suites describe a user-install node on every host

## Document Status

- Status: **Approved** (SR-001, 2026-12-21) by the Solution Designer, within Task autobyteus-149's direction (the Project Task Manager's widening, quoted in investigation-notes.md). No decision needs the user.
- Task **autobyteus-149**: standalone, urgent (a test that fails on the base commit). Base origin/personal `61c1561f6d`.
- Evidence: investigation-notes.md E1–E15.

## Problem And Desired Outcome

- **The problem:** on an AutoByteus image host, three e2e suites take the host's image facts. The server then checks agent runtimes against the real npm registry on every update pass. The suites fail on the base commit: 12/12, 3/7 and 3/3 (E5–E8).
- **Desired:** the three suites describe the node they are about (user installs, not temporary) on every host. They pass on this image host, reach no host but 127.0.0.1, and still fail as on base when the pin is flipped to an image node.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test run · Changed | A tester or agent runs `update-notifications-live.e2e.test.ts` on an image host | 12/12 fail (E5) | 12/12 pass, only 127.0.0.1 reached | Task text |
| UC-002 | Test run · Changed | The same for `package-personal-settings.e2e.test.ts` | 3/7 fail after 21–26 s time-outs; npm, nodejs.org and Antigravity hosts reached (E6, E8) | 7/7 pass, only 127.0.0.1 reached | Task text |
| UC-003 | Test run · Changed | The same for `agent-runtime-update-notifications.e2e.test.ts` | 3/3 fail (E7) | 3/3 pass, only 127.0.0.1 reached | Task text |
| UC-004 | Test run · Preserved | The same suites on a desktop host (no marker) | Pass | Pass; the pin equals the desktop's real facts | E1 |

## Scope Guardrail (Mandatory)

### In Scope

- One new test helper under `autobyteus-server-ts/tests/e2e/helpers/`.
- One `vi.mock` block (with a one- or two-line comment) in each of the three suites.

### Out Of Scope

- Any production change. The policy's rule is right for an image node (E12).
- Any assertion, time limit or case: none is changed, weakened or skipped.
- Other tests, including the image-host container suite (E15) and a general network guard for e2e runs (follow-ups.md).
- Rule files.

### Preserved Behavior Boundary

- The server's behavior on every node kind. Unit coverage of the image defaults (E12).

### Review Authority

- Standing user rule: architecture review, then code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001–004 | The three suites pin the node policy's host facts to user installs, not temporary, through **one** shared test helper. The helper keeps the policy's own rule functions (`installsAgentRuntimesByDefaultOf`, `checksAgentRuntimesOf`) and the real desktop flag; only the host facts are fixed. No suite keeps its own copy. | Task text; E1 |
| REQ-002 | UC-001–003 | No production file changes. No assertion, time limit or case is changed, weakened or skipped. | Task text |
| REQ-003 | UC-001–003 | Run alone on an image host, each suite passes and reaches no host but 127.0.0.1. | Task text; E8 |
| REQ-004 | UC-001–003 | With the helper's facts flipped to an image node, each suite fails with the base counts. This proves the pin is what makes the difference. | Task text; E10 |

## Acceptance Criteria

| ID | Requirement | Check |
| --- | --- | --- |
| AC-001 | REQ-001 | `git grep -n "agent-runtime-node-policy.js" -- autobyteus-server-ts/tests/e2e` shows the same `vi.mock` in the three suites, each using `withUserInstallNodeFacts` from `tests/e2e/helpers/user-install-node-facts.ts`. The helper is the only place that states the facts. |
| AC-002 | REQ-002 | `git diff --stat origin/personal` lists the helper (new) and the three suites (+4, +4, +5 lines), besides ticket records. No `src/` file changes. |
| AC-003 | REQ-003 | Each suite alone on this image host passes: 12/12, 7/7, 3/3. Run with the host recorder (evidence/SD-11 shows how): every recorded host is 127.0.0.1. |
| AC-004 | REQ-004 | With the helper's facts set to `{ mode: "node", temporary: false }` (not committed), the counts match base: 12 failed; 3 failed / 4 passed; 3 failed. |
| AC-005 | — | The typecheck gate (`pnpm typecheck`) passes at the baseline. The no-unused check reports nothing in the touched files. |
