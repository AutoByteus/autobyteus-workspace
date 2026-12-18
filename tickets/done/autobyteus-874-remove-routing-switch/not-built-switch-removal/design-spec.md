# Design spec: autobyteus-874 round 2, Model Routing without a switch

- **Status:** On hold. It applies only if the founder confirms removing the switch (requirements D-4, reopened 2026-12-18); M-1 is then also needed. Not handed off.
- **Authorities read:** design-principles.md (whole), `DESIGN.md` (rules 7, 9, 10, 13, the design-documents list and the checklist), the Data Migration Guideline §§ 1–4. Glossary: `GLOSSARY.md` (the Model Routing entries change).
- **Basis:** [requirements-doc.md](requirements-doc.md) (UC-1…10, REQ-1…6, AC-1…6); [investigation-notes.md](investigation-notes.md).

## 1. Design health

- **Change posture:** a behaviour change and a removal.
- **Root cause:** two owners for one fact. "Routing is on" is decided by the switch **and** by "a router is set" (`readRoutingState`, `model-routing-settings.ts:108-115`), and the two can disagree (beta.3: set but switch never touched = on; 1.5.17 = off).
- **Response:** one fact, one owner. The router launch alone decides, which removes the switch, its state, its API and its texts.
- **Refactor needed now:** no, beyond the removal.

## 2. Data contract

**Stored settings (node `.env`):**

| Key | Meaning after the change | Writer | Readers |
| --- | --- | --- | --- |
| `AUTOBYTEUS_MODEL_ROUTER_RUNTIME`, `…_MODEL`, `…_LLM_CONFIG` | The router's launch. **Both runtime and model set = Model Routing on**; absent = off | `ModelRoutingSettings.setRouterLaunch` (unchanged); new `clearRouterLaunch` deletes all three | `readModelRouterLaunch` (unchanged), and through it `readRoutingState` |
| `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE` | Unchanged; also written `false` by `clearRouterLaunch` (D-2) | `setAutoApprove`, `clearRouterLaunch` | `readRoutingState` |
| `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES` | Unchanged | — | — |
| `AUTOBYTEUS_MODEL_ROUTING_ENABLED` | **Retired.** No current code reads or writes it; the startup step deletes it | the migration only | none |

**GraphQL** (one release with the web; DESIGN.md rule 9, clean cut):
- remove `setModelRoutingEnabled`;
- add `clearModelRouterLaunch: ModelRoutingStatus`;
- `ModelRoutingStatus` loses `enabled` (the same fact as `routerLaunch !== null`) and the reason `OFF`; `ROUTER_NOT_SET` is the off state.

**Cross-node:** `DelegatedRunRouterState {kind:"off"}` and `RemoteModelRoutingState {state:"off"}` are renamed `not_set` (one meaning). The text becomes `, and no Model Router is set on node "N".`

**Router request log:** unchanged. `TURNED_OFF` stays the end code for requests ended by stopping routing (written by `clearRouterLaunch`).

**Walks** (each use case through the contract):

| UC | Reads | Writes | Result |
| --- | --- | --- | --- |
| UC-1 | — | 3 router keys | status `routerLaunch` set, `active` per facts |
| UC-2 | router keys | deletes 3 keys; `AUTO_APPROVE=false`; request log `TURNED_OFF` for open requests | `ROUTER_NOT_SET` |
| UC-3 | router keys absent | — | `openDelegation` → null; `usageLimitAction` → off |
| UC-4 | keys set + runtime facts | request log `NOT_ACTIVE` | reason shown; no router turn |
| UC-5 | keys + `AUTO_APPROVE` | `AUTO_APPROVE` | refused unless a router is set (server and page) |
| UC-6 | the stored `ENABLED` and router keys (migration only) | `.env` rewritten per the table below | see M-1 |

Example `.env`, explicit off before → after the upgrade (M-1 (a)):

```
AUTOBYTEUS_MODEL_ROUTING_ENABLED=false      → (deleted)
AUTOBYTEUS_MODEL_ROUTER_RUNTIME=claude_code → (deleted)
AUTOBYTEUS_MODEL_ROUTER_MODEL=sonnet        → (deleted)
AUTOBYTEUS_MODEL_ROUTER_LLM_CONFIG=         → (deleted)
AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE=true  → AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE=false
```

