# Investigation Notes — autobyteus-912

- Bootstrap: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-912-add-key-always`, branch `codex/autobyteus-912-add-key-always`, base `origin/personal` `29e970cd9c`, target `personal`. Authorities read: requirements-engineering, design-principles, ticket-scope, project `DESIGN.md`.
- Paths under `autobyteus-web/`. Read in code, not run.

| ID | Fact | Source |
| --- | --- | --- |
| E-1 | The list has separate branches: without keys only the first row; the button and the added row are in the branch with keys | `components/settings/vault/VaultKeyList.vue:7-9,46-50` |
| E-2 | One flag, `adding`, holds the one open row and hides the button. `startRemoving` resets it | same file, script |
| E-3 | A row keeps its typed name and key in its own components, so it survives only while Vue keeps the same row | `VaultKeyNewRow.vue`, `VaultKeyField.vue` |
| E-4 | A row takes the focus when it is created with Cancel | `VaultKeyNewRow.vue`, `onMounted` |
| E-5 | An existing name is refused at Save, against the saved keys | `VaultKeyField.vue`, `labelTaken` |
| E-6 | The same list serves all built-in providers, LM Studio, Gemini's key modes, the search services and the test keys. Ollama, custom providers and the Vertex project do not use it | `VaultKeysTab.vue`, `VaultOptionKeys.vue` |
| E-7 | The button is teleported into the header; with the bar it stays below the list | `VaultKeyList.vue:50` |
| E-8 | The missing button was designed in autobyteus-779, not an accident | design repository, `vault-settings-779/ui-ux-spec.md`, rule 2 |
| E-9 | Existing tests: `components/settings/__tests__/settings/KeyVault.spec.ts`, `tests/e2e/llm-providers/provider-api-key-save-probe.mjs` | `git grep` |

Supplements: `founder-minimax-no-button.png`, evidence.
