# Design Review Report — application-configuration-vault (autobyteus-37)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-configuration-vault/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/application-configuration-vault/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/application-configuration-vault/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/application-configuration-vault/design-spec.md` (SR-001, at commit `fa72967b84`)
- Supplemental Task Artifacts Reviewed: `prototype/application-configuration-contract.prototype.test.ts`; `follow-ups.md`; `handoff.md`
- Relevant Solution Revision IDs: SR-001
- Architecture Review Revision Record: `tickets/in-progress/application-configuration-vault/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete, SR-001 (Large / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: code read in the worktree at `fa72967b84` (base `origin/personal` @ `445f5f2c9f`); one Node probe of the proposed text redaction (below, AR-001).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: five packages; a new manifest contract and SDK context member; a new vault consumer; a change to how every byte the worker writes leaves the process; a new persisted table; a package-removal hook. All are listed High-risk surfaces.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. Apps declare typed fields. Studio fills them and gates entry. Secrets live only in the vault and are shown value-free. The backend reads values and resolves secrets at the moment of use. No resolved value leaves the worker. Removing a package removes its secrets.
- Relevant existing behavior and evidence confirmed: Yes (statements below).
- Scope guardrail confirmed: Yes. UC-001…UC-006 are in scope. FU-001 (app page same-origin), FU-002 (standalone entry), FU-003, process isolation and transformed-value redaction are out of scope or non-goals. Preserved: the BEH-001…BEH-008 preserved columns, including BEH-005 "the protocol, its completion coupling, and logging of everything else".
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or preserved-behavior ID: `Yes`.
- Remaining material ambiguity: none.
- Statements about existing code the design relies on, opened at their cited lines:
  - Worker frames go to `process.stdout` through `JsonLineFrameWriter` (`application-worker-entry.ts` l.35). The supervisor pipes stdout and stderr to the two log files (`application-worker-supervisor.ts` l.66-72 of the class body). The host parses stdout and silently drops lines that are not JSON (`application-engine-client.ts` l.185-191). Confirmed. The last point matters for AR-001.
  - The capability handler receives the host-owned `applicationId` (`application-engine-context-capability-handler.ts` l.16-20). Handlers are registered before `loadDefinition` (`application-engine-launcher.ts` l.125-132), so `lifecycle.onStart` can use `context.configuration`. Confirmed.
  - Typed error `code` passthrough exists only for stream-subscribe errors (`application-engine-client.ts` l.259-268; `application-worker-host-bridge-client.ts` l.54-77 of the class). Confirmed.
  - The transition computes `removedApplicationIds` inside `commitAndRecover` (`application-catalog-transition-service.ts` l.128-136). A readiness failure after the commit throws and triggers the rollback path (l.105-117, l.167). So "after commit" must mean after `commitAndRecover` returns, next to `finalizeAfterCommit` (l.119). This is implementable as designed.
  - Both hosts initialize the vault before the application runtime. Studio: `server-runtime.ts` l.162, before `buildStudioServer` at l.200. Standalone: `start-standalone-application-host.ts` l.165, before l.319. The conclusion of A-10 holds. Its citation `build-studio-server.ts l.135` is the runtime build, not the vault initialization. This needs no action.
  - Manifest strictness: server `application-manifest.ts` l.429 and devkit `application-root-validator.ts` l.107. Confirmed. The server file is 485 lines, near the 500 limit the design respects.
  - The MCP precedent `() => getSecretVaultRuntime().requireService()` is at `mcp-server-secret-fields.ts` l.54. `requireService()` throws `VAULT_UNAVAILABLE` (`secret-vault-runtime.ts` l.60-68). Confirmed.
  - Re-import keeps the application ID: `buildCanonicalApplicationId(packageId, localApplicationId)` (`application-bundle-identity.ts`). Confirmed. AC-008's "non-secret values still present" relies on it.
  - `ApplicationPlatformStateStore.withTransaction` → `ensurePlatformStatePrepared` → `preparePlatformState` → `requireApplicationBundle` (`application-storage-lifecycle-service.ts` l.61-66, l.102-103). It fails for an application that is no longer in the catalog. `withExistingTransaction` (`application-platform-state-store.ts`) does not check the catalog. The design does not say which one DS-004 uses (AR-003).

| Behavior ID | Kind | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | Pass | Pass | Pass (DS-005) | Confirmed | — |
| BEH-002 | User | Pass | Pass | Pass (DS-001) | Confirmed | — |
| BEH-003 | User | Pass | Pass | Pass (DS-001) | Confirmed | — |
| BEH-004 | System | Pass | Pass | Pass (DS-002) | Confirmed | — |
| BEH-005 | System | Pass | Pass | Fail: the redactor can break the preserved protocol (DS-003) | Confirmed (basis); design needs correction | AR-001 |
| BEH-006 | Operational | Pass | Pass | Pass with a gap in the storage access path (DS-004) | Confirmed | AR-003 |
| BEH-007 | Contract | Pass | Pass | Pass (DS-005) | Confirmed | — |
| BEH-008 | Operational | Pass | Pass | Pass (same service, no rows → defaults/NOT_SET without a vault call) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `prototype/application-configuration-contract.prototype.test.ts` | Pass | Pass (investigation inventory, design A-03/A-05) | Pass | Pass. W9 uses a secret containing `"` and `\`, which stays inside JSON strings, so it cannot show AR-001. | Pass (evidence, not behavior-defining) | Add a walk for AR-001's case when revised |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Feature; triggers listed | — |
| Root-cause classification is explicit and evidence-backed | Pass | No Design Issue Found; A-01, A-06, A-07, A-09 verified | — |
| Refactor decision is explicit | Pass | No; fetch-helper move only | — |
| Refactor decision is supported by the concrete design sections | Pass | Removal plan, file mapping | — |

