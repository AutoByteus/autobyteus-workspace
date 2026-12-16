# Code Review Report — Model Router leftovers (autobyteus-314)

## Source Review — Round 7 (CRR-007): IR-004 (SR-016, SR-017; D-27; AC-030)

### Meta

- Review entry point: `Implementation Review`.
- Review scope: `Full Re-Audit`, bounded to Contract F.
  - Why a re-audit: the delta `7a0edd0f75..28a6f9bb97` (24 files) changes a shared wire and data shape. It adds `ask_ms_left`/`askMsLeft`, changes `revision` to a process-based value (GraphQL `Float`), and adds a refine to the strict DTO.
  - Why bounded: it touches only Contract F's spine: `SwitchProposals`, the run-events composition publish, GraphQL `switchProposal`, the contracts schema and `dist`, the web handler, the reading and state services, and `TurnFailureSegment.vue`, plus their tests, generated GraphQL and demo.
  - Coverage: I re-ran every structural check over that spine and re-scored every category. Unaffected areas are carried from CRR-006 with evidence.
- Trigger: `/implementation_engineer` IR-004. Records `4f5cc32e95`, IMP-31…42. ARCH-REV-004 and ARCH-REV-005 Pass.

### Behavior trace (UC-016, AC-030)

**Server**
- `SwitchProposals` (`switch-proposals.ts:44-147`):
  - `revisionBase = startedAt × 1000`. Each state change is `++this.revision`, so revisions increase across all runs in the process.
  - The no-state answer uses the base, in both its `asking` and `ready` forms.
  - At about 1.8e15 the value stays under 2^53. A later process's base exceeds every earlier process's `base + n`, since n cannot reach 1000 per ms of uptime.
  - A stored state for the turn still wins in `proposalFor`, so there is no synthetic timeout while a stored `asking` exists (SR-017).
- `askMsLeft(state, now)` is `max(0, ceil(askUntil − now))` for `asking` and null for `ready`. It is computed at send time for the event (composition `:97`) and for the read (GraphQL `toGraphql`). It is a duration, so device clocks don't matter.

**Wire**
- The strict schema gains `ask_ms_left` (int ≥ 0, nullable) and a refine: `ready` ⇔ `ask_ms_left` null. The server's `askMsLeft` satisfies the refine by construction.
- `revision` stays `int().positive()`; the base is a safe integer.
- GraphQL: `revision` is `Float` (Int is 32-bit) and `askMsLeft` is nullable `Int`, at most the time limit.
- The generated types and the query include `askMsLeft`.

**Web**
- Merge (`switchProposalState.ts`): the higher revision wins. On a tie, `ready` replaces `asking`; per SR-017 the only tie is two no-state answers of one process.
- Settling deadline: on an accepted `asking` with `askMsLeft`, the deadline is `performance.now() + askMsLeft + 3 s`, stored per segment in a `WeakMap`, so elapsed time survives a remount. A newer `asking` moves the deadline, unless the one read is already spent.
- `scheduleSettlingRead` sets at most one timer per mounted card. The watcher (`TurnFailureSegment.vue:158-173`) re-runs on each `switchProposal` change, and `onCleanup` clears the old timer.
- When the timer fires, it reads once only if the card is not continued, still holds the same state, and has not read yet. It then marks the card `read`. A still-`asking` answer schedules nothing more, so there is no polling.
- Clock and cleanup: the deadline uses the monotonic `performance.now()`, not the wall clock. Unmount, continuation and `ready` all cancel.
- The CRR-006 read-once gates are kept. The first watcher's guard `card.switchProposal` is unchanged.

**Restart (`:354`)**: the new process's no-state `ready` (new base) is higher than the old `asking` (old base + n), so the card settles.

**Tests** (red then green under fake timers, IMP-31…42):
- Server: the restart base and comparison, the early no-state read settling after the window without starting the router, and `askMsLeft` bounds.
- Web: tie settlement with no clock shown, restart recovery across a remount with one read, cancel on ready, replacement, continuation and teardown, and a newer `asking` that moves the timer and never polls.

### Candidate gate

| Candidate | Disposition | Reason |
| --- | --- | --- |
| A server clock stepped backwards across a restart gives a lower base, so the card does not settle | Reject | Requires a wall-clock step back larger than the restart gap. Contrived. The worst case is the pre-SR-016 behavior: the card waits for an event or a reload |
| A settling read that fails (network) is not retried | Reject | The design allows at most one extra read (D-27). The card keeps `asking` until an event or a reload, as before |
| The settling read returns `asking` with `askMsLeft: 0` while a stored chooser is still running | Reject | Designed (SR-017): the chooser's own deadline ends it, and the event follows for an active run |

### Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — |
| 2 | Data Contract | 10 (one owner of `revision` and `askMsLeft`; refine matches the producer) | — |
| 3 | Spine | 10 (DS-008 and DS-009 as `design-spec.md:308`, `:316`) | — |
| 4 | Ownership | 10 (state and revision owned by `SwitchProposals`; merge and settle owned by `switchProposalState.ts`) | — |
| 5 | Dependencies | 10 (no new edges: GraphQL and the composition already import `switch-proposals.ts`; IMP module boundaries pass) | — |
| 6 | Interface | 10 | — |
| 7 | SoC / placement | 10 (carried from CRR-006) | — |
| 8 | Naming | 10 | — |
| 9 | No legacy | 10 (`askUntil` is no longer exposed; no dual field) | — |
| 10 | Cleanup | 10 | — |
| 11 | Tests / readiness | 10 | — |

Overall: **10.0/10**. No findings.

### Result

- **Pass.** Recipient: `/api_e2e_engineer`. Resume from the founder's pause: rebuild the shared contracts, server and web, and update `usage-limit-switch-built-server` and other literal revision checks. Include AC-030 with the listener held, and keep prior coverage and dispositions per the handoff.

## Targeted Source Review — Round 6 (CRR-006): IR-003 (Local Fix for F-314-03 and F-314-04)

### Meta

- Review entry point: `Implementation Review`.
- Review scope: `Targeted Delta Review`. The delta `e483416c1f..da9131d8f2` touches 3 files: the regenerated `phone-icon-bundle.json`, the `TurnFailureSegment.vue` watcher, and its spec. It is confined to the two findings' files and behavior.
- Trigger: `/implementation_engineer` IR-003. Evidence `7a0edd0f75`, IMP-22…30.

### F-314-03: resolved

