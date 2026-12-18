# Design spec: autobyteus-874 round 2, one Model Router run; switch first, then model

- **Status:** Complete. **Part 1** (one run; every section up to "Risks") is implemented and unchanged by SR-011. **Part 2** (the last section) is ready for implementation.
- **Basis:** [requirements-doc.md](requirements-doc.md) (approved 2026-12-18), part 1: UC-1…8, REQ-1…5, AC-1…7; part 2: UC-9…13, REQ-7…9, AC-9…13. Evidence: [investigation-notes.md](investigation-notes.md), "One router run".
- **Authorities read:** design-principles.md, `DESIGN.md` (rules 7, 9, 10, 13 and the checklist). Contract: `docs/model-routing-contract.md` § 6.
- **Base:** `origin/personal` `cb2d159339`. Paths below are under `autobyteus-server-ts/`.

## Size and risk

- `task_size`: **Small.** Two source files, no API, storage or UI change.
- `architectural_risk`: **Low.** It uses a rule that exists and is tested (`re_edit`), inside the one owner of the router's run. The shared switch only gains a field on its refusals.
- **Escalate if** the fix needs a change to `runtime-selection-rule.ts`, the run metadata or the activation code.

## Cause

`ModelRouterAgent.changeLaunch` (`src/model-routing/services/model-router-agent.ts:87-101`) treats every result except `switched` as "start a new run". Two of those results mean the run is fine:

1. **`already_switched`.** A switch to another agent runtime stays pending until the run's next activation. The shared switch refuses a run with a pending switch unless told `pendingSwitch: "re_edit"` (`src/agent-execution/services/standalone-in-place-runtime-switch.ts:92`). It gives the same answer when `from` is not the run's current model, and the router passes the launch from its own state file, not the run's.
2. **`refused`, "the new launch is the run's current one"** (`:81`).

The refusal's reason is only text, so the router can't tell a missing run from a temporary problem.

**Design health:** a local defect; no refactor needed. The result `kind` loses a distinction its caller needs, so the change adds it at its owner.

## Change

### 1. The switch says why it refused: `standalone-in-place-runtime-switch.ts`

`refused` gets a `code` beside its `reason`. Texts stay as they are.

| `code` | Where it is returned today |
| --- | --- |
| `run_missing` | no metadata, `standing === "absent"`, commit `not_found` |
| `run_archived` | `standing === "archived"`, commit `archived` |
| `not_started` | "its conversation has not started yet" |
| `same_launch` | commit `unchanged` |
| `run_active` | "its agent is still running" |
| `launch_invalid` | the selection did not validate |
| `save_failed` | commit `failed` or `indeterminate` |

Other callers read `kind` and `reason` only, so they are unchanged (`standalone-agent-run-root.ts:199,209`).

### 2. The router keeps its run: `model-router-agent.ts`

`agentRuns` also picks `getRunMetadata` (`agent-run-service.ts:364`), wired in `src/compositions/model-routing-composition.ts`.

`changeLaunch(stored, launch)`, after the owner's stop as today:

```ts
const current = await runs.getRunMetadata(runId);
if (!current) return this.replace(runId, "its record was not found", launch);
const result = await runs.switchRuntimeInPlaceAsOwner({
  agentRunId: runId,
  from: { runtimeKind: current.runtimeKind, llmModelIdentifier: current.llmModelIdentifier }, // the run's own launch
  launch: …, cause: null, pendingSwitch: "re_edit",
});
```

| Result | The router does |
| --- | --- |
| `switched`, or `refused` / `same_launch` | Keeps the run and writes the state with the new launch |
| `refused` / `run_missing`, `run_archived`, `not_started` | Starts a new run and logs the old run ID and the reason |
| any other `refused`, or `already_switched` (the run changed meanwhile) | Throws an error with the reason. The run and the state file stay as they were |

- **Who handles the throw:** both callers do already. Saving settings logs it, and the next request retries (`model-routing-settings.ts:235-239`). A request ends `START_FAILED` with the reason, and the delegation or card falls back (`model-router.ts`, `carry`).
- **`replace`** is `create` with the warning. It is the only path from a recorded run to a new one, and `ensureOnce` uses it too.
- **`ensureOnce`, restore failed:** rethrow `PreviousRuntimeReleasePendingError`. For any other failure, `replace`, as today.

The state file keeps its shape. Its launch means "the launch last applied from the settings", and the run's metadata says what the run is on.

### 3. Documents