**Validation:** P-1 showed that a file-only change is not seen by the running server until a restart, so the contract needs M-2 (a).

## 3. Persisted-data transition: Migration Required

A stored value changes meaning: "off" must become "no router". No tolerant reader can keep it without a second switch.

The startup step is migration `20261218_remove_model_routing_switch`, sealed and frozen like `peers-to-node-keys`, and placed at the end of the registry.

| Stored `ENABLED` | Router set | Step | After |
| --- | --- | --- | --- |
| `false` | yes | delete `ENABLED` and the 3 router keys; `AUTO_APPROVE=false` | off (M-1 (a)) |
| `false` | no | delete `ENABLED` | off |
| `true` or absent | yes | delete `ENABLED` | on (as in v1.5.19) |
| `true` or absent | no | delete `ENABLED` | off |
| key absent and no `.env` | — | SKIPPED | — |

- **Line handling:** the step keeps every other byte, writes atomically with the file's mode, and logs the model it cleared.
- **Re-running:** safe; a file without the key is SKIPPED.
- **Failure:** FAILED leaves the file untouched and is a warning, not a lockout. With the switch retired, such a node reads as "on if a router is set", so the failure is logged with that consequence.
- **Checklist answers (guideline § 2):**
  1. A change of meaning, so a migration is needed.
  2. Startup is never blocked.
  3. Source shapes: the four rows above, plus a `.env` with CRLF and `export` lines (fixtures for each).
  4. The dispositions are the table.
  5. An atomic write; no backup, because the values are re-chosen on the page.
  6. Sealed; the key name is frozen in the migration.
  7. Cost: one small file.
  8. References: none.
  9. Evidence: unit tests per row, plus the first-session check (AC-4).
  10. Lessons: the precedents named above, and the P-1 gap.

**M-2 (a), settings reloaded after the startup steps:**
- `AppConfig` gets `reloadFileSettings()`. It re-parses `.env`, then for each key whose current `process.env` value came from the file (it equals the value parsed at initialise, or it is absent), it applies the file's new value or deletes it. Real environment variables are never touched.
- `server-runtime.ts` calls it right after `runner.runPending()` (`:187`), before `buildStudioServer`. It is owned by `AppConfig`, the owner of what the server reads. Nothing reads routing state earlier.

## 4. Spines

- **DS-1, UC-1:** Page picker → `setModelRouterLaunch` → `ModelRoutingSettings.setRouterLaunch` (validate, write) → status. Unchanged.
- **DS-2, UC-2:** Page "Remove router" → `clearModelRouterLaunch` → `ModelRoutingSettings.clearRouterLaunch`:
  1. delete the 3 keys;
  2. write `AUTO_APPROVE=false`;
  3. `cancelRequests("TURNED_OFF", "Model Routing was turned off: the router was removed")`;
  4. `routerRemoved()` → `ModelRouterAgent.stopStoredRun()`, the owner's Stop, reused from `changeLaunch`;

  then the status, `ROUTER_NOT_SET`.
- **DS-3, UC-3/4/8:** a delegation (`CollaboratorLaunchResolver.resolve` → `ModelRouter.openDelegation` → `readModelRoutingMode`) and a usage limit (`UsageLimitListener` → `usageLimitAction(readRoutingState())`, and `SwitchProposals.proposalFor`). Unchanged callers; `readRoutingState` loses its first branch.
- **DS-4, UC-6/7:** startup → `AppConfig.initialize` → `AppDataMigrationRunner.runPending` (the new step) → `AppConfig.reloadFileSettings` → `buildStudioServer`.
- **DS-5, UC-9:** remote receiver → `modelRoutingOf` → `peerRefusalText`, with the renamed state and the new text.

## 5. Ownership

- **`readRoutingState`:** Now: decides on from the switch and the launch. After: from the launch only, plus auto-approve. It remains the one owner of "effectively on" (AR-003 of 771).
- **`ModelRoutingSettings`:** After: `setRouterLaunch`, `clearRouterLaunch`, `setAutoApprove` (refused while no router is set: "Choose the router's model first."), `setTimeLimit`. `setEnabled` is removed.
- **`ModelRouterAgent`:** adds `stopStoredRun()`, which stops the stored run as its owner and keeps its state so a later launch reuses it.
- **`AppConfig`:** adds `reloadFileSettings()`.
- **Overlap check (one pass):** "routing on" had two owners (switch, launch) and now has one. "Auto-approve allowed" is decided on the server and mirrored on the page as a disabled control; the page reads `routerLaunch`, so there is one fact. Nothing else is new.