- The bundle now contains `heroicons:minus-circle-solid` and `heroicons:sparkles-solid`; base `e483416c1f` had neither. I checked the bundle at both commits.
- `pnpm -C autobyteus-web icons:check`, run by me at `7a0edd0f75`: "the bundle is current".
- IMP-24 records `buildIconBundle` passing.

### F-314-04: resolved

`TurnFailureSegment.vue:155-167` now does three things:
1. **Stable watch keys.** It watches primitive keys (root `kind` and `runId`, `runId`, `turnId`) plus `needsSuggestion`. A Team refresh that rebuilds an equal root object no longer re-runs the watcher.
2. **Design :767 gates.** It reads only when `open && (isUsageLimit || pickerOpen)` and the segment has no `switchProposal` yet. A remount whose segment already holds state makes no read.
3. **History pick for other errors.** A non-usage-limit card reads only when the person opens Switch model. This keeps UC-012's history pick (requirements `:64`, "Same as current") with no automatic read.

Edge cases checked:
- An event that fills the state during an in-flight read wins by revision (`applySwitchProposal`).
- A source change marks the earlier read stale.
- A failed read leaves no state, so the next real source change retries. There is no polling.

The four new component tests prove each rule: an equivalent Team refresh while the read is pending, a populated remount, a late classification, and the UC-012 history pick on opening Switch model. They were red before the fix (IMP-23) and green after (IMP-25).

### Scorecard (re-scored where the code changed; others carried from CRR-004)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 (re-scored) | — |
| 2–9 | (all other categories except 10 and 11) | 10 (carried from CRR-004) | — |
| 10 | Cleanup Completeness | 10 (re-scored: bundle current) | — |
| 11 | Tests And API/E2E Readiness | 10 (re-scored: four regressions) | — |

Overall: **10.0/10**. No open findings.

### Result

- **Pass.** Recipient: `/api_e2e_engineer`. Recheck `icons:check` and `buildIconBundle` on a freshly rebuilt mobile build, then mrd3 and sw1/sw2 read counts and the console. Continue the API-REV-003 plan, including UL-19.

## Failure-Origin Review — Round 5 (CRR-005): F-314-03 and F-314-04

### Meta

- Review entry point: `API/E2E Failure-Origin Review`. There is no scorecard.
- Trigger: `/api_e2e_engineer` API-REV-003 Fail. Tests `1c1928b67b`, `f62fbeabab`, `3b759c0392`. Evidence `7c8f83a6be`: `API-06-icons.log`, `API-05-decisions.log` (mrd3), `API-05-cards.log` (sw1, sw2), `API-03-recheck.log`.
- F-314-02 recheck: green ×3 after the rebuild, so it is confirmed resolved.

### F-314-03 (AC-016, AC-026): two new icons missing from the local bundle

- **Scenario.** A person opens Settings → Model Routing → Requests and sees a cancelled row, or sees the router's suggestion on a usage-limit card. Both are supported normal scenarios: the Product UI and `ui-brief.md:51`.
- **Observed.** `pnpm -C autobyteus-web icons:check` fails: `buildIconBundle.spec.ts` reports `heroicons:minus-circle-solid` and `heroicons:sparkles-solid` as used in source but absent from the tracked local bundle. The connected desktop and production `/mobile` builds log missing-asset errors, and there is no network fallback.
- **Origin.** These are new uses added by 314:
  - `ModelRoutingRequestRow.vue:62`, the cancelled icon;
  - `TurnFailureRouterLine.vue:4`, the suggestion icon.

  The tracked bundle was not regenerated (`icons:build`).
- **Classification.** `Local Fix`, implementation-owned (packaging). Run `pnpm -C autobyteus-web icons:build`, commit the regenerated bundle, and confirm with `icons:check`.
- **Review gap.** CRR-001 did not check new icon names against the local bundle. The handoff's checks did not include `icons:check`, and `TESTING.md` does not name it among the web gates. This was sent to the Solution Designer as feedback on the project document.

### F-314-04 (AC-026, AC-027; REQ-022; DS-009): a late screen reads more than once

- **Contract.** Design `:439` and `:767`: the card reads `switchProposal` **once**, when a usage-limit card of an open failure appears **with no state**. After that it follows the events.
- **Observed** (`API-05-cards.log`, sw1 and sw2, same Team root, member and turn):
  - desktop: reads at −367 ms and +85 ms around the controlled reply;
  - phone: reads at −2237, −1571 and +83 ms.

  Both screens received the WS update and showed the right pick, so the revision rule kept the display correct. The Org comparator read once.
- **Origin** (`TurnFailureSegment.vue:154-161`, added by 314):
  1. The watcher's source `pickerRoot` is `active.activeRunRoot`. That computed (`activeContextStore.ts:235-245`) returns a **new object** on every re-evaluation, which happens whenever `activeWorkspaceTarget` changes. Vue compares watch sources with `Object.is`, so each Team-target refresh re-runs the read even though the root's kind and runId are unchanged. An Org target refreshes less, which matches the comparator's single read.
  2. The watcher reads whenever `open` and the root hold. It does not apply the design's two gates: a usage-limit card, and no switch-proposal state on the segment yet. After the event has already filled `segment.switchProposal`, a refresh or remount still reads again.
- **Classification.** `Local Fix`, implementation-owned. The design is clear, and the code does not follow it. No design change is needed. Required behavior:
  - read only when `open && isUsageLimit && !segment.switchProposal`;
  - key the watch on stable values (root kind and runId as a string, run ID, turn ID), not on the root object.

  A remount whose segment already holds state then makes no read. Add a component test: a target refresh with the same root makes no second read, and a card that already has state makes no read.
- **Review gap.** CRR-001 recorded "reads once immediately, stale guard" without checking the identity of the computed root or the two "usage-limit, no state" gates from `:767`. That was detectable in source.

### Result

- Failure-origin result: **Local Fix** for F-314-03 and F-314-04, both implementation-owned. Recipient: `/implementation_engineer`.
- After the fix: targeted source review, then API/E2E reruns `icons:check`, the Decisions probe (mrd3) and the card probes (sw1, sw2) with read counts.
- Not adjudicated: the API/E2E-side UL-19 test-double adjustment ("select latest") is test-code, for the later test-code review. The unverified ul10 receipt stays with API/E2E.

## Targeted Source Review — Round 4 (CRR-004): IR-002 (SR-015, ARCH-REV-003)

### Meta

