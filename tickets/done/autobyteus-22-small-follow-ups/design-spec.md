# Design Spec — autobyteus-22 (small follow-ups batch)

## Solution And Approval Basis

- Current solution revision ID: `SR-004` (SR-002 after ARCH-REV-001; SR-003 adds the Antigravity availability-check path, DEC-009; SR-004 adds launch-check refusals (CR-001, DEC-010) and the glossary runtime names (DEC-011))
- Approved requirements baseline: `requirements-doc.md` at SR-002. Items A, B, C, D.1, D.2 and E were approved by the Solution Designer within the direction (SR-001, user informed 2026-12-03). The SR-002 refinements (BEH-A1 save-time checks, BEH-B4 current behaviour, REQ-B4/AC-B5 for start failures, DEC-008) were also approved by the Solution Designer within the direction, user informed 2026-12-03. Item D.3 (REQ-D3, AC-D3) **waits for the user's answer to DEC-005**. Its rows below are context only and are not to be implemented before a later revision records that answer.
- Behavior-defining supplements: none
- User approval of the design, when the direction requires it: `Not required`
- Design status: `Ready` for A, B, C, D.1, D.2 and E; `Blocked` (DEC-005) for D.3
- Canonical investigation-notes path: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/investigation-notes.md`
- Authorities read (2026-12-03):
  - `references/architecture-design.md`, `references/design-principles.md`, `references/project-documents.md`, `references/handoff.md`
  - project `DESIGN.md` (root)
  - `autobyteus-server-ts/docs/design/node_access_model.md` (NA-1, NA-3, NA-4, NA-6 and the scenario table, for D.3)
  - `TESTING.md` (machine load, file watching, Rule 12)
  - `docs/isolated-app-instances.md`
  - SR-002 also read: `design-review-report.md` (ARCH-REV-001)
- Project design-principle conflicts or discrepancies: none.
  - Under the PTM/Mac condition CON-002, `DESIGN.md`, `TESTING.md` and `RELEASE.md` may not change without the founder's yes. This design changes none of them.
  - No design case is added: no design mistake is fixed.

## Current-State Read

- **A — settings rule.** `server-settings-service.ts` (539 lines, over the 500-line limit) owns the sensitive-name rule (L104–108): `SENSITIVE_SETTING_NAME` plus one exact exemption, `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY`, which L154 also uses to register the setting.
  - `updateSetting` refuses a sensitive name (L402–404). It then runs the setting's registered `valueValidation` (L438–460).
  - The relay settings are registered without one (L314–321). Their values are checked only at startup, by `parseRelayedNodeSettings` (`provider-relay-settings.ts` L53–77), which owns `LOGIN_TOKEN_RUNTIME_KINDS` and the message `… names '<x>'; allowed: …` (E-A3).
- **B — Codex.** Ending the turn involves these pieces (E-B10):
  - The notification handler (L39–195) maps `error` notifications (`willRetry` → `diagnostic`, otherwise `terminal`, which also calls `markTurnFailed`). It maps `thread/status/changed` error/failed to `CODEX_THREAD_STATUS_FAILED`.
  - `turn/completed` passes to the turn converter. That converter emits `CODEX_TURN_FAILED` *instead of* TURN_COMPLETED when the status is `failed` (`codex-turn-event-converter.ts` L72–81).
  - `markTurnFailed` clears the active turn (`codex-thread.ts` L413–421). `interrupt(turnId)` requires that turn to be active (L264–277).
  - The lifecycle converter drops any `details` (L82–96).
  - `emitLocalDerivedEvent` is private (L525). `codex-thread.ts` is 561 lines.
- **B — Claude.** On a `result` with `is_error`, `resolveClaudeTurnTerminalError` returns `{code, message}`. `ClaudeSession.handleTurnSettled` (`claude-session.ts` L496–501, 525 lines) emits code `CLAUDE_RUNTIME_TURN_FAILED` with message `"<code>: <message>"`; the converter's `buildErrorPayload` (L96–102) carries no `details`. `processOrderedClaudeContentBlocks` projects every assistant text block, including the synthetic "Not logged in · Please run /login" message (E-B11).
- **B — Grok and Antigravity: start failures (E-B9).**
  - Grok: `AcpSessionLauncher` turns a `session/new` error into `AgentCreationError(describeAcpActivationError(label, error))` (L147–181). The session profile's `isMissingSession` hook (`acp-agent-session-profile.ts` L114) is the precedent for runtime-specific error recognition.
  - Antigravity: with the server's argv, agy refuses at once before `init` (`AgyStartupRefusedError`, reason "authentication failed or timed out"). There is no URL and no wait (E-B8, SD-B5). `agy-agent-run-backend-factory.ts` `lostSessionOr` (L44–46) already maps one startup refusal to its own error.
  - Both reach the user only as a message. A standalone run gets the command failure `ACTIVATION_FAILED` → web `LOCAL_SUBMISSION_ERROR`. A team member or delegated agent gets `describeActivationFailure(error).description` (`"<code>: <message>"` when the error has a `code`).
  - `antigravity-cli-capability.ts` L57 owns `AGY_SIGN_IN_PATTERN` for `agy models` output.
- **C.** In `agent-package-folder-watcher.test.ts`:
  - `waitFor` (L152–158) polls with `setTimeout`. `settle` (L160–163) runs `whenReady` followed by 20 `setImmediate` turns.
  - The catch-up block fakes `setTimeout` and `clearTimeout` (L373–375). Its `untilIdle` takes up to 200 turns, and `advance` runs the fake clock followed by 50 turns (L380–384); that counted tail is the one that fails 4/10 on the HDD (SD-C1).
- **D.1.** `NodeAccessNotice.vue` L11 passes `row.name` into `nodes.nodeCode.needsText`.
- **D.2.** `phoneConnectionWays.ts` L67–75 `recognizeNodeKind`; `phoneAccessStore.ts` L121–138.
- **D.3.** `network-admission.ts` L82–97; facts from `NodeNetworkService` through `NetworkAdmissionFactsSource`.
- **E.** `launchEnvironment.mjs` L26–45 passes only the names in `isolatedBaselineEnv.json` (read also by `serverRuntimeEnv.ts` L20–32). Chromium prefers the build's own `chrome-sandbox` (E-E2).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium` (confirmed by ARCH-REV-001)
- Size rationale: five independent, small deltas, each inside its existing owner. About 20 source files plus tests. No new subsystem, no persistence, no wire-shape change.
- Architectural risk: `High`
- Risk rationale: two security boundaries change: which setting names count as secrets (A) and, after DEC-005, network admission (D.3). B changes failure handling and the turn lifecycle in four runtime backends (it interrupts a Codex turn).
- Escalation triggers:
  - a backend's failure path needs a wire-payload change beyond the optional `details` already in the web ERROR payload;
  - the shape of Codex's `codexErrorInfo` differs in the image's Codex;
  - D.3 needs a change outside the facts in `node-access`/`remote-access`;
  - any change under `scripts/public/docker/`.

