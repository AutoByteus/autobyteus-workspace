# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-015; DEC-020; DEC-021 (B), decided by the Solution Designer on the user's direction of 2026-12-11)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md` (rows "Failure record in raw traces (SR-009)", "Tail read cost (SR-009)")
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-015, commit `afc5a3a450`; "SR-015 revision" adds to SR-014; SR-014 as amended, commits `2f2abb80cd`, `9b8014300f`; "SR-014 answers to ARCH-REV-011" wins over the SR-014 text, "SR-014 revision" wins over DS-007's delivery, "SR-013 revision" over the Org carrier rows at `:558` and `:654`, "SR-012 revision" over the earlier Dependency Rules, "SR-011 revision" over SR-010, "SR-010 revision" over SR-009's "Derived facts", SR-009 over the earlier sections)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review-sr-015.md`; `code-review-report.md` CRR-007 (CR-010 Design Impact, CR-011 Local Fix); requirements-doc.md DEC-021; `tickets/done/usage-limit-fallback-646/requirements-doc.md` DEC-003; `handoff-architecture-review-sr-014.md`; `code-review-report.md` CRR-004 (CR-008 Design Impact); `follow-ups.md` FU-008; `handoff-architecture-review-sr-013.md`; `code-review-report.md` CRR-003 (CR-006 Local Fix, CR-007 Design Impact, from API-REV-001); `docs/design-cases.md` Case 47; `handoff-architecture-review-sr-012.md`; `code-review-report.md` (CRR-001: CR-002 Design Impact; CR-001, CR-003..CR-005 Local Fixes); `evidence/code-review/CRR-001-module-graph*`; `handoff-architecture-review-sr-011.md`, `handoff-architecture-review-sr-010.md`, `handoff-architecture-review-sr-009.md`; Product UI/UX spec (Approved, `0ac618ab`; unaffected); probes (PRB-001 frame order)
- Relevant Solution Revision IDs: SR-001..SR-015
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-013`
- Current Review Round: `13`
- Trigger: SR-015, answer to CRR-007 (CR-010 Design Impact, CR-011 Local Fix) and DEC-021 (B)
- Prior Review Round Reviewed: 12 (`ARCH-REV-012`, Pass on SR-014 as amended)
- Latest Authoritative Round: 13
- Current-State Evidence Basis: branch at `23077c41a4` (merged base `5fb7eccc55`). Opened: `agent-turn-failures.ts`, `lifecycle-status-event-transformer.ts`, `runtime-memory-event-accumulator.ts`, `external-runtime-memory-writer.ts`, `run-memory-file-store.ts` (append, rotate for switch, prune), `standalone-agent-run-lifecycle-service.ts:299-330`, `configured-agent-switch-attempt.ts`, `late-usage-limit-classification.ts` with its three runtimes, `memory-ingest-input-processor.ts:62-103`, the current `turn-failure-records.ts` fold, `historical-replay-event-identity.ts`, PRB-001's frame order. Module edges between `agent-memory`, `agent-execution` and `agent-execution/turn-failures` listed by import.
- Round 13 evidence (head `afc5a3a450`):
  - **The switch path:**
    - `standalone-in-place-runtime-switch.ts:85-102` (`plan()` reads `getCatalogRow`; no row means "the run's record was not found");
    - `agent-run-history-catalog-service.ts:155-162` (`recordPreparedUnit` writes no row) and `:201-219` (`commitRunRuntimeSwitch` derives `cataloged` and `archived` from the row);
    - `agent-run-runtime-switch-commit.ts` (`not_found` when not cataloged; the commit writes metadata only).
  - **Org catalog:** `agent-org-run-history-catalog-service.ts:42-66` (its `getCatalogRow` reads `CollaborationRunHistoryCatalogCore`, whose row state is shared per memory folder, `collaboration-run-history-catalog-core.ts:34-62`).
  - **Construction:** `process-run-supervisor.ts:204` (the agent catalog), `:273` (the Org manager), `:288-296` (the lifecycle gets the supervisor's agent catalog), `:339` (the Org catalog).
  - **Model Routing:**
    - `run-events-composition.ts:128-145`: `describeRun` reads the live run, with no catalog or top-level filter, then `LiveAgentRoots` → `liveAgentRootOf`;
    - `usage-limit-fallback-646` DEC-003 is "(a) every run (started by a person, delegated, Team members)".
  - **Web:**
    - `RunListRow.vue:36-39,183` (the Org dot is liveness only; the Org run is held);
    - `workspaceTeamAggregateStatus.ts:38-40` (`displayedTeamStatus`);
    - `workspaceHistoryTeamBranchStatus.ts:41-46` (`teamRunStatus` normalizes `initializing`);
    - `mobileRunListRows.ts:112-131` (the phone's Org row is `Running`/`Offline`);
    - `useMobileRunTree.ts:53-67` (only shown trees are held).
  - **The feed's `RunState`:** `run-status-service.ts:157-166` (the Org `status` is the fold over its agents; `lastTurnFailed` comes from offline agents).
- Round 12 evidence:
  - `agent-run-metadata-types.ts:11` (`memoryDir` is a required stored field).
  - `standalone-agent-run-lifecycle-service.ts:513` (the run is activated with `memoryDir: metadata.memoryDir`, so the binder's stored folder is the folder the run writes).
  - `agent-memory-location-service.ts:47-53` (`getStandaloneLocation` prefers the stored folder).
  - `standalone-agent-run-root-manager.ts:369` (`load` sets `rootLaunchConfiguration` from the metadata).
  - `standalone-agent-run-root.ts:193-217` (the switch skips the quiet stop with no live agent, commits, sets the inherited launch and posts through `postAgentUserMessage`, which readies the agent).
  - Depth-2 AST graph of the unchanged code (`df346b0706`, 114 pairs): every named direction already exists, except `services/agent-streaming → agent-org-execution/container` (the `OrgUnitRoot` type). That edge has no reverse import. Both modules are already in one strongly connected component through `agent-org-execution/services` (`streaming → org/services → org/container` and `org/container → org/services → streaming`), so the edge adds no pair and no new cycle membership.
- Round 11 evidence (implementation at `859062b7a7`; docs at `df346b0706`):
  - `compositions/live-agent-root-of.ts` (the per-kind post and switch).
  - `failed-turn-continuation.ts:37-94` (claims, then `roots.postNotice` / `roots.switchAgentRuntime`).
  - `live-agent-roots.ts:7` (`NoticePostOutcome` is defined there).
  - `failed-turn-continuation-composition.ts` (`orgMemberMemoryDir` through the location service).
  - `continue-turn-command.ts:32-38`.
  - The standalone message path: `agent-run-command-coordinator.ts:67,143` → `standalone-agent-run-root-manager.ts:173-187` (`inputRefusal`, `resolveRoot`, `root.postAgentUserMessage`). `resolveRootAndEnsureAgent` is at `:189-196` and returns `{ run, metadata }`; it is used only by `restoreAgentRun` and the Continue.
  - `standalone-agent-run-root.ts:153,177,184` (`agentRunId`, `activeAgentRun()`, `ensureAgentReady`; no memory directory accessor).
  - `root-team-run.ts:505` (`memberMemoryDirOf`, which works for a member that has not started).
  - `agent-team-stream-handler.ts:141,170-190,253-305` (the three restore copies; `memberCommand` takes `post_message` only from `postToMember`).
  - `agent-org-stream-handler.ts:241-258`.
  - `live-agent-org-container.ts:84-112,159-176`.
  - `compose-agent-org-containers.ts:62-65` (`roots.agent(id, true)` → `standaloneRoots().resolveRoot`).
  - A depth-2 AST graph of head `df346b0706`: 114 two-way pairs. `compositions → services/agent-streaming` exists (4 value imports and 1 type import); the reverse has none.
- Round 10 evidence (head `29149ba145`; product source `ab42c4f080`): `run-own-agents-reader.ts:68-117,124-144` (`partsOf` lists no agent for `agent_org`; `containerTreeOf` lists agent units and each Team unit's members, current then leaving); `collaboration-composition.ts:327-341` (`ownFiles` is built before `RunStatusService`; the feed's `agentsOf` reads `memoryLocations.listRootAgentMemoryDirs` and `tree.agentsOf`); `agent-memory-location-service.ts:69-75` (agent → its standalone folder; `agent_team` → the Team run's stored tree); `agent-org-unit-runs.ts:38-61` (an agent unit is an ordinary prepared agent run, a Team unit an ordinary root Team run, both with `containedIn`); `compose-agent-org-containers.ts:57-61` (the Org view puts unit memory in the same places); `run-status-service.ts:227-269` (offline answers from `agentsOf` first, then the live statuses; `memoryDirs` kept for `allOffline`; `not_found` only when nothing is listed and nothing is registered); `agent-org-agent-statuses.ts:21-25` and `org-view-composition.ts:144-151` (the live feed reports the live units' agents); `agent-org-stream-handler.ts:241-256` and `live-agent-org-container.ts:84-97` (CR-006).
- Round 9 evidence: a simulation of SR-012 on the implementation head `a10128e8e6`. The domain import was removed from `agent-run.ts`; `failed-turn-continuation.ts` was moved to `agent-collaboration/execution/services/` with its six importers re-pointed. The code reviewer's AST graph (`CRR-001-module-graph.cjs`, depth 2) was run for base `5fb7eccc55`, head and the simulation. Also read: `agent-turn-lifecycle-state.ts:53,307-326,364-368` (open failure set by `declareTurnFailure`/`restoreOpenTurnFailure`, cleared at a new turn); `agent-run.ts:213,511` (today's `turnFailedOf` calls).
- Round 8 evidence: `run-memory-file-store.ts:182-188` (archive list and segment path), `:250-261` (`readLastActiveRawTraceId` over `readLastJsonlRecord`; `scanActiveRawTraces` over `scanJsonlRecordsFromStart`, the pattern the two new store methods follow); SR-010's withdrawn reader marked in place (design-spec.md:950).
- Round 7 evidence: `run-memory-file-store.ts:182-190` (the two named archive methods exist and are public); `autobyteus-ts/src/memory/store/jsonl-log-file.ts` (`scanJsonlRecordsFromStart`, `readLastJsonlRecord`, private `splitLines`/`parseCompleteRecord`); `usage-limit-switch-listener.ts:138` (R-18 notice has no turn id); the sender list in `system-task-notification-senders.ts`.
- Review scope: SR-009 changes only where the failure is kept and how "open", "closed" and "continued" are read. Everything else of SR-008 (passed in ARCH-REV-005) is unchanged and was not reopened.

## Round 13 Summary

SR-015 answers the code review's CR-010 and CR-011, and DEC-021 (B).

**CR-010: one owner for "this run exists and is not archived".**
- Verified in code: an Org agent unit has no agent-catalog row (`recordPreparedUnit`). The in-place switch's `plan()` and its commit both treat no row as "not found". So every in-place switch of an agent unit is refused: Continue's "Switch and continue" and Model Routing's switch alike.
- `standingOf(runId)` on the agent catalog gives one answer:
  - a run with its own row: that row;
  - a run without one whose metadata has `containedIn`: its Org's catalog row;
  - otherwise `absent`.
  It is right on ownership: a unit is listed, archived and deleted with its Org, so the Org's row is the unit's standing. `plan()` and the commit read the same answer.
- The Settings updater keeps its own check, and its plan never reaches the commit for a unit, so nothing changes there.
- The new dependency lies within `run-history/services` (the agent catalog takes the Org catalog), so there is no new module edge.
- **Scope:** Model Routing reaching Org agent units. 646 DEC-003 chose "(a) every run (started by a person, delegated, Team members)". An Org's agent unit is a run, so "every run" covers it; the design's paraphrase names Orgs, but the decided option is "every run". Model Routing's trigger has no top-level filter (`describeRun` reads the live run). The refusal was a defect inside the approved scope, not a new policy.
- **The table of contained-unit sources** along the Continue, Switch and Status paths matches what I traced over rounds 10–13. I found no other top-level-only record on these paths. `restart-resume-composition` and the token-usage capturer also read agent rows, but neither is on these paths.

**CR-011** (Local Fix): the phone holds tree state only for shown trees (`useMobileRunTree.ts:59-67`). Holding each shown top-level entry's run, as the desktop does per row (`RunListRow.vue:183`), is the proportionate fix.

**DEC-021 (B)** is recorded as decided by the Solution Designer under the user's explicit hand-over (requirements-doc.md:212). I do not reopen it. The rule reuses the Team rule over the Org's feed `RunState`:
- The server already folds a live Org's units (`status`) and sets `lastTurnFailed` for offline units, including a stopped Org's units from SR-013.
- The desktop already holds the Org run. The phone will, by CR-011.
- The Org row's status must normalize `initializing` to `Running` before `displayedTeamStatus`, as `teamRunStatus` does.

I walked all nine rows of the SR-015 walk, and they hold. No finding.

### Round 12 summary (kept for context)

The SR-014 amendment resolves both findings and takes all three residuals.

- **AR-017 (a):** the binder takes an `agent` root's folder from its stored location, `getStandaloneLocation({ agentRunId, storedMemoryDir: metadata.memoryDir })`. That is the same `metadata.memoryDir` the run is activated with (`standalone-agent-run-lifecycle-service.ts:513`), so it names the folder the traces are written to, and it holds before the agent is ready. The Org agent unit's walk row now holds without readying the agent.
- **AR-017 (b):** Continue on the agent stream takes the message path's own steps, `inputRefusal` then `resolveRoot`, and no longer readies the agent or sets the launch first. I checked the three reasons in code:
  - the post readies the agent in the gate;
  - `load` builds the root with the stored launch;
  - `switchAgentRuntime` skips the quiet stop when no agent is live, then commits, sets the inherited launch and posts.
  So Continue now matches a message step for step: the drift CR-008 names is gone for this kind too.
- **AR-018:** the composition injects three binders (`standaloneInputTarget`, `teamInputTarget`, `unitInputTarget`) over one `agentInputTargetOf`. `services/agent-streaming` imports nothing from `compositions`. On the graph:
  - Every direction named already exists, except the `OrgUnitRoot` type edge `services/agent-streaming → agent-org-execution/container`.
  - That edge has no reverse import, and both modules already share a strongly connected component through `agent-org-execution/services`. So it adds no pair and no cycle membership; the existing cycle is FU-005's.
  - The design's "inside the pre-existing pair" holds at depth 1. At depth 2 it is a new edge within an existing component, which is the same conclusion.
- **Residuals taken:**
  - `NoticePostOutcome` moves to the domain file beside `AgentRuntimeSwitchOutcome`;
  - `admitForInput` runs once per input, and `memberCommand`'s post takes the admitted root;
  - `unitRootOf` returns `OrgUnitRoot { kind, root }`, which matches `ResolvedRoot`, so the translation stays one.

No finding remains. CR-008 is resolved in design, and CR-006 by construction. Ready for the implementation round. The implementation at `859062b7a7` replaces `restoreUnitRootOf`.

### Round 11 summary (kept for context)

SR-014 has the right cause and the right rule:
- **Cause:** Continue restored through one owner and delivered through another, `LiveAgentRoots`, Model Routing's lookup of live runs.
- **Rule:** admit and restore on the message path's owner for each root kind; deliver through the root that the restore returned; keep `LiveAgentRoots` for Model Routing only.

Most of the section holds against the code:
- **Team:** the three restore copies do drift as described. `memberCommand`'s `post_message` branch is reached only from `postToMember`, which already makes the two restore refusals. So one `admitForInput` with all four steps changes no answer.
- **Org:** `unitRootOf(…, { restore })` gives one owner for "which unit root holds this agent". The notice post through `commandAgentUnit` is the same `postAgentUserMessage` that `liveAgentRootOf` uses.
- **Model Routing:** unchanged.
- **FU-008:** CR-007's census question is answered with reasons, and deferring it is proportionate.

Two gaps remain. Both are in what this revision itself specifies, and each is the same kind of drift CR-008 is about.

1. **AR-017** (Medium, category 11): the `agent` root kind's binding names no memory directory that exists for an agent that has not started, and the standalone row names no root.
   - `StandaloneAgentRunRoot` has no memory directory accessor. "The memory directory is its run's" can only mean `activeAgentRun()?.config.memoryDir`, and that is null until the agent is ready.
   - An Org agent unit is restored by `roots.agent(id, true)` → `resolveRoot`, which does not ready the agent. SR-014 removes the `orgMemberMemoryDir` locator that answers this today. So the walk row "Stopped Org, agent unit → accepted" returns `not_continuable`: CR-006's scenario again, by CR-001's mechanism.
   - Separately, the Agent row says `resolveRootAndEnsureAgent` is "already the message's" and hands over "the resolved `StandaloneAgentRunRoot`". Both claims are wrong:
     - the message path is `inputRefusal` → `postUserMessage` → `resolveRoot` → `root.postAgentUserMessage`;
     - `resolveRootAndEnsureAgent` returns `{ run, metadata }`, with no root.
2. **AR-018** (Medium, category 6): the binder `agentInputTargetOf` sits in `compositions/live-agent-root-of.ts`. The Team and Org handlers and `ContinueTurnCommand` live in `services/agent-streaming`, and the design does not say how they reach it. An import would add `services/agent-streaming → compositions`. The reverse edge exists today and this one does not, so a new two-way pair would form, while the design states "No new module pair".

Both need a precise sentence each, not a new structure. See Findings.

### Round 10 summary (kept for context)

SR-013 answers the code review's CR-007. A stopped Org's rows read the run-status feed for the Org run. That feed listed no agents for an Org, because `partsOf` returns none for `agent_org`. So it answered `not_found`, and no row could read Error. The design had named the Org view composition as the carrier, which is where the flag is computed but not where the rows read it.

The answer gives the feed its own question and its own reader method. Delegation's census is left alone.

- **`RunOwnAgentsReader.orgUnitAgentsOf(orgRunId)`** reads the same `containerTreeOf` parts the Org's tree rows come from. So the feed lists exactly the agents the rows show: agent units, and each Team unit's members, each with its unit root. A released Org (not a container) gets `[]`, as before.
- **Memory folders come from the feed's existing owner**, `listRootAgentMemoryDirs`, asked once per unit root. In the code, an agent unit is an ordinary prepared agent run (its standalone folder) and a Team unit is an ordinary root Team run (its stored tree). The Org view's `memoryDirOf` puts them in the same places.
- **One owner per question:**
  - "Which agents does this run's delegation own" stays `partsOf` / `DelegationIndex.agentsOf`, where an Org container hosts no agent. So each unit agent keeps one delegation owner.
  - "Which agents' statuses do this run's rows show" is the new method.
  - Both are read from the same Org container file, by the same reader class.
- **The feed's code needs no change of mechanism.** `startLocal` sets the offline answers from `agentsOf` first, then the live statuses replace them while the Org runs. `allOffline` keeps the memory folders when the registration ends. With the Org's agents now listed, the stopped, live and stopping cases all work. A bonus: a live Org's unit that is not itself live now carries its flag as well.
- **Dependencies:** no new import. `collaboration-composition.ts` already builds `ownFiles` (a `RunOwnAgentsReader`) before `RunStatusService` and already holds `memoryLocations`. The new method reuses `containerTreeOf`. No graph run is needed, because no module edge changes.
- **The design case is recorded:** Case 47, "a carrier named where the value is computed, not where the row reads it".

**CR-006** (Local Fix, carried along) matches the code. The Org handler restores the container (`restoreForInput`), but not the target's unit root. `executeAgentCommandWithExecutionKind` does that restore for a `post_message` through `roots.team`/`roots.agent(…, true)`. The container is the owner. The handler should call a container method that restores the target's unit root, rather than reach `roots` itself.

The carrier tables at `:558` and `:654` were not edited in place. Instead, the SR-013 section is declared authoritative over them and states their new wording. That is the same pattern as every revision since SR-009, so it is not a finding.

No finding remains. The design is ready for the implementation round with CR-006.

### Round 9 summary (kept for context)

SR-012 answers the code review's CR-002, two new depth-2 module pairs. Both came from this design's own Dependency Rules, which my rounds 6–8 passed without a graph run on the SR-009 edges. That one is on me.

The fix is two moves, verified by simulation:

| Comparison | Two-way pairs | Result |
| --- | --- | --- |
| head (implementation) | 116 | +2 against base: `agent-execution/domain ↔ turn-failures`, `agent-collaboration/execution ↔ turn-failures` |
| SR-012 simulated | 114 | the two pairs removed, no new pair; equal to base (114) |

- **`AgentRun`'s flag comes from its lifecycle state.** It uses `openTurnFailureId` for `offline` and `status === "error"` otherwise, the same answer `turnFailedOf` gives for a live status. The open failure is set by `TURN_FAILED`, restored from the traces at attach, and cleared when a new turn starts. Once the run has stopped, this is the run's own memory of the same fact the traces hold.
- **`FailedTurnContinuation` moves beside `LiveAgentRoots`**, the roots it drives. `turn-failures` then imports only `agent-execution/domain`, `agent-execution/input` and autobyteus-ts.

**Kept cycle (FU-005, not a finding).** In the simulation, `turn-failures` still belongs to the big strongly connected component. The shortest path is `turn-failures → agent-execution/domain → agent-collaboration/execution → turn-failures`, and another runs through `agent-execution/events`. These cycles close only through two edges that already exist at base: `agent-run-config.ts → agent-collaboration/execution/domain/member-execution-context.ts` (type) and `domain → events` (`agent-run-interrupt-state.ts` and others). The change's own edges point the right way: the leaf imports domain constants, and the consumers import the leaf. SR-012 already sends such a path to FU-005. The implementer's "turn-failures enters no cycle" check will therefore show it inside the component. Record that path under FU-005 rather than chase it.

**The four Local Fixes** (CR-001, CR-003, CR-004 with `openTurnFailureId` kept, CR-005) are implementation scope and listed in SR-012. CR-001's rule is set: one source for the memory directory, the directory the handler resolved. Of the two mechanisms SR-012 allows, I recommend passing that directory over `ensureAgentReady`. The latter would start a member on its failed runtime just to claim, or before a switch.

No finding remains. The design is ready for the implementation round.

### Round 8 summary (kept for context)

SR-011 resolves AR-016:
- The backward scan goes to its owner, autobyteus-ts `jsonl-log-file.ts`, as `scanJsonlRecordsFromEnd(filePath, visit)`, beside `scanJsonlRecordsFromStart` and sharing its private line rule. Its contract mirrors the forward scan: 64 KB chunks, visitor-bounded, a split line joined, a damaged end skipped as `readLastJsonlRecord` does, damage before it ending the scan, a missing file visiting nothing.
- `RunMemoryFileStore` exposes it as `scanActiveRawTracesFromEnd` and `scanCompleteArchiveSegmentFromEnd`, as `scanActiveRawTraces` is exposed today.
- `turn-failure-records.ts` reads only through the store, so its one new edge stays `agent-execution/turn-failures` → `autobyteus-ts/memory/store`. The server reader is withdrawn, and the wrong sentence is corrected in place.
- The R-18 refusal-text note is recorded in the design as an accepted residual, with its reason.

No finding remains. With SR-009..SR-011, the failure is a `turn_failure` raw trace (the user's decision, DEC-020):
- one decider and one writer;
- facts read by turn identity;
- the archive walked newest first;
- one owner of JSONL reading.

The design is ready for implementation.

### Round 7 summary (kept for context)

SR-010 resolves AR-014 and AR-015:
- **AR-014:** every derived fact is now defined by turn id. A `turn_failure` of another turn never opens that turn; it only updates its fields. "Continued" looks for a continue sender's notice among the next turn's records. The replay folds by turn id into the turn's group. The backward read has no cap. I walked the new rows against the rules, plus the native next-input race from round 6 (`user(T2)` written before `turn_failure(T)`): L = T2, so the failure is not open, which is correct.
- **AR-015:** the fallback walks the complete segments from newest to oldest. The two store methods it names exist and are public (`run-memory-file-store.ts:182-190`). The two-switch and late-classification-after-a-switch rows hold.

One new finding, AR-016 (Medium, Design Impact). The design adds a backward JSONL reader inside the server (`agent-execution/turn-failures/readJsonlRecordsBackwards`), "under jsonl-log-file.ts's line rule", and says "Nothing else reads backwards today". But autobyteus-ts `jsonl-log-file.ts` already owns chunked JSONL reading:
- the forward visitor `scanJsonlRecordsFromStart`;
- `readLastJsonlRecord`, which already reads backwards in growing windows;
- its line rule (`splitLines`, `parseCompleteRecord`), which is private.

So a server copy would have to re-implement that rule.

### Round 6 summary (kept for context)

The storage choice is sound, and the user's decision is respected. Three points I was asked to check first:

1. **The server appending into the native file: Pass.** Every native store operation is synchronous in the same process (`appendFileSync`; rewrites read the file again and filter by id, `run-memory-file-store.ts:334`). The switch already writes there (`RuntimeSwitchRecorder`). Compaction selects by working-context ids, so it never selects the record. After a native failure, the native runtime writes only `llm_request_recovery` and similar types, and the stop rule skips them.
2. **The reader's stop rule and the after-a-switch fallback: Fail.** The rules decide by where a record stands in the file, not by its turn (AR-014). The fallback reads only the newest archive segment (AR-015).
3. **"Continued" from the notice sender, and R-18: mostly Pass.** The Continue and Model Routing notices are recorded under the new turn by both writers. R-18's notice is recorded under the failed turn or not at all, so it closes nothing. One gap, in AR-014(c): the rule "the first record of the newer turn" misses a Continue notice when a recorded preface notice comes first.

Two Medium findings, both `Design Impact`. Each needs a precise rule, not a new structure.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: confirmed (a stored record type in every run's raw traces, a second writer into native files, and readers on the status, Continue and history paths). Independent review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. DEC-020 changes storage only; REQ-001..REQ-013 and UC-001..UC-015 are unchanged.
- Material ambiguity: none in the requirements.

## Supplemental Artifact Coherence Verdict

| Artifact | Consistent With Core | Notes |
| --- | --- | --- |
| Product UI/UX spec | Pass | Not affected: the card, status, buttons and refusal texts are unchanged |
| Requirements (DEC-020), investigation notes, revision record | Pass | DEC-020 records the user's decision and its reasoning; the tail-read measurement is in the notes |

## Task Design Health Assessment Verdict

Pass. SR-009 removes a file format, a writer class and the replay merge. It reuses the run's own record and its existing writer.

## Data Contract Verdict

Pass (AR-014 resolved by SR-010: facts by turn id). Round 6 text: The record's fields pass: each has a meaning, a writer and a reader. It follows the `preface` precedent (the field exists on its own trace type only) and appends the later classification. The derived facts do not pass: "open", "continued" and a turn's replay position are defined by record order in the file, and the record of an older turn can be written after a newer turn's records. AR-014 has the cases.

## Persisted-Data Transition Verdict

Pass: `Directly Usable — No Migration`. The record type is additive in existing files, and old traces read as "no failures". `turn_failures.jsonl` never shipped (branch unmerged), so nothing reads it any more.

## Spine Inventory Verdict

Pass with the findings below. DS-003 now runs through `AgentRunMemoryRecorder`'s queue for every runtime. DS-004's second source is gone. DS-005 and DS-007 read through `turn-failure-records.ts`.

## Boundary Encapsulation Verdict

Pass. `turn-failure-records.ts` is the one reader of the record (the open failure, the fold, the derived facts). `TurnFailureClaims` holds memory only. `AgentRunMemoryRecorder` is the one writer.

## Existing Capability / Subsystem Reuse Verdict

Pass. The design reuses the existing per-run memory recorder queue, the accumulator's segment flush, `ExternalRuntimeMemoryWriter`, the trace-field pattern of `preface`, the history transformer's per-type cases, and the replay's grouping by turn (`buildReplayTurnGroupId`).

## Ownership Overlap Verdict

Pass (round 10): the feed's enumeration of an Org and delegation's census are different questions with one owner each, both read from the container file by `RunOwnAgentsReader`. The rows and the feed share `containerTreeOf`. The memory folders come from the feed's existing owner. Round 8: AR-016 resolved. JSONL reading, forward and backward, has one owner, `jsonl-log-file.ts`, reached through `RunMemoryFileStore`. "Turn failed" has one decider (`AgentTurnFailures`) and one writer (`AgentRunMemoryRecorder`). The native runtime does not get a second copy of the rule, a point the user and I discussed in the ARCH-REV-003 round. A native file still has one writer at any moment: all writes are synchronous in one process.

## Dependency Graph Verdict

Pass (round 12): AR-018 is resolved by injection. The one new depth-2 edge, `services/agent-streaming → agent-org-execution/container` (a type), lies within an existing strongly connected component and adds no pair. Round 11 (Fail), AR-018: the handlers' reach to `agentInputTargetOf` is not named. A direct import would add `services/agent-streaming → compositions`, the reverse of an existing edge (graph of `df346b0706`: 114 pairs; `compositions → services/agent-streaming` exists, and the reverse has 0 imports). The rest of SR-014's dependency statement holds: the continuation drops `live-agent-roots.ts`, and the type moves within `agent-collaboration/execution/services`. Round 10: SR-013 adds no import. `compositions → run-history/store` and `compositions → agent-memory/services` already exist (`ownFiles`, `memoryLocations`). Round 9: SR-012's rewritten Dependency Rules make `agent-execution/turn-failures` a leaf. Domain → turn-failures is forbidden, and the continuation lives in `agent-collaboration/execution/services`. Simulated graph: no new two-way pair against base; the remaining component membership comes through base edges (FU-005, see the Round 9 Summary). SR-010 states the edge `agent-execution/turn-failures` → `autobyteus-ts/memory/store`, a package dependency that cannot form a cycle (autobyteus-ts imports nothing from the server). The new edges are:
- `agent-memory/services` → `agent-execution/domain` (the `TURN_FAILED` payload), an existing direction (15 imports today);
- `agent-memory/store` and `autobyteus-ts/memory` (the trace type and fields);
- `agent-execution/turn-failures` → `agent-memory/services` (`whenPersisted`); `agent-memory` imports only `agent-execution/domain`, so this adds no pair;
- `run-history/projection/transformers` → `autobyteus-ts/memory` (the constant).

The archive read is named in SR-010 (AR-015 resolved).

## Interface Boundary Verdict

Pass for the `AgentInputTarget` shape (round 11). Its binding for the `agent` kind is AR-017, scored under the walk. Round 6: The reader keeps its exported signatures (`turnFailedOf`, `openTurnFailureOf`, `flagOnFirstRead`), so the about 11 not-live status callers are unchanged. `readTurnFailures` takes the trace list history already reads. Empty indirection check: Pass.

## Subsystem / Structures / File Mapping / Placement Verdicts

Pass. The SR-009 file table covers the writer, the reader, the claims, the replay and the wiring.

## Removal / Legacy / Change Safety / Examples Verdicts

Pass. These are removed and nothing is left behind: `TurnFailureRecorder`, `turn-failures-into-replay.ts`, the merge in the provider, the store's file queue, the `closed`/`continued` lines and the `AgentMemoryService` comment.

## Design Walk Verdict

`Pass` (round 13): SR-015's nine rows hold. TFC-04h/04k go `unitRootOf` → the unit's root → `plan()` (`standingOf` → the Org row) → commit → post. An archived Org gives `archived`. A Team unit and a Settings save are unchanged. Model Routing reaches the same switch. MSP-83-2/3 go through held run states to the Team rule. A live Org with a working unit reads Running by the fold. Round 12: `Pass`. The corrected rows hold: a stopped standalone run's Continue and Switch-and-continue go through `inputRefusal` → `resolveRoot` → the stored folder → claim → post or switch; the stopped Org agent unit goes `unitRootOf` → `{ kind: "agent", root }` → the stored folder. Round 11 (`Fail`), AR-017. My walk of SR-014's eight rows:
- **Team rows (CR-001):** Pass. `admitForInput` gives a restored `RootTeamRun`, and `memberMemoryDirOf` names a member that has not started.
- **Stopped Org, agent unit (CR-006):** Fail. `unitRootOf(…, restore)` → `roots.agent(id, true)` → `resolveRoot` registers the root with no agent ready. The `agent` binding then has no memory directory (no accessor; `activeAgentRun()` is null), so the answer is `not_continuable`.
- **Stopped Org, Team unit member:** Pass.
- **Stopped standalone run:** cannot be walked as written, because `resolveRootAndEnsureAgent` returns no root to bind.
- **Closed Task, Model Routing, two clicks:** Pass.

Round 10: SR-013's six rows check out against the code:
- **TFC-04b, a stopped Org after a restart:** `agentsOf(agent_org)` → `orgUnitAgentsOf` → offline answers from each unit's traces. The `RunState` fold sets `lastTurnFailed` (`run-status-service.ts:164`), so the unit row and the Org row read Error.
- **Live Org:** the offline answers are replaced by `runAgentStatuses` for live units. Units that are not live keep their offline answer and its flag.
- **A Team unit's member:** it is listed under `{agent_team, teamRunId}`, and its folder comes from that Team run's stored tree.
- **The Org stops:** `allOffline` reads each agent's folder from `memoryDirs` and answers `ok`, never `not_found`.
- **A released Org:** `[]`, so the answer is unchanged.
- **Delegation:** `partsOf` is unchanged.

Round 7: SR-010's seven rows check out against the rules. I added two of my own:
- the native next-input race (`user(T2)` before `turn_failure(T)`): L = T2, not open;
- R-18's notice after a typed T2: it is recorded under T2 with `USAGE_LIMIT_NOTICE_SENDER_ID` (`usage-limit-switch-listener.ts:138` passes no turn id; the accumulator takes `activeTurnId`), so after a restart, Continued(T) would answer "Already continued." instead of "can no longer be continued". Only a client left open across the restart can click: the reloaded card has no buttons because it is not the latest turn. This is a residual, not a finding.

Round 6 walk (superseded where marked):
- **UC-001/002 (Codex):** ERROR, then `TURN_FAILED` (emitted before the ERROR, `lifecycle-status-event-transformer.ts:45-52`). The accumulator flushes and appends. PRB-001 shows no records of the turn after the first ERROR. Pass.
- **UC-003 (native):** the error answer, then `TURN_FAILED`, then the failure-only listener. The native runtime writes `llm_request_recovery` before it notifies the error (investigation notes). Its later types are skipped by the stop rule. Pass.
- **UC-007 (stopped run):** a tail read. Pass when the last turn record belongs to the latest turn. Fails in AR-014(a).
- **UC-012 (Continue fails again) on Claude, Antigravity, Grok or ACP:** fails (AR-014(a)).
- **UC-013 / UC-015 (switch):** one switch: Pass. A second switch after `switched_not_continued`: fails (AR-015).
- **UC-004/005/011 (second click), after a restart:** Pass, except when a recorded preface notice comes first (AR-014(c)).
- **UC-008 (Model Routing) and R-18:** Pass.
- **Restart attach and QR-003:** Pass.

## Material Premise Validation

| ID | Premise | Trigger, traced forward | Status |
| --- | --- | --- | --- |
| MP-012 | An Org agent unit's root is live and its agent is not ready when Continue binds the target | After a restart (TFC-04 / API-13), a Continue on a stopped Org's agent unit. The Org handler calls `restoreForInput`, then `unitRootOf(…, { restore: true })` → `roots.agent(id, true)` → `standaloneRoots().resolveRoot(id)` (`compose-agent-org-containers.ts:65`, `standalone-agent-run-root-manager.ts:133-150`). That registers the root, while `ensureAgentReady` is a separate call (`standalone-agent-run-root.ts:184`). An agent unit is "Offline until its first work" (`agent-org-unit-runs.ts:21`). | `Reachable` |
| MP-009 | A `turn_failure` of turn T is appended after records of a newer turn T2 | Claude, Antigravity, Grok and ACP classify a usage limit late. `LateUsageLimitClassification.classify` reads the runtime's limits, detached, after the turn's terminal ERROR (`readRuntime` → the strategy's external read). `AgentTurnFailures.classify` re-emits `TURN_FAILED` for T whenever T's kind is still null, with no check for a newer turn (`agent-turn-failures.ts:113-120`). Meanwhile T2 starts from the user's Continue on the unclassified card, a queued input or a teammate's message. | `Reachable` |
| MP-010 | The active file holds no turn record while the newest archive segment holds none either | A switch writes the marker once the candidate is prepared ("From here the marker is in the file", `standalone-agent-run-lifecycle-service.ts:313-316`; `ConfiguredAgentSwitchAttempt.record`). The Continue notice can then be refused (`switched_not_continued`, an approved outcome). A second Switch model takes the watermark = the last record (`readLastActiveRawTraceId`) and archives that era (marker 1, plus `system_instruction` if written) as its own segment (`run-memory-file-store.ts:300-312`). | `Reachable` |
| MP-011 | The newer turn's first record is not the Continue notice | A recorded preface (`recordAsNotice` not false, e.g. the restart notice on the first input after a restart) is written as its own `system_task_notification` before the input's notice (`memory-ingest-input-processor.ts:79-87`; the server publishes it as its own notice for external runtimes) | `Reachable` (impact: refusal text only) |

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Status |
| --- | --- |
| U-001 | As before: implementation reproduces it first |

## Review Decision

`Pass`.

## Findings

None open (round 13). SR-015 resolves CRR-007 CR-010 in design. CR-011 is a Local Fix, and DEC-021 (B) is in the requirements basis. Round 12: none open. AR-017 and AR-018 are resolved by the SR-014 amendment, and CRR-004 CR-008 is resolved in design. Round 11 findings (resolved; kept for context):

### AR-017: the `agent` root's binding has no memory directory for an agent that has not started, and the standalone row names no root

- Severity / category: `Medium`, category 11 (Design Walk). It also bears on the `AgentInputTarget` contract.
- Protects: UC-004, UC-005, UC-013, REQ-005, AC-012, AC-013, on a stopped standalone run and a stopped Org's agent unit.
- Problem:
  - (a) `agentInputTargetOf` for `agent` takes "the memory directory … its run's". A `StandaloneAgentRunRoot` exposes none: it has `agentRunId`, `activeAgentRun()` and `ensureAgentReady()`. Its run's config exists only once the agent is ready.
    - The Org restore (`unitRootOf` → `roots.agent(id, true)` → `resolveRoot`) does not ready the agent.
    - SR-014 removes the locator the Org path uses today (`orgMemberMemoryDir`).
    - So a stopped Org's agent unit gets `not_continuable` (MP-012). That is CR-006's scenario, through CR-001's mechanism, which was a member with no memory directory until started.
  - (b) The Agent row says `resolveRootAndEnsureAgent` is "already the message's" and hands over "the resolved `StandaloneAgentRunRoot`".
    - The agent stream's message path is `inputRefusal` → `standaloneRuns.postUserMessage` → `resolveRoot` → `root.postAgentUserMessage` (`agent-run-command-coordinator.ts:67,143`; manager `:173-187`).
    - `resolveRootAndEnsureAgent` (`:189-196`) readies the agent, sets the inherited launch and returns `{ run, metadata }`: no root.
    - So "deliver through the root the restore returned" has no named source for the standalone stream. The implementer would choose between widening a port and a second lookup, which is exactly the choice the rule exists to remove.
- Required action (proportionate; no new structure):
  - Name the `agent` kind's memory source so that it holds before the agent is ready, as `memberMemoryDirOf` does for a Team member. For example, the run's stored location (`AgentMemoryLocationService.getStandaloneLocation` with the metadata's stored directory), read at binding or given to the root.
  - Name the standalone stream's restore that returns the root: the message path's `resolveRoot` through the lifecycle or command port, or a port method returning `{ root, … }`.
  - State whether Continue still readies the agent and sets the inherited launch before it posts or switches, and why it differs from a message.
  - Correct the Agent row and its walk row.
- Classification: `Design Impact`.

### AR-018: how the handlers reach `agentInputTargetOf` is not named, and the obvious import adds a two-way pair

- Severity / category: `Medium`, category 6 (Dependency Graph).
- Protects: the design's own dependency statement ("No new module pair"), and with it the structure behind REQ-005's Continue path (Principle 11).
- Problem:
  - `agentInputTargetOf` sits in `compositions/live-agent-root-of.ts`. The Team handler, the Org handler and `ContinueTurnCommand` (all in `services/agent-streaming`) bind the target with it, and the Files table and the Dependencies line do not say how they reach it.
  - Today `compositions → services/agent-streaming` exists (`build-studio-server`, `collaboration-composition`, `failed-turn-continuation-composition`, `run-view-composition`). `services/agent-streaming → compositions` has zero imports (depth-2 AST graph of `df346b0706`).
  - A direct import therefore adds the 115th two-way pair.
- Required action: name the edge. Either the composition that builds the handlers and the command injects the binder, as it injects `continuation` today (no new edge), or the binder lives in a module the handlers may import, with the graph check showing no new pair. Then let the Dependencies line state it.
- Classification: `Design Impact`.

Resolved earlier: AR-001..AR-016, CRR-001 CR-002 (SR-012) and CRR-003 CR-007 (SR-013). CRR-004 CR-008's cause and rule are accepted. Its resolution waits on AR-017 and AR-018.

### Earlier status (kept for context)

None open. Resolved across rounds: AR-001..AR-016, CRR-001 CR-002 via SR-012, and CRR-003 CR-007 via SR-013 (see the revision record). No `Low` finding to fix in passing.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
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

Overall: 10/10. Pass bar (9.5 in every category): met.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer (primary pass handoff); Solution Designer informed.

## Residual Risks

- **Construction order for `standingOf`'s Org catalog** (round 13):
  - In `process-run-supervisor.ts` the agent catalog is built at `:204`, before the Org manager (`:273`) and the Org catalog (`:339`). So "passed where both are built" needs a lazy accessor (for example `orgCatalog: () => agentOrgRunHistoryCatalogService`) or a reorder.
  - The other `new AgentRunHistoryCatalogService(memoryDir)` sites, including the lifecycle's default, would answer `absent` for a unit. None of them is on the switch path, but the switch's tests should use the wired instance.
- **`standingOf` inside the commit's queue** (round 13): the commit computes the answer inside the agent catalog's queue. So the read it shares with the public `standingOf` must not enqueue on that queue again.
- **The Org row and background tasks** (round 13): the Org row has no background presentation. A stopped Org with an open unit failure and another unit's background task reads Error, while a Team row shows the background first (`teamActivityOf`). That is consistent with DEC-021's dot-only row, and it is noted so that tests do not expect the Team row's activity there.
- **The `OrgUnitRoot` home** (round 12): it is declared in `agent-org-execution/container`, which adds a depth-2 edge inside the existing component. Declaring it in `agent-org-execution/domain`, which `services/agent-streaming` already imports, would keep the import on an existing edge. This is a suggestion only.
- **The implementer's graph comparison** must show 114 pairs, equal to base. The component through `agent-org-execution/services` is FU-005's.
- (Round 11 residuals below are taken by the amendment.)
- **The `NoticePostOutcome` type home** (round 11): it is defined in `live-agent-roots.ts`. When the continuation drops that import, it needs the type from somewhere. A type-only import inside the same directory, or moving the type beside `AgentInputTarget` and letting `live-agent-roots.ts` import it, both add no module edge. The section could say which.
- **`admitForInput` called twice for a message with mentions** (round 11): if `postToMember` calls it and then `memberCommand(post)` calls it again, the refusals and `showCurrentMode` run twice. Today the closed-Task check already runs twice. It is cleaner for a message to be admitted once and posted through the returned root.
- **The kind tag for `unitRootOf`'s result** (round 11): `agentInputTargetOf` needs to tell a `RootTeamRun` from a `StandaloneAgentRunRoot`. Returning the `ResolvedRoot` shape (`{ kind, root }`) that `liveAgentRootOf` already takes keeps one translation.
- **A unit added while the feed entry is held** (round 10): its memory folder is known only from `startLocal`'s listing. Take a unit added to a running Org by a definition change (REQ-009) that then fails, and an Org that stops while a client still holds the entry: that unit's row reads offline without Error until the entry is listed again (a new subscription or a reload). Team members added live behave the same today. This is pre-existing, not a finding of SR-013.
- **Two derivations of where an Org agent keeps its memory** (round 10): the Org view's `memoryDirOf` lambda (`compose-agent-org-containers.ts:57-61`) and the location service, which SR-013 uses. They agree by construction, and the lambda's comment says so. Folding the lambda into the location service would leave one owner. That is a suggestion only.
- **CR-006's shape:** the restore belongs to the container, beside `executeAgentCommandWithExecutionKind`. The handler should not reach `LiveAgentRoots` itself.
- **Cycle membership through base edges** (round 9): `turn-failures` sits in the big component through `domain → agent-collaboration/execution` and `domain → events`, both at base. Record this under FU-005.
- **A stopped run's own flag against the traces** (round 9): `AgentRun`'s ending `offline` frame reads its lifecycle state, while not-live carriers read the traces. They differ only if a turn started and was stopped before writing any record. That is not observed in practice (a turn's input row follows `TURN_STARTED`, PRB-001); the next status read corrects it.
- **R-18's notice under a newer turn** (round 7 walk; accepted in SR-011): after a restart, a Continue on T from a client left open across the restart could get "Already continued." instead of "can no longer be continued". Both texts refuse, and a reloaded card has no buttons. To remove it, the rule could match the continue input's notice rather than every notice from `USAGE_LIMIT_NOTICE_SENDER_ID`; this is not required.
- **Server storage rework.** The storage built at `23f5931e34` (`turn_failures.jsonl`, `TurnFailureRecorder`, the replay merge) is replaced by SR-009..SR-011. Tests of the removed file format are rewritten to the trace record or removed with the reason.
- **The work journal and the hand-over.** The journal shows the record as "Record (turn_failure): <message>" (`non-tool-record-lines.ts:78`), so a model switched in reads that the previous model failed. The design states this, and it fits the user's model of the raw traces. Implementation should confirm the hand-over still reads cleanly.
- **`seq` of the native failure record.** A new `ExternalRuntimeMemoryWriter` starts its own `seqByTurn`, so the record may repeat a `seq` the native runtime used in the same turn. Ordering uses `ts` first and identity uses `id`, so this is harmless. The design may simply say so.
- **Tail reads on Team snapshots.** A dormant member's flag is now a tail read (about 0.56 ms median), on the paths the previous informal check named (`RunningAgents.statusesOf` every 2 s). Measure if Teams are large.
- **Earlier residual risks** still apply: turn-end rendering per runtime, per-row reads in lists, the Model Routing release, and the implementer's module-graph comparison.

## Latest Authoritative Result

- Review Decision: `Pass` (round 13)
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10
- Notes (round 13): SR-015 resolves CRR-007 CR-010. CR-011 (Local Fix) and the DEC-021 Org row go to implementation in the same round. No `Low` finding. Round 12: SR-014, as amended, resolves AR-017, AR-018 and CRR-004 CR-008 (CR-006 by construction). Implementation replaces `restoreUnitRootOf` from `859062b7a7`. No `Low` finding. Round 11: SR-014's cause and rule are accepted. AR-017 and AR-018 go to the Solution Designer. Round 10 notes: SR-013 resolves CRR-003 CR-007. The Local Fix CR-006 goes to implementation in the same round. API/E2E tests at `7b60c7b3c4` must pass unedited (TFC-04, 04b, 04d, 04e, 04f). No `Low` finding.
