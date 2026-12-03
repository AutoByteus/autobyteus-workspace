# P19 probes: Codex on a ChatGPT login through a relay (autobyteus-19)

Date 2026-12-02, Linux x86_64 desktop (the user's relay node machine). Value-free: no token, account ID or pass is
in any log here. The relay logs (`P19-*-relay.jsonl`) record method, path, status and, for the account check, only
whether the returned account is the login's own and its routing fields.

## Setup

- Probe relay: [`../probes/https-chatgpt-relay-probe.mjs`](../probes/https-chatgpt-relay-probe.mjs) on
  `127.0.0.1:47619`, base `/relay/openai`. It drops the caller's `Authorization` and `chatgpt-account-id`, reads the
  desktop's own Codex login (`~/.codex/auth.json`, read-only, never renewed) per call, attaches its access token and
  account ID, forwards to `https://chatgpt.com`, and refuses every WebSocket upgrade with 404. `--plain` serves plain
  HTTP instead of HTTPS.
- Probe certificate (HTTPS runs): a private CA with `nameConstraints` (only `IP:127.0.0.1`, `DNS:localhost`),
  `pathlen:0`, and a leaf for `IP:127.0.0.1` ([`../probes/ca.cnf`](../probes/ca.cnf),
  [`../probes/leaf.cnf`](../probes/leaf.cnf)); created in `/tmp`, valid 2 days, deleted after the probes.
- Codex: a throwaway `CODEX_HOME` holding only a placeholder ChatGPT login (`access_token` and `refresh_token`
  placeholders, an unsigned `id_token`, `last_refresh` now), `OPENAI_API_KEY`/`CODEX_API_KEY` unset,
  `CODEX_CA_CERTIFICATE=<probe CA>` (Codex's own CA variable; no system trust change). Runner:
  [`../probes/run-codex-through-probe.sh`](../probes/run-codex-through-probe.sh) (desktop), the two `in-container-*.sh`
  scripts (server image, `--network host`, nothing mounted except the CA file).
- Prompt: `Reply with exactly: RELAY-HTTPS-OK` (or `RELAY-HTTP-OK`), `codex exec`, stdin closed.

## Results

| ID | Codex | Scheme | Model provider | Placeholder account ID | Result | Relay saw |
| --- | --- | --- | --- | --- | --- | --- |
| P19-01 (`run2`) | 0.173.0 desktop | HTTPS | built-in `openai` (`chatgpt_base_url` + `openai_base_url` on the relay) | the relay login's real ID | **Answered**, 11 s. 7 WebSocket attempts refused (5 retries, about 6.5 s), then HTTP fallback | `POST /backend-api/codex/responses` 200; account check: `workspace_backend_origin: NO_CONSTRAINT` |
| P19-02 (`run3`) | 0.173.0 desktop | HTTPS | custom `autobyteus_relay` (`requires_openai_auth=true`, `supports_websockets=false`, `wire_api="responses"`) | real ID | **Answered**, 5 s, no WebSocket attempt | `codex/responses` 200, `codex/models` 200 |
| P19-03 (`run4`) | 0.172.0 server image | HTTPS | custom | real ID | **Answered** | `codex/responses` 200 |
| P19-03c (control) | 0.172.0 server image | HTTPS | custom, **without** `CODEX_CA_CERTIFICATE` | real ID | **Refused**: TLS not trusted, no relay call, timeout | nothing |
| P19-04 (`run6`) | 0.173.0 desktop | HTTPS | custom | `acct-placeholder-0000` | **Answered**, 4 s | `codex/responses` 200 |
| P19-05 (`m1`, `m2`) | 0.173.0 desktop | **plain HTTP** | custom | placeholder / real | **Answered**, 6–7 s | `codex/responses` 200 |
| P19-06 (`m3`) | 0.173.0 desktop | **plain HTTP** | built-in `openai` | real ID | **Failed** after 25 s: 16 account checks, no model call (reproduces 581 IMP-12) | account check only |
| P19-07 (`c2`) | 0.172.0 server image | **plain HTTP** | custom | placeholder | **Answered**, 7 s | `codex/responses` 200 |

Every relayed call the runs made: `wham/accounts/check`, `wham/settings/user`, `codex/models`, `codex/responses`,
`codex/analytics-events/events`, `ps/plugins/*`, `ps/mcp` (the last arrives without any credential header).

## Why (Codex source, `openai/codex` @ a3bca8a1b5, 2026-12-02; read)

- The HTTPS rule is workspace routing's: `parse_backend_url` in
  `codex-rs/app-server/src/request_processors/account_processor/workspace_routing.rs` refuses a non-`https` origin
  ("workspace backend must use an HTTPS origin without credentials"); with `NO_CONSTRAINT` the origin is
  `chatgpt_base_url`'s.
- Workspace routing applies only to the built-in OpenAI provider: `route_responses_api_provider` in
  `codex-rs/model-provider/src/provider.rs` runs it only when `supports_codex_backend_routes()`, which requires
  `is_openai()` (`name == "OpenAI"`). A custom provider skips it, so neither the HTTPS rule nor the account-ID
  match ("selected workspace missing from routing discovery") applies.
- `requires_openai_auth` is a documented provider field: "Does this provider require an OpenAI API key or ChatGPT
  login token?" (`codex-rs/model-provider-info/src/lib.rs`). With it, a custom provider sends the ChatGPT login's
  bearer and account header to its own `base_url`.
- Custom providers default to `remote_compaction: Unsupported` (`capabilities.rs`); the provider's `capabilities`
  table can override it (not measured).
- `CODEX_CA_CERTIFICATE` (then `SSL_CERT_FILE`) adds a PEM bundle to Codex's native roots for every Codex HTTP and
  WebSocket client (`codex-rs/http-client/src/custom_ca.rs`); measured in P19-03 and its control.
