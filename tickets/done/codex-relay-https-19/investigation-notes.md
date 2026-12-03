# Investigation Notes: autobyteus-19

## Investigation Meta

- Package identifier: `codex-relay-https-19`
- Request / ticket: autobyteus-19, Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`, from `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`)
- Workspace root: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19`
- Repository mode: Git
- Task worktree / branch: the workspace root above, branch `feature/codex-relay-https-19`
- Resolved base: `origin/personal` @ `5dd41fbd33` (fetched 2026-12-02)
- Finalization target: `origin/personal` (no release, per the Task)
- Bootstrap result: worktree created from the fetched base; ticket folder `tickets/in-progress/codex-relay-https-19/`
- Bootstrap blocker: none
- Current solution revision ID: SR-003
- Authorities read (2026-12-02): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; the archived 581 ticket (`tickets/done/sandbox-provider-relay-581/`: requirements DEC-101..119, investigation notes, follow-ups, evidence IMP-11, IMP-12, the removal commit `b2e7e0d3bd`); `autobyteus-server-ts/docs/modules/credential_proxy.md` (The Proxy, Provider Relays)
- Design reading gate read (2026-12-02): `references/architecture-design.md`, `references/design-principles.md`, repository `DESIGN.md`
- Investigation status: complete (requirements approved SR-002; architecture investigation below, design SR-003)

## Initial Request And Clarifications

- Original request (user, 2026-12-02, through the Task): "Create a ticket and let's refactor to use https, so codex will work as well." Codex on the relayed Docker node docker-8001 should run on the desktop's (relay node's) Codex ChatGPT login, like Claude.
- User-supplied facts and constraints: see the Task. No credential on the relayed node; any private key or CA must not let anything impersonate beyond this relay; API-key mode, Claude and Grok login tokens and unrelayed nodes unchanged; if Codex refuses for another reason, stop and bring evidence and alternatives.
- Initial ambiguity: how to give Codex a certificate it trusts (left to the team). Resolved by evidence into a different question: is HTTPS needed at all (DEC-001).

## Product And Domain Understanding

- Product area: provider relays of the credential proxy (autobyteus-581): a relayed node (Docker node, sandbox) sends its runtimes' model calls to a paired relay node, which attaches its own credential.
- Actors: the node owner; the relay node (the desktop, holds the logins); the relayed node (docker-8001; holds no credential); Codex app-server on the relayed node.
- Terms: relay node, relayed node, login token (relay credential kind `loginToken`), node pass, C1 (relayed node settings), C2 (`AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS` on the relay node).

## Source Log

