# Design Review Report — autobyteus-979

Server paths are under `autobyteus-server-ts/src/` unless written in full. `T/` is this ticket folder.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (approved, SR-007)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts Reviewed: `T/evidence/claude-two-accounts-2026-12-27.txt`; `T/follow-ups.md`; the terms evidence as cited
- Relevant Solution Revision IDs: SR-002 to SR-004 (round 1), SR-005 (round 2), SR-006 (scope of a test, wording), SR-007 (reviewed now)
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: SR-007, which answers the code review's CR-001 (CRR-001)
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, Pass)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: round 1 at 4732028962, round 2 at e8533edfec, base 0101ce414a; the source is the same in both. The cited code was opened; the module-cycle check was run on the planned imports in round 1. In round 2: every reader of the by-runtime report, both hosts' tool lists, the claims, and `DESIGN.md` rule 9. In round 3, at 40bd667e87 with SR-005 implemented (fda422b4b4): DS-004 in the code, the finder, who records a failure and its kind and when, what an interrupt records; only CR-001 and what it touches were reviewed. The code review's run on a stand-in Claude was read, not repeated. No other test was run. No real account was touched.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: a tool answer grows and carries an email, a new tool changes the account, the order of stopping live runs changes for one caller
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Behavior And Production-Path Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: he asks an agent what every account has left, and it switches the account on his word, without him opening Settings. The agent that asked finishes its answer first.
- Relevant existing behavior and evidence confirmed: the report's reads, the page's Switch, the stop, the continuing after it, a message to an outdated run
- Scope guardrail confirmed: Yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none; DEC-004 says who sees the accounts
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: E-02 to E-19 hold; E-14 and E-17 correct E-08, E-19 corrects what E-16 left out

| UC ID | UC Status | Alignment With Intent | Trigger And Current-State Evidence | Spines And Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass | Confirmed | None |
| UC-003 | New | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Linked | Purpose, Status Clear | Agrees With Core | Verdict |
| --- | --- | --- | --- | --- |
| Two-accounts evidence | Pass | Pass | Pass | Pass; no address in it |
| Terms evidence | Pass | Pass | Pass | Pass |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | Design, Task Design Health Assessment | None |
| Root cause explicit and evidence-backed | Pass | `Shared Structure Looseness`: `readInstalledRuntime` writes a limit onto the runtime's entry | None |
| Refactor decision explicit | Pass | The service reads into `RuntimeReading`; the read-step helpers leave it (408 non-empty lines now) | None |
| Supported by the design sections | Pass | File mapping, sequence step 1 | None |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked, Examples | Checked Against Existing Data | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `AccountReading`, `RuntimeReading` (in the server) | Pass: sign-in and limits belong to the account, name and models to the runtime, a block is derived | Pass: a reading carries the ID of the account it was read for | Pass | Pass: today's steps give every field | Pass: two views of one reading, neither made from the other | Pass |
| List answer by account: `accountInUse`, `otherAccounts[]` | Pass: the work journal is named as a reader | Pass | Pass: one account, several, none | Pass for Claude | Pass | Pass |
| By-runtime report | Pass: unchanged | Pass | Pass | Pass: each server reader opened | Pass | Pass |
| Switch answer | Pass | Pass | Pass | N/A | Pass | Pass |
| The two tools' names and descriptions, read as the model reads them | Pass | Pass | Pass: the text now says that the agent is stopped at the end of its turn | N/A | Pass | Pass |

Names, each read alone: `accountInUse`, `otherAccounts`, `signIn: "signed out"`, `limits` and `agentsFailedToStop` are clear, and one thing has one name in both tools. `runtime` and `account_id` follow the other tools' inputs. "Use it only when the user asked for this switch or agreed to it" is plain.

