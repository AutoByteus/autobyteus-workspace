# Design Spec — autobyteus-22 (small follow-ups batch)

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at SR-001. Items A, B, C, D.1, D.2, E approved by the Solution Designer within the direction (user informed, 2026-12-03). Item D.3 (REQ-D3, AC-D3) **pending the user's answer to DEC-005**; its design below is written for the recommended option (a) and is not to be implemented before SR-002 records the answer.
- Behavior-defining supplements: none
- User approval of the design, when the direction requires it: `Not required`
- Design status: `Ready` for A, B, C, D.1, D.2, E; `Blocked` (DEC-005) for D.3
- Canonical investigation-notes path: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/investigation-notes.md`
- Authorities read (2026-12-03): `references/architecture-design.md`, `references/design-principles.md`, `references/project-documents.md`, `references/handoff.md`; project `DESIGN.md` (root); `autobyteus-server-ts/docs/design/node_access_model.md` (NA-1, NA-3, NA-4, NA-6 and the scenario table, for D.3); `TESTING.md` (machine load, file watching, Rule 12); `docs/isolated-app-instances.md`
- Project design-principle conflicts or discrepancies: none. Note: the PTM/Mac condition CON-002 forbids changing `DESIGN.md`, `TESTING.md`, `RELEASE.md` without the founder's yes; this design changes none of them. No design case is added (no design mistake fixed).

## Current-State Read

- **A.** `server-settings-service.ts` (539 lines, over the 500-line limit) owns the sensitive-name rule at L104–108: `SENSITIVE_SETTING_NAME` plus one exact exemption; `updateSetting` refuses at L402–404; `getVisibleSettingKeys` hides unknown sensitive names at L345–352.
- **B.** Each backend turns its runtime's failure into a run `ERROR` (`code`, `message`, `details`, `error_effect`):
  - Codex: `codex-thread-notification-handler.ts` L100–120 maps `error` notifications (`willRetry` → `diagnostic`, else `terminal`); `codex-thread.ts` (561 lines, over the limit) routes notifications (L300) and owns `interrupt(turnId)` (L264–277). `codex-agent-runtime-strategy.ts` L52–62 interprets `account/read` (`account != null` → signed in; `requiresOpenaiAuth !== true` → not required; else signed out).
  - Claude: `claude-session-output-events.ts` L54–100 classifies the turn's `result` as `CLAUDE_RUNTIME_AUTHENTICATION_FAILED` by markers and shows the CLI's text.
  - Grok (ACP): `acp-session-launcher.ts` L147–181 runs `session/new`; a JSON-RPC error becomes `AgentCreationError(describeAcpActivationError(label, error))` (`runtime-management/acp/acp-error-message.ts` L22–26) → "Grok Build: Authentication required: no auth method id provided".
  - Antigravity: `agy-stream-process.ts` L55–75 spawns agy with stream-json I/O; a pre-`init` `result` becomes `AgyStartupRefusedError` (`agy-startup-refused-error.ts`). `antigravity-cli-capability.ts` L57 owns `AGY_SIGN_IN_PATTERN` for `agy models` output.
- **C.** `agent-package-folder-watcher.test.ts` L380–384 `advance()` = fake-timer advance + 50 `setImmediate` turns; L160–163 `settle()`; L371–374 `untilIdle` (up to 200 turns). The watcher (`agent-package-folder-watcher.ts`) runs catch-up work in its serial chain (L192–196, L305–335) with real file-system calls.
- **D.1.** `NodeAccessNotice.vue` L11 passes `row.name` into `nodes.nodeCode.needsText`.
- **D.2.** `phoneConnectionWays.ts` L67–75 `recognizeNodeKind`; `phoneAccessStore.ts` L121–138 reads the target's network, then the embedded node's network only for `local_container`.
- **D.3.** `network-admission.ts` L82–97 `matches`; facts from `NodeNetworkService` (`remote-access/services/node-network-service.ts`) through `NetworkAdmissionFactsSource` (`node-access/domain/network-admission-facts.ts`, 32 lines); `network-interface-classifier.ts` L29–48 excludes bridge interfaces from phone ways.
- **E.** `launchEnvironment.mjs` L26–45 passes only `isolatedBaselineEnv.json` names; Chromium prefers the build's own `chrome-sandbox` and reads `CHROME_DEVEL_SANDBOX` only when none is next to the executable (reproduced, E-E2).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: five independent, small deltas, each inside its existing owner: settings rule (1 new file, 1 changed), four backends' auth-failure classification (1 shared domain file, 2 new small files, ~8 changed), one test file, two web texts + one web rule, admission facts (pending), one JSON list + one doc. About 20 source files plus tests; no new subsystem, no persistence, no route or wire shape change.
- Architectural risk: `High`
- Risk rationale: two security boundaries change: which setting names count as secrets (A) and, after DEC-005, which client networks the node admits (D.3). B changes run failure handling in four runtime backends (turn interruption for Codex, early process stop for Antigravity), which touches turn lifecycle.
- Escalation trigger: a backend's failure path needs a wire payload change; Codex's `codexErrorInfo` shape differs in the image's Codex; D.3 needs a change outside `node-access`/`remote-access` facts; any change under `scripts/public/docker/`.

## Architecture Investigation Evidence

Investigation notes E-A1..E-E3 and the Source Log; reproductions `evidence/SD-B1`, `SD-B2`, `SD-B4`, `SD-C1`, `SD-E1..E4`.

## Intended Change

- A: a small owner of "which setting names are secret" with exact non-secret exemptions; the settings service uses it.
- B: one shared "runtime not signed in" error (code + text) that each backend raises from its own runtime signal, promptly, once.
- C: the watcher test waits on what it asserts.
- D.1/D.2: correct hint text; recognise a container node at this computer's own addresses as "on this computer".
- D.3 (pending DEC-005): admit this computer's Docker bridge subnets.
- E: pass `CHROME_DEVEL_SANDBOX` in isolated launches; document the method.

## Change Scope (Mandatory)

- In scope: UC-A1, UC-B1, UC-C1, UC-D1, UC-D2, UC-E1 (UC-D3 after DEC-005). Areas: server settings rule; Codex, Claude, ACP (Grok profile), Antigravity failure paths; one server test file; web node-access texts and Phone Setup kind rule; node network admission facts (pending); isolated launch baseline; contributor doc.
- Derived consumers: `isolatedBaselineEnv.json` is also read by `electron/server/serverRuntimeEnv.ts` (embedded server's env in isolated launches): passing `CHROME_DEVEL_SANDBOX` there too is harmless (the server never reads it). `NetworkAdmissionFacts` (D.3) is read only by `NetworkAdmission`.
- Deliberately left alone: `scripts/public/docker/` (no launcher change; D.1 is text in the app); the phone-way exclusion of bridges; Agent Runtimes page; DeepSeek Harness (ACP, API key); relayed nodes' refusal texts (already clear, Task); `TESTING.md`, `RELEASE.md`, `DESIGN.md` (CON-002).
- Follow-ups: FU-001 (name the node from the app's node list), FU-002 (fixed-count waits in `standalone-remote-delegation.test.ts`).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Trigger | Target production path | Lifecycle boundary |
| --- | --- | --- | --- |
| BEH-A1 | `updateServerSetting` (GraphQL, Settings page) | resolver → `ServerSettingsService.updateSetting` → `isSensitiveSettingName` (new owner) → value check → config | one request |
| BEH-B1 | user message to a Codex agent | `turn/start` → app-server `error` (401, willRetry) → notification handler (suppress, signal) → `CodexSignInFailure.check` → `account/read` on the thread's client → terminal `ERROR RUNTIME_NOT_SIGNED_IN` → `interrupt(turnId)` → turn ends; later errors of that turn dropped | one turn |
| BEH-B2 | user message to a Claude agent | SDK stream → `result` with auth failure → `resolveClaudeTurnTerminalError` → `RUNTIME_NOT_SIGNED_IN` when Claude says no login | one turn |
| BEH-B3 | first message / activation of a Grok agent | `session/new` → `-32000 Authentication required` → Grok session profile `isSignInRequired` → `AgentCreationError(not-signed-in text)` | run activation |
| BEH-B4 | first message of an Antigravity agent | agy spawn → sign-in prompt line before `init` → `AgyStreamProcess` stops the process, rejects startup with the not-signed-in error | run start |
| BEH-C1 | `pnpm test:unit` | test waits for asserted condition | test |
| BEH-D1 | Manage Nodes "Needs connecting" | `NodeAccessNotice` → `needsText` with port | render |
| BEH-D2 | Phone Setup open | `phoneAccessStore.readNetworkFacts` → target network → (container, non-loopback) embedded network → `recognizeNodeKind` with this computer's addresses | panel load |
| BEH-D3 | container → desktop node request | `NodeAccessGate` → `NetworkAdmission.admits` → bridge subnet match (pending) | each request |
| BEH-E1 | `pnpm isolated-app start` | `buildIsolatedLaunchEnvironment` passes `CHROME_DEVEL_SANDBOX` → Chromium uses that helper | instance start |

## Relevant Supplemental Task Artifacts

Evidence files listed in the investigation notes' Supplemental Artifact Inventory.

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (A, B, C, D) and `Cleanup`/docs (E).
- Current design issue found: `Yes` for A (the rule and its exemption list live inside an over-limit file and match by substring) and for B (four backends each word auth failures their own way; no shared code); `No` elsewhere.
- Structural triggers that fire:
  - *Responsibility overload / file over the limit* (12): `server-settings-service.ts` 539 lines and `codex-thread.ts` 561 lines. Response: A's rule moves out into its own file (the big file shrinks); B's Codex logic lives in a new file, `codex-thread.ts` gets at most a net-zero delegation change. `server-settings-service.test.ts` (645 lines) gets no new cases; they go in a new test file.
  - *Repeated coordination / derived data* (11, 13): the not-signed-in wording would otherwise be written four times; one owner (`runtime-not-signed-in-error.ts`) composes it. Codex's `account/read` interpretation exists in the strategy; the backend must not write a second copy: one function (`codex-account-sign-in.ts`) used by both. Antigravity's sign-in text recognition: one matcher in `antigravity-cli-capability.ts` used by `agy models` and by the turn start.
  - *Several kinds or forms* (1): four runtimes, each traced with a reproduction (E-B1..B4); relayed nodes traced (placeholder Codex account → no claim; relay refusals unchanged).
  - *Behavior by absence* (13): the Codex claim needs an explicit reading `signedOut`; `unknown` or a failed read keeps today's behaviour (raw error) — a deliberate rule, not a fallback for a missing owner.
  - *Empty indirection* (13): no interface or wrapper is added; `CodexSignInFailure` owns per-turn state (checked once, error emitted) and a sequence (check → emit → interrupt).
  - *Capability-area reuse* (4): error kinds live in `agent-execution/domain` next to `agent-run-error-kind.ts`.
- Deliberate deviations: none.
- Root cause classification: A `Missing Invariant` (exemptions by exact name exist but only for one name); B `Duplicated Policy Or Coordination` (no shared classification); C `Local Implementation Defect` (test); D.1/D.2 `Local Implementation Defect`; D.3 `Missing Invariant` (Linux container traffic not considered); E `Local Implementation Defect` (allowlist omission after autobyteus-623).
- Refactor needed now: `Yes`, limited to moving the sensitive-name rule out of `server-settings-service.ts`; otherwise `No`.
- Intentional deferrals: FU-001, FU-002.

## Terminology

Project glossary `GLOSSARY.md` applies. Words used: *runtime* (agent runtime kind), *sign in / signed in* (as on the Agent Runtimes page), *node*, *Docker node*, *desktop node*, *network admission*, *isolated instance*. No new domain word; the error code `RUNTIME_NOT_SIGNED_IN` uses the existing "signed in" wording (`SignInReading.state = "signedOut"`).

## Legacy Removal Policy (Mandatory)

- Obsolete paths: `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY` single exemption (replaced by the exemption set); `CLAUDE_RUNTIME_AUTHENTICATION_FAILED` for the no-login case (it stays for other Claude auth failures such as an invalid API key); fixed-count waits in the watcher test.
- Compatibility wrappers kept: `None`.

## Data Contract

- No stored record and no wire shape changes. B adds one value of the existing run `ERROR` `code` field; the payload keys stay `code, message, details, provider_*, error_scope, error_effect, turn_id, occurred_at` (web `messageParser.ts` L93). Example (Codex):

```json
{ "type": "ERROR", "payload": { "code": "RUNTIME_NOT_SIGNED_IN",
  "message": "Codex isn't signed in on the node this agent runs on. Sign in to Codex in Settings → Agent Runtimes for that node.",
  "details": "unexpected status 401 Unauthorized: Missing bearer or basic authentication in header, url: wss://api.openai.com/v1/responses, cf-ray: …",
  "error_scope": "turn", "error_effect": "terminal", "turn_id": "019…", "occurred_at": "…" } }
