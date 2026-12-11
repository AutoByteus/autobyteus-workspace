# Investigation Notes — autobyteus-779

## Investigation Meta

- Package identifier: `autobyteus-779-vault-extension-analysis`
- Request / ticket: autobyteus-779, "Should the secret vault be an extension (a vault service the user can install,
  which tests can reach with one URL)? Investigate first, no code" (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-extension-analysis`
- Repository mode: `Git`
- Task worktree / branch: the path above, branch `codex/autobyteus-779-vault-extension-analysis` (local, not pushed)
- Resolved base remote / branch / revision: `origin/personal` `f527ea0a18787db8846d74e06645336b7b282f02` (fetched 2026-12-11)
- Finalization target remote / branch: `origin/personal`, only if the founder wants the analysis kept; nothing to merge otherwise
- Bootstrap result: worktree created from the fetched base; no build, no install
- Bootstrap blocker: none
- Current solution revision ID: `SR-001`
- Authorities read (2026-12-11): `references/requirements-engineering.md`, `references/ticket-scope.md`,
  `references/finding-the-cause.md`, `references/handoff.md`, `references/project-documents.md`; project
  `AGENTS.md`, `TESTING.md` (Test vault, Gates, Docker server nodes, Computers), module docs
  `secret_management.md`, `extensions.md`, `credential_proxy.md` (Provider Relays); global founder rules; my lessons.
  `design-principles.md` not read: no architecture design phase (investigation-only ticket).
- Investigation status: complete for the questions asked; one founder question open (Q-1)

## Initial Request And Clarifications

- Original request: the founder (2026-12-11, spoken) asks whether the private vault, "just a table in the
  production", should be an extension every user installs by default, or a separate service extension that tests
  can reach with one URL, because "sometimes I still have to configure the testing vault every time". He wants an
  honest analysis, not a build.
- Clarifications received: none yet.
- Constraints: investigation only; real keys only through test vault rules; never read keys from `.env` or the
  environment; no release.
- Initial ambiguity: why the test vault had to be configured repeatedly (the PM did not know). Resolved below (F-01).

## Source Log

