# Investigation notes: a test-vault Tavily key (autobyteus-844, PRQ-001)

Base: AutoByteus `origin/personal` `fffc6a9fa7`; Lead Radar `main` `8296d1d`.

| ID | Source | Finding |
| --- | --- | --- |
| T-01 | 844 requirements-doc PRQ-001; delivery DR-001 | Lead Radar 1.3.0 is held because its release gate needs one real Tavily search, and the key may come only from the test vault. |
| T-02 | `847-handover.md` (the other team, stopped 2026-12-15) | The ID and alias go in `TEST_ONLY_SECRET_IDS` and `testVaultOnlyCredentialAliases`; tests and docs are named; no commits were made. Taken over as the basis. |
| T-03 | `847-vault-read-probe.ts.txt` (measured by the other team) | Lead Radar's `vite-node` loads `autobyteus-ts/secrets/vault/*` from a built server folder through `createRequire`, reads an entry (printed redacted) and reports a missing vault (`TEST_VAULT_NOT_FOUND`). |
| T-04 | `autobyteus-ts/src/secrets/vault/open-test-vault.ts` | It already owns reading a test vault (`openVerifiedTestVault`, `openTestVaultReader` for provider keys). A test-only secret has no single-entry reader yet; `test-support/test-vault/live-test-secret.ts` composes open, read and close itself. |
| T-05 | Lead Radar `tests/e2e/live/live-full-run.ts:37-38,57,87`; `tests/e2e/support/studio-node.ts:80-101` | The script needs the value in-process, to send it to the throwaway node's own vault (`SET_SECRET tavilyApiKey`). The node gets an allow-listed environment, so a test-vault setting never reaches it. |
| T-06 | AGENTS.md; TESTING.md "Test vault" | Setup is the user's step on a file he chooses. The founder chose and filled `~/tavily-test-key.txt` and asked the Solution Designer to run the command for him (2026-12-15). |
