# API/E2E Coverage Investigation — autobyteus-675 (ONE Model Routing switch)

The plan. Results, scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-002; DEC-001…007)
- Investigation Notes: `investigation-notes.md` (E-01…E-16)
- Solution Revision Record: `solution-revision-record.md` (SR-002)
- Design Spec (required on every route): `design-spec.md` (SR-002; Data Contract W1…W9)
- Supplemental Task Artifacts: `handoff-implementation.md`; `follow-ups.md` (FU-001)
- Design Review Report: `N/A — not applicable` (Medium/Low, direct route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — direct low-risk route` (lightweight self-review in the handoff)
- Code Review Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: the implementation engineer's direct handoff (IR-001)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch`, branch `codex/one-model-routing-switch`, base `origin/personal` `1131b41003`. Code: `c37f4bc023`, `799bcf62ba`, `ac3008af04`; docs `605ea0d6c9`, `e788e74172`. `git diff --name-only ac3008af04 HEAD` lists only ticket files, so every implementation check run on `ac3008af04` ran on the code under test.

**Task Done-when (carried):** "one switch exists; when it is on the router chooses in both situations; the usage-limit switch is gone; the router answers a switch request in a built-server test; the founder approved the router text (delegated) and the 'off' behaviour; docs updated; merged into personal. No release."

## Current Requirement And Design Basis

The requirements doc carries decisions, not numbered ACs; the design's Data Contract Validation rows W1…W9 are the behaviour to prove, and serve as the acceptance criteria here:

- W1 off: a run at its usage limit stays in Error with the runtime's message; no event, nothing remembered, no switch.
- W2 on, router set: the router gets a switch request and answers with `submit_runtime_switch` in the 40 s budget; switch `chosenBy: model_router`.
- W3 on, router silent/failing: history decides after 40 s, with the router's failure recorded.
- W4 on, router not set: history decides.
- W5 off: a delegation whose default is remembered exhausted starts on it.
- W6 on: the exhausted default is skipped → router → else history.
- W7 on: no default → router (autobyteus-32, unchanged).
- W8 a node with a stored `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false`: the key is read by nothing, listed as a custom setting (deletable), and switching follows Model Routing only (a behaviour change, DEC-004).
- W9 the page: one switch, on/off explained (en, zh-CN); status and GraphQL without `usageLimitSwitchEnabled` / `setUsageLimitSwitchEnabled`.
- The router's instructions: the "Switch requests" section exactly as the design writes it; `submit_runtime_switch` in its tools.

## Supported Scenarios And Real Usage

- Designer scenarios covered: W1…W9 (design § Data Contract Validation).
- Real-use scenarios added from investigating the implemented behavior:
  - W8 on data a released build wrote: the founder's nodes run v1.5.x betas that have the old switch; a node that turned it off has the line in its `.env`, written by the release's own `setUsageLimitSwitchEnabled`. Real trigger: the update starts this build on that data root.
  - W2 with a real model as router: the router text is new and the router is a real model in use; the scripted router (UL-03) proves the wiring, not that a model follows the text within 40 s.
  - The page after the update with Model Routing on (the decisions probe's real stack): one switch, no usage-limit row.
- Designer scenarios recorded as unsupported/contrived: none.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| Detector publishes only while on (W1) | Changed | design Change Scope; `usage-limit-detector.ts` | UL-07 (built server); detector unit |
| Switch listener reads Model Routing (W2–W4) | Changed | `run-events-composition.ts` | UL-01…UL-12, UL-03, UL-14 |
| Delegation's exhausted verdict only with `routing` (W5/W6) | Changed | `collaborator-launch-resolver.ts`, `launch-usability-check.ts` (`exhaustion` now a required per-check input) | UL-13, UL-06, UL-11; whole server unit + integration (required input of an owner tests call) |
| Router template: tool + "Switch requests" (W2) | Added | `agent-config.json`, `agent.md` | UL-03 (scripted), live router case |
| Usage-limit setting, status field, mutation, page row, copy, generated types | Removed | design Data Contract | search for stale tests; MRD-01; demo operation coverage; fresh-start build |
| Stored old key (W8) | Changed (read by nothing) | DEC-004 | durable stored-key setup + settings listing; released-data upgrade |
| Page description (W9) | Changed | `modelRoutingSettings.ts` en/zh-CN | IMP-07 rendered (reused), MRD-01 |
| Antigravity backend's limits read after a terminal error, Codex `error_kind` | Preserved (not gated, Known Risk) | handoff Known Risks | noted; Solution Designer's call, not a test gap |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | detector gate, listener gate, resolver exhaustion | unit tests (IMP-12), built-server UL e2e (IMP-13) | stale constructions of `LaunchUsabilityCheck.check` outside the focused folders | whole unit + integration suites |
| API / transport / contract | Yes | GraphQL status field and mutation removed | UL `beforeAll`, MRD-01 | the demo's operation list; generated types in the release build | demo coverage spec + demo build; fresh-start build |
| Frontend component / state | Yes | one switch, copy | web suite (IMP-14), IMP-07 | — | MRD-01 on the real stack |
| Browser integration / user journey | Yes | Settings → Model Routing | IMP-07 (old base, same page files) | rendering on the final base | decisions probe |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | same page | as above | — | as above |
| Desktop shell / Electron-specific integration | No | (packaging only through the generated types) | — | the release build | fresh-start build |
| Process / lifecycle | Yes | the router's run answering within 40 s | UL-03/UL-14 scripted | a real model's turn time and obedience | gated live router case |
| Persisted-data transition | Yes | `.env` key left behind | none durable | a released build's line; listing; switching ignoring it | durable stored-key setup; released beta.4 data |
| Worker / queue / distributed coordination | Yes | the routing queue, peers | UL-14; peer e2e (IMP-13) | — | — |
| External integration | Yes | real router runtime (Claude) | none | as Process | live router case |

## Project Execution Discovery

- Assigned task worktree / workspace: above.
- Project type and runtime stack: pnpm monorepo; Node 22 server (`autobyteus-server-ts`, built `dist/app.js`), Nuxt/Electron web (`autobyteus-web`).
- Project testing guideline path(s): `TESTING.md` (root). No closer `TESTING*.md` on the changed paths.
- Conflicting, missing, or unclear project instructions: none.
- Changed build-input paths: `autobyteus-web/generated/graphql.ts` → fresh-start build required (API-07).
- Required environment variables or secrets available: Yes. Test vault READY (`provider.anthropic.api-key` configured); no values read.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Test layers / Choosing the path | layers and rules | a required input of an owner tests construct → whole unit + whole `test:integration`; a removed setting/field → search every layer; GraphQL operation change → demo coverage spec + demo build; both typechecks |
| `TESTING.md` § Fresh-start build | build-input list | clone `--no-local`, frozen install, `build:electron:mac -- --arm64`, verify steps |
| `TESTING.md` § Test vault | live keys | `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` on the command with the gate; a server started with it reads the vault |
| `AGENTS.md` (root) | keys only from the vault | never from `.env` or the environment |
| `usage-limit-switch-built-server.e2e.test.ts` header | gate and command | `env -i PATH HOME=<real temp> TMPDIR USER RUN_USAGE_LIMIT_SWITCH_E2E=1 pnpm exec vitest run …` |
| `model-routing-decisions-probe.mjs` header | real-stack probe | needs a current server build; owns its nodes, frontend and temp root |
| `docs/isolated-app-instances.md` | released build instance | `pnpm --silent isolated-app start --app /Applications/AutoByteus.app --data-root <dir>` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server (test-owned) | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build`; started by each suite | scripted Codex / LM Studio / AGY | "Server listening" + GraphQL | suite `afterAll` |
| Released v1.5.15-beta.4 instance | worktree root | `isolated-app start --app /Applications/AutoByteus.app --data-root /private/tmp/api675/b4-root` | the installed app, isolated | JSON `ok:true`, `/graphql` | `isolated-app stop`; remove the root |
| This build on beta.4's data | `autobyteus-server-ts` | `node dist/app.js --data-dir <root>` with `AUTOBYTEUS_*` removed | — | `/rest/health` | SIGTERM; remove the root |
| Fresh clone | `/private/tmp/api675/fresh` | `git clone --no-local`, `pnpm install --frozen-lockfile`, desktop build | ~17 min | exit codes | remove the clone |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Usage limits | `codex-usage-limit-app-server.mjs`, `agy-failure-cli.mjs` | synthesized | suite temp root |
| Router model | scripted LM Studio (UL-03/14); live Claude through the vault (API-03) | throwaway HOME and `CLAUDE_CONFIG_DIR` under the node root | suite temp root |
| A stored old key | the node's `.env`; beta.4's own mutation | never the founder's node or `~/.autobyteus` | owned roots removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration` (the `.env` line left as text; DEC-004).
- References: design § Persisted Data / State Transition Decision; handoff § Persisted Data Transition Check.
- Representative existing data: a data root written by the released v1.5.15-beta.4 with the usage-limit switch turned off and Model Routing on through its own GraphQL.
- Evidence planned: this build starts on it; the key is listed as a custom, deletable setting; status has no `usageLimitSwitchEnabled`; Model Routing stays on; no migration record added by this ticket. Switching with the stored key present: the built-server e2e node keeps the key in its `.env` for every case.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` UL-01…UL-14 | W1–W6 on a built server | W1–W6, W9 status | Needs Update (add W8 and a live router case) | IMP-13 14/14 | API-02, API-03 |
| `tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts` | a peer-started run switches with beta's routing on | W4/W6 on a peer | Still Valid | IMP-13 2/2 on `ac3008af04` | reuse |
| `tests/e2e/model-routing/model-routing-delegation.e2e.test.ts` MR-01…09 | routing on/off for delegations; router tools `arrayContaining` | W7; the resolver path | Still Valid | resolver changed (exhaustion input) | rerun (API-08) |
| `autobyteus-web/tests/e2e/model-routing-decisions-probe.mjs` MRD-01…08 | page on a real stack; MRD-01 one switch | W9 | Still Valid (updated by implementation, not run) | — | run (API-05) |
| `autobyteus-web/tests/e2e/model-routing-settings-probe.mjs` | Runtimes tab | — | Out Of Scope (no switch rows) | grep | none |
| unit: detector, usability check, resolver exhaustion, router tools, listener, fallback chooser | W1, W5, W6, template | all | Still Valid | IMP-12 | whole suite rerun (API-01) |
| stale references to the removed key/field/mutation in any layer | — | — | None found (grep of tests, probes, docs) | search | none |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-00 | all | typecheck/build/codegen, focused unit, UL 14/14, peer 2/2, web suite + guards, rendered page | Reused | IMP-11, IMP-12, IMP-13, IMP-14, IMP-07 | IMP-11…14 ran on `ac3008af04` = the code under test. IMP-07 ran on an older base, but `ModelRoutingSetup.vue`, `ModelRoutingManager.vue` and the copy files are unchanged since; MRD-01 re-renders the page on the final base |
| API-01 | W5/W6 (required input) | whole server unit suite; whole `test:integration` | Existing Test | `pnpm -C autobyteus-server-ts test:unit`; `test:integration:prepare` then `test:integration` | `LaunchUsabilityCheck.check` gained a required `exhaustion` input; TESTING.md asks for both whole suites; IMP-12 was focused folders on this base |
| API-02 | W1–W6, W8, W9 status | built server, scripted runtimes | Durable (updated) | UL file with the node's `.env` holding `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false` for every case, plus UL-15 (settings listing, deletable) | W8 has no durable proof; with the key present every "on" case proves it is ignored |
| API-03 | W2 (router text) | built server, live Claude router (vault) | Durable (gated live) | UL-16 with `RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER=1` and the vault | a real model answering a switch request from the new instructions within 40 s |
| API-04 | W8, persisted data | released v1.5.15-beta.4 data → this build | Temporary Probe | isolated beta.4: `setUsageLimitSwitchEnabled(false)`, `setModelRoutingEnabled(true)`; stop; this build on the same root: settings, status, delete | a released installer cannot be driven from the repository test suite; the durable part (switching with the key present) is API-02 |
| API-05 | W9 | real stack + headless Chrome | Existing Test | `pnpm -C autobyteus-web test:e2e:model-routing-decisions` | MRD-01 changed and was not run |
| API-06 | removed GraphQL operation | demo operation coverage | Existing Test | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/mobileBuildChecks.spec.ts`; `autobyteus-ios/scripts/prepare-demo-web.sh --build` | TESTING.md row for GraphQL operations; `unreachable-operations.json` changed |
| API-07 | build inputs | fresh-start desktop build | Journey | fresh `--no-local` clone of HEAD, frozen install, `build:electron:mac -- --arm64`, the two verify steps | `autobyteus-web/generated/graphql.ts` is a build input |
| API-08 | W7, resolver | built server, scripted AGY router | Existing Test | `env -i … RUN_AGY_FAILURE_E2E=1 … vitest run tests/e2e/model-routing/model-routing-delegation.e2e.test.ts` | the resolver now decides exhaustion by `routing`; MR covers delegations with routing on and off |

- Test progress log needed: Yes.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-02 (UL-15) | `autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` | W8: a stored old opt-out must stay ignored by later changes |
| API-03 (UL-16) | same file, gated live | the router text's behaviour on a real model; repeatable with the vault |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-02 | same file, `TestNode.create` | write `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false` into the node's `.env` | every other case then runs on a node that opted out before 675 |

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Peer e2e with beta's Model Routing off | same detector code as UL-07 on one node; the peer adds no gate | low | No | none |
| Signing, notarization, other OS builds | need the release runner | none for this change | No | — |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Fallback binding not gated while off (Change Scope said gate it) | none — reached only after an exhausted skip, which needs `routing`; the W5 unit case and UL-13 prove it is not used while off | handoff Important Assumptions | — |
| Antigravity's limits read after a terminal error still runs while off | Unclear (Solution Designer's call, already raised in the handoff) | handoff Known Risks | Solution Designer, through delivery's report |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (UL file)
- Reroute Required Before Validation Execution: `No`
