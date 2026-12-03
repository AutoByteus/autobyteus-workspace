# Design Review Report — autobyteus-22 (small follow-ups batch)

## Review Round Meta

- Upstream Requirements Doc: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/requirements-doc.md`
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md`
- Reviewed Design Spec: `…/design-spec.md` (docs commit `d7511d8b44`)
- Supplemental Task Artifacts Reviewed: `…/evidence/` (SD-B1..B4, SD-C1, SD-E1..E4), `…/follow-ups.md` (FU-001, FU-002), `…/handoff-SR-001.md`
- Relevant Solution Revision IDs: `SR-001`
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: Solution Designer handoff SR-001 (`Medium` / `High`), items A, B, C, D.1, D.2, E. D.3 is out of this round (DEC-005 pending); its design rows were read as context only.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: `1`
- Current-State Evidence Basis: worktree `fix/autobyteus-22-small-follow-ups` at `d7511d8b44` (base `origin/personal` `4a8c53c0f4`). Files opened are cited in the findings: `server-settings-service.ts`, `provider-relay-settings.ts`, `codex-thread.ts`, `codex-thread-notification-handler.ts`, `codex-turn-event-converter.ts`, `codex-agent-runtime-strategy.ts`, `claude-session-output-events.ts`, `claude-session-content-block-processor.ts`, `acp-session-launcher.ts`, `acp-error-message.ts`, `agy-stream-process.ts`, `agy-agent-run-backend-factory.ts`, `antigravity-cli-capability.ts`, `agent-run-command-coordinator.ts`, `configured-agent-execution-handle.ts`, web `localUserSubmission.ts`, `phoneConnectionWays.ts`, `phoneAccessStore.ts`, `NodeAccessNotice.vue`, `privateNetworkNodes.ts`, `isolatedBaselineEnv.json`, `launchEnvironment.mjs`, `serverRuntimeEnv.ts`, the watcher test, vitest `waitFor` (installed chunk `test.DNmyFkvJ.js`), launcher `commands.sh` L184–189.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: five independent deltas inside existing owners (~20 source files, no new subsystem, no persistence or wire-shape change) → `Medium`. Risk is `High` even without D.3: A changes which setting names count as secrets, and B changes turn lifecycle (Codex interrupt, Antigravity early stop) in four runtime backends.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed` for the approved intent. The design's target path for BEH-B3/B4 needs correction (AR-003); that is a design finding, not a basis contradiction.
- Approved requirements / intended behavior understood: Yes. REQ-A1/A2, REQ-B1..B4, REQ-C1/C2, REQ-D1/D2, REQ-E1/E2 are approved within the direction. REQ-D3 is pending DEC-005.
- Relevant existing behavior and evidence confirmed: Yes. Each item's current behavior matches the cited code. Two exceptions are noted under the statements below: the relay settings have no save-time value checks, and Grok and Antigravity failures arrive by the activation path, not as run ERROR events.
- Scope guardrail confirmed: Yes. In-scope UC-A1..UC-E1 (UC-D3 deferred); Out of Scope (sign-in flows, launcher behaviour, phone-way bridge exclusion, other fixed waits); Preserved Behavior Boundary (AC-A2, AC-B4, AC-D2b, AC-E2, the privacy invariant); Review Authority.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or preserved-behavior ID: `Yes` (AR-001 → AC-A1/BEH-A1; AR-002 → AC-B1/REQ-B3; AR-003 → AC-B5/REQ-B4, AC-B3/AC-B4; AR-007 → REQ-C1/AC-C1).
- Remaining material ambiguity: none in the approved basis.
- Statements about existing code the design relies on, checked at their cited lines:
  - A, `server-settings-service.ts` L104–108, L345–352, L402–404: correct. BEH-A1's "with their value checks" and AC-A1's alternate outcome assume that relay settings are checked at save time. **They are not.** All five relay/sandbox settings are registered without `valueValidation` (L310–319). `updateSetting` only applies `metadata.valueValidation` (L438–460). The relay values are checked only when read, at startup (`provider-relay-settings.ts` L53–77, which throws `PROVIDER_RELAY_SETTINGS_INVALID`; the doc comment says "it stops startup"). → AR-001.
  - B Codex, the handler at L100–120, `codex-agent-runtime-strategy.ts` L52–62 and `interrupt` at `codex-thread.ts` ~L262–275: correct. The design does not use two facts: `markTurnFailed` (L413–421) clears `activeTurnId`, and `interrupt` throws when `activeTurnId !== turnId`. It also omits that `turn/completed` with status `failed` produces its own ERROR in `codex-turn-event-converter.ts` L72–81. → AR-002.
  - B Claude, `claude-session-output-events.ts` L54–100: correct. The design says the synthetic assistant text is shown "if it is shown today". `claude-session-content-block-processor.ts` L26–34 projects every assistant text block, and nothing in `backends/claude` filters `is_api_error_message`/`<synthetic>`, so it is shown today. → AR-005.
  - B Grok, `acp-session-launcher.ts` L147–181 and `acp-error-message.ts` L22–26: correct.
  - B Antigravity, `agy-stream-process.ts`: correct. The design says S-B4 ends "→ backend factory → run ERROR → chat". That is not the path. The preparation rejects, `agent-run-command-coordinator.ts` L116–119 records `ACTIVATION_FAILED` with `toMessage(error)`, and the web shows a `LOCAL_SUBMISSION_ERROR` segment whose `details` is `error.toString()` (`localUserSubmission.ts` L243–255). Team members go through `configured-agent-execution-handle.ts` L187/L358 (code + message). Grok's `AgentCreationError` takes the same path. → AR-003.
  - C, test L150–163 and L355–390: correct. The catch-up block fakes `setTimeout`/`clearTimeout` (L373–375). → AR-007.
  - D.1, `NodeAccessNotice.vue` L11 and `needsText` (en L76): correct. D.2, `phoneConnectionWays.ts` L67–75 and `phoneAccessStore.ts` L121–138: correct. The launcher publishes this computer's Tailscale IP, else its LAN address, else `127.0.0.1` (`commands.sh` L184–189), so a node added from a code is at one of the addresses REQ-D2 names.
  - E, `launchEnvironment.mjs` L26–45 and `isolatedBaselineEnv.json`: correct. `serverRuntimeEnv.ts` L20–32 reads the same list, as the design's derived-consumer row says.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-A1 | User | Pass | Pass | Fail (value check has no owner) | Needs Correction | AR-001 |
| BEH-B1 | User | Pass | Pass | Fail (interrupt order; second ERROR producer) | Needs Correction | AR-002 |
| BEH-B2 | User | Pass | Pass | Pass (synthetic text left conditional) | Confirmed | AR-005 (Low) |
| BEH-B3 | User | Pass | Pass | Fail (activation path carries message only) | Needs Correction | AR-003 |
| BEH-B4 | User | Pass | Pass (agy argv not reproduced; AR-004) | Fail (S-B4 ends in "run ERROR"; details undeliverable) | Needs Correction | AR-003, AR-004 |
| BEH-C1 | Operational | Pass | Pass | Fail (prescribed wait moves the fake clock) | Needs Correction | AR-007 |
| BEH-C2 | Operational | Pass | Pass | Pass | Confirmed | — |
| BEH-D1 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-D2 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-D3 | User | N/A this round (DEC-005) | — | — | Not reviewed | SR-002 |
| BEH-E1 | Operational | Pass | Pass (U-002 reproduced, SD-E4) | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-B1..B4` | Pass | Pass | Pass | Pass (SD-B4's agy run used `-p`, not the server's argv; AR-004) | Pass (SD-B3 marked superseded) | — |
| `evidence/SD-C1` | Pass | Pass | Pass | Pass | Pass | — |
| `evidence/SD-E*` | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | design-spec "Task Design Health Assessment" | — |
| Root-cause classification is explicit and evidence-backed | Pass | A Missing Invariant; B Duplicated Policy; C/D/E local defects | — |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | moving the rule out of the 539-line file; `codex-thread.ts` net ≤ 0 | — |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | file mapping table | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Run `ERROR` event, new `code` value `RUNTIME_NOT_SIGNED_IN` (Codex, Claude) | Pass | Pass | Pass (Codex example; Claude walk) | Pass (SD-B1, SD-B2; web `exactKeys` unchanged) | Pass | Pass |
| Activation failure (Grok `AgentCreationError`, Antigravity startup rejection) → command failure → `LOCAL_SUBMISSION_ERROR` / team `AGENT_RUN_ACTIVATION_FAILED` | Fail (the contract claims `details` that this shape has no field for) | Pass | Fail (not walked; S-B4 shows a run ERROR instead) | Pass | Fail | **Fail — AR-003** |
| Server setting names (A) | N/A (names only, no shape change) | — | — | — | — | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-A | save a setting | Pass | Fail (the "value check" node has no owner) | N/A | Pass | Fail | Pass | Fail (AR-001) |
| S-B1 | Codex 401 | Pass | Fail | Pass | Pass | **Fail**: the order "emit, mark failed, interrupt" cannot run (`interrupt` needs the active turn), and `turn/completed` failed → `CODEX_TURN_FAILED` is not on the spine | Pass | **Fail (AR-002)** |
| S-B2 | Claude result | Pass | Pass | N/A | Pass | Pass | Pass | Pass (AR-005 Low) |
| S-B3 | Grok activation | Pass | Pass up to `AgentCreationError`; stops before the user sees it | N/A | Pass | Pass | Pass | Fail (AR-003) |
| S-B4 | agy start | Pass | Fail (ends in "run ERROR", not the activation-failure path) | N/A | Pass | Fail | Pass | Fail (AR-003) |
| S-D2 | Phone Setup kind | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| S-E | isolated launch env | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| C (test, no spine) | — | N/A | — | — | — | — | — | N/A |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `server-setting-secret-names.ts` | Pass | Pass | Pass | Pass | |
| Relay setting values (allowed runtime kinds) | Fail | — | Fail | Fail | AR-001: the save-time check needs the relay owner's own rule and text (`provider-relay-settings.ts`), not a second list in the settings service |
| `CodexThread` / `CodexSignInFailure` | Pass | Pass | Pass | Pass | sequence order: AR-002 |
| `readCodexAccountSignIn` | Pass | Pass | Pass | Pass | strategy and backend share one interpretation |
| `runtime-not-signed-in-error.ts` | Pass | Pass | Pass | Pass | |
| `phoneConnectionWays` | Pass | Pass | Pass | Pass | |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| backends → `agent-execution/domain` error owner | Pass | Pass | Pass | Pass | |
| `backends/codex` → `runtime-management/codex` | Pass | Pass | Pass | Pass | already an existing direction |
| `services/server-setting-secret-names.ts` | Pass | Pass | Pass | Pass | |