```

- For Grok the same text is the run activation error (`AgentCreationError` message), as other activation failures are shown today.
- `details` never contains a sign-in URL or code: for Antigravity the prompt line (which holds the OAuth URL) is not copied; details are "Antigravity asked for a sign-in before it started." Codex/Claude/Grok details are their error texts (no URL in them, E-B1/B2/B4).
- D.3 adds an in-process field to `NetworkAdmissionFacts` (not stored, not exchanged): `dockerBridgeSubnets: string[]` (`address/prefix`), written by `NodeNetworkService`, read by `NetworkAdmission`.
- Persisted data: `Not Affected`.

## Data-Flow Spine Inventory

| Spine | Scope | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- |
| S-A | Save a setting | `updateServerSetting` | config written | `ServerSettingsService` | A |
| S-B1 | Codex turn auth failure | app-server `error` 401 | one terminal ERROR, turn interrupted | `CodexThread` with `CodexSignInFailure` | B |
| S-B2 | Claude turn auth failure | SDK `result` | terminal ERROR | Claude turn tracker | B |
| S-B3 | Grok activation auth failure | `session/new` error | `AgentCreationError` | `AcpSessionLauncher` | B |
| S-B4 | Antigravity start auth failure | sign-in prompt line | startup rejected, process stopped | `AgyStreamProcess` | B |
| S-D2 | Phone Setup kind | panel load | kind + ways | `phoneAccessStore` | D.2 |
| S-D3 | Admission (pending) | request | admit/refuse | `NetworkAdmission` | D.3 |
| S-E | Isolated launch env | `isolated-app start` | app env | `buildIsolatedLaunchEnvironment` | E |

## Primary Execution Spine(s)

- S-B1: `User message → CodexThread.turn/start → Codex app-server (401 error, willRetry) → notification handler (suppress diagnostic, report 401) → CodexSignInFailure (once per turn: readCodexAccountSignIn(thread client)) → signedOut: emit terminal ERROR RUNTIME_NOT_SIGNED_IN, CodexThread.interrupt(turnId) → turn ends; run idle → chat shows one error`.
- S-B4: `User message → AgyStreamProcess.start (spawn) → stdout/stderr line matches agy sign-in prompt before init → kill process, reject startup with not-signed-in error → backend factory → run ERROR → chat`.
- S-D2: `Phone Setup → phoneAccessStore.readNetworkFacts → GET target /remote-access/network → (runsInContainer && host not loopback) GET embedded /remote-access/network → recognizeNodeKind({…, thisComputerAddresses}) → composeConnectionWays(local_container, hostNetwork) → readiness checks`.

## Spine Narratives (Mandatory)

- **S-B1.** The first `error` notification of a turn with `willRetry: true` whose `codexErrorInfo` (any variant, plain or object form) carries `httpStatusCode: 401` is not emitted; the handler reports it to the thread, which asks its `CodexSignInFailure` to check once for that turn. The check calls `readCodexAccountSignIn(client)` on the thread's own app-server client (the same process that failed, so the same account and the same relayed/unrelayed configuration). `signedOut` → emit one terminal `ERROR` (`RUNTIME_NOT_SIGNED_IN`, details = the error's `additionalDetails` or message), mark the turn failed, `interrupt(turnId)`. Every later `error` for that turn and the turn's own failure/interrupt ERROR are not emitted. `signedIn`, `notRequired` or `unknown` → nothing more; further 401 retry notices of that turn stay suppressed, and the final terminal error shows as today. Non-401 errors are untouched.
- **S-B2.** `resolveClaudeTurnTerminalError` returns `RUNTIME_NOT_SIGNED_IN` (shared text; details = Claude's text) when the result's error says no login (`api_error: no_credential` on the preceding assistant message, or the text markers "not logged in"/"please run /login"); other authentication failures ("Invalid API key") keep `CLAUDE_RUNTIME_AUTHENTICATION_FAILED` with Claude's text. The CLI's synthetic assistant message for that error (`is_api_error_message: true`, model `<synthetic>`) is not shown as agent text (implementation verifies against `evidence/SD-B2`; if it is shown today, it is dropped so only the error appears).
- **S-B3.** `AcpSessionLauncher` asks the launch profile's session profile `isSignInRequired(error)` (Grok: `RequestError` code `-32000` with message "Authentication required"); true → `AgentCreationError(runtimeNotSignedInText("Grok"))`. DeepSeek Harness has no such hook (API key).
- **S-B4.** Before `init`, `AgyStreamProcess` tests each stdout/stderr line with the one Antigravity sign-in matcher (extended to "Authentication required"); on a match it kills the process and rejects `start` with an `AgyNotSignedInError` that the backend factory turns into the shared error. The line's URL is never logged or forwarded.
- **S-D2.** `recognizeNodeKind` treats a node that runs in a container as `local_container` when the desktop's host for it is loopback **or** one of this computer's own addresses (embedded network: `tailscale.address`, `localNetwork.addresses`, `vpnAddresses`). The store reads the embedded network before recognising the kind when the target runs in a container and its host is not loopback (one extra local request only then).

## Spine Actors / Main-Line Nodes

`ServerSettingsService`; `CodexThread`, `CodexSignInFailure`; Claude turn tracker; `AcpSessionLauncher`; `AgyStreamProcess`; `phoneAccessStore`; `NetworkAdmission`; `buildIsolatedLaunchEnvironment`.

## Ownership Map

| Owner | Owns |
| --- | --- |
| `server-setting-secret-names.ts` (new) | which setting names are secret: the pattern and the exact non-secret exemptions |
| `runtime-not-signed-in-error.ts` (new, `agent-execution/domain`) | the code `RUNTIME_NOT_SIGNED_IN`, the runtime names (Codex, Claude, Grok, Antigravity) and the text |
| `codex-account-sign-in.ts` (new, `runtime-management/codex`) | interpreting `account/read` into a `SignInReading` (used by the strategy and the backend) |
| `codex-sign-in-failure.ts` (new, `backends/codex/thread`) | per-turn: recognise 401, check once, emit once, interrupt |
| `antigravity-cli-capability.ts` | recognising Antigravity's sign-in text (one matcher) |
| Grok session profile | recognising Grok's sign-in-required error |
| `phoneConnectionWays.ts` | node kind rule |
| `NodeNetworkService` / `NetworkAdmission` | bridge subnets fact / admission (pending) |
| `isolatedBaselineEnv.json` | the isolated baseline list |

## Thin Entry Facades / Public Wrappers

N/A.

## Removal / Decommission Plan (Mandatory)

- Remove the inline sensitive-name rule and `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY` exemption from `server-settings-service.ts` (moved, the key constant stays where its registration uses it).
- Remove the counted-turn waits (`advance`'s 50 turns, `settle`'s 20 turns, `untilIdle`'s 200-turn loop) from the watcher test.
- No other code becomes unreachable. Dead code in touched files: implementation checks with the unused-export check.

## Return Or Event Spine(s)

Run `ERROR` event → run event stream → WebSocket → web `handleError` → `ErrorSegment` (unchanged).

## Bounded Local / Internal Spines

- `CodexSignInFailure` per turn: `idle → checking (on first 401) → reported (signedOut) | passed (other readings)`; a new turn resets it.

## Off-Spine Concerns Around The Spine

Logging: each not-signed-in classification logs one line with run ID and runtime (no URL, no token).

## Ownership Boundaries / Boundary Encapsulation Map / Dependency Rules

- Backends depend on `agent-execution/domain/runtime-not-signed-in-error.ts` (domain → no backend imports). `backends/codex` may import `runtime-management/codex/codex-account-sign-in.ts` (as it already imports runtime-management). The strategy imports the same function. `AgentRuntimeSignInReader` is not used by backends (it answers relay status on a relayed node, which is not "the runtime here is signed out").
- Web: `phoneAccessStore` → `phoneConnectionWays` only.
- Forbidden: a backend composing its own not-signed-in text; a second `account/read` interpretation.

## Interface Boundary Mapping

- `isSensitiveSettingName(key: string): boolean` (moved).
- `runtimeNotSignedInError(runtime: "codex" | "claude" | "grok" | "antigravity", runtimeText: string | null): { code: "RUNTIME_NOT_SIGNED_IN"; message: string; details: string | null }`.
- `readCodexAccountSignIn(client: Pick<CodexAppServerClient, "request">): Promise<SignInReading>`.
- `isCodexUnauthorizedError(params): boolean` (in `codex-sign-in-failure.ts`).
- Grok session profile: `isSignInRequired(error: unknown): boolean`.
- `recognizeNodeKind({ isEmbeddedEntry, targetBaseUrl, targetNetwork, thisComputerAddresses: string[] })`.
- None of these is a forwarding wrapper: each owns a rule or state.

## Interface Boundary Check / Main Domain Subject Naming Check

Each boundary has one subject; names use existing words (`signIn`, `node kind`, `secret names`).

## Existing Capability / Subsystem Reuse Check

Reused: run `ERROR` events and `ErrorSegment`; `CodexThread.interrupt`; `account/read` interpretation; `AGY_SIGN_IN_PATTERN` owner; ACP session profile hooks (`isMissingSession` precedent); embedded node `/remote-access/network`; admission facts refresh.

## Subsystem / Capability-Area Allocation and Final File Responsibility Mapping

| File | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-server-ts/src/services/server-setting-secret-names.ts` | Add | pattern + exact non-secret names (`AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE`, `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES`, `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS`), `isSensitiveSettingName` |
| `autobyteus-server-ts/src/services/server-settings-service.ts` | Modify | import the rule (net shrink) |
| `autobyteus-server-ts/tests/unit/services/server-setting-secret-names.test.ts` | Add | AC-A1 (save both through the service, listed), AC-A2 (near misses refused/hidden) |
| `autobyteus-server-ts/src/agent-execution/domain/runtime-not-signed-in-error.ts` | Add | code, names, text |
| `autobyteus-server-ts/src/runtime-management/codex/codex-account-sign-in.ts` | Add | `readCodexAccountSignIn` |
| `autobyteus-server-ts/src/runtime-management/agent-runtimes/strategies/codex-agent-runtime-strategy.ts` | Modify | use it |
| `autobyteus-server-ts/src/agent-execution/backends/codex/thread/codex-sign-in-failure.ts` | Add | per-turn check/emit/interrupt |
| `…/backends/codex/thread/codex-thread-notification-handler.ts` | Modify | suppress 401 diagnostics, report them; drop later errors of a reported turn |
| `…/backends/codex/thread/codex-thread.ts` | Modify (net ≤ 0 lines) | own one `CodexSignInFailure`, call it |
| `…/backends/claude/session/claude-session-output-events.ts` (+ converter/tracker if the synthetic text is shown) | Modify | no-login → shared error |
| `autobyteus-server-ts/src/runtime-management/grok/grok-build-launch-profile.ts` (or its session profile file) | Modify | `isSignInRequired` |
| `…/backends/acp/session/acp-session-launcher.ts` | Modify | use the hook |
| `autobyteus-server-ts/src/runtime-management/antigravity-cli-capability.ts` | Modify | one sign-in matcher incl. "Authentication required" |
| `…/backends/antigravity/stream/agy-stream-process.ts`, `agy-agent-run-backend-factory.ts` | Modify | recognise before init, stop, reject; map to shared error |
| tests next to each (unit, recorded payloads from `evidence/SD-B*`) | Add/Modify | AC-B1..B6 |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Modify | list `RUNTIME_NOT_SIGNED_IN` where run error codes are described (it names `CLAUDE_RUNTIME_AUTHENTICATION_FAILED`) |
| `autobyteus-server-ts/tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts` | Modify | condition waits (C) |
| `autobyteus-web/localization/messages/en/privateNetworkNodes.ts`, `…/zh-CN/privateNetworkNodes.ts` | Modify | `needsText` (D.1) |
| `autobyteus-web/components/settings/nodes/NodeAccessNotice.vue` | Modify | pass `port` |
| `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts`, `autobyteus-web/stores/phoneAccessStore.ts` + specs | Modify | D.2 |
| `autobyteus-server-ts/src/node-access/domain/network-admission-facts.ts`, `node-access/services/network-admission.ts`, `remote-access/services/node-network-service.ts` (+ classifier helper for bridge names), tests, `autobyteus-server-ts/docs/design/node_access_model.md` | Modify | D.3 — **only after SR-002** |
| `autobyteus-web/electron/server/isolatedBaselineEnv.json` | Modify | add `CHROME_DEVEL_SANDBOX` |
| `autobyteus-web/scripts/electron-launch/__tests__/…` (existing spec of `buildIsolatedLaunchEnvironment`) | Modify | AC-E2 |
| `docs/isolated-app-instances.md` | Modify | REQ-E1 section |

