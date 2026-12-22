# Design Review Report: Agents stop computers and create ones that stay (autobyteus-910)

**Latest: round 6, ARCH-REV-006, `Pass` (9.95).** This round reviews DS-006 only: a Stop closes the computer's browser before it stops the container, so a login made just before is kept (CR-002). One Low, AR-009, about one table row. With ARCH-REV-003, which stands for DS-001 to DS-004, the whole design of this ticket is reviewed. ARCH-REV-004 and 005 covered DS-005, which left the ticket (SR-011, DEC-014) and must not be built here.

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-013, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-013). Supplements: none. Also read: `follow-ups.md`, `handoff-design.md`, `code-review-report.md` (CR-001, CR-002), `evidence/DES-01-close-browser-before-stop/`.
- Relevant solution revisions: SR-011 to SR-013. Review record: `architecture-review-revision-record.md`, `ARCH-REV-006`. Prior valid round for this ticket: ARCH-REV-003 (Pass).
- Trigger: CR-002 (CRR-002, High), found by API/E2E, from `/solution_designer`.
- Evidence basis: commit `58121d565b`. I read the code and the recorded measurements. I ran no test and no Computer Engine. Paths below are under `autobyteus-server-ts/src/computers/`.

## Prior Findings

| Finding | Status | Checked |
| --- | --- | --- |
| AR-001 to AR-005 | Resolved | ARCH-REV-004, ARCH-REV-005 |
| AR-006 to AR-008 | Left the ticket with DS-005 | FU-910-06 |

Correction of rounds 1 to 3: the design said that the existing Stop keeps logins, and I accepted that without asking for a measurement. The live test of autobyteus-808 even waited 35 seconds between login and stop.

## Routing Classification Review

Medium / High: confirmed. DS-006 changes the lifecycle of every computer that stays.

## The Points The Handoff Asked About

| Question | Answer | Evidence |
| --- | --- | --- |
| Is `KeptComputers.stop` the right place? | Yes. The agent's, the user's and the idle stop and Restart all go through it, so the step is written once, at the owner of the lifecycle | `computer-manager.ts:175`, `:254`, `:367`; `computer-kept.ts:260` |
| Is the place inside `engine.whenRunning` right? | Yes. The closing and Docker's stop are one item of the engine's queue: no engine stop and no other start can come between them. When the engine isn't running, both are skipped | `computer-engine.ts`, `whenRunning`, `enqueue` |
| What does holding that queue longer cost? | About half a second normally, 10 s at most. Another start, a stop or Restart now waits that long. Docker's stop already holds the queue for up to 60 s | `computer-docker.ts`, `stop` |
| What if the provider stops the engine meanwhile? | `release()` does not wait for the queue. The running command fails with the machine, Docker's stop is then refused, both are only logged, and the record ends `stopped` | `computer-engine.ts` `release`; `computer-docker.ts` `run` |
| Does the 10 s limit work? | Yes. A command that runs out of time answers exit code `null`, which is not 0, so `closeBrowser` throws. What is left of it in the container ends with the container | `computer-docker.ts` `run` |
| Does the stop always go on? | Yes. Only the closing's own failure is caught and logged; then `docker.stop` runs as today | DS-006, steps 2 and 3 |
| Is a `starting` computer handled? | Yes. `update` answers the record as it was before the change. A start that was ended stops its own container before it settles | `computer-record-steps.ts:44`; `computer-kept.ts:404-408` |
| Does the evidence support it? | Yes. Kept 10 of 10 when closed first, lost 2 of 2 without, on both images, 463 to 700 ms. The JSON files hold what the notes say | `plain.json`, `with-autobyteus.json` |

## Use Cases And Behavior Basis

Basis: `Confirmed`, UC-001 to UC-011. AC-001 already asks for the login; DEC-017 is Ryan's word on fixing it here and on where the fix ends (the engine's own stops, FU-910-11). One row still says otherwise: AR-009.

