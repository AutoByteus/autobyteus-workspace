# Design Review Report — autobyteus-844 (switch the runtime and model of an app's chat)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/autobyteus-844-app-runtime-switch/requirements-doc.md` (SR-002, approved; UC-001..UC-014, REQ-001..REQ-012, AC-001..AC-015, DEC-001..DEC-008; unchanged in SR-004)
- Upstream Investigation Notes: `investigation-notes.md` (I-01..I-24)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-004)
- Reviewed Design Spec: `design-spec.md` at SR-006, branch `codex/autobyteus-844-app-runtime-switch` head `21a2826091` (SR-006 commits `b9571ded7e`, `21a2826091`; documents only), after the merge of `origin/personal` `1100d70291` (`66ca57c837`)
- Supplemental Task Artifacts Reviewed: `architecture-review-handoff.md` (round 2 section), `prototype-844.patch` (built-server test, 5/5), `follow-ups.md` (FU-001, FU-002), `product-design-request.md` (pending)
- Relevant Solution Revision IDs: SR-004 (passed in ARCH-REV-002), SR-005 (Product Team UI; no design change), SR-006 (this round)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3 (SR-006 only, as asked)
- Trigger: SR-006, DI-1 from implementation: a second app switch before the next message was refused while the first stayed pending
- Prior Review Round Reviewed: ARCH-REV-002 (Pass, 10)
- Latest Authoritative Round: ARCH-REV-003
- Current-State Evidence Basis: the code at the unchanged base `9d476b17dd` (server, both SDKs, web) and the prototype patch. The import graph of `autobyteus-server-ts/src` (2366 files, TypeScript parser, type-only imports included) is reused from ARCH-REV-001, since the base did not change. The diff `110b4635ce..fe3fe671e7` touches documents only.

## Round 3: SR-006 (the pending switch)

Scope: the design spec's "Pending switch (SR-006, DI-1)", the contract C rows `from` and `outcome`, and the walk row "UC-013 (SR-006 …)". Everything else is carried from ARCH-REV-002. SR-006 adds no file, module or import edge, so the dependency graph is unchanged.

**The cause holds against the code.**
- R-12 refuses while any switch is pending:
  - standalone: `StandaloneInPlaceRuntimeSwitch.plan`, `standalone-in-place-runtime-switch.ts` (`metadata.pendingRuntimeSwitch || …` → `already_switched`);
  - member: `memberStillOn` (`team-member-runtime-switch-committer.ts:10`, `!member.pendingRuntimeSwitch && …`).
- A header switch stays pending until the next activation, and the header path does not reopen. So UC-013 / REQ-012 ("switch at any time the agent is not working") failed on the second change. This is a Design Impact within the approved scope; no requirement changes.

**The write reuses the one existing rule.** Re-editing a pending switch needs no new code; it is already the Settings rule.
- `applyRuntimeSelection` (`run-history/domain/runtime-selection-rule.ts:50`):
  - `hand_over` keeps the pending switch's first `from` and its `switchId`;
  - `same_session` continues `pending.from`'s session and clears the pending switch (the undo).
- Both paths already use it: `buildRuntimeSwitchMetadata` via `commitRunRuntimeSwitch` (standalone) and `applySelectionToConfiguredMember` (member).
- `selectionContextFor` (`stopped-run-selection-context.ts:16`) takes the pending `from` as the reference.

I walked the four cases through `RunModelSelectionService.continuationFor` (`run-model-selection-service.ts:141-149`):

| Case | Reference and decision | Result | Matches the design |
| --- | --- | --- | --- |
| Back to Codex gpt-5.5 | reference Codex gpt-5.5, `unchanged` → `same_session` | session kept, pending cleared, no marker | Yes |
| A third model, Claude | reference runtime Codex ≠ Claude → `currentModelIdentifier: null` → `hand_over` | the pending `from` stays Codex: one marker "from Codex … to Claude" | Yes |
| Thinking only on the pending AutoByteus model | reference Codex → `hand_over` | the pending switch is kept with the new settings | Yes |
| A person's re-edit | `cause: null` | `withCause` drops an automatic cause | Yes |

