# autobyteus-847 — Stopped Handover (Solution Designer)

- Task: autobyteus-847, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, "Test-vault path for Lead Radar's real-Tavily release check (prerequisite of autobyteus-844's Lead Radar release)".
- Stopped: 2026-12-15, by `/project_task_manager` at the founder's request ("the 844 team will take it over").
- State when stopped: investigation done; the design direction is formed and one premise was prototyped. No ticket documents were written, no code was changed, nothing was committed, merged or published. No helper agents were started (no delegations). No real key was read, no private file or user vault was touched, and no Tavily or Codex credits were spent.

## Repositories And Cleanup

| Repository | Worktree (removed) | Branch (deleted, had no commits) | Base |
| --- | --- | --- | --- |
| AutoByteus superrepo | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-847-tavily-test-vault` | `codex/autobyteus-847-tavily-test-vault` | origin/personal @ `fffc6a9fa7` |
| Lead Radar | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-847-lead-radar` | `codex/autobyteus-847-vault-tavily-key` | origin/main @ `8296d1d` (= 844 branch head) |

Both worktrees were clean, with no changes beyond their base, when removed. The throwaway probe folder `/tmp/at847-probe.nRB0` was deleted: a placeholder source file, a throwaway vault and the probe script. The probe script is kept here as `vault-read-probe.ts`.

## Findings (all from the code at the bases above)

### AutoByteus: what "the Tavily ID in the test vault" needs

1. `autobyteus-server-ts/src/secret-management/catalog/provider-credential-catalog.ts`. Add `tavilyApiKey: secretId("test.tavily.api-key")` to `TEST_ONLY_SECRET_IDS` (l.20). It then enters `FIXED_SECRET_IDS` (l.60), so `isKnownSecretId` and `listFixedSecretIds` include it, and `pnpm test-vault status` lists it. `SEARCH_BINDINGS` has no Tavily entry and should not get one: the ID is test-only, and no consumer resolves it.
2. `autobyteus-server-ts/src/secret-management/provisioning/local-import-credential-alias-registry.ts`. Add `AUTOBYTEUS_TEST_TAVILY_API_KEY: TEST_ONLY_SECRET_IDS.tavilyApiKey` to `testVaultOnlyCredentialAliases` (l.38). `local-environment-source-reader.ts:111` then lets only `test-vault setup` take it; `secrets:import` keeps refusing it (`IMPORT_MAPPING_INVALID`).
3. Tests: copy the `test.github.token` cases in `autobyteus-server-ts/tests/unit/secret-management/node-access/provider-credential-catalog.test.ts` and `.../local-environment-source-reader.test.ts` for the Tavily ID and its alias.
4. Docs: add the ID and alias to the "Test-only secret IDs" bullet in `autobyteus-server-ts/docs/modules/secret_management.md` (Test Vault section, about l.400-460), and to `GLOSSARY.md` (l.383, beside `test.github.token`). TESTING.md needs no change: its Test vault section (l.688-740) describes test-only secrets generically and points to secret_management.md for the IDs.
5. Build note: `pnpm test-vault` runs `pnpm --filter autobyteus-server-ts build`. That build compiles the server only; the server `build` does not run `prepare:shared`. Items 1-2 are server code, so the founder's `pnpm test-vault setup --source <private-file>` shows the new ID once his checkout contains the commit. His private file then needs the line `AUTOBYTEUS_TEST_TAVILY_API_KEY=<key>`.

### Lead Radar: reading the key through the vault

