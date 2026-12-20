# Design Review Report

Scope: the second part of autobyteus-882, agent runs on Grok 2.x. Path short names are the design's: `ACP/`, `GROK/`, `MCP/`, `RM/`
under `autobyteus-server-ts/src/`.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-008)
- Upstream Investigation Notes: `investigation-notes.md`, sections Grok 2.x Agent Runs, The Official SDK
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-009), commit `77a4ee2d10`
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md`, `probes/grok-2-agent-runs/`, `evidence/grok-2-agent-runs/`, Case 61 in `docs/design-cases.md`
- Relevant Solution Revision IDs: SR-006 to SR-009
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-009 answers ARCH-REV-001; Grok stays on ACP (DEC-014)
- Prior Review Round Reviewed: 1 (Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: the code at `77a4ee2d10` (0 commits behind `origin/personal`, documents only since round 1); the recorded
  evidence; and my own runs of the real Grok 1.0.41, 1.0.48, 1.0.116 and 2.0.25 in a throwaway home under `env -i` with a local stand-in
  model, no account. Round 1: `evidence/grok-2-agent-runs/review-two-runs-2x.txt`, `review-restored-model.txt`. Round 2:
  `review-model-option-tools.txt`, `review-effort-after-model-change.txt`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: every Grok run starts through the changed step, on 1.x too; the layer is shared with DeepSeek Harness; the tool server gets a new port
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's user approval is `Not required`

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. The approved behavior is clear; one case inside UC-015/016 is not carried by the design (AR-006)
- Approved requirements / intended behavior understood: agents run on Grok 2.x as on 1.x; a start counts only when our own tool server answered the tool list; tokens counted once; model and effort apply to new and restored runs, also after the user changed the model of a stopped run; Grok older than 1.0.48 is shown as too old; real Groks run in tests before the merge
- Relevant existing behavior and evidence confirmed: yes, at the cited lines
- Scope guardrail confirmed: yes. Out of scope: nodes that install Grok themselves (FU-001), the compaction label (FU-003), the price step (FU-004), the vendor's SDK (FU-005)
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none in the behavior. U-3 (the plan's usage answer) is with the user, DEC-013
- Use cases missing from the design: a stopped run whose model was changed and which names no effort (AR-006). All others are there
- Statements about existing code the design relies on, opened at their lines: hold, among them "only Grok read them" (`model` and `reasoningEffort` of the launch request) and every "None" in the table of token usage readers. One statement about Grok does not: "no effort is set; the model's own default applies" (AR-006)

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-013, 014 | New | Pass | Pass | Pass | Confirmed | - |
| UC-015, 016 | Changed, New | Fail | Pass | Pass | Needs Correction | AR-006 |
| UC-017 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-018 | New | Pass | Pass | Pass (unchanged code) | Confirmed | - |
| UC-019 | Changed | Pass | Pass, signed-in numbers open (U-4) | Pass: DS-003 now reaches Settings and the Token Meter | Confirmed | - |
| UC-020 | Changed | Pass | Pass, plan answer open (U-3) | Pass | Confirmed | - |
| UC-021 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-022, 023 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-024 | New | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/grok-2-agent-runs/` | Pass | Pass | Pass | Pass | Pass | - |
| `evidence/grok-2-agent-runs/` | Pass | Pass | Pass | Pass. `session-options.txt` itself shows the kept effort of AR-006 (1.0.116, second block) | Pass | - |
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
| `AcpConfigOptionValue.onlyIfOffered`, Grok's model and effort options | Pass | Pass | Fail: no case for a run that names no effort | Fail: 1.x and 2.x keep the earlier effort | Pass | Fail (AR-006) |
| `hasCallUsage` and the choice call or turn | Pass | Pass | Pass | Pass for zeros; real numbers are compared in the first signed-in run | Pass | Pass |
| `isUncountedCallsTurn` and the readers' table | Pass | Pass | Pass, for both kinds of run | Pass | Pass | Pass |
| Grok turn record | Pass | Pass | Pass | Pass | Pass | Pass |
| Usage limits answer | Pass | Pass | Pass | Plan answer open, not guessed | Pass | Pass |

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

