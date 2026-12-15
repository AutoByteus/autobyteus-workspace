# Design Spec: a test-vault Tavily key for Lead Radar's real release check (autobyteus-844, PRQ-001)

## Approval Basis

- Requirements: `requirements-doc.md` (Approved, founder's direction 2026-12-15).
- Investigation: `investigation-notes.md`, which builds on the other team's `847-handover.md` and its probe.
- Status: `Ready`. Classification: **Small / Low**, so the direct implementation route.
  - The change adds a test-only ID that no product code resolves, a read-only reader entry, and a test script with its docs.
  - No product behaviour, stored data or contract changes.

## Design

### AutoByteus (branch `codex/autobyteus-847-tavily-test-vault`, from `origin/personal` `fffc6a9fa7`)

1. **The ID and alias.**
   - `autobyteus-server-ts/src/secret-management/catalog/provider-credential-catalog.ts`: add `tavilyApiKey: secretId("test.tavily.api-key")` to `TEST_ONLY_SECRET_IDS`. It enters `FIXED_SECRET_IDS` through the existing spread, so `isKnownSecretId` and `listFixedSecretIds` include it, and `status` lists it.
   - `.../provisioning/local-import-credential-alias-registry.ts`: add `AUTOBYTEUS_TEST_TAVILY_API_KEY: TEST_ONLY_SECRET_IDS.tavilyApiKey` to `testVaultOnlyCredentialAliases`.
   - No `SEARCH_BINDINGS` entry, and no product consumer: the ID is test-only, like `test.github.token`.
2. **One reader entry for a test-only secret.**
   - `autobyteus-ts/src/secrets/vault/open-test-vault.ts`, the existing owner of reading a test vault: `export const readTestVaultSecret = async (directory: string, id: string): Promise<SecretValue>`. It opens the vault with `openVerifiedTestVault`, reads `secretId(id)` with `readSecretEntry`, and closes the vault in `finally`. It throws the existing `SecretVaultError`s (`TEST_VAULT_NOT_FOUND`, `TEST_VAULT_UNAVAILABLE`, `NOT_FOUND`).
   - `test-support/test-vault/live-test-secret.ts` (`readLiveTestSecret`) delegates to it and keeps only its skip and strict policy. The open → read → close sequence then has one owner, and an external script imports one entry rather than three internals.
3. **Tests.**
   - The `test.github.token` cases in `provider-credential-catalog.test.ts` and `local-environment-source-reader.test.ts`, repeated for the Tavily ID and alias.
   - A unit test for `readTestVaultSecret` on a synthetic vault: it reads the entry, closes the vault, and reports a missing entry and a missing vault.
   - The existing `readLiveTestSecret` tests still pass.
4. **Docs.**
   - `autobyteus-server-ts/docs/modules/secret_management.md`, Test-only secret IDs: the Tavily ID, its alias, and its one consumer (Lead Radar's live release check, outside this repository), plus `readTestVaultSecret` as the script-facing reader.
   - `GLOSSARY.md`, beside `test.github.token`.
   - `TESTING.md` is unchanged (it is generic).

### Lead Radar (repository `AutoByteus/autobyteus-lead-radar`, branch `codex/autobyteus-844-vault-tavily-key` from `main` `8296d1d`)

5. **`tests/e2e/live/live-full-run.ts`.**
   - Key modes:
     - `stub`: unchanged; a synthetic key and the stub.
     - `vault-stub` (new): the key comes from the test vault, and Tavily is stubbed.
     - `real`: the key comes from the test vault, and the calls reach api.tavily.com.
   - For both vault modes, a small module `tests/e2e/support/test-vault-key.ts`:
     - It requires `AUTOBYTEUS_TEST_VAULT`. That variable is a location, like `AUTOBYTEUS_SERVER_DIR`, never a key.
     - It resolves the reader from the AutoByteus build the script already requires: `createRequire(path.join(serverDir, "package.json")).resolve("autobyteus-ts/secrets/vault/open-test-vault.js")`, then `import()`. Lead Radar keeps no package dependency on AutoByteus (its `DESIGN.md`).
     - It calls `readTestVaultSecret(directory, "test.tavily.api-key")` and returns the `SecretValue`.
   - The value is revealed (`revealToTrustedConsumer()`) only in the `SET_SECRET` request to the throwaway node, and never logged. The node starts with its clean environment (`studio-node.ts`), so it never sees `AUTOBYTEUS_TEST_VAULT`.
   - `LEAD_RADAR_TAVILY_KEY` is removed (clean cut, no fallback).
   - Refusals (REQ-T3), each stopping before the node starts:
     - no `AUTOBYTEUS_TEST_VAULT`: "set AUTOBYTEUS_TEST_VAULT to the test vault";
     - `NOT_FOUND`: "the test vault has no test.tavily.api-key: add the line AUTOBYTEUS_TEST_TAVILY_API_KEY=<key> to a private file and run pnpm test-vault setup --source <file> in the AutoByteus repository";
     - the reader or `readTestVaultSecret` cannot be resolved: "the AutoByteus build at AUTOBYTEUS_SERVER_DIR is older than the test-vault Tavily reader: build it from personal at or after <this change's merge> (pnpm -C autobyteus-server-ts prepare:shared, then build)";
     - the vault is unusable: its `instructionCode`.
6. **Tests** (`npm test`, no real key): the module's refusals and its happy path against a fake reader module. A live script itself is not part of `npm test`.
7. **Docs.**
   - The script header (lines 1-20), with the three modes and their inputs.
   - `TESTING.md`, "Environments, Credentials And Data": replace `LEAD_RADAR_TAVILY_KEY` with the test vault, and state that `real` spends 20-30 credits and needs the founder's approval.
   - `RELEASE.md`, Release Decision: the gate's key comes from the AutoByteus test vault.

## Proof Plan (no real key until AC-T5)

- **AC-T1:** unit tests in both repositories.
- **AC-T2:** a throwaway vault in `mktemp -d`, set up from a temp file containing `AUTOBYTEUS_TEST_TAVILY_API_KEY=placeholder-not-a-real-key-844`; then `status`; then `secrets:import` of the same alias is refused. Remove both temp folders afterwards.
- **AC-T3:** run `vault-stub` against a server built from this branch, with `autobyteus-ts` rebuilt (`prepare:shared`) and the throwaway vault.
  - Use `codex-default`, as delivery's earlier stub run did, or a free local model when the load allows. Check the stub's `authorizationIsKey`, and grep the run's output and the node's logs for the placeholder (expect none).
  - The report must say plainly that no real search ran.
- **AC-T4:** the refusals, by unit test and by running the script without the vault and with a vault without the entry.

## Order And Hand-Off

1. Implement and prove in both repositories, then the team's review route.
2. Merge the AutoByteus change into `personal`. No AutoByteus release is needed: it is test tooling, and the Lead Radar run builds its server from `personal`.
3. Merge Lead Radar's branch into `main`.
   - Its package contents do not change (only tests and docs), but the release commit moves.
   - Delivery decides whether the held `lead-radar-1.3.0.tar.gz` (sha256 `6b5c26f3…`) is still the file for the new commit, or rebuilds and re-verifies it, as Lead Radar's `RELEASE.md` requires.
4. The Solution Designer runs the founder's setup on his file, then `status`.
5. Delivery runs `real` once (the one approved check), then 844 AC-016 steps 3-4.

## Risks

- **Build staleness.** A server folder whose `autobyteus-ts/dist` predates the change has no `readTestVaultSecret`; the third refusal names it.
- **The key's path.** The value must never reach a log. The module returns a `SecretValue`, which prints redacted, and only the `SET_SECRET` body reveals it.