Owners receive their collaborators from the composition root; no new lookup or silent fallback: `Pass`. The Codex `unknown` reading keeps today's error. That is an explicit rule (REQ-B2), not behavior decided by absence.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `isSensitiveSettingName(key)` | Pass | Pass | Pass | Low | Pass |
| `runtimeNotSignedInError(runtime, runtimeText)` | Pass | Pass | Pass | Low | Pass |
| `readCodexAccountSignIn(client)` | Pass | Pass | Pass | Low | Pass |
| `isCodexUnauthorizedError(params)` | Pass | Pass | Pass | Low | Pass |
| Grok session profile `isSignInRequired(error)` | Pass | Pass | Pass | Low | Pass (follows the `isMissingSession` precedent) |
| `recognizeNodeKind({…, thisComputerAddresses})` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. No forwarding port or wrapper. `CodexSignInFailure` owns per-turn state and a sequence.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Not-signed-in classification | Pass | Pass | Pass | Pass | next to `agent-run-error-kind.ts` |
| Codex sign-in reading | Pass | Pass | Pass | Pass | extracted from the strategy |
| agy sign-in text | Pass | Pass | N/A | Pass | one matcher in `antigravity-cli-capability.ts` |
| Relay value check | Fail | Fail | — | Fail | AR-001 |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server settings | Pass | Pass | Pass | Pass | |
| agent-execution backends (4 runtimes) | Pass | Pass | Pass | Pass | each runtime traced (E-B1..B4) |
| web Phone Setup / node notices | Pass | Pass | Pass | Pass | |
| isolated launch | Pass | Pass | Pass | Pass | both readers named |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| not-signed-in text | Pass | Pass | Pass | Pass | |
| `account/read` interpretation | Pass | Pass | Pass | Pass | |
| non-secret setting names | Pass | Pass | Fail (literal copies) | Pass with AR-006 (Low) | |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `runtimeNotSignedInError` result `{code, message, details}` | Pass | Pass | Pass | N/A | Pass | |