**The reopen (DS-001), checked with a real 2.x.** 2.x starts a background service, which the design mentions only for its start time. If it
outlived the process, "the old process is gone before the new promise is taken" would be false. It does not: each Grok process has its
own service, with its own environment and key; it ends with the process (SIGTERM), its tool server stream closes, it reads nothing
afterwards, and a reopen reads the list again. Two runs side by side keep their own pass and switches.

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Is Clear? | Internals Stay Internal? | Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Agent Tools MCP session authority | Pass | Pass | Pass | Pass | The launcher sees only the port; the read owner stays inside `MCP/` |
| `AcpAgentSession` | Pass | Pass | Pass | Pass | - |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Area Was Checked? | Decision Is Sound? | New Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Who has read the list | Pass | Pass | Pass | Pass | Streams hold open responses; a different fact |
| Setting a session option | Pass | Pass | N/A | Pass | One optional field; DeepSeek Harness unchanged |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The agent has its tools | `grok-build-mcp-readiness.ts:4` → tool server | One owner | Pass | - |
| The model and the effort | `--model`, `--reasoning-effort` (`grok-build-launch-profile.ts:128-129`) and the session options | One owner: the session options | Pass. DeepSeek Harness's `runLaunch` reads neither field | - |
| "Is there any usage?" | `TokenUsageAnalyticsView.vue:28` and `token-usage-analytics-aggregation-policy.ts:20` | One owner: the server's `NO_USAGE` | Pass. The page's query already reads `selectedCostQuality` | - |
| Turn tokens | Per call, turn total | Never both in a session | Pass | - |

## Dependency Graph Verdict

Module graph of the current code: `node scripts/module-cycles/check.mjs` in a throwaway clone, with all imports SR-009 plans, also the new value
import of `isUncountedCallsTurn` in `token-usage/projections`: 0 new reciprocal folder pairs, exit 0. The checker asks for a disposition of
one new edge inside the existing group of 410 files: `acp-session-launcher.ts -> agent-tool-mcp-session-authority.ts`, type only. The launcher's
own factory already has that edge, so the direction is the existing one. Accepted.

The planned graph is explicit: Pass.

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Checker | - | Pass |
| An edge pointing back against a spine | No | The dispatcher tells its own neighbour | - | Pass |
| A lower-level module depending on a feature | No | No Grok name in `ACP/` or `MCP/` | - | Pass |
| A boundary bypass | No | Port only | - | Pass |
| A hidden dependency | No | Composed in `agent-tools-mcp-host.ts`, passed by constructor | - | Pass |
| An unused or missing edge | No | - | - | Pass |

Each claim in the design about imports: Pass

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `nextToolListRead(runId)` | Pass | Pass | Pass | Low | Pass |
| `AcpConfigOptionValue`, `AcpRunLaunchRequest` | Pass | Pass | Pass | Low | Pass |
| `AcpAgentSessionProfile` changes | Pass | Pass | Pass | Low | Pass |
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
| All modified files listed | Pass | Pass | N/A | Pass | Room to watch: `tokenUsageMeterStore.ts` has 496 lines |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New read owner, renamed usage file, new suite | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item / Area | Piece Is Named? | Replacement Is Clear? | Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `server_status` reading and all its types | Pass | Pass | Pass | Pass | No other user of `ACP_MCP_SERVER_UNAVAILABLE`. On 1.x an early answer becomes the 15 s failure; UC-017 allows it |
| `--model`, `--reasoning-effort`, the two request fields, the help check | Pass | Pass | Pass, but for two tests | Pass | AR-007 (wording) |
| Grok 1.0.41 to 1.0.47 | Pass | Pass | Pass | Pass | DEC-015; the row's text comes from the same constant |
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

Pass, except for the walk carried by AR-006, scored in its own category. Walked with the code in round 1: create, restore, reopen, a failed
reopen and its retry, a run ended while waiting, an unreachable tool server, an empty tool list, a relayed node, a stopped `/compact` as first
turn after a restore, and DeepSeek Harness.

Round 2, on real 1.0.48, 1.0.116 and 2.0.25, new and restored, after model and effort were set as options: the model request names
both, holds the instructions once, our tool is called and answers, and a shell command runs without a question. So the model change
touches neither our tools nor the approval setting. With the tool list read before the options are set (1.0.116, 2.0.25) or after (1.0.48, new
session), the tools work the same. Also walked: token usage up to Settings and the Token Meter for a run with only 2.x turns and one
moved from 1.x; a model Grok does not offer (its message reaches the user on create, restore and reopen).

## Material Premise Validation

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

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| U-3, the plan's usage answer | AC-025 | DEC-013, asked by the Solution Designer | Open; the design handles it without guessing |

## Review Decision

`Fail`. All five findings of round 1 are resolved, and the decision for ACP with both session options is sound. One case of the new model and effort
rule is wrong: a run that names no effort (AR-006).

## Prior Findings

| Finding | Status | Verified In |
| --- | --- | --- |
| AR-001 | Resolved | Design, "What the readers do with a turn record", against every reader of the count, the latest fields and the prompt in server and app |
| AR-002 | Resolved | `configSelection` sends the model, then the effort; tried on three real versions. Minimum 1.0.48. The missing effort case is AR-006 |
| AR-003 | Resolved by option (b) | Design Rules and Testing; requirements, DEC-013 and Boundaries; notes U-4 |
| AR-004 | Resolved | Removal plan and file mapping; the help check asks for `stdio` and `--no-leader` |
| AR-005 | Resolved | REQ-010 and AC-021 agree with the design |

