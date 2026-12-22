# Design Review Report — runtime-accounts-498

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-015; SR-016 makes one sentence of AC-006 exact)
- Upstream Investigation Notes: `investigation-notes.md` (E-15 to E-45)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-016)
- Reviewed Design Spec: `design-spec.md` (Architecture Design Complete, SR-016)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `evidence/start-during-switch/` (patches, cases, results)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-013`. Current Review Round: 13
- Trigger: Solution Designer, SR-016, which answers AR-024 and AR-025
- Prior Review Round Reviewed: 12 (`ARCH-REV-012`, Fail, 9.45). Latest Authoritative Round: 13
- Current-State Evidence Basis: ticket branch source @ `15e135ac89`; `origin/personal` @ `4f85e08da4`. My runs: `evidence/architecture-review-013/`

This round covers SR-016 and what it touches. The rest of SR-015 was reviewed in round 12 and stands. SR-015 and SR-016 are implemented together.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: both confirmed. Independent review required: `Yes`.
- AC-006's new sentence says what UC-004 and UC-005 already ask for. It is no new behaviour.

## Prior Finding Resolution

| Finding | Status | Why |
| --- | --- | --- |
| AR-024 a message that starts an agent during Switch is lost | Resolved | The owner of the start repeats it on the account in use before it posts the message. `runPublished` is gone. Run: the message arrives once, on the account in use, for a new and a restored single agent, a Team member, a Task's first packet and an application |
| AR-025 an agent can stay on the first person's conversation | Resolved | The first reading after a sign-in that finds another account makes the runs started since then outdated, and `RuntimeAccounts` tells the stopper. That covers a later Check again too. Run: another person → stopped, then handed over; the same person → stays |

AR-001 to AR-023 stay resolved.

## Overall Judgment

Both gaps are closed at the right owner, and the design became simpler: nothing outside has to hear that a run went live. I found no new problem in the architecture. Two sentences in the design are wrong and need a small correction (AR-026, AR-027).

## Answers To The Four Points

1. **The repeated start: no start that carries a message misses it.** I searched the whole server for every place that starts a run. All of them end in `resolveInsideTransition` or `initializeReady`.
2. **The table "Which run is outdated": right.** Each row agrees with the trial code. Both places that record an identity, the status service and the availability service, go through `recordIdentity`, so the listener hears both.
3. **The stop inside the lane and the fence: no circular wait found.**
   - The interrupt and the release need neither the lane nor the fence. What waits for the lane (`whenSettled`, inputs, Stop) is not awaited by the stop.
   - The cases with a message, a Stop, a subscription and an input during the stop pass.
4. **The time limit: right.** Claude, Grok and Antigravity end their own program within a few seconds after the 10. Counting Codex as not stopped is honest, and the user is not trapped (see AR-026).

## Findings

### AR-026 (Low): what a run that couldn't be stopped can still do is described wrongly

- **Protects:** UC-003 and AC-006, "One can't be stopped".
- **Where:** DS-005, "A run that can't be stopped"; the Risks entry on a program that doesn't answer.
- **The text says** the run "goes on using the old account until the user stops it". **What happens** (run with a silent Codex):
  - Its input is closed already. A message is refused at once, with a visible error, and runs on neither account.
  - The release has also cut its listeners, so what a single agent's program still says is not shown in the chat.
  - The user's Stop waits until the program answers, exactly as it does today without Switch. It then ends the run, and the next message arrives on the account in use.
  - Another Switch or Remove tries again and also ends it once the program answers.
- **Update:** say this in both places. Add to the tests: after "not stopped", a message is refused with a reason, and once the program answers, Stop ends the run and the next message hands over.
- **Why Low:** the behaviour is acceptable and the approved page text ("Stop them, then continue") stays true. Only the description is wrong.

### AR-027 (Low): one file row still has SR-015's rule

- **Protects:** AC-006, through DS-005.
- **Where:** the file list, `compositions/build-studio-server.ts`: "gives it to the run-lifecycle observers".
- DS-005 says the stopper is no run-lifecycle observer, and Collaborators says it is the listener of `RuntimeAccounts`.
- **Update:** "sets it as `RuntimeAccounts`' `onOutdated` listener". Implementation follows DS-005 and Collaborators.

## Behavior Basis

`Pass`. Use cases, refusals and texts are complete. AC-006 now names the starting agent exactly.

## Data Contract And Persisted Data

`Pass`. SR-016 stores nothing new. The number since which a sign-in counts is in memory only. That is right, because no run outlives the server.

## Spines, Ownership, Boundaries

- DS-005: `Pass`. In call order: the start is finished → its owner asks `isOnOutdatedAccount` → ends the run and starts again → posts the message. A run that was already live is not asked, so a message never ends a run.
- The rule has one owner (`RuntimeAccounts`), one question (`outdated-account.ts`) and two users that may end a run: the stopper through the run's owner, and the owner of a start.
- `RuntimeAccounts` tells one listener that the composition gives it. Two services record identities, so telling it at the source is better than two callers that must each remember.

## Dependencies, Interfaces, Files, Removal

- `Pass`. Import check on the trial change: 0 new reciprocal pairs, no finding. Delivery repeats it on the real code.
- One file row: AR-027.

## Design Walk Verdict

`Pass`. All 26 of the designer's cases pass here. I added the walks after a failed stop: a message, Remove, the user's Stop, the program answering late.

## Material Premise Validation

- **"A program doesn't answer its interrupt":** the approved page text itself covers agents that could not be stopped. I ran it with a stand-in Codex; nobody has seen it with the real one. The limit is a small guard around an existing call, not new machinery.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 9.5 | AR-026 |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 9.5 | AR-027 |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 9.9 / 10. Pass bar: 9.5 in every category.

## Review Decision

`Pass`.

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`), with AR-026 and AR-027 to correct in passing.

## Residual Risks And Suggestions

Suggestion, not a finding:

- The refusal in AR-026 reads "AGENT_RUN_RELEASED: exact runtime release has fenced input." A plainer sentence would help the user.

Residual risks:

- **A second Switch while a start is being repeated** can, for a moment, find that start's first run live and then wait for the repeated start. Very short; by reading only.
- **Not run by anyone yet:** Grok and Antigravity on this path, an Org's units end to end, Linux, real accounts.
- **Carried:** every reader of `accounts.find(a => a.active)` must accept none; ASM-001 and ASM-003, with the user's check before release (DEC-009); `pnpm check:module-cycles` at delivery.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9; categories 3 and 9 at 9.5
- Open findings: AR-026, AR-027 (both Low)