## Data Contract And Persisted Data

No new record field, value or state. `Not Affected`. Pass.

## Structure Verdicts

| Check | Verdict |
| --- | --- |
| Spine DS-006; DS-002 extended | Pass. DS-001, DS-003 and DS-004 as in round 3. The agent's `admit` still runs in the step before the closing, so a refused stop never closes a browser |
| Boundaries and ownership | Pass. `KeptComputers` decides when; `closeBrowser` knows how; `ComputerReadiness` keeps the DevTools address |
| Dependency graph | Pass. The new file reaches only `computer-docker.ts`, `computer-readiness.ts`, `computer-refusal.ts` and `computer-settings.ts`. None of them reaches `computer-kept.ts` or the new file: no cycle (import parser) |
| Interfaces | Pass. `closeBrowser(docker, computerId)`, with only `exec` of the Docker client |
| Shared structures, removal and legacy | Pass. Nothing is duplicated or left over |
| File mapping | Pass. `computer-kept.ts` has 469 lines and grows by a few |

## Design Walk Verdict

`Pass`. Walked: the agent's, the user's and the idle stop; Restart; a stop during a start; two stops at once; a Delete during the closing (the record is `removing`, and the last step changes only a `stopping` one); a browser that isn't running or doesn't answer; the engine going away during the closing; `supervisord` starting the browser again before the container stops; both kinds of computer.

## Material Premise Validation

### MP-6 — a login is made seconds before a stop

- Contract: AC-001. Basis: `Contract`. Reachability: `Reachable`, proved by API/E2E (`evidence/API-13-signin-across-stops/`): an agent signs in and then stops the computer. Handled by DS-006.

### MP-7 — the browser runs but does not answer

- Basis: Chromium can hang. Not produced in a test. The answer is a time limit on one command, not extra machinery. Accepted.

## Findings

### AR-009 — Low — category 1: UC-011 still says "Unchanged"

- Within Approved Scope. Changes approved behavior: No. Blocks implementation: No.
- `requirements-doc.md` l.45 gives the user's Stop and the idle stop as "Unchanged". DEC-017 and the design's UC-011 row say that these stops now close the browser first. DEC-017 decides, so what is built is clear.
- Required update: say it in that row, for example "Unchanged, except that Stop, Restart and the idle stop close the browser first (DEC-017)". For the Solution Designer, with the next commit.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-009 (Low) |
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

Overall: 9.95 / 10. Every category is at 9.5 or higher.

## Review Decision

`Pass`.

## Classification

N/A.

## Recommended Recipient

`/implementation_engineer`.

## Notes For The Implementation (Not Findings)

- The probe adds `import { existsSync } from "node:fs";` in front of its script. The product's script needs that line too.
- When the command runs out of time, its error text is empty. Say in the warning that the browser did not answer within 10 s (`timedOut`).
- SKL-06 waits 35 s between the login and the user's Stop. Without that wait it would be the test the design asks for: a login followed at once by the user's Stop. Keep a wait where a later case still needs one for the engine's own stop.

## Residual Risks

- Not measured: a browser that hangs, and the change inside a real node. MKC-01 to MKC-04 and the user's Stop bring the second.
- Browser tabs: today Chromium is killed and may offer to restore its pages at the next start. After a proper close it may not. No requirement promises open tabs, and nobody measured it. API/E2E should note what it sees.
- A login that a site keeps only until the browser closes is lost, as before this change (measured).
- The engine's own stops still lose a login of the last half minute (DEC-017, FU-910-11).
- From round 3: in a browser, the "Open computer" button of the create card leads to a tab without the computer.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-006, SR-013 at `58121d565b`).
- Material-Premise Gate: `Pass` (MP-6 proved; MP-7 answered by a time limit).
- Score: overall 9.95. Category 1 = 9.5 (AR-009, Low); all others 10.