Derived consumers of a changed structure listed with a decision for each: `Pass` (`isolatedBaselineEnv.json` → both readers).

One vocabulary: `Pass`. "signed in" matches `SignInReading`; the runtime names match the Agent Runtimes page (Codex, Claude, Antigravity, Grok).

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `server-setting-secret-names.ts` (new) | Pass | Pass | Pass | Pass | |
| `codex-sign-in-failure.ts` (new) | Pass | Pass | N/A | Pass | |
| `codex-thread.ts` (561, net ≤ 0) | Pass | Pass | N/A | Pass | |
| `server-settings-service.ts` (539, shrinks) | Pass | Pass | N/A | Pass | |
| watcher test (634) | Pass | Pass | N/A | Pass | the test file is not grown materially by condition waits |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| all new files in existing folders | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| inline sensitive-name rule | Pass | Pass | Pass | Pass | |
| counted-turn waits in watcher test | Pass | Fail (see AR-007) | Pass | Pass (replacement mechanism is AR-007) | |
| Claude no-login mapping | Pass | Pass | Pass | Pass | `CLAUDE_RUNTIME_AUTHENTICATION_FAILED` keeps other auth failures |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| all items | No | Pass | Pass | |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| node `.env` settings (A) | Not Affected | Pass | Pass | N/A | Pass | same writer; names only |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| commits 1–6 (one per item; D.3 later) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| B wire example | Yes | Pass | Pass | Pass | |
| B activation-failure example (Grok/agy) | Yes | Fail | N/A | Fail | AR-003 |
| D.1 text | Yes | Pass | N/A | Pass | |
| E doc outline | Yes | Pass | N/A | Pass | |
| C wait shape in the fake-timer block | Yes | Fail | N/A | Fail | AR-007 |