The data model is clean. Before, the account's limits lay on the runtime; now each fact lies with its owner once, and the model's `accountId` also removes the risk that one account's limits appear under another's name. `AccountsReport` is a type of its own: the page, Model Routing's service and peers cannot get an email by a forgotten filter.

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts.json` | `Not Affected` | Pass | Pass | N/A | Pass | Written by its owner as today |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node, Call Order | Off-Spine | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return/Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass; `continueRuns` once more after the stop, and the asking agent counts with any failed turn |
| DS-005, DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRuntimeStatusService` | Pass | Pass | Pass | Pass | The tool never reaches `RuntimeAccounts` or the restart |
| `AvailableAgentRuntimesService` | Pass | Pass | Pass | Pass | |
| `RuntimeAccountRestart` | Pass | Pass | Pass | Pass | The tool says who asked, not when to stop |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Limits of another account | Pass | Pass | Pass | Pass | All four strategies take the account |
| The switch | Pass | Pass | N/A | Pass | `useAccount` |
| End of a turn | Pass | Pass | Pass | Pass | `AgentRun.subscribeToEvents` gives a snapshot first (`agent-execution/domain/agent-run.ts:226-237`) |
| Who can switch | Pass | Pass | N/A | Pass | `session.enabledTools`, `requestedToolNames`: both exist and hold the plain tool names |
| Is the runtime installed | Pass | Pass | N/A | Pass | The step of `startSignIn`, shared |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Sign-in and limits of one account | `runtime-account-read.ts` | One owner | Pass | None |
| Is a switch allowed | `useAccount` | One owner | Pass | None |
| When a run is stopped for an account | `RuntimeAccountRestart` | One owner | Pass | None |
| Words of a refusal | web, tool | Separate | Pass | None |
| An account's limits | `AccountReading`; two views | One owner | Pass | None |
| Who may see the accounts | `canSwitchAccounts` | One owner | Pass | None |
| Which stopped runs an account change continues | `LimitStoppedRuns.find` | One owner | Pass | The restart only says who asked |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs --base HEAD~1`, on a throwaway clone with stub files that hold the planned imports. Result: exit 0, no new pair of folders that import each other.

The planned graph is explicit: `Pass`. The new edge `agent-tools/agent-runtimes` -> `runtime-management/agent-runtimes` runs along DS-002.

| Common Dependency Break | Adds Or Extends | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | the check above | — | Pass |
| An edge against a spine | No | Dependency Rules | — | Pass |
| Lower module depends on a feature | No | same | — | Pass |
| A boundary bypass | No | same | — | Pass |
| A hidden dependency | No | the process binding is recorded with its reason, as for the list tool | — | Pass |
| An unused or a missing edge | No | | — | Pass |

Claims about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `readAccounts(kind?)` | Pass | Pass | Pass | Low | Pass |
| `useAccount(kind, accountId, askedBy?)` | Pass | Pass | Pass | Low | Pass |
| `restartOutdatedRuns(kind, askedBy?)` | Pass | Pass | Pass | Low | Pass |
| `LimitStoppedRuns.find(kind, besides, askedBy?)` | Pass | Pass | Pass | Low | Pass; the Terminology section still says that only the restart uses `askedBy` (AR-007, Low) |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership Clear | Decision Sound | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `available-agent-runtimes/`, `agent-tools/agent-runtimes/`, `restart-resume/` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures And Shared Structure Tightness Verdict

| Structure | One Meaning | Redundancy Removed | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AccountName`, `AccountUsage` | Pass | Pass | Pass | Pass | One type for the account in use and the others |
| `AccountReading`, `RuntimeReading` | Pass | Pass | Pass | Pass | See the suggestion on `signedOut` under Residual Risks |

Derived consumers: `Pass`; the journal and the Model Router are named. Domain words: `Pass`; `accountInUse` is one name in both answers.

## File Responsibility Mapping And Placement Verdict

| File | Singular | Matches Owner | Verdict | Notes |
| --- | --- | --- | --- | --- |
| The new and changed files of the mapping | Pass | Pass | Pass | `build-studio-server.ts` (497) changes a line and does not grow |
| `agent-work-journal/rendering/platform/discovery-tool-converters.ts` | Pass | Pass | Pass | The switch tool's line |