- Review entry point: `Implementation Review`.
- Review scope: `Targeted Delta Review`, with these grounds:
  - The delta `6413b2f3e4..deeecc976c` (14 files) is confined to F-314-02's path: `ModelRouter.send` (DS-003) plus its two unit-test files and fixtures.
  - The rest is CR-001's comment moves at each mirror, the rebuilt contracts `dist`, and two comment nits.
  - It changes no shared interface, data shape, lifecycle or processor, and adds no file outside those findings.
- Trigger: `/implementation_engineer` IR-002. Handoff and evidence `01b24e3bd9`, checks IMP-16…21.

### F-314-02: does the fix follow SR-015?

Yes, verified in the current code.

`ModelRouter.send` (`model-router.ts:326-347`):
1. It subscribes to the router run's events before posting. `AgentRun.subscribeToEvents` registers on the run's FIFO dispatch queue (`agent-run.ts:222-232`), so no event of the carrying turn is missed.
2. It records the carrying turn from the input lifecycle's `forwarded` (when it has a turnId) or `turn_associated` fact.
3. For a `TURN_FAILED` on that turn, read through the owner's `readTurnFailedPayload`, it settles the session synchronously as `TURN_FAILED` with the provider message. The reader includes the event-type check (`turn-failure-payload.ts:32`).
4. It never derives a failure from raw `ERROR` or answer events, so there is no second owner.
5. **Settle-once.** `ModelRoutingSessions.openSession` ignores a second settle (`model-routing-sessions.ts:81-85`). The later `completed` fact is therefore a no-op for the session, but it still calls `ended()`, so queue release stays with the terminal lifecycle fact as designed. After a TURN_FAILED settle, `isOpen` is false, so a later `interrupted` or `cancelled` fact cannot cancel successor requests.
6. **Event order.** It relies on the order verified in ARCH-REV-003 (`design-review-report.md:287,342`): canonical events are delivered before the input lifecycle observes the batch, and `TURN_FAILED` precedes `TURN_COMPLETED`.
7. **Missed association.** If the association were ever missed, for example `TURN_STARTED` and `TURN_FAILED` in one source batch, the outcome falls back to the lifecycle fact, as before. No supported runtime does this (ARCH-REV-003). Not a finding.
8. **Cleanup.** `session.outcome.then(unsubscribe)` runs on every settle path: answer, failure, cancel, deadline and NOT_TAKEN.
9. **Dependency.** The new edge `model-routing → agent-execution/domain/turn-failure-payload.ts` is planned (`design-spec.md:619`). IMP-21 at `deeecc976c` shows 0 new pairs and the dispositions unchanged.
10. **Tests.** The two new tests prove the case:
    - `runtime-switch-request.test.ts` "UL-33": deferred association, prior and unrelated failures ignored, TURN_FAILED wins over `completed`, one record, 0 subscribers.
    - `model-router.test.ts`: only the forwarded turn settles, the queue is held until the input ends, `lastFailedRequest` carries the detail, and the deadline unsubscribes.
    - IMP-16 is red before the fix and IMP-17 is green after (228 tests / 28 files).

### CR-001: resolved

- TURN_FAILED doc comments are restored above `TURN_FAILED`, and `SWITCH_PROPOSAL_UPDATED` has its own one-line doc. Checked in:
  - `agent-run-event.ts:47-54`
  - `agent-presentation-message-dtos.ts` (src and `dist`)
  - `services/agent-streaming/models.ts`
  - `team-agent-event.ts`
  - web `messageTypes.ts` (the `SwitchProposalPayload` and `TurnFailedPayload` docs)
- The web `ServerMessageType` union has no member docs, which is correct.
- "an blocked" → "a blocked" in both places (`collaborator-launch-resolver.ts:112,313`).

