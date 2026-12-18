# Code Review Report: autobyteus-874 round 2 (failure-origin review)

## Review Round Meta

- Review entry point: `API/E2E Failure-Origin Review`. No full source audit and no scorecard.
- Current review round / revision: 1 / `CRR-001`. Prior result: `N/A`.
- Review scope: `N/A` (failure-origin round)
- Trigger: API-REV-001, Fail (81.4%), from `/api_e2e_engineer`
- Worktree / branch / commit: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-874-remove-routing-switch`, `design/autobyteus-874-remove-routing-switch`, `a84b7564a6` (base `cb2d159339`)
- Read as context: `requirements-doc.md`, `design-spec.md`, `follow-ups.md`, `api-e2e-execution-coverage-report.md`
- Relevant revisions: SR-011, SR-012, IR-002, API-REV-001. Architecture review and delivery: `N/A`.
- Failing cases: API-07c (AC-10, UC-11), API-07d (AC-9a, UC-12)
- Failure evidence: `evidence/API-07-settings.log`, `API-07-rejected.png`, `API-07-saved-on.png`, `API-07-saved-off.png`, `API-07-zh-disabled.png`, `API-08-upgrade.log`
- Checks run by this review: none. Code was read at `a84b7564a6` and compared with the base; the recorded evidence settles both causes.

## Routing Classification Review

- Task size `Small`, architectural risk `Low`, direct route.
- Independent source review required by the classification: `Failure-origin exception`
- Correction required: none. Both repairs stay inside Model Routing and its settings page. The Solution Designer reconfirms this when revising the design for F-874-02.

## Behavior Basis

| UC / AC | Status | Evidence |
| --- | --- | --- |
| UC-11 / AC-10: turn on, choose a model, routing is on | Confirmed as approved behavior | Real trigger: a person on a fresh node turns the switch on and picks an offered Codex model. The switch-first order (REQ-7, REQ-8) makes this the normal first setup. |
| UC-12 / AC-9a: switch off with a saved setup | Confirmed as approved behavior | AC-9a names auto-approve among the greyed-out controls, then says "the saved values still show". The text is not ambiguous. |

## Result

`Fail`. Both failures are real and neither is a test, fixture or environment problem. Overall classification: `Design Impact`, to `/solution_designer`.

| Finding | Classification | Owner | Pre-existing? |
| --- | --- | --- | --- |
| F-874-01 | `Local Fix` (implementation), carried with the design revision | `/implementation_engineer`, after the revision | Yes. It blocks in-scope AC-10, so it is this ticket, not a follow-up. |
| F-874-02 | `Design Impact` | `/solution_designer` | Yes. It blocks in-scope AC-9a, so it is this ticket, not a follow-up. |

## F-874-01: a fresh node refuses the first Codex router model

**Cause, confirmed.**

1. `model-routing-settings.ts` `setRouterLaunch` validates the choice with `workspaceRootPath: this.dependencies.workspaceRootPath()` before it writes anything.
2. `model-routing-composition.ts:48` supplies `agent.workspacePath()`. That only computes a path (`InternalWorkspaces.pathFor`).
3. The only `mkdir` of that folder is in `ModelRouterAgent.create()`, when the first router run starts.
4. Validation reads the Codex model list with that path as the working directory (`codex-model-catalog.ts:23-28`). The folder does not exist, so the spawn fails with ENOENT. The person sees "The model list of Codex App Server could not be read. Try again."

A run needs a saved model, and the save needs the folder that only a run creates. Trying again cannot help. In `API-07-settings.log` the same save fails twice, then succeeds after only the folder is created.

**Why it is an implementation defect.** The approved behavior and the validation rule are right. The validation context is unusable until a run has existed.

**Required outcome.**

- The router's workspace folder exists before the choice is validated.
- One owner creates it: `ModelRouterAgent` already owns the path and the `mkdir`. `create()` and the save path share that step, with no second `mkdir` elsewhere.
- Validation still runs. No router run or request starts, and nothing depends on an earlier Talk.
- A regression test starts with a missing folder and uses the real path owner. `model-routing-settings.test.ts:54` stubs the path as a string and the validator, so the unit tests could not show this.

**Design text to adjust.** `design-spec.md:157` says "`setRouterLaunch` stays as it is". Its rules do stay, but its `workspaceRootPath` dependency probably becomes an awaited "workspace ready" step. The revision should allow that.

## F-874-02: saved auto-approve shows as off while the switch is off

**Cause, confirmed.**

1. `readRoutingState()` returns `autoApprove: false` for `OFF` and for `ROUTER_NOT_SET`, without reading the stored setting.
2. `ModelRouter.status()` (`model-router.ts:153`) returns that `false` together with the stored `timeLimitMinutes` and `routerLaunch`.
3. `ModelRoutingManager.vue` draws the switch from `status.autoApprove`.

Auto-approve is therefore the only saved value hidden while off. The setting itself is kept: the log shows true, then false while off and after reload, then true once on again. There is no data loss.

**Why it is a design issue.** The code follows the design. `design-spec.md:163` ties auto-approve to `enabled`, and `:135` says "No new field". Neither says how the stored value reaches the page, so AC-9a cannot be met within the design as written.

**Decision needed: how the page gets the saved value.** Facts for that decision:

- The decisions about work do not use the status. `usageLimitAction` and the start route use `ModelRoutingMode.autoApprove`.
- `ModelRoutingManager.vue` is the only web reader of `status.autoApprove` (search of both packages).
- Smallest option: `status().autoApprove` reports the stored value, like the two fields beside it, and `ModelRoutingMode.autoApprove` stays effective. This needs no new field. The comments in `model-router.ts` and `autobyteus-web/types/modelRouting.ts`, which say false while off, change with it.
- Alternative: a separate stored-value field.

**To keep either way.**

- No approval or routing happens while off. `ModelRoutingMode` and `usageLimitAction` do not change.
- The control stays disabled while not effectively on.
- `ROUTER_NOT_SET` has the same hidden value. The design should say the saved value shows there too.
- Tests cover the status with a stored `true` in both off states, the page after a reload, and the effective mode still false.

## Review Gap Assessment

- This ticket took the direct route, so no source review ran and no earlier review result is corrected.
- F-874-01 needs a missing folder and a runtime that starts a process in it. The recorded unit tests stub both.
- F-874-02 was visible by comparing AC-9a with `design-spec.md:163`.

## Follow-ups

None added. Both findings belong to this ticket.

## Classification And Routing

- Classification: `Design Impact` (F-874-02), with a confirmed implementation `Local Fix` (F-874-01) in the same package
- Recommended recipient: `/solution_designer`
- Why one route: the two repairs touch the same files and design section. One revision lets implementation make both fixes once.
- After the fixes: source review of the delta, then API/E2E reruns API-07c and API-07d and whatever the delta touches.
- Residual risk: F-874-01 was proven with Codex. Other runtimes that start a process in the workspace to list models were not checked; creating the folder first covers them too.
- Still pending, unchanged: the required beta release after acceptance and merge (REQ-6, AC-8). No delivery now.
