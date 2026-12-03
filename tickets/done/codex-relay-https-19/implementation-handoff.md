# Implementation Handoff: autobyteus-19 — Codex on a relay node's ChatGPT login

Ticket folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19/tickets/in-progress/codex-relay-https-19/`
Branch `feature/codex-relay-https-19`. Implementation commit `ccc09d2282` (on SR-004 `44170f7e25`); evidence and these documents in the commit after it. IR-002 (DR-001 Local Fix) is the commit after delivery's `b998eabb22`, on the merge `bc23191b1a` of origin/personal @ `8e1609ec00`. Nothing is pushed.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High); ARCH-REV-001 `Pass`, routed to `/implementation_engineer`
- Requirements doc: [requirements-doc.md](requirements-doc.md) (SR-002, approved by the user)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md) (SR-001..SR-004)
- Design spec: [design-spec.md](design-spec.md) (SR-003, with SR-004's corrections to N-1/N-3 statements)
- Supplemental task artifacts: [evidence/P19-probe-summary.md](evidence/P19-probe-summary.md), `evidence/P19-*`, `probes/`
- Design review report: [design-review-report.md](design-review-report.md)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report: [release-deployment-report.md](release-deployment-report.md), DR-001 `Blocked`, Local Fix ([delivery-revision-record.md](delivery-revision-record.md))

## Current Implementation Summary

- Implementation cycle: `Local Fix` (DR-001)
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-002` (on IR-001)
- Related solution revision IDs: SR-002, SR-003, SR-004
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review / API/E2E / delivery revision IDs: CRR-001 `Pass` on IR-001 (`ccc09d2282`), no findings ([code-review-report.md](code-review-report.md)); routed by the reviewer to `/api_e2e_engineer`. API/E2E: round 1 `Pass` (API-REV-001). Delivery: DR-001 `Blocked` (Local Fix)
- Triggering finding IDs: DR-001 (the base refresh broke the gated Docker suite's test-runtime calls: TS2353 at line 200, TS2554 at line 373). IR-001's non-blocking N-1..N-5 handled below

IR-002 (DR-001): `tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts` follows autobyteus-623's test-runtime API. The `DATABASE_URL` constant and the `databaseUrlOverride` option are gone (the relay node's database is now `<RUNTIME_ROOT>/db/test.db`), and cleanup calls `removeOwnedTestRuntime(relay.runtimeRoot)`. The header now says the database is inside the relay node's data root. The suite has no other dependence on the retired location settings. It never sets `DB_TYPE` or `AUTOBYTEUS_LOG_DIR`, and reads no DB or log path. It reads the relay output through `relay.output()` and its activity under `RUNTIME_ROOT/provider-relays/`. Its C2 line in `RUNTIME_ROOT/.env` survives restarts, because `materializeTestRuntime` keeps lines that are neither fixed nor retired. `RUNTIME_ROOT` is under `tests/.tmp`, so the new account-data-folder check accepts it. No product source changed.

