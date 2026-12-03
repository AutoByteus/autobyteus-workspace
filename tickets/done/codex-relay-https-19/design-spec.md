# Design Spec: autobyteus-19 — Codex on a relay node's ChatGPT login

## Solution And Approval Basis

- Current solution revision ID: SR-003
- Approved requirements baseline: [requirements-doc.md](requirements-doc.md) at SR-002, approved by the user 2026-12-02 ("I trust your reasonable suggestions": DEC-001 = B, no HTTPS; DEC-006 = a, test-owned live pair)
- Behavior-defining supplements: none
- User approval of the design: Not required (the Task does not ask for it)
- Design status: Ready
- Canonical investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-02): `references/architecture-design.md`, `references/design-principles.md`, repository `DESIGN.md` (no closer `DESIGN*.md` applies); `GLOSSARY.md` (Provider relay terms); `autobyteus-server-ts/docs/modules/credential_proxy.md`
- Project design-principle conflicts or discrepancies: none

## Current-State Read

581 built the provider relays (`autobyteus-server-ts/src/credential-proxy/`). On a relayed node every runtime's model calls go to the local loopback relay (`CredentialProxyLocalServer`, plain HTTP, `credential-proxy-local-server.ts:43-49`), which sends them to the relay node over the signed peer channel (`ProviderRelayPeerForwarder`); the relay node's `ProviderRelayPeerHandler` attaches its own credential of the declared kind and forwards (`provider-relay-peer-handler.ts:73-144`). The relay decision has one owner, `DefaultProviderRelayAccess.routeFor` (`provider-relay-access.ts:136-149`), reading C1 (`provider-relay-settings.ts`). Codex launches one app-server per working folder (`codex-app-server-client-manager.ts:31-36`); on a relayed node it is a custom provider on `<relay>/v1` with the node pass as its bearer (`codex-app-server-launch-config.ts:72-84`), API key only.

581's Codex login-token path (removed in `b2e7e0d3bd`) used Codex's built-in OpenAI provider in ChatGPT mode. That provider's workspace routing requires an HTTPS backend origin and an account ID found in the account list; the loopback relay is HTTP, so Codex refused (IMP-12, reproduced as P19-06). The P19 probes show that a custom provider with `requires_openai_auth = true` skips workspace routing and runs on the ChatGPT login over the existing HTTP relay with any placeholder account ID (P19-04, -05, -07; Codex source `model-provider/src/provider.rs` `route_responses_api_provider`, `supports_codex_backend_routes()` requires `is_openai()`).