## Reusable Owned Structures Check / Shared Structure Tightness Check

One shared error owner (B); one `account/read` interpretation; one Antigravity sign-in matcher. No shared base types added.

## Applied Patterns

None beyond a small per-turn state holder.

## Target Subsystem / Folder / File Mapping and Folder Boundary Check

Files stay in their existing folders (table above); no new folder.

## Concrete Examples / Shape Guidance

**D.1 text (en):** "This AutoByteus does not control {{name}} yet. On the computer it runs on, run “autobyteus-docker status” to find its node name (the one with port {{port}}), then “autobyteus-docker access-code --name <node>” (Docker node), or “node dist/node-access-cli.js access-code --data-dir <data folder>” (server install). Or create one in an AutoByteus that controls it: This node → Create access code. Then paste it here." zh-CN equivalent. `{{port}}` from the row's address (`portOfBaseUrl`).

**E doc section (outline, "Linux: keep the sandbox without changing the host"):**
1. When: the app aborts with "No usable sandbox!" or "The SUID sandbox helper binary was found, but is not configured correctly" (user namespaces restricted, e.g. Ubuntu 23.10+ with `kernel.apparmor_restrict_unprivileged_userns=1`).
2. Prerequisites: an existing root-owned setuid Chromium helper on the host (`ls -l /opt/google/chrome/chrome-sandbox` shows `-rwsr-xr-x root root`; installed with Google Chrome); an extracted AppImage or worktree build owned by you.
3. Steps: move the build's own `chrome-sandbox` out of the executable's folder in your extracted copy (never in the installed app); `CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox pnpm --dir <repo> isolated-app start --app <dir>/squashfs-root/autobyteus`.
4. Confirm: for each renderer, `grep -E 'Seccomp|NoNewPrivs' /proc/<pid>/status` shows `Seccomp: 2`, `NoNewPrivs: 1`; no process has `--no-sandbox`; the log has no sandbox FATAL.
5. Limits: uses a helper from another Chromium build (worked with Chrome's on 2026-12-03; not guaranteed by Chromium); never chown/chmod or delete files of the installed app; no sysctl or AppArmor change; an agent started from inside AutoByteus inherits the app's AppArmor profile, which allows namespaces, so its result does not show a contributor's terminal (check `/proc/self/attr/current`; use `systemd-run --user` to reproduce a terminal's context).
6. What the sandbox does not do: it confines the renderer (web content) only. The embedded server, agent runtimes and their tools run as you, with your file access (they listed `/opt` and `~/.ssh` names in evaluations); use a throwaway user, container or VM for filesystem isolation.