Codex is a login-token runtime again. On a relayed node listing `codex_app_server` in C1, the Codex app-server launches as the custom provider `autobyteus_relay` on the ChatGPT login (`requires_openai_auth=true`, `supports_websockets=false`, `wire_api="responses"`, `capabilities={remote_compaction="v2"}`), `base_url=<relay>/backend-api/codex`, `chatgpt_base_url=<relay>/backend-api/`, `features.apps=false`, `features.plugins=false`, against the existing plain-HTTP loopback relay, with `CODEX_HOME=<app-data-dir>/codex-relay-home` holding a placeholder `auth.json`. The relay node attaches its own Codex login (access token as Bearer, account as `chatgpt-account-id`) on the `openai` login-token route to `https://chatgpt.com`, or refuses. The sandbox offer lists Codex when available. No TLS, certificate, listener, route or persisted state was added.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: design-spec § Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: IR-002 changes one gated test file (3 lines, no product source), so the classification stands. IR-001: 10 source files changed in the two named areas (+133/−32 in `src`), all inside existing owners; the credential-lending contract and C1 values change as designed. Escalation triggers checked: Codex behaved as in P19 on both versions (IMP-05..07); no new listener, certificate, route or persisted state; API-key, Claude and Grok paths unchanged (their tests pass, IMP-02/03/08)
- Selected route: `Code Review` (`/code_reviewer`), for the test-code fix; then API/E2E's gated suite rerun
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | `codex_app_server` accepted in C1; unknown names still stop startup | `provider-relay-settings.ts` `LOGIN_TOKEN_RUNTIME_KINDS`; `parseRelayedNodeSettings` unchanged; `routeFor` via `isLoginTokenRuntimeKind` | AC-008: IMP-02 (C1 tests); `routeFor("codex_app_server")` → `loginToken` when listed (provider-relays.test) |
| BEH-002 | Codex on the relayed node answers on the relay node's ChatGPT login; no credential, no account setting | `codex-app-server-launch-config.ts` `resolveCodexAppServerLaunch` `loginToken` branch + `writePlaceholderCodexLogin` → local relay `/relay/openai/backend-api/…` → `ProviderRelayPeerForwarder` → relay node | AC-001 (relay side), AC-002, AC-009: IMP-05 on Codex 0.173 and 0.172 (answer, shell tool, compaction, turn after compaction; relay node activity all `openai`/`loginToken`/200; placeholder holds no real token; no OpenAI keys in env); launch shape IMP-02 |
| BEH-003 | Relay node attaches its own Codex login read per call, never written or renewed; refusals with Codex texts | `provider-relays.ts` `openai` login-token route (`codexLogin`, `chatgpt.com`, `codex/.+` GET/POST, `wham/.+` GET; attach Bearer + `chatgpt-account-id`); `relay-login-token-reader.ts` `readCodexLogin`; `provider-relay-peer-handler.ts` `credentialOf` | AC-003: IMP-03 (two-node: C2 off, missing, expired texts; nothing upstream) and IMP-06 (real Codex shows the text); AC-004: IMP-02 (content + mtime unchanged) and IMP-05 (`relayNodeLoginUnchanged: true`) |
| BEH-004 | Sandbox offered Codex with C2 on and a Codex login found | `relay-offer.ts` (`LOGIN_TOKEN_RELAY.codex_app_server = "openai"`, `codexLogin` in `configured`) | AC-007: IMP-02 offer tests (found+on listed; off, missing, expired not) |
| BEH-005 | Everything else unchanged | API-key Codex branch untouched (args identical, default home); unrelayed launch untouched; Claude/Grok/API-key routes untouched | AC-005 (unit part), AC-006: IMP-02 launch tests; whole suite IMP-08. AC-005 live (Claude, Gemini on the pair) left to API/E2E |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Review Notes N-1..N-5 (choices)