| # | Source / command | How established | Finding |
| --- | --- | --- | --- |
| S-01 | `autobyteus-server-ts/docs/modules/secret_management.md` | Read | One local vault in the application SQLite DB (`secret_entries`, `secret_encryption_metadata`), root key `<db>.secret.key`; "not a selectable backend"; test vault is the one exception |
| S-02 | `autobyteus-server-ts/src/server-runtime.ts` L110–263 | Read | Order: DB migrations (L110) → vault source select (L122) → vault init (L163) → app-data migrations (L174) → listen (L240–242) → extensions start in background after listen (L262–263, "an extension never blocks or fails startup") |
| S-03 | `autobyteus-server-ts/docs/modules/extensions.md` | Read | "A node works fully with no extension installed"; packages only from the signed catalog on GitHub; server part runs **inside the node's process**; actions callable by `POST /rest/extensions/:id/actions/:action` with the owner credential; **Remove deletes `<id>/` including `data/`**; contract parts 1–5 frozen |
| S-04 | `TESTING.md` §Test vault, §Docker server nodes, §Computers | Read | One standing vault per machine; read-only for servers; worktrees, isolated instances, `test:e2e:real` all point at it; computers' relayed calls spend the host's test-vault keys |
| S-05 | `ls -la ~/.autobyteus-test ~/.autobyteus-test/vault ~/.autobyteus-test/secrets` (names, sizes, dates only) | Measured | Root key file 2026-10-20 (never changed); `test-vault.db` last written 2026-11-09 15:46; `secrets/` holds `github-mcp-test.env` (10-26) and `github-integration-test.env` (10-30). Contents not read |
| S-06 | `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault ELECTRON_RUN_AS_NODE=1 /Applications/AutoByteus.app/Contents/MacOS/AutoByteus …/server/dist/secret-management/cli/test-vault-cli.js status` | Measured (value-free) | READY; 10 CONFIGURED (anthropic, deepseek, glm, google ai-studio, vertex-express, grok, kimi, openai, serpapi, test.github.token); 7 MISSING (anthropic login-token, lmstudio, minimax, mistral, qwen, serper, vertex-ai search) |
| S-07 | `pnpm --silent test-vault status` in the main checkout (behind origin by 82) | Reproduced | Fails before running: the script builds `autobyteus-server-ts` first and `tsc` cannot find `bonjour-service`, `undici` (stale `node_modules`). Same failure recorded 2026-11-09 (Agent Package Creator) and 2026-11-12 (484 report) |
| S-08 | Memory: SD run `solution_designer_438a…` 2026-10-30 L10780–10880; PM journal 000006 L1124–1200 | Read | Founder's words on 330: shared test vault is for all worktrees; "I want to update the API key now … very inconvenient"; OpenAI key had no credits; temp file + `setup --replace` |
| S-09 | Memory: API/E2E `…964b…` 2026-10-25 L2736 | Read | Anthropic test key out of credits blocked 273's validation; founder asked to top up or replace |
| S-10 | Memory: Agent Package Creator `…d382…` 2026-11-09 L2925–2995 | Read | Vertex Express key replaced: file `~/secrets/test-keys.env`, `pnpm install` needed because the build failed, then `setup --replace` |
| S-11 | Memory: SD `…bdf0…` 2026-11-26 L7990–8025 | Read | Founder asked for a Claude login token for the test vault; S-06 shows it still MISSING |
| S-12 | Memory: SD `…bdf0…` 2026-11-12 L2064–2100 (autobyteus-484 result) | Read (their probes measured) | A fresh server container reads the test vault through a read-only bind mount; native, Claude api-key and Codex (after `codex login --with-api-key`) work; Linux hosts need a copy (uid) |
| S-13 | `tickets/done/secure-centralized-secret-provisioning/threat-model-and-option-analysis.md` L189–198 | Read | July 2026 option matrix: "Separate local Store DB + config/backend/access mode — Reject; duplicates lifecycle and caused coupling"; "Cloud/KMS/enterprise backend — out of scope"; "OS keychain only — defer" |
| S-14 | `credential_proxy.md` §Provider Relays | Read | A relayed node (`AUTOBYTEUS_PROVIDER_RELAY_PEER`, a paired peer) sends model calls to the relay node, which attaches the key; "no runtime ever receives one" |
| S-15 | `.github/workflows/*` grep for `secrets.*`, `TEST_VAULT`, `RUN_LIVE` | Measured | Only release secrets (signing, store, npm, Docker Hub); no live provider test runs in CI |
| S-16 | `autobyteus-android/README.md` L13–34, `autobyteus-ios/README.md` L3, L17 | Read | Phone keeps only its node credential (WebView localStorage); no provider keys |
| S-17 | Memory: PM 2026-11-06 (autobyteus-392 comment), PM 2026-10-26 (autobyteus-310 created) | Read | 392: founder removed the keys from the data-dir `.env`, made it low priority. 310: root key file readable by a same-user agent shell; direction Keychain / separate OS user |
| S-18 | `uptime` 2026-12-11 05:34 | Measured | Load 78 on 10 cores: no build or test was run (TESTING.md Machine load) |
| S-19 | `autobyteus-server-ts/src/secret-management/secret-vault-source.ts` (whole) | Read | One decider `selectSecretVaultSource`; test variant `{kind, directory}`; callers `server-runtime.ts` L122–126, `standalone-data-dir.ts` L48–52, `test-support/test-vault/live-server-vault.ts` |
| S-20 | `secret-vault-runtime.ts` L33–40 | Read | Test source always opened through `openReadOnlyTestVault`; announces "(read-only)" |
| S-21 | `test-vault/read-only-test-vault.ts`; autobyteus-ts `secrets/vault/open-test-vault.ts` | Read | Verified open (location policy, `ReadOnlySecretVaultStore`, verification) returns root key + metadata; the server wraps it in `SecretManagementService` |
| S-22 | autobyteus-ts `secret-vault-sqlite-schema.ts` L40–44; migration `20260726090000_add_secret_vault`; `persistence/secret-entry-repository.ts` | Read | Reader: `readOnly` + `query_only` + `busy_timeout=1000`. `secret_entries(secret_id PK, nonce BLOB len 12, ciphertext BLOB, authentication_tag BLOB len 16)`; the app repository upserts these 4 columns |
| S-23 | `catalog/provider-credential-catalog.ts` L57–62, L123–127; `local-environment-secret-import-service.ts` L120 | Read | `isKnownSecretId` = fixed provider/search/login-token/test-only IDs + custom OpenAI-compatible pattern; the file import accepts exactly these |
| S-24 | `services/secret-management-service.ts` L59, L74, L83, L147 | Read | Save → `store.saveEntry`; remove → `store.removeEntry`; batch used by the importer. Settings callers of `saveForConsumer`: llm-provider, gemini config, search, MCP (`mcp.<uuid>`), app config (`app-config.<uuid>`), integration (`integration.github.token`). No web handling of `SECRET_VAULT_READ_ONLY` |
| S-25 | `autobyteus-web/scripts/electron-launch/launchEnvironment.mjs` L26–45; `electron/server/serverRuntimeEnv.ts` L39–49, L86; `isolatedBaselineEnv.json` L54 | Read | Selector forwarded by name from one JSON; the test update feed is set only from an explicit launch option |
| S-26 | `scripts/electron-launch/appExecutable.mjs` L17–27; `build/scripts/isolatedLaunchMarker.ts` L11 | Read | Builds ship `isolated-launch.json` with contract 1; the launcher requires ≥ 1 |
| S-27 | `scripts/isolated-app/cli.mjs` L9–20, L45–99; `instanceLifecycle.mjs` L79, L226–251, L320, L413; `instanceRegistry.mjs` | Read | `restart` replays the stored record (`testUpdateFeedUrl`); the registry stores records without field validation |
| S-28 | `autobyteus-server-ts/tests/setup/test-environment-isolation.ts` L121–122, L135; `test-support/live-e2e/test-runtime-bootstrap.mjs` L256–266 | Read | `AUTOBYTEUS_TEST_*` survives as a test knob in e2e folders; other `AUTOBYTEUS_*` removed; built test servers get explicit env only |
| S-29 | `autobyteus-server-ts/src/config/app-config.ts` L457–459, L466–472 | Read | `get` = `process.env` then the data folder `.env`; generic `set` writes that `.env` |
| S-30 | `test-support/test-vault/live-provider-test.ts` L43–48; autobyteus-ts `provider-secret-id.ts` L24–25, L42–55; `tests/unit/secret-management/test-vault-policy.test.ts` L45–49 | Read | Refusal reason `provider refused X: kind`; Gemini maps to two IDs by slot; other providers to one |
| S-31 | root `package.json` L8; `provisioning/writable-vault-target.ts` L1–6; no `tsx` in the workspace | Read | `pnpm test-vault` builds the server first; `setup` needs Prisma + migrations, so a no-build path would mean running another version's CLI |
| S-32 | `llm-provider-service.ts` L164–171, L184–196, L199–212, L248–254 (via ARCH-REV-001 AR-002) | Read | Built-in keys have no clear action; `removeEntry` is reached only by custom-provider delete and save rollbacks |
| S-33 | `grep login-token|loginToken|setup-token` in `autobyteus-web` (2026-12-11) | Measured | No Settings screen writes `provider.anthropic.login-token`; only the import alias `CLAUDE_CODE_OAUTH_TOKEN` does. No screen writes `test.github.token` |
| S-34 | IR-001 DI-001: `app.ts` runs `AppConfig.initialize` before server-runtime; `app-config.ts` L220–223 `dotenv.config` copies unset `.env` names into `process.env`; `ServerSettingsService.updateSetting` L411–440 accepts the name; probe [evidence/implementation/DI-001-probe.log](evidence/implementation/DI-001-probe.log) | Measured (by implementation) | A data-folder `.env` line makes `process.env.AUTOBYTEUS_EDIT_TEST_VAULT=true`; S-29's premise was wrong. Precedent fix: `node-access/launch-credential-intake.ts` (first import of `app.ts`) |
| P-1 | [prototype/editable-test-vault-write.mjs](prototype/editable-test-vault-write.mjs) → [log](prototype/editable-test-vault-write.log), Node 22.23.1, synthetic DB from the real migration DDL in a temp folder (deleted by the script) | Measured | A separate reader process (readOnly + query_only, connection held open) saw a replace and an insert made through a read-write connection; its own write failed "attempt to write a readonly database"; no lock-up; no journal left behind |

