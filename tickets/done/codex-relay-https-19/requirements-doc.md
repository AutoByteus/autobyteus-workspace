# Requirements Document: autobyteus-19

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-005
- Package identifier: `codex-relay-https-19`
- Request / ticket: autobyteus-19 "Share a Codex ChatGPT login through the provider relay by serving the relay over HTTPS"
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-02
- Approved by and reference: User, 2026-12-02, in the Solution Designer conversation: "I trust your reasonable suggestions" (answer to the DEC-001/DEC-006 question, after "Anyway is this possible or not possible" and the clarification that the product change still has to be built)
- Exact approved requirements baseline / solution revision: this document at SR-002 (DEC-001 = B, DEC-006 = a)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: on a relayed node (docker-8001, sandboxes) Codex cannot run on the relay node's Codex ChatGPT login. autobyteus-581 tried it with Codex's built-in OpenAI provider pointed at the relay; Codex refused the model call because, for that provider, it requires an HTTPS workspace backend, and the relayed node's local relay is plain HTTP on loopback. 581 removed the Codex login-token path (DEC-116).
- Affected: the node owner; the relay node (desktop, holds the Codex login); the relayed node (no credentials).
- Desired outcome: listing Codex as a login-token runtime on a relayed node makes Codex there run on the relay node's ChatGPT login, like Claude and Grok on theirs, with no credential on the relayed node.
- Observable success: a Codex run on a relayed Docker node answers; the relay node's activity log shows `openai` `loginToken` calls with 200; the container holds no Codex credential.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Operational | SCN-001 | `codex_app_server` in `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` stops startup | Accepted; Codex then uses the `openai` relay with the login token | Unknown names still stop startup | investigation-notes BEH-001 |
| BEH-002 | User | SCN-001, SCN-002 | Codex on docker-8001 is signed out (no OpenAI API key offered) | Signed in and answering on the relay node's ChatGPT login | — | BEH-002 |
| BEH-003 | System | SCN-001, SCN-003 | The relay node has no Codex login source | The relay node attaches its own Codex login, read per call, never renewed; refused when C2 is off, the login is missing or expired | Claude and Grok sources unchanged | BEH-003 |
| BEH-004 | System | SCN-004 | A sandbox is never offered Codex on a login token | Offered when C2 is on and the relay node has a Codex login | Other offer entries unchanged | BEH-004 |
| BEH-005 | User | SCN-005 | Claude (login token), API-key relays (e.g. Gemini), Codex on the API key, unrelayed nodes work | Unchanged | All | BEH-005, BEH-006 |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Node owner (the user) | Run Codex agents on a relayed node without giving it credentials | Codex runs there on the desktop's ChatGPT login | Configuration stays as simple as for Claude |
| Relay node (desktop) | Lend its Codex login to its paired relayed nodes | Attaches it per call; never stores it elsewhere or renews it | Only while its owner's login-token switch (C2) is on |
| Relayed node (Docker node, sandbox) | Run Codex | Codex answers through the relay | Never holds a Codex credential |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | The owner turns Codex on for a relayed node's login token and runs Codex agents there | SCN-001, SCN-002 |
| UC-002 | The relay node supplies its Codex login to relayed Codex calls, or refuses clearly | SCN-001, SCN-003 |
| UC-003 | A sandbox started by the relay node gets Codex on the login token when available | SCN-004 |

### Out Of Scope

- Other runtimes' transport (Claude, Grok, native, DeepSeek Harness, Gemini and the other API-key relays).
- Antigravity relaying (FU-581-01), media providers (FU-581-03), integrations (FU-581-04), sandbox network limits (FU-581-05/06), Linux sandboxes (FU-581-02).
- Renewing the relay node's Codex login by AutoByteus.
- Any UI change; Codex on the API key; unrelayed nodes.

### Non-Goals

- Any HTTPS or TLS for the relay (DEC-001 = B); FU-581-07's HTTPS route is superseded for Codex.
- Codex's ChatGPT "apps"/connectors on a relayed node (U-2).

