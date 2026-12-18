# Investigation notes: autobyteus-874 round 2, remove the Model Routing switch

- **Task:** autobyteus-874 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, by `/project_task_manager` for the founder. New scope of 2026-12-18.
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-874-remove-routing-switch`. Branch `design/autobyteus-874-remove-routing-switch`, from `origin/personal` `cb2d159339`. The Model Routing code is unchanged since `v1.5.19` (`git diff v1.5.19 HEAD -- autobyteus-server-ts/src/model-routing autobyteus-web/components/settings/model-routing` is empty).
- **Earlier round:** `tickets/done/autobyteus-874-routing-activation/investigation-notes.md` (L1…L12, F-1…F-6), which this round builds on.
- **Authorities read:** requirements-engineering.md, design-principles.md, `DESIGN.md` (rules 7, 9, 10, 13; Project-specific design documents), the Data Migration Guideline §§ 1–4, the precedent migrations `peers-to-node-keys` and `sandboxes-to-computers`.

## Where the switch lives today (every reader and writer)

| Place | What it does with `AUTOBYTEUS_MODEL_ROUTING_ENABLED` | Source |
| --- | --- | --- |
| Server, mode | Stored `false` → off (`OFF`). Absent or `true` with a router set → on | `model-routing/model-routing-settings.ts:108-115` |
| Server, write | `setEnabled` writes it. Off also cancels open requests (`TURNED_OFF`) | `model-routing-settings.ts:198-201` |
| GraphQL | `setModelRoutingEnabled` mutation | `api/graphql/types/model-routing.ts:42-44` |
| Server Settings page (generic) | A registered, editable setting with its own description | `services/server-settings-service.ts:234-239` |
| Status | `enabled`, plus `reasonCode: "OFF"` and "Model Routing is off" | `model-routing/services/model-router.ts:146-170` |
| Request check | The `TURNED_OFF` refusal when read off at the moment of asking | `model-router.ts:212` |
| Cross-node refusal | `DelegatedRunRouterState {kind:"off"}` → `RemoteModelRoutingState {state:"off"}` → ", and Model Routing is off on node N." | `agent-collaboration/collaborators/collaborator-launch-resolver.ts:191`, `remote-collaboration/domain/remote-refusals.ts:31-34` |
| Logs | "Model Routing is off, so it stays in Error." | `run-events/detectors/usage-limit-detector.ts:65`, `run-events/listeners/usage-limit-listener.ts:102` |
| Web page | The header switch; auto-approve disabled unless on; the router model picker disabled while `OFF` | `ModelRoutingManager.vue:9-18,40,136,162`; `ModelRoutingSetup.vue:51,87,92` |
| Web presentation | The problem line only when `enabled` | `modelRoutingPresentation.ts:59` |
| Web texts | The switch label, "notConfigured", the server-setting descriptions (en, zh-CN) | `localization/messages/{en,zh-CN}/{modelRoutingSettings,serverSettingDescriptions}.ts` |
| Phone | No Model Routing page; the operation is listed as unreachable there | `autobyteus-web/demo/graphql/unreachable-operations.json:221` |
| Docs | Contract § 3, the server module doc, the web settings doc, GLOSSARY | `docs/model-routing-contract.md:35-36`, `autobyteus-server-ts/docs/modules/model_routing.md:30`, `autobyteus-web/docs/settings.md`, `GLOSSARY.md:1019` |
| Tests | Unit (settings, router, proposals, chooser, request log), e2e (delegation, stored launch, usage-limit, turn-failure, remote two-server, live runtimes), web spec and e2e settings cases | the files listed by `grep -l MODEL_ROUTING_ENABLED` |

Not affected:
- no Docker or Compose file and no launcher sets the key (`grep` over `*.env*`, `Dockerfile*`, `*.yml`, `*.sh`, `*.json`);
- the application SDK and phone apps do not read routing state.

## Configured but unusable (unchanged by this round)

`inactiveReason` (`model-router.ts:58-75`): `REPORT_UNREADABLE`, `SIGNED_OUT`, `RUNTIME_UNAVAILABLE`, `MODEL_NOT_OFFERED`, `MODEL_BLOCKED`. In each case `ask` records `NOT_ACTIVE` and **no router turn runs** (`model-router.ts:213-216`), so there are no tokens.
- A delegation falls back to the delegator's launch, with a note naming why.
- The usage-limit card keeps the history pick, with the router's failure shown.
- The page shows the problem line with "Go to Configuration".

A launch that does not validate is refused when it is saved (`model-routing-settings.ts:218-225`).

## The live-settings timing (prototype P-1)

- `AppConfig.initialize` runs `dotenv.config`, which copies `.env` into `process.env` (`config/app-config.ts:221-229`).
- `get()` reads `process.env` first (`:457-459`).
- Startup migrations run later (`server-runtime.ts:185-187`) and edit the file only (precedents `peers-to-node-keys-migration.ts:133-145`, `sandboxes-to-computers-migration.ts:207-223`).
- **P-1:** `/tmp/ab874/tools/stale-env.cjs` with the repository's `dotenv`. A `.env` holding `ROUTING_ENABLED=false` and a router model; after a file-only edit that removes the router keys, the file is empty but the value the server reads is still `deepseek-v4-flash`.
- So a migration that clears the router on an explicit-off node would leave routing running until the next restart. This must be closed.
- The same gap already exists for the sandbox image rename (the new key is unseen until restart). That is a latent follow-up, fixed by the same step.

## Existing router-run stop

`ModelRouterAgent.changeLaunch` stops the stored router run as its owner (`terminateAgentRunAsOwner`) before switching it (`model-router-agent.ts:87-101`). Removing the router can reuse that stop.

## One router run (2026-12-18, SR-007)

Sources: the founder's run records and server log, read-only (app 1.5.20-beta.1); the code at `cb2d159339`; prototype P-2. The sections above belong to the switch removal, which is not built.

**His node, 2026-12-18:**
- 08:38:18, router settings saved. Run `model_router_152a…` switched in place from native `claude-sonnet-5-5` to Codex `gpt-6.3-astra`, effort `medium`. Its metadata was written then and still holds `pendingRuntimeSwitch`.
- 08:38:30, saved again with effort `xhigh`. Run `model_router_59f8…` was created in that second, and the state file now names it.
- No save of the routing switch that morning.

**P-2, reproduced.** A throwaway test (removed) with the real `ModelRouterAgent`, `StandaloneInPlaceRuntimeSwitch`, metadata store, commit and `RunModelSelectionService`. The model list and the activation were fakes. "Fix" passes `re_edit` and the run's own launch as `from`.

| Sequence without a message in between, starting on native Claude, high | Runs today | Runs with the fix |
| --- | --- | --- |
| Codex medium → Codex xhigh (the founder's) | **2** | 1 |
| Codex → Claude Code → another Codex model | **2** | 1 |
| Codex → back to Claude | **2** | 1 |
| Codex → back to Claude → no settings | **2** | 1 |
| Settings only, twice | 1 | 1 |
| The run's own model edited, then a router change | **2** | 1 |
| The run is already on the new launch | **2** | **2**: refused as "the new launch is the run's current one", so it needs its own handling |

In every case the last launch was the one in use. A switch stays pending only when it needs a new session: another agent runtime, or a native model that can't continue the session. Two Codex changes alone don't show the bug.

**Other paths to a new run:** a restore that throws (`model-router-agent.ts`, `ensureOnce`). A lost provider session does not: it is renewed in the same run (`renewLostSession`). `PreviousRuntimeReleasePendingError` does today, and it is temporary. If the runtime itself is down, creating a run fails as well, so no second run is recorded.

**Not checked in the app:** whether the router run's own settings can be edited in the UI. The server does not refuse it: nothing outside creation and eligibility reads `systemRunOwner`.
