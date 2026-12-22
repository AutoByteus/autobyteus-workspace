# A paired phone's credential and the node's stored secrets

Found while naming NAS-86 in a test (autobyteus-910). **Not part of autobyteus-910** (DEC-014): material for its own ticket, FU-910-06. Nothing of it is built.

- Proven on a built node of `2adb47d78c` with test data: `evidence/IMP-14-phone-vault-writes-on-base.log` (a phone creates, replaces and deletes a provider key) and `evidence/IMP-15-phone-stored-key-redirect-on-base.log` with its probe (a phone redirects the stored Anthropic key to its own listener).
- Reviewed design, ARCH-REV-005 Pass, 9.95, before it was taken out; AR-008 still open: "server settings" must not read as model routing and update checks, which stay open.
- Also useful: in `design-review-report.md` (ARCH-REV-005), the table of where a secret's address comes from, and the residual risk about an application's configuration.
- Known limits: an agent the phone starts; reading and writing the node's own files (autobyteus-782, FU-910-05); an application's address settings (not examined).

## The design as reviewed

**DS-005 (UC-012).** `/graphql` is open to phones, so an owner action is refused in its resolver by `requireOwner(context)` (`src/api/graphql/owner-access.ts`), as extensions, packages, pairing and the private network do. It becomes the first statement, before input checks and outside the method's own `try`, of these operations:

| Resolver | Operations | Why |
| --- | --- | --- |
| `llm-provider.ts` | `createCustomProvider`, `replaceCustomProviderKey`, `deleteCustomProvider` | Save or remove a provider key |
| `integrations.ts` | `connectIntegration`, `disconnectIntegration`, `removeIntegrationSource`, `updateIntegrationSource`, `connectGitHub`, `disconnectGitHub` | Save or remove a token; removing a source removes its connections, and updating one removes those of integrations the new version drops |
| `skills.ts` | `removeSkillSource`, `removeGitHubSkillSource`, `updateGitHubSkillSource` | The same sources: their removal and update reach the same tokens through `IntegrationCatalog` |
| `mcp-server.ts` | `configureMcpServer`, `deleteMcpServer`, `importMcpServerConfigs`, `moveMcpSecretsToVault` | Save or remove MCP secrets |
| `mcp-server.ts` | `previewMcpServerTools` (a query) | Connects a draft with the saved server's kept secret, so a draft with another URL would send that secret there |
| `server-settings.ts` | `updateServerSetting`, `deleteServerSetting`, `useSearchProvider` | A setting such as `ANTHROPIC_BASE_URL` decides where a saved key is sent (probed). The whole operation, never a list of names: `AppConfig.set` puts almost any name into the node's environment. NA-7 names settings as owner actions. The reads stay open |
| `llm-provider.ts` | `saveGeminiVertexProject`, `useGeminiMode` | Settings too: the location becomes part of the host that gets the Google credential |
| `memory-sync.ts` | `updateMemoryHubConfig`, `updateMemorySyncSourceConfig`, `createMemoryHubSourceCredential`, `regenerateMemoryHubSourceCredential`, `revokeMemoryHubSourceCredential` | Give out or change a hub credential; a new hub URL keeps the saved token, so the next sync sends it, and the memory, there |

Not in the list, because a saved secret goes only to the service it is saved for: starting an agent, the model catalogs (`ensureProviderModelCatalog`, `reloadProviderModelCatalog`), `testIntegration`, `discoverAndRegisterMcpServerTools`, `startMemorySync`, `testMemoryHubConnection` (the saved address with the saved token, or a draft with the token given), and the GitHub fetches (`github-request.ts` sends the token to GitHub's hosts only). Also not: `probeCustomProvider` (uses only the key it is given, stores nothing); `getSecretVaultStatus`, `mcpServers`, `mcpSecretMoveCandidates`, `githubConnection` (states and names, no value); an application's secrets (refused since autobyteus-781); runtime sign-ins (a runtime's own login, autobyteus-498).

No second check in the services: they are also used by the node itself, and the client is known only at the API. Tests that run the schema without a request need an owner identity in their context; one shared test helper gives it.