The existing structure absorbs the change: every piece has its owner already (relay table, login reader, peer handler, relay offer, C1 parser, Codex launch config). No structural problem is found.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about ten source files in two existing areas (`credential-proxy` relays and peer side; `runtime-management/codex` launch), the settings description in the server and the web localization, two docs and the glossary, and their tests. Every change is inside an existing owner; no new subsystem, route, listener or persistence.
- Architectural risk: `High`
- Risk rationale: it changes a security-relevant contract: the relay node starts lending its ChatGPT login to peers (a new credential source and upstream, `chatgpt.com`), and C1's accepted values change (a startup contract read by sandboxes and Docker nodes). It also relies on Codex behavior outside our control (R-1). Bounded: off unless the relay node's owner turns C2 on and the relayed node lists `codex_app_server`.
- Escalation trigger: Codex refuses or behaves differently in the live proof (AC-001/AC-002) than in P19; any need for a new listener, certificate, route or persisted state; any change to API-key, Claude or Grok paths.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| P19-02..05, P19-07 | [evidence/P19-probe-summary.md](evidence/P19-probe-summary.md) | Custom provider (`requires_openai_auth=true`, `supports_websockets=false`, `wire_api="responses"`, `chatgpt_base_url` on the relay) answers on the ChatGPT login over plain HTTP; placeholder account ID works; Codex 0.172 and 0.173 | D-1, D-2: launch shape; no account ID; no TLS | Future Codex (R-1) |
| P19-06 | same | Built-in provider over HTTP fails | Do not restore 581's built-in-provider launch | — |
| P19-L stale/future | [evidence/P19-lr-stale-codex-lines.log](evidence/P19-lr-stale-codex-lines.log), `P19-lr-future-relay.jsonl`; probe [probes/run-codex-last-refresh.sh](probes/run-codex-last-refresh.sh) | Placeholder `last_refresh` 10 days old: Codex attempts renewal at `auth.openai.com` about 18 times in one turn (all 401, non-fatal, the run answers). `last_refresh` in 2099: no renewal attempt | D-3: `last_refresh` far in the future | — |
| P19-L refused | `P19-lr-refused-codex-lines.log`, `P19-lr-refused-relay.jsonl` | A relay refusal (403, Anthropic envelope) is shown by Codex as "unexpected status 403 Forbidden: <message>" after its own retries; no renewal attempt | REQ-003 texts reach the owner through the existing refusal shape; no new error mapping | — |
| P19-L reqpass / noapps | `P19-lr-reqpass-relay.jsonl`, `P19-lr-noapps-relay.jsonl` | Codex's `POST /backend-api/ps/mcp` carries no credential; a local 401 for it is harmless (run answers, no renewal). With `features.apps=false` and `features.plugins=false` Codex makes no `ps/*` call and still answers | D-4: forward only `codex/*` and `wham/*`; relayed Codex launched with apps and plugins off | — |
| Codex source | `codex-rs/model-provider-info/src/capabilities.rs`; `core/src/tasks/compact.rs:64` | Custom providers default to local compaction; `capabilities.remote_compaction = "v2"` makes Codex compact over the same Responses endpoint | D-5: set `remote_compaction = "v2"` (as the built-in provider) | Not measured live: AC-002 |
| Codex source | `codex-rs/login/src/auth/manager.rs:3705-3723` | Proactive renewal: JWT `exp` of the access token, else `last_refresh` older than 8 days | D-3 | — |
| Codex source | `app-server-protocol/src/protocol/v2/account.rs:99-115` | In-memory ChatGPT tokens (`chatgptAuthTokens`) are "UNSTABLE, FOR OPENAI INTERNAL USE ONLY" | Rejected; placeholder login file instead (D-3) | — |
| Code | `run-pass-registry.ts:58-66` | The node pass is one per process, extended per relay and kind | The placeholder login written at each launch carries the same pass for every app-server of the process | — |
| Code | `credential-proxy-forwarder.ts:151` | Route credential headers are `set` after the caller's forwardable headers | The relay node's `chatgpt-account-id` replaces the placeholder's; no drop list needed | — |
| Code | `b2e7e0d3bd` (diff) | 581's Codex login reader, route and offer code | Restored where it fits (D-6) | — |
| Docker node | investigation notes (docker-8001 inspection) | `/root/.codex` holds Codex state, no `auth.json` | API-key mode keeps the default home; login-token mode gets its own (D-3) | — |

## Intended Change

Make `codex_app_server` a login-token runtime again. The relay node gets a `openai` login-token route to `https://chatgpt.com` that attaches its own Codex ChatGPT login (read per call, never renewed). The relayed node launches Codex, when its kind is `loginToken`, as a custom provider on the ChatGPT login pointed at the existing loopback HTTP relay, with a placeholder Codex login holding only the node pass. No TLS, certificate or new listener.

## Change Scope (Mandatory)