## Architecture Investigation Evidence

- Investigation notes: E-A1..E-A3, E-B1..E-B11, E-C1..E-C3, E-D1..E-D3, E-E1..E-E3.
- Reproductions: `evidence/SD-B1`, `SD-B2`, `SD-B4`, `SD-B5` (agy with the server argv, SR-002), `SD-C1`, `SD-E1..E4`.

## Intended Change

- **A:** a small owner of "which setting names are secret", with exact exemptions taken from the settings' own constants. The two relay settings get save-time value checks owned by the relay settings module.
- **B:** one shared "runtime not signed in" text owner:
  - Codex and Claude raise it as a run ERROR with the runtime's text as `details`.
  - Grok and Antigravity raise it as a start-failure error whose message ends with the runtime's text.
  - Codex ends the turn with one sequence and one driver.
- **C:** the watcher test waits on what it asserts, with a wait that works under its fake clock.
- **D.1/D.2:** correct hint text; a container node at this computer's own addresses is recognised as "on this computer".
- **D.3** (blocked on DEC-005): admit this computer's Docker bridge subnets.
- **E:** pass `CHROME_DEVEL_SANDBOX` in isolated launches, and document the method.

## Change Scope (Mandatory)

- **SR-004 adds:** the launch check's signed-out verdict (`launch-usability-check.ts`), the Antigravity availability provider's `signedOut`, and glossary names in the shared texts.
- **In scope:** UC-A1, UC-B1, UC-C1, UC-D1, UC-D2 and UC-E1 (UC-D3 after DEC-005). Areas:
  - the server settings rule and the relay settings' save-time checks;
  - the failure paths of Codex, Claude, ACP (Grok profile) and Antigravity, with the Codex and Claude error converters' `details` pass-through;
  - one server test file;
  - the web node-access texts and the Phone Setup kind rule;
  - the node network admission facts (blocked on DEC-005);
  - the isolated launch baseline;
  - the contributor doc.
- **Derived consumers:**
  - `isolatedBaselineEnv.json` is also read by `serverRuntimeEnv.ts`. The server never reads `CHROME_DEVEL_SANDBOX`, so this is harmless.
  - `NetworkAdmissionFacts` (D.3) is read only by `NetworkAdmission`.
  - `ClaudeTurnFailure` is read by `claude-session.ts` and `claude-compaction-operation-tracker.ts` (code only). Adding an optional `details` changes neither.
  - The web ERROR payload already has `details` (`messageParser.ts` `exactKeys`).
- **Deliberately left alone:**
  - `scripts/public/docker/`. D.1 is text in the app.
  - The bridge exclusion for phone connection ways.
  - The Agent Runtimes page, and the DeepSeek Harness (ACP, API key).
  - The refusal texts of relayed nodes.
  - Settings → Agent Runtimes' availability reason and the application launch-configuration check (`application-launch-host-capability-validator.ts`): they keep the capability's text (not chat; SR-004).
  - Save-time checks of `AUTOBYTEUS_PROVIDER_RELAY_PEER` and `…_RELAYS`, and the cross-setting rule "the runtimes need a peer". These are pre-existing and only checked at startup (FU-003).
  - `TESTING.md`, `RELEASE.md` and `DESIGN.md` (CON-002).