## Material Premise Validation (Only When Needed)

### P-001 — Codex ends the turn itself as `failed` after the interrupt was requested

- Related approved requirement or established contract: AC-B1 ("exactly one error for the turn").
- Relevant behavior ID(s): BEH-B1
- Initiating basis kind: `System`
- Independent product-supported initiating trigger: a user message to a Codex agent on a node without a Codex login (SCN-B1). The 401 retry sequence runs on its own (E-B1).
- Support evidence: SD-B1 shows the turn ending `turn/completed status: "failed"` after the retries. The design's own Risks section names "Interrupting a Codex turn while its last retry is in flight".
- Forward path: `error` 401 → `account/read` → interrupt requested. Codex answers `turn/completed` with `failed` or `interrupted` → `codex-turn-event-converter.ts` L72–81 emits `CODEX_TURN_FAILED` for `failed`.
- Lifecycle preconditions and material consequence: a second error segment for the turn, if Codex reports `failed`.
- Reachability: `Unclear` (no reproduction of the interrupt during the retry window).
- Review consequence / proportionate response: no new machinery is required. The design already claims to drop "the turn's own failure/interrupt ERROR", so AR-002 asks only that it name the producer that would emit it and the owner that drops it. The blocking part of AR-002 is the interrupt order, which does not depend on this premise.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| BEH-A1 "with their value checks" assumes save-time checks that do not exist | AC-A1 alternate outcome | AR-001 | Open |

## Review Decision

`Fail`

## Findings

### AR-001 — A: the save-time value check for the relay login-token settings has no owner (`High`, category 4)

- Type: `Design Impact`. Scope status: `Within Approved Scope`. Changes approved behavior: No.
- Protects: AC-A1's alternate outcome ("An unknown runtime in the list is refused with the relay setting's own message") and BEH-A1 ("with their value checks").
- Problem: S-A shows "→ value check → config", but no file in the mapping owns that check. Today the relay settings are registered without `valueValidation` (`server-settings-service.ts` L310–319), so `updateSetting` stores any value (L438–460). The only check runs when the value is read, in `parseRelayedNodeSettings` (`provider-relay-settings.ts` L53–77), which throws at startup. Once A opens these names, an owner can save `…_LOGIN_TOKEN_RUNTIMES=codex` from Settings, see "updated successfully", and the node then fails to start at its next restart with `PROVIDER_RELAY_SETTINGS_INVALID`.
- Required update: name the owner and the sequence. `ServerSettingsService.updateSetting` runs the setting's registered `valueValidation`. For `…_LOGIN_TOKEN_RUNTIMES`, that validation calls a per-value check exported by `provider-relay-settings.ts`, which already owns `LOGIN_TOKEN_RUNTIME_KINDS` and the message `…names '<x>'; allowed: …`. `parseRelayedNodeSettings` uses the same check, so the list and its text keep one owner. Also say what `…_LOGIN_TOKENS` accepts (for example `true`/`false`, or any value as today), and add the case to the test file mapped for A.
- Why proportionate: one registration and one exported function. It stops a saved typo from becoming a startup failure, which is the outcome AC-A1 asks for.
- Recipient: Solution Designer.