## Data Contract Verdict

| Record / Message | Field / Writer / Reader | Identities / Lifecycle | Walked With Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Field declaration (`configurationFields[]`) | Pass | Pass | Pass (W1) | Pass | Pass | Pass |
| Configuration row (`__autobyteus_application_configuration_values`) | Pass (`updated_at` dropped for having no reader) | Pass (CHECK one-of, lifecycle stated) | Pass (W2-W8) | Pass (real SQLite) | Pass | Pass |
| Vault entry / consumer `applicationConfiguration` + `app-config.<uuid>` | Pass | Pass | Pass | Pass (real `SecretManagementService`) | Pass | Pass |
| Configuration view / readiness (REST GET/PUT) | Pass | Pass | Pass | Pass | Pass (declaration carried once) | Pass |
| Save request `changes[]` | Pass | Pass | Pass (W3, W5) | Pass | Pass | Pass |
| Backend snapshot / resolve / error codes / `ApplicationSecret` | Pass | Pass (host ID only) | Pass (W4, W6) | Pass | Pass | Pass |
| Worker output (frames, console, logs), redacted form | Pass | N/A | Partial: W9 covers only secrets that occur inside JSON strings | Fail: not checked for a secret that matches a JSON number, literal or key (AR-001) | Pass | Fail (AR-001) |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner / Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass (REST facade → service) | Pass | Pass | Pass | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass. Who calls `remember` is implicit; see Residual Risks note N-1. | Pass | Pass |
| DS-003 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Fail (AR-001: the local spine's output is not always a valid frame) |
| DS-004 | Primary | Pass | Pass | Pass (transition drives the sequence; service owns the effect) | Pass | Pass | Pass | Pass (storage access gap: AR-003) |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationConfigurationService` | Pass | Pass | Pass | Pass | REST, capability handler and transition each get a `Pick` |
| `ApplicationConfigurationSecrets` | Pass | Pass | Pass | Pass | Only user of the consumer, as `McpServerSecretFields` |
| `WorkerOutputRedactor` | Pass | Pass | Pass | Pass | Single choke point for both streams |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Clear | Forbidden Explicit | Direction Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Transition → configuration (`Pick`) | Pass | Pass (package owners never; AFB-003) | Pass | Pass | Owner above both drives the sequence |
| Engine handler → configuration (`Pick`) | Pass | Pass | Pass | Pass | Injected through launcher deps |
| Secrets → vault provider | Pass | Pass | Pass | Pass | Principle 16 conditions recorded and verified (vault initialized first in both hosts) |
| Web → sdk-contracts + REST | Pass | Pass (AFB-002) | Pass | Pass | — |

Composition root and lookups (Principle 16): `Pass`. The one lookup, the vault provider, meets the three conditions. A missing service becomes the user-visible `UNAVAILABLE` state, which REQ-005 approves. It is not a silent fallback.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| REST GET/PUT `/applications/:applicationId/configuration` | Pass | Pass | Pass | Low | Pass |
| Worker capability `configuration.read` / `resolveSecret` | Pass | Pass | Pass (host ID; key only from worker) | Low | Pass |
| `removeSecretsOfRemovedApplications(applicationIds)` | Pass | Pass | Pass | Low | Pass |
| `context.configuration.read()` / `.resolveSecret(key)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `ApplicationConfigurationSecrets` owns reference allocation, ordering with compensation, and value-free mapping. The REST and capability `Pick`s are narrowed types of the owner, not new layers.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Per-app host settings storage | Pass | Pass | N/A | Pass | `ApplicationPlatformStateStore` (see AR-003 for which method) |
| Secret custody | Pass | Pass | N/A | Pass | New consumer only |
| Backend access | Pass | Pass | N/A | Pass | Context-capability bridge |
| Redacting value type | Pass | Pass | Pass | Pass | sdk-contracts cannot depend on autobyteus-ts |
| Worker output redaction | Pass | Pass | Pass | Pass | New, at the right choke point; its form is AR-001 |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spine | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| sdk-contracts | Pass | Pass | Pass | Pass | One parser and validator for server, devkit and web |
| server `application-platform/configuration/` | Pass | Pass | Pass | Pass | Beside `launch-configuration/` |
| server `application-engine` | Pass | Pass | Pass | Pass | — |
| server `application-orchestration` (transition) | Pass | Pass | Pass | Pass | — |
| web setup section / composable / gate | Pass | Pass | Pass | Pass | Panel does not grow |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Declaration parser + value validator | Pass | Pass | Pass | Pass | Server result authoritative |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationConfigurationFieldDeclaration` | Pass | Pass | Pass | Pass (union per kind) | Pass | — |
| `ApplicationConfigurationFieldState` | Pass | Pass | Pass | Pass | Pass | — |
| `ApplicationConfigurationSnapshot` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed with a decision (Principle 11): `Pass`. The bundle model, GraphQL `Application` (unchanged), the devkit and the gate are each decided.

Vocabulary (Principle 15): `Fail` (AR-002, low). "Configuration reference" is a second name for the glossary's existing "Secret reference".

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `application-configuration.ts` (contracts) | Pass | Pass | Pass | Pass | Holds types plus parser/validator/error; one feature contract |
| `application-configuration-service.ts` / `-value-store.ts` / `-secrets.ts` | Pass | Pass | Pass | Pass | — |
| `application-worker-output-redactor.ts` | Pass | Pass | N/A | Pass | Form per AR-001 |
| Web section / field input / composable / REST client | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Placement | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `application-platform/configuration/` | Pass | Pass | Low | Pass | — |
| `application-engine/worker/*` new files | Pass | Pass | Low | Pass | — |
| `components/applications/setup/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Panel-local `readErrorMessage` / `fetchJson` | Pass | Pass | Pass | Pass | Move |
| Dead code in touched files | Pass | N/A | Pass | Pass | "None found by reading; type checks confirm" |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Retained | Clean Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Manifest version / backend contract version | No | Pass | Pass | Optional key under v5; DESIGN.md rule 9 |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| New per-app table; new vault entries | `Not Affected` | Pass (Data Migration Guideline §2 answered) | Pass | N/A | Pass | Reads tolerate an absent table (existing `hasCurrentTable` pattern) |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1-9 | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Manifest, row, view, PUT, backend use | Yes | Pass | Pass | Pass | — |
| Redaction of a frame | Yes | Pass for string content | Fail: no example of a secret that matches a non-string token | Fail | AR-001 |

## Material Premise Validation

### MP-001 — A secret value that matches a JSON number, literal or key in a worker frame

- Related approved requirement or established contract: REQ-008 / BEH-005 (preserved: "the protocol, its completion coupling"); REQ-006 (backend calls work after a resolve).
- Relevant behavior IDs: BEH-005, BEH-004.
- Initiating basis kind: `User`.
- Initiating trigger: an author declares a `secret` field, which the contract lets any credential use (REQ-001 has no format rule for secrets). The Studio user enters a credential made only of digits, such as a PIN or a numeric account or chat ID, and saves it on the setup page (SCN-003).
- Support evidence: the setup page secret input (REQ-005). The save validation accepts any non-empty secret (prototype `save`: `!change.secret` only).
- Forward path:
  1. The backend calls `resolveSecret` (SCN-005/006), and the worker remembers the value (DS-002).
  2. Every later worker write passes the text redactor (DS-003).
  3. Frames carry numbers: the response `id` echoed from the host's incrementing `nextRequestId` (`application-engine-client.ts` l.112), and app data such as counts or timestamps.
  4. The redactor replaces the digit run inside a number token, which yields invalid JSON.
  5. The host's `handleLine` silently drops the line (l.186-191), so the pending request is never settled.
- Lifecycle preconditions and consequence: measured with the design's own algorithm (`node -e`, secret `"1234"`). `{"id":1234,…}` became `{"id":<redacted-secret>,…}` and `{"count":51234}` became `{"count":5<redacted-secret>}`. Neither parses. A string occurrence (`"pin 1234"`) stays valid. Consequence: queries, commands, tool calls or capability requests of that application silently hang or fail for the worker's lifetime. That breaks the preserved protocol and completion coupling. A tool call's agent also gets no result.
- Reachability: `Reachable`.
- Review consequence: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. The basis is confirmed and the architecture is sound and well evidenced. One material correctness gap in the redactor (AR-001) and two small corrections (AR-002, AR-003) need a design revision before implementation.

## Findings

### AR-001 — Text redaction of serialized frames can break the worker protocol

- Type: `Design Impact`
- Severity: Medium-High (blocking)
- Protects: BEH-005 preserved behavior ("the protocol, its completion coupling"); REQ-006 / AC-005 (backend calls keep working after a resolve); REQ-008.
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: DS-003 replaces each remembered value as plain text in every chunk written to stdout, and protocol frames are such chunks. When a secret matches text outside a JSON string, the frame becomes invalid JSON. Examples are a digit run inside a number, `true`/`null`, or an object key. The host drops invalid lines silently, so the request that frame answers never completes. The design's Risks row says over-redaction "only affects output text". That is true for string content, but false for the protocol.
- Evidence: MP-001 (measured). W9 used only a secret that appears inside strings, so the prototype could not show this.
- Required update: state in the design how a protocol frame stays well-formed JSON whatever the secret value, and correct the Risks row. One way: the worker redacts a frame at the value level (string values and keys) before serializing it, and applies text replacement only to non-frame writes (console, direct writes, stderr, crash output). Choose the shape and the owner. The redactor owns the whole stdout path, and the frame writer hands it frames, so one owner drives both. Add a prototype or test walk with a digits-only secret appearing in a number and in a response `id`.
- Why proportionate: the change stays inside the one new owner (`WorkerOutputRedactor`). It adds no new product behavior and no secret-format policy. Without it, a supported user input can silently break an application for the life of its worker.
- Recommended recipient: Solution Designer.

### AR-002 — "Configuration reference" is a second name for "Secret reference"

- Type: `Design Impact`
- Severity: Low
- Protects: REQ-012 (glossary in docs); Principle 15 via the project glossary as vocabulary authority (DESIGN.md "Domain vocabulary").
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: `GLOSSARY.md` l.286 already defines **Secret reference** as what an owner stores in place of a secret value (`mcp.<uuid>`). The design's Terminology adds **Configuration reference** for the same concept (`app-config.<uuid>` stored in the row). A reader will also take "configuration reference" to mean a reference to configuration. The code side is consistent: the column is `vault_secret_id`.
- Required update: use the existing term. Widen the glossary's "Secret reference" beyond `mcps.json` (an MCP or application-configuration owner's stored `vaultSecretId`) instead of adding a new word. Also confirm that "Secret field" in the new section is scoped against the MCP section's "Secret field (`field`)", as the design already does for "Secret state".
- Recommended recipient: Solution Designer.

### AR-003 — DS-004 must open a removed application's `platform.sqlite` without the catalog check

- Type: `Design Impact`
- Severity: Low
- Protects: REQ-009 / AC-008.
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: DS-004 runs after the commit, when the removed applications are no longer in the catalog. The store's `withTransaction`/`withDatabase` path calls `ensurePlatformStatePrepared` → `requireApplicationBundle`, which throws for those IDs (`application-storage-lifecycle-service.ts` l.61-66, l.102-103). The design names neither this fact nor the method to use. A natural implementation, reusing the write path of the save flow, would then fail every removal. The prototype opened its SQLite file directly, so it did not show this.
- Required update: state that the removal step uses `ApplicationPlatformStateStore.withExistingTransaction` / `withExistingDatabase`, which work by storage layout without the catalog. A removed app with no `platform.sqlite` has nothing to remove. Cite the lines.
- Recommended recipient: Solution Designer.

## Classification

`Design Impact` (AR-001, AR-002, AR-003). No requirement gap.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- N-1 (note, not a finding): DS-002 has the worker remember the value before app code receives it, but the design does not say how the context factory reaches the redactor. Keep it visible: the worker entry, as composition root, passes the redactor (or `Pick<…, "remember">`) through `ApplicationBackendHost` to `ApplicationHandlerContextFactory`. Do not use a module singleton. Worth one line while revising AR-001.
- A package reload that drops a whole application from a package leaves that app's secret rows and entries in place. A later removal of the package does not include it, because `oldApplicationIds` come from the live snapshot. REQ-009/REQ-010 cover explicit removal and dropped fields, not dropped applications. This is not a finding and no machinery is required. If it matters, it is a follow-up.
- Output written outside `process.stdout`/`stderr.write`, such as `fs.writeSync(1, …)` or a child process with inherited stdio, bypasses redaction. ASM-001 accepts this: the backend is trusted code and redaction covers accidental exposure. The design's escalation trigger covers any other path found during implementation.
- Redaction keeps resolved values in worker memory for the worker's lifetime. They are not used to serve later reads, so DEC-004's "no caching" intent holds. The design records this.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 Reachable; no machinery rests on an unsupported premise)
- Notes: classification `Large` / `High` confirmed. The rest of the package (data contract, spines, ownership, vault consumer, bridge, removal sequencing, web gate, persisted-data decision) passes and needs no rework. On re-review, only AR-001…AR-003 and the sections they touch need rechecking.
