# Requirements Document — autobyteus-22 (small follow-ups batch)

## Document Status

- Status: `Approved` for Items A, B, C, D.1, D.2, E (Solution Designer within the direction, user informed); `Ready for Approval` for Item D.3 (REQ-D3, AC-D3, DEC-005 `Needs user`)
- Current solution revision ID: `SR-001`
- Package identifier: `autobyteus-22-small-follow-ups`
- Request / ticket: Project Task `autobyteus-22`, Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user ("Merge the smaller follow-ups into one and then work on it.", 2026-12-03)
- Requirements owner: Solution Designer
- Date: 2026-12-03
- Approved by and reference: Items A, B, C, D.1, D.2, E: Solution Designer within the direction (user informed in the Solution Designer's conversation, 2026-12-03, SR-001). SR-002 refinements (BEH-A1 save-time checks, BEH-B4 current behaviour, REQ-B4/AC-B5 for start failures, DEC-008): Solution Designer within the direction, user informed 2026-12-03 (SR-002). SR-003 (BEH-B4, REQ-B4/AC-B5 Antigravity availability check, DEC-009): Solution Designer within the direction, user informed 2026-12-03. SR-004 (REQ-B1 launch-check refusals and glossary names, AC-B6 delegated forms, DEC-010, DEC-011): Solution Designer within the direction, user informed 2026-12-03. Item D.3: pending the user's answer to DEC-005.
- Exact approved requirements baseline / solution revision: SR-001 (this document as of 2026-12-03)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: five small, independent defects or gaps left by earlier tickets: (A) two non-secret relay settings cannot be saved because their names contain `TOKEN`; (B) chat shows repeated generic errors when a runtime is not signed in; (C) a server unit test fails intermittently on a slower disk/under load; (D) adding, checking and pairing a Docker node on the same Linux computer needs hand-edited settings and gives wrong hints; (E) the sandbox-preserving isolated launch is undocumented and no longer works since autobyteus-623.
- Affected actors or systems: node owner; chat users; contributors and agents running tests and isolated instances; desktop node and its Docker nodes on Linux.
- Desired outcome: each item works and is verified on its own (evidence per item).
- Observable definition of success: the acceptance criteria below, each with its own evidence.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-A1 | User | SCN-A1 | Saving `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` or `…_LOGIN_TOKENS` is refused ("Sensitive settings must use their write-only credential editor.") | Both save from Settings and the API like `AUTOBYTEUS_PROVIDER_RELAY_PEER`, each checked when saved: the runtime list accepts only the runtimes a relay supports (the message the node gives at startup today), the switch accepts `true` or `false` (SR-002; today neither is checked until the next start, which a bad list stops) | Any other name matching the sensitive pattern stays refused and hidden; existing value checks of relay settings | E-A1, E-A2 |
| BEH-B1 | User | SCN-B1 | Codex not signed in: up to 11 "An Error Occurred" segments ("Reconnecting… n/5", then a 401 text) over ~19 s | One clear error naming the runtime and the node, pointing to Settings → Agent Runtimes, shown promptly | Codex reconnect messages for other causes (network drops); a usage-limit error stays a usage-limit error | E-B1, E-B7 |
| BEH-B2 | User | SCN-B1 | Claude: "Not logged in · Please run /login" | Same clear error | Claude errors other than a missing login (e.g. invalid API key, billing) keep their own text | E-B2 |
| BEH-B3 | User | SCN-B1 | Grok: activation fails with "Authentication required" | Same clear error | Other activation failures keep their text | E-B4 |
| BEH-B4 | User | SCN-B1 | Antigravity: the run's start fails at the availability check before agy starts (`agy models` → `AGY_SIGN_IN_REQUIRED`): "Not signed in on this node. Run `agy` to sign in." (SR-003, E-B12). If that check passes and agy then refuses, the text is "AGY_STARTUP_REFUSED: authentication failed or timed out" (SD-B5) | Same clear error on both paths, still at once | Other startup refusals (e.g. lost conversation, autobyteus-718) keep their handling | E-B3 |
| BEH-C1 | Operational | SCN-C1 | `agent-package-folder-watcher.test.ts` catch-up cases fail intermittently (1 of 4 runs on the HDD at load ~2.3) | Waits on the condition it asserts; passes reliably on HDD and tmpfs | The test still fails when the watcher's behaviour is wrong | E-C1, E-C3 |
| BEH-C2 | Operational | SCN-C1 | `claude-provider-turn-race.test.ts` already waits on conditions (autobyteus-579) | Confirmed reliable on HDD and tmpfs | Unchanged test | E-C1, E-C2 |
| BEH-D1 | User | SCN-D1 | "Needs connecting" hint puts the app's name for the node into the launcher command | A command that works: the launcher's own node name, and how to find it | Other node-page texts | E-D1 |
| BEH-D2 | User | SCN-D2 | A Docker node on this computer added at this computer's Tailscale or LAN address is treated as a node on another computer; Phone Setup says it isn't reachable through Tailscale | Treated as a node on this computer: Tailscale state and ways from this computer's facts | Nodes on other computers; Docker nodes added at a loopback address | E-D2 |
| BEH-D3 | User | SCN-D3 | On Linux the desktop node refuses its own Docker nodes' requests (Docker bridge address); pairing fails unless `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` is edited | Pairing works without hand-edited settings (mechanism: DEC-005, Needs user) | Phones are never offered Docker bridge addresses; other networks' admission unchanged; macOS unchanged | E-D3 |
| BEH-E1 | Operational | SCN-E1 | Doc offers only host changes; `CHROME_DEVEL_SANDBOX` no longer reaches an isolated instance | Documented sandbox-preserving launch that works with no host change, with prerequisites, limits and how to confirm | No `--no-sandbox`, no argument pass-through; the isolated baseline still keeps the live app's data, settings and keys out | E-E1, E-E2, E-E3 |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Node owner | Configure relays, add and pair Docker nodes | No hand-edited `.env` | Real secrets stay write-only |
| Chat user | Understand a failed run | Knows what to do next | No sign-in URL or code in chat |
| Contributor / agent | Trustworthy tests and isolated instances | Reliable tests; sandbox kept | No host security change |
| Mac node / founder | Release freeze | Merge plan meets CON-001..004 | Merge only after PTM go-ahead |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-A1 | Owner saves the two relay login-token settings from Settings or the API | SCN-A1 |
| UC-B1 | A user runs an agent whose runtime is not signed in on its node and reads the error | SCN-B1 |
| UC-C1 | Contributors run the server unit suite on any disk | SCN-C1 |
| UC-D1 | Owner connects a "Needs connecting" Docker node using the hint | SCN-D1 |
| UC-D2 | Owner opens Phone Setup for a Docker node on this computer | SCN-D2 |
| UC-D3 | Owner pairs a Docker node on this Linux computer with the desktop node | SCN-D3 |
| UC-E1 | Contributor starts an isolated instance with the sandbox on, on restricted Ubuntu | SCN-E1 |

### Out Of Scope

- Device-code sign-in on headless nodes (FU-002 of remote-node-runtime-sign-in, still a product decision).
- Any change to how runtimes sign in, or to the Agent Runtimes page.
- Network admission on Windows hosts; sandboxes on Linux (autobyteus-581 FU-581-02).
- Changing the phone connection ways' exclusion of Docker bridges.
- Launcher (`scripts/public/docker/`) behaviour changes; D.1 is a text fix in the app.
- The packaged app's own sandbox behaviour (autobyteus-1cc6e385 AppImage startup work) and any host security setting.
- Other fixed-count waits in tests not named by Item C (recorded as follow-ups if found).

### Non-Goals

- A pre-run sign-in check on every run (DEC-002).
- Localising runtime-provided error text.

### Preserved Behavior Boundary

- The preserved columns of BEH-A1…BEH-E1; AC-A2, AC-B4, AC-D2b, AC-E2.
- Invariant: no secret value becomes readable or listable; no sign-in URL or code reaches chat (remote-node-runtime-sign-in privacy rule).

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
| REQ-A1 | The node saves `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` and `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS` from Settings and the API like other relay settings, and lists them. | BEH-A1 | Must | Non-secret values (E-A2) | N/A | Task Item A; DEC-001 |
| REQ-A2 | Every other name the sensitive-name rule matches stays refused by the settings API and hidden from the list. | BEH-A1 | Must | Real secrets keep the write-only editor | N/A | Task Item A; DEC-001 |
| REQ-B1 | When a run fails because its runtime (Codex, Claude, Grok, Antigravity) is not signed in on its node, the chat shows one error that names the runtime, identifies the node as the node the agent runs on, and tells the user to sign in from Settings → Agent Runtimes for that node. The same holds when the refusal comes before a run exists: a launch check (delegation to an agent on the same node or a peer, adding a collaborator, a launch fallback) that finds the runtime signed out says so in the same terms, inside its own frame (DEC-010). Runtimes are named by the glossary's one list (`agentRuntimeName`: Codex App Server, Claude Agent SDK, Grok Build, Antigravity CLI; no short forms, DEC-011). | BEH-B1..B4 | Must | Task Item B | E-B1..E-B4 (each runtime's signal reproduced) | Task Item B; DEC-003 |
| REQ-B2 | The error says "not signed in" only when the runtime's signal and, where that signal is ambiguous (an HTTP 401), the node's own sign-in reading agree; otherwise the runtime's own error is shown as today. | BEH-B1..B4 | Must | No false claims (U-001) | E-B1, E-B6 | DEC-002 |
| REQ-B3 | A not-signed-in failure ends the run's turn promptly: no further reconnect messages for it, and no 60 s wait for Antigravity. | BEH-B1, BEH-B4 | Must | "one clear error" | E-B1 (401 on the first error), E-B3 (text before the wait) | DEC-002 |
| REQ-B4 | The runtime's own error text stays available with the error: as the error's details for an error during a turn (Codex, Claude), and as the closing sentence of the message for a failed start (Grok, Antigravity), whose error carries a message only (DEC-008). Exception: Antigravity's availability check (`agy models`) adds no runtime text, because that check never passes agy's output to the user (DEC-009). A sign-in URL is never included. | BEH-B1..B4 | Should | Diagnosis | N/A | DEC-003 |
| REQ-C1 | `agent-package-folder-watcher.test.ts` waits on the condition each step asserts (or on the watcher's own completion), not on a counted number of event-loop turns or a longer fixed wait, and passes reliably on the HDD and tmpfs while still failing when the behaviour is wrong. | BEH-C1 | Must | Task Item C; CON-003; TESTING.md Rule 12 | E-C1, E-C3 | Task Item C |
| REQ-C2 | `claude-provider-turn-race.test.ts` is confirmed reliable on the HDD and tmpfs; it is changed only if a measured run fails. | BEH-C2 | Must | Already fixed by autobyteus-579 | E-C1, E-C2 | DEC-004 |
| REQ-D1 | The "Needs connecting" hint gives a launcher command that works for the node: `autobyteus-docker access-code --name <node>`, with how to find the node's launcher name (`autobyteus-docker status` lists each node with its port; this node's port shown). Both languages. | BEH-D1 | Must | Task Item D.1 | N/A | Task; DEC-007 |
| REQ-D2 | A node that runs in a container and is reached at one of this computer's own addresses (loopback, this computer's Tailscale, LAN or VPN address) is treated as a node on this computer in Phone Setup, with this computer's Tailscale and network facts. | BEH-D2 | Must | Task Item D.2 | N/A | Task |
| REQ-D3 | On a Linux computer, the desktop node accepts requests from its own Docker nodes on this computer, so pairing works without hand-edited settings, by the mechanism the user chooses in DEC-005. | BEH-D3 | Must | Task Item D.3 | E-D3 (workaround with the bridge subnet works) | DEC-005 (`Needs user`) |
| REQ-E1 | `docs/isolated-app-instances.md` documents the sandbox-preserving launch on hosts that restrict unprivileged user namespaces: an existing root-owned setuid Chromium sandbox helper named with `CHROME_DEVEL_SANDBOX`, with the build's own `chrome-sandbox` moved out of the executable's folder in the contributor's extracted copy (Chromium reads the variable only when no helper sits next to the executable; E-E2 runs C/C2), never changing the installed app or the host; prerequisites; safety limits; how to confirm the renderer is sandboxed; and that the renderer sandbox is not filesystem isolation for agent tools. | BEH-E1 | Must | Task Item E | E-E1, E-E2, E-E3 | Task |
| REQ-E2 | An isolated launch passes `CHROME_DEVEL_SANDBOX` to the app, so the documented launch works; nothing else is added to the isolated baseline. | BEH-E1 | Must | The method stopped working with autobyteus-623 | E-E2 (read; reproduce in design, U-002) | DEC-006 |