- **N-1 (refusal when every path is refused): observed, no escalation.** With C2 off and with the login missing, real Codex app-server (0.173 and 0.172) still initializes, `model/list` answers (Codex's own model list), `thread/start` succeeds, and the turn fails with the relay text: `unexpected status 403 Forbidden: The relay node is not signed in to Codex: sign in to Codex on the relay node., url: http://127.0.0.1:<port>/relay/openai/backend-api/codex/responses` after five `Reconnecting... n/5` retries (about 7 s). C2 off shows `…The relay node's login-token setting is off…`. Evidence IMP-06. The expired case takes the same handler path (texts in IMP-03).
- **N-2 (login without `account_id`): read as `missing`.** `readCodexLogin` returns `found` only with both `access_token` and `account_id`, so the owner gets "not signed in to Codex" instead of the relayed placeholder account reaching `chatgpt.com`. The route's `attach` keeps a typed `accountId ? … : {}` because `RelayCredential.accountId` is nullable for the other sources; for `codexLogin` it is never null. The caller's header is never dropped: the route sets `chatgpt-account-id` over it (forwarder sets route headers last).
- **N-3 (unknown `-c` keys): relied on the live proof.** Both Codex 0.172 and 0.173 start with `capabilities.remote_compaction` and `features.apps/plugins` (IMP-05). The features take effect: with them, the relayed node's local relay saw no `ps/*` call (`relayedNodeLocalCalls` in IMP-05); in the control without them (IMP-07) Codex sent `GET /backend-api/ps/plugins/installed` ×3 and `GET /backend-api/ps/plugins/suggested/codex` ×6, refused locally `PATH_NOT_ALLOWED`, run still answered. Whether compaction ran remotely (v2) or locally was not distinguished: both use `codex/responses`; the forced compaction completed (`contextCompaction` item) and the next turn recalled the earlier shell output.
- **N-4 (placeholder write): temporary file then rename.** `auth.json.<pid>.tmp` written with mode 0600, then `renameSync` over `auth.json`; the folder is created 0700. Launches are synchronous within one process.
- **N-5 (`accountId` in redaction `secrets`): yes, as 581.** The handler adds the account to `secrets`, so it is redacted from reply headers (IMP-03 asserts an echoed account header is redacted). Bodies are not redacted (the route keeps `redactsTextBodies: false`): `wham/accounts/check` returns the account list to the relayed Codex, which is what it asks for. Logs and activity lines carry no account (QR-003).

## Key Files Or Areas

- `autobyteus-server-ts/src/credential-proxy/provider-relays/provider-relay-settings.ts`: C1 runtime list
- `autobyteus-server-ts/src/credential-proxy/provider-relays/provider-relay-access.ts`: `RelayedRuntimeKind` type
- `autobyteus-server-ts/src/credential-proxy/provider-relays/provider-relays.ts`: `RelayCredential.accountId`, `codexLogin`, `openai` login-token route
- `autobyteus-server-ts/src/credential-proxy/provider-relays/provider-relay-proxy-routes.ts`: `accountId: null` (type follow-through)
- `autobyteus-server-ts/src/credential-proxy/provider-relay-peer/relay-login-token-reader.ts`: `readCodexLogin`, `jwtExpiryMs`
- `autobyteus-server-ts/src/credential-proxy/provider-relay-peer/provider-relay-peer-handler.ts`: Codex source, texts, secrets
- `autobyteus-server-ts/src/credential-proxy/provider-relay-peer/relay-offer.ts`, `credential-proxy-host.ts`: Codex in the offer; `logins` type
- `autobyteus-server-ts/src/runtime-management/codex/client/codex-app-server-launch-config.ts`: `loginToken` launch, placeholder login
- `autobyteus-server-ts/src/services/server-settings-service.ts`, `autobyteus-web/localization/messages/{en,zh-CN}/serverSettingDescriptions.ts`: descriptions
- Docs: `autobyteus-server-ts/docs/modules/credential_proxy.md` (relay table row, module list, C1 row, launch row, refusal list, Login tokens paragraph incl. the thread-history note), `GLOSSARY.md` (Login token), `autobyteus-server-ts/docs/modules/codex_integration.md` (one sentence: on a relayed node Codex runs through the relay; its "no synthetic account root" statement is about the unrelayed node)
- Tests: `tests/unit/credential-proxy/{provider-relays,relay-login-token-reader,relayed-launch-shapes}.test.ts`, `tests/integration/credential-proxy/provider-relay-peer.integration.test.ts`

## Important Assumptions

- The relay node's login file shape is Codex's (`tokens.access_token`, `tokens.account_id`), as on this machine (investigation notes).
- `account/read` on the relayed Codex fails ("selected workspace missing from routing discovery", IMP-05): expected with the placeholder account, and harmless because on a relayed node sign-in comes from C1 alone (`AgentRuntimeSignInReader.relayedReading`; the Codex strategy's `account/read` is never asked there). `account/rateLimits/read` (the runtimes report's usage limits) succeeds through the relay and reports the relay node's ChatGPT limits (IMP-05, `wham/usage` 200); refused cases surface the refusal text in that read's error.

## Known Risks

- R-1 Codex changes; checked live on 0.172 and 0.173 only.
- R-2 relay node login expiry after about ten days without use; refused with the Codex text.
- Remote vs local compaction not distinguished (see N-3).
- The node pass sits in the placeholder `auth.json` (0600, folder 0700), readable by the relayed node's agents running as the same user, as it is in the process arguments in API-key mode.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: each change extends the owner the design names; no new file, interface or lookup.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (DEC-115/IMP-12 statements and test expectations replaced; the handler's `runtime` variable for the Grok-only text removed; grep for `DEC-115|DEC-116|IMP-12` in server `src`, tests, docs, web localization and `GLOSSARY.md` finds none)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (`RelayCredential.accountId` is the one nullable field the design names)
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`. Not restored from 581, as instructed: the built-in-provider launch, the account ID setting, the `ps/*` rule, `dropFromCaller`.
- Changed source files within size guardrails: `Yes` (largest `server-settings-service.ts` 469 effective lines, +2/−2; largest delta `codex-app-server-launch-config.ts` +56/−4, 121 lines)
- Notes: the `openai` row of the docs' relay table now reads true for "three relays with a login-token route".

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (design-spec § Persisted Data / State Transition Decision)
- Implementation follows the approved decision: `Yes`. The placeholder home is regenerated at each `loginToken` launch; API-key mode keeps the default Codex home; the relay node's login file is only read.
- Deviation: `None`

## Environment Or Dependency Notes

- The worktree had no `node_modules`: ran `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts prebuild`, `pnpm -C autobyteus-web exec nuxt prepare`, `pnpm -C autobyteus-server-ts test:integration:prepare` on Node 22.23.2 (pnpm 10.28.2 through corepack; this shell has no global `pnpm`).
- Live checks read this machine's Codex login (`~/.codex/auth.json`, read only; unchanged by content hash and mtime) and call `chatgpt.com`, under DEC-006 (a)'s consent for the test-owned proof. Codex 0.172 is the image `autobyteus/autobyteus-server:beta`'s own vendor folder, copied out and run on the host (the bare binary without its helpers fails shell tools: "host executable is missing"; with the vendor folder it passes).

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | ccc09d2282 | Linux, Node 22.23.2 | all server `src` and tests | all | Pass | `evidence/IMP-01-server-typecheck.log` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`, `[typecheck] PASS` |
| IMP-02 | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/credential-proxy tests/unit/sandboxes --no-watch` | ccc09d2282 | same | C1 parse, relay access, relay table, reader, launch shapes (both kinds, unrelayed), offer, sandbox manager | AC-004, AC-005 (unit), AC-006, AC-007, AC-008, AC-009 (shape) | Pass | `evidence/IMP-02-unit-credential-proxy.log` | `Tests  81 passed (81)`; tests named "login token: a custom provider on the ChatGPT login…", "…placeholder login holds the node pass…", "offers Codex only with the switch on…", "reads Codex's access token and account…" |
| IMP-03 | `pnpm -C autobyteus-server-ts exec vitest run tests/integration/credential-proxy --no-watch` (after `test:integration:prepare`) | ccc09d2282 | same | two-node relay: real gate, peer client, handler, forwarder, fake provider | AC-003, BEH-003, QR-003, N-5 | Pass | `evidence/IMP-03-integration-credential-proxy.log` | `Tests  56 passed (56)`; "Codex ChatGPT login: the relay node's access token and account over the caller's placeholder…", "refuses Codex's login-token calls with the switch off, no login, or an expired login…" |
| IMP-04 | `pnpm -C autobyteus-web exec vitest run tests/integration/server-setting-descriptions-catalog.integration.test.ts --no-watch` | ccc09d2282 | same | server descriptions vs en/zh-CN catalogs | AC-010 (descriptions) | Pass | `evidence/IMP-04-web-setting-descriptions.log` | `Tests  2 passed (2)` |
| IMP-05 | live driver (`evidence/IMP-05-live-driver.integration.test.ts.txt`), mode `answer`, Codex 0.173.0 and 0.172.0 | source = ccc09d2282 | Linux; real Codex app-server; real chatgpt.com; product relays in process | `resolveCodexAppServerLaunch`, local relay route, peer forwarder/client, gate, handler, `readCodexLogin`, forwarder | AC-001 (relay side), AC-002, AC-004, AC-009, REQ-002, N-3 | Pass | `evidence/IMP-05-live-answer-codex-0.173.log`, `evidence/IMP-05-live-answer-codex-0.172.log` | turns `RELAY19-OK`, `relay19-shell` (command exit 0), compaction `itemTypes: ["contextCompaction"]`, turn-3 `relay19-shell`; activity only `openai`/`loginToken` with `status: 200` incl. `POST /backend-api/codex/responses`; `placeholderHasRealToken: false`; `relayedEnvHasOpenAiKeys: []`; `relayNodeLoginUnchanged: true`; no `ps/` in `relayedNodeLocalCalls` |
| IMP-06 | same driver, modes `c2-off` (0.173) and `login-missing` (0.173, 0.172) | source = ccc09d2282 | same | refusal path with every call refused | AC-003, N-1 | Pass | `evidence/IMP-06-live-refused-c2-off-codex-0.173.log`, `evidence/IMP-06-live-refused-login-missing-codex-0.173.log`, `evidence/IMP-06-live-refused-login-missing-codex-0.172.log` | `turnError`: `unexpected status 403 Forbidden: The relay node is not signed in to Codex: sign in to Codex on the relay node., url: …/codex/responses`; `thread/start` ok; no 200 in activity |
| IMP-07 | same driver, `answer` with `TEST_IE19_KEEP_APPS=1` (control) | source = ccc09d2282 | same | effect of `features.apps/plugins=false` | N-3, D-4 | Pass (control shows the difference) | `evidence/IMP-07-live-control-apps-plugins-on-codex-0.173.log` | `GET /backend-api/ps/plugins/installed PATH_NOT_ALLOWED` ×3, `GET /backend-api/ps/plugins/suggested/codex PATH_NOT_ALLOWED` ×6 |
| IMP-08 | `pnpm -C autobyteus-server-ts test:unit` | ccc09d2282 | same | whole server unit suite | REQ-006 | Pass | `evidence/IMP-08-server-unit-full.log` | `Test Files  1143 passed \| 5 skipped (1148)`, `Tests  9536 passed \| 10 skipped (9546)` |
| IMP-09 | `pnpm -C autobyteus-server-ts typecheck` | IR-002 on `b998eabb22` (merge `bc23191b1a`) | Linux, Node 22.23.2 | all server `src` and tests on the merged base, incl. the fixed Docker suite | DR-001 | Pass | `evidence/IMP-09-server-typecheck-dr001.log` | `production errors: 0; test-file errors: 965 in 296 files (baseline 965 in 296 files)`, `[typecheck] PASS`; no `codex-login-token-relay-docker` line (DEL-01 had 967 in 297) |
| IMP-10 | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture` (API-13) | same | same | architecture rules that read the suite | DR-001 | Pass | `evidence/IMP-10-architecture-tests-dr001.log` | `Test Files  14 passed (14)`, `Tests  73 passed (73)` |

- Base merged this round (rerun plan; delivery's plan in [release-deployment-report.md](release-deployment-report.md)):
  - Merged commit `bc23191b1a` (origin/personal @ `8e1609ec00`). Validated before it: `7b65045185` (code `ccc09d2282`; `3f31c4c3be` adds only `tickets/**`).
  - Where the sides meet: the incoming test-runtime bootstrap (`test-support/live-e2e/test-runtime-bootstrap.{mjs,d.mts}`) and `app-config.ts` (retired `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`), which this ticket's gated Docker suite calls. This fix touches only that suite.
  - Rerun here: the server typecheck (IMP-09) and API-13 (IMP-10).
  - Still to run: the gated suite CRD-01..06 on the merged state, by API/E2E after the test-code review.
  - What stands: IMP-01..08 for the product code, which the fix did not touch. Delivery's merged-state results also stand: web typecheck, contract dist, own unit and integration, and the incoming e2e checks (DEL-02..07).

- Not run, and why:
  - Step 5's DEC-006 pair with a test Docker node from a locally built image of the branch: AC-001's container side (no Codex credential in the container), AC-005 live (Claude login token and Gemini on the same pair), AC-002 inside the container. Building and running that pair is API/E2E environment bring-up, which my role leaves to `api_e2e_engineer`; the architecture reviewer's message asked for steps 1–5, so this is a recorded conflict with my skill's boundary. IMP-05..07 already ran the same product relay path with real Codex (both versions) and the real login in one process; the driver can be reused.
  - Full server `test:integration` and web typecheck: not run (only the credential-proxy integration folder and the web parity test, which cover the changed code).

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: no UI change; only setting description strings, checked by IMP-04.

## Downstream Coverage Hints / Suggested Scenarios

- DEC-006 (a) pair: relay node from this branch with C2 on, reading the desktop's Codex login; relayed Docker node from a locally built image with `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES=claude_agent_sdk,codex_app_server` and `AUTOBYTEUS_PROVIDER_RELAYS=gemini` (no `openai`). Check inside the container: `codex-relay-home/auth.json` holds no real token, no `OPENAI_API_KEY`/`CODEX_API_KEY`; relay node activity `openai`/`loginToken` 200.
- A Codex agent run through the product (not only the app-server driver): multi-turn, shell tool, a long conversation or forced compaction.
- C2 turned off on the relay node while the relayed node runs: the run shows the `RELAY_LOGIN_TOKENS_OFF` text (IMP-06 shape).
- Agent Runtimes page on the relayed node: Codex signed in (from C1); usage limits shown from the relay node's plan.
- Regression: Codex on the API key (relayed `openai` listed, Codex not listed for the login token) keeps its default home and `/v1` provider.

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-001 (container side), AC-002 (in the product run on the relayed node), AC-005 live, and the end-to-end product run above.