**The guard keeps `from`'s protection.**
- The current launch is the new one while a switch is pending (standalone metadata; a member's `launchConfiguration`, per the doc comment on `applySelectionToConfiguredMember`).
- So "current equals `from`, pending or not" still gives a second device that shows the old launch `ALREADY_SWITCHED`.
- The card's switch after a header switch passes the failure's launch, gets `ALREADY_SWITCHED`, and its Continue goes on the new launch. That is consistent with contract C.

**The option is the right owner of the difference.**
- The in-place switch owns its guard. The two callers differ only in that guard:
  - an event-driven switch (the main product's failed-turn card, Model Routing) must not apply a stale event, so it keeps R-12;
  - the app's switch is a person's choice from the state they see, as in Settings.
- A separate entry point would duplicate `plan` and `commit`.
- The option defaults to `"refuse"`, so every existing caller keeps R-12 without change:
  - `usage-limit-switch-listener.ts`;
  - the main product's continue through `standalone-agent-run-root.ts` and `RootTeamRun.switchAgentRuntime`.
- Only the application binding passes `"re_edit"`.

**Team member path.**
- After the first header switch the member is stopped and its Team stays running.
- A second switch reaches `TeamMemberRuntimeSwitch.run`. The quiet stop of an already stopped member is immediate: `configured-agent-execution-handle.ts:285-289`, where no `agentRun` gives `completedLocalTermination`, and `flat-team-agent-execution-handle.ts:108-110`. So it does not turn into `WORKING`.
- The guard is read twice:
  - `run`'s pre-check, `memberStillOn(member, request.from)` at `team-member-runtime-switch.ts:33`, which reads the `AgentRuntimeSwitchRequest`;
  - the committer's recheck inside the tree mutation, at `team-member-runtime-switch-committer.ts:49`, which reads the `MemberSwitchExpectation`.
- The design names only "the member's switch expectation". The option must reach both checks, so it also needs a place on `AgentRuntimeSwitchRequest` (L-1). The rule itself is decided; only where it is carried is underspecified.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: new page routes and backend operations under frontend SDK contract 7; a changed shared continuation type (`AgentNoticeTarget` split, `notice: null`); a new owner sequence in the binding queue; changes in three packages and one app.
- Independent Architecture Review required: `Yes`
- Classification evidence or correction required: none. The design's user approval is `Pending`, but under the founder's rule (2026-12-08) an architecture-review Pass counts as his design approval. This is recorded in the design spec.

## Use Cases And Behavior Basis

No requirement changed in SR-004. The behavior basis from ARCH-REV-001 stands. The UC-008 row was rechecked.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Path Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 card on a failed turn | New | Pass | Pass (I-03, contract A) | Pass (DS-001) | Pass | carried from ARCH-REV-001 |
| UC-002 switch + continue from the card | New | Pass | Pass (I-07, I-20, prototype) | Pass (DS-002..DS-004) | Pass | carried |
| UC-005 / UC-013 header switch, current model shown | New | Pass | Pass | Pass (DS-002 with `exclude: null`, DS-003) | Pass | A blocked current model is not offered and nothing is preselected (stated) |
| UC-008 an app that sends through its own backend | New | Pass | Pass (I-12) | Pass: DS-005 for an app with a handler. An app with its own `send` and no `continueTurn` is not offered switching (`switchingOffered`, contract E) | Pass | AR-002 resolved |
| UC-009 Team member | New | Pass | Pass (I-20, I-22, by code read) | Pass | Pass | The end state is now in the walk and the e2e |
| UC-011 / UC-012 new SDK on old server, refused send | New | Pass | Pass | Pass | Pass | carried; the same display now also serves AR-002's case |
| Other UCs (installed apps unchanged, two devices, usage-limit reset time) | — | Pass | Pass | Pass | Pass | carried |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear | Linked | Internally Complete | Consistent | Status | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `prototype-844.patch` | Pass | Pass | Pass (agent path) | Pass | Validated 5/5 | Pass |
| `product-design-request.md` | Pass | Pass | Pending by design | Pass | Pending; draws what contract A feeds | Pass (does not change the contract) |
| `follow-ups.md` | Pass | Pass | Pass | Pass | FU-001, FU-002 | Pass |

## Task Design Health Assessment Verdict

Carried from ARCH-REV-001: Pass. The `AgentNoticeTarget` split and `notice: null` are explicit, and only `standalone-agent-run-root.ts:212` and `team-member-runtime-switch.ts:57` read `request.notice`.

## Data Contract Verdict

| Record / Message | Field Meaning / Writer / Reader | Identities, Lifecycle | Flows Walked With Example | Verdict |
| --- | --- | --- | --- | --- |
| A. version-2 read | Pass | Pass | Pass | Pass |
| B. switch-options | Pass | Pass | Pass | Pass. Rows come from `SwitchableModel`, plus `runtimeName` and `settings` |
| C. POST model | Pass | Pass | Pass | Pass |
| D. POST continue | Pass | Pass | Pass | Pass |
| E. `AgentChatConversation.continueTurn?` and `switchingOffered` | Pass | Pass | Pass | Pass. When switching is offered is now one stated rule (AR-002) |

## Persisted-Data Transition Verdict

N/A. Nothing new is stored (carried).

## Spine Inventory Verdict

| Spine | Verdict | Notes |
| --- | --- | --- |
| DS-001 read v2 | Pass | carried |
| DS-002 switch options | Pass | Redrawn: host (authorization; the run and, with `turn`, its failed launch) → model-routing `ConversationSwitchOptions.read({agentRunId, exclude})` → reading → `switchableModels(reading, exclude)` → rows + `modelSettingsView` + pick → contract B |
| DS-003 switch | Pass | carried; Team end state stated in the walk |
| DS-004 continue | Pass | carried |
| DS-005 Lead Radar | Pass | carried |

## Boundary Encapsulation Verdict

Carried from ARCH-REV-001: Pass. These owners are unchanged: the binding continuation service, the execution scope, `FailedTurnContinuation` with its claims, and the page routes behind the token hook.

## Existing Capability / Subsystem Reuse Verdict

Pass. The options service is still a justified new piece (nothing lists the options for one run). It now sits beside the pick it reuses.

## Ownership Overlap Verdict

Pass (carried). The switchable rule has one owner, the shared package. The web's local body is removed, and its labels stay in the web through `toChatModelOption`.

## Dependency Graph Verdict

Module graph: reused from ARCH-REV-001 (same base `9d476b17dd`). The kept, not extended, pairs are unchanged:
- `agent-execution` ↔ `agent-collaboration`
- `application-engine/services` ↔ `application-orchestration/services`
- `application-orchestration` ↔ `application-platform`

Planned graph is explicit: Pass. The Dependency Rules now list the options service's edges, the forbidden back edge `available-agent-runtimes → model-routing`, and the routes' and host's edge to model-routing.

| Common Dependency Break | Adds Or Extends | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | `model-routing/services/conversation-switch-options.ts` imports: <br>• `available-agent-runtimes`: existing direction, as `fallback-chooser.ts:1` <br>• `llm-management` (`modelSettingsView`): existing direction <br>• `FallbackChooser`: same module <br>• `@autobyteus/agent-presentation-contracts`: a package; model-routing already imports it in `model-router.ts:10` <br>Callers: `api/rest` → `model-routing` (existing at depth 1) and `application-orchestration/services` → `model-routing/services` have no reverse at depths 1–3. The failed launch is read by the host (`application-orchestration/services` → `agent-execution/turn-failures`: no reverse at depths 2–3; depth 1 is the existing direction). | AR-001 resolved: the options service sits with the pick it composes, above the reading | Pass |
| Edge back against a spine | No | — | — | Pass |
| Lower module on a higher one | No | `available-agent-runtimes` → `model-routing` is listed as Forbidden | — | Pass |
| Boundary bypass | No | carried | — | Pass |
| Hidden dependency | No | carried | — | Pass |
| Unused or missing edge | No | each new edge serves DS-002 | — | Pass |

## Interface Boundary Verdict

Pass (carried). There is one new interface: `ConversationSwitchOptions.read({agentRunId, exclude})`, with one subject and an explicit identity.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear | Decision Sound | Supports Spine Owners | Verdict |
| --- | --- | --- | --- | --- |
| model-routing (options for one conversation: reading + pick) | Pass | Pass | Pass | Pass (AR-001 resolved) |
| agent-presentation-contracts (shared rule and its narrow input) | Pass | Pass | Pass | Pass |
| Others | carried | carried | carried | Pass |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated | Shared File Sound | Ownership Clear | Verdict |
| --- | --- | --- | --- | --- |
| `switchableModels`, `RuntimeModelsReading`, `SwitchableModel` | Pass | Pass (`agent-presentation-contracts/src/switchable-models.ts`) | Pass | Pass |

## Shared Structure Tightness Verdict

| Shared Structure | One Meaning per Field | Redundancy Removed | Overlapping Representation Controlled | Verdict |
| --- | --- | --- | --- | --- |
| `RuntimeModelsReading` | Pass: only the fields the rule reads | Pass | Pass. A structural input, not a third report. I checked both producers against it at the base: <br>• server `available-agent-runtimes-report.ts:15-70`: `runtime`, `models` or `providers[].provider/models`, model `id`/`name`/`blocked?`, the unknown pool as `` `unknown: ${string}` `` <br>• web `types/availableAgentRuntimes.ts:23-58`: the same fields <br>Both satisfy it, and type tests on each side guard it. | Pass (AR-003 resolved) |
| `SwitchableModel` | Pass | Pass (no labels, no settings) | Pass. The web maps it to `ChatModelOption`; the server maps it to contract B | Pass |
| `exclude: ... \| null` | Pass | Pass | Pass. The header case is stated | Pass |

The provider pool's own `blocked?: string` is not read by the rule. Its models carry the same block (`available-agent-runtimes-report.ts:44`), so the rule behaves as `nodeReadingCatalog.ts:29` does today.

## File Responsibility Mapping Verdict

Pass. `model-routing/services/conversation-switch-options.ts` has one responsibility. The `nodeReadingCatalog.ts` row names the import, the mapping and the type test.

## Subsystem / Folder / File Placement Verdict

Pass. The one new server file is in `model-routing/services/`.

## Removal / Decommission Completeness Verdict

Pass (carried). The web's local `switchableModels` body is removed, and the rule's replacement is stated.

## Legacy / Backward-Compatibility Verdict

Pass (carried). v1 is frozen for installed apps, an application-contract exception to DESIGN.md rule 9. A new SDK on an old server shows no switching UI.

## Change / Refactor Safety Verdict

Pass (carried).

## Example Adequacy Verdict

Pass. The shared rule's signature is now given as code.

## Design Walk Verdict

`Pass`. I repeated the walk for the changed rows.

- **UC-008, app with its own `send` and no `continueTurn` (MP-001):**
  - `switchingOffered` is false, so the card stays on "Try again", which goes through the app's own `send`, and the header has no switch.
  - No page-route continue bypasses the app's backend, so REQ-006 holds.
- **UC-008, app with `continueTurn`:** it goes through DS-005.
- **Default `send` app:** the default does C, then reopen and connect, then D.
- **Old server:** with no v2, nothing is offered.
- **UC-013 header on a Team conversation:** the Team is restored if it had ended, the member is switched, and the Team stays running until the normal idle path. The agent binding is left TERMINATED. The e2e asserts both end states.
- **DS-002:** each edge is used by a step and none closes a cycle.

The two-call guarantees from ARCH-REV-001 are unchanged.

## Material Premise Validation

### MP-001 — an app that sends through its own backend runs the new SDK without a `continueTurn` handler

Recorded in ARCH-REV-001 as `Reachable`. The design now handles it: switching is not offered, so the user keeps today's failure display (contract E, "When the panel offers switching"). No new machinery depends on an unsupported premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

### L-1 — the carrier of the pending-switch option on the Team path is named for only one of its two checks

- Type: Design Impact (wording)
- Severity: `Low`, category 7 (Interface Boundaries)
- Protects: UC-013 / REQ-012 on a Team conversation (UC-009)
- Scope status: `Within Approved Scope`. It changes approved behavior: `No`.
- Problem: the design puts the option on "`InPlaceRuntimeSwitchInput` and the member's switch expectation". The member path reads R-12 twice: in `TeamMemberRuntimeSwitch.run`, from `AgentRuntimeSwitchRequest.from` (`team-member-runtime-switch.ts:33`), and in the committer, from `MemberSwitchExpectation` (`team-member-runtime-switch-committer.ts:49`). If only the expectation carries it, the pre-check still refuses.
- Required update (in passing, during implementation):
  - carry the option on `AgentRuntimeSwitchRequest` (default `"refuse"`; already modified for `notice: null`) into `MemberSwitchExpectation`;
  - let `memberStillOn` take it, so both checks apply the same guard;
  - cover it with the Team row of the SR-006 tests.
- Recipient: implementation engineer (fix in passing); no design round needed.

AR-001, AR-002 and AR-003 stay resolved (ARCH-REV-002).

## Review Scorecard

| # | Category | Verdicts | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | Pass | 10 | — |
| 2 | Data Contract And Persisted Data | Pass; persisted N/A | 10 | — |
| 3 | Data-Flow Spines | Pass | 10 | — |
| 4 | Boundary Encapsulation | Pass (carried from ARCH-REV-001) | 10 | — |
| 5 | Ownership Overlap And Reuse | Pass | 10 | — |
| 6 | Dependency Graph | Pass (AR-001 resolved) | 10 | — |
| 7 | Interface Boundaries | Pass, with one Low | 9.5 | L-1 |
| 8 | Shared Structures | Pass (AR-003 resolved) | 10 | — |
| 9 | Owner-To-File Mapping | Pass | 10 | — |
| 10 | Removal And Legacy | Pass (carried) | 10 | — |
| 11 | Design Walk | Pass (AR-002 resolved) | 10 | — |

Overall: 10.0/10 (9.95 average: ten categories at 10, category 7 at 9.5). Every category is at least 9.5.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

These are notes for implementation, not findings:
- **`resetsAt` cost.** It is measured in the built-server e2e; the fallback is `null` on the page, with the reset time shown in the picker. The Risks section states this twice in consecutive bullets with the same meaning; this is only wording.
- **Team path proved by code read only.** The planned built-server e2e for the Team, with the member switch without a notice and both end states, is where it is proved.
- **771 unmerged.** The options service is the only caller of the pick, and it sits beside it in `model-routing`.
- **A header switch on a prepared run that never started** (SR-006 walk, outside its change). With `startedAt` null, the in-place switch validates with `no_session`. Then `continuationFor` answers `same_session`, and `applyRuntimeSelection` throws when the runtime differs. This is today's behavior of the shared switch, reachable only if an app conversation shows a model before its first turn. Implementation should test the header switch before the first message and, if it is reachable, answer `REFUSED` rather than an error.
- **A second switch on a stopped Team member** passes through `completedLocalTermination(() => dispose())`. The e2e should assert that the member's events still reach the app's conversation after the second switch and the next message.
- **Kept mutual pairs** (not extended): `agent-execution` ↔ `agent-collaboration`, `application-engine/services` ↔ `application-orchestration/services`, and `application-orchestration` ↔ `application-platform`. They existed before this ticket. `model-routing` ↔ `agent-execution` (depth 1, `model-routing-binding.ts` ↔ `process-run-supervisor.ts`) also existed before; the options service adds no edge to `agent-execution`, because the host passes the failed launch in.
- **The Product Team's drawing** of the card, picker and header is still pending. It draws what contract A feeds and does not change the owners.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0 (9.95); category 7 = 9.5 (L-1, Low, fixed in passing).
- Notes: SR-006 is sound. The app's switch re-edits a pending switch through the existing Settings rule, guarded by the current launch equal to `from`, with an option on the in-place switch that defaults to `"refuse"`, so the main product's card and Model Routing keep R-12. Earlier: SR-004 resolves AR-001 (options service moved to `model-routing/services`, no new cycle), AR-002 (`switchingOffered`: version 2 and (no custom `send` or `continueTurn`)) and AR-003 (`switchableModels(reading: RuntimeModelsReading, exclude | null): SwitchableModel[]`, owned by the shared package; both report types satisfy it). The ARCH-REV-001 verdicts on the data contract, the two-call sequence, compatibility for installed apps and the notice split are unchanged.