## Acceptance Criteria

| AC ID | Requirement IDs | Behavior / Scenario | Preconditions / Trigger | Expected Outcome | Alternate / Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-A1 | REQ-A1 | BEH-A1 / SCN-A1 | Owner saves `…_LOGIN_TOKEN_RUNTIMES=codex_app_server,claude_agent_sdk` and `…_LOGIN_TOKENS=true` through `updateServerSetting` and through the Settings page | Both saved and listed with their values and descriptions | An unknown runtime in the list (e.g. `codex`) is refused with the relay setting's own message; `…_LOGIN_TOKENS=yes` is refused ("true or false"); nothing is saved | Server unit test that saves both; browser or GraphQL check on a disposable node |
| AC-A2 | REQ-A2 | BEH-A1 | Saving e.g. `CUSTOM_ACCESS_TOKEN`, `OPENAI_API_KEY`, `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS_SECRET` | Still refused and not listed | — | Existing sensitive-name test extended with near-miss names |
| AC-B1 | REQ-B1, REQ-B3 | BEH-B1 / SCN-B1 | A Codex agent on a node with no Codex login sends a message | The chat shows exactly one error for the turn, naming Codex and the node and pointing to Settings → Agent Runtimes; no "Reconnecting…" segments for that turn; the run returns to a state where the user can send again | Codex signed in but a transient 401: no not-signed-in claim (REQ-B2) | Backend unit tests on recorded notifications (SD-B1); one live check on a disposable node/container without a Codex login |
| AC-B2 | REQ-B1 | BEH-B2 | Same with Claude | One error with the same meaning | Claude with an invalid API key keeps its own text | Unit test on recorded stream (SD-B2); live check where safe |
| AC-B3 | REQ-B1 | BEH-B3 | Same with Grok | One error with the same meaning at activation | — | Unit test on the recorded ACP error (SD-B4); live check in a disposable container |
| AC-B4 | REQ-B1, REQ-B3 | BEH-B4 | Same with Antigravity | One error with the same meaning, well before agy's 60 s wait ends | Other startup refusals unchanged | Unit test on recorded output (SD-B4); live check in a disposable container |
| AC-B5 | REQ-B4 | BEH-B1..B4 | Any AC-B1..B4 error | Codex, Claude: the runtime's own text is in the error's details. Grok, and Antigravity when agy itself refuses the start: the message ends with "(<Runtime> said: <its text>.)"; Antigravity's availability-check failure shows the shared text only (DEC-009), as a standalone run, a team member and a delegated agent show it | No sign-in URL in any of them | Same tests, at the boundary the user reads (run ERROR payload; command failure message; team member activation cause) |
| AC-B6 | REQ-B1 | SCN-B1 | Run on the desktop node, on a Docker node, as a team member on another node, and delegated with `delegate_task` to an agent on another node and on the same node (the refusal at delegation admission, SR-004) | The text is true in each case: it identifies the node the agent runs on (DEC-003) | — | Backend unit tests of the text; live check on a disposable node |
| AC-C1 | REQ-C1 | BEH-C1 / SCN-C1 | 20 consecutive runs of the watcher test file in a worktree on the HDD and 20 on tmpfs, at normal load (not generated load) | All pass | Breaking the watcher's catch-up re-arm (temporary mutation) makes the test fail | Logged runs; mutation check |
| AC-C2 | REQ-C2 | BEH-C2 | Same runs for the Claude race test | All pass | — | Logged runs |
| AC-D1 | REQ-D1 | BEH-D1 / SCN-D1 | A Docker node added by address `http://localhost:8002` without a code | The hint shows `autobyteus-docker access-code --name <node>` and how to find the name (port 8002); running it with the named node prints a code | — | Web unit test of the text (en, zh-CN); live run of the command against a disposable launcher node |
| AC-D2a | REQ-D2 | BEH-D2 / SCN-D2 | A disposable Docker node on this computer added from its access code (Tailscale address) | Phone Setup treats it as on this computer and shows Tailscale ready when this computer's Tailscale reaches it | — | Web unit test of the kind rule; live check on a disposable node |
| AC-D2b | REQ-D2 | BEH-D2 | A node on another computer, and a Docker node added at a loopback address | Unchanged classification (`remote`, `local_container`) | — | Unit tests |
| AC-D3 | REQ-D3 | BEH-D3 / SCN-D3 | A disposable Docker node on this Linux computer and a disposable desktop node without `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` | Pairing completes | Phones still never offered a Docker bridge address; a client from a non-admitted network still refused | Live check with disposable instances (not docker-8001/8002, not the running app); unit tests of admission |
| AC-E1 | REQ-E1 | BEH-E1 / SCN-E1 | A contributor follows the doc on this host | The isolated instance starts with the sandbox on; the doc's confirmation steps show renderer `Seccomp: 2`, `NoNewPrivs: 1`, no `--no-sandbox` | Without a suitable helper the doc says what fails and points to the existing host-change options | Run the documented steps on this host with a disposable instance |
| AC-E2 | REQ-E2 | BEH-E1 | Isolated launch with `CHROME_DEVEL_SANDBOX` set | The app's environment contains it; the live app's data/settings variables still do not reach it | — | Unit test of `buildIsolatedLaunchEnvironment`; the AC-E1 run |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-A1 | User | Node owner | Turn relay login tokens on | Settings → server settings, or GraphQL `updateServerSetting` | Relayed node / relay node | Edit value, save | Saved | Invalid value refused | Supported Normal Scenario | autobyteus-19 FU-003 | REQ-A1/A2 |
| SCN-B1 | User | Chat user | Get an answer from an agent | Send a message | Agent's runtime not signed in on its node | Message → run → runtime fails auth | One clear error with the next step | Signed in: normal answer | Supported Normal Scenario | remote-node-runtime-sign-in E-07; SD-B1..B4 | REQ-B* |
| SCN-C1 | Operational | Contributor/agent | Green suite | `pnpm test:unit` | Any checkout disk | Run | Pass | — | Supported Normal Scenario | IMP-06 logs; SD-C1 | REQ-C* |
| SCN-D1 | User | Owner | Control a Docker node | "Needs connecting" notice | Node added by address | Read hint, run command, paste code | Controlled | — | Supported Normal Scenario | User, 2026-12-02 | REQ-D1 |
| SCN-D2 | User | Owner | Set up phone access to a Docker node | Phone Setup | Node added from access code | Open Phone Setup | Correct ways | — | Supported Normal Scenario | User, 2026-12-02 | REQ-D2 |
| SCN-D3 | User | Owner | Pair a Docker node with the desktop node | Pair in Manage Nodes | Linux, node on this computer | Pair | Paired | — | Supported Normal Scenario | User, 2026-12-02 | REQ-D3 |
| SCN-E1 | Operational | Contributor/agent | Evaluate the app in an isolated instance with the sandbox on | `pnpm isolated-app start` | Ubuntu with restricted user namespaces | Set variable, start, confirm | Sandbox on, no host change | No helper → documented alternatives | Supported Normal Scenario | autobyteus-8 evaluation | REQ-E* |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` (texts only: B error text, D.1 hint; D.2 shows existing states correctly)
- Product Design fields: `N/A — not applicable` (no Product Design request; text changes follow existing patterns)
- Required outcomes: the B error and D.1 hint in English and Simplified Chinese; visible text changes are listed as release-note lines in the merge plan (CON-004).

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-A2, REQ-D3, REQ-E2 | Security | No secret becomes savable/listable; admission widens only as DEC-005 decides; the isolated baseline adds only `CHROME_DEVEL_SANDBOX` | — | Unit tests, review |
| QR-002 | REQ-B3 | Performance | Codex not-signed-in error within a few seconds of the first 401, not ~19 s; Antigravity well before 60 s | Live check | Timed live check |
| QR-003 | REQ-B2 | Reliability | No per-turn extra sign-in check on the normal (signed-in) path | — | Code review; unit tests |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (A writes settings through the existing path).

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Codex `error` notification `codexErrorInfo` | 401 recognisable | E-B1 | Shape may change on Codex upgrade; tests use recorded payloads |
| Claude assistant `error: authentication_failed` | — | E-B2 | — |
| ACP `-32000 Authentication required` (Grok) | — | E-B4 | Generic code |
| agy startup text | — | E-B3 | Text may change |
| Chromium `CHROME_DEVEL_SANDBOX` | Uses named setuid helper | E-E1 | Helper from another Chromium build |

## Supplemental Artifacts

| Artifact Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/SD-*` | Probes and measurements | B, C | Current | Evidence only |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A disposable container of `autobyteus/autobyteus-server:beta` is a valid stand-in for a signed-out Docker node | Live checks for B and D without touching docker-8001/8002 | API/E2E | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How to let the two relay settings through the sensitive-name rule | Must not weaken secret protection | (a) exact-name exemptions next to the existing one; (b) narrow the pattern (e.g. not `TOKENS`) | (b) would also release real secrets such as `*_ACCESS_TOKENS`; the existing exemption is an exact name. Decide (a): an exact list of non-secret names, these two plus the existing one | Solution Designer | Decided |
| DEC-002 | Check sign-in before every run starts, or react to the failure? | Latency on every run vs prompt, accurate error | Pre-check costs a CLI spawn (Claude) or a network command (Grok, agy) on every run start (E-B6); each runtime signals the failure itself within ~1 s (Codex first 401, Claude at once, Grok at activation, agy prints "Authentication required" at once) (E-B1..B4) | React to the failure at its first sign; confirm with `AgentRuntimeSignInReader` only where the signal is ambiguous (Codex 401); end the turn then. No pre-check: it would slow every signed-in run to catch a rare case that is now caught within seconds | Solution Designer | Decided |
| DEC-003 | Wording and content of the error; how it names the node | User understanding; must be true wherever it is shown | Task example "Codex isn't signed in on this node.". The node's own name is not the user's name for it: a Docker node's computer name is its container ID (`7a07710fdea6` on docker-8001); the name the user gave it lives in the desktop's node list, and the web does not know which node a team member's run is on (no node in the web run contexts). "this node" is false when a desktop window shows a team member that runs on a peer | "Codex isn't signed in on the node this agent runs on. Sign in to Codex in Settings → Agent Runtimes for that node." It names the runtime (display name), identifies the node without a name the server cannot know, is true for standalone runs, team members on peers and phone views, and is composed once by the server so every client shows the same text. Runtime's own text as details; no sign-in URL or code (privacy rule). Showing the node's name from the app's node list is a follow-up when run contexts carry their node (FU-001) | Solution Designer | Decided |
| DEC-004 | Change the Claude race test? | Task named it | Already waits on conditions since 2026-11-22 (E-C2); passes on the HDD (E-C1) | Keep it unchanged unless AC-C2's runs fail | Solution Designer | Decided |
| DEC-005 | How should the desktop node accept its own Docker nodes on Linux? | Network admission is a security boundary; pairing fails without it | (a) Automatically admit this computer's Docker bridge networks (`docker0`, `br-*` subnets read from this computer's interfaces), Linux only. Same effect as macOS, where Docker Desktop's container→host traffic already arrives as loopback. Anyone who can start a container here is in the `docker` group, which is root-equivalent on Linux, so it adds no new attacker. Keys, pairing codes and every other check still apply. (b) The same, but behind an owner switch in Settings, off by default (one more step for every Linux user). (c) Keep the hand edit and show it in the pairing error (does not meet the Task's "without hand-edited settings"). | Recommend (a). It matches the existing macOS behaviour, and a container on this computer is already as trusted as its owner. It is limited to Docker's own bridges on Linux, and phones are still never offered a bridge address. Downside: a compromised container that already runs here could reach the desktop node's pre-key surface (status, pairing with a code), as it can on macOS today. | User | Needs user |
| DEC-006 | Item E says "document"; the documented method no longer works (E-E2) | Doc must be true | (a) add `CHROME_DEVEL_SANDBOX` to the isolated baseline; (b) document only host changes | (a): one variable that names a helper path, which cannot disable the sandbox (Chromium refuses a helper that is not root-owned setuid) and carries no data of the live app; it restores the autobyteus-8 method. Decide (a) | Solution Designer | Decided |
| DEC-007 | D.1: the app cannot know the launcher's node name | Hint must work | Show placeholder + port vs guess name | Placeholder `--name <node>` plus "`autobyteus-docker status` lists each node with its port; this one uses port <port>", port from the node's address; for a code from an AutoByteus that controls it, unchanged | Solution Designer | Decided |
| DEC-008 | Where the runtime's own text goes for Grok and Antigravity (SR-002, ARCH-REV-001 AR-003) | These two fail while the run starts; that error reaches the user as a message only (standalone: command failure; team member/delegated: activation cause), with no details field | (a) append "(<Runtime> said: <text>.)" to the shared message; (b) add a details field to the start-failure path (server command result, team member cause, web), a wire change in three places; (c) drop the runtime text for start failures | (a): the text still reaches the user in every form with no wire change; the shared first sentences stay identical across runtimes. (b) is out of proportion for a diagnostic line; (c) loses diagnosis. Decide (a) | Solution Designer | Decided |
| DEC-009 | Antigravity: a signed-out run fails at the availability check (`agy models`, before agy starts), not at agy's start refusal (SR-003, from the implementation engineer) | REQ-B1 must hold where users actually fail; the capability's rule is that provider output never becomes a user-facing error (`antigravity-cli-capability.ts` L60–62) | (a) map `AGY_SIGN_IN_REQUIRED` to the shared error with no runtime text; (b) also carry agy's matched line as runtime text (changes the capability's rule; a future wording could carry a URL); (c) keep "Run `agy` to sign in." (REQ-B1 not met) | (a): REQ-B1 holds on the real path, the no-provider-output rule stays, and agy's line ("Please sign in to view available models…") adds nothing a user can act on in the app. Decide (a) | Solution Designer | Decided |
| DEC-010 | A signed-out runtime refused before a run exists, at the launch check (delegation admission on the same node or a peer, collaborator add, launch fallback), shows the capability's fixed text or "<Runtime> is signed out." (SR-004, CR-001 from the code reviewer's failure-origin review CRR-002 of API-07b) | REQ-B1 must hold where a delegating agent meets the failure; the launch-check reason `signed_out` already exists, but only for Model Routing's signed-out facts, and its text does not point to Settings | (a) the launch check gives one signed-out reason for both sources (the runtime's availability saying "not signed in" and Model Routing's signed-out facts), with a single-clause detail from the shared owner that fits every frame that embeds it; (b) translate only Antigravity's availability text; (c) leave admission as it is | (a): one owner of the text, the same meaning on every surface, and the Model Routing form ("<Runtime> is signed out.") is the same failure, so it gets the same words. Settings → Agent Runtimes and application launch-configuration checks keep their own texts (not chat; out of scope). Decide (a) | Solution Designer | Decided |
| DEC-011 | Runtime names in the not-signed-in texts (SR-004; found while revising) | GLOSSARY.md "Agent runtime names": one name per runtime, from `agentRuntimeName`, "there are no short forms"; SR-001..SR-003 used short names ("Codex") | (a) use `agentRuntimeName(kind)`; (b) keep short names | (a): it is the project's standing rule, and every other text already uses those names. DEC-003's example becomes "Codex App Server isn't signed in on the node this agent runs on. Sign in to Codex App Server in Settings → Agent Runtimes for that node." Decide (a) | Solution Designer | Decided |
| DEC-012 | Evidence decision (API/E2E round 2): AC-B6's same-node `delegate_task` form to a signed-out Antigravity CLI agent cannot run live here. A realistic delegator needs a working tool-calling runtime: the test vault is not set up, there is no local model server, and the user's CLI logins may not be used | Proof of AC-B6 on the same node | (a) other evidence: the unit tests of the signed-out verdict (`launch-usability-check.test.ts` L81–105) and of the fallback note (`collaborator-launch-resolver-model-routing.test.ts` L96), plus API-07b, which proves the same verdict and detail live on a peer; (b) the user sets up the test vault so a vault-model delegator runs next to the real signed-out agy (needs credentials: a user decision); (c) Only The User Can Check | Use other evidence, (a). The same-node path calls the same `LaunchUsabilityCheck.runtimeVerdict` that API-07b exercised live, and the note that embeds its detail is unit-tested. What stays unproven is only the live end-to-end same-node run, where the detail sits in the fallback note of the delegating agent's tool result. Risk is low: the path has no network or node boundary that the peer run did not cross, and a wrong text would be visible, not harmful. (b) not taken: it needs the user's credentials for a low risk | Solution Designer | Decided |
| DEC-013 | Scenario (API/E2E API-07c): the delegating run's own inherited launch is on a runtime that is signed out (agy signs out during a running turn, or a team whose root launch is Antigravity CLI while a member on another runtime delegates). The inherited layer's model check then gives "The model list of Antigravity CLI could not be read: Not signed in on this node. Run `agy` to sign in. Try again. Set a model …" | Whether REQ-B1/DEC-010 must cover it | (a) in this ticket: extend the inherited layer's check with the signed-out verdict; (b) outside this ticket's scenarios, as a follow-up | (b). SCN-B1 is a run or a launch whose own runtime is signed out. Here the delegator's run is already running on a runtime that has since signed out, or the team root's launch was never usable. That is a rare edge, and the inherited layer is a different check with its own advice. Everything this ticket delivers works without it, so follow ticket-scope.md ("when unsure, prefer a follow-up"): FU-006 | Solution Designer | Decided |