- Current: `tests/e2e/live/live-full-run.ts:37-38` reads `LEAD_RADAR_TAVILY_KEY` from the environment for `real`. Line 57 picks the key, and l.87 sends it to the node's own vault (`PUT /applications/<id>/configuration`, `SET_SECRET tavilyApiKey`). The node (`tests/e2e/support/studio-node.ts`) starts with a clean environment and its own application vault, so it never sees `AUTOBYTEUS_TEST_VAULT`. The script must read the key itself and hand it on as it does now.
- Recommended shape:
  - `real` reads `test.tavily.api-key` from the test vault selected by `AUTOBYTEUS_TEST_VAULT` (a location, like `DATABASE_URL`, never a key).
  - It loads the AutoByteus vault reader from the AutoByteus build the script already requires, `AUTOBYTEUS_SERVER_DIR`, through `createRequire(<serverDir>/package.json).resolve("autobyteus-ts/secrets/vault/…")` and a dynamic `import()`. Lead Radar keeps no package dependency on AutoByteus, which `DESIGN.md` requires ("never depends on the AutoByteus source repository").
  - `LEAD_RADAR_TAVILY_KEY` is removed entirely, with no fallback to the environment.
  - Clear errors cover: no vault selected; no entry, telling the founder to run `pnpm test-vault setup`; and an AutoByteus build too old to have the reader.
- Recommended AutoByteus addition: one public entry in `autobyteus-ts/src/secrets/vault/open-test-vault.ts`, `readTestVaultSecret(directory, id): Promise<SecretValue>`. It opens the vault read-only, reads one entry and closes the vault.
  - `test-support/test-vault/live-test-secret.ts` (`readLiveTestSecret`) delegates to it and keeps only its skip/strict policy.
  - This gives the open → read → close sequence one owner, and Lead Radar imports one entry instead of three internals. It builds into `autobyteus-ts/dist`, so the server folder used for the Lead Radar run must have autobyteus-ts rebuilt: `pnpm -C autobyteus-server-ts prepare:shared` (or `prepare:source`) before `build`.
  - The alternative is for Lead Radar to call the three existing exports directly (`openVerifiedTestVault`, `readSecretEntry`, `secretId`). That works today without any AutoByteus code change beyond items 1-2, as the probe below shows.
- Proof without a real key: add a mode, for example `vault-stub`. It reads the key from the vault and keeps Tavily stubbed, with a throwaway vault in a temporary folder holding a placeholder value, set up with `pnpm test-vault setup --source <tmp file>`, and a free local model or the scripted model.
  - The existing output already shows that the stub received `Bearer <that value>` (`authorizationIsKey`, l.186-190) and that the key appears in no node output.
  - The report must say plainly that the real search was not run.
- Lead Radar docs to change with it: the script header (l.1-20), `TESTING.md` "Environments, Credentials And Data" live-runs paragraph (about l.167-192, which still names `LEAD_RADAR_TAVILY_KEY`), and `RELEASE.md` Release Decision (l.20).
- 844 records (`tickets/done/autobyteus-844-app-runtime-switch/` on origin/personal) say: resolve the vault path before any real run or tag; do not substitute scripted searches or environment keys.

### Probe run (Measured, placeholder only)

The probe was run from the Lead Radar checkout `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app` with `vite-node`, Node v22.23.1, against the superrepo's built `autobyteus-server-ts` at `fffc6a9fa7`:

1. `AUTOBYTEUS_TEST_VAULT=/tmp/at847-probe…/vault node autobyteus-server-ts/dist/secret-management/cli/test-vault-cli.js setup --source <tmp file>`, with the existing alias `AUTOBYTEUS_TEST_GITHUB_TOKEN=placeholder-not-a-real-token-847`. Result: `SECRET test.github.token CONFIGURED 1`, and `status` lists the entry.
2. `vault-read-probe.ts` (in this folder) resolved `autobyteus-ts/secrets/vault/{open-test-vault,read-secret-entry,secret-id}.js` from `AUTOBYTEUS_SERVER_DIR` and read the entry. Printing the value gave `<redacted-secret>`; it matched the placeholder (`true`). A missing vault gave `TEST_VAULT_NOT_FOUND`.
3. This shows that Lead Radar's `vite-node` can load the AutoByteus vault code, including `node:sqlite`, from a built server folder and read an entry without exposing it. The Tavily ID itself does not exist yet (items 1-2).

## Not Done

- No requirements doc, design spec or other ticket documents; no implementation, review, validation, merge or push in either repository.
- The PM was not notified of any push: none happened.
- 844's Solution Designer has not been told what the release check needs; the 844 team now owns that.
- No follow-ups were recorded.