**Bad shape avoided (B):** four backends each writing "… isn't signed in …" with their own words and checks.

## Backward-Compatibility Rejection Log (Mandatory)

No compatibility path. `CLAUDE_RUNTIME_AUTHENTICATION_FAILED` stays for a different failure (not a compatibility alias).

## Change / Refactor Sequence

Commits, so the merge plan can list them (CON-001, CON-004): (1) A; (2) B shared error + Codex; (3) B Claude, Grok, Antigravity; (4) C; (5) D.1 + D.2 (web); (6) E; (7) D.3 after SR-002. No commit touches `scripts/public/docker/`, `TESTING.md`, `RELEASE.md` or `DESIGN.md`.

## Key Tradeoffs

- B text names the node relatively rather than by name (DEC-003); naming it needs run contexts to carry their node (FU-001).
- B Codex: a short delay (one `account/read`, ~100 ms) after the first 401 instead of ~19 s of retries.
- E: relies on Chrome's helper when present; documented as a limit.

## Risks

- Codex `codexErrorInfo` shape changes on upgrade → unit tests on recorded payloads; the gated live check in AC-B1.
- Interrupting a Codex turn while its last retry is in flight → the handler drops later errors of the reported turn.
- D.3 widens admission (user decision).

## Guidance For Implementation

- Reproduction to start from: B — `evidence/SD-B1-codex-not-signed-in-probe.mjs <throwaway CODEX_HOME> <cwd>` (host; safe), `evidence/SD-B4-grok-acp-probe.mjs` (only in a disposable container: `docker run --rm -v <probe>:/probe/p.mjs:ro --entrypoint bash autobyteus/autobyteus-server:beta -lc 'node /probe/p.mjs'`); C — the loop in `evidence/SD-C1-hdd-10-runs.log`'s header (fails ~4/10 on the HDD today); E — `evidence/SD-E-probe-isolated-sandbox.sh` through `systemd-run --user` (see SD-E4 for the env flags).
- Never probe Antigravity on the host (it uses the user's sign-in; E-B3). Never touch docker-8001/8002 or the running app.
- Server test runs: one at a time, `pnpm prepare:source` first in a fresh worktree; pnpm via corepack (TESTING.md).
- The watcher test: positive steps wait with a bounded, labelled `until`/`vi.waitFor` on the asserted condition (TESTING Rule 12); "nothing happened" checks write a sentinel change after the ignored one and wait for the sentinel's effect, or await `monitor.whenReady()` where no fake watch's `ready` is pending. No production member is added for tests (DESIGN rule 11).