## Traceability

| Requirement ID | Use Cases | Behaviors | ACs | Scenarios | Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-A1 | UC-A1 | BEH-A1 | AC-A1 | SCN-A1 | E-A1, E-A2 |
| REQ-A2 | UC-A1 | BEH-A1 | AC-A2 | SCN-A1 | E-A1 |
| REQ-B1 | UC-B1 | BEH-B1..B4 | AC-B1..B4, AC-B6 | SCN-B1 | E-B1..B4 |
| REQ-B2 | UC-B1 | BEH-B1..B4 | AC-B1 | SCN-B1 | E-B6 |
| REQ-B3 | UC-B1 | BEH-B1, BEH-B4 | AC-B1, AC-B4 | SCN-B1 | E-B1, E-B3 |
| REQ-B4 | UC-B1 | BEH-B1..B4 | AC-B5 | SCN-B1 | — |
| REQ-C1 | UC-C1 | BEH-C1 | AC-C1 | SCN-C1 | E-C1, E-C3 |
| REQ-C2 | UC-C1 | BEH-C2 | AC-C2 | SCN-C1 | E-C1, E-C2 |
| REQ-D1 | UC-D1 | BEH-D1 | AC-D1 | SCN-D1 | E-D1 |
| REQ-D2 | UC-D2 | BEH-D2 | AC-D2a, AC-D2b | SCN-D2 | E-D2 |
| REQ-D3 | UC-D3 | BEH-D3 | AC-D3 | SCN-D3 | E-D3 |
| REQ-E1 | UC-E1 | BEH-E1 | AC-E1 | SCN-E1 | E-E1, E-E3 |
| REQ-E2 | UC-E1 | BEH-E1 | AC-E2 | SCN-E1 | E-E2 |