- **Follow-ups:** FU-001, FU-002, FU-003.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Trigger | Target production path | Lifecycle boundary |
| --- | --- | --- | --- |
| BEH-A1 | `updateServerSetting` (GraphQL, Settings page) | resolver → `ServerSettingsService.updateSetting` → `isSensitiveSettingName` (new owner) → registered `valueValidation.normalizeForPersistence` (relay owner's normalizer) → config | one request |
| BEH-B1 | user message to a Codex agent | S-B1 below | one turn |
| BEH-B2 | user message to a Claude agent | SDK stream → synthetic assistant message (not projected) → `result` → `resolveClaudeTurnTerminalError` → `RUNTIME_NOT_SIGNED_IN` failure → `handleTurnSettled` → ERROR with `details` | one turn |
| BEH-B3 | first message / activation of a Grok agent | `session/new` → `-32000 Authentication required` → Grok session profile `isSignInRequired` → `RuntimeNotSignedInStartError(RuntimeKind.GROK_BUILD, text)` → start-failure path (S-B3) | run start |
| BEH-B4 | first message / activation (new or restored) of an Antigravity agent | factory `assertAvailable` → `agy models` → `AgyDiscoveryError(AGY_SIGN_IN_REQUIRED)` → factory: `RuntimeNotSignedInStartError(RuntimeKind.ANTIGRAVITY_CLI, null)` → start-failure path. Second path, when that check passes: agy spawn → pre-`init` refusal → sign-in matcher → `RuntimeNotSignedInStartError(RuntimeKind.ANTIGRAVITY_CLI, reason)` | run start |
| BEH-C1 | `pnpm test:unit` | the test waits on the asserted condition | test |
| BEH-D1 | Manage Nodes "Needs connecting" | `NodeAccessNotice` → `needsText` with the port | render |
| BEH-D2 | Phone Setup opens | `phoneAccessStore.readNetworkFacts` → `recognizeNodeKind` with this computer's addresses | panel load |
| BEH-D3 | container → desktop node request | `NetworkAdmission.admits` (blocked) | each request |
| BEH-E1 | `pnpm isolated-app start` | `buildIsolatedLaunchEnvironment` passes `CHROME_DEVEL_SANDBOX` | instance start |

## Relevant Supplemental Task Artifacts

The evidence files listed in the investigation notes' Supplemental Artifact Inventory, plus `SD-B5-*` (SR-002).

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (A, B, C, D) and `Cleanup`/docs (E).
- Current design issue found: `Yes` for A and B; `No` elsewhere.
  - A: the rule and its exemption live inside an over-limit file, and the relay values have no save-time owner.
  - B: four backends each word auth failures their own way.
- Structural triggers that fire:
  - **Responsibility overload / file over the limit (12).**
    - `server-settings-service.ts` (539): the rule moves out, so the file shrinks. Registering two validations adds two argument lines; the net change is still negative.
    - `codex-thread.ts` (561): it gains a sign-in-failure member and the call into it. The timed startup wait moves to `codex-thread-startup-gate.ts`, where it belongs (it times the gate's own promise), so the net change is negative.
    - `claude-session.ts` (525): one changed argument, same line count.
    - `server-settings-service.test.ts` (645): no new cases; new tests go in a new file.
    - `claude-session-event-converter.ts` (490) gains one line and stays under 500.
  - **Repeated coordination / derived data (11, 13).**
    - The not-signed-in text has one owner, `runtime-not-signed-in-error.ts`.
    - Codex's `account/read` interpretation has one owner (`codex-account-sign-in.ts`), used by the strategy and the backend.
    - Antigravity's sign-in wording has one matcher (`antigravity-cli-capability.ts`).
    - The relay values' rule and message have one owner (`provider-relay-settings.ts`), used at save time and at startup.
    - Claude's "no credential" has one predicate (`claude-session-output-events.ts`), used by the result classification and the text projection.
  - **Several kinds or forms (1):** four runtimes, each reproduced (E-B1, B2, B4, B8). Three forms of start failure (standalone, team member, delegated), each walked in the Data Contract.
  - **Behavior by absence (13):** the Codex claim needs an explicit `signedOut` reading. `unknown` or a failed read keeps today's behaviour; that is a deliberate rule (REQ-B2).
  - **Empty indirection (13):** none. `CodexSignInFailure` owns per-turn state and a sequence.
  - **Capability-area reuse (4):** the error owner lives in `agent-execution/domain`, next to `agent-run-error-kind.ts`.
- Deliberate deviations: none.
- Root-cause classification:
  - A: `Missing Invariant`.
  - B: `Duplicated Policy Or Coordination`.
  - C, D.1, D.2, E: `Local Implementation Defect`.
  - D.3: `Missing Invariant`.
- Refactor needed now: `Yes`, limited to:
  - moving the sensitive-name rule out of `server-settings-service.ts`;
  - moving the timed startup wait out of `codex-thread.ts` to keep it within its size.
- Intentional deferrals: FU-001, FU-002, FU-003.

## Terminology

The project glossary `GLOSSARY.md` applies.

- Terms used: *runtime*, *sign in / signed in*, *node*, *Docker node*, *desktop node*, *network admission*, *isolated instance*, *run start / activation*.
- Error code `RUNTIME_NOT_SIGNED_IN`.
- Runtime names come from `agentRuntimeName(kind)` (GLOSSARY.md, "no short forms"): Codex App Server, Claude Agent SDK, Grok Build, Antigravity CLI (DEC-011). No second name list.

## Legacy Removal Policy (Mandatory)

- Obsolete paths:
  - the inline sensitive-name rule;
  - for the no-login case: `CLAUDE_RUNTIME_AUTHENTICATION_FAILED`, `AGY_STARTUP_REFUSED: authentication failed…` and `Grok Build: Authentication required…`. Other failures keep their codes;
  - the fixed-count waits in the watcher test.
- Compatibility wrappers kept: `None`.

## Data Contract

There is no stored record and no change to a wire shape. Two existing shapes carry the error.

**1. Run `ERROR` event (Codex, Claude), during a turn.**
- New value for the existing `code` field.
- `details` is already a key of the web payload (`messageParser.ts` `exactKeys`). The Codex lifecycle converter and the Claude `buildErrorPayload` start passing a string `details` through (one line each).
- Writers: `CodexSignInFailure` (Codex) and `buildClaudeTurnTerminalErrorEvent` (Claude). Reader: web `ErrorSegment` (message, then details).

```json
{ "type": "ERROR", "payload": { "code": "RUNTIME_NOT_SIGNED_IN",
  "message": "Codex App Server isn't signed in on the node this agent runs on. Sign in to Codex App Server in Settings → Agent Runtimes for that node.",
  "details": "unexpected status 401 Unauthorized: Missing bearer or basic authentication in header, url: wss://api.openai.com/v1/responses, cf-ray: …",
  "error_scope": "turn", "error_effect": "terminal", "turn_id": "019…", "occurred_at": "…" } }
```

For Claude, `details` is `"Not logged in · Please run /login"`.

**2. Start failure (Grok, Antigravity): message only (DEC-008).**
- Writer: `RuntimeNotSignedInStartError` (extends `AgentCreationError`; **no `code` property**, so `describeActivationFailure` passes the message unchanged).
- Message: `"<shared text> (<Runtime> said: <runtime text>.)"`. Grok's runtime text is `"<error.message>: <error.data>"` when `data` is a string. Antigravity's is the refusal reason.
- Walked through each form:
  - **Standalone run:** `AgentRunCommandCoordinator` (L116–119) → `failCommand(…, "ACTIVATION_FAILED", toMessage(error))` → command ack → web `failLocalSubmission` → segment `LOCAL_SUBMISSION_ERROR`, message = the composed text. Its `details` repeat it, as for every start failure today.
  - **Team member:** `ConfiguredAgentExecutionHandle` L187 → `{ code: "AGENT_RUN_ACTIVATION_FAILED", message: describeActivationFailure(error).description }`, which equals the composed text.
  - **Delegated agent:** L358 → `CollaborationAgentActivationError(cause.code ?? "COLLABORATION_AGENT_ACTIVATION_FAILED", …cause.message)`, which carries the composed text.
- Examples:
  - Grok: `"Grok Build isn't signed in on the node this agent runs on. Sign in to Grok Build in Settings → Agent Runtimes for that node. (Grok Build said: Authentication required: no auth method id provided.)"`
  - Antigravity, availability check (the usual case): `"Antigravity CLI isn't signed in on the node this agent runs on. Sign in to Antigravity CLI in Settings → Agent Runtimes for that node."`
  - Antigravity, start refusal: `"Antigravity CLI isn't signed in on the node this agent runs on. Sign in to Antigravity CLI in Settings → Agent Runtimes for that node. (Antigravity CLI said: authentication failed or timed out.)"`

**Rules for both shapes.**
- No sign-in URL appears anywhere. With the server argv, agy prints none (SD-B5). The Antigravity runtime text is the `result.error` field only, never the stderr tail.
- `runtimeNotSignedInText(kind)` composes the first two sentences, naming the runtime with `agentRuntimeName(kind)`. Example: "Codex App Server isn't signed in on the node this agent runs on. Sign in to Codex App Server in Settings → Agent Runtimes for that node."

**3. Launch-check refusal (before a run exists), SR-004, DEC-010.** Existing shape `LaunchVerdict { usable: false, reason: "signed_out", detail }`; `detail` is embedded by several frames, which strip its final period and may append text. So the detail is one sentence ending with a period, from the shared owner: `runtimeSignedOutDetail(kind)` = "<Name> isn't signed in on the node the agent would run on (sign in to <Name> in Settings → Agent Runtimes for that node)."
- Writer: `LaunchUsabilityCheck.runtimeVerdict`. A runtime is signed out when its availability says so (new in-process field, below) or Model Routing's facts list it in `signedOutRuntimes` (as today). Both give the same verdict.
- In-process field: `RuntimeAvailability.signedOut?: true`. Writer: the Antigravity availability provider, when the capability's diagnostic code is `AGY_SIGN_IN_REQUIRED`. Readers: `LaunchUsabilityCheck.unavailableRuntimes` only. `reason` keeps the capability's fixed text, so Settings → Agent Runtimes (GraphQL maps only `runtimeKind`, `enabled`, `reason`) and the application launch validator are unchanged. Not stored, not on the wire.
- Walked through each frame (E-B13):
  - Delegation to a peer, `AGENT_CANNOT_RUN` (`remote-refusals.ts` L48–52), with routing state off: "The Agent Agy Agent on node \"beta\" cannot run there: Antigravity CLI isn't signed in on the node the agent would run on (sign in to Antigravity CLI in Settings → Agent Runtimes for that node), and Model Routing is off on node \"beta\"."
  - The same without routing state: the detail is used as is, ending with ")."
  - Delegation on the same node (corrected in SR-004, evidence-only, from API/E2E round 2): the target's own launch gets the same verdict. When the delegating run has an inherited launch that passes its check, the resolver falls back to it, and the detail appears in the fallback note, not in a refusal: "Agy Agent: its own default Antigravity CLI / <model> could not be used (<detail without the period>); it runs on <runtime / model> (inherited from the run)." (`collaborator-launch-resolver.ts`, `launch-configuration-notes.ts`). A refusal comes only when no fallback is usable.
  - Not covered: an inherited launch whose own runtime is signed out. The inherited layer keeps today's model check only, so it gives the model-list text ("The model list of Antigravity CLI could not be read: Not signed in on this node. Run `agy` to sign in. …"). That is outside this ticket's scenarios (DEC-013); see FU-006.
  - Collaborator add (`collaborator-launch-resolver.ts` L397/L400): "its default model cannot be used: <detail without the period>" or the detail itself.
  - Launch fallback notes (`launch-configuration-notes.ts` L41/L61): "<name>: <detail without the period>, so …".
  - Model Router request (`model-routing/services/routing-request-text.ts` L33): "(its <layer> <kind> / <model> cannot run now: <detail without the period>)". The text the router model reads keeps this frame unchanged and gets the new detail (AR-008).
  - With Model Routing's facts, any runtime (e.g. Codex App Server) gets the same detail instead of "Codex App Server is signed out."
- The verdict reason vocabulary is unchanged: `signed_out` already exists and is persisted where fallbacks are recorded. Records written before keep their old detail text; there is no migration, because it is display text.

**D.3 (blocked).** Adds an in-process field to `NetworkAdmissionFacts`: `dockerBridgeSubnets: string[]`.

**Persisted data:** `Not Affected`.

## Data-Flow Spine Inventory

| Spine | Scope | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- |
| S-A | Save a setting | `updateServerSetting` | config written or refused | `ServerSettingsService` | A |
| S-B1 | Codex turn auth failure | first 401 `error` (willRetry) | one terminal ERROR; turn interrupted | `CodexSignInFailure` (driven by `CodexThread`) | B |
| S-B2 | Claude turn auth failure | synthetic assistant message, `result` | one terminal ERROR | Claude turn tracker / session | B |
| S-B3 | Grok start auth failure | `session/new` error | start-failure message to the user | `AcpSessionLauncher` | B |
| S-B4 | Antigravity start auth failure | pre-`init` refusal | start-failure message to the user | `AgyAgentRunBackendFactory` | B |
| S-D2 | Phone Setup kind | panel load | kind + ways | `phoneAccessStore` | D.2 |
| S-D3 | Admission (blocked) | request | admit/refuse | `NetworkAdmission` | D.3 |
| S-E | Isolated launch env | `isolated-app start` | app env | `buildIsolatedLaunchEnvironment` | E |

## Primary Execution Spine(s)

**S-A.** In call order:
1. `updateSetting(key, value)` → `isSensitiveSettingName(key)`: false for the exempt names.
2. Editable check.
3. `normalizeSettingValueForPersistence`, which runs the registered `normalizeForPersistence`:
   - `…_LOGIN_TOKEN_RUNTIMES`: `normalizeLoginTokenRuntimesForPersistence`.
   - `…_LOGIN_TOKENS`: `normalizeLoginTokensForPersistence`.
4. `[false, message]` → refused, nothing saved. `[true, normalized]` → `config.set` → listed.

**S-B1.** One driver, `CodexSignInFailure`, owned by the thread. In call order:
1. A Codex `error` notification for active turn T arrives, with `willRetry: true` and `codexErrorInfo` (any variant, plain or object form) carrying `httpStatusCode: 401`.
2. The notification handler calls `thread.signInFailure.observeUnauthorized(T, params)` and returns no emission: the retry notice is not shown.
3. On its first call for T, `CodexSignInFailure` records `checking(T)` and starts the check without awaiting it (`void this.check(T, details)`). Later calls for T do nothing.
4. `check`: `reading = await readCodexAccountSignIn(thread.client)`, on the thread's own app-server client.
5. If `reading.state !== "signedOut"` (`signedIn`, `notRequired`, `unknown` or a failed read): record `passed(T)`. Nothing more happens; Codex's own terminal error shows later as today.
6. If `signedOut` but `thread.activeTurnId !== T`: the turn already ended and today's error was already shown. Record `passed(T)`; nothing more.
7. If `signedOut` and T is still active:
   1. Record `reported(T)` synchronously.
   2. `await thread.interrupt(T)` (T is still active, so the request is sent). A failure is caught and logged; the sequence continues.
   3. Emit one ERROR through the emitter the thread gave at construction (`(event) => this.emitLocalDerivedEvent(event)`): `{ code: RUNTIME_NOT_SIGNED_IN, message, details, error_scope: "turn", error_effect: "terminal", turn_id: T }`.
   4. Call `thread.markTurnFailed(T)`. It returns false if Codex ended the turn meanwhile; harmless, because the end was dropped (below).
8. Result: one error; Codex stops retrying; the run reaches ERROR status, from which the user can send again, as after any failed turn today.

**ERROR producers for turn T, and who drops each once T is `reported`** (all in the notification handler, which asks `signInFailure.isReported(turnId)`):

| Producer | Today | For a reported T |
| --- | --- | --- |
| `error` notification (any `willRetry`) | diagnostic or terminal ERROR | dropped (`noEmissionResult`) |
| `thread/status/changed` error/failed | `CODEX_THREAD_STATUS_FAILED` | dropped, with the turn ID resolved as today (event turn, else active turn) |
| `turn/completed` (`failed` → `CODEX_TURN_FAILED`; `interrupted` → TURN_INTERRUPTED) | via the turn converter | the native message is dropped (`noEmissionResult`) |

- Dropping T's `turn/completed` loses no turn end. The `RUNTIME_NOT_SIGNED_IN` ERROR is turn-scoped and terminal, and the lifecycle converter already treats such an ERROR as the turn's end (it closes compactions and reasoning, L58–80). That is how every failed Codex turn ends today: `CODEX_TURN_FAILED` replaces TURN_COMPLETED.
- `thread/status/changed` idle still passes, so the status projector sees the thread idle.
- While T is `checking`, further 401 `willRetry` notices for T are also dropped. Other notices and other turns are untouched.
- On `turn/started`, the state is replaced by the new turn's state.

**S-B2.**
1. The synthetic assistant message reaches `processOrderedClaudeContentBlocks`. `isClaudeNoCredential(chunk)` (`is_api_error_message === true && api_error === "no_credential"`) is true, so its text blocks are not projected (tool-lifecycle processing is unaffected; there are none).
2. The `result` chunk (`is_error: true`, `api_error: "no_credential"`) goes to `resolveClaudeTurnTerminalError`. `isClaudeNoCredential(result)`, or the text markers "not logged in" / "please run /login", returns `{ code: RUNTIME_NOT_SIGNED_IN, message: runtimeNotSignedInText(RuntimeKind.CLAUDE_AGENT_SDK), details: <Claude's text, redacted as today> }`.
3. `handleTurnSettled` calls `buildClaudeTurnTerminalErrorEvent(turnId, settlement.failure)`; the argument changes from a string to the failure, on the same line.
4. The builder:
   - `RUNTIME_NOT_SIGNED_IN` → params `{ code, message, details, error_scope: "turn", error_effect: "terminal", turn_id }`.
   - Any other failure → today's shape: `code: CLAUDE_RUNTIME_TURN_FAILED`, `message: "<code>: <message>"`.
5. Other authentication failures (e.g. "Invalid API key") keep `CLAUDE_RUNTIME_AUTHENTICATION_FAILED`.

**S-B3.**
1. `AcpSessionLauncher` gets a `session/new` error.
2. `sessionProfile.isSignInRequired?.(error)` (Grok: `RequestError`, code `-32000`, message "Authentication required"):
   - true → `throw new RuntimeNotSignedInStartError(RuntimeKind.GROK_BUILD, acpErrorText(error))`;
   - otherwise → today's `AgentCreationError(describeAcpActivationError(…))`.
3. The error then follows the start-failure path (Data Contract §2) in each form. DeepSeek Harness has no such hook.

**S-B4.** Two entry points in the factory, in the order a run meets them (E-B12):
0. **Availability check (the path a signed-out user meets).** `createBackend` and `restoreBackend` call `assertAvailable(config)`, which runs `agy models`. When it rejects with `AgyDiscoveryError` whose diagnostic code is `AGY_SIGN_IN_REQUIRED`, the factory throws `RuntimeNotSignedInStartError(RuntimeKind.ANTIGRAVITY_CLI, null)`: the shared text only, no "said" clause, because the capability never passes agy's output to a user (DEC-009). Other diagnostics keep their messages. This mapping lives in the factory's `assertAvailable`. The capability and its discovery error stay as they are (Settings and model listing still use their fixed diagnostic).
1. **Start refusal (only if the check passed).** `AgyStreamProcess.start` rejects with `AgyStartupRefusedError` (pre-`init` result; status ERROR; reason "authentication failed or timed out"). This is unchanged and happens at once (SD-B5).
2. The factory's start `.catch` maps the error, sign-in first and then the lost session:
   - `isAgySignInRefusal(error.reason)` → `RuntimeNotSignedInStartError(RuntimeKind.ANTIGRAVITY_CLI, error.reason)`;
   - otherwise → `lostSessionOr(…)`.
3. The preparation's release stops the process, as for any start refusal today.
4. The error follows the start-failure path (Data Contract §2).

**S-B5 (launch-check refusal, SR-004).** In call order, for every caller of `LaunchUsabilityCheck` (delegation admission on a peer or the same node, collaborator add, launch fallback):
1. `unavailableRuntimes(kinds)` calls `getRuntimeAvailability(kind)` once per runtime and now keeps `{ reason, signedOut }` for each unavailable one.
2. `runtimeVerdict(kind, …)`:
   - signed out, either because the availability has `signedOut` or because `facts?.signedOutRuntimes.has(kind)` → `{ usable: false, reason: "signed_out", detail: runtimeSignedOutDetail(kind) }`. Signed out is checked before the plain unavailable case, so a signed-out Antigravity is never reported as `runtime_unavailable`.
   - otherwise unavailable → `runtime_unavailable` with the availability's reason (today's behaviour);
   - otherwise null.
3. The callers' frames are unchanged and embed the detail (Data Contract §3).

**S-D2.** Unchanged from SR-001. ARCH-REV-001 passed it.

## Spine Actors / Main-Line Nodes

`ServerSettingsService`; `CodexThread`, `CodexSignInFailure`, the Codex notification handler; the Claude session and turn tracker; `AcpSessionLauncher`; `AgyAgentRunBackendFactory`; `AgentRunCommandCoordinator` and `ConfiguredAgentExecutionHandle` (unchanged carriers); `phoneAccessStore`; `NetworkAdmission`; `buildIsolatedLaunchEnvironment`.

## Ownership Map

| Owner | Owns |
| --- | --- |
| `server-setting-secret-names.ts` (new) | which setting names are secret: the pattern and the exact exemptions (imported constants), and `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY`, which moves here and is exported |
| `provider-relay-settings.ts` | the relay values' rules and messages, at save time (`normalize…ForPersistence`) and at startup (`parseRelayedNodeSettings`), through one shared per-value check |
| `runtime-not-signed-in-error.ts` (new, `agent-execution/domain`) | the code, the shared texts (run/start text and the launch-check detail), the start-failure error class and its message composition. Runtime names come from `agentRuntimeName`; it keeps no name list |
| `runtime-availability-service.ts` (Antigravity provider) | saying that an unavailable runtime is signed out (`signedOut`) |
| `LaunchUsabilityCheck` | the signed-out verdict for both sources |
| `codex-account-sign-in.ts` (new) | interpreting `account/read` |
| `codex-sign-in-failure.ts` (new) | per-turn state; the check → interrupt → emit → mark sequence; `isReported` |
| `codex-thread-startup-gate.ts` | the gate and its timed wait (moved) |
| `claude-session-output-events.ts` | the no-credential predicate, result classification, and the terminal error event shape |
| `antigravity-cli-capability.ts` | recognising Antigravity's sign-in wording (one matcher, used by `agy models` and by the start refusal) |
| Grok session profile | recognising Grok's sign-in-required error |
| `phoneConnectionWays.ts` | the node kind rule |
| `isolatedBaselineEnv.json` | the isolated baseline list |

## Thin Entry Facades / Public Wrappers

N/A.

## Removal / Decommission Plan (Mandatory)

- Remove the inline rule and the constant from `server-settings-service.ts`; the constant moves.
- Remove the timed wait body from `codex-thread.ts`; it moves to the gate module.
- In the watcher test, remove the counted waits: `advance`'s 50 turns, `settle`'s 20, `untilIdle`'s 200.
- The unused-export check covers touched files.

## Return Or Event Spine(s)

- Run `ERROR` → run event stream → WebSocket → web `handleError` → `ErrorSegment`.
- Start failure → command ack / team member status → web segment. Both are unchanged.

## Bounded Local / Internal Spines

`CodexSignInFailure` holds one state per thread, for the current turn: `{ turnId, phase: checking | passed | reported }`. A new turn replaces it.

## Off-Spine Concerns Around The Spine

Logging: one line per classification, with the run ID and the runtime. No URL, no token, no stderr tail.

## Ownership Boundaries / Boundary Encapsulation Map / Dependency Rules

- Backends and `launch-preferences/launch-usability-check.ts` depend on `agent-execution/domain/runtime-not-signed-in-error.ts`. The domain file imports `agent-execution/errors.ts`, `RuntimeKind` and `agentRuntimeName` (`@autobyteus/agent-presentation-contracts`), and nothing from a backend (AR-009).
- `backends/codex` → `runtime-management/codex/codex-account-sign-in.ts`; the strategy imports it too.
- `server-setting-secret-names.ts` → `credential-proxy/provider-relays/provider-relay-settings.ts` (constants). The settings service already imports that module.
- Forbidden:
  - a backend composing its own not-signed-in text;
  - a second `account/read` interpretation;
  - a second list of allowed relay runtimes;
  - a string-literal copy of a setting name in the exemption set;
  - any code that sends a sign-in URL to the user or a log.

## Interface Boundary Mapping

- `isSensitiveSettingName(key: string): boolean`; `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY`.
- `normalizeLoginTokenRuntimesForPersistence(raw): [true, string] | [false, string]`:
  - trims each entry and drops empty ones;
  - every entry must pass `isLoginTokenRuntimeKind`, else `[false, "<SETTING> names '<x>'; allowed: claude_agent_sdk, codex_app_server, grok_build."]` (the same text `parseRelayedNodeSettings` uses, through one shared `unknownLoginTokenRuntimeMessage(x)`);
  - stores the comma-joined list, and accepts an empty value (clears the list).
- `normalizeLoginTokensForPersistence(raw)`: `true`/`false` in any letter case, stored lowercase; anything else is refused with `"<SETTING> must be true or false."`. Its reader (`relayLoginTokensEnabled`) is unchanged.
- `runtimeNotSignedInText(runtimeKind: RuntimeKind): string` and `runtimeSignedOutDetail(runtimeKind: RuntimeKind): string`, both naming the runtime with `agentRuntimeName` (SR-004 replaces the short-name union).
- `class RuntimeNotSignedInStartError extends AgentCreationError`: `constructor(runtimeKind: RuntimeKind, runtimeText: string | null)`. It has no `code` property.
- `RuntimeAvailability.signedOut?: true` (in-process).
- `LaunchUsabilityCheck.unavailableRuntimes`: `Map<RuntimeKind, { reason: string; signedOut: boolean }>`.
- `readCodexAccountSignIn(client: Pick<CodexAppServerClient, "request">): Promise<SignInReading>`.
- `class CodexSignInFailure`:
  - `constructor(thread: CodexThread, emit: (e: CodexLocalDerivedEventInput) => void)`;
  - `observeUnauthorized(turnId, params): void`;
  - `isReported(turnId): boolean`;
  - `isChecking(turnId): boolean`.
- `isCodexUnauthorizedError(params): boolean`.
- `awaitCodexThreadStartupReady(gate, runId): Promise<void>` in the startup-gate module.
- `isClaudeNoCredential(chunkOrResult): boolean`.
- `buildClaudeTurnTerminalErrorEvent(turnId, failure: ClaudeTurnFailure)`; `ClaudeTurnFailure` gains an optional `details`.
- Grok session profile: `isSignInRequired?(error: unknown): boolean`.
- `isAgySignInRefusal(text: string): boolean`: the one matcher, extended with `authentication (?:required|failed)`.
- `recognizeNodeKind({ isEmbeddedEntry, targetBaseUrl, targetNetwork, thisComputerAddresses })`.

## Interface Boundary Check / Main Domain Subject Naming Check

Each interface has one subject, and the names use existing words.

## Existing Capability / Subsystem Reuse Check

Reused:
- run `ERROR` and its `details` key;
- the start-failure path (unchanged);
- `CodexThread.interrupt`;
- the `account/read` interpretation;
- the `normalizeForPersistence` mechanism;
- the agy sign-in matcher owner;
- the ACP session-profile hooks;
- `AgyStartupRefusedError`;
- `/remote-access/network`.

## Subsystem / Capability-Area Allocation and Final File Responsibility Mapping

| File | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-server-ts/src/services/server-setting-secret-names.ts` | Add | pattern, `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY`, exemption set from constants, `isSensitiveSettingName` |
| `autobyteus-server-ts/src/services/server-settings-service.ts` | Modify (net shrink) | import the rule and the key; register both relay validations |
| `autobyteus-server-ts/src/credential-proxy/provider-relays/provider-relay-settings.ts` | Modify | two normalizers; the shared unknown-runtime message used by `parseRelayedNodeSettings` |
| `autobyteus-server-ts/tests/unit/services/server-setting-secret-names.test.ts` | Add | AC-A1 (save and list both; `codex` and `yes` refused, nothing saved), AC-A2 (near misses refused and hidden) |
| `autobyteus-server-ts/src/agent-execution/domain/runtime-not-signed-in-error.ts` | Add (SR-004: names from `agentRuntimeName`, takes `RuntimeKind`, adds `runtimeSignedOutDetail`) | code, texts, start error |
| `autobyteus-server-ts/src/runtime-management/runtime-availability-service.ts` | Modify (SR-004) | `signedOut` on the `RuntimeAvailability` type; the Antigravity provider sets it for `AGY_SIGN_IN_REQUIRED` |
| `autobyteus-server-ts/src/launch-preferences/launch-usability-check.ts` (239 lines) | Modify (SR-004) | signed-out verdict for both sources, with the shared detail |
| tests: `launch-usability-check` unit tests; the remote-delegation refusal text with a signed-out runtime; existing tests that pin "<Runtime> is signed out." or the short names change their expected text | Add/Modify (SR-004) | AC-B6 delegated forms |
| `autobyteus-server-ts/src/runtime-management/codex/codex-account-sign-in.ts` | Add | `readCodexAccountSignIn` |
| `autobyteus-server-ts/src/runtime-management/agent-runtimes/strategies/codex-agent-runtime-strategy.ts` | Modify | use it |
| `autobyteus-server-ts/src/agent-execution/backends/codex/thread/codex-sign-in-failure.ts` | Add | S-B1 driver |
| `…/backends/codex/thread/codex-thread-notification-handler.ts` | Modify | call `observeUnauthorized`; drop the three producers for reported/checking turns |
| `…/backends/codex/thread/codex-thread.ts` | Modify (net shrink) | own `signInFailure` (constructed with the private emitter in a closure); `awaitStartupReady` delegates to the gate module |
| `…/backends/codex/thread/codex-thread-startup-gate.ts` | Modify | `awaitCodexThreadStartupReady` (moved) |
| `…/backends/codex/events/codex-thread-lifecycle-event-converter.ts` | Modify (+1) | pass a string `details` through |
| `…/backends/claude/session/claude-session-output-events.ts` | Modify | `isClaudeNoCredential`, classification, builder shape |
| `…/backends/claude/session/claude-session-content-block-processor.ts` | Modify | skip projecting the text of no-credential synthetic messages |
| `…/backends/claude/session/claude-turn-tracker.ts` | Modify (type only) | optional `details` on `ClaudeTurnFailure` |
| `…/backends/claude/session/claude-session.ts` | Modify (same line count) | pass the failure to the builder |
| `…/backends/claude/events/claude-session-event-converter.ts` | Modify (+1, 491) | pass a string `details` through |
| `…/backends/acp/acp-agent-session-profile.ts` | Modify | optional `isSignInRequired` |
| `autobyteus-server-ts/src/agent-execution/backends/grok/grok-build-session-profile.ts` | Modify | implement it |
| `…/backends/acp/session/acp-session-launcher.ts` | Modify | use it |
| `autobyteus-server-ts/src/runtime-management/antigravity-cli-capability.ts` | Modify | `isAgySignInRefusal` (one matcher) |
| `…/backends/antigravity/backend/agy-agent-run-backend-factory.ts` (+ its test: the signed-out case now expects the shared text) | Modify | map `AGY_SIGN_IN_REQUIRED` in `assertAvailable` and the sign-in start refusal |
| tests next to each (unit; recorded payloads from `evidence/SD-B1/B2/B4/B5`) | Add/Modify | AC-B1..B6, including the start-failure message at the coordinator and the team-member handle |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Modify | list `RUNTIME_NOT_SIGNED_IN` |
| `autobyteus-server-ts/tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts` | Modify | condition waits (C) |
| `autobyteus-web/localization/messages/{en,zh-CN}/privateNetworkNodes.ts`, `components/settings/nodes/NodeAccessNotice.vue` | Modify | D.1 |
| `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts`, `stores/phoneAccessStore.ts` + specs | Modify | D.2 |
| D.3 files (`network-admission-facts.ts`, `network-admission.ts`, `node-network-service.ts`, tests, `node_access_model.md`) | Modify | **blocked on DEC-005** |
| `autobyteus-web/electron/server/isolatedBaselineEnv.json` + the existing `buildIsolatedLaunchEnvironment` spec | Modify | E |
| `docs/isolated-app-instances.md` | Modify | E |

`AgyStreamProcess` is no longer changed (SR-001 planned to stop agy on a prompt line; SD-B5 shows there is no prompt with the server argv).

## Reusable Owned Structures Check / Shared Structure Tightness Check

- One shared error owner, one `account/read` interpretation, one agy matcher, one relay-runtime rule and message, one Claude no-credential predicate.
- The exemption set holds imported constants only.

## Applied Patterns

A small per-turn state holder.

## Target Subsystem / Folder / File Mapping and Folder Boundary Check

All files stay in their existing folders; no new folder.

## Concrete Examples / Shape Guidance

**D.1 text (en):** "This AutoByteus does not control {{name}} yet. On the computer it runs on, run “autobyteus-docker status” to find its node name (the one with port {{port}}), then “autobyteus-docker access-code --name <node>” (Docker node), or “node dist/node-access-cli.js access-code --data-dir <data folder>” (server install). Or create one in an AutoByteus that controls it: This node → Create access code. Then paste it here."
- zh-CN has the equivalent text.
- `{{port}}` comes from the row's address.

**E doc section** ("Linux: keep the sandbox without changing the host"):
1. **When:** the app aborts with "No usable sandbox!" or "The SUID sandbox helper binary was found, but is not configured correctly" (user namespaces are restricted, e.g. Ubuntu 23.10+ with `kernel.apparmor_restrict_unprivileged_userns=1`).
2. **Prerequisites:**
   - a root-owned setuid Chromium helper on the host: `ls -l /opt/google/chrome/chrome-sandbox` shows `-rwsr-xr-x root root`;
   - an extracted AppImage or a worktree build that you own.
3. **Steps:**
   1. Move the build's own `chrome-sandbox` out of the executable's folder in your extracted copy. Never do this in the installed app.
   2. Run `CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox pnpm --dir <repo> isolated-app start --app <dir>/squashfs-root/autobyteus`.
4. **Confirm:**
   - each renderer shows `Seccomp: 2` and `NoNewPrivs: 1` in `/proc/<pid>/status`;
   - no process runs with `--no-sandbox`;
   - the log shows no sandbox FATAL.
5. **Limits:**
   - the helper comes from another Chromium build. It worked with Chrome's on 2026-12-03; Chromium does not guarantee this;
   - never chown, chmod or delete files of the installed app;
   - no sysctl or AppArmor change;
   - an agent started from AutoByteus inherits the app's AppArmor profile, so its result does not show what a contributor's terminal would. Use `systemd-run --user` to reproduce that context.
6. **What the sandbox does not do:** it confines the renderer only. The embedded server, the agent runtimes and their tools run as you, with your file access. Use a throwaway user, a container or a VM for filesystem isolation.

**Shape avoided (B):** four backends each wording "… isn't signed in …" their own way. Also avoided: an error code prefixed into the user's message ("RUNTIME_NOT_SIGNED_IN: Grok isn't…").

## Backward-Compatibility Rejection Log (Mandatory)

No compatibility path.

## Change / Refactor Sequence

One commit per step, so the merge plan can list them (CON-001, CON-004):

1. A
2. B: the shared error and Codex
3. B: Claude, Grok and Antigravity
4. C
5. D.1 and D.2 (web)
6. E
7. D.3, after the revision that records DEC-005

No commit touches `scripts/public/docker/`, `TESTING.md`, `RELEASE.md` or `DESIGN.md`.

## Key Tradeoffs

- The B text names the node relatively (DEC-003; FU-001).
- For start failures the runtime's text is the message's closing sentence, not a details field (DEC-008).
- Codex shows one error about 100 ms after the first 401, instead of about 19 s of retries.
- A signed-in Codex with a transient 401 now hides its retry notices while the check runs. Only its final error shows, which REQ-B2 permits.
- E relies on Chrome's helper; this is documented as a limit.

## Risks

- **The shape of Codex's `codexErrorInfo` changes on upgrade.** Mitigation: unit tests on recorded payloads, plus the gated live check in AC-B1.
- **Codex answers the interrupt with `failed` or `interrupted` (P-001).** Mitigation: both are dropped for a reported turn.
- **agy wording changes.** Mitigation: the matcher lives with the other agy sign-in phrasings; an unrecognised wording keeps today's `AGY_STARTUP_REFUSED` message.
- **D.3 widens admission.** This is the user's decision.

## Guidance For Implementation

- **Reproductions to start from:**
  - B, Codex: `evidence/SD-B1-codex-not-signed-in-probe.mjs <throwaway CODEX_HOME> <cwd>`. It runs on the host and is safe.
  - B, Grok: `evidence/SD-B4-grok-acp-probe.mjs`.
  - B, Antigravity: `evidence/SD-B5-agy-server-argv-probe.sh`. Grok and Antigravity probes run only in a disposable `docker run --rm … autobyteus/autobyteus-server:beta`.
  - C: the loop in the header of `evidence/SD-C1-hdd-10-runs.log`.
  - E: `evidence/SD-E-probe-isolated-sandbox.sh` through `systemd-run --user`.
- **Safety:**
  - never probe Antigravity on the host;
  - never touch docker-8001/8002 or the running app;
  - run one server test at a time, with `pnpm prepare:source` first in a fresh worktree;
  - do not commit the untracked SDK `dist/` folders.
- **B tests at the boundary the user reads:**
  - the Codex handler and `CodexSignInFailure` with recorded notifications. Cover:
    - signed out;
    - a signed-in transient 401;
    - an `account/read` failure;
    - the turn ending before the reading;
    - the interrupt rejecting;
    - each of the three producers dropped;
  - Claude with the SD-B2 chunks: no projected text, and one ERROR with `details`;
  - the start-failure message through `AgentRunCommandCoordinator` and `describeActivationFailure`;
  - no URL in any message or log.
- **C, the watcher test (AR-007):**
  - **Outside the fake-timer block:** positive steps use the file's `waitFor` (real `setTimeout`), or `vi.waitFor`.
  - **Inside the catch-up block** (`setTimeout`/`clearTimeout` faked): use a block-local `until(done, label, boundMs = 4_000)` (the bound stays under vitest's 5 s test timeout, so a miss fails with the label, not a bare timeout) that polls `done()` with `setImmediate` (not faked) under a `Date.now()` bound (`Date` is not faked). On timeout it fails with the label. It never calls `vi.advanceTimersByTime` or `vi.waitFor`.
    - `advance(ms)` becomes only `vi.advanceTimersByTimeAsync(ms)`.
    - Each assertion that depends on the catch-up's file-system work first waits `until` on its own condition (e.g. `until(() => watches.length === 2, "re-armed watch")`).
  - **"Nothing happened" checks** wait on a positive sentinel that the monitor can only produce after the work in question. For example, emit a later event whose effect is observable and wait for it; or await `monitor.whenReady()` only when every fake watch has emitted `ready`.
  - This is the bounded, labelled `until` wait of TESTING.md Rule 12, and it meets the Mac's condition 3: it waits on a condition, not for a longer fixed time, and never waits for the load to fall.
  - No production member is added for tests (DESIGN rule 11).
  - Prove AC-C1 with 20 runs on the HDD and 20 on tmpfs, plus the mutation check.
