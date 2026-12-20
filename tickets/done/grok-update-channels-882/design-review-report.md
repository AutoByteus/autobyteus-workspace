# Design Review Report

Scope: the second part of autobyteus-882, agent runs on Grok 2.x. Path short names are the design's: `ACP/`, `GROK/`, `MCP/`, `RM/`
under `autobyteus-server-ts/src/`.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-017: AC-022 and DEC-018 changed, the rest as SR-010)
- Upstream Investigation Notes: `investigation-notes.md`, sections Grok 2.x Agent Runs, The Official SDK
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-017), commit `ac396eae43`. Round 7 reviews only the difference to SR-016: the answer to AR-010. Everything else below stands from rounds 1 to 6
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md`, `probes/grok-2-agent-runs/`, `evidence/grok-2-agent-runs/`, Case 61 in `docs/design-cases.md`
- Relevant Solution Revision IDs: SR-006 to SR-017
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-007`
- Current Review Round: 7
- Trigger: SR-017, for AR-010
- Prior Review Round Reviewed: 6 (Fail)
- Latest Authoritative Round: 7
- Current-State Evidence Basis: the code at `03395ea0e8` (0 commits behind `origin/personal`, documents only since round 1); the recorded
  evidence; and my own runs of the real Grok 1.0.41, 1.0.48, 1.0.116 and 2.0.25 in a throwaway home under `env -i` with a local stand-in
  model, no account. Round 1: `evidence/grok-2-agent-runs/review-two-runs-2x.txt`, `review-restored-model.txt`. Round 2:
  `review-model-option-tools.txt`, `review-effort-after-model-change.txt`. Round 3: `model-state-sources.txt` read against both.
  Round 4: `usage-limits-signed-in-2x.txt`, the parser and its readers at `5e26a184d5`, and Grok 2.0.25's own `usage` command, signed out.
  Round 5: both `self-started-turns-*.txt` and my own runs, `review-self-started-names.txt` (probe `review-self-started-names.mjs`).
  Round 6: a prototype of SR-016 in a throwaway clone, run through the real AutoByteus server with real Grok 2.0.25: `review-goal-waiting-message.txt`,
  `probes/grok-2-agent-runs/review-goal-waiting-message.patch`. Round 7: the designer's prototype of SR-017 with a stress case of mine, real Grok 1.0.48 and 2.0.25:
  `review-join-stress.txt`, `probes/grok-2-agent-runs/review-join-stress-case.ts`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: every Grok run starts through the changed step, on 1.x too; the layer is shared with DeepSeek Harness; the tool server gets a new port
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's user approval is `Not required`

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. DEC-018 (a message joins the turn Grok runs by itself) is decided by the Solution Designer within REQ-012, with the user informed, and says what changes for the user: Stop now ends that message too. Claude and Codex runs work the same way
- Approved requirements / intended behavior understood: agents run on Grok 2.x as on 1.x; a start counts only when our own tool server answered the tool list; tokens counted once; model and effort apply to new and restored runs, also after the user changed the model of a stopped run; Grok older than 1.0.48 is shown as too old; real Groks run in tests before the merge
- Relevant existing behavior and evidence confirmed: yes, at the cited lines
- Scope guardrail confirmed: yes. Out of scope: nodes that install Grok themselves (FU-001), the compaction label (FU-003), the price step (FU-004), the vendor's SDK (FU-005)
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none in the behavior. Of U-3 (the plan's usage answer) only the scale of `usedPercent` is open
- Use cases missing from the design: none
- Statements about existing code the design relies on, opened at their lines: hold, among them "only Grok read them" (`model` and `reasoningEffort` of the launch request) and every "None" in the table of token usage readers. So do the new ones: every open names each model's efforts and default, on all three versions, and the app's model list is made from the same data

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-013, 014 | New | Pass | Pass | Pass | Confirmed | - |
| UC-015, 016 | Changed, New | Pass | Pass | Pass | Confirmed | - |
| UC-017 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-018 | Changed | Pass | Pass. Rounds 1 to 4 had accepted "prompt signals proven on 2.x" wrongly | Pass: DS-005, and DS-006 for a message during Grok's own turn | Confirmed | - |
| UC-019 | Changed | Pass | Pass, signed-in numbers open (U-4) | Pass: DS-003 now reaches Settings and the Token Meter | Confirmed | - |
| UC-020 | Changed | Pass | Pass, answer read from a signed-in 2.0.25; scale open (U-3) | Pass | Confirmed | - |
| UC-021 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-022, 023 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-024 | New | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/grok-2-agent-runs/` | Pass | Pass | Pass | Pass | Pass | - |
| `evidence/grok-2-agent-runs/` | Pass | Pass | Pass | Pass. `model-state-sources.txt` goes through the ACP library the server uses | Pass | - |
| `follow-ups.md`, Case 61 | Pass | Pass | Pass | Pass | Pass | - |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Bug fix | - |
| Root-cause classification is explicit and evidence-backed | Pass | Wrong owner of the readiness fact; proven on both versions | - |
| Refactor decision is explicit | Pass | No refactor beyond the replacement | - |
| Refactor decision is supported | Pass | The session file gets smaller | - |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | The Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Tool list read | Pass | Pass | Pass | Pass | Pass | Pass |
| Profile `sessionMeta`, `toolListReadTimeoutMs` | Pass | Pass | Pass | Pass | Pass | Pass |
| `AcpSessionOpenAnswer`, Grok's model and effort options | Pass | Pass | Pass, five cases | Pass. The three response types of the ACP library fit the new type (checked with `tsc`) | Pass | Pass |
| `hasCallUsage` and the choice call or turn | Pass | Pass | Pass | Pass for zeros; real numbers are compared in the first signed-in run | Pass | Pass |
| `isUncountedCallsTurn` and the readers' table | Pass | Pass | Pass, for both kinds of run | Pass | Pass | Pass |
| Grok turn record | Pass | Pass | Pass | Pass | Pass | Pass |
| Grok's prompt signals: one identity, `startedByAgent`, `prompt_notice`, what a note shows | Pass | Pass: the uuid at the end, no list of kinds | Pass | Pass. I checked every start and end in the three evidence files with a script: each start finds its end. The client's prompt is a bare uuid on 1.0.48 too, and for `/compact` | Pass | Pass |
| The prompts of one turn (`AcpTurnPrompts`): messages sent, run, answered; the prompt that runs; the next one | Pass | Pass: one per turn; the turn is over when every message is answered and no prompt of Grok's own runs | Pass | Pass: 136 messages and 19 Stops on 2.0.25, commands on 1.0.48 and 2.0.25 (`review-join-stress.txt`) | Pass | Pass |
| Usage limits answer | Pass | Pass | Pass | Pass: recorded real answer. The scale is proven before the tag, with a return to design | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Token usage records | No Transition Needed | Pass | Pass | N/A | Pass | `ingestion_kind` is an open string; `per_turn` and `gross_includes_cache` are in use |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Return/Event | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Return/Event | Pass | Pass | Pass: the profile knows names and text, the session decides about turns | Pass | Pass | Pass | N/A | Pass. Its mapping is judged under Data Contract |
| DS-006 | Primary | Pass | Pass | Pass: the backend says what it takes, `AgentRun` claims, the session sends | Pass | Pass | Pass | N/A | Pass |

**The reopen (DS-001), checked with a real 2.x.** 2.x starts a background service, which the design mentions only for its start time. If it
outlived the process, "the old process is gone before the new promise is taken" would be false. It does not: each Grok process has its
own service, with its own environment and key; it ends with the process (SIGTERM), its tool server stream closes, it reads nothing
afterwards, and a reopen reads the list again. Two runs side by side keep their own pass and switches.

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Is Clear? | Internals Stay Internal? | Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Agent Tools MCP session authority | Pass | Pass | Pass | Pass | The launcher sees only the port; the read owner stays inside `MCP/` |
| `AcpAgentSession` | Pass | Pass | Pass | Pass | The repeated `session/cancel` is rightly here: it follows from the turn, not from Grok's names. `AcpTurnPrompts` stays inside the session; the backend asks only for the turn's origin |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Area Was Checked? | Decision Is Sound? | New Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Who has read the list | Pass | Pass | Pass | Pass | Streams hold open responses; a different fact |
| A message into a running turn | Pass | Pass: `append_to_active_turn`, with `undeliveredRetryAsStart` and the input rows | N/A | Pass | `AgentRun` reads `inputCapabilities` at each claim (`agent-run.ts:364`), and nothing else reads it. So a getter is enough |
| Setting a session option | Pass | Pass | N/A | Pass | The hook gets the whole open answer; DeepSeek Harness sends the same as today |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The agent has its tools | `grok-build-mcp-readiness.ts:4` → tool server | One owner | Pass | - |
| The model and the effort | `--model`, `--reasoning-effort` (`grok-build-launch-profile.ts:128-129`) and the session options | One owner: the session options | Pass. DeepSeek Harness's `runLaunch` reads neither field | - |
| A Grok model's efforts and default | `buildReasoningSchema` (`grok-build-launch-profile.ts:48`) and the run's selection | One function, `grokBuildModelEfforts`, for both | Pass | - |
| "Is there any usage?" | `TokenUsageAnalyticsView.vue:28` and `token-usage-analytics-aggregation-policy.ts:20` | One owner: the server's `NO_USAGE` | Pass. The page's query already reads `selectedCostQuality` | - |
| When a turn is over | `ActivePrompt` and `PendingProviderPrompt` with two end rules (`acp-agent-session.ts`) | One rule in `AcpTurnPrompts` | Pass | - |
| Turn tokens | Per call, turn total | Never both in a session | Pass | - |

## Dependency Graph Verdict

Module graph of the current code: `node scripts/module-cycles/check.mjs` in a throwaway clone, with the planned imports added, in two runs: those of SR-009
(also the new value import of `isUncountedCallsTurn` in `token-usage/projections`), then the one SR-011 adds. Both: 0 new reciprocal folder pairs, exit 0. The checker asks for a disposition of
two new edges inside the existing group of 410 files. One is `grok-build-session-profile.ts -> grok-build-launch-profile.ts` (value): a run's
profile reads its runtime's own module, as the Grok factory (`:6`) and DeepSeek Harness's profile do; accepted. The other is `acp-session-launcher.ts -> agent-tool-mcp-session-authority.ts`, type only. The launcher's
own factory already has that edge, so the direction is the existing one. Accepted.

SR-017 adds one file, `ACP/session/acp-turn-prompts.ts`. It imports two types the session already imports, and only the session imports it: no new edge between modules.

The planned graph is explicit: Pass, but for that one edge, which the table does not name (AR-008, closed).

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Checker | - | Pass |
| An edge pointing back against a spine | No | The dispatcher tells its own neighbour | - | Pass |
| A lower-level module depending on a feature | No | No Grok name in `ACP/` or `MCP/` | - | Pass |
| A boundary bypass | No | Port only | - | Pass |
| A hidden dependency | No | Composed in `agent-tools-mcp-host.ts`, passed by constructor | - | Pass |
| An unused or missing edge | Not named in the table: the profile's edge above | `design-spec.md`, Dependency Rules | None to move; the direction is right | Pass |

Each claim in the design about imports: Pass

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `nextToolListRead(runId)` | Pass | Pass | Pass | Low | Pass |
| `configSelection(selection, opened)`, `AcpRunLaunchRequest` | Pass | Pass | Pass | Low | Pass |
| `AcpAgentSessionProfile` changes | Pass | Pass | Pass | Low | Pass |
| `interpretSessionUpdate?(notification)`, `prompt_running.startedByAgent`, `prompt_notice` | Pass | Pass | Pass | Low: optional, no Grok word; DeepSeek Harness has neither | Pass |
| `AcpAgentSession.joinTurn(turnId, prompt): boolean` | Pass | Pass | Pass: the turn it was claimed for | Low: false means nothing was sent | Pass |
| `runAcpExtensionRequest(profile, methods, …)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: Pass

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MCP/`, `ACP/`, `GROK/`, `RM/` | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Grok call record and turn record | Pass | Pass | Pass | Pass | One renamed file |

## Shared Structure Tightness Verdict

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlap Risk Is Controlled? | Shared Core Vs Variant Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `TokenUsageUpdatedPayload`, a new combination: usage without any model call | Pass | Pass | Pass | Pass | Pass | - |

Derived consumers of a changed structure listed with a decision for each: Pass. One reader is not in the table, `tokenUsageCompactionMarks.ts:20`, and needs nothing: the panel shows its note only for AutoByteus and Claude runs (`TokenUsageMeterPanel.vue:279`)

Each domain word keeps one meaning: Pass

## File Responsibility Mapping Verdict

| File | Singular And Clear? | Matches The Intended Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MCP/agent-tools-mcp-tool-list-reads.ts` | Pass | Pass | N/A | Pass | - |
| `ACP/session/acp-turn-prompts.ts` | Pass | Pass | Pass: taken out of the session file | Pass | About 50 lines, no events, no sending |
| All modified files listed | Pass | Pass | N/A | Pass | Room to watch: `tokenUsageMeterStore.ts` has 496 lines |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New read owner, renamed usage file, new suite | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item / Area | Piece Is Named? | Replacement Is Clear? | Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `server_status` reading and all its types | Pass | Pass | Pass | Pass | No other user of `ACP_MCP_SERVER_UNAVAILABLE`. On 1.x an early answer becomes the 15 s failure; UC-017 allows it |
| `--model`, `--reasoning-effort`, the two request fields, the help check | Pass | Pass | Pass | Pass | The two tests and the replaying fake are named |
| Grok 1.0.41 to 1.0.47 | Pass | Pass | Pass | Pass | DEC-015; the row's text comes from the same constant |
| Holding a message until Grok's own turn has ended | Pass | Pass | Not complete: three more texts state the old rule | Pass | AR-011 (Low) |
| Dead code in the touched files | Pass | N/A | Pass | Pass | Identifier scan over the touched files: none found, the four app files included |

## Legacy / Backward-Compatibility Verdict

| Area | Dual Path Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Two usage-limit questions | No | Pass | Pass | Two supported vendor versions, chosen by the answer |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| The seven steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Needed? | Present And Clear? | Bad Shape Is Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Turn record, version branch | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

Pass. Walked with the code in round 1: create, restore, reopen, a failed
reopen and its retry, a run ended while waiting, an unreachable tool server, an empty tool list, a relayed node, a stopped `/compact` as first
turn after a restore, and DeepSeek Harness.

Round 2, on real 1.0.48, 1.0.116 and 2.0.25, new and restored, after model and effort were set as options: the model request names
both, holds the instructions once, our tool is called and answers, and a shell command runs without a question. So the model change
touches neither our tools nor the approval setting. With the tool list read before the options are set (1.0.116, 2.0.25) or after (1.0.48, new
session), the tools work the same. Also walked: token usage up to Settings and the Token Meter for a run with only 2.x turns and one
moved from 1.x; a model Grok does not offer (its message reaches the user on create, restore and reopen).

Round 3, the five cases of the model and effort rule, on the evidence of both of us: an offered effort, none (the app's normal save after a
model change), one not offered, a model without efforts, a model Grok does not offer (refused on 1.x and on 2.0.25, also where 2.x says it
"accepts unlisted model ids"). New, loaded and resumed sessions. Sending the default after the model works on all three versions, and the
instructions stay.

Round 4, the plan's usage limits (UC-020), walked from Grok's answer to Settings and Model Routing:

| Case | Result | Holds? |
| --- | --- | --- |
| Weekly or monthly plan, partly used | One limit for every Grok model, remaining rounded down, reset time from milliseconds | Yes. `toIsoTime` multiplies by 1000, so the parser must convert, as the design says |
| Used up, pay-as-you-go off or on | Exhausted; Model Routing blocks Grok's models until the reset (`available-agent-runtimes-service.ts:123`) | Yes, the same as 1.x (`grok-usage-limits.ts:25`) |
| A missing field, unknown period, `partialFailure` set, unknown kind | "Could not be read", never a number | Yes, REQ-014 |
| No plan, API key, team | "Not reported" | Unchanged |

"Weekly" is the word Claude's and Codex's limits already use. No code in server or app reads a limit's name as a key, so the new names need no
other change.

Round 5, turns that Grok starts itself, with the code of `acp-agent-session.ts` and the real frames:

| Case | Result with SR-015 and SR-016 | Holds? |
| --- | --- | --- |
| Background command that ends after the turn, during it, two together, one during Grok's own turn | The names match by uuid; the note comes after the turn opened and reaches it | Yes |
| 2.x announces its prompt before our response after all | Pending, handed over at the response; the note comes later and reaches the new turn | Yes |
| A message that waited | The turn takes Grok's prompt, then its own. Both totals are recorded: the key holds the prompt's name (`grok-build-usage.ts`). The total also closes the first answer's text, so the two answers don't run together | Yes |
| The same on 1.x, hand-over | The client's prompt was the current one, so Grok's becomes pending as today | Yes |
| Stop during Grok's prompt | Cancel, then again for the message's prompt | Yes |
| Stop in the gap, before Grok has named any prompt | Grok keeps the cancel for its own prompt, and the message runs on after it. The repeat stops it: proven on both versions | Yes |
| The repeated cancel comes too late | A cancel that reaches an idle Grok does nothing to the next message, on both versions | Yes |
| Stop of the user's own prompt, 1.x hand-over | Grok's next prompt is not cancelled | Yes, as today |
| Permission, idle timer, process end, close, failed prompt | While stopping, permissions are answered `cancelled`; the other paths end the turn as before | Yes |
| History on load | Replayed frames are dropped before the hook | Yes |
| DeepSeek Harness | No signals, no hook | Yes |
| A goal on 2.x: its turns, notes, ends, an empty turn, Stop | One identity per turn (SR-016). Seen with the prototype: every turn opened and ended | Yes |
| Watched output (`/loop`) | Same rule; the note shows the title | Yes |
| A message sent while a goal runs | Held in SR-016, see round 7 | Yes, with SR-017 |

Round 7, a message during a turn Grok started itself, from `AgentRun.claimNext` to the answer, with the code and the prototype:

| Case | Result with SR-017 | Holds? |
| --- | --- | --- |
| One message, or several in bursts, at random moments of a goal | Claimed as an append, sent at once, run in order. 136 of 136 ran, each shown inside its turn, and no turn stayed open | Yes |
| The turn ends between claim and send | `joinTurn` refuses, `notInto` keeps the message out of that turn, the turn's end drains it into the next | Yes |
| The message was claimed as a start, and Grok was faster | Refused as today; the next claim sees the running turn and joins it | Yes |
| A message held during the user's own turn, 1.x hand-over | The batch opens Grok's turn; the message joins it. It waits for one turn at most | Yes |
| Stop, with up to four messages in the turn, at random moments | One cancel per prompt; 19 of 19 turns ended, at the latest after 0.9 s | Yes |
| A message directly after Stop | Not claimed while Stop runs, or refused by the session; it starts its own turn afterwards | Yes |
| A refused message while Grok's prompt runs | The turn goes on and ends with Grok's prompt, as failed | Yes, by the rule. The prototype misses it in an input turn, see Residual Risks |
| Permission during the message's prompt, idle timer, process end, close | The turn is `prompting` until it is over, so all work as in an input turn | Yes |
| New tools of the run | Not with a joined message; the notice waits too (`tool-list-update-service.ts:131`) | Yes, as designed |
| A skill notice or a teammate's message | The same admission, so it joins as well | Yes; the document says otherwise (AR-011) |
| Grok 1.0.48 | Queues the message and runs it next, with and without Stop | Yes |
| DeepSeek Harness, 1.x without a message | Over at the answer; over at the end of Grok's prompt | Yes, as today |

## Material Premise Validation

### `MP-002` — Grok 2.x starts turns itself for a goal

- Related approved requirement: REQ-012, "turns Grok starts itself … behave and show as on 1.x"
- Relevant use case(s): UC-018
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the user asks the agent for a goal, in words or with `/goal <objective>`. Grok 2.0.25 offers the agent `CreateGoal` ("only when explicitly requested by the user") and adds its own goal skill to a `/goal` message. AutoByteus sends the text unchanged and does not switch goals off
- Support evidence: `review-self-started-names.txt`, run with AutoByteus's three `GROK_*=0` switches
- Forward path: message → `CreateGoal` → our turn ends → 18 ms later Grok runs `remote-turn-<uuid>` → a provider turn opens → Grok ends it as `notifications-goal-<uuid>` → the session compares two names that differ
- Lifecycle preconditions and consequence: none beyond the goal. The turn never ends: what APIF-001 describes
- Reachability: `Reachable`
- Review consequence: AR-009 (resolved in SR-016). What is scripted: the model's choice to call `CreateGoal`; the frames are Grok's own


### `MP-001` — 2.x gives real numbers for calls that use a tool, and no report for the last call of a turn

- Related approved requirement: REQ-013, AC-024
- Relevant use case(s): UC-019
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: a user signed in to Grok 2.x sends a message and the agent uses a tool. This is how most users run Grok
- Support evidence: the Switch button, and DEC-013's own description of the signed-in path
- Forward path: Grok → `response_completed` for the tool call → the profile → `hasCallUsage` true → `turn_completed` with the total → dropped
- Lifecycle preconditions and consequence: the per-call numbers are above zero. Then the last call of that turn, and of every later turn of the session, is never counted. Turns without a tool call are not counted at all
- Reachability: the trigger and the path are `Reachable`. Whether the numbers are above zero is `Unclear`, and the design says so itself (U-4). All evidence, mine too, uses an API key and a stand-in: there they are zero in all four stream shapes I tried
- Review consequence: resolved in SR-009. The claim is corrected, and the first signed-in run compares the recorded tokens with Grok's total

### `MP-003` — A user sends a message while a goal runs

- Related approved requirement: REQ-012; AC-022, "the next message runs"
- Relevant use case(s): UC-018
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: a goal works for a long time by itself (MP-002), and the message box stays usable. The user corrects or asks something
- Forward path: message → `AgentRun` holds it, because a turn is active and ACP can't append → the goal's turn ends → the usage and the end go through the event pipeline → `drainInputAfterLifecycleChange` → but the session has already opened Grok's next turn → no claim, or refused with `undeliveredRetryAsStart` → held again
- Support evidence: `review-goal-waiting-message.txt`. Grok starts the next goal turn mostly 4 to 7 ms after the end; our message needs 6 to 21 ms, on a nearly empty database
- Lifecycle preconditions and consequence: at least two goal turns in a row. Of 17 messages sent in the middle of a goal, 10 missed at least one further turn and one missed 34. Nothing limits it
- Reachability: `Reachable`
- Review consequence: AR-010, resolved in SR-017: the message no longer waits for the turn's end

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| U-3, whether `usedPercent` runs to 100 | AC-025; on a scale to 1 a used-up plan would show about 99% left and block nothing | DEC-016: compare after the signed-in turns, before the tag | Open, with an owner and a stop: no tag without it |

## Review Decision

`Pass`. AR-010 is resolved: a message sent while Grok runs a turn of its own is sent at once and answered next. One `Low` finding, AR-011, for the implementation to fix in passing.

## Prior Findings

| Finding | Status | Verified In |
| --- | --- | --- |
| AR-001 | Resolved | Design, "What the readers do with a turn record", against every reader of the count, the latest fields and the prompt in server and app |
| AR-002 | Resolved | `configSelection` sends the model, then the effort; tried on three real versions. Minimum 1.0.48. |
| AR-003 | Resolved by option (b) | Design Rules and Testing; requirements, DEC-013 and Boundaries; notes U-4 |
| AR-004 | Resolved | Removal plan and file mapping; the help check asks for `stdio` and `--no-leader` |
| AR-005 | Resolved | REQ-010 and AC-021 agree with the design |
| AR-006 | Resolved | Design, Data Contract, "Model and effort"; REQ-017, AC-031; one rule, always sending an effort the model offers |
| AR-007 | Resolved | Change Scope; Testing, "The fakes" |
| AR-009 | Resolved | Design, "One name", "What the note shows"; its walk and tests; both evidence files; the prototype run |
| AR-010 | Resolved | Requirements AC-022, DEC-018; design, "A message joins Grok's own turn", "What one turn holds", DS-006, walk and tests; `join-own-turn.txt`; my stress run |
| AR-008 | Closed | Implemented as accepted: `grok-build-session-profile.ts` uses the edge. Only the table row is missing, nothing to do |

CR-004 of the source review: resolved by SR-015 and SR-016.

## Findings

### `AR-011` — Low — Three more places state the rule that SR-017 removes

- Category: Removal And Legacy
- Classification: `Design Impact`, documents and comments only
- Protects: UC-018, DEC-018
- Where: design, Removal plan, the row "Holding a message until Grok's own turn has ended". It names `agent_execution.md`, `grok_build_runtime.md` and two unit tests
- Missing: `autobyteus-server-ts/docs/modules/skill_update_notices.md:114-115` (a notice comes "as the next turn on Antigravity, ACP and Grok"); the comments in `agent-execution/input/agent-run-input-contract.ts:29-31` and `agent-run-input-admission-state.ts:225-227` ("cannot take a message into it", "holds it until that turn ends"); and the refusal code expected in `acp-tool-list-reopen.test.ts:160`, which is only in the handoff message
- Consequence: the behavior is right, but the next reader finds two rules
- Update: the implementation changes these texts together with the named ones. `AgentRun`'s code stays as it is. No new design round

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 9.5 | AR-011 |
| 11 | `Design Walk` | 10 | - |

- Pass bar: `9.5` in every applicable category. Overall: `10.0` (9.95)

## Classification

N/A (`Pass`)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- **Where the prototype falls short of the design.** The design's rules are right; don't copy these three points from `join-own-turn-prototype.patch`, and give each a unit test:
  1. `onPromptCompleted` ends only a turn of Grok's own. In an input turn (a message sent into the gap on 2.x) whose message is refused while Grok's prompt runs, nothing ends the turn. The rule is one for both kinds.
  2. The class counts a refused message as still to run. After it, Grok's next own prompt joins the old turn instead of opening a new one. The turn still ends.
  3. A message can join while Grok's next prompt is already announced but the last answer is still missing. That prompt then belongs to the running turn, so its note must be shown there; the prototype drops it.
- While a long goal runs and messages only join, a run gets no new tools until the goal ends or the user presses Stop. The design says so; Codex is the same.
- A goal created by a signed-in model is not proven; the stand-in chose the tool. The frames are Grok's own.
- `ACP/session/acp-agent-session.ts` gets smaller with SR-017, but the note of 2.x is not in the prototype yet; the 500-line limit needs watching.
- **Signed-in 2.x is seen only in part.** The usage answer is known. Open until the signed-in turn (DEC-016): the instructions (U-6), the token numbers (U-4) and the scale of `usedPercent` (U-3).
- **How to prove the scale.** Compare the raw `usedPercent` with the percentage in the text `grok usage` prints, not with `grok usage --json`, which may print the same raw field and would prove nothing. Don't compare the page either: it rounds the remaining part down, so 0.3 used already shows 99% left on either scale.
- `partialFailure` has one known value, `onDemandOnly`. Perhaps only the pay-as-you-go part is missing then and the plan's number is good. "Could not be read" is the safe reading; if users see it often, look at a real answer.
- **A model that is new in Grok's list.** With an expired sign-in Grok 1.x answers with its stored list first and gets xAI's a moment later (`grok-build-capability.ts`, P15/P16). The options are checked against the stored list: on 1.0.48 and 1.0.116 a model the stored list lacks is refused with "unknown model id" (`review-model-option-tools.txt`, last part). AutoByteus's own list comes from the same Grok, so I found no path on which the app offers a model Grok's stored list lacks, but I can't see the signed-in refresh. If it happens, the start fails with Grok's message and a second try works once the list is refreshed. An effort the stored list lacks would become the model's default in the same case.
- A 2.x that has to be killed (SIGKILL after 2 s) was not tested; its service has a watcher of its own. AC-021 now looks for the service too.
- Suggestion, outside the touched files: `countOpenStreams` in `agent-tools-mcp-session-streams.ts:72` is used only by a test.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-003 is reachable and served by SR-017)
- Score: overall `10.0` (9.95); category 10 `9.5` (AR-011), all others `10`
- Notes: the next recipient is `/implementation_engineer`. AR-011 is fixed in passing
