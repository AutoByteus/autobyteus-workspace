# Design Spec — autobyteus-888: the runtimes always use their own sign-in

## Solution And Approval Basis

- Solution revision `SR-006`; replaces SR-002, SR-004 and SR-005. Requirements SR-006, approved by the founder on 2026-12-21. Design status: `Ready`. User approval of the design: `Not required`.
- Investigation: `investigation-notes.md` (E-1 to E-37, P-1 to P-6). Authorities read 2026-12-21: `references/design-principles.md`, `ticket-scope.md`, `finding-the-cause.md`, project `DESIGN.md` (7, 9, 10), `docs/design/data_migration_guideline.md` (Residue; Correcting a released migration). Conflicts: none.
- Paths are in `autobyteus-server-ts/src/` unless they say otherwise.

## Current-State Read

- One file, `credential-proxy/provider-relays/runtime-auth-setting.ts`, holds the choice. It is read in two places: `DefaultProviderRelayAccess.routeFor` (a run, the sign-in state) and `processNodeRelayAccess` (model lists and shared processes). Everything after them follows the route: `direct` or `relay`.
- So with the choice gone and both answering "direct" on a node that is not relayed, every run, model list and state is on the sign-in. The relay code stays: relayed nodes and DeepSeek use it.

## Task Size And Architectural Risk

- Task size `Medium`: about 15 server files, 4 web files, texts, docs, and about 20 test files that only change how a test-owned Claude gets its key.
- Architectural risk `Low`: the design removes a branch and keeps the default one, which every user already runs. No new owner, state, stored data or concurrency. The page's API loses one field and gets a smaller one, app and server together (`DESIGN.md` 9). The one step taken out of the migration only writes a setting nobody reads any more.
- Escalation trigger: a caller for which "direct" is wrong on a node that is not relayed; anything that needs new stored data; a change to the handover.

## Intended Change

1. `routeFor` on a node that is not relayed: DeepSeek → relay with the key, the others → direct. `processNodeRelayAccess` on such a node: `null`.
2. The choice disappears from settings, API and page. DeepSeek keeps the line that names its key.
3. Codex's refusal is recognized by its real text.

## Change Scope

- In scope: UC-011 to UC-015, UC-018; the page part of UC-016.
- Left alone: the handover; the relays, their routes, passes and key binding (`RunKeys`); relayed nodes; `usesApiKey` in the sign-in reader (relayed nodes and DeepSeek); Model Routing; the Key Vault page.
- Follow-ups: FU-002 (the documents of autobyteus-498).

## Data Contract And Persisted Data

- **Page API:** `AgentRuntime.auth` (`AgentRuntimeAuth`: setting, choice, providerName, keyLabel, keyProblem) is removed. New: `AgentRuntime.key`, nullable:

  | Field | Meaning |
  | --- | --- |
  | `label` (nullable) | The label of the Key Vault's key in use for this runtime |
  | `problem` (nullable, `AgentRuntimeKeyProblem` as today) | Why there is none |

  `key` is set only for a runtime that calls with a key of this node: DeepSeek Harness on a node that is not relayed. Everything else: `null`. Examples: `{"label":"Work","problem":null}`, `{"label":null,"problem":{"problem":"NO_KEY_IN_USE",…}}`, `null`.

  Why not only delete `auth`: the page used its presence on the other rows to know that the node is not relayed, and then read the whole key list to find DeepSeek's label. The server knows both.
- **Saved settings:** `AUTOBYTEUS_{CLAUDE,CODEX,GROK,ANTIGRAVITY}_AUTH` may remain in a beta user's settings: inert residue, no reader. No new migration (DEC-008).
- **Migration `20261220_label_saved_keys`** (released in the beta only; same-ID repair): the step `claude-auth` goes, so nobody gets a setting that has no reader. `old-settings` still removes `CLAUDE_AGENT_SDK_AUTH_MODE`. Who already ran it is not run again.
- **Saved conversations:** unchanged. The prefix `autobyteus_key_` stays in `codex-relay-provider.ts` as a name in Codex's own records, which marks a conversation that was started on a key.

## Use Cases And Production Paths

| UC ID | Path After The Change |
| --- | --- |
| UC-011 | Account cell <- `useAgentRuntimes` <- `agentRuntimes` query <- status service <- `AgentRuntimeSignInReader.read` -> the runtime's own sign-in check (`statusOf` is `null`: direct) |
| UC-012 | Message -> owner -> `AgentRunManager` -> backend -> `prepareRunProviderRelay` -> `routeFor` = direct -> `null` -> the runtime's own sign-in -> provider |
| UC-013 | As UC-012 with `thread/resume` and no provider -> Codex answers `modelProviderNotConfigured`, or names `autobyteus_key_…` -> `isUnresumableCodexThread` -> `SavedRuntimeSessionMissingError` -> the existing handover |
| UC-014 | As UC-012 with the saved session; Claude, Antigravity (P-3, P-4) and Grok (same folder) open it |
| UC-015 | Startup migration -> `old-settings` removes the old setting -> as UC-012 |
| UC-016 | `routeFor("deepseek_harness")` = relay with the key; page: `keyOf` -> `AgentRuntime.key` -> row |
| UC-017 | C1 is read first in both places, unchanged |
| UC-018 | Relayed node, `apiKey`: `thread/resume` with provider `autobyteus_relay` -> Codex's refusal with its prefix -> recognized -> handover |

One spine governs: `Message -> run owner -> backend -> route -> provider`; its governing owner is `ProviderRelayAccess`, the only place that decides where a runtime's calls go. The page's spine is a read of the sign-in state.

## Design Health