Out-of-scope Task reads (310, 330, 392, 566, 37) are refused for this Task (`TASK_READ_OUT_OF_SCOPE`); their content
was taken from memory search and the merged docs.

## Findings

- **F-01 Why the founder reconfigured the test vault (cause).** Every repeated configuration was a change of the
  vault's *content*: a key out of credits or invalid (10-25 Anthropic, 10-30 OpenAI, 11-09 Vertex Express), or a
  new kind of secret (10-26 and 10-30 GitHub tokens, 11-26 Claude login token). None was caused by a new machine,
  worktree, isolated instance, Docker node or root-key change (S-05, S-08–S-11). Established by: Read (journals) and
  Measured (file dates).
- **F-02 Each change costs more than it should.** The only writer is `pnpm test-vault setup --source <file>
  [--replace]` (S-04): the founder writes the key into a plain-text file, an agent runs the command, and the
  command first builds the server in a checkout, which fails when the checkout is stale (S-07). Established by:
  Reproduced (S-07), Read.
- **F-03 Location is already solved.** All worktrees, isolated instances and `test:e2e:real` read the same
  directory; test Docker nodes mount it read-only (S-12); computers relay to the host (S-04). CI has no live tests
  (S-15).
- **F-04 A vault extension conflicts with the extension model and start order.** The vault opens before app-data
  migrations and before listen; extensions start after listen, in the background, and must never block startup
  (S-02). Extensions are downloaded from a GitHub catalog (no first-start offline), run in-process as the same
  user (no isolation gain), expose actions over REST (a resolve action would be a credential-returning API, which
  the vault forbids, S-01), and Remove deletes their data (S-03).