### AR-002 — B Codex: the not-signed-in sequence cannot run in the written order, and one ERROR producer of the turn is not on the spine (`High`, category 3)

- Type: `Design Impact`. Scope: `Within Approved Scope`. Changes approved behavior: No.
- Protects: AC-B1 (exactly one error; no further "Reconnecting…"; the user can send again) and REQ-B3.
- Problem:
  1. **Order.** The narrative says "emit one terminal ERROR, mark the turn failed, `interrupt(turnId)`". `CodexThread.markTurnFailed` (L413–421) sets `activeTurnId = null`. `CodexThread.interrupt` (~L262–275) throws when `activeTurnId !== turnId`. In this order the interrupt never reaches Codex. Codex keeps retrying for about 19 s with its later errors dropped, while the run already shows ERROR and has no active turn. The user's next message then starts a turn on a thread whose old turn is still running.
  2. **Second producer.** The design drops "later errors of that turn" in the notification handler. A failed turn's ERROR also comes from `codex-turn-event-converter.ts` L72–81 (`turn/completed` status `failed` → `CODEX_TURN_FAILED`). The handler passes `turn/completed` on (L54–59; it is not stale once `activeTurnId` is null), and it cannot drop that message without also dropping the turn's end. See P-001.
- Required update: write S-B1 in call order with one driver, `CodexSignInFailure` called by `CodexThread`. On `signedOut`, while the turn is still active: request `interrupt(turnId)`, then emit the one `RUNTIME_NOT_SIGNED_IN` ERROR and mark the turn failed. State what happens when the turn already ended or the interrupt request fails (the error is still emitted once and nothing more is done). List the turn's ERROR producers: the `error` notification, `thread/status/changed` error/failed (`CODEX_THREAD_STATUS_FAILED`), and `turn/completed` failed (`CODEX_TURN_FAILED`, converter). For each, name who drops it for a reported turn, for example the converter consulting the thread's reported turn. Also say how the asynchronous emission reaches the thread's listeners, since `emitLocalDerivedEvent` is private and `codex-thread.ts` must not grow.
- Why proportionate: no new mechanism. This fixes the order and names a path that already exists.
- Recipient: Solution Designer.

### AR-003 — B Grok/Antigravity: these runtimes reach the user as activation failures, whose shape has a message but no code or details (`High`, category 2)

- Type: `Design Impact`. Scope: `Within Approved Scope`. Changes approved behavior: No, if the design delivers AC-B5. Narrowing AC-B5 for activation failures instead would be a `Requirement Gap` for the user.
- Protects: AC-B5/REQ-B4 (runtime's own text in the error's details), AC-B3/AC-B4 (one error with the same meaning), AC-B6.
- Problem: the Data Contract covers only the run `ERROR` event. It says "Codex/Claude/Grok details are their error texts" and gives Antigravity's details text. S-B4 ends "→ backend factory → run ERROR → chat". In the code, both runtimes fail inside backend preparation:
  - A standalone run's command fails with `ACTIVATION_FAILED` and `toMessage(error)` (`agent-run-command-coordinator.ts` L116–119). The web shows a `LOCAL_SUBMISSION_ERROR` segment with `message` and `details = error.toString()` (`localUserSubmission.ts` L243–255), so the details repeat the message.
  - A team member or delegated agent fails as `AGENT_RUN_ACTIVATION_FAILED`/`COLLABORATION_AGENT_ACTIVATION_FAILED` with the message as its cause (`configured-agent-execution-handle.ts` L187, L358).

  Nothing in that path carries the runtime's text separately, so the design as written cannot meet AC-B5 for Grok and Antigravity, and S-B3/S-B4 stop before the user.
- Required update: walk the activation-failure path in the Data Contract for the standalone, team-member and delegated forms, with one example. Decide how the runtime's text reaches the user within the existing message-only shape, for example by appending it to the shared text: `"… for that node. (Grok Build: Authentication required: no auth method id provided)"`. For Antigravity, give the text without the URL (for example "Authentication required."). Alternatively, ask the user to narrow AC-B5 for activation-time failures. Correct S-B4's tail to the real path.
- Why proportionate: it changes text composition only and adds no new wire field.
- Recipient: Solution Designer.

### AR-004 — B Antigravity: the sign-in prompt is evidenced only for `agy -p`, not for the server's argv (`Low`, category 1)