## Findings

### AR-006 — `High`, Design Impact, category 2: after a model change, Grok runs with the old model's effort

- Protects: REQ-017, AC-031, UC-015, UC-016. Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: the design decides what happens when the run names an effort. It does not decide what happens when the run names none, and that is the normal case after a model change. The run editor saves a new model with `llmConfig: null`, which means "the target with its own defaults" (`ExistingRunConfigEditor.vue:486-488`, copies `:393`; the phone does the same, `MobileRuntimeModelRows.vue:132`), and the page then shows the new model's default effort as chosen. The design sends only the model. Grok keeps the effort of the earlier model in its session:

| The stopped run had | New model | The app shows | What Grok asks the model for |
| --- | --- | --- | --- |
| `low` | offers `low`, default `high` | High | `low`, on 1.0.48, 1.0.116 and 2.0.25 |
| `medium` | offers only `low`, `high` | High | `medium` on 1.0.48 and 1.0.116, a level that model does not offer; `high` on 2.0.25 |

  It stays so on every later restore. The same happens on 1.x when the run names an effort the new model does not offer: `onlyIfOffered` skips it, and the old one stays. So the table's row "No effort is set; the model's own default applies" is not true, though marked as proven
- Evidence: `review-effort-after-model-change.txt`; also `session-options.txt`, 1.0.116, second block: after `set model grok-4.7` the current value is `medium`, the offered ones are `low|high`. What the real xAI service answers to a level the model does not offer is not known; a refused request would stop every turn of that run
- Required update: decide the effort for every restored or changed run, not only for one that names an offered value. The direct answer: when the run names no effort, or one the model does not offer, Grok's profile sends the model's own default. Grok names it in the answer of every open, new and restored, on all three versions: `models.availableModels[]._meta.reasoningEfforts[]`, `default: true`, the field AutoByteus's catalog already reads (`grok-build-launch-profile.ts`, `buildReasoningSchema`). `configSelection` gets only `configOptions` today, so say how the profile gets that answer; with a known default `onlyIfOffered` may not be needed. A model without efforts gets none, which is right on all three. Say whether a new session that names no effort is left alone. Order stays: the launcher calls, the session sends the model first, then the effort
- I tried that answer: on all three versions, setting the default after the model gives `high` in the request. Round 1's AR-002 asked for the model option without this case; that gap is also mine
- Add to AC-031's tests: a run with another effort than the default, stopped, the model changed and the effort left alone; once for a model that offers the old effort and once for one that does not. The request names the new model's default
- Proportionate: one value from a hook this design already changes
- Recommended recipient: Solution Designer

### AR-007 — `Low`, Design Impact, category 10: two things in the tests that still rest on the removed arguments

- Protects: REQ-017, REQ-015. Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: two E2E tests find Grok's agent runs, or their model, by `--model` in the fake's arguments: `delegated-launch-config-defaults.e2e.test.ts:169-173` and `model-routing-delegation.e2e.test.ts:117-119`. And the replaying fake (`fake-acp-agent.mjs`) answers only recorded requests, so it never answers `session/set_config_option`, which every Grok run now sends. Derived consumers and "The fakes" name neither
- Required update: name both. The tests can read the model from the recorded `session/set_config_option`
- Recommended recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 7 | AR-006 |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 9.5 | AR-007 |
| 11 | `Design Walk` | 10 | - |

- Pass bar: `9.5` in every applicable category. Overall: `9.7`

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- **Signed-in 2.x is unseen** (U-3, U-4, U-6): the limits answer, the per-call numbers, and whether it takes an agent's instructions. DEC-013's check before the merge shows all three. Without it, the release smoke check is the first signed-in run.
- **A model that is new in Grok's list.** With an expired sign-in Grok 1.x answers with its stored list first and gets xAI's a moment later (`grok-build-capability.ts`, P15/P16). The options are checked against the stored list: on 1.0.48 and 1.0.116 a model the stored list lacks is refused with "unknown model id" (`review-model-option-tools.txt`, last part). AutoByteus's own list comes from the same Grok, so I found no path on which the app offers a model Grok's stored list lacks, but I can't see the signed-in refresh. If it happens, the start fails with Grok's message and a second try works once the list is refreshed.
- A 2.x that has to be killed (SIGKILL after 2 s) was not tested; its service has a watcher of its own. AC-021 now looks for the service too.
- Suggestion, outside the touched files: `countOpenStreams` in `agent-tools-mcp-session-streams.ts:72` is used only by a test.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`. AR-006 rests on a user action the app offers, not on an assumed case
- Score: overall `9.7`; category 2 `7` (AR-006), 10 `9.5` (AR-007)
- Notes: the questions of the handoff: the session options are the right way for the model and the effort, tools and approval survive them; the readers' table is complete; option (b) closes AR-003