## 6. Change inventory

| File | Change |
| --- | --- |
| `autobyteus-server-ts/src/model-routing/model-routing-settings.ts` | Modify: drop the `ENABLED` key, `normalizeModelRoutingEnabledForPersistence`, `setEnabled` and the `OFF` reason; add `clearRouterLaunch`; refuse auto-approve while no router is set |
| `…/model-routing/services/model-router.ts` | Modify: status without `enabled`/`OFF`; the `ask` check reads the launch only |
| `…/model-routing/services/model-router-agent.ts` | Modify: `stopStoredRun` |
| `…/api/graphql/types/model-routing.ts` | Modify: remove `setModelRoutingEnabled`, add `clearModelRouterLaunch` |
| `…/services/server-settings-service.ts` | Modify: unregister the `ENABLED` setting |
| `…/agent-collaboration/collaborators/collaborator-launch-resolver.ts`, `collaborator-errors.ts`, `remote-collaboration/domain/remote-refusals.ts`, `remote-collaboration/inbound/remote-delegation-receiver.ts` | Modify: `off` → `not_set`, and the text |
| `…/run-events/detectors/usage-limit-detector.ts`, `listeners/usage-limit-listener.ts` | Modify: log text "no Model Router is set" |
| `…/config/app-config.ts` | Modify: `reloadFileSettings` |
| `…/server-runtime.ts` | Modify: call it after the startup steps |
| `…/app-data-migrations/migrations/remove-model-routing-switch/remove-model-routing-switch-migration.ts`, its registry entry, `released-migration-order.json` | Add |
| `autobyteus-web/components/settings/model-routing/ModelRoutingManager.vue` | Modify: no header switch; auto-approve enabled by `routerLaunch` |
| `…/ModelRoutingSetup.vue` | Modify: the picker is always enabled; add "Remove router" with a confirm |
| `…/modelRoutingPresentation.ts`, `types/modelRouting.ts`, `graphql/mutations/modelRoutingMutations.ts`, `generated/graphql.ts`, `demo/graphql/unreachable-operations.json` | Modify |
| `autobyteus-web/localization/messages/{en,zh-CN}/{modelRoutingSettings,serverSettingDescriptions}.ts` | Modify: drop the switch texts; add "Remove router" and its confirm; one-line description: "Choose the router's model to turn routing on; remove it to turn it off." |
| `docs/model-routing-contract.md` § 3, `autobyteus-server-ts/docs/modules/model_routing.md`, `autobyteus-web/docs/settings.md`, `GLOSSARY.md` | Modify |
| The tests listed in the investigation notes | Modify: set or clear the router launch instead of the switch; new migration-row tests; a reload test; a web spec for Remove router |

**Removed and its replacement:**
- `setModelRoutingEnabled` → `clearModelRouterLaunch` and `setModelRouterLaunch`;
- status `enabled` → `routerLaunch`;
- reason `OFF` → `ROUTER_NOT_SET`;
- `normalizeModelRoutingEnabledForPersistence`, its Server Settings entry and the switch texts → nothing.

No dead code is left in the touched files.

## 7. Walks (Principle 19)

- **UC-1…5, 7, 8, 9:** each passes through DS-1…5 with a named owner at each step. A delegation with no router set never calls the router (`openDelegation` returns null). Auto-approve cannot be on without a router (server refusal plus D-2).
- **UC-6:** the four table rows plus the absent file. The first session after the upgrade is already correct because of `reloadFileSettings`. Restart: the file is already current.
- **UC-10:** the Server Settings list no longer has the key; a stale value left in an unmigrated `.env` is deleted by the step.

## 8. Classification

- **`task_size`: Medium.** It touches about 25 files in two packages, within existing owners.
- **`architectural_risk`: High.** It changes a persisted setting's meaning with a startup migration, changes the GraphQL contract and the cross-node wording, and adds a settings reload at startup.
- **Route:** independent architecture review after the founder answers M-1 and M-2.