- Evidence: SD-B4 ran `agy -p … --output-format stream-json` with stdout and stderr merged. The server spawns `--new-project|--conversation, --agent, --add-dir, --model, --input-format stream-json, --output-format stream-json, --dangerously-skip-permissions` (`agy-stream-process.ts` L58–66). BEH-B4's 60 s wait ending in the same "authentication failed or timed out" text makes it likely that the prompt also appears in that mode.
- Required update: in the Guidance for Implementation, require one reproduction with the server's argv in a disposable container (stdout and stderr recorded separately) before the matcher is relied on.

### AR-005 — B Claude: the synthetic "/login" assistant text is shown today; the design leaves it conditional (`Low`, category 10)

- Evidence: `claude-session-content-block-processor.ts` L26–34 projects every assistant text block. Nothing in `backends/claude` checks `is_api_error_message` or `<synthetic>`.
- Required update: state that it is dropped and where (the text projector or the content-block processor), so AC-B2's "one error" holds.

### AR-006 — A: the exemption set should use the existing name constants, not literals (`Low`, category 6)

- Evidence: the mapping lists the three names in the new file. The relay names are constants in `provider-relay-settings.ts` L8–10, and the design keeps `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY` in the settings service.
- Required update: import those constants (or move the context-tokens key into the new file and import it back), so that renaming a setting cannot silently re-hide it.

### AR-007 — C: the prescribed `vi.waitFor` moves the fake clock that the failing catch-up cases control (`Medium`, category 10)

- Type: `Design Impact`. Scope: `Within Approved Scope`.
- Protects: REQ-C1/AC-C1 (pass reliably, and still fail when the watcher is wrong; the mutation check).
- Problem: the catch-up block fakes `setTimeout`/`clearTimeout` (test L373–375). Vitest's `waitFor` calls `vi.advanceTimersByTime(interval)` on every check when fake timers are on (installed vitest, `test.DNmyFkvJ.js` ~L3380). A positive wait there therefore fires the catch-up timers (`PACKAGE_CATCH_UP_DELAY_MS`) that the test means to step by hand, so a case like "re-arms quietly once" can pass or fail for the wrong reason. The file's own `waitFor` helper (L152–158) polls with `setTimeout`, which is faked there, so it hangs in that block.
- Required update: name the wait that works under the block's fake clock. For example, poll the asserted condition with `setImmediate` (not faked) under a `Date.now()` bound (`Date` is not faked); that is a condition wait, not a counted number of turns. Keep `vi.waitFor` only outside fake-timer blocks.
- Why proportionate: the guidance changes, not the code shape.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 9 | AR-004 (Low) |
| 2 | Data Contract And Persisted-Data Transition | 7 | AR-003 (High) |
| 3 | Data-Flow Spine Inventory and Clarity | 7 | AR-002 (High) |
| 4 | Ownership Clarity and Boundary Encapsulation | 7 | AR-001 (High) |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9 | AR-006 (Low) |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 8 | AR-007 (Medium), AR-005 (Low) |

- Overall: `8.7/10`. Below the bar: categories 2, 3, 4 (High) and 10 (Medium).

## Classification

`Design Impact`. The design spec needs revision. All four blocking findings stay within the approved requirements. The alternative noted in AR-003 (narrowing AC-B5) would be a `Requirement Gap` only if the Solution Designer chooses it.

## Recommended Recipient

Solution Designer.

## Residual Risks

- E: `CHROME_DEVEL_SANDBOX` also reaches the embedded server's children in isolated instances. That is harmless for Chromium-based tools that launch with their own sandbox flags. This is contributor-only, not a finding.
- Antigravity: `agy-stream-process.ts` builds the `close` error from `stderrTail`, which will hold the OAuth URL. The rejection must come first and nothing may log that error. The design's "never logged or forwarded" covers this; the implementation tests should assert it.
- Codex: suppressing 401 retry notices while `account/read` runs also hides them for a signed-in node with a transient 401. Only the final error shows, which REQ-B2 permits.
- D.3 is unreviewed (SR-002).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (P-001 `Unclear` does not drive any new machinery)
- Score: overall `8.7/10`; below 9: category 2 (AR-003), 3 (AR-002), 4 (AR-001), 10 (AR-007).
- Notes: items D.1, D.2 and E pass as designed. A, B and C need the corrections above. The Low findings AR-004, AR-005 and AR-006 should be fixed in the same revision.
