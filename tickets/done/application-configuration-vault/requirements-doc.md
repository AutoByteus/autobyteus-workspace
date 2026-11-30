# Requirements Document — Application configuration and secrets through the platform vault

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `application-configuration-vault`
- Request / ticket: Project Task `autobyteus-37` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), "Let applications declare custom configuration, with secrets stored in the platform secret vault"
- Requested by (the user, or the delegating agent's address): `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), for Ryan (user)
- Requirements owner: Solution Designer
- Date: 2026-11-30
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's message of 2026-11-30 announcing this baseline (SR-001) to the user in its conversation
- Exact approved requirements baseline / solution revision: SR-001 (this document as committed on `codex/application-configuration-vault`)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: An AutoByteus application cannot declare settings of its own. The host setup page before entry configures only execution resources (agent or team, runtime, model, model config, workspace, member overrides), and the platform secret vault has no application consumer. An application that needs its own key (a search API, a CRM, payments) has no safe place for it, so it would have to collect and store the key itself, which is exactly the unsafe pattern the platform should prevent. Ryan: without custom configuration on the setup page, applications "will be kind of quite limited"; the vault "can be considered as a core functionality from the platform itself".
- Affected actors or systems: application authors (manifest, backend SDK, devkit validation); Studio users (setup page, in-app Configure panel); the server (manifest parsing, configuration storage, secret vault, worker bridge, package removal); the application worker; agents of application runs.
- Desired outcome: An application declares typed configuration fields, secrets included, in `application.json`. Studio renders them on the setup page and blocks entry until required fields are valid. Non-secret values are stored as the application's host-managed settings. Secret values are stored in the platform vault and are only ever shown as set or not set. The application backend reads the values and resolves a secret only when it uses it. No secret value reaches the application's page, the model, logs, notifications or packages. Removing the application removes its secrets.
- Observable definition of success: a sample application with Lead Radar's settings (text, choice, multi-choice, number, optional secret) can be configured on the setup page, its backend uses the values (a tool handler calls a fake external service with the secret), and evidence from runs shows that the secret value appears in none of: the app page's traffic, the model's tool results, server and worker logs, notifications, the package, or any API response.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | SCN-001, SCN-007 | Manifest v5 has no configuration declaration; the parser rejects unsupported keys. | An application may declare configuration fields (key, label, help text, kind, required, default, simple validation). Invalid declarations are rejected at import/discovery and by the devkit validator. A secret field cannot carry a default. | Existing manifest fields, `executionResourceSlots`, `agentTools`; an app without fields behaves exactly as today. | `application-manifest.ts`, `manifests.ts` (investigation notes F-01) |
| BEH-002 | User | SCN-002, SCN-003 | Setup page (`ApplicationLaunchSetupPanel`) shows execution-resource slots only; entry is gated on launch readiness, save state and dirty drafts. | The setup page also shows the application's configuration fields with label, help, defaults and validation feedback; the user saves them; entry is blocked while a required field is missing or any saved value is invalid, with the reason, and while edits are unsaved. The same section is available from the in-app Configure panel. | Slot editing, slot gating, reset, preview, immersive panel, host launch lifetime. | `applicationSetupGate.ts`, web `docs/applications.md` (F-05) |
| BEH-003 | User | SCN-003, SCN-004 | No application secrets exist. | A secret field shows only `Set` / `Not set` (or that the vault is unavailable), with Replace and Remove. The value is never shown back, never prefilled and never returned by any API. | Provider/MCP/integration secret behavior and Settings pages. | `secret-management-service.ts`, `mcp-server-secret-fields.ts` (F-02, F-03) |
| BEH-004 | System | SCN-005, SCN-006 | Backend handler context has storage, notifications, agent execution, agent resources, published artifacts; no configuration. | Every backend handler and lifecycle hook can read the current configuration (non-secret values plus each secret's set/not-set state) and resolve one declared secret at the moment of use. Saved changes are visible on the next read without reload. | Existing context capabilities and their bridging. | `ApplicationHandlerContext` in `sdk-contracts/src/index.ts`, `application-engine-context-capability-handler.ts` (F-06) |
| BEH-005 | System | SCN-006 | Worker→host frames (query/command/route/GraphQL/WebSocket results, tool results, notifications) are written to stdout, which the supervisor also appends to `logs/worker.stdout.log`. | A resolved secret value never appears in any worker→host frame, notification, tool result, response to the page, or in the worker log files, also when the application's own code returns or prints it verbatim. | The protocol, its completion coupling, and logging of everything else. | `application-worker-supervisor.ts` l.66-72, `application-worker-entry.ts` l.35 (F-07) |
| BEH-006 | Operational | SCN-008 | Removing a package keeps each application's platform state and app data (persisted-known reconciliation, QUARANTINED). | Explicitly removing a package removes the secrets of the applications it contained. Their non-secret values follow the application's other platform state (kept, as launch setup is). After re-import, the secret fields read `Not set`. | Package removal itself, app data and launch-setup retention, reload. | `application-package-command-service.ts` l.76-107, server `docs/modules/applications.md` (F-08) |
| BEH-007 | Contract | SCN-001 | Packages never contain host state; packing writes only bundle files. | Packages (devkit `pack` output, imported package roots) never contain a configuration value or secret; the manifest carries declarations only. | Pack/validate/import flow. | `docs/custom-application-development.md` (F-09) |
| BEH-008 | Operational | SCN-009 | Standalone host uses package defaults for execution resources and has no setup page. | Standalone: the backend sees declared defaults and every secret `Not set`; no entry gate. Documented; a standalone configuration entry is a follow-up (FU-002). | Standalone startup and behavior for apps without fields. | `standalone-application-host/*`, `applications.md` dual-host section (F-10) |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Application author | Declare settings, use them in the backend | A typed declaration, a backend API, validation errors at pack/import | No way to ship a secret in the package |
| Studio user | Configure an app before entry and later | Fill and save fields; secrets entered once, shown only as set/not set | Never sees a stored secret again |
| Application backend | Call external services with the user's key | Resolve a secret only at the moment of use | Cannot resolve another application's secrets or undeclared fields |
| Agent (model) of an app run | Use external services through app tools | Gets tool results, never the secret | — |
| Lead Radar (autobyteus-36, paused on this Task) | First real user | Disclosure name and role (text), draft tone (choice), platforms (multi-choice), maximum leads (number), optional Tavily key (secret) | Its build resumes when this Task is delivered |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Author declares configuration fields in `application.json`; devkit and server validate them | SCN-001, SCN-007 |
| UC-002 | Studio user fills, saves, replaces and removes configuration values on the setup page and the in-app Configure panel; entry is gated | SCN-002, SCN-003, SCN-004 |
| UC-003 | Application backend reads values and resolves a secret at the moment of use (including inside an app tool handler) | SCN-005, SCN-006 |
| UC-004 | Secret values are kept out of page, model, logs, notifications, API responses and packages | SCN-006 |
| UC-005 | Removing a package removes its applications' secrets | SCN-008 |
| UC-006 | Documentation of the feature and of the "agents use secrets only through app tools" pattern | — |

### Out Of Scope

- A "test this key" validation hook; declared required runtime capabilities; OAuth-style Connect (proposal's later scope; FU-003).
- A configuration entry for the standalone host (FU-002).
- A frontend SDK API for reading configuration; the app page reads what its backend chooses to return.
- Process isolation of application backends (they run as the same OS user and are trusted code, as documented in `secret_management.md` "LOCAL_HARDENED" and the custom-application guide's trust boundary).
- The pre-existing same-origin reach of the app page to the node's API (FU-001).
- Migrating Lead Radar itself (autobyteus-36 adopts the feature).
- Changes to provider, MCP or integration secrets.

### Non-Goals

- Field kinds beyond text, number, boolean, choice, multi-choice and secret (no file, date, multiline, nested or per-run settings).
- Notifying a running backend when configuration changes (it reads current values on each call).
- Secret redaction of transformed values (encoded, split or partial copies) written by application code; redaction covers exact values.

### Preserved Behavior Boundary

- Preserved: the preserved-behavior column of BEH-001…BEH-008; launch setup gate behavior (AC-004 adds conditions, removes none); existing vault consumers and their catalog rules; existing worker protocol semantics.
- Invariant: an application that declares no configuration fields sees no change on the setup page, in gating, storage or its backend.

### Prerequisites

None. The framework probe from autobyteus-36 (all five checks passed) and this investigation found nothing outside this ticket that blocks it.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The manifest can declare an ordered list of configuration fields. Each field has a unique key, a label, optional help text, a kind (`text`, `number`, `boolean`, `choice`, `multiChoice`, `secret`), `required`, and an optional default (not allowed for `secret`). Validation: text `maxLength` and `pattern`; number `min`, `max`, `integer`; choice/multi-choice a non-empty unique option list (value + label), defaults among the options. | BEH-001 | Must | Lead Radar needs text, choice, multi-choice, number, secret; boolean is the common remaining kind | N/A | Task direction; DEC-001 |
| REQ-002 | An invalid declaration (duplicate key, unknown kind or property, default on a secret, default violating its validation, bad pattern, empty options) makes the application invalid at import/discovery with a diagnostic naming the field, and fails `autobyteus-app validate`/`pack`. | BEH-001, BEH-007 | Must | Authors learn at pack time; a secret can never ship in a package | N/A | DEC-002 |
| REQ-003 | The Studio setup page and the in-app Configure panel show the declared fields in declared order, with label, help, kind-appropriate input, effective value (saved, else default) and validation feedback. Users save and reset values; non-secret values are validated on save against the current declaration. | BEH-002 | Must | Ryan's setup-page direction | N/A | Task direction |
| REQ-004 | Entry is blocked, with the reason shown, while: a required field has no valid value (saved or default); a saved value is invalid against the current declaration; a required secret is not set or its state cannot be read; configuration edits are unsaved or saving. Optional fields never block when empty. | BEH-002 | Must | Gate on required fields, consistent with the existing gate | N/A | Task direction; DEC-005 |
| REQ-005 | A secret field is shown only as `Set`, `Not set` or `Unavailable` (vault not ready), with Replace and Remove. The value is write-only: it is never prefilled, displayed, or returned by any API, error or event. Secret values are stored only in the platform vault, scoped to the application and field, and never in the application's platform state, app database, files or package. | BEH-003 | Must | Core of the user's request | Vault has value-free status and per-consumer authorization today (F-02) | Task direction |
| REQ-006 | The backend handler context (queries, commands, routes, GraphQL, WebSocket handlers, event and artifact handlers, agent tool handlers, lifecycle hooks) exposes configuration: reading the current non-secret values (saved, else default) and each secret's set state, and resolving one declared secret field at the moment of use. The resolved value is a wrapper that renders as redacted when stringified, serialized or inspected and gives the plain value only through an explicit call. Reads reflect the latest saved values without restarting the worker. | BEH-004 | Must | Backend owns the use of keys | Existing context-capability bridge carries per-app host calls with host-derived application ID (F-06) | Task direction; DEC-004 |
| REQ-007 | An application can only read and resolve its own declared fields: the application identity comes from the host, never from the backend's input; an undeclared key or another application's field is refused. Resolution failures are value-free typed errors (not set, vault unavailable, not declared). | BEH-004 | Must | Isolation between applications | N/A | DEC-004 |
| REQ-008 | No resolved secret value reaches: any worker→host frame (results to the page, agent tool results to the model, notifications, WebSocket messages, event results), the worker's stdout/stderr log files, server logs, or any API response — including when application code returns or prints the exact value. Exact occurrences are replaced by a redaction marker. | BEH-005 | Must | User constraint: "No secret value may reach the app's page, the model, logs, notifications or exported packages" | Read: worker stdout is both protocol and log (F-07); scrubbing feasibility is a design item, proved by validation | Task constraint; DEC-003 |
| REQ-009 | Explicit removal of a package removes the vault secrets of every application it contained. A removal that cannot reach the vault still completes; the leftover entries are unreachable by any consumer and are reported value-free. After re-import, those secret fields read `Not set`. Non-secret values are kept with the application's other platform state. | BEH-006 | Must | Task direction: "removing the app removes its secrets" | N/A | DEC-006 |
| REQ-010 | A secret whose field is no longer declared (after a package update) can never be resolved, and is removed at the latest when the package is removed. A saved non-secret value for an undeclared key is ignored. | BEH-004, BEH-006 | Should | Package updates change declarations | N/A | DEC-007 |
| REQ-011 | Standalone host: the backend configuration API works with declared defaults and every secret `Not set`; no gate; documented. | BEH-008 | Must | Standalone has no setup page today | N/A | DEC-008 |
| REQ-012 | Docs: `docs/custom-application-development.md` (declaration, backend API, the app-tool pattern for agents, threat boundary), server module docs (applications, secret management, engine), web applications doc, SDK READMEs, glossary. A test-fixture application in the repo declares every field kind and uses them (it is also the E2E subject); Lead Radar (autobyteus-36) becomes the first maintained sample when it adopts the feature. The maintained samples (Brief Studio, Socratic Math Teacher) are not changed. | — | Must | Done-when | N/A | Task direction |

## Acceptance Criteria

| AC ID | Related REQ | Related Behavior / Scenario | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | BEH-001 / SCN-001, SCN-007 | Packages with valid and invalid declarations (each invalid case of REQ-002) | Valid one imports and its fields appear on the setup page; each invalid one is quarantined with a field-named diagnostic and fails `autobyteus-app validate` | Secret with default rejected | Unit tests for parser and devkit validator; server import test |
| AC-002 | REQ-003, REQ-004 | BEH-002 / SCN-002 | App with Lead Radar-like fields (required text, choice with default, multi-choice, number min/max, optional secret) | Fields render in order with defaults; Enter is disabled with a reason while the required text is empty; saving a valid value enables Enter | Number out of range or pattern mismatch: save refused with field message | Web component tests; browser E2E in a built Studio |
| AC-003 | REQ-005 | BEH-003 / SCN-003, SCN-004 | User sets, replaces, removes the secret | State goes Not set → Set → Set → Not set; no response, page state or DOM ever contains the value after save | Vault locked/read-only: state Unavailable, save fails with value-free message | Browser E2E with a fake secret value; grep of captured network/DOM |
| AC-004 | REQ-004 | BEH-002 | A required secret not set; a saved choice no longer among the options after package reload; unsaved edits | Entry blocked with the respective reason in each case; slot readiness still gates as before | App without fields: gate unchanged | Unit tests of the gate; regression of existing gate tests |
| AC-005 | REQ-006, REQ-007 | BEH-004 / SCN-005 | Backend query reads configuration; tool handler resolves the secret and calls a fake external HTTP service | Query returns non-secret values and `secret: set`; the fake service receives the exact secret; a value saved later is seen by the next read without reload | Resolve of unset secret → typed NOT_SET; undeclared key → refused; app B cannot resolve app A's field | Integration test through a real worker; E2E with a local fake service |
| AC-006 | REQ-008 | BEH-005 / SCN-006 | Test app deliberately returns the resolved value in a query result, a tool result, a notification and a WebSocket message, and prints it with `console.log` / `console.error` | Page, model-facing tool result, notification and WebSocket payloads contain only the redaction marker; `worker.stdout.log`, `worker.stderr.log` and the server log contain no occurrence of the value | `JSON.stringify(wrapper)` / string interpolation of the wrapper give the marker | E2E with a unique fake secret value and a byte search of every captured payload, log file and the model's recorded tool result (run memory/trace) |
| AC-007 | REQ-008, REQ-005 | BEH-005, BEH-007 / SCN-006 | After AC-003…AC-006 runs | No occurrence of the fake value in: the app's storage folder (platform.sqlite, app.sqlite, logs, runtime), the package root, the server data folder except the vault's encrypted table, the run memory/trace of the agent | — | Byte search of the data directory after the E2E run |
| AC-008 | REQ-009, REQ-010 | BEH-006 / SCN-008 | App with a set secret; package removed; package re-imported | After removal the vault has no entry for that application; after re-import the secret reads Not set, non-secret values are still present | Vault unavailable during removal: removal succeeds; warning without value; entry unreachable | Server integration test; vault entry inspection |
| AC-009 | REQ-011 | BEH-008 / SCN-009 | Same app started with the standalone host | Backend reads defaults; secret Not set; app starts | — | Standalone host test |
| AC-010 | REQ-012 | — | Docs review | Docs describe declaration, backend API, app-tool pattern, threat boundary and standalone behavior; a sample app uses fields | — | Delivery docs sync review |
| AC-011 | Preserved | BEH-001…BEH-008 | Existing apps (Brief Studio, Socratic Math Teacher) without fields | Setup, entry, backend and removal behave as before | — | Existing test suites pass |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator | Goal Or Event | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence / Decision | Related REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | Contract | Application author | Declare settings | `application.json`, `autobyteus-app pack/validate` | App project | Author adds fields, packs, validates | Package valid; no values in it | Invalid declaration fails with field diagnostic | Supported Normal Scenario | Task direction | REQ-001, REQ-002 / AC-001 |
| SCN-002 | User | Studio user | Configure before first entry | `/applications/:id` setup page | App imported, nothing saved | User fills required fields, saves, clicks Enter | Entry allowed once valid and saved | Required missing → Enter disabled with reason | Supported Normal Scenario | Task direction | REQ-003, REQ-004 / AC-002, AC-004 |
| SCN-003 | User | Studio user | Provide an API key | Setup page secret field | Secret Not set | User types key, saves | Shows Set; value never shown again | Vault not ready → Unavailable, save fails value-free | Supported Normal Scenario | Task direction | REQ-005 / AC-003 |
| SCN-004 | User | Studio user | Rotate or remove a key while the app is open | In-app Configure panel | Secret Set, app running | Replace or Remove, save | Backend's next resolve uses the new state | — | Supported Normal Scenario | Proposal (form reachable later) | REQ-003, REQ-005, REQ-006 / AC-003, AC-005 |
| SCN-005 | System | Application backend | Use settings | Any handler or hook | Configuration saved | Backend reads values; resolves a secret right before calling the service | Call made with the user's key | Unset/unavailable → typed error; app shows its own message | Supported Normal Scenario | Task direction | REQ-006, REQ-007 / AC-005 |
| SCN-006 | System | Agent of an app run | Use an external service | App tool call | Agent selects the app tool | Tool handler resolves the secret, calls the service, returns only the result | Model sees the result only; no value in page, logs, notifications | Buggy handler returns or prints the key → redacted | Supported Normal Scenario (buggy-handler case: Supported Explicit Edge Scenario, by the user's constraint) | Task constraint | REQ-008 / AC-006, AC-007 |
| SCN-007 | Contract | Package update | Declarations change | Package reload/re-import | Saved values exist | New declaration applied | Undeclared values ignored, undeclared secrets unresolvable; invalid saved values block entry until fixed | — | Supported Normal Scenario | Existing reload behavior | REQ-004, REQ-010 / AC-004 |
| SCN-008 | Operational | Studio user | Uninstall an app | Settings → application packages → Remove | Secrets Set | Remove package | Its apps' secrets are gone; re-import shows Not set | Vault unavailable → removal completes, orphan unreachable | Supported Normal Scenario | Task direction | REQ-009 / AC-008 |
| SCN-009 | Operational | Developer / operator | Run app standalone | `autobyteus-app dev` / `start` | App declares fields | Host starts | Backend sees defaults, secrets Not set | — | Supported Normal Scenario | Standalone host docs | REQ-011 / AC-009 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` (setup page section)
- Linked UI/UX or interaction supplement: N/A — not applicable (no Product Design requested; the section follows the existing setup panel's visual language)
- Product ticket record, design repository, user confirmation, visual baseline: N/A — not applicable
- Required screens, states, transitions: a "Settings" section in `ApplicationLaunchSetupPanel` (both the pre-entry and Configure variants) listing fields; per-kind inputs (text input, number input, toggle, select, multi-select checkboxes, secret: status badge + Replace/Remove, password input while replacing); field errors under the field; required marker; Save / Reset for the section; host chrome strings in English and Chinese (labels and help come from the manifest as written).
- Product decisions that need the user: none.

## Quality And Non-Functional Requirements

| Quality ID | Related REQ / AC | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005, REQ-008 / AC-006, AC-007 | Security | Zero occurrences of a unique fake secret value in every captured page payload, model-facing tool result, notification, log file, API response, run memory and data folder outside the vault table | Studio E2E run of the test app | Byte search |
| QR-002 | REQ-007 | Security | Cross-application resolve and undeclared-key resolve are refused in 100% of attempts | Two test apps | Integration test |
| QR-003 | REQ-005 | Security | Tests use fake values only; no real keys | All tests | Review |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes` (new data only)
- Data or state that must be preserved: all existing platform state, launch overrides, app data and vault entries.
- Loss acceptable: secrets of removed packages (by design).
- Constraints: new storage only; no migration of existing data is expected (design confirms).
- Unknowns: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Application manifest (`application.json`) | New optional declaration; strict parsing | `manifests.ts`, `application-manifest.ts`; not a frozen contract per DESIGN.md rule 9 (proposal) | Design confirms version handling |
| Backend SDK / sdk-contracts / devkit (published `@autobyteus/*` packages) | New context API and validation | `docs/custom-application-development.md` | Release of the packages per RELEASE.md |
| Server secret vault | New application consumer, value-free status, removal | `secret_management.md` | Read-only test vault refuses saves |

## Supplemental Artifacts

| Artifact Path | Purpose | Related REQ / AC | Status | Approval Applicability |
| --- | --- | --- | --- | --- |
| Task context `framework-task-proposal-app-configuration.md` | Origin proposal (autobyteus-36 FW-001) | All | Input | Not behavior-defining; superseded by this doc |
| Task context `README.md` (autobyteus-36 step-1 probe) | Current app run lifecycle evidence | AC-005, AC-006 | Input | Evidence only |

## Assumptions

| ID | Assumption | Why | Validation / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Application backend code is trusted code (same OS user); the platform guards its own delivery paths and redacts exact values, not deliberate exfiltration by the app. | Defines the threat boundary | Documented (REQ-012) | Accepted (existing trust model) |
| ASM-002 | Package reload is the update path; removal is a deliberate uninstall. | REQ-009 semantics | Design confirms | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which field kinds in v1? | Scope | Lead Radar needs text, choice, multi-choice, number, secret | Those five plus boolean (common, trivial); no file/date/multiline. | Solution Designer | Decided |
| DEC-002 | May a secret field have a default? | A default would ship a value in the package | — | No: rejected at validation. Closes the package path by construction. | Solution Designer | Decided |
| DEC-003 | How to keep a secret out of page/model/logs/notifications when app code mishandles it? | The user's constraint covers all paths | Rely on author discipline only, or redact exact values at the worker's outbound boundary | Redact: the worker is the one choke point for every outbound frame and both log streams, and it knows which values it resolved. A redacting wrapper type covers accidental stringification. Limits (transformed values) are a stated non-goal. | Solution Designer | Decided |
| DEC-004 | What the backend gets | Least privilege | Values injected at start; or read/resolve on demand | On demand through the host bridge, host-derived application ID; secrets resolved per use, never cached by the platform in the worker beyond the call. | Solution Designer | Decided |
| DEC-005 | Do invalid saved values block entry? | Package updates | Existing rule: invalid saved overrides stay visible and block | Same rule for configuration, for consistency. | Solution Designer | Decided |
| DEC-006 | What does package removal delete? | Hard-to-undo deletion; consistency | Today removal keeps platform state and app data | Delete secrets only (credentials must not outlive the app the user uninstalled; the Task's direction); keep non-secret values with the other retained platform state. | Solution Designer (within the Task's direction) | Decided |
| DEC-007 | Secrets of fields dropped by an update | Orphans | Delete at reload, or make unresolvable | Unresolvable immediately; removed at package removal at the latest. Design may delete earlier. | Solution Designer | Decided |
| DEC-008 | Standalone host | It has no setup page | Build an entry, or defaults only | Defaults only in v1, documented; entry is FU-002. Studio is where the Task's setup page lives. | Solution Designer | Decided |
| DEC-009 | Frontend read API | Proposal mentioned the page reading non-secret settings | SDK API vs backend query | Backend query (one line for the author); avoids a second surface. | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001 | SCN-001 |
| REQ-002 | UC-001, UC-004 | BEH-001, BEH-007 | AC-001 | SCN-001, SCN-007 |
| REQ-003 | UC-002 | BEH-002 | AC-002 | SCN-002, SCN-004 |
| REQ-004 | UC-002 | BEH-002 | AC-002, AC-004 | SCN-002, SCN-007 |
| REQ-005 | UC-002, UC-004 | BEH-003 | AC-003, AC-007 | SCN-003, SCN-004 |
| REQ-006 | UC-003 | BEH-004 | AC-005 | SCN-005 |
| REQ-007 | UC-003 | BEH-004 | AC-005 | SCN-005 |
| REQ-008 | UC-004 | BEH-005 | AC-006, AC-007 | SCN-006 |
| REQ-009 | UC-005 | BEH-006 | AC-008 | SCN-008 |
| REQ-010 | UC-005 | BEH-004, BEH-006 | AC-004, AC-008 | SCN-007 |
| REQ-011 | UC-003 | BEH-008 | AC-009 | SCN-009 |
| REQ-012 | UC-006 | — | AC-010 | — |

## Architecture Phase Input

- Approved scenarios: SCN-001…SCN-009.
- Constraints: value-free APIs; host-derived application identity; no secret in platform.sqlite/app.sqlite/package; preserved gate and vault behavior; standalone unchanged except defaults.
- Deferred to design: manifest version handling; storage of non-secret values and of secret references; vault consumer identity and secret ID scheme; worker redaction mechanism; REST vs GraphQL for setup; removal hook placement; SDK contract version.
- Facts to verify: whether top-level unknown manifest keys are rejected; package reload vs re-import paths (ASM-002); what the engine client does with non-JSON stdout lines.
- Risks: worker stdout doubles as the protocol channel and the log; same-origin app page (FU-001).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction, user informed)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