| Date | Type | Source / Command | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-02 | Doc | 581 `requirements-doc.md` DEC-115, DEC-116; evidence IMP-11, IMP-12 | The earlier attempt | With the built-in OpenAI provider in ChatGPT mode, `chatgpt_base_url` and `openai_base_url` on the HTTP relay, the account check passed (28 calls 200) and the model call was refused: "workspace backend must use an HTTPS origin without credentials". DEC-115 also saw "selected workspace missing" with a placeholder account ID. | Reproduced (P19-06) |
| 2026-12-02 | Code | `git show b2e7e0d3bd` | What 581 removed | Codex login reader (`readCodexLogin`, JWT expiry), the `openai` login-token route to `https://chatgpt.com` (`/backend-api/codex/.+`, `wham/.+` GET, `ps/.+`, attaches Bearer + `chatgpt-account-id`, drops the caller's `chatgpt-account-id`), `AUTOBYTEUS_PROVIDER_RELAY_CODEX_ACCOUNT_ID`, `codex_app_server` in `LOGIN_TOKEN_RUNTIME_KINDS`, the ChatGPT-mode launch (own `CODEX_HOME` under app data with a placeholder `auth.json` whose access token is the node pass) | Restore what the chosen option needs |
| 2026-12-02 | Code | `autobyteus-server-ts/src/credential-proxy/credential-proxy-local-server.ts` | Where the relayed node's relay listens | One Fastify listener, `127.0.0.1:<random>`, plain HTTP; serves `/r/…` (integrations) and `/relay/…` (provider relays); loopback gate | HTTPS would need a second (TLS) listener for Codex only, to keep the others unchanged |
| 2026-12-02 | Code | `provider-relays/provider-relay-access.ts`, `provider-relay-settings.ts`, `provider-relay-process-access.ts` | The relay decision (C1) | `routeFor`: listed login-token runtime → `loginToken`; `LOGIN_TOKEN_RUNTIME_KINDS` = Claude, Grok; parsing an unknown runtime in the C1 list stops startup (`PROVIDER_RELAY_SETTINGS_INVALID`) | Codex must be added back |
| 2026-12-02 | Code | `runtime-management/codex/client/codex-app-server-launch-config.ts`, `codex-app-server-client-manager.ts` | Codex launch on a relayed node | One app-server per working folder; relayed: custom provider `autobyteus_relay` on `<relay>/v1` with the node pass as `experimental_bearer_token`, `wire_api="responses"` (API key). Launch config is built synchronously in `createClient` | The login-token launch reuses this shape |
| 2026-12-02 | Code | `provider-relay-peer/provider-relay-peer-handler.ts`, `relay-offer.ts`, `relay-login-token-reader.ts` | The relay node's side | Handler: route/kind/path check, C2 check, credential by source (vault or Grok login), forwards, activity line. Offer: lists login-token runtimes whose credential exists while C2 is on | Codex login source and offer entry come back |
| 2026-12-02 | Code | `credential-proxy-forwarder.ts` | What the relay does to replies | Text-body redaction only when the route asks for it; relays stream replies unchanged apart from header redaction of the attached secret | Account ID in replies is not redacted unless listed as a secret |
| 2026-12-02 | Code | `sandboxes/sandbox-manager.ts:228` | Sandbox start variables | Start environment = C1 peer + `relayOffer()` | Offer must include Codex when available |
| 2026-12-02 | Runtime | `docker inspect autobyteus-server-0`; `docker exec … ls ~/.codex; grep AUTOBYTEUS_PROVIDER data/.env` (names only) | Live relayed node | Image `autobyteus/autobyteus-server:beta`, Codex 0.172.0, Claude 2.1.333, Grok 1.0.97. C1: peer = desktop node, relays `gemini`, login-token runtimes `claude_agent_sdk`. `/root/.codex` has state files but **no `auth.json`**; no `OPENAI_API_KEY` in its `.env` | Baseline: no Codex credential in the container |
| 2026-12-02 | Runtime | `codex --version` (desktop); `~/.codex/auth.json` key names and access-token `exp` only | Relay node's login | Codex 0.173.0 standalone; `auth_mode: chatgpt`; tokens `access_token`, `account_id`, `id_token`, `refresh_token`; `last_refresh` 2026-11-27; access token valid about 118 h more | The relay node's own Codex renews it when used; AutoByteus must not |
| 2026-12-02 | Contract | `openai/codex` @ `a3bca8a1b5` (shallow clone in `/tmp/codex-src-19`, read only) | Why Codex refused, and what it trusts | See [evidence/P19-probe-summary.md § Why](evidence/P19-probe-summary.md): the HTTPS and account-match rules are workspace routing's, which applies only to the built-in OpenAI provider; `requires_openai_auth` lets a custom provider use the ChatGPT login; `CODEX_CA_CERTIFICATE` is Codex's own CA variable; built-in provider retries WebSockets 5 times before HTTP fallback | DEC-001 |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Operational | Owner lists `codex_app_server` in a relayed node's `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` | Startup refuses the setting (`PROVIDER_RELAY_SETTINGS_INVALID`: allowed claude_agent_sdk, grok_build) | Codex cannot use a login token on any relayed node | `provider-relay-settings.ts`; docs § Provider Relays | Read |
| BEH-002 | User | A Codex run on docker-8001 today | Codex's relay is `openai` with the API key; docker-8001 does not list `openai` (the desktop has no OpenAI key) | Codex signed out on docker-8001 ("offers no OpenAI credential") | C1 values above; `routeFor` | Read |
| BEH-003 | System | Relayed call with `loginToken` kind on the relay node | Refused unless C2 is on; credential from vault (Claude) or Grok's login file (read per call, never renewed, expired refused) | No Codex source | `provider-relay-peer-handler.ts` | Read |
| BEH-004 | System | Sandbox start on a relay node | Start variables from `relayOffer()`: relays with API keys; login-token runtimes (Claude, Grok) when C2 is on and the credential exists | Codex never offered | `relay-offer.ts` | Read |
| BEH-005 | User | Claude on docker-8001 on the desktop's Claude login | Works (Task: "Claude now runs there") | Preserved | Task | User-reported |
| BEH-006 | User | Codex on an unrelayed node | Codex app-server with the node's own `~/.codex` login or key | Preserved | launch config (unrelayed branch) | Read |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question |
| --- | --- | --- | --- |
| `CredentialProxyLocalServer` | Loopback HTTP listener for integrations and relays | HTTPS (option A) must not change other runtimes' URLs | Separate TLS listener only for Codex; certificate creation in Node (no X.509 builder in `node:crypto`; `node-forge` is only a transitive dependency; `openssl` CLI exists in the image but not necessarily on every node) |
| `ProviderRelayAccess.routeFor/prepareForNode` | The only owner of the relay decision | Codex becomes a login-token runtime again | Unchanged owner |
| Codex launch config | Relayed API key: custom provider on `<relay>/v1` | Login token: same custom-provider shape on `<relay>/backend-api/codex` with `requires_openai_auth=true`, `supports_websockets=false`, `chatgpt_base_url=<relay>/backend-api/` and a placeholder ChatGPT login in its own Codex home (option B, measured) | Where the placeholder home lives; history across API-key/login switches |
| `RelayLoginTokenReader` | Grok login file | Add the Codex login file (581's reader) | Expiry from the access token's JWT `exp` |
| `relay-offer.ts` | Sandbox start variables | Offer Codex when the relay node has a Codex login and C2 is on | — |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Codex's placeholder `auth.json` on the relayed node (holds the node pass, a placeholder refresh token, an unsigned `id_token`); the relay node's `~/.codex/auth.json` (read only).
- Relay activity lines (`provider-relays/activity.jsonl`): unchanged fields; new rows `openai/loginToken`.

### Structural Surfaces

- C1 settings parsing (startup contract); the `openai` relay's routes (C3); the relay node's credential sources (C10); the relay offer (C8); the Codex launch.
- Option A only: a new loopback TLS listener and a per-node certificate.

### Potential Structural Impacts To Investigate

- API or external-contract change: C1 accepts `codex_app_server` again (restores the pre-DEC-116 contract).
- Persistence: none (no stored schema).
- Security or privacy boundary: the relay node forwards a ChatGPT login for its peers (same class as Claude, Grok). Option A adds a private CA/key on the relayed node.
- Concurrency or lifecycle: option A adds a listener lifecycle and certificate lifetime.
- Confirmed absent: data migration.

## Runtime, Probe, Or Reproduction Findings

All in [evidence/P19-probe-summary.md](evidence/P19-probe-summary.md) (method, commands, logs).

| ID | Scenario | Observation | Established | Requirement Implication |
| --- | --- | --- | --- | --- |
| P19-01 | HTTPS relay, built-in provider (the user's direction as literally asked) | Codex 0.173 answered on the desktop's ChatGPT login; about 6.5 s of refused WebSocket retries first | Measured | HTTPS works; built-in provider needs the real account ID and pays the WebSocket delay |
| P19-02..04 | HTTPS relay, custom provider; desktop 0.173 and image 0.172; placeholder account ID | Answered in 4–5 s, no WebSocket; without the CA, refused (TLS) | Measured | A CA trusted only by Codex suffices; no account ID needed |
| P19-05, P19-07 | **Plain HTTP** relay, custom provider; desktop 0.173 and image 0.172 | Answered in 6–7 s | Measured | **HTTPS is not needed** when Codex uses a custom provider on the ChatGPT login |
| P19-06 | Plain HTTP, built-in provider | Fails after 25 s, no model call | Reproduced | 581's failure came from the built-in provider's workspace routing, not from HTTP itself |

- Temporary diagnostics: none in product code. Probe CA/keys and Codex homes were in `/tmp` and deleted; the probe relay was stopped.
- Reproduction for implementation: `probes/run-codex-through-probe.sh <name> <http|https> <real|fake> <builtin|custom>` with `probes/https-chatgpt-relay-probe.mjs` (needs the desktop's Codex login; reads it, never renews it).

## Stakeholder And User Evidence

| Source | Need | Evidence Strength | Implication | Open Question |
| --- | --- | --- | --- | --- |
| User, Task 2026-12-02 | Codex on docker-8001 on the desktop's ChatGPT login; "refactor to use https" | Direct | The goal is Codex working; HTTPS was the means 581 identified | DEC-001: keep HTTPS as asked, or the simpler measured path |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version | Relevant Behavior | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Codex CLI / app-server | 0.172.0 (image), 0.173.0 (desktop) | Custom provider with `requires_openai_auth` uses the ChatGPT login and skips workspace routing; built-in provider requires HTTPS workspace backend | P19 | A later Codex could restrict ChatGPT logins on custom providers (it already does for cloud tasks: "custom backends cannot use saved ChatGPT credentials", binary strings), or tighten the workspace backend rule (port 443, trusted origins). Both options depend on Codex internals. |
| ChatGPT backend (`chatgpt.com/backend-api`) | live | Accepts the relay node's login from the relay node's address | P19, 581 IMP-12 | Usage counts against the relay node owner's ChatGPT plan |

## Persisted Data And State Facts

- Affected: a placeholder Codex home on the relayed node (regenerable); the relay node's Codex login file (read only, must never be written). No migration.

## Product Design Request Context

- Not requested. No UI change: configuration and runtime behavior only.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/P19-probe-summary.md`, `evidence/P19-*-relay.jsonl` | Solution Designer | Feasibility evidence | REQ-001..003, DEC-001 | | Evidence | Not behavior-defining |
| `probes/https-chatgpt-relay-probe.mjs` (options `--plain`, `--require-pass`, `--refuse-responses`), `probes/run-codex-through-probe.sh`, `probes/run-codex-last-refresh.sh`, `probes/in-container-*.sh`, `probes/ca.cnf`, `probes/leaf.cnf` | Solution Designer | Reproduction | DEC-001, design D-1..D-5 | | Evidence; disposable | Not behavior-defining |
| `evidence/P19-lr-*` | Solution Designer | Architecture findings A-4..A-7 | REQ-003, REQ-005 | | Evidence | Not behavior-defining |
| `follow-ups.md` | any role | Follow-ups | — | | Living | — |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-1 | Unknown | Remote compaction on a custom provider (default off; `capabilities` override exists) | Long Codex runs compact differently than on the built-in provider | Design D-5: `capabilities.remote_compaction="v2"` (same Responses path); live proof AC-002 | Decided; to be shown live |
| U-2 | Unknown | Codex's `ps/mcp` calls arrive without a credential header, so the relayed node's relay refuses them (`RUN_PASS_INVALID`) | Codex's ChatGPT "apps" connectors would be unavailable on a relayed node | Measured harmless (P19-L reqpass); design turns apps and plugins off so no `ps/*` call is made (P19-L noapps) | Resolved |
| U-3 | Unknown | Live proof without touching the user's running desktop app and docker-8001 (no release in this ticket) | The Task's "proven live" | DEC-006 (a), user | Resolved |
| R-1 | Risk | Codex behavior can change between versions | Both options rely on Codex's handling of ChatGPT logins | Pin by a live smoke run in validation; the API-key path stays | Accepted as inherent |
| R-2 | Risk | The relay node's Codex login expires if the relay node's own Codex is not used for about 10 days (AutoByteus never renews it) | Relayed Codex then refused | Clear refusal telling the owner to use or sign in to Codex on the relay node (same rule as Grok) | Requirement REQ-003 |

## Requirement Implications

- The goal (Codex on the relay node's ChatGPT login) is achievable, measured on both Codex versions in play.
- The user's means (HTTPS) is not required by the evidence: the HTTPS rule only binds the built-in OpenAI provider, and a custom provider on the ChatGPT login works over the existing HTTP relay with no account ID and no WebSocket delay. This contradicts the request's premise, so it goes to the user (DEC-001) before approval.

## Architecture Investigation Findings (2026-12-02, after approval)

| ID | Method | Observation | Established | Design use |
| --- | --- | --- | --- | --- |
| A-1 | Read `run-pass-registry.ts:58-66` | One node pass per process, extended per relay/kind | Read | The placeholder login carries the same pass for every app-server; rewritten each launch |
| A-2 | Read `credential-proxy-forwarder.ts:151` | Route credential headers are `set` over the caller's | Read | The relay node's `chatgpt-account-id` replaces the placeholder's; no drop list (581 CR-003 removed it) |
| A-3 | Read Codex `login/src/auth/manager.rs:3705-3723` | Proactive renewal by the access token's JWT `exp`, else `last_refresh` older than 8 days | Read | Placeholder `last_refresh` |
| A-4 | `probes/run-codex-last-refresh.sh stale <now-10d>` and `future 2099-01-01T00:00:00Z` (Codex 0.173, plain HTTP, custom provider) | Stale: about 18 failing renewal attempts at `auth.openai.com` in one turn, answer still returned; future: no renewal attempt | Measured ([evidence/P19-lr-stale-codex-lines.log](evidence/P19-lr-stale-codex-lines.log), `P19-lr-*-relay.jsonl`) | `last_refresh` 2099 |
| A-5 | Probe `--refuse-responses` (403, Anthropic envelope, `RELAY_LOGIN_TOKENS_OFF`) | Codex: "Turn error: unexpected status 403 Forbidden: <message>" after 5 retries; no renewal | Measured (`P19-lr-refused-*`) | Existing refusal shape suffices |
| A-6 | Probe `--require-pass` (401 for calls without Authorization) | `POST ps/mcp` 401 ×2, run answers, no renewal | Measured (`P19-lr-reqpass-relay.jsonl`) | Harmless |
| A-7 | Same with `-c features.apps=false -c features.plugins=false` | No `ps/*` calls; answers | Measured (`P19-lr-noapps-relay.jsonl`) | Path rules limited to `codex/*`, `wham/*` |
| A-8 | Read Codex `model-provider-info/src/capabilities.rs`, `core/src/tasks/compact.rs:64` | Custom providers compact locally unless `remote_compaction = "v2"`, which uses the Responses endpoint | Read | Set v2; AC-002 live |
| A-9 | Read Codex `app-server-protocol/src/protocol/v2/account.rs:99-115` | In-memory ChatGPT tokens login is "UNSTABLE, FOR OPENAI INTERNAL USE ONLY" | Read | Rejected |
| A-10 | Read Codex `model-provider/src/provider.rs:713`, `models_identity.rs:56` | Plan type is used for account display and the model cache key | Read | Placeholder plan value is harmless |
| A-11 | Grep for `.codex`/`CODEX_HOME` in server source | Only skill folder discovery reads the server's own `CODEX_HOME`; the Codex child's home is set by the launch | Read | A separate relay Codex home does not affect AutoByteus' skill discovery |

## Notes For Architecture Design

See [design-spec.md](design-spec.md) (SR-003).
