# Requirements Document — Follow-ups of application configuration: app page isolation, standalone entry, dropped-app secrets, setup header, later extensions

## Document Status

- Status: `Approved` (REQ-001…REQ-011). Round A (REQ-001…REQ-007) delivered. Round B (REQ-008…REQ-010) in design. REQ-011 closes item 5 by decision.
- Current solution revision ID: `SR-008`
- Package identifier: `application-configuration-follow-ups`
- Request / ticket: Project Task `autobyteus-39` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), "Follow-ups of the application configuration feature: isolate app pages from the node's Studio APIs (security, first), configuration leftovers, and later extensions"
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), for Ryan (user)
- Requirements owner: Solution Designer
- Date: 2026-12-01
- Approved by and reference: REQ-001…REQ-008: `Solution Designer within the direction (user informed)`. Reference: the Solution Designer's message to Ryan of 2026-12-01 in its conversation (SR-001). REQ-009…REQ-011 and DEC-005…DEC-007: decided by the Solution Designer under Ryan's explicit delegation (Ryan, 2026-12-01, in this conversation: "you decide because you are the solution engineer"), SR-004.
- Exact approved requirements baseline / solution revision: SR-001 (REQ-001…REQ-008, AC-001…AC-009); REQ-001 refined in SR-002; AC-006 reworded in SR-003; REQ-008/AC-009 refined and REQ-009…REQ-011 with AC-010…AC-014 added in SR-004; REQ-010/AC-013 widened to the page card and entry gate, and AC-009 given its load condition, in SR-006 (under Ryan's delegation); REQ-008/AC-009 and AC-010 refined for the base's devkit engine boundary in SR-007, and AC-009 in SR-008 (under Ryan's delegation)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem:
  1. An application's page runs same-origin with the node. The desktop attaches the owner credential to every request to the node, so any script in an app page can call every Studio REST, GraphQL and WebSocket endpoint as the owner (investigation F-01, F-02).
  2. Standalone apps cannot be configured (F-12).
  3. A package reload that drops an application leaves its secrets behind (F-13).
  4. The setup header talks about execution resources to apps that only have settings (F-15).
  5. Three later extensions are unsized and undecided (F-16).
- Affected actors or systems: Studio users and the desktop app; application pages and their backends; app authors (devkit, frontend SDK contract docs); standalone operators; the server's origin rule, node access gate and app routes.
- Desired outcome: An app page runs isolated. It can reach only its own application's sanctioned endpoints and nothing else on the node, while every existing app keeps working without a rebuild. Standalone operators can configure an app. The remaining items are resolved as Ryan decides.
- Observable definition of success: In desktop Studio, a script inside an app page that calls node GraphQL, a Studio REST route, another app's backend or a Studio WebSocket is refused. Brief Studio and Socratic Math Teacher, as already built, still start, call their backends, receive notifications and talk to their agents.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | SCN-001, SCN-002 | App page origin = node origin; owner credential attached; every owner/phone route reachable from page script | The app page runs in an opaque origin wherever the node serves it, and reaches only its own application's sanctioned endpoints | The page's own sanctioned endpoints (assets, backend queries/commands/GraphQL/routes, notifications, backend WebSockets, agent communication) | F-01…F-04 |
| BEH-002 | Contract | SCN-001, SCN-003 | Host↔page handshake checks the node origin; transport URLs come from the bootstrap | The handshake works with an opaque page origin. Already-built bundles need no change | Iframe contract v4 query hints, ready/bootstrap events, bootstrap payload shape (no authentication field the app sees) | F-03, F-05 |
| BEH-003 | System | SCN-004 | Other `Origin: null` content (user HTML previews, extension pages) is refused by the node | Unchanged: such content gains no access, including to any app's endpoints | Same | F-06, F-07 |
| BEH-004 | Operational | SCN-005 | The devkit and other programmatic owner callers use `/graphql` and `/rest/applications/<id>/backend/*` with the owner credential and no Origin | Unchanged | Same | F-09 |
| BEH-005 | Operational | SCN-006 | Standalone apps see defaults and every secret Not set; no way to enter values | An operator command lists, sets and unsets an app's values and secrets in the standalone host's data dir | The standalone backend configuration API (REQ-011 of autobyteus-37) | F-12 |
| BEH-006 | System | SCN-007 | A reload that drops an app keeps its secret rows and vault entries | Secrets of really-gone apps removed on reload; invalid apps keep theirs; package removal includes invalid apps (DEC-005) | Removal of a whole package removes its apps' secrets; non-secret settings stay | F-13, F-14 |
| BEH-007 | User | SCN-008 | One header text for every app | Header per declaration (DEC-006) | Slots-only apps keep today's text | F-15 |
| BEH-008 | Contract | — | Not available | Not built; follow-up FU-006 (DEC-007) | — | F-16 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Studio user (owner) | Use third-party and own apps safely | An app cannot act as them on the node | No visible change to working apps |
| App author | Ship apps that keep working | No rebuild needed; the isolation contract is documented | Browser storage is unavailable in the page (DEC-003) |
| Standalone operator | Run an app outside Studio with its settings | A command to enter values and secrets | Secret values never appear in argv, shell history or output |
| Ryan | Decide items 3, 4, 5 | Options with a recommendation | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Open and use an app in desktop Studio with the page isolated from the node | SCN-001, SCN-002 |
| UC-002 | Develop an app against Studio with the devkit | SCN-003, SCN-005 |
| UC-003 | Configure a standalone app from the command line | SCN-006 |
| UC-004 | Reload a package that drops an app (per DEC-005) | SCN-007 |
| UC-005 | See a setup header that matches what the app declares (per DEC-006) | SCN-008 |
| UC-006 | The later extensions Ryan chooses (per DEC-007) | — |

### Out Of Scope

- Isolating app **backends** (the worker is trusted code; ASM-001 of autobyteus-37 stands).
- Changing how extension pages, user-file previews or the in-app browser are isolated.
- A web setup page on the standalone host (DEC-004).
- Apps on the phone (they are not rendered there, F-10).

### Non-Goals

- No new app-facing authentication field or API. The isolation is the host's and the node's job.
- No change to the bootstrap payload shape the page sees.

### Preserved Behavior Boundary

- Already-built app packages, the frontend SDK API and the iframe contract v4 wire behavior.
- Programmatic owner access to `/graphql` and `/rest/applications/<id>/backend/*` (devkit).
- The refusal of `Origin: null` everywhere outside an app page's own sanctioned endpoints.
- The autobyteus-37 configuration behavior, apart from the items here.

### Prerequisites

None found.

### Review Authority

Approved requirements govern. A reviewer proposal outside them is a recommendation until Ryan approves it.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An application page served by the node runs in an opaque origin (sandboxed: scripts, form submission handlers and dialogs allowed; no same-origin, no popups, no top navigation). This holds in the Studio iframe and also when the page's URL is opened any other way. (SR-002: forms and dialogs added because maintained apps need them, evidence SD-02.) | BEH-001 | Must / Critical | Same origin is the exposure (F-02) | Measured: F-04 | Task item 1; DEC-001 |
| REQ-002 | From an app page, the node accepts only that page's own sanctioned endpoints: its UI assets, its backend queries, commands, GraphQL and routes, its notifications WebSocket, its backend route WebSockets and its agent-communication WebSocket. Every other node REST, GraphQL or WebSocket endpoint is refused, by the node itself and not only by the browser. | BEH-001 | Must / Critical | The Task's "app traffic only through the bootstrap/backend gateway" | Measured: F-04 (the node refuses `Origin: null` today) | Task item 1 |
| REQ-003 | An app page cannot reach another application's endpoints. | BEH-001 | Must / Critical | Today any app can drive any other app's backend (F-02) | N/A | DEC-002 |
| REQ-004 | Content that is not that application's launched page gains no access it does not have today. This covers previewed user or agent HTML files, extension pages, other apps' pages and other sites, even though they also run with `Origin: null` and the desktop attaches the owner credential to their requests. | BEH-003 | Must / Critical | Admitting `Origin: null` by route alone would open app backends to them (F-07) | Read: F-07 | Preserved behavior |
| REQ-005 | Existing app packages built with the current SDK keep working without a rebuild: startup handshake, backend calls, notifications, backend WebSockets and agent communication. | BEH-001, BEH-002 | Must / Critical | Task constraint | Read: F-03, F-05 | Task item 1 constraints |
| REQ-006 | Programmatic owner callers keep their access unchanged (the devkit's import, reload and GraphQL calls). | BEH-004 | Must | Preserved | Read: F-09 | Preserved behavior |
| REQ-007 | The app-author documentation states the isolation contract: opaque origin, no browser storage or cookies, no access to node APIs, traffic only through the SDK's transport. | BEH-002 | Must | Third-party authors must know | N/A | DEC-003 |
| REQ-008 | The standalone host's configuration can be managed with an operator command, `autobyteus-app config`, for one app's standalone data dir: the `start` data dir by default (`--data-dir` to choose another), or the `dev` session's with `--dev`. Subcommands: `list` (each field with its value, default or none, secrets only as Set / Not set / Vault unavailable, and the readiness issues), `set <key> <value>` (a value typed by the field's kind: number, `true`/`false`, a choice, a comma-separated multi-choice), `set-secret <key>`, `clear <key>` (removes a saved value or a secret). Values are validated against the app's declarations by the same rules as Studio, and nothing is written when a value is invalid. A secret value is read from a hidden prompt on a terminal or from stdin when piped, never from an argument, and is never printed. The command works whether or not the host is running, and a running host sees the change on the backend's next read. Like the devkit's other standalone commands, it uses the AutoByteus found by `--autobyteus <path>`, the `AUTOBYTEUS_INSTALLATION` variable or the standard install location. An AutoByteus that cannot configure standalone applications is refused with one line asking to update AutoByteus, and nothing changes. The secret reaches that AutoByteus only over the devkit's private channel to it, never in arguments, environment or output (SR-007). Documented. | BEH-005 | Should | Standalone apps cannot be configured today | N/A | Task item 2; DEC-004; SR-004 |
| REQ-009 | When a package reload or a single application's reload completes, the secrets (vault entries and secret rows) of every application of that package that is really gone are removed, as package removal does. An application is really gone when the reloaded package has neither a valid application nor an invalid-manifest diagnostic for it. An application whose manifest only became invalid keeps its secrets. Non-secret settings stay. Package removal also removes the secrets of the package's applications that were invalid at the time. A transition that fails and is rolled back removes nothing. | BEH-006 | Should | Leftover encrypted keys of apps that no longer exist; a manifest mistake must not wipe a user's keys | Read: F-13, F-14 | Task item 3; DEC-005 |
| REQ-010 | The setup wording matches what the application declares, with the texts of DEC-006 in English and Chinese: slots only (unchanged), settings only, slots and settings. It covers the setup panel header (pill, heading, description) on the setup page and in the in-app Configure panel, and on the setup page also the application card's pill and the entry gate's title and description (SR-006, DEC-009). Until the setup has loaded, the pills show "App setup" and the gate title is the neutral one. | BEH-007 | Should | Wrong wording for settings-only apps | N/A | Task item 4; DEC-006 |
| REQ-011 | None of the later extensions (a) "test this key" hook, (b) declared runtime capabilities, (c) OAuth Connect is built in this Task. Each is closed by decision and recorded as a follow-up (FU-006) for its own Task when an application needs it. | BEH-008 | — | No application needs them; (b) and (c) are Large and lack a basis in the platform | Read: F-16 | Task item 5; DEC-007 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | BEH-001 / SCN-002 | A test app page script, running in the real desktop Studio or a real Chromium host against a real node with the owner credential attached, calls `POST /graphql`, a Studio REST route (e.g. `/rest/applications/<id>/configuration`), an owner action route and a Studio WebSocket | Every call is refused and no handler runs. The page's origin is `null` | A refusal shown only in the browser is not enough: the same requests sent with `Origin: null` and the owner credential directly to the node are refused too | E2E in real Chromium/Electron plus server tests |
| AC-002 | REQ-002, REQ-005 | BEH-001, BEH-002 / SCN-001 | Brief Studio and Socratic Math Teacher, packages as built from the base branch, opened in Studio | They start (ready/bootstrap), call their backends, receive notifications, use backend WebSockets where they declare them, and talk to their agents | — | E2E with the maintained apps and the configuration fixture app |
| AC-003 | REQ-003 | BEH-001 / SCN-002 | App A's page calls app B's backend, notifications and agent-communication endpoints | Refused | — | E2E / server tests |
| AC-004 | REQ-004 | BEH-003 / SCN-004 | A previewed HTML user file and an extension page (both `Origin: null`, owner credential attached) call an app's sanctioned endpoints and node APIs | Refused, as today | — | E2E / server tests |
| AC-005 | REQ-001 | BEH-001 / SCN-002 | The app's entry URL is opened top-level, outside the Studio iframe | The page still runs with origin `null` and has no node access | — | Browser test |
| AC-006 | REQ-006 | BEH-004 / SCN-005 | The devkit's Studio-mode calls (`/graphql`, import, `POST /rest/applications/<id>/backend/reload`) sent with the owner credential and no `Origin`, as `autobyteus-app dev --host studio` sends them | They work as before this change, and the app then runs in Studio | The shipped devkit sends no credential, so any node refuses it, before and after this change (FU-002 of this ticket, pre-existing; outside Round A) | Devkit/server test (SR-003: reworded from the command itself to the calls it makes, because the command fails on the base too) |
| AC-007 | REQ-002 | BEH-001 / SCN-001 | An app page is reloaded, re-entered, or its app is removed or reloaded | It keeps working after reload or re-entry. After removal its endpoints refuse | — | E2E |
| AC-008 | REQ-007 | BEH-002 | Docs | The iframe contract and custom-application docs state the isolation contract | — | Docs review |
| AC-009 | REQ-008 | BEH-005 / SCN-006 | Operator runs `autobyteus-app config` for a standalone app declaring text, number, boolean, choice, multi-choice and secret fields, with the host stopped, with it idle, and with it running agents that write back to back (SR-006), for the `start` data dir and with `--dev` | `list` shows values and Set/Not set. `set` stores typed values; an invalid one (a non-number, an unknown choice) is refused with the field's message and nothing changes. `set-secret` with the value piped on stdin makes the secret Set, and the value appears in no output, argument or log. The running backend reads the new value and resolves the secret on its next read. `clear` restores the default / Not set | Unknown field → clear error, no change; `set` on a secret field and `set-secret` on a value field are refused; a read-only (test) vault refuses `set-secret` with its message; an AutoByteus without the configuration capability is refused with the update line before any secret prompt, and nothing changes (SR-007, SR-008); a configuration result from a newer AutoByteus with a field kind or state this devkit does not know is shown with that word as given, never as another state, and the command does not fail (SR-008) | Devkit CLI test against a real standalone data dir and a running built host |
| AC-010 | REQ-009 | BEH-006 / SCN-007 | A package with apps A and B; A has a secret and a non-secret value saved; A is deleted from the package; the package is reloaded, or updated to a version without A (the base's `update` kind, SR-007) | A's vault entry and secret rows are gone; A's non-secret row stays in its storage; B's secrets are untouched | — | Server integration/E2E with a real vault |
| AC-011 | REQ-009 | BEH-006 / SCN-007 | A's manifest is made invalid; the package (or A alone) is reloaded; then the manifest is fixed and reloaded again | While invalid, A's secret entry is kept; after the fix, A's secret shows Set again | — | Same |
| AC-012 | REQ-009 | BEH-006 / SCN-007 | A is invalid in the live catalog; the whole package is removed | A's secrets are removed with the package's other apps' secrets | A reload or removal that fails and is rolled back removes no secret | Same |
| AC-013 | REQ-010 | BEH-007 / SCN-008 | Setup page and Configure panel of a settings-only app, a slots-only app and an app with both, in English and Chinese | Each shows its DEC-006 texts in the panel header, and on the setup page in the card pill and the entry gate; slots-only unchanged everywhere; while loading the pills read "App setup" and the gate title is neutral | — | Web component specs + rendered check |
| AC-014 | REQ-011 | BEH-008 | — | `follow-ups.md` FU-006 records (a), (b), (c) with their sizes; nothing of them is built | — | Docs review |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Studio user | Use an app | Applications → open app | App installed and ready | Setup page → enter → page loads, handshake, backend calls, notifications, agents | App works as before | Backend error shown by the app | Supported Normal Scenario | Existing app flow | REQ-001, REQ-002, REQ-005 / AC-002, AC-007 |
| SCN-002 | System | App page code (third-party or compromised) | Call node APIs as the owner | Script in the page | App open | `fetch`/WebSocket to node APIs or another app | Refused | — | Supported Explicit Edge Scenario (the Task's security direction) | Task item 1; F-02 | REQ-001…REQ-003 / AC-001, AC-003, AC-005 |
| SCN-003 | Contract | Iframe contract v4 | Handshake | Page load | — | ready → bootstrap | Delivered to the opaque-origin page | Wrong-launch messages ignored | Supported Normal Scenario | Contract doc | REQ-005 / AC-002 |
| SCN-004 | System | Other `null`-origin content | Reach node or app endpoints | Previewed HTML file, extension page | Desktop attaches credential | Request to app endpoints | Refused | — | Supported Explicit Edge Scenario (preserved refusal) | F-07 | REQ-004 / AC-004 |
| SCN-005 | Operational | App developer | Develop against Studio | `autobyteus-app dev --host studio` | Node running | Import, reload, open | Works | — | Supported Normal Scenario | Devkit docs | REQ-006 / AC-006 |
| SCN-006 | Operational | Standalone operator | Configure a standalone app | New devkit command | App built, data dir exists or is created | list / set / unset / set secret | Values stored; backend reads them | Invalid value refused | Supported Normal Scenario | Task item 2 | REQ-008 / AC-009 |
| SCN-007 | System | Package reload | An app disappears from a package | Package reload | App had secrets | Reload | Per DEC-005 | Invalid manifest ≠ removed (F-14) | Supported Normal Scenario | Task item 3 | REQ-009 |
| SCN-008 | User | Studio user | Understand the setup page | Setup page | App has settings and no slots, or both | Opens setup | Header matches | — | Supported Normal Scenario | Task item 4 | REQ-010 |

## UI, Interaction, And Experience Requirements

- Item 1 has no visible change for working apps.
- Item 4 texts are proposed in DEC-006 for Ryan's choice.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, REQ-003, REQ-004 | Security | Enforcement on the node: a request with `Origin: null` is admitted only on one launched page's own sanctioned endpoints. Browser CSP is defense in depth, not the only barrier | All node listeners serving Studio | Server tests with crafted requests |
| QR-002 | REQ-005 | Compatibility | Zero changes required in already-built app bundles | Maintained apps and fixture | E2E with base-branch builds |
| QR-003 | REQ-008 | Security | Secret values never in argv, logs or command output | CLI | Test asserts output and argv |

## Data Continuity And Acceptable Loss

- Item 1: no persisted data. Any per-launch scope is transient, and losing it on a server restart is acceptable if the page recovers through re-entry or reload (AC-007).
- Item 2: writes the same rows and vault entries as Studio.
- Item 3: depends on DEC-005. Secrets of an app that is only invalid must not be lost (F-14).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Chromium sandboxed iframes / CSP `sandbox` | Opaque origin, `Origin: null` on requests, module scripts CORS-fetched, `connect-src` path matching | F-04 (Measured, Chromium 1248) | Electron's Chromium should behave the same; to be confirmed in the real desktop E2E |
| Desktop `NodeCredentialAttacher` | Attaches owner credential by URL to sandboxed frames too | F-02 | — |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `probes/sandbox-origin-probe.mjs`, `evidence/SD-01-sandbox-origin-probe.log` | Premises of item 1 | REQ-001…REQ-004 | Current | Evidence only |
| `probes/sandbox-flags-probe.mjs`, `probes/sandbox-clipboard-probe.mjs`, `evidence/SD-02-sandbox-flags-probe.log` | Sandbox flags maintained apps need | REQ-001, REQ-005 | Current | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Third-party apps relying on browser storage are rare enough to accept the break, with documentation | DEC-003 | No maintained app uses it (F-08) | Accepted |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Isolation mechanism family | Shapes everything in item 1 | (a) opaque-origin sandbox (attribute + server CSP); (b) separate origin per app (other port or host names) | (a): it is the project's established pattern (extension pages, user files), works for remote and Tailscale-served nodes without extra ports or host names, and is measured (F-04). (b) needs a second listener or wildcard host names that remote access does not provide. Design details belong to the design spec. | Solution Designer | Decided |
| DEC-002 | Isolate apps from each other too? | Today any app page can drive another app's backend | Yes / no | Yes. The Task asks for traffic only through the app's own gateway, and the same mechanism gives it. | Solution Designer | Decided |
| DEC-003 | App pages lose `localStorage`, IndexedDB and cookies | Inherent to an opaque origin | Accept and document / keep same-origin (defeats item 1) | Accept and document. No maintained app uses them (F-08). Apps keep state in their backend. | Solution Designer | Decided |
| DEC-004 | Standalone entry: web setup page or operator command | Task leaves it open | Web page / CLI | CLI. The standalone host has no owner authentication and may listen beyond loopback (F-12), so a web page would let anyone who reaches it write settings and secrets. The CLI runs where the data dir is. | Solution Designer | Decided |
| DEC-005 | Secrets of an app a package reload drops | Leftover encrypted secrets vs. losing a user's keys | (A) On reload, remove the secrets of apps that are really gone (no app and no invalid-manifest diagnostic left in the package). Keep those of apps that only became invalid. Non-secret settings stay, as on removal. (B) Keep them until the whole package is removed, which also requires the removal to find apps that were dropped earlier. | (A): a dropped app no longer exists, so its keys should not linger. It matches what package removal already does. Excluding invalid apps protects against a manifest typo wiping keys (F-14). Cost: if the app comes back in a later version, the user re-enters its secrets. | Solution Designer, delegated by Ryan (2026-12-01) | Decided: (A) |
| DEC-006 | Setup header texts | Visible wording | See "Proposed header texts" below | The proposal: each text says what the page asks for, and slots-only apps keep today's text | Solution Designer, delegated by Ryan (2026-12-01) | Decided: the proposed texts |
| DEC-009 | Do the page card's pill and the entry gate follow the header variant? (FU-008, API/E2E B-13) | On the setup page of a settings-only app they still say "Launch setup" / "Confirm launch setup…" right above Round B's "App setup / Before you start" | Widen REQ-010 / leave as a follow-up | Widen. Item 4's goal is a setup page whose wording matches the app; two contradicting lines on the same page defeat it, and the change is small and in the same component family. Texts in "Header texts" below | Solution Designer, delegated by Ryan (2026-12-01) | Decided: widened (SR-006) |
| DEC-007 | Which later extensions to build now | Scope and cost | (a) "Test this key" hook: Medium. (b) Required runtime capabilities with a warning: Large, needs a capability model the platform lacks. (c) OAuth Connect: Large, no OAuth infrastructure exists. (F-16) | Build none in this Task; close them by decision. (a) becomes its own Task when Lead Radar adopts settings and users need to check a key; (b) and (c) wait for a real app need (FU-006). | Solution Designer, delegated by Ryan (2026-12-01) | Decided: none built |
| DEC-008 | Staging | Item 1 is urgent | Round A: item 1. Round B: items 2, 3, 4. Item 5: built in a Round C only if Ryan chooses any | As the Task asks. No Round C: DEC-007 builds none | Solution Designer | Decided |

### Header texts (DEC-006, decided)

| App declares | Pill | Heading | Description |
| --- | --- | --- | --- |
| Slots only (unchanged) | Launch setup | Saved resource and launch defaults | Choose app-declared execution resources plus any supported runtime, model, or workspace defaults for later app-owned runs. Saving this form never starts a run. |
| Settings only | App setup | Before you start | Enter the settings this application needs. Saving never starts a run. |
| Slots and settings | App setup | Resources and settings | Choose the agents or teams this application runs, with any runtime, model or workspace defaults, and enter its settings. Saving never starts a run. |

Chinese: settings only "应用准备 / 开始之前 / 填写此应用所需的设置。保存不会启动运行。"; both "应用准备 / 资源与设置 / 选择此应用运行的智能体或团队，以及运行时、模型或工作区默认值，并填写其设置。保存不会启动运行。"

Setup page card pill (DEC-009): the same pill as the panel header for each case.

Entry gate (DEC-009):

| App declares | Gate title | Gate description |
| --- | --- | --- |
| Slots only (unchanged) | Confirm launch setup before opening the app | Review or save the host-managed resource and launch defaults below, then enter the application. This gate never starts a run by itself. |
| Settings only | Check the settings before opening the app | Review or save the application settings below, then enter the application. This gate never starts a run by itself. |
| Slots and settings | Check the setup before opening the app | Review or save the resources and settings below, then enter the application. This gate never starts a run by itself. |
| Still loading | Check the setup before opening the app | (the existing waiting reason) |

Chinese gate: settings only "进入应用前先检查设置 / 请先查看或保存下方的应用设置，然后再进入应用程序。这个步骤本身不会启动运行。"; both and loading title "进入应用前先检查应用准备", both description "请先查看或保存下方的资源与设置，然后再进入应用程序。这个步骤本身不会启动运行。"

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001, AC-005 | SCN-002 | SD-01 probe |
| REQ-002 | UC-001 | BEH-001 | AC-001, AC-002, AC-007 | SCN-001, SCN-002 | SD-01 probe |
| REQ-003 | UC-001 | BEH-001 | AC-003 | SCN-002 | — |
| REQ-004 | UC-001 | BEH-003 | AC-004 | SCN-004 | — |
| REQ-005 | UC-001 | BEH-001, BEH-002 | AC-002 | SCN-001, SCN-003 | — |
| REQ-006 | UC-002 | BEH-004 | AC-006 | SCN-005 | — |
| REQ-007 | UC-002 | BEH-002 | AC-008 | — | — |
| REQ-008 | UC-003 | BEH-005 | AC-009 | SCN-006 | — |
| REQ-009 | UC-004 | BEH-006 | AC-010, AC-011, AC-012 | SCN-007 | — |
| REQ-010 | UC-005 | BEH-007 | AC-013 | SCN-008 | — |
| REQ-011 | UC-006 | BEH-008 | AC-014 | — | — |

## Architecture Phase Input

- Round A designs REQ-001…REQ-007. Investigation notes, "Notes For Architecture Design", list the open technical questions.
- REQ-008 joins Round B with REQ-009 and REQ-010 once Ryan decides.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes` (REQ-001…REQ-008)
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` for REQ-001…REQ-011 (REQ-009…REQ-011 under Ryan's delegation, SR-004)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes` (Round B)
- Remaining blocker: none