### Scorecard (re-scored where the code changed; others carried from CRR-001)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 (re-scored: F-314-02 fixed per SR-015) | — |
| 2 | Data Contract And Data-Model Tightness | 10 (carried from CRR-001) | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 (re-scored: DS-003 reads the owner's event) | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 (re-scored: no second failure owner) | — |
| 5 | Dependency Graph And Direction | 10 (re-scored: planned edge, IMP-21) | — |
| 6 | API / Interface / Query / Command Clarity | 10 (carried) | — |
| 7 | Separation Of Concerns And File Placement | 10 (carried; `model-router.ts` 352 → 366 lines, under 500) | — |
| 8 | Naming Quality And Local Readability | 10 (re-scored: CR-001 resolved) | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 (carried) | — |
| 10 | Cleanup Completeness | 10 (carried) | — |
| 11 | Tests And API/E2E Readiness | 10 (re-scored: regression tests added) | — |

Overall: **10.0/10**. No open findings.

### Result

- **Pass.** Recipient: `/api_e2e_engineer`. Rebuild, run UL-33 first, then the remaining API-REV-002 cases.
- Follow-ups: FU-005 (the input lifecycle's own gap) is already recorded by the Solution Designer. None added.
- Residual: the same-batch association edge in item 7 above.

## Failure-Origin Review — Round 3 (CRR-003): F-314-02 (UL-33, AC-014, AC-017, AC-026)

### Meta

- Review entry point: `API/E2E Failure-Origin Review`. There is no scorecard.
- Trigger: `/api_e2e_engineer` API-REV-002 Fail, case F-314-02. Tests `2c2608a91a`, `c9fb71d829`. Evidence `6413b2f3e4` (`evidence/API-03-router-failure.log`).
- Failing command: `env -i … RUN_USAGE_LIMIT_SWITCH_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts --no-watch --maxWorkers=1 -t 'UL-33 '`
- Expected (design-spec.md:233-234 and :331, "the router's turn errors (Grok 429) → request `failed TURN_FAILED`"):
  - a `failed TURN_FAILED` request whose detail is the provider message;
  - `lastFailedRequest` for the current launch;
  - the card's `router_failure` carrying `TURN_FAILED`.
- Observed: in 3 of 3 runs the request is `NO_ANSWER` with null detail.
  - The router run's own stream shows `TURN_FAILED LLM_PROVIDER_ERROR "400 Scripted router model refusal"` and then `TURN_COMPLETED` (ul6).
  - The fallback history pick was correct.
  - AGY MR-09, whose router failure arrives as a terminal `ERROR`, passes.

### Scenario basis

- The scenario is supported: the router's own turn fails at the provider, and the design names it (UC-001 row, :331).
- The router launch may be any usable runtime, the native AutoByteus runtime included. AC-021's Grok target is itself native.
- The trigger is independent: a real provider HTTP 400 from the scripted LM Studio provider over the built server.

### Origin trace

1. **The router.** `ModelRouter.send` maps the request's input-lifecycle fact to a code (`model-router.ts:93-100`, `:331`):
   - `completed` → `NO_ANSWER`
   - `failed` → `TURN_FAILED` with the message
   - `interrupted` or `cancelled` → `STOPPED`

   This matches the design's table, which keys each code to "today's" raise points.
2. **The shared input lifecycle.** `observeAgentRunInputEvents` (`agent-execution/input/agent-run-input-lifecycle.ts:12-53`, unchanged by 314) makes the `failed` fact only from:
   - a turn-terminal `ERROR` (`error_scope:"turn"`, `error_effect:"terminal"`);
   - a runtime-global `ERROR`.

   `TURN_COMPLETED` makes `completed`.
3. **The native runtime's failure shape.** It fails a turn with a diagnostic `ERROR`, then `ASSISTANT_COMPLETE{is_error:true}`, then `TURN_COMPLETED`.
   - The turn lifecycle's own rule recognises this shape: `AgentTurnFailures` (`agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts:36-47`, "the native runtime's error answer"). It is the one owner of "the turn failed", and it publishes `TURN_FAILED`.
   - The input lifecycle does not consult that owner, so it reports the same turn as `completed`.
4. **Result.** The router records `NO_ANSWER` for a turn that the run itself says failed. Base already had the same wrong outcome as text ("ended without a decision"). 314's new codes and the TURN_FAILED detail now make it a visible contract failure (Contract B, Contract F `router_failure`).
5. **Not reached by 314's diff:** `git diff d3474a7b99..HEAD` over `agent-execution/input` and `agent-execution/events` is empty.

### Classification

- **`Design Impact`**, owned by the Solution Designer. It is not an implementation-local fix, for two reasons:
  - A router-side fix would have to re-derive "the turn failed" from raw events. That would be a second owner of `AgentTurnFailures`' decision (Principle 10).
  - The correct fix is at the shared input-lifecycle boundary: the `failed` fact must agree with the turn lifecycle's `TURN_FAILED`, which is the one owner. That lifecycle feeds about a dozen `lifecycleObserver` consumers: notices, delegation handles, the application profile, the supervisor, the command coordinator and others. 314's Change Scope and Dependency Rules do not cover it.
- Decision for the Solution Designer:
  - (a) Bring it into scope as a design revision. The input lifecycle's `failed` fact follows the turn lifecycle's `TURN_FAILED`, and a later `TURN_COMPLETED` for the same turn does not override it. List the consumers whose observed facts change.
  - (b) Make it a prerequisite Task.

  Either way the AC stays as written, and the test's expectation is correct.
- **Not a test defect.** Keep UL-33 red until the decision.
- **Review gap.** In CRR-001 I verified the code mapping against the design table, but I did not check that the input lifecycle's `failed` fact covers every runtime's failure shape. `AgentTurnFailures` documents the native shape, so the gap was detectable with a cross-check.

### Result

- Failure-origin result: **Design Impact**, F-314-02. Recipient: `/solution_designer`.
- CRR-001's source-review score is not changed in this round (no scorecard). On the revised design, the next implementation round re-scores category 1.

## Failure-Origin Review — Round 2 (CRR-002): F-314-01 (AC-021)

### Meta

- Review entry point: `API/E2E Failure-Origin Review`. There is no scorecard. The round-1 implementation result below stays the source-review basis.
- Trigger: `/api_e2e_engineer` API-REV-001 Fail, case F-314-01 (AC-021, UC-001, REQ-010, REQ-012).
  - Tests: `9ed50d9f91`.
  - Evidence: `c8ed66cf2b`.
- Reviewed:
  - `api-e2e-execution-coverage-report.md` (F-314-01)
  - `api-e2e-coverage-investigation.md`
  - `evidence/API-01-live.log`
  - `requirements-doc.md` AC-021 and D-10
  - `design-spec.md:124-133` ("Deliberately left alone")
  - 646's `requirements-doc.md` Out Of Scope
  - the source paths below
- Failing command (API/E2E, vault only, `env -i`): `RUN_BLOCKED_ROUTER_LIVE=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/model-routing/blocked-router-live.e2e.test.ts --no-watch --maxWorkers=1`
- Expected (AC-021): a turn on a model the live read reports blocked fails, and the failure is classified as `usage_limit`. The router (Sonnet 5.5) then proposes Grok, auto-approve switches, and one request is recorded as `answered`.
- Observed (`API-01-live.log:51,60`):
  - The only blocked model on the node was AutoByteus-native `kimi-k3` ("no balance left").
  - The turn failed with Kimi HTTP 429 "insufficient balance": `TURN_FAILED` `LLM_PROVIDER_ERROR`, `error_kind:null`.
  - No `ERROR_CLASSIFIED` arrived within 45 s, so there was no `usage_limit_reached`, no router request, and no `SWITCH_PROPOSAL_UPDATED`.

### Scenario basis

- The scenario is supported: a system event, a runtime usage failure. D-10 (founder: "any model which is blocked … like fable") makes it the approved live proof.
- The independent trigger is real: a real provider refusal on a model the node's live read reports blocked.

### Origin trace

1. **Trigger.** `UsageLimitDetector` publishes only on a terminal `ERROR` with `error_kind: usage_limit`, or on a late `ERROR_CLASSIFIED` (`run-events/detectors/usage-limit-detector.ts:17-23`).
2. **Classifiers that exist:**
   - Codex sets `error_kind` from its own signal (`backends/codex/events/codex-error-kind.ts`).
   - Claude, Antigravity and ACP install `LateUsageLimitClassification`, which asks the live read after a terminal error (`backends/{claude,antigravity,acp}/backend/*-agent-run-backend.ts`; `shared/late-usage-limit-classification.ts`).
3. **The native AutoByteus backend has neither.** `backends/autobyteus/events/autobyteus-stream-event-converter.ts` maps `ERROR_EVENT` → `ERROR` with no `error_kind`, and the backend installs no late classification.

   That is why `kimi-k3` is reported blocked by the live read but its failure is never classified.
4. **Not changed by this ticket.** `git diff --stat d3474a7b99..HEAD` over `agent-execution/backends`, `run-events/detectors` and `autobyteus-ts/src` is empty.
   - 314's design deliberately leaves "the classification of usage limits (646 R-16)" alone (`design-spec.md:127`).
   - 646 listed "AutoByteus-native provider rate limits (API keys)" as Out Of Scope (`tickets/done/usage-limit-fallback-646/requirements-doc.md:47`).
   - The native usage work is FU-001.
5. **Where the two documents meet.** AC-021's precondition is "a model the live read reports blocked". The preserved classification boundary covers only the Codex, Claude, Antigravity and ACP runtimes. So AC-021 is satisfiable only when the blocked model is on a classified runtime.

   At test time the only blocked model was native. The requirement does not say what then: it names only "no model blocked → Not Tested".

### Classification

- **Not an implementation defect.** The 314 code paths behave as designed; nothing reached the router.
- **Not a test defect.** The test executes AC-021 faithfully. Keep the assertion and the red case until the decision.
- **Not a review gap in the changed code.** The missing classification is in unchanged code the design scoped out. The mismatch is between AC-021's precondition and that preserved boundary. Round 1 did not cross-check the two, and I note this for the record.
- **Classification: `Requirement Gap`**, owned by the Solution Designer. A pre-existing gap blocks an in-scope acceptance criterion as written, so per ticket-scope it is not a follow-up. The Solution Designer decides one of:
  - (a) Narrow AC-021's precondition to a blocked model on a runtime whose failures are classified (Codex, Claude, Antigravity, ACP). A native-only block is then `Not Tested`, like "none blocked", and the simulated checks stand.
  - (b) Make native usage-limit classification a prerequisite Task or bring it into scope. For example, install the existing `LateUsageLimitClassification` in the native backend, which reads the same live block. This changes 646's out-of-scope decision and touches FU-001, so it needs the founder's word.

  No source or test change is required before that decision.

### Result

- Failure-origin review result: **Requirement Gap**, F-314-01. Recipient: `/solution_designer`.
- Round-1 source review: still Pass (CRR-001, 10.0/10, CR-001 Low open). Nothing in it is reopened.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/model-router-outcome-feedback/requirements-doc.md` (REQ-008…023, AC-008…029, D-decisions)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (I-05…I-07, I-13, I-20 as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (to SR-013)
- Design Spec Reviewed As Context: `design-spec.md` (contracts A–F, DS-001…009, ownership map, Dependency Rules, file mapping, design walk)
- Supplemental Task Artifacts Reviewed As Context: `handoff-architecture-review.md` (final clarification: API/E2E owns built-server and browser probes and fixtures), `ui-brief.md`, Product `ui-ux-spec.md` by reference, `follow-ups.md`
- Relevant Solution Revision IDs: SR-013
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002 (Pass; AR-004, AR-005, AR-007 b, AR-008, AR-009)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: IR-001 from `/implementation_engineer`, diff `d3474a7b99..5bed69f981`, handoff and evidence at `9b404e7b5c`
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. 197 files changed, +2015/−3818. The change touches a persisted-data migration, a new wire event across three stream mappers and the presentation contracts, owner-transition lifecycle calls and the delegation launch order. No correction.

## Review Scope

- Changed implementation and behavior reviewed:
  - Contract B: the router request record and log. One finish point in `ModelRouter.ask`, end codes, `lastFailedRequest`, paging.
  - Removal of the used-up memory (D-13): live `blocked` in the launch check and resolver, and `withoutLaunch(failed)` in the chooser.
  - The owner switch of the router's run (AC-018; AR-008, AR-009): `switchStoredRun`, `changeLaunch`, `ensureOnce` retry, `switchRuntimeInPlaceAsOwner`.
  - Contract F: in-memory switch-proposal state with `revision`, the `SWITCH_PROPOSAL_UPDATED` event, the no-state read, and `dropFor` on continue.
  - Migration `20261216_remove_old_model_routing_logs`.
  - Web: the request list, status strip, failure card router line, picker, and the handler and parser.
  - Removals: `taskKind`, Overview, decision log, switch records, proposal log, statistics, and the decision drafts.
- Files and areas reviewed:
  - Server:
    - `model-routing/domain/{router-request,runtime-request}.ts`
    - `model-routing/stores/router-request-log.ts`
    - `model-routing/services/{model-router,model-router-agent,model-routing-sessions,fallback-chooser,switch-proposals,model-routing-binding}.ts`
    - `model-routing/model-routing-settings.ts`
    - `compositions/{model-routing,run-events}-composition.ts`
    - `agent-execution/turn-failures/turn-failure-claims.ts`
    - `agent-execution/services/{agent-run-service,standalone-agent-run-lifecycle-service,standalone-in-place-runtime-switch}.ts`
    - `run-history/services/agent-run-runtime-switch-commit.ts` (the `unchanged` rule)
    - `launch-preferences/{launch-usability-check,launch-fallback-ports}.ts`
    - `agent-collaboration/collaborators/{collaborator-launch-resolver,collaborator-admission,catalog-delegation}.ts`
    - `available-agent-runtimes/usage-limit-model-matching.ts`
    - `run-events/listeners/usage-limit-listener.ts`
    - the migration and its registry and order
    - GraphQL `model-routing.ts`
    - the event plumbing: `switch-proposal-payload.ts`, the stream mapper, the collaboration adapter and projector, the team event, and the presentation-contracts schema
  - Web:
    - `ModelRoutingDecisions.vue`, `ModelRoutingRequestRow.vue`, `TurnFailureRouterLine.vue`, `TurnFailureSegment.vue`, `TurnFailureSwitchPicker.vue`
    - `switchProposalHandler.ts`, `switchProposalState.ts`, `switchProposalReading.ts`
    - `messageParser.ts`, `messageTypes.ts`
  - Tests: the changed test list against the Test Impact Plan and the catalog.
- Explicit exclusions:
  - Built-server, browser and peer probes and their fixtures: API/E2E owns them by agreement (`handoff-architecture-review.md`).
  - Generated `dist` and `generated/graphql.ts`: checked only through the handoff's IMP-01 and IMP-10.
  - Localization word choice: Product-owned.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes. REQ-008…023, D-1', D-3', D-5', D-7…D-24.
- Design spec's use cases and production paths verified against the implementation: Yes. See the table.
- Design review report and round confirmed: ARCH-REV-002 Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None.
- Remaining material ambiguity: None.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / New Evidence |
| --- | --- | --- | --- |
| UC-001 usage limit → switch or propose | Confirmed | `UsageLimitListener` → `FallbackChooser.choose`. `withoutLaunch(failed)` excludes the failed launch for the router, the history pick and the node pick (REQ-010). `no_fallback.blockedNow` feeds `noFallbackText`. `routerFailure` is `{code, detail}` | — |
| UC-002 delegation layers | Confirmed | `LaunchUsabilityCheck`: a candidate the live read reports blocked gets `reason:"blocked"`. The inherited launch is checked against the facts and gets `usedUp:true`. The resolver's `fallbackLaunches` keys on `reason === "blocked"` or `usedUp` (REQ-011, D-13 b) | — |
| UC-003…UC-005 request record, outcomes, list | Confirmed | `ModelRouter.ask` is the single finish point. The order is TURNED_OFF, ROUTER_CHANGED, refusal, NOT_ACTIVE, then session and carry. It appends once, in a try/catch. The record's schema refine holds answered ⇔ no reason ⇔ choices. `page` uses a cursor `[endedAt, requestId]` with kind and outcome filters. GraphQL validates limit, kind and outcome | — |
| UC-006 status after a launch change | Confirmed | `status()` gives `lastFailedRequest` only when the record's runtime and model match the current router launch (AR-007 b). `latestCounting` skips cancelled and NOT_ACTIVE | — |
| UC-007 router launch change (AC-018) | Confirmed | `setRouterLaunch` → `cancelRequests("ROUTER_CHANGED")` → `routerLaunchChanged` → `switchStoredRun` (serialized). `changeLaunch` unwatches before the owner's Stop (AR-008), then `switchRuntimeInPlaceAsOwner`. A settings-only change commits on the same `runId`, because `commitRunRuntimeSwitch` returns `unchanged` only on deep-equal metadata (AR-009). `already_switched` or a refusal → `create`. A save failure is logged, and the next request retries through `ensureOnce` | — |
| UC-008 unmatched scoped limit | Confirmed | `resolveLimitCoverage` sets `covered` without the all-ids fallback (D-1') | — |
| UC-009 migration | Confirmed | It removes only `events_*.jsonl` under `run-events/` and `(decisions\|switches\|proposals)_*.jsonl` under `model-routing/`, so `router-requests_*` stays. It removes the empty `run-events` dir. ENOENT is tolerated, any other error reports FAILED and retries at startup. It is registered and last in `released-migration-order.json` | — |
| UC-011, UC-014, UC-015 removals and run settings | Confirmed | `taskKind`, decision drafts, Overview, statistics, the View decision link and the task-kind tag are removed. The GraphQL `modelRoutingDecisions` and `modelRoutingStatistics` queries are replaced by `modelRoutingRequests` | — |
| UC-016 card router line, no polling | Confirmed | `SwitchProposals.propose`: interim `asking` (rev n+1 on the same turn) → publish → `choose` → `ready` (rev+1), or dropped when no longer needed. The composition publishes through `getActiveRun(runId)?.run.publishEvent` and `onContinued` → `dropFor`. The no-state read returns rev 0. The web keeps the highest revision, ignores continued cards, and the segment reads once with a stale guard | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, REQ-010 | System | runtime | a usage limit on a run's turn | `usage_limit_reached` | Normal | listener → chooser → switch or propose | never re-proposes the failed launch | requirements UC-001 | Supported Normal | Use |
| S-2 | UC-002, REQ-011 | User | delegating agent | delegate while a default model is blocked | delegate tool | Explicit Edge | resolver → check → route → fallbackLaunches | history, then the inherited launch | D-13, 646 DEC-004 | Supported Explicit Edge | Use |
| S-3 | UC-007, AC-018 | User | person | change the router's runtime, model or settings | Settings → Model Routing | Normal | settings → switchStoredRun → changeLaunch | same run switched in place; old process stopped | AR-008, AR-009 | Supported Normal | Use |
| S-4 | UC-016 | User | person | see the router's suggestion or failure on the failed turn's card | conversation card | Normal | event stream, or one read when no state exists | newest revision shown; no polling | Contract F | Supported Normal | Use |
| S-5 | UC-003…006 | User | person | see router requests and the last failure | Settings → Requests, status | Normal | GraphQL → `RouterRequestLog.page` / `status()` | filtered pages; failure line only for the current launch | Contract B | Supported Normal | Use |
| S-6 | UC-009 | Operational | app start | upgrade past 314 | startup migrations | Normal | registry → migration | retired logs removed; active logs kept | D-20 | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The new `SWITCH_PROPOSAL_UPDATED` member was inserted between TURN_FAILED's doc comment and `TURN_FAILED` | Engineering contract: wire and event docs | — | The TURN_FAILED doc now documents SWITCH_PROPOSAL_UPDATED. TURN_FAILED has none, and the new event has no doc of its own | `agent-run-event.ts:48-52`, `agent-presentation-contracts/src/agent-presentation-message-dtos.ts:109-113` | Promote | This ticket | CR-001 Low, category 8 |
| C-02 | Clearing the router launch (`current` null) would leave the old process running | S-3 | — | `setRouterLaunch` always validates a non-empty runtime and model (`model-routing-settings.ts:211-225`), so `current` cannot be null after a successful write | code | Reject | — | Not reachable |
| C-03 | A settings-only change could be refused as `unchanged` and start a new run | S-3, AR-009 | person changes the thinking level | `commitRunRuntimeSwitch` returns `unchanged` only when the metadata is deep-equal (`agent-run-runtime-switch-commit.ts:61`). A changed `llmConfig` commits | code | Reject | — | Behavior matches AR-009 |
| C-04 | `page` returns an empty page if the cursor row aged past 90 days between clicks | S-5 | — | Rows after the cursor are older than the cursor, so they are past retention too. Empty is the correct answer | `router-request-log.ts:40-75` | Reject | — | Correct by ordering |
| C-05 | `switchStoredRun` → `create` starts a new run when the switch is refused (for example a quick second change) | S-3 | — | The design decides it (UC-007: "a new run"; handoff residual "A quick second change may replace the run by design") | design-spec.md:892 | Reject | — | Approved behavior |
| C-06 | Checker: new edge `components/conversation → components/settings/model-routing` (`TurnFailureRouterLine.vue` → `modelRoutingPresentation.ts`, `modelRoutingNames.ts`) inside the existing web depth-3 cyclic group | Principle 11, 10 | — | The base already has the same folder direction (`conversation/segments/TurnFailureSegment.vue`, `runtimeSwitchNotice.ts` → `settings/model-routing/availableAgentRuntimesPresentation`). The imported files are leaves that import only `types/modelRouting`, the contracts package and a chat catalog composable, so there is no file-level cycle. Group membership is unchanged and there is no new pair. Reuse keeps one owner of the failure words (Principle 10) | `IMP-14-cycles3.log`, imports read | Reject | — | The disposition recorded in the handoff holds. The surrounding folder debt is pre-existing |
| C-07 | Checker: new edge `services/agentStreaming/handlers → services/runContinuation` (`switchProposalHandler.ts` → `switchProposalState.ts`) not listed in the Dependency Rules (handler → protocol and segment types) | Principle 11, 10 | — | `switchProposalState.ts` imports only types. One `applySwitchProposal` serves both the event and the read (one owner of "keep highest revision"). No file-level cycle; no new pair | `IMP-14-cycles3.log`, `switchProposalState.ts:1-2` | Reject | — | Pass — deviation recorded in the handoff (warning disposition 2), reason holds |
| C-08 | Checker: new edge `api/graphql/types → model-routing/domain` | Dependency Rules | — | The design lists GraphQL as an importer of `router-request.ts`. Type-only | design-spec Dependency Rules | Reject | — | Planned edge |
| C-09 | Comment wording "an blocked skip" | — | — | Grammar only; meaning is clear | `collaborator-launch-resolver.ts:112,313` | Reject (nit noted under CR-001) | — | Not an unclear comment |
| C-10 | `model-router.ts` grew 312 → 352 lines, over 220 | file size | — | It is the design's single finish point. The growth is the coded finish and record. Under 500 | wc | Reject | — | Owner-appropriate growth |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table above. Cancellation and late answers: `cancelRequests(code)` finishes open requests once, and a late answer after a cancel finds no open session. Interrupted or cancelled router turns → STOPPED. Contract F publish is fire-and-forget in a try/catch, and the continue path drops state without an event | — |
| Matches behavior-defining supplements | 1 | Pass | Product UI rendered preview IMP-09 (ten screenshots). Request row, status strip and router line match the UI brief | — |
| Data contract | 2 | Pass | `RouterRequestRecord` written once, read by page, status and GraphQL without remapping. The strict `SWITCH_PROPOSAL_UPDATED` schema matches the 3-key launch objects produced by the history and node picks | — |
| Persisted-data transition | 2 | Pass | `Migration Required` (D-20). Mechanics as designed. No dual read of old logs | — |
| Reusable owned structures | 2 | Pass | `SealedJsonlLog` reused for the request log | — |
| Shared-structure tightness | 2 | Pass | `usedUp` only on `InheritedLaunchVerdict`; candidates carry `reason:"blocked"` (SR-013) | — |
| Data-flow spine preserved | 3 | Pass | DS-001…009 traced. Publish lives in the composition (DS-008), and `onContinued` → `dropFor` is wired there | — |
| Off-spine concern clarity | 3 | Pass | Retention (`removeExpired`) runs at composition start. Failure logging stays off the chooser's line | — |
| Task design health | 4 | Pass | Design health preserved | — |
| Ownership boundaries | 4 | Pass | One finish point (`ask`). Settings owns the save and the agent owns the switch (AR-008). `SwitchProposals` owns state and revision; the composition owns publishing. agent-execution imports nothing from model-routing (AR-005) | — |
| Existing capability reuse | 4 | Pass | The owner switch goes through `AgentRunService` and the lifecycle `switchRuntimeInPlace` | — |
| Repeated coordination | 4 | Pass | Routing-off and ask checks moved out of the chooser into `ModelRouter` | — |
| No duplication | 4 | Pass | `applySwitchProposal` shared by the read and the event | — |
| Empty indirection | 4 | Pass | `switchRuntimeInPlaceAsOwner` is the design's owner boundary (Dependency Rules forbid reaching the lifecycle directly) | — |
| Authoritative Boundary Rule | 4 | Pass | `ModelRouterAgent` uses only `AgentRunService` methods | — |
| Dependency graph | 5 | Pass — deviation recorded, reason holds | `IMP-14-cycles3.log`: base `d3474a7b99` → `5bed69f981`, new reciprocal pairs 0, cyclic group membership unchanged. Three in-group edges disposed in C-06…C-08 | — |
| Visible dependencies | 5 | Pass | `routerLaunchChanged`, `cancelRequests`, `publish` and `onContinued` are injected by compositions | — |
| Interface clarity | 6 | Pass | `modelRoutingRequests(limit, before, kind, outcome)` has one subject, with validated enums | — |
| SoC / file responsibility | 7 | Pass | — | — |
| File placement | 7 | Pass | Migration in its own folder. `switchProposalState.ts` is a pure leaf service | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming | 8 | Fail | CR-001 | Move the doc comments |
| Patch-on-patch | 9 | Pass | The cycle fix (4293d02a5f) reshaped placement instead of wrapping | — |
| Test scenarios clear | 11 | Pass | New: `router-request-log`, `propose-runtime-and-model`, `agent-launch-history`, migration, AC-010 and AC-018 regressions | — |
| Fixtures reusable | 11 | Pass | `model-routing-fixtures.ts` and `turn-failure-fakes.ts` updated in place | — |
| No stale tests | 11 | Pass | Exhaustion, person switch recorder, decision log and record tests are removed. `exhaustion` was renamed to `used-up` | — |
| Test Plan: outside picked groups | 11 | Pass | None. All changed tests fall in the plan's groups (llm-providers, runtime-management, runtime-switch, collaboration, remote-collaboration, migrations, streaming, conversation-view, run-settings, app-runtime) | — |
| Test Plan: placement and names | 11 | Pass | New files sit in existing group folders with descriptive names | — |
| Test Plan: catalog check | 11 | Pass | `pnpm check:test-catalog`, run by me at `5bed69f981`: "3654 test files in 65 groups, 718 folder lines; OK" | — |
| API/E2E readiness | 11 | Pass | The handoff lists the probes and fixtures API/E2E owns, plus ASM-001, AC-021 and the iOS demo build | — |

## Source File Size And Structure Audit

Changed implementation source over 220 lines (`dist` and generated files excluded). Each file was checked for SoC/ownership and placement: all Pass. None is over 500, so all are `Pass` on the `>500` check.

| Source File | Lines before → after | `>220` delta |
| --- | --- | --- |
| `agent-execution/services/agent-run-service.ts` | 479 → 484 | +5, owner method |
| `agent-collaboration/execution/task/task-delegation.ts` | 486 → 472 | shrinks |
| `compositions/build-studio-server.ts` | 450 → 449 | — |
| `agent-collaboration/collaborators/collaborator-launch-resolver.ts` | 459 → 448 | shrinks |
| `web services/agentStreaming/protocol/messageTypes.ts` | 431 → 435 | +4 |
| `model-routing/services/model-router.ts` | 312 → 352 | +40, finish point (C-10) |
| `model-routing/model-routing-settings.ts` | 240 → 248 | +8 |
| `web agentStreamMessageProjector.ts` | 268 → 271 | +3 |
| others listed in the run | shrink or flat | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No reader of the old logs; the migration is the only touch |
| No legacy old-behavior retention | Pass | Exhaustion memory, `exhaustedDetail` and `PROCESS_RUNTIME_EXHAUSTION` are removed |
| Dead code removed | Pass | `routing-decision-draft.ts`, `person-switch-recorder.ts`, `runtime-exhaustion-view.ts`, `run-event-log.ts`, `routing-statistics.ts` and the stores are deleted |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the router request log, the removed decision and statistics views, and the switch-proposal event change documented behavior. The diff already updates the model-routing doc section (SwitchProposals, revisions).
- Files or areas likely affected: delivery to confirm the server model-routing docs and the Settings → Model Routing user docs at sync.

## Additional Material Premise Validation

None new or reclassified. ARCH-REV-002 premises AR-004, AR-005, AR-007 b, AR-008 and AR-009 are `Confirmed` in code (UC table).

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 9.5 | CR-001 (Low) |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: **10.0/10**. The average is 9.95 to two decimals. The pass bar is met in every category.

## Findings

### CR-001 — Low (category 8): TURN_FAILED's doc comment now documents SWITCH_PROPOSAL_UPDATED

- Protects: the wire and event contracts' readability (Contract F, the presentation contracts).
- Candidate: C-01.
- Problem: the new member was inserted between `TURN_FAILED`'s doc comment and `TURN_FAILED`:
  - `autobyteus-server-ts/src/agent-execution/domain/agent-run-event.ts:48-52`
  - `autobyteus-agent-presentation-contracts/src/agent-presentation-message-dtos.ts:109-113`

  As a result, hovering `SWITCH_PROPOSAL_UPDATED` shows the failed-turn text, `TURN_FAILED` loses its doc, and the new event has none of its own. The same insertion pattern appears at the other mirrors: `services/agent-streaming/models.ts`, `agent-team-execution/domain/team-agent-event.ts` and web `messageTypes.ts`; check each.
- Required action: move each insertion above the TURN_FAILED doc comment, or below `TURN_FAILED`. Give `SWITCH_PROPOSAL_UPDATED` a one-line doc, for example "Contract F: the failed turn's switch-proposal state, newest revision wins". Then rebuild the contracts `dist`. While there, fix the grammar nit "an blocked skip" → "a blocked skip" (`collaborator-launch-resolver.ts:112,313`).
- Why this is proportionate: a comment-only move, with no behavior change.
- Classification: Low; it does not block the pass. Owner if fixed: `implementation_engineer`, fixable with any later source change or at delivery.

## Follow-ups

- Follow-ups this review added: None. The pre-existing module-pair debt is already FU-003.

## Classification

Pass. CR-001 is an open Low the pass carries.

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule), then `/implementation_engineer` (informational).

## Residual Risks

- The implementer records one reviewed residual: if the listener fails before it creates a state, an early card may stay on "choosing" until reload. The no-state read caps it with `askUntil` and the `settledProposalFor` 60 s wait.
- Publishing reaches only `getActiveRun(runId)`. An inactive or remote member gets the state through the one read on open. API/E2E should cover Team/Org members, a second screen and reload, as the handoff lists.
- ASM-001 (a real stored router run across launch changes, with and without routing on), AC-021 (live limits, test vault only, `env -i`), and the iOS demo `--build` on a suitable host remain for API/E2E.
- Delivery must run `pnpm check:module-cycles` without `--ticket` on the integrated commit (TESTING.md).

## Latest Authoritative Result

- Latest result (round 7, CRR-007): **Pass**, a Contract F re-audit of IR-004 (SR-016, SR-017; AC-030), 10.0/10, no findings. Recipient: `/api_e2e_engineer` (resume). See the top section.
- Prior result (round 6, CRR-006): **Pass**, targeted delta review of IR-003, 10.0/10, no open findings. F-314-03 and F-314-04 are resolved. Recipient: `/api_e2e_engineer`. See the top section.
- Prior result (round 5, CRR-005): **API/E2E Failure-Origin Review: Local Fix** (implementation) for two failures. Recipient: `/implementation_engineer`. See the top section.
  - F-314-03: two new icons are not in the local bundle.
  - F-314-04: the card re-reads because it watches an object-identity root and lacks the usage-limit and no-state gates.
- Prior result (round 4, CRR-004): **Pass**, targeted delta review of IR-002, 10.0/10, no open findings. F-314-02 is fixed per SR-015, and CR-001 is resolved. Recipient: `/api_e2e_engineer`. See the top section.
- Prior result (round 3, CRR-003): **API/E2E Failure-Origin Review: Design Impact** (F-314-02, UL-33).
  - Origin: a native router turn failure reaches the router as `completed`, so it is recorded as `NO_ANSWER`. The shared input lifecycle's `failed` fact ignores the turn lifecycle's `TURN_FAILED` decision for the native error-answer shape.
  - Recipient: `/solution_designer`. See the top section.
- Prior result (round 2, CRR-002): **API/E2E Failure-Origin Review: Requirement Gap** (F-314-01, AC-021).
  - Origin: native AutoByteus failures are never classified as usage limits. This is pre-existing, unchanged, and outside 646's scope.
  - The AC-021 precondition does not exclude that runtime.
  - Recipient: `/solution_designer`. See the top section.

### Round 1 result (CRR-001, source review; still valid)

- Review Decision: **Pass**
- Review Entry Point: Implementation Review (Full Review, round 1)
- Supported Product Scenario Gate: Pass
- Material-Premise Gate: Pass
- Score: overall 10.0/10. Category 8 is 9.5 (CR-001 Low); all others 10.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - Checks reused from the handoff: IMP-01…15, at their recorded commits.
  - Check I ran: `pnpm check:test-catalog` (OK).
  - No base merge occurred, so no rerun plan applies.