## Removal / Decommission And Legacy Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Helpers moved out of the service | Pass | Pass | Pass | Pass | No re-export |
| The by-runtime format stays | Pass | N/A | Pass | Pass | It has live readers with their own question, so it is no compatibility path. AR-006 resolved |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Four steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present And Clear | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Both answers, a refusal, the restart | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`.

Walked in round 3, the asking agent whose turn fails, on each runtime:

- Codex: the failure has its kind at once -> stopped -> found -> continued.
- Claude, Grok, Antigravity: the failure is on record at once, without a kind (`agent-turn-failures.ts`, `fail`) -> stopped, so the late reading of the limits is lost -> found all the same, because this one run needs no kind -> continued once by its claim.
- Another error than a limit: one continue on the new account. A failure there is on the new account's conversation, which the finder does not take, so there is no loop.
- He interrupts the turn himself: an interrupted turn is not a failed one (`turnEnded` in `agent-turn-failures.ts`; `interruptAbort` for Claude), so the agent is stopped and not continued. The wider rule does not go against his wish.
- He stops the agent: no longer live, left alone.
- An application's agent stays left out: the finder's other conditions are unchanged. Every other run still needs the usage limit, because the first search does not name an asking agent.

Walked in round 2:

- The first switch after a start, page not opened: the installed version is read first; the checks for a running change follow it, so two switches cannot both pass.
- The asking agent hits the old limit: corrected in round 3. I had taken for granted that the failure's kind is on record at the stop; that is true for Codex only.
- "Switch, then start the next task": the text tells the agent to do it in the same turn.
- The Model Router, and an agent with the list tool alone: today's answer; no other account is read.
- One account; no account (AutoByteus, API key, relay); a switch while the list is read: the reading keeps its own account's name.

From round 1, still valid. Walked and holding:

- UC-001 with and without `runtime`, with `node`, with a relay or an API key, with another account signed out or timed out.
- UC-002 from another runtime, and from an AutoByteus agent.
- UC-003: idle at the end of the turn; longer than a minute; an own background task; a Team member and an Org's agent; a message while it finishes; a Switch or Remove from the page within the minute, which stops the asking agent at once like every other; switched back; its delegated agents.
- UC-004: every refusal comes before the choice is written.

## Material Premise Validation

### `MP-001` — a switch is asked for before this node has checked its runtimes

- Related approved requirement: REQ-003; the stated success "without opening Settings"
- Relevant use case: UC-002
- Initiating basis kind: `User`
- Independent trigger: he starts AutoByteus and asks his manager to switch, or he never opens Settings on that node
- Support evidence: the check runs only from the page (`checkAll`, `api/graphql/types/agent-runtimes.ts:281`) and from the update pass (`update-notifications/services/update-pass.ts:145`). The pass starts one to two minutes after a start (`update-check-scheduler.ts:4`), after the packages and skill sources. It does not run with Update checks turned off (`update-pass.ts`, `mayContinue`), and it leaves the runtimes out on a node that is neither the desktop's own nor one with node installs (`agent-runtime-node-policy.ts:29-30`)
- Forward path: every row starts with `installed: false` (`agent-runtime-status-service.ts`, constructor) -> only `check` sets it -> `useAccount` starts with `if (!row.installed) throw REFUSAL_ERRORS.NOT_INSTALLED(0)` -> the tool says the runtime is not installed, although the agent that asks runs on it
- Lifecycle preconditions and consequence: the page always checks before its Switch button can be pressed, so the page never meets this. `startSignIn` already handles it: with `checkedAt === null` it reads the installed version first
- Reachability: `Reachable`. One ordinary action, no coincidence
- Review consequence: AR-001, resolved in SR-005

### `MP-002` — the asking agent reaches the old account's limit before it has finished its answer

- Related approved requirement: REQ-003 ("exactly the effects of the page's Switch"), REQ-005; UC-002 ("those working or stopped at the limit continue")
- Relevant use case: UC-003
- Initiating basis kind: `User`
- Independent trigger: he asks for the switch because account A is almost used up, and the agent he asks works on A
- Support evidence: being near the limit is the ordinary reason to switch; after the tool's answer the agent needs at least one more request on A
- Forward path: that request is refused -> the turn fails, the status is `error` -> the wait of DS-004 ends -> `stopNotingWork` sees a run that is not busy, so there is no target -> stopped, not continued. The search for usage-limit runs ran before, when this run was still live, and `LimitStoppedRuns` skips live runs (`limit-stopped-runs.ts`, `findIn`); DS-004 excludes a second search
- Lifecycle preconditions and consequence: he sees a failed turn and no answer, although the tool's text and the page's Switch both promise that the work goes on
- Reachability: `Reachable`. One event, and the reason for the switch makes it likely
- Review consequence: AR-003, resolved in SR-005 for Codex and in SR-007 for the other three runtimes

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

- `Pass`. SR-007 asks only what is known at the stop: this agent's turn failed. It needs no wait and no new signal, and it changes one condition for one run. One Low finding, wording.
- I had passed this gap in round 2: neither the design nor I had asked for each runtime who writes the failure's kind, and when.

## Findings

### AR-007 — The Terminology section is out of date

- Type: wording
- Severity and category: `Low`, category 7 (Interface Boundaries)
- Protects: REQ-005
- Scope status: `Within Approved Scope`
- Changes approved behavior: `No`
- The concrete problem: "Only `RuntimeAccountRestart` uses it, as the parameter `askedBy`" is no longer true; `LimitStoppedRuns.find` has it too, and `useAccount` passes it on.
- Required update: correct the sentence at the next change of the design
- Why proportionate: one sentence; the interface table and the file mapping are right
- Recommended recipient: Solution Designer, no revision of its own needed

AR-001 to AR-006 are resolved (`architecture-review-revision-record.md`).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 9.5 | AR-007 (Low) |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

Overall: 9.95 / 10. Pass bar: 9.5 in every category.

## Classification

N/A (`Pass`)

## Recommended Recipient

Implementation Engineer; the Solution Designer is informed

## Residual Risks

None of these blocks.

- Suggestion: `RuntimeReading.inUse` allows `signedOut: true`, but a runtime whose account in use is signed out has no models and is left out of the reading, as today. Give `inUse` the signed-in half of the type only.
- Designed, not run: SR-007 on Claude, Grok and Antigravity. AC-005 asks for the case on Codex and on Claude, with the error first and the limit read afterwards.
- Another agent on Claude, Grok or Antigravity that hit the limit only seconds before the switch is stopped before its limit is known, and is not continued. The code review judged it as hardly reached (C-5); it is the same with the page's Switch today.
- An asking agent that is stopped after one minute is told of the change, but not which of its delegated agents continue: they were woken earlier, in another call.
- Real second accounts of Codex, Grok and Antigravity were never read this way; provider terms are read again before a release (QR-003).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 and MP-002 reachable, both answered)
- Score: overall 9.95 / 10; category 7: 9.5 (AR-007, Low)
- Notes: Medium / High kept.