- Posture: `Cleanup` with one `Bug Fix`. The routing owner is healthy; the choice was an extra branch in it. No refactor beyond the removal.
- Root cause of the incident: a setting that changed the account of conversations which could not follow it. It is removed instead of repaired.
- The refusal's fix is local: `rpcMessage.startsWith` → `includes`.

## Removal Plan

| Remove | Where |
| --- | --- |
| The file `runtime-auth-setting.ts`; its registration and import | `credential-proxy/provider-relays/`; `services/server-settings-service.ts:9,346` |
| `RuntimeAuth`, `authOf`, the `authChoice` dependency and method | `provider-relay-access.ts`; replaced by `RuntimeKey` and `keyOf` (label or problem; `null` unless DeepSeek on a node that is not relayed) |
| The choice in `processNodeRelayAccess`, and its error text "set to an API key" | `provider-relay-process-access.ts` |
| `readAuth` | `agent-runtime-sign-in-reader.ts`, `agent-runtime-status-service.ts` → `readKey` |
| `AgentRuntimeAuth`, field `auth` | `api/graphql/types/agent-runtimes.ts`; web query, `types/agentRuntimes.ts`, generated types |
| The run's own key on Codex: `KEY_PROVIDER_PREFIX` in `codexConversationProvider`, `usesOwnKey`, `keyRefused`, `onKeyRefused` | `codex-relay-provider.ts` (the prefix stays in the check of the answer), `codex-thread-notification-handler.ts`, `codex-thread.ts:96-125,348`, `codex-thread-manager.ts:177` |
| `keyId` in `ProviderRelayRunAccess` | `provider-relay-access.ts`; Codex was its only reader. Taking the run's key (`runKeyId`) stays: it binds DeepSeek's run to its key and refuses a start without one |
| Migration step `claude-auth` | `label-saved-keys-migration.ts` |
| Switch, billed line, `chooseAuth`, `savingAuth`, `authFailed`, `auth-changed`, `account-choice` styles; the read of the key list and `deepSeekKey` | web `AgentRuntimeRow.vue`, `AgentRuntimesManager.vue` |
| Texts `account.sign-in`, `account.api-key`, `account.choice`, `account.billed`; the four `serverSettingDescriptions` | web, `en` and `zh-CN` |
| The parts on the choice | `docs/modules/agent_runtimes.md` ("Runtime authentication"), `secret_management.md` ("Claude Agent SDK Authentication"), `credential_proxy.md` (264-268, 295, 305), web `docs/settings.md`, `TESTING.md:584` |
| Tests of the choice | `key-vault-runtime-tool.e2e.test.ts` as a whole; the Grok case "routes a provider-key turn through the node's xAI relay"; the choice cases in the unit tests |

The page follows the UI/UX spec (`/Users/normy/autobyteus_org/autobyteus-web-design`, `fd5fbcb0333ed5ac5a2c8dd5d8e9c12708024862`, `tickets/done/runtime-account-choice-888/ui-ux-spec.md`). `keyInUse`, `noKey` and `openVault` stay for DeepSeek. The code comments that explain "an API key of the Key Vault" for the four runtimes are corrected where they stand.

No alias, no reading of the old settings, no hidden switch for tests.

## The Live Claude Tests

About 15 live suites gave a test-owned Claude its key through the setting. Without it they use Claude's own route (P-6): a small loopback server in `test-support/test-vault/` holds Anthropic's test key from the test vault, accepts only a random pass, and forwards `/v1/messages…` and `/v1/models` to Anthropic with `x-api-key`. The suite gives the server under test `HOME`, `CLAUDE_CONFIG_DIR`, `ANTHROPIC_BASE_URL=<its address>` and `ANTHROPIC_AUTH_TOKEN=<the pass>`; Claude then reports that it is signed in and calls that address with the pass as its bearer. No key goes into that home or into an environment.

One helper gives these variables to in-process suites (`tests/helpers/live-claude-home.ts`) and to built servers. The suites change only that. A suite whose subject is the billing by key (`claude-prompt-cache-ttl-live`, CPC-E2E-001) keeps its case on this helper, because the cache setting applies on both routes.

`TESTING.md` describes the helper in place of the setting.

## Files

| Path | Change |
| --- | --- |
| As in the Removal Plan | Modify, or remove |
| `test-support/test-vault/live-claude-provider.ts` (name open) | Add |

## Tests To Write First

- `codex-unresumable-thread`: P-1's exact text with the prefix (fails today).
- `routeFor` and `processNodeRelayAccess` with the four settings on `api-key` in the environment (AC-016; fails today).
- The migration test for AC-020.
- `AgentRuntimesManager.spec.ts`: no switch for any state; DeepSeek's three cases from `key` (AC-015, AC-022).

## Rejected Alternatives

- **Hide the switch and keep the setting:** the bug and the billing risk would stay for whoever has the setting.
- **Keep it for Claude and Antigravity, which can change:** the founder decided on all; API keys belong to the own runtime.
- **A migration that deletes the four settings:** it would rewrite user data for a line without effect.

## Risks

- A person who uses one of the four with only a key is signed out after the update. Decided; the release text says it.
- Antigravity conversations on a model that only the key offered need another model.

## Design Walk

UC-011 to UC-018 were walked against the code. Found and corrected: the page's DeepSeek line depended on `auth` of the other rows (hence `key`); the released migration would still have written the setting (step removed); the live Claude tests depended on the setting (helper, P-6); the refusal's fix is still needed for UC-018.

## Guidance For Implementation

1. The failing tests, then `runtime-auth-setting.ts` out, and let the type checker name the rest.
2. Page and texts.
3. Test helper and suites, docs last.

`git grep -E 'AUTOBYTEUS_(CODEX|CLAUDE|GROK|ANTIGRAVITY)_AUTH|CLAUDE_AGENT_SDK_AUTH_MODE'` outside `tickets/` ends with the migration's old setting, its test, and AC-016's test.