### Preserved Behavior Boundary

BEH-005; REQ-006; AC-005, AC-006. Invariant: no credential is ever stored on a relayed node; the relay node attaches it.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Codex is a login-token runtime again: with `codex_app_server` in a relayed node's login-token runtimes, Codex there is signed in and its runs answer through the `openai` relay on the relay node's Codex ChatGPT login. | BEH-001, BEH-002 | Must | The Task's goal | P19-01..05, P19-07 (both Codex versions in play) | Task; DEC-001 |
| REQ-002 | The relayed node holds no Codex credential and needs no account-specific setting: listing the runtime (and the relay node's C2 switch) is all the owner configures. Whatever Codex needs locally is a placeholder or the node pass. | BEH-002 | Must | 581's core rule; parity with Claude | P19-04, P19-05 (placeholder account ID works) | Task constraint; DEC-003 |
| REQ-003 | The relay node's Codex login source is its own Codex login (`$CODEX_HOME/auth.json`, else `~/.codex/auth.json`), read for each relayed call and never written or renewed by AutoByteus. Refusals, each with a text naming the owner's action: C2 off (`RELAY_LOGIN_TOKENS_OFF`), no Codex login (sign in to Codex on the relay node), expired login (use or sign in to Codex on the relay node). | BEH-003 | Must | Same rule as Grok (581 DEC-102): renewing from two places would sign one out | 581 reader (`b2e7e0d3bd`); P19 read the file per call | DEC-002 |
| REQ-004 | A sandbox started by a relay node is offered `codex_app_server` as a login-token runtime when C2 is on and the relay node has a Codex login. | BEH-004 | Should | Parity with Claude and Grok in 581 | 581 offer code | DEC-002 |
| REQ-005 | Transport for Codex's relayed calls (DEC-001 = B): the existing loopback HTTP relay of the relayed node; Codex runs as a custom model provider on the ChatGPT login with its WebSocket transport off. No certificate, certificate authority or TLS listener is added. | BEH-002 | Must | Codex's HTTPS rule binds only its built-in provider | P19-05, P19-07 | DEC-001 (user) |
| REQ-006 | Unchanged: Codex on the API key through the relay, Claude and Grok login tokens, every API-key relay, unrelayed nodes (Codex with the node's own login or key), the relay activity log's fields. | BEH-005 | Must | Task constraint | N/A | Task |
| REQ-007 | A relayed Codex run on the login token works like a Codex run on the relay node for normal agent work: several turns, tool calls (shell commands), and long conversations (compaction). | BEH-002 | Must | "Codex works" means agent work, not one reply | P19 one-turn only; multi-turn and compaction to be shown (U-1) | — |
| REQ-008 | The credential proxy documentation and the settings' descriptions say Codex can run on a relay node's login token, how, and its limits. | BEH-001 | Must | Docs currently say "not supported" (DEC-115) | N/A | Project docs rule |

## Acceptance Criteria

| AC ID | Requirement IDs | Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002, REQ-005 | BEH-002, SCN-001 | (DEC-006 a: a test-owned pair from this branch on this computer) Relay node with C2 on and the owner's Codex ChatGPT login; a paired relayed Docker node built from this branch with `codex_app_server` in its login-token runtimes and no OpenAI relay key | A Codex agent run answers; the relay node's activity log has `openai` `loginToken` lines with status 200, including `POST /backend-api/codex/responses`; the container has no Codex credential (no real token in any `auth.json`, no `OPENAI_API_KEY`/`CODEX_API_KEY`) | — | Live, per DEC-006 |
| AC-002 | REQ-007 | SCN-002 | As AC-001 | One run with at least two turns and a shell tool call completes; a forced compaction (or a long enough conversation) completes | Documented limitation if compaction runs locally instead of remotely (U-1) | Live |
| AC-003 | REQ-003 | SCN-003 | Relay node: C2 off; or no Codex login; or an expired login | The Codex run fails with the matching refusal text visible to the owner; nothing reaches chatgpt.com | — | Integration test (two nodes, real gate and handler) |
| AC-004 | REQ-003 | SCN-001 | After relayed Codex runs | The relay node's Codex login file is unchanged (content and modification time) by AutoByteus | — | Unit (reader never writes) + live check |
| AC-005 | REQ-006 | SCN-005 | docker-8001-shaped node | Claude on the login token and an API-key relay (Gemini) still answer; Codex on the API key keeps its launch shape | — | Live (Claude, Gemini) + unit (Codex API-key launch) |
| AC-006 | REQ-006 | SCN-005 | Unrelayed node | Codex launches exactly as today (no relay variables, its own login) | — | Unit |
| AC-007 | REQ-004 | SCN-004 | Relay node with C2 on and a Codex login | The sandbox start variables list `codex_app_server`; without the login or with C2 off they do not | — | Unit |
| AC-008 | REQ-001 | BEH-001 | `codex_app_server` in the setting; an unknown name in the setting | Accepted; unknown name still stops startup with `PROVIDER_RELAY_SETTINGS_INVALID` | — | Unit |
| AC-009 | REQ-005 | SCN-001 | Relayed node with Codex on the login token | Codex's relay URLs are the existing loopback `http://127.0.0.1:<port>/relay/openai…`; no certificate or key is created; no WebSocket upgrade reaches the relay | — | Unit (launch shape) + live (relay log) |
| AC-010 | REQ-008 | — | — | `credential_proxy.md`, settings descriptions and the glossary describe Codex's login-token mode | — | Review |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal Or Event | Trigger | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Node owner | Run a Codex agent on a relayed Docker node on the desktop's ChatGPT login | Owner adds `codex_app_server` to the Docker node's login-token runtimes and restarts it; runs a Codex agent there | Desktop relay node paired, C2 on, desktop Codex signed in | Codex launches on the relayed node; its calls go through the local relay to the desktop, which attaches its Codex login and forwards to ChatGPT | The agent answers | Relay node refuses (SCN-003) | Supported Normal Scenario | Task; P19 | REQ-001..003, 005; AC-001 |
| SCN-002 | User | Node owner | Longer Codex work on the relayed node | Multi-turn run with tools | As SCN-001 | Several turns, shell commands, compaction | Completes | — | Supported Normal Scenario | Codex agent use | REQ-007; AC-002 |
| SCN-003 | System | Relay node | A relayed Codex call cannot use the login | C2 off / no login / expired | — | Relay refuses before any upstream call | Clear text to the owner | — | Supported Explicit Edge Scenario (581 refusal contract) | 581 C2, DEC-102 | REQ-003; AC-003 |
| SCN-004 | System | Relay node | Start a sandbox | `create_sandbox` | C2 on, Codex login present | Offer lists `codex_app_server` | Sandbox Codex on the login | — | Supported Normal Scenario | 581 DEC-109 | REQ-004; AC-007 |
| SCN-005 | User | Node owner | Everything else keeps working | Normal use | — | — | Unchanged | — | Supported Normal Scenario | Task constraint | REQ-006; AC-005, AC-006 |

## UI, Interaction, And Experience Requirements

- Applicable: No. `N/A — not applicable` for all Product design fields.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, REQ-005 | Security | No Codex credential on the relayed node; no key or certificate authority is created | Relayed nodes | Review + AC-001, AC-009 |
| QR-002 | REQ-001 | Performance | A relayed Codex turn adds no fixed retry delay (no WebSocket retry before HTTP) | Login-token mode | Live timing (P19: 4–7 s for a one-line answer) |
| QR-003 | REQ-003 | Privacy | No token, account ID or pass in any log or activity line | Both nodes | Review + tests |

## Data Continuity And Acceptable Loss

- Persisted data affected: No migration. The relayed node's placeholder Codex home is regenerable. The relay node's Codex login file must stay untouched.
- Acceptable: a relayed node's Codex thread history may not carry over when it switches between the API key and the login token (design decides; to be stated in the docs).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Codex 0.172/0.173 | Custom provider with `requires_openai_auth` uses the ChatGPT login (option B); built-in provider requires an HTTPS workspace backend (option A) | P19; Codex source | Codex may change either rule (R-1) |
| ChatGPT backend | Accepts the relay node's login | P19 | Usage counts against the owner's ChatGPT plan |

## Supplemental Artifacts

| Artifact Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/P19-probe-summary.md` | Feasibility of both options | REQ-001, REQ-005 | Evidence | Not behavior-defining |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The relay node's own Codex keeps its login fresh when the owner uses Codex there | AutoByteus never renews it | REQ-003's expired refusal covers the gap | Accepted (as Grok) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | HTTPS as asked, or the simpler measured path? | The user asked for HTTPS; the evidence shows Codex does not need it | **A (as asked):** a loopback HTTPS route for Codex only; a per-node private CA (name-constrained to 127.0.0.1, key discarded after signing) trusted only by Codex (`CODEX_CA_CERTIFICATE`); Codex's built-in provider; the relay node's account ID delivered to the relayed node automatically. Measured working (P19-01..04), but with the built-in provider every new Codex session spends about 6.5 s in refused WebSocket retries, unless Codex is also made a custom provider, which removes the need for HTTPS. **B:** the existing loopback HTTP relay; Codex as a custom provider (`requires_openai_auth=true`, `supports_websockets=false`) on the ChatGPT login. Measured working on 0.172 and 0.173 (P19-05, P19-07), no account ID, no WebSocket delay. Source: Codex enforces HTTPS and the account match only in its built-in provider's workspace routing. | B delivers the goal with no certificate, no private key, no account ID and no added listener: less code, nothing that could be misused for impersonation, and faster turns. Both depend equally on Codex internals (R-1). B's costs: Codex sees a custom provider, so remote compaction is off by default (override exists, U-1) and ChatGPT "apps" connectors are not relayed (U-2). **Recommend B**; keep HTTPS (A) for a later need such as Antigravity (FU-581-01). **User chose B** ("I trust your reasonable suggestions", 2026-12-02). | User | Decided (user) |
| DEC-002 | Where the relay node's Codex login comes from | REQ-003 | Its own Codex login file, as 581 built it; or a vault entry imported by command (Claude's way) | The file is what the desktop already has and keeps fresh; Grok works the same; reading per call follows sign-outs. Recommend the file, read per call, never renewed. | Solution Designer | Decided |
| DEC-003 | Must the owner configure the relay node's ChatGPT account ID? | 581 needed it for the built-in provider | Measured (P19-04/05): with a custom provider any placeholder works | No account setting (B). Under A it would be fetched from the relay node automatically, never typed by the owner. | Solution Designer | Decided |
| DEC-004 | Codex's WebSocket transport through the relay | The relay is request/response | Turned off for relayed Codex (B); under A it cannot be turned off for the built-in provider | Off. | Solution Designer | Decided |
| DEC-005 | Tailscale `*.ts.net` certificates (the Task's idea) | Only relevant to A | Requires Tailscale in every relayed node (sandboxes have none); the certificate is publicly trusted for the machine's tailnet name, so its key on a relayed node would let any holder impersonate that name to every client; it binds the relay to the tailnet address, not loopback | Rejected; a private CA trusted only by Codex is narrower. | Solution Designer | Decided |
| DEC-006 | How to prove AC-001 live without a release | The relay node is the user's running desktop app; docker-8001 runs the published image | (a) A test-owned pair from this branch on this computer: a relay node server reading the desktop's Codex login (read only, never renewed) and a test Docker node from a locally built image; the desktop app and docker-8001 untouched until the next release. (b) Replace the desktop app and docker-8001 with branch builds. | (a): it proves the same path with the real login and leaves the user's running setup alone; docker-8001 gets Codex after the next release by adding `codex_app_server` to its login-token runtimes. It uses the user's Codex login read only, so it needs the user's consent. **User chose (a)** (same answer). | User | Decided (user) |
| DEC-007 | Evidence decision, AC-005 live part (API/E2E request, round 1, HEAD `766024702f`, code `ccc09d2282`): a real Claude login-token answer and a real Gemini API-key answer through the relay on the DEC-006 pair | This machine has no test vault (`TEST_VAULT_NOT_FOUND`), so the test-owned relay node has no Gemini key and no Claude login token; keys are never read from `.env`, the environment or the user's app vault; DEC-006's consent covers only the Codex login | (a) the user sets up the test vault once (Gemini key, `claude setup-token`), then API-11 runs (about 5 min, two paid turns); (b) accept the live answers as unverified; (c) the user's own check on docker-8001 after the next release. Evidence today: CRR-001 (Claude, Grok and API-key routes unchanged; `forwardWithVaultKey` only gained `accountId: null`), IMP-02 (unit, incl. the Codex API-key and unrelayed launches), IMP-03 (two-node integration, 56 tests, incl. the Claude login-token and API-key relay cases against a fake provider), IMP-08 (whole server unit suite), API-12 (live routing: Claude and Gemini on the pair reach the relay node with the right kind and are refused for the missing credential) | Risk is low and bounded: this change does not touch the Claude or API-key code paths (code review), their request handling is covered by the two-node integration suite, and API-12 shows the live routing reaching the relay node with the right kind. What stays unproven is only that Anthropic and Google answer the relay node's credential, which this change does not affect and which docker-8001 already does today on the released build. **Decided: (b) accept as unverified, with (c) as the closing check** (FU-002): after the next release the user runs one Claude and one Gemini turn on docker-8001. Not taken: (a), because it needs the user's credentials and paid turns for a path this change does not touch; the user can still choose it at any time and API-11 then runs as is. Untested scope: real Claude login-token and Gemini API-key answers through the branch build. | Solution Designer (low risk; user informed) | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs | Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001, BEH-002 | AC-001, AC-008 | SCN-001 | P19 |
| REQ-002 | UC-001 | BEH-002 | AC-001 | SCN-001 | P19-04/05 |
| REQ-003 | UC-002 | BEH-003 | AC-003, AC-004 | SCN-001, SCN-003 | 581 |
| REQ-004 | UC-003 | BEH-004 | AC-007 | SCN-004 | 581 |
| REQ-005 | UC-001 | BEH-002 | AC-001, AC-009 | SCN-001 | P19 |
| REQ-006 | — | BEH-005 | AC-005, AC-006 | SCN-005 | — |
| REQ-007 | UC-001 | BEH-002 | AC-002 | SCN-002 | — |
| REQ-008 | UC-001 | BEH-001 | AC-010 | — | — |

## Architecture Phase Input

- Scenarios to map: SCN-001..005.
- Constraints: no credential on relayed nodes; other runtimes unchanged; relay node never renews the Codex login.
- Deferred to design: the Codex launch shape (placeholder home location, thread history across modes), compaction capability (U-1), `ps/mcp` handling (U-2), the relay's ChatGPT path allow-list, refusal texts.
- Technical facts to verify: compaction on a custom provider; Codex's behavior on a relay refusal (does it show the text, does it try to renew?).
- Known risks: R-1, R-2.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: Yes
- Desired and preserved behavior are explicit: Yes
- Scope and non-goals are clear: Yes
- Requirements and acceptance criteria are testable and traceable: Yes
- Applicable scenarios are covered with validity and evidence: Yes
- Product design and supplemental evidence is integrated consistently: N/A
- Applicable UI/UX approval: N/A
- Material assumptions and decisions are visible, each with reasoning and recommendation: Yes
- Content ready for approval: Yes
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: Yes (user, 2026-12-02)
- Exact requirements and supplement approval basis recorded: Yes (SR-002)
- Approved requirements package ready for architecture design: Yes
- Remaining blocker: none