- `docs/model-routing-contract.md:111`: replace "If the switch cannot be committed, the owner creates a replacement" with the rule of REQ-1, 3 and 4.
- `docs/modules/model_routing.md:137-142`: the same for "A refused switch starts a new run".
- The class comment of `ModelRouterAgent`, and the `PendingSwitchRule` comment in `src/run-history/domain/runtime-selection-rule.ts` (the router's owner switch now uses `re_edit` too). Comment only.

## Data and stored state

Nothing stored changes shape, so there is no migration. `sameRouterLaunch` still compares the state file with the settings.

## Change scope

| File | Change |
| --- | --- |
| `src/agent-execution/services/standalone-in-place-runtime-switch.ts` | Modify: refusal `code` |
| `src/model-routing/services/model-router-agent.ts` | Modify: § 2 |
| `src/compositions/model-routing-composition.ts` | Modify: wire `getRunMetadata` |
| `src/run-history/domain/runtime-selection-rule.ts` | Comment only |
| `docs/model-routing-contract.md`, `docs/modules/model_routing.md` | Modify |
| `tests/unit/model-routing/model-router-agent.test.ts` | Modify, see Tests |
| `tests/unit/agent-execution/runtime-switch/standalone-in-place-runtime-switch.test.ts` | Modify: refusal codes |
| `tests/architecture/others/application-framework-boundaries.test.ts` | **Baseline fix, its own labelled commit** (FU-003, TESTING.md rule 9): the owner-Stop guard (`:2854-2873`) also allows exactly `src/model-routing/services/model-router-agent.ts` and `src/compositions/model-routing-composition.ts`, named as files. Every other caller still fails |

Left alone: settings, GraphQL, web, the usage-limit and application switches, Team members' switches.

## Design walk

| UC | Path | Outcome |
| --- | --- | --- |
| UC-1 | `setRouterLaunch` → `switchStoredRun` → `changeLaunch` → `switched` → state | Same run |
| UC-2 | As UC-1, repeated. `re_edit` keeps the first session as the switch's `from`, or undoes the switch when the person goes back | Same run, last launch |
| UC-3 | `from` is the run's own metadata → `switched` or `same_launch` → state | Same run |
| UC-4 | `setEnabled` writes the key, and off cancels requests. No run call | Same run |
| UC-5 | no metadata, `run_missing`, or `run_archived` → `replace` | New run, logged |
| UC-6 | `launch_invalid` or `save_failed` → throw → logged, or `START_FAILED` | Run kept, next request retries |
| UC-7 | restore fails → `replace` | New run, logged |
| UC-8 | `PreviousRuntimeReleasePendingError` → throw → `START_FAILED` | Run kept |

The walk changed one thing: `same_launch` had to be separated, or UC-3 would still start a second run (prototype P-2, last row).

## Tests

- **New, with the real switch, commit, metadata store and selection rules** (only the model list and the activation are fakes): AC-1, AC-2, AC-3. P-2 shows this set-up works.
- **Unit:** one case per result in the table of § 2, and both restore failures (AC-5…7).
- **Change these, which assert today's behaviour:** in `model-router-agent.test.ts`, "a changed runtime or model starts a new run", "AC-003: a changed thinking level starts a new run", the second half of "AC-005", "no settings and an empty settings object", and "starts a fresh run if the owner switch returns …". The fake's default `{ kind: "unchanged" }` is not a result the switch can return; remove it.
- **In an isolated app:** AC-1 and AC-4 through Settings → Model Routing, then "Talk" to the router: one router run in the list with its earlier messages.

## Risks

- A run kept after a refused change stays on its old model until the next request retries. The settings page checks a launch before saving it, so this is rare, and the reason is visible.

# Part 2: switch first, then model

## Size and risk

- `task_size`: **Small.** One server rule, two Vue components, texts and documents. `architectural_risk`: **Low.** No API, storage or migration change, and whether routing works is the same for every stored combination. With part 1 the package stays Small / Low.
- **Escalate if** any row of the UC-13 table changes whether routing works.

## Cause

`readRoutingState` (`autobyteus-server-ts/src/model-routing/model-routing-settings.ts:108-115`) answers `ROUTER_NOT_SET` for both "never turned on" and "on, but no model". The page can't tell them apart, so it shows both as off and disables the switch (`ModelRoutingManager.vue:15,141`). The model controls are disabled only for `OFF` (`ModelRoutingSetup.vue`, `controlsDisabled`), so a fresh node lets the person choose the model first.

## Contract

No new field. The two reason codes get one meaning each:

| `reasonCode` | Means | `enabled` |
| --- | --- | --- |
| `OFF` | The switch is off | false |
| `ROUTER_NOT_SET` | The switch is **on**, and no router model is chosen | false |
| any other, or null | On, with a model | true |

## Server: `readRoutingState`

```ts
const stored = parseBoolean(appConfigProvider.config.get(MODEL_ROUTING_ENABLED_SETTING_KEY));
const launch = readModelRouterLaunch();
// Never set: on only where a router was already chosen (REQ-9).
const switchedOn = stored ?? launch !== null;
if (!switchedOn) → OFF
if (!launch) → ROUTER_NOT_SET
otherwise on, with auto-approve as today
```

`enabled` is still "not stored `false`, and a model is set", so delegation, usage limits and the request check are unchanged. Update the comments on `ModelRoutingMode` and `readRoutingState`, and the setting's description in `server-settings-service.ts:236`: "Default: off until you turn it on; on where a router model was already chosen."

`setRouterLaunch` keeps its rules, and only where it gets the workspace changes (next section). The page is its only client, and the page allows it only while the switch is on.

### The router's folder exists before the first model is checked (F-874-01)

The check reads the runtime's model list in the router's workspace folder, but only the first router run makes that folder. On a fresh node Codex can't start in a missing folder, so its model is refused every time.

- `ModelRouterAgent.workspacePath()` becomes `ensureWorkspace(): Promise<string>`: it makes the folder (`recursive`) and returns its path. `create()` uses it too. It is the only place that makes this folder.
- `ModelRoutingSettingsDependencies.workspaceRootPath(): string` becomes `ensureWorkspace(): Promise<string>`, awaited before `validate`. `model-routing-composition.ts:48` wires it.
- The check itself still runs, and nothing starts a router run. If the folder can't be made, the save is refused with that error and nothing is written.

### The status reports the saved auto-approve (F-874-02)

`ModelRoutingStatus.autoApprove` becomes the **saved** setting in every state, like `timeLimitMinutes` and `routerLaunch` beside it. `ModelRoutingMode.autoApprove` stays the **effective** one.

- `model-routing-settings.ts` gets one reader of the key, `readAutoApprove(): boolean`. `readRoutingState` uses it while routing is on, and `ModelRouter.status()` uses it always, in both of its returns.
- Nothing that approves or routes reads the status: `usageLimitAction` and the start route (`model-router.ts:187`, `collaborator-launch-resolver.ts:177`) use the mode. They don't change.
- No new field. The comments on the status type in `model-router.ts` and `autobyteus-web/types/modelRouting.ts` say "the saved setting; it applies only while `enabled`".

## Page

| File (under `autobyteus-web/`) | Change |
| --- | --- |
| `components/settings/model-routing/ModelRoutingManager.vue` | `switchedOn` = a status whose `reasonCode` is not `OFF`. The switch shows `switchedOn`, and clicking sends its opposite. It is disabled only while there is no status or a save runs. After turning on with no model chosen, `select('setup')`. The "choose a model" notice keeps its condition (`ROUTER_NOT_SET`) and now describes an on switch. Auto-approve can be **used** only while `enabled`, and always **shows** the saved value (`status.autoApprove`). The time limit select is also disabled while the switch is off (`:disabled="saving \|\| !switchedOn"`, dimmed as today) |
| `…/ModelRoutingSetup.vue` | `controlsDisabled` is unchanged and now covers a fresh node. While `OFF`, show one line under the controls: the new text below. The controls point to it with `aria-describedby` |
| `…/ModelRoutingDecisions.vue` | The "routing is off" note, the empty-list texts and their Go to Configuration link depend on `reasonCode === 'OFF'`, not on `enabled`, so they don't say "off" beside an on switch |
| `localization/messages/{en,zh-CN}/modelRoutingSettings.ts` | Texts below |
| `localization/messages/{en,zh-CN}/serverSettingDescriptions.ts` | The same default as the server's description |

| Text | English | 中文 |
| --- | --- | --- |
| `notConfigured` | Choose the router's model to start routing. | 选择路由器的模型后，路由即可开始工作。 |
| new `setup.router.turnOnFirst` | Turn on Model Routing first, then choose the model. | 请先开启模型路由，再选择模型。 |
| `decisions.emptyOffHint` | Turn on Model Routing above. | 请先在上方开启模型路由。 |

With the last text, the empty list's Go to Configuration link has no purpose while off: the switch is in the header on every tab. Remove it there.

## Documents

`docs/model-routing-contract.md` § 3 (the default, "Not configured" and what the page shows), `autobyteus-server-ts/docs/modules/model_routing.md` (Settings table), `autobyteus-web/docs/settings.md` (Header and Configuration) and `GLOSSARY.md:1018-1019` ("on by default").

## Walk

| UC | Path | Outcome |
| --- | --- | --- |
| UC-9 | Absent, no launch → `OFF` → switch off and usable, controls disabled with the line | As required |
| UC-10 | `setModelRoutingEnabled(true)` → `ROUTER_NOT_SET` → switch on, Configuration, notice, controls usable. `enabled` is false, so no router request | As required |
| UC-11 | `setRouterLaunch` → no reason → on | As today |
| UC-12 | `false` → `OFF`; the launch keys stay | As today |
| UC-13 | The rule above, over the five rows | Routing is the same in each |

Passing through: the cross-node "Model Routing is off on node N" comes from `enabled` and is unchanged. It also appears when that node's switch is on without a model, as today.

## Tests

- **Server unit:** the five UC-13 rows plus an unreadable stored value (read as never set), each checked for `enabled` and `reason`.
- **Web:** fresh node (AC-9), turning on (AC-10), off with a saved model, both languages. Change "VIS-003 … on but not set", which expects a disabled switch.
- **F-874-01:** a test that starts with no router folder and uses the real `ModelRouterAgent` as the folder's owner; today's tests pass the path as text. The folder exists when the check runs, no run is created, and a refused check still writes nothing.
- **F-874-02:** `status()` with a saved `true` while `OFF` and while `ROUTER_NOT_SET` reports `true`, and the mode still reports `false`. The page shows it on and disabled, also after a reload.
- **Isolated app:** AC-9…11 on a fresh data folder, with a reload and a restart. AC-12 with seeded settings, comparing the released v1.5.20-beta.1 with this build. No paid calls.
- Part 1's results stay valid: part 2 doesn't touch the router's run.