- In scope: UC-001..003. Areas: the `openai` relay's login-token route and the Codex login source (relay node); the C1 runtime list; the relay offer; the Codex app-server launch for `loginToken`; setting descriptions (server and web localization, en and zh-CN); `credential_proxy.md`, `GLOSSARY.md`; tests.
- Derived consumers: `LOGIN_TOKEN_RUNTIME_KINDS` is read by the C1 parser (`parseRelayedNodeSettings`), `isLoginTokenRuntimeKind` (`routeFor`), the relay offer loop, and type `RelayedRuntimeKind`. Decision: all follow the widened list; `RelayedRuntimeKind` drops its separate `"codex_app_server"` member (now inside `LoginTokenRuntimeKind`). `RelayCredentialSource` gains `codexLogin`: read by the peer handler (`credentialOf`) and the offer (`configured`), both updated. `RelayCredential` gains `accountId`: read by each route's `attach`.
- Deliberately left alone: the local relay listener and route (`provider-relay-proxy-routes.ts`), the peer forwarder and peer route, the gate, Claude, Grok, native providers, DeepSeek Harness, every API-key route, Codex's API-key launch shape and home, unrelayed Codex. No TLS/HTTPS (DEC-001).
- Follow-ups: FU-001 (FU-581-07's HTTPS route is superseded for Codex; HTTPS stays a candidate only for Antigravity, FU-581-01). See [follow-ups.md](follow-ups.md).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC | Trigger | Existing Behavior | Approved Change / Preserved | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Operational | REQ-001; AC-008 | Relayed node start with `codex_app_server` in C1's runtime list | Startup refused | Accepted | C1 parse (DS-004) |
| BEH-002 | User | REQ-001, 002, 005, 007; AC-001, 002, 009 | A Codex run on the relayed node | Signed out (no OpenAI key offered) | Answers on the relay node's ChatGPT login | DS-001 |
| BEH-003 | System | REQ-003; AC-003, 004 | A relayed `openai` `loginToken` call at the relay node | No route | Codex login attached, or refused (C2 off, missing, expired) | DS-002 |
| BEH-004 | System | REQ-004; AC-007 | Sandbox start | Codex never offered | Offered with C2 on and a Codex login | DS-003 |
| BEH-005 | User | REQ-006; AC-005, 006 | Everything else | Works | Unchanged | unchanged paths |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related | Relationship | Status |
| --- | --- | --- | --- | --- |
| [evidence/P19-probe-summary.md](evidence/P19-probe-summary.md) and `evidence/P19-*` | Measurements | REQ-001..005 | Basis for D-1..D-5 | Evidence |
| [probes/](probes/) | Reproductions | REQ-001, 005 | The implementation and validation can re-run them | Disposable |

## Task Design Health Assessment (Mandatory)

- Change posture: Feature (restoring a removed capability with a different launch shape)
- Current design issue found: No
- Structural triggers:
  - Data contract (fires): C1 values, the relay table, the credential source, the placeholder login file. Response: the contract below, validated by P19.
  - Several kinds or forms (fires): three login-token runtimes; two credential kinds for Codex. Response: one owner per decision (`routeFor` for the kind, the launch config for the shape, the peer handler for the credential); each kind traced in the spines.
  - Shared-base overreach (considered): `RelayCredential` gains `accountId: string | null`, used only by the Codex source. Response: kept as one explicit nullable field (the account a credential belongs to, when the provider needs one), not a bag of optional fields; same shape that passed 581's reviews.
  - Hidden dependency (considered): the launch keeps reading `processNodeRelayAccess` and `appConfigProvider` (existing process slot and read-only configuration, `provider-relay-process-access.ts:31-36`); the change adds no new lookup. The app-data path is passed as a parameter with a default, as 581 did.
  - Behavior by absence (ruled out): a missing Codex login is an explicit `missing` read with its own refusal text; nothing falls back to API key (no swap, existing rule `provider-relay-peer-handler.ts:146-147`).
  - Empty indirection, Backward dependency, Split sequence, Vocabulary drift: none (no new interface; dependencies keep their direction; one owner per sequence; "login token" keeps its glossary meaning).
- Deliberate deviations: none
- Root cause classification: No Design Issue Found (the 581 failure was the wrong Codex provider mode, not a structural problem)
- Refactor needed now: No
- Evidence: each concern has an existing owner (see Ownership Map); the change extends tables and one branch per owner.
- Design response: extend the owners; restore 581's reader/route/offer pieces; new Codex launch branch.
- Intentional deferrals: none

## Terminology

- **Placeholder Codex login:** the `auth.json` the relayed node writes for its Codex app-servers on the login token. It holds no credential: the node pass as access token and fixed placeholder values. Not added to the glossary (an implementation detail); the glossary's "Login token" entry is updated to include Codex.
- Existing glossary terms used unchanged: relay node, relayed node, provider relay, relay credential kind, login token, node pass.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: the "Codex is not a login-token runtime" statements and test expectations (DEC-115/116) in code comments, tests, docs, glossary and setting descriptions.
- Compatibility wrappers, dual paths, fallbacks kept: None.

## Data Contract

- Contract location: this section; the C1 and relay-table parts are also the project's documented contract in `credential_proxy.md` § Provider Relays (updated in the same change).
- Shown to the user: the requirements decision message (no HTTPS, no account ID, the relay node reads its own login); no contract decision needs the user (nothing stored is migrated or deleted).

| Record / Message | Where / Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| C1 setting `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` | Relayed node settings (env / `.env`), start variables of a sandbox | value list | Now may contain `codex_app_server` (with `claude_agent_sdk`, `grok_build`) | Owner, or the relay offer for a sandbox | `parseRelayedNodeSettings` |
| Relay offer | Sandbox start environment | same setting | Lists `codex_app_server` when C2 is on and the relay node's Codex login reads `found` | `readRelayOffer` | sandbox start (`sandbox-manager.ts:228-231`) |
| Relay table row `openai.loginToken` (C3) | Code (both nodes) | route `openai-login-token` | origin `https://chatgpt.com`; allowed `GET|POST ^/backend-api/codex/.+$`, `GET ^/backend-api/wham/.+$` | code | local route path check (relayed node), peer handler (relay node) |
| | | source | `{ kind: "codexLogin" }` | code | peer handler `credentialOf`, offer `configured` |
| | | attach | `Authorization: Bearer <access_token>`, `chatgpt-account-id: <account_id>` | code | forwarder |
| Relay node's Codex login | `$CODEX_HOME/auth.json`, else `~/.codex/auth.json` on the relay node (owned by Codex) | `tokens.access_token` | The ChatGPT access token (JWT); its `exp` decides `expired` | Codex on the relay node (never AutoByteus) | `RelayLoginTokenReader.readCodexLogin` per call |
| | | `tokens.account_id` | The login's ChatGPT account | Codex | same; attached as `chatgpt-account-id` |
| Placeholder Codex login | Relayed node: `<app-data-dir>/codex-relay-home/auth.json` (folder 0700, file 0600) | `auth_mode` | `"chatgpt"` | Codex launch config, at each app-server launch with kind `loginToken` | Codex app-server |
| | | `OPENAI_API_KEY` | `null` | same | Codex |
| | | `tokens.access_token` | The node pass (sent by Codex as `Authorization: Bearer`, read by the local route as the pass) | same | Codex → local relay `passOf` |
| | | `tokens.refresh_token` | `"autobyteus-relay"` (never valid) | same | Codex (only if it tried to renew) |
| | | `tokens.account_id` | `"autobyteus-relay"` (placeholder; any value works on a custom provider, P19-04) | same | Codex (sends it as `chatgpt-account-id`; the relay node replaces it) |
| | | `tokens.id_token` | Unsigned JWT: `exp` 4102444800, claims `https://api.openai.com/auth`: `chatgpt_account_id` `"autobyteus-relay"`, `chatgpt_plan_type` `"plus"` (display and cache key only in Codex) | same | Codex |
| | | `last_refresh` | `"2099-01-01T00:00:00Z"`: the placeholder is never renewable; a past value makes Codex try renewal after 8 days (P19-L) | same | Codex |
| Codex launch arguments | Relayed node, Codex app-server process | `-c` overrides | see Example below | Codex launch config | Codex |
| Relay activity line | Relay node, `provider-relays/activity.jsonl` | unchanged fields | rows `relayId=openai`, `relayCredentialKind=loginToken`, path `/backend-api/…` | peer handler | owner, validation |

- Identities and relationships: the node pass identifies the relayed node's grant (`providerRelays: openai → loginToken`); the relay node identifies the peer by its signature; the Codex login belongs to the relay node only. One placeholder login file per relayed node process, shared by its app-servers.
- Invariants and lifecycle: the relayed node never holds a provider credential (the placeholder's values are a pass and fixed strings). The relay node never writes its Codex login file. The placeholder is rewritten at each launch (a restarted process has a new node pass); removed with the app data.

Example launch (relayed node, kind `loginToken`, proxy at `http://127.0.0.1:41234`):

```text
CODEX_HOME=<app-data-dir>/codex-relay-home   (OPENAI_API_KEY, CODEX_API_KEY removed)
codex app-server -c agents.enabled=false \
  -c chatgpt_base_url="http://127.0.0.1:41234/relay/openai/backend-api/" \
  -c model_providers.autobyteus_relay={name="AutoByteus relay",base_url="http://127.0.0.1:41234/relay/openai/backend-api/codex",wire_api="responses",requires_openai_auth=true,supports_websockets=false,capabilities={remote_compaction="v2"}} \
  -c model_provider="autobyteus_relay" -c features.apps=false -c features.plugins=false
```

Example relayed call at the relay node: `POST /rest/remote/provider-relays/openai/loginToken/backend-api/codex/responses` → forwarded to `https://chatgpt.com/backend-api/codex/responses` with `Authorization: Bearer <relay node's access token>` and `chatgpt-account-id: <relay node's account>`; activity `{"relayId":"openai","relayCredentialKind":"loginToken","method":"POST","path":"/backend-api/codex/responses","status":200,…}`.

### Data Contract Validation

| Scenario | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-001 | Relayed node starts with `codex_app_server` listed | C1 | — | Yes |
| SCN-001 | Codex app-server launch | `routeFor` → `loginToken`; node pass | placeholder login; launch args | Yes |
| SCN-001 | Codex account/model listing (`wham/accounts/check`, `wham/settings/user`, `codex/models`) | route rules | activity | Yes (P19: 200) |
| SCN-001 | Model call `POST codex/responses` (HTTP, no WebSocket) | pass; relay node's login | activity | Yes (P19) |
| SCN-001 | Analytics `POST codex/analytics-events/events` | same | activity | Yes (`codex/.+`) |
| SCN-001 | `ps/*` | — | — | Not called (apps/plugins off, P19-L noapps) |
| SCN-002 | Compaction | `codex/responses` with a compaction trigger | — | Yes by path; behavior shown live (AC-002) |
| SCN-003 | C2 off | C2 | refusal + activity | Yes (existing `RELAY_LOGIN_TOKENS_OFF`) |
| SCN-003 | No Codex login / no `access_token` | login file | refusal `RELAY_LOGIN_TOKEN_NOT_SET` + activity | Yes |
| SCN-003 | Expired access token (`exp` past) | login file | refusal `RELAY_LOGIN_EXPIRED` + activity | Yes |
| SCN-003 | Refusal shown to the owner | refusal body | — | Yes for a refused `codex/responses` (P19-L refused). Not measured when every path is refused (C2 off / missing / expired also refuse `wham/*`, `codex/models` at app-server start): observe once with real Codex (ARCH-REV-001 N-1) |
| SCN-004 | Sandbox start | C2, login file | start variables | Yes |
| SCN-005 | API-key Codex launch | `routeFor` → `apiKey` | unchanged args, default home | Yes |

- Checks run: P19-01..07 and P19-L (Codex 0.172 and 0.173, the desktop's real login read only).
- Contract changes the validation caused: no account ID setting (P19-04); `last_refresh` in the future (P19-L stale/future); paths limited to `codex/*` and `wham/*` with apps and plugins off (P19-L noapps); custom provider instead of built-in (P19-06).

## Persisted Data / State Transition Decision

- Stored subject: the placeholder Codex login (new, regenerable) and Codex's own thread state in `codex-relay-home` on a relayed node. The relay node's login file is read only.
- Decision: `Not Affected` for existing data. API-key mode keeps the default Codex home, so existing relayed Codex history stays where it is. A relayed node switched between the API key and the login token uses a different Codex home, so a Codex run started in one mode does not resume its Codex thread in the other (documented, accepted in the requirements' Data Continuity).

## Data-Flow Spine Inventory

| Spine ID | Scope | Behavior | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-002 | Codex run on the relayed node | ChatGPT answer back in the run | Codex app-server launch (`resolveCodexAppServerLaunch`) for the shape; the relays for the call | The feature |
| DS-002 | Primary (relay node) | BEH-003 | Signed peer call `openai/loginToken` | `chatgpt.com` reply or refusal | `ProviderRelayPeerHandler` | Where the credential is attached |
| DS-003 | Primary | BEH-004 | Sandbox creation | Start variables | `readRelayOffer` | Sandbox parity |
| DS-004 | Bounded local | BEH-001 | Node start | `RelayedNodeSettings` | `parseRelayedNodeSettings` | Startup contract |

## Primary Execution Spine(s)

- DS-001: `Codex run -> CodexAppServerClientManager (per folder) -> resolveCodexAppServerLaunch (routeFor: loginToken; writes placeholder login; args) -> Codex app-server -> local relay route /relay/openai/backend-api/... (pass check, path check) -> ProviderRelayPeerForwarder -> relay node`
- DS-002: `relay node peer route -> ProviderRelayPeerHandler (route/kind/path, C2, credentialOf: RelayLoginTokenReader.readCodexLogin) -> CredentialProxyForwarder (attach Bearer + chatgpt-account-id) -> chatgpt.com -> reply marked forwarded -> activity line`
- DS-003: `create_sandbox -> SandboxManager -> readRelayOffer (C2, readCodexLogin found?) -> start variables`

## Spine Narratives (Mandatory)

| Spine | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | When a Codex app-server starts on a relayed node, the launch asks the relay access for Codex's route. For `loginToken` it writes the placeholder login (with the node pass) into the relay Codex home and starts Codex as a custom provider on the ChatGPT login pointed at the local relay. Codex's calls reach the local relay with the pass as Bearer, which forwards them to the relay node exactly as for every other relayed runtime. | run, app-server, node pass, relay | launch config; relays | placeholder login writer (in the launch config file) |
| DS-002 | The relay node's handler checks the call, its C2 switch, then reads its own Codex login for this call; missing or expired → refusal; found → forwarded with the token and account, recorded in the activity log. | relayed call, Codex login | peer handler | reader, activity log |
| DS-003 | A sandbox gets the login-token runtimes the relay node can serve now, Codex included. | offer | offer | reader |

## Spine Actors / Main-Line Nodes

`CodexAppServerClientManager`, `resolveCodexAppServerLaunch`, `DefaultProviderRelayAccess.routeFor/prepareForNode`, local relay route, `ProviderRelayPeerForwarder`, `ProviderRelayPeerHandler`, `CredentialProxyForwarder`, `readRelayOffer`.

## Ownership Map

| Node | Owns | Change |
| --- | --- | --- |
| `provider-relay-settings.ts` | C1 values and their validation | `LOGIN_TOKEN_RUNTIME_KINDS` adds `codex_app_server`; comment text |
| `DefaultProviderRelayAccess` | The relay decision | No code change needed (`isLoginTokenRuntimeKind` now includes Codex); `RelayedRuntimeKind` simplified |
| `provider-relays.ts` (C3) | Relay routes, credential sources, attach | `openai` login-token route; `codexLogin` source; `RelayCredential.accountId` |
| `RelayLoginTokenReader` | Reading the relay node's own runtime logins, never renewing | `readCodexLogin` (581's, restored) |
| `ProviderRelayPeerHandler` | Relay node side of a relayed call | `credentialOf` reads the Codex login for `codexLogin`; refusal texts name Codex |
| `readRelayOffer` | Sandbox start variables | Codex in the login-token loop (`LOGIN_TOKEN_RELAY.codex_app_server = "openai"`) |
| `codex-app-server-launch-config.ts` | The Codex app-server launch (args, env) | `loginToken` branch: relay Codex home with placeholder login, ChatGPT custom provider |
| `ServerSettingsService` + web localization | Setting descriptions | Codex listed |

## Thin Entry Facades / Public Wrappers

N/A: none added.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `RelayedRuntimeKind`'s separate `"codex_app_server"` member (`provider-relay-access.ts:19`) | Codex is now a `LoginTokenRuntimeKind` | `LoginTokenRuntimeKind \| "deepseek_harness"` | type only |
| DEC-115 "not supported" comments and test expectations (`provider-relays.ts:116`, `provider-relay-settings.ts:16-19`, `relay-login-token-reader.ts:24-27`, `relay-offer.ts:18-20`, `codex-app-server-launch-config.ts:66-71`, `relayed-launch-shapes.test.ts:43-44,127-142`, `provider-relays.test.ts:168-173`) | Behavior changes | Updated statements and tests | — |
| Docs/glossary/setting text saying Codex has no login-token mode | Behavior changes | Updated text | — |

## Return Or Event Spine(s)

The reply streams back unchanged along DS-002 → DS-001 (existing). Refusals return as the existing Anthropic-envelope reply marked `refused`; Codex shows the message (P19-L refused).

## Bounded Local / Internal Spines

N/A.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Placeholder login writing | DS-001 | launch config | Write `codex-relay-home/auth.json` (0700/0600) | Codex reads its login only from its home | — (a private function of the launch file, as in 581) |
| Codex login reading | DS-002, DS-003 | peer handler, offer | Read and classify `found`/`missing`/`expired` | Reuses the reader that already owns Grok's | — |
| Activity log | DS-002 | peer handler | One line per call | Existing | — |

## Ownership Boundaries

The relay decision stays with `ProviderRelayAccess`; the launch config asks it (`processNodeRelayAccess`) and never reads C1 itself. The credential stays on the relay node, behind `ProviderRelayPeerHandler`; the relayed node never sees it.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix If Thin |
| --- | --- | --- | --- | --- |
| `ProviderRelayAccess` | C1, passes | launch config, run backends | Launch reading `relayedNodeSettings()` for the kind | Extend `prepareForNode` |
| `ProviderRelayPeerHandler` | credential sources, forwarder | peer route | Anything else reading the Codex login for forwarding | — |
| `RelayLoginTokenReader` | login files | peer handler, offer | Reading `~/.codex/auth.json` elsewhere | — |

## Dependency Rules

- `runtime-management/codex` → `credential-proxy/provider-relays` (access, process slot) and `config/app-config-provider` (read-only configuration): existing directions. No new process-wide lookup: the launch already uses `processNodeRelayAccess` (process slot set by the studio composition before listening, missing slot throws `PROVIDER_RELAY_UNAVAILABLE`, `provider-relay-process-access.ts:31-36`) and reads the app-data path from configuration (a read-only value, Principle 16 exception), passed as a defaulted parameter for tests.
- The peer handler and the offer receive the reader through `createCredentialProxyHost` (`credential-proxy-host.ts:109-123`), as today; the `logins` type widens to include `readCodexLogin`.
- Forbidden: the relayed node reading any Codex login; the relay node writing one; any fallback from `loginToken` to `apiKey`.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `RelayLoginTokenReader.readCodexLogin(): Promise<RelayLoginRead>` | The relay node's Codex login | `found {secret, accountId}` / `missing` / `expired` | — | Restored from 581; `CODEX_HOME` honored |
| `RelayCredential = { secret; accountId: string \| null }` | A credential as attached | — | — | `accountId` non-null only for Codex |
| `resolveCodexAppServerLaunch(relay?, appDataDir?)` | One app-server launch | args/env per kind | — | Existing function, new branch |

No new interface, port, adapter or wrapper.

## Interface Boundary Check

| Interface | Singular | Identity Explicit | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| `readCodexLogin` | Yes | Yes | Low | — |
| `RelayCredential` | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same Meaning Everywhere | Drift | Action |
| --- | --- | --- | --- | --- | --- |
| Credential source | `codexLogin` (beside `grokLogin`) | Yes | Yes | Low | — |
| Relay Codex home | `codex-relay-home` (581's) | Yes | Yes | Low | — |
| Login token | glossary "Login token" | Yes | Yes (adds Codex) | Low | Update glossary |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why |
| --- | --- | --- | --- |
| Read a runtime's own login | `RelayLoginTokenReader` | Extend | Owns Grok's already |
| Route + attach | relay table (C3) | Extend | One table |
| Refusals | `provider-relay-refusals.ts` | Reuse | Existing codes and envelope |
| Activity | `ProviderRelayActivityLog` | Reuse | — |
| Transport | local relay + peer channel | Reuse | No TLS (DEC-001) |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Spines | Decision |
| --- | --- | --- | --- |
| `credential-proxy/provider-relays` | C1 list, relay table | DS-001, DS-002, DS-004 | Extend |
| `credential-proxy/provider-relay-peer` | Codex login source, handler, offer | DS-002, DS-003 | Extend |
| `runtime-management/codex/client` | Login-token launch | DS-001 | Extend |
| `services` + `autobyteus-web/localization` | Setting descriptions | — | Extend |

## Draft File Responsibility Mapping

Same as the final mapping: no shared structure needs extraction.

## Reusable Owned Structures Check

| Repeated | Candidate | Decision |
| --- | --- | --- |
| JWT `exp` reading | `relay-login-token-reader.ts` (local function, as 581) | One user; stays local |
| TOML string quoting | `codex-app-server-launch-config.ts` `tomlString` | Existing, reused |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field | Redundant Removed | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `RelayCredential` | Yes | Yes | Low | `accountId` null except Codex |
| `RelayCredentialSource` | Yes | Yes | Low | — |

## Final File Responsibility Mapping

| File | Area | Concern |
| --- | --- | --- |
| `src/credential-proxy/provider-relays/provider-relay-settings.ts` | relays | C1: `codex_app_server` allowed |
| `src/credential-proxy/provider-relays/provider-relay-access.ts` | relays | `RelayedRuntimeKind` type only |
| `src/credential-proxy/provider-relays/provider-relays.ts` | relays | `openai` login-token route, `codexLogin` source, `RelayCredential.accountId`, attach |
| `src/credential-proxy/provider-relay-peer/relay-login-token-reader.ts` | peer | `readCodexLogin` |
| `src/credential-proxy/provider-relay-peer/provider-relay-peer-handler.ts` | peer | `credentialOf` for Codex; texts per runtime |
| `src/credential-proxy/provider-relay-peer/relay-offer.ts` | peer | Codex in the offer |
| `src/credential-proxy/credential-proxy-host.ts` | host | `logins` type widened |
| `src/credential-proxy/provider-relays/provider-relay-proxy-routes.ts` | relays | `forwardWithVaultKey` builds `{ secret, accountId: null }` (type follow-up only) |
| `src/runtime-management/codex/client/codex-app-server-launch-config.ts` | codex | `loginToken` launch branch, placeholder login |
| `src/services/server-settings-service.ts` | settings | descriptions |
| `autobyteus-web/localization/messages/{en,zh-CN}/serverSettingDescriptions.ts` | web | descriptions |
| `autobyteus-server-ts/docs/modules/credential_proxy.md`, `GLOSSARY.md` | docs | Codex login-token mode, limits |
| tests: `tests/unit/credential-proxy/{provider-relays,relay-login-token-reader,relayed-launch-shapes}.test.ts`, `tests/integration/.../provider-relay-peer.integration.test.ts`, `tests/unit/sandboxes/sandbox-manager.test.ts` if its expectations name the runtimes | tests | updated/restored |

## Applied Patterns

None new.

## Target Subsystem / Folder / File Mapping

As the final mapping; no new files or folders.

## Folder Boundary Check

N/A: no folder change.

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Codex mode | Custom provider `autobyteus_relay` with `requires_openai_auth=true` on `<relay>/backend-api/codex` | Built-in provider with `chatgpt_base_url`/`openai_base_url` on the relay (581) | The built-in provider demands HTTPS and a matching account (P19-06) |
| Placeholder login | Node pass + fixed placeholders, `last_refresh` 2099 | The relay node's real token, or a real account ID copied to the relayed node | No credential on the relayed node; no account setting |
| Path rules | `codex/*`, `wham/*` only; apps/plugins off | 581's `ps/*` allowance | Least use of the lent login; not needed (P19-L noapps) |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep 581's `AUTOBYTEUS_PROVIDER_RELAY_CODEX_ACCOUNT_ID` | It existed before DEC-116 | Rejected (not restored) | Placeholder account (P19-04) |
| HTTPS route next to HTTP | The original request | Rejected by the user's DEC-001 | — |

## Derived Layering

N/A.

## Change / Refactor Sequence

1. C1 and types: add `codex_app_server` to `LOGIN_TOKEN_RUNTIME_KINDS`; simplify `RelayedRuntimeKind`; update parser tests (AC-008).
2. Relay node: `RelayCredential.accountId`, `codexLogin` source, `openai` login-token route; `readCodexLogin` (581's code from `b2e7e0d3bd^`, `CODEX_HOME` else `~/.codex`, JWT `exp`); handler `credentialOf` for Codex with texts naming Codex ("The relay node is not signed in to Codex: sign in to Codex on the relay node." / "The relay node's Codex login has expired: use or sign in to Codex on the relay node."); offer. Unit + two-node integration tests (AC-003, AC-004, AC-007).
3. Relayed node: the `loginToken` launch branch (Example above), placeholder login written each launch (folder 0700, file 0600), `CODEX_HOME` set, own OpenAI keys removed; unit test of both kinds' shapes (AC-006, AC-009).
4. Descriptions, `credential_proxy.md` (relay table row, C1 row, launch table row, Login tokens paragraph, the thread-history note), `GLOSSARY.md` (AC-010).
5. Live proof (DEC-006 a): a test-owned relay node from the branch reading the desktop's Codex login (C2 on), paired with a test Docker node from a locally built image of the branch; AC-001, AC-002, AC-005 (Claude login token and an API-key relay on the same pair).

## Key Tradeoffs

- No HTTPS: simplest and measured; depends on Codex keeping custom providers able to use the ChatGPT login (R-1). HTTPS would depend on Codex's workspace routing rules instead; neither is immune.
- Separate Codex home for login-token mode: avoids writing a placeholder login into the default home (which on a relayed desktop would replace the owner's own Codex login); costs thread resume across a mode switch (documented).
- `last_refresh` far in the future: a deliberate placeholder value, chosen over "now" because a long-lived app-server would otherwise retry renewal about 18 times per turn after 8 days (P19-L).
- Apps and plugins off on relayed login-token Codex: AutoByteus provides tools and skills itself; keeps the lent login to the Codex backend paths.

## Risks

- R-1 Codex changes (custom provider ChatGPT use, `capabilities`, `features` keys; read in Codex source at `a3bca8a1b5`, not pinned to 0.172/0.173). Mitigation: the live proof on the image's Codex (AC-001, AC-002). An unknown key may be ignored silently (compaction would run locally; `ps/*` calls would return and be refused by the path rules), so the live proof is the check (ARCH-REV-001 N-3).
- R-2 The relay node's Codex login expires if its owner does not use Codex there for about 10 days; refused with a clear text.
- Remote compaction over the relay is not measured (AC-002 shows it).
- The node pass sits in a file the relayed node's agents can read (as it sits in Codex's arguments in API-key mode today); the path rules bound what it reaches.

## Guidance For Implementation

- Reproduction to start from: `probes/run-codex-last-refresh.sh <name> <ISO last_refresh>` runs Codex (custom provider on the ChatGPT login, plain HTTP) through `probes/https-chatgpt-relay-probe.mjs --plain` on this computer's Codex login (read only); it shows the target launch shape answering before any product code. 581's tests at `b2e7e0d3bd^` show the reader, route and offer test shapes.
- Restore from `git show b2e7e0d3bd^:<path>` where it fits, but not the built-in-provider launch, the account ID setting or the `ps/*` rule.
- Keep `chatgpt_base_url` ending in `/backend-api/` and the provider `base_url` ending in `/backend-api/codex` (P19 shapes).
- Tests assert the launch args and the placeholder file shape (no real value), the reader's three outcomes, the route's allowed paths (and that `ps/*` is refused), the handler's refusals and attach headers.