- **F-05 A shared service was already weighed and rejected for the local product** (S-13), and the cross-node need
  it would serve is met by the provider relay without moving secrets (S-14).
- **F-06 Same-user threat (310).** In-process extension: unchanged. Service: the node's credential for the
  service lives on the same machine, so a same-user agent shell can use it; the risk moves, it does not shrink.
- **F-07 Phone, applications, Claude/Codex.** Phone holds no provider keys (S-16). Application configuration
  secrets are `app-config.<uuid>` entries in the same vault (S-01). Claude/Codex subscription logins live in their
  CLI homes, outside the vault; Claude `api-key` mode and the relay login token read the vault (S-01).

## Persisted Data And State Facts

- Affected stored subject (only if (b) were chosen): `secret_entries`, `secret_encryption_metadata`,
  `<db>.secret.key` in every install (desktop, Docker, standalone host).
- Readers/writers: `SecretManagementService`, `SecretVaultRepository`, importer, test-vault commands, credential
  proxy, MCP secret fields, application configuration secrets (S-01).
- Preservation: every configured secret must survive; no acceptable loss (a lost key cannot be recovered).
- The recommended smaller step changes no product data; it writes only the test vault, through the existing
  importer service.

## Open Questions

- **Q-1 (founder):** are the test vault's keys the same as the desktop node's? Only matters for the later idea of
  tests relaying to the desktop node; not needed for the recommendation.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. If the smaller step's Settings path (330) is built,
  it reuses the existing API-key Settings page; no new screen.

## Supplement Inventory

| Supplement | Purpose | Owner | Related IDs | Status | Approval applies |
| --- | --- | --- | --- | --- | --- |
| [analysis-report.md](analysis-report.md) | The plain-words answer, options table, the seven questions | Solution Designer | DEC-001, UC-001…UC-007 | Ready for the founder | Yes, DEC-001 |
| [handoff.md](handoff.md) | Result file for the PM | Solution Designer | — | Current | No |
| [design-spec.md](design-spec.md) | Architecture design (SR-009) | Solution Designer | UC-001…UC-005, REQ-003, REQ-004 | ARCH-REV-003 Pass (SR-009, launch intake) | Design: architecture review Pass |
| [prototype/](prototype/) | P-1 write-while-readers probe and log | Solution Designer | REQ-003 | Evidence, disposable | No |
