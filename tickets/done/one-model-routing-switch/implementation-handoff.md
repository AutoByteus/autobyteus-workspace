# Implementation Handoff — one-model-routing-switch (autobyteus-675)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch`, branch
`codex/one-model-routing-switch`, rebased onto `origin/personal` `1131b41003` (autobyteus-677 merged, after autobyteus-18's `9bc64adff5`; first refreshed
from `a6fbab07eb` to `812221a828`, which includes autobyteus-546's `0c7f18de9d`). Every rebase was clean; the
migration registry is untouched (675 adds no migration). Target `origin/personal`. Not pushed. No release.

**Task Done-when (carried):** "one switch exists; when it is on the router chooses in both situations; the usage-limit
switch is gone; the router answers a switch request in a built-server test; the founder approved the router text
(delegated) and the 'off' behaviour; docs updated; merged into personal. No release."

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review not selected (`Medium` /
  `Low`, rule "Architecture Design Complete with task_size=Small or Medium and architectural_risk=Low" →
  implementation engineer).
- Requirements doc: `tickets/in-progress/one-model-routing-switch/requirements-doc.md` (SR-002, DEC-001…007)
- Investigation notes: `tickets/in-progress/one-model-routing-switch/investigation-notes.md` (E-01…E-12)
- Solution revision record: `tickets/in-progress/one-model-routing-switch/solution-revision-record.md` (SR-002)
- Design spec (required on every route): `tickets/in-progress/one-model-routing-switch/design-spec.md`
- Supplemental task artifacts: `handoff-implementation.md`
- Design review report: `N/A — not applicable` (independent architecture review not selected)
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: N/A (initial)

## Current Implementation Summary

`AUTOBYTEUS_MODEL_ROUTING_ENABLED` (`readModelRoutingEnabled`) is the one switch.

- **On:** unchanged autobyteus-32/646 behaviour, and the router now answers switch requests: the template lists
  `submit_runtime_switch` and has the "Switch requests" section exactly as the design's Data Contract writes it.
- **Off:** as before autobyteus-646. The usage-limit detector publishes nothing (one info log line), so the exhaustion
  view remembers nothing and the switch listener is never reached; the delegation's exhaustion verdict is not applied
  (the resolver passes the exhaustion port to the usability check only with the delegation's `routing`, null while off),
  so an exhausted default starts and no history layer is asked.
- **Removed:** `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED` (key constant, reader, normalizer, writer, settings
  registration), `usageLimitSwitchEnabled` in `modelRoutingStatus`, the `setUsageLimitSwitchEnabled` mutation, the
  page's row, its mutation document, type field, generated types, demo operation entry and en/zh-CN copy. A stored value
  is left in `.env` (no migration, DEC-004).
- **Page:** one switch; its description says what on and off mean (en, zh-CN).

- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/one-model-routing-switch/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-002`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section / evidence reference: design-spec.md § Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 36 files, most of them removals, three gates, one template, page
  row, docs and tests. No new subsystem, contract, persisted shape or migration. The gate needed no second switch
  read and no callback across owners (the escalation trigger).
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes` (below)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| W1 | Off: a usage limit publishes nothing; the run stays in Error with the runtime's message | `run-events/detectors/usage-limit-detector.ts` (`enabled()` dependency, read in `observe` before the turn is marked handled); `compositions/run-events-composition.ts` wires `readModelRoutingEnabled` | Unit (detector W1 case) + e2e UL-07 |
| W2 | On, router set: the router answers with `submit_runtime_switch`; switch `chosenBy: model_router` | `built-in-agents/templates/model-router/agent-config.json` (+ tool), `agent.md` (description, intro, "Switch requests"); existing `ModelRouter.requestSwitch` → `ModelRoutingSessions.submitSwitch` | e2e UL-03; unit `model-router-tools.test.ts` |
| W3 | On, router does not answer in 40 s: history decides, router failure recorded | unchanged `FallbackChooser` / `ModelRouter.carry` | e2e UL-14 |
| W4 | On, router not set: history decides | unchanged | e2e UL-01, UL-02, UL-04…UL-12 now run this way (routerFailure "the Model Router is not active (the router has no runtime/model)") |
| W5 | Off: a delegation whose default is exhausted starts on it | `launch-preferences/launch-usability-check.ts` (`exhaustion` moved from a constructor dependency to a per-check input); `collaborator-launch-resolver.ts` passes `routing ? exhaustion : null`; `collaborator-definition-catalog.ts` gives the resolver `PROCESS_RUNTIME_EXHAUSTION`; `team-membership-planner.ts` passes `null` (it never had one) | Unit (resolver W5 case) + e2e UL-13 |
| W6 | On, exhausted default: skipped, router, else history | unchanged; exhaustion tests now run with routing on | Unit `collaborator-launch-resolver-exhaustion.test.ts`; e2e UL-06, UL-11 |
| W7 | On, no default (32's case) | unchanged | existing unit/e2e model-routing tests |
| W8 | A stored `USAGE_LIMIT_SWITCH_ENABLED=false` is read by nothing | key removed from code and from settings registration | release-note item for Delivery |
| W9 | The page: one switch, on/off explained (en, zh-CN); Configuration unchanged | `ModelRoutingSetup.vue` (row removed), `ModelRoutingManager.vue` (handler removed), `modelRoutingSettings.ts` en/zh-CN | Web spec + rendered check (below) |
| Listener | Reads the one switch at each event (it may have been turned off after publishing) | `usage-limit-switch-listener.ts` (doc/log text), composition wires `readModelRoutingEnabled` | existing listener unit tests |
| Status/GraphQL | `usageLimitSwitchEnabled` and `setUsageLimitSwitchEnabled` gone | `model-router.ts`, `api/graphql/types/model-routing.ts`, `model-routing-settings.ts`, `server-settings-service.ts`; web `types/modelRouting.ts`, `graphql/mutations/modelRoutingMutations.ts`, `generated/graphql.ts`, `demo/graphql/unreachable-operations.json` | e2e `beforeAll` asserts the status has no such key; probe MRD-01 too |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Server: `src/model-routing/model-routing-settings.ts`, `src/services/server-settings-service.ts`,
  `src/model-routing/services/model-router.ts`, `src/api/graphql/types/model-routing.ts`,
  `src/compositions/run-events-composition.ts`, `src/run-events/detectors/usage-limit-detector.ts`,
  `src/run-events/listeners/usage-limit-switch-listener.ts`, `src/launch-preferences/launch-usability-check.ts`,
  `src/agent-collaboration/collaborators/{collaborator-launch-resolver,collaborator-definition-catalog}.ts`,
  `src/agent-team-execution/membership/team-membership-planner.ts`,
  `src/built-in-agents/templates/model-router/{agent-config.json,agent.md}`.
- Web: `components/settings/model-routing/{ModelRoutingSetup,ModelRoutingManager}.vue`,
  `graphql/mutations/modelRoutingMutations.ts`, `types/modelRouting.ts`, `generated/graphql.ts`,
  `demo/graphql/unreachable-operations.json`, `localization/messages/{en,zh-CN}/{modelRoutingSettings,serverSettingDescriptions}.ts`.
- Docs: `autobyteus-server-ts/docs/modules/{model_routing,run_events}.md`, `autobyteus-web/docs/settings.md`, `GLOSSARY.md`.
- Tests: unit `run-events/usage-limit-detector`, `launch-preferences/launch-usability-check`,
  `agent-collaboration/collaborators/collaborator-launch-resolver-exhaustion`, `model-routing/model-router-tools`;
  web `ModelRoutingManager.spec.ts`, `modelRoutingPresentation.spec.ts`; e2e
  `tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` (UL-03/13/14 new or rewritten, all cases now with
  Model Routing on), `usage-limit-switch-peer-run.e2e.test.ts` (beta turns Model Routing on);
  `autobyteus-web/tests/e2e/model-routing-decisions-probe.mjs` (MRD-01 checks one switch).

## Important Assumptions

- **Fallback binding not gated (deviation from Change Scope, by its own Ownership rule).** The design's Change Scope
  says `configureFallbackLaunch` answers `null` while off. The resolver asks it only after an exhausted skip
  (`fallbackLaunches`), and an exhausted skip now exists only with the delegation's `routing`. A switch read there
  would be a second read per delegation, which design § Ownership ("the resolver's `routing` is the one decision per
  delegation") and the escalation trigger rule out. So the binding is unchanged, with a comment saying why it is only
  reached while on; the W5 unit case proves `fallbackLaunch` is not called while off.
- The detector checks the switch before it marks the turn handled, so a turn's late `ERROR_CLASSIFIED` after the
  switch is turned on can still publish once for that turn. That is the switch read "at each event".
- `FallbackChooser.askRouter` and `ModelRouter.requestSwitch` keep their own "Model Routing is off" answer (design:
  `FallbackChooser` is a reader); with the listener gated it is reached only if the switch is turned off between the
  event and the request.
- Dead copy removed in the touched copy files: `settings.modelRouting.setup.switch.{label,explanation,peerNote}` and
  `setup.router.explanation` were unused anywhere (grep), and their text described only the old single situation.

## Known Risks

- With Model Routing on, a delegation default the runtime's own report shows blocked (U4b) is skipped as `blocked`, not
  as exhausted, so it goes to the router and then the inherited launch, not to history; only a remembered exhaustion
  brings history in. This is 646's existing behaviour while on, unchanged here. UL-06 and UL-11 therefore set the
  scripted Codex to report nothing used up before delegating, so the remembered exhaustion is what they test.
- Not gated, by the design's Change Scope: autobyteus-646's backend-side pieces still run while off. Codex errors carry
  `error_kind: usage_limit` (R-13), and Antigravity's backend reads its runtime's limits after a terminal error to send
  `ERROR_CLASSIFIED` (R-16, `configureModelBlockedReading`). Nothing reaches the person from them (no client frame, no
  notice); off, only the detector, which publishes nothing, listens. If "off = completely as before" must also cover
  that one limits read per Antigravity terminal error, it is a Solution Designer decision.
- The peer e2e's first run failed (IMP-05): with Model Routing on, beta reads its runtimes per delegation; the scripted
  Codex reported its window used up, so the worker's Codex default was skipped as `blocked` and, with no router and no
  inherited launch on a peer, the start was refused. That is 646's behaviour while on (the item above), unchanged. The
  fixture now has `reported: false` (turns fail on the limit while the limits read does not show it yet), so ULP-01
  still tests a limit reached mid-run.
- W8 is a behaviour change for a node that stored `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false` with Model Routing on:
  its runs now switch at a limit. Delivery should put it in the release notes (DEC-004).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: narrowing when existing 646 code runs; wiring an existing tool.
- Reviewed root-cause classification: two independent switches gating overlapping behaviour (E-01, E-02, E-10, E-12).
- Reviewed refactor decision: `No Refactor Needed` (one small move: exhaustion became a per-check input of the
  usability check so the resolver's `routing` decides it).
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: see Important Assumptions (fallback binding).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (the setting's reader/normalizer/writer,
  the mutation, the page row and handler, the type field, four unused copy keys)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: None (the fallback-binding point follows the
  design's own Ownership rule; see Important Assumptions)
- Changed source implementation files stayed within size guardrails: `Yes` (largest touched:
  `server-settings-service.ts` 465, `collaborator-launch-resolver.ts` 376; no file grew past 500)
- Notes: —

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` for data files; the removed `.env` key is left as text (`Directly Usable — No
  Migration`, DEC-004).
- Design-spec decision reference: § Persisted Data / State Transition Decision
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence: nothing reads the key; the settings service lists an unregistered non-sensitive key as a custom
  setting (E-09).
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Fresh worktree: `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-web codegen:local` built the server
  (`dist/`) and regenerated `generated/graphql.ts` (only the removed mutation's 40 lines went).
- E2E runs used `env -i PATH HOME=<temp> TMPDIR USER` (my shell carries the founder's live `AUTOBYTEUS_*` settings).

## Checks Run

Commits on `1131b41003`: implementation `c37f4bc023`, peer e2e fixture `799bcf62ba`, comment reflow `ac3008af04`,
handoff and evidence on top. Earlier they were `891a36f7b1`/`ff5ed9d1fa`/`9ce6bf1f68` on `812221a828` (IMP-01…07), then
`b40b5969e2`/`a5e8d4e4fd`/`c30994905d` on autobyteus-18's `9bc64adff5` (IMP-08…10). IMP-11…14 re-ran the affected
checks on autobyteus-677's `1131b41003`; 677's changes to `run-events-composition.ts` and the switch listener (notice
publication) merged cleanly beside this ticket's switch reads.
Evidence: `tickets/in-progress/one-model-routing-switch/evidence/implementation/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | 891a36f7b1 | macOS 26.5.2, node 22.23.1 | server src + tests | all | Pass | IMP-01-server-typecheck.log | "test-file errors: 971 in 298 files (baseline 971 in 298 files)", "PASS" |
| IMP-02 | `pnpm -C autobyteus-server-ts test:unit` | 891a36f7b1 | same | whole server unit suite | all | Pass | IMP-02-server-unit.excerpt.log, IMP-02-server-unit.full.log | "Test Files  1123 passed \| 5 skipped (1128)", "Tests  9361 passed" |
| IMP-03 | `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-web codegen:local` | working tree = 891a36f7b1 | same | web types, generated GraphQL | Status/GraphQL | Pass | (console; generated diff in the commit) | typecheck "PASS"; `generated/graphql.ts` −40 lines, only `setUsageLimitSwitchEnabled` |
| IMP-04 | `env -i … RUN_USAGE_LIMIT_SWITCH_E2E=1 pnpm exec vitest run tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` | working tree = 891a36f7b1, built | same; built server, scripted Codex/AutoByteus/AGY | detector, listener, chooser, router switch request + template tool, resolver exhaustion, status | W1, W2, W3, W4, W5, W6, Status | Pass (14/14) | IMP-04-usage-limit-built-server-e2e.log, IMP-04-usage-limit-built-server-receipt.json | "Tests  14 passed (14)"; receipt `UL-03.records[0].chosenBy` "model_router"; `UL-14.records[0].routerFailure` "no valid answer within 40 seconds" |
| IMP-05 | `env -i … RUN_USAGE_LIMIT_PEER_E2E=1 pnpm exec vitest run tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts` | ff5ed9d1fa content (fixture + test), built 891a36f7b1 | same; two built servers | peer-started run's switch with beta's Model Routing on | W4, W6 on a peer | Pass (2/2) after the fixture fix; first run failed (see Known Risks) | IMP-05-usage-limit-peer-e2e.log | "Tests  2 passed (2)" |
| IMP-06 | `env -u ELECTRON_RUN_AS_NODE pnpm -C autobyteus-web test:nuxt --run`; the three guards | 9ce6bf1f68 | same | whole web nuxt suite | W9 | Pass | IMP-06-web-suite-and-guards.log | "Test Files  830 passed (830)", three "Passed" |
| IMP-07 | Rendered check, `pnpm dev` with a clean env | 9ce6bf1f68 | same; AutoByteus browser tab 1280×900 | Model Routing page | W9 | Pass | IMP-07-rendered-check.md, IMP-07a…d PNG | one switch; the description text; zh-CN text; 390 px no overflow |
| IMP-08 | typecheck + `pnpm -C autobyteus-server-ts build` (incl. built-in agents smoke) | c30994905d (rebased) | same | server src/tests, template copy | all | Pass | IMP-08-rebased-typecheck-build.log | "PASS", "build exit=0", "Built-in agents bootstrap smoke check passed." |
| IMP-09 | `vitest run tests/unit/{agent-execution,run-events,model-routing,launch-preferences,agent-collaboration/collaborators,standalone-agent-run-root,agent-team-execution,remote-collaboration}` | c30994905d | same | 18's and 675's areas | all | Pass | IMP-09-rebased-focused-unit.log | "Test Files  284 passed \| 4 skipped (288)" |
| IMP-10 | IMP-04 and IMP-05 again on the rebased build | c30994905d | same | as IMP-04/05 | as IMP-04/05 | Pass (14/14, 2/2) | IMP-10-rebased-usage-limit-switch-built-server.log, IMP-10-rebased-usage-limit-switch-peer-run.log | "Tests  14 passed (14)"; "Tests  2 passed (2)" |
| IMP-11 | typecheck + build + `pnpm -C autobyteus-web codegen:check` | ac3008af04 (on 1131b41003) | same | server, template copy, generated GraphQL | all | Pass | IMP-11-677-typecheck-build-codegen.log | "PASS", "build exit=0", "autobyteus-web/generated/graphql.ts is current." |
| IMP-12 | `vitest run tests/unit/{agent-execution,run-events,model-routing,launch-preferences,agent-collaboration,standalone-agent-run-root,agent-team-execution,remote-collaboration,built-in-agents} tests/app-data-migrations` | ac3008af04 | same | 677's and 675's areas, migration registry | all | Pass | IMP-12-677-focused-unit.log | "Test Files  419 passed \| 4 skipped (423)" |
| IMP-13 | IMP-04 and IMP-05 on the 677 base, built | ac3008af04 | same | as IMP-04/05 | as IMP-04/05 | Pass (14/14, 2/2) | IMP-13-677-usage-limit-switch-built-server.log, IMP-13-677-usage-limit-switch-peer-run.log | "Tests  14 passed (14)"; "Tests  2 passed (2)" |
| IMP-14 | web typecheck, whole nuxt suite, three guards | 605ea0d6c9 (code = ac3008af04) | same | web | W9 | Pass | IMP-14-677-web.log | "PASS" (baseline 85 in 35 files); "Test Files  832 passed (832)"; three "Passed" |

Not run by me (left to API/E2E): the decisions probe (`pnpm -C autobyteus-web test:e2e:model-routing-decisions`, MRD-01
changed), a live router on a real runtime, the integration suite (`test:integration`; no shared record shape changed).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Settings → Model Routing, header and Configuration tab.
- Approved references: design-spec.md W9 (one switch; on/off in plain words, en + zh-CN; Configuration unchanged).
- Existing design system and adjacent surfaces reviewed: the page's header switch and status strip, unchanged.
- Surface used: `pnpm dev` (TESTING.md / README) with the inherited `AUTOBYTEUS_*` variables removed, fresh
  development data root.
- States, layouts, viewports, interactions inspected: off (fresh node), switched on through the page (router not set:
  status line), zh-CN, 390×844.
- Issues found and corrected: none.
- Check IDs with evidence, remaining limitations: IMP-07. The 390 px view was measured in a same-origin iframe over the
  page (the tab cannot be resized); the tab row scrolls sideways at that width, as before this change.

## Downstream Coverage Hints / Suggested Scenarios

- A real router on a real runtime answering a switch request (test-vault keys, `AUTOBYTEUS_TEST_VAULT`): the design
  allows the scripted router (done in UL-03); a live run would show a real model following the new section.
- The two-server peer e2e (`RUN_USAGE_LIMIT_PEER_E2E=1`) with beta's Model Routing on, and once with it off (the copy on
  beta stays in Error).
- `pnpm -C autobyteus-web test:e2e:model-routing-decisions` (MRD-01 now checks one switch and the status keys).
- Server Settings with a stored `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false`: listed as a custom setting, deletable,
  and switching follows Model Routing only (W8).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The peer e2e and the decisions probe were updated but not run by me (see Checks Run).
- Live-model routing of a switch request, if API/E2E judges the scripted router insufficient.