## Constraints From The Direction

| ID | Constraint | Source |
| --- | --- | --- |
| CON-001 | Every file under `scripts/public/docker/` listed separately in the merge plan; launcher changes in their own commits; autobyteus-623 ownership (a launcher manages only its own state folder's nodes); launcher tests with a fake docker only | PTM/Mac, 2026-12-03 |
| CON-002 | No change to `TESTING.md`, `RELEASE.md`, `DESIGN.md` without the founder's yes; each proposed as its own commit with exact wording | PTM/Mac, 2026-12-03 |
| CON-003 | Item C waits on an event/condition, not a longer fixed wait | PTM/Mac, 2026-12-03 |
| CON-004 | Merge plan names every file outside `tickets/` and every user-visible text change (release-note lines) | PTM/Mac, 2026-12-03 |
| CON-005 | No merge or push to origin/personal before the PTM confirms; no release; disposable instances only; docker-8001/8002 and the running desktop app untouched | Task |
| CON-006 | Before the merge plan goes to the PTM: refresh the branch onto the current origin/personal head (at the time of the message, 76049d5fe1, after autobyteus-688 Part B, 667 files; 144 commits ahead of this ticket's base 4a8c53c0f4) and re-run the checks the refresh affects, reusing the other recorded results (reusing-test-results.md). The merge hold stands; a beta.9 release may come first | PTM, 2026-12-03 |
| CON-007 | `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` is a shared file (Mac's 725, the Applications PTM's autobyteus-16, autobyteus-23). This branch must not change it. The RC-34 debug instrumentation (`evidence/API-18c-rc34-debug-instrumentation.diff`) stays evidence only. Checked 2026-12-04: no commit since base 4a8c53c0f4 and no uncommitted change touches it | PTM / Mac release coordinator, 2026-12-04 |

## Architecture Phase Input

- Approved scenario IDs: SCN-A1, SCN-B1, SCN-C1, SCN-D1, SCN-D2, SCN-E1 (SCN-D3 after DEC-005).
- Constraints: CON-001..005; privacy rule (no sign-in URL/code in chat); wire `ERROR` payload key set.
- Deferred to design: where the B text is composed (server vs web) and how it names the node; how each backend ends the turn (Codex interrupt, agy process stop); the watcher test's wait signal.
- Technical facts to verify: U-002 (Chromium accepts Chrome's helper; reproduce with a disposable isolated instance).
- Risks: Codex payload shape changes (tests on recorded payloads).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none; DEC-005 needs the user

### Approved Basis Ready For Design

- Approval recorded: `Yes` for A, B, C, D.1, D.2, E; `No` for D.3
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes` except D.3
- Remaining blocker: DEC-005 (user)
