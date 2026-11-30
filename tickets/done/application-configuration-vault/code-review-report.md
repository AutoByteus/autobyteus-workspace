# Code Review Report — application-configuration-vault (autobyteus-37)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-001, Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (read where the design cites it: F-02, F-05, F-07)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec Reviewed As Context: `design-spec.md` (SR-002, Ready)
- Supplemental Task Artifacts Reviewed As Context: `prototype/application-configuration-contract.prototype.test.ts` (as the source of the lifted tests), `follow-ups.md` (FU-001…FU-005)
- Relevant Solution Revision IDs: SR-001, SR-002
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass; notes N-1, N-2, residual risks)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review` (round 1 was `Full Review` of IR-001 at `988ad83bf8`)
- Review Scope Evidence (round >1): the delta `d0cf8498a4..3c4bf50d4c` outside `tickets/` touches only the files of CR-001 and CR-002. It untracks the 12 `autobyteus-application-backend-sdk/dist/` files and changes `application-configuration-value-store.ts` (+2/-4), `api/rest/application-configuration.ts` (+2/-2) and `useApplicationConfiguration.ts` (+2/-1). No spine, shared interface or data shape changed beyond typing the PUT body with its existing contract type. Round-1 evidence for every other check carries forward.
- Trigger: Local Fix IR-002 (commit `abefd291fd`; handoff pointer `3c4bf50d4c`) for CRR-001 CR-001, CR-002
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Coverage Investigation / Execution Coverage Report / API/E2E Revision Record: N/A (implementation review)
- Delivery Revision Record: N/A
- Failing Scenario IDs / Commands / Evidence: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Five packages, a new manifest contract and SDK context member, a new vault consumer, the worker's whole output path, a new persisted table and a package-removal hook (diff read in full; 39 changed source files). Confirmed.

## Review Scope

- Changed implementation and behavior reviewed: every source change between `445f5f2c9f` and `988ad83bf8`: sdk-contracts (`application-configuration.ts`, `index.ts`, `manifests.ts`), backend-sdk `index.ts`, devkit validator, server bundles (manifest, model, provider), `application-platform/configuration/*` (service, value store, secrets owner), secret-management consumer and catalog, engine (protocol, client error passthrough, frame writer, capability handler, launcher, backend host, context factory, worker entry, bridge client, output redactor, worker secret), catalog transition removal step, runtime wiring and REST contract, REST route and error mapping, web composable, section, field input, gate, panel mount, REST client move, localization; docs and glossary; the committed build output.
- Tests read proportionately: redactor unit test, real-worker integration test and its fixture application, service integration test (W2-W8), transition-service tests, REST route tests, web composable/section/gate specs (names and key assertions).
- Explicit exclusions: Studio E2E, the whole `test:integration` and server E2E suites, standalone host with fields, and the model-run byte search (API/E2E, listed in the handoff). The evidence screenshots were not reopened; the handoff's IMP-10 statements were accepted for the rendered check.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes. Typed fields declared in `application.json`; Studio fills, saves and gates entry; secrets only in the vault and only shown as set/not set; the backend reads values and resolves a secret at the moment of use with the host's application ID; no resolved value leaves the worker in any frame, log or crash output; package removal removes the secrets.
- Design-spec behavior map verified against the implementation: Yes (table below; each row traced in code, not from the handoff).
- Design review report and round confirmed: ARCH-REV-002 Pass; N-1 (remember passed through `ApplicationBackendHost`) and N-2 (keep `JsonLineFrameWriter` queue/limits/drain) both implemented.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | `application-manifest.ts` l.432 allows `configurationFields`, l.484 calls `parseApplicationConfigurationFields`; devkit `application-root-validator.ts` l.108, l.136-145; shared parser `application-configuration.ts` l.287-405 (strict keys per kind, secret default refused l.302, default validated l.384, duplicate keys l.400) | — |
| BEH-002 | Confirmed | Panel mounts `ApplicationConfigurationSection` and feeds `configuration.gateInput` (`ApplicationLaunchSetupPanel.vue` l.191, l.296, l.314); `buildLaunchSetupGateState` adds loading/load error/saving/save error/dirty/readiness reason (`applicationSetupGate.ts` l.43-101); service readiness codes (`application-configuration-service.ts` l.202-254) | — |
| BEH-003 | Confirmed | View carries `secretState` only (service l.211-221); the typed secret lives in the composable's draft and the PUT body only (`useApplicationConfiguration.ts` l.69-72, l.117-120 rebuilds drafts after save/reset); server wraps it in `SecretValue` (service l.98) | — |
| BEH-004 | Confirmed | `context.configuration` (`application-handler-context-factory.ts` l.52-63) → bridge `params.input` `{key}` only → `ApplicationEngineContextCapabilityHandler` uses its own `applicationId` (l.66-77) → `readForBackend`/`resolveSecretForBackend` (service l.115-136, declaration checked first) → `ApplicationConfigurationSecrets.resolve`; typed codes cross both ways (engine client l.264-271; bridge client l.90-91) | — |
| BEH-005 | Confirmed | Redactor created first in `application-worker-entry.ts` l.36-43; every frame builder names its app-data members: response `result` (l.60), error `error.message` (l.64-68), notification `params.topic`/`params.payload` (l.48-52), capability `params.input` and WebSocket `params.frame`/`params.reason` (bridge client l.17-18). These match the DS-003 closed list and `protocol.ts` l.140-176 (`publishedAt`, `action`, `sessionId`, `code` are protocol). No other `writeFrame` or `process.stdout/stderr` use in `worker/` (grep). Frames go through `JsonLineFrameWriter` with the unpatched write (redactor l.51-52; writer queue/limits unchanged, N-2). Text pass on both patched streams (l.84-94); crash handler (l.77-82) | — |
| BEH-006 | Confirmed | `runPackageTransitionExclusive`: `commitAndRecover` returns `transitionPlan.removedApplicationIds` (transition l.108, l.177); step runs only for `kind === "remove"`, after the try/rollback block and before `finalizeAfterCommit` (l.125-128); service l.142-153 uses `listSecretReferencesOfExisting`/`deleteSecretRowsOfExisting` (`withExistingDatabase`/`withExistingTransaction`, A-14), never throws | — |
| BEH-007 | Confirmed | Secret default refused by the shared parser; pack writes only bundle files (unchanged) | — |
| BEH-008 | Confirmed | Same service built in `build-application-platform-runtime.ts` l.119-124 for both hosts; no rows → defaults and `NOT_SET` without a vault call (`stateOf(null)` l.53; `listRows` via `withExistingDatabase` creates nothing) | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 / SCN-007 | BEH-001, BEH-007 | Contract | Author | Declare settings; update a package | `application.json`, `autobyteus-app validate/pack`, import/reload | Normal | DS-005 | Field-named diagnostic or parsed fields | Requirements SCN-001/007 | Supported Normal Scenario | Use |
| SCN-002 / SCN-003 / SCN-004 | BEH-002, BEH-003 | User | Studio user | Configure before entry; set, rotate, remove a key | Setup page; in-app Configure panel | Normal | DS-001 | Gate and value-free state | Requirements SCN-002…004 | Supported Normal Scenario | Use |
| SCN-005 | BEH-004 | System | App backend | Use settings | Any handler/hook | Normal | DS-002 | Snapshot / `ApplicationSecret`; typed errors | Requirements SCN-005 | Supported Normal Scenario | Use |
| SCN-006 | BEH-005 | System | Agent / buggy handler | Tool resolves a key; a handler returns or prints it | App tool call, query, notification, WebSocket, console | Explicit Edge (buggy handler) | DS-003 | Only the marker leaves the worker | Requirements SCN-006 (by the user's constraint) | Supported Explicit Edge Scenario | Use |
| SCN-008 | BEH-006 | Operational | Studio user | Uninstall an app | Settings → packages → Remove | Normal (+ vault-unavailable alternate) | DS-004 | Secrets gone; values kept; re-import `Not set` | Requirements SCN-008 | Supported Normal Scenario | Use |
| SCN-009 | BEH-008 | Operational | Developer | Run standalone | `autobyteus-app dev/start` | Normal | DS-002 | Defaults, `NOT_SET` | Requirements SCN-009 | Supported Normal Scenario | Use |
| C-REPO | — | Contract | Repository hygiene | Generated SDK output is not tracked | `pnpm prepare:shared` builds `autobyteus-application-backend-sdk/dist/` | Normal | Commit `4b04d9097a` (CR24-F01 "untrack generated SDK dist/") removed it from git; `package.json` `files`/`exports` point at the build output | The repository tracks sources only for this package | Base `445f5f2c9f` tracks no `backend-sdk/dist`; other SDK `dist/` folders are untracked in this worktree (`git status`) | Supported Normal Scenario (engineering contract) | Use |
| C-DEPS | — | Contract | Design Principles 7, 16 | No dead code in new files; a required collaborator is not optional with a silent fallback | — | — | — | — | design-principles.md | Engineering contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-01 | Commit `c48c04d05b` adds 12 generated files under `autobyteus-application-backend-sdk/dist/` (`index.js`, `.d.ts`, maps, two module builds) | C-REPO | Any build (`pnpm prepare:shared`, `test:integration:prepare`) rewrites these files | They are build output of `src/`; tracked, they go stale with the next `src` change and every build dirties the worktree. A prior review had them untracked for this reason (CR24-F01, `4b04d9097a`). The handoff says untracked build outputs "are not part of the commits", which this contradicts | `git diff --name-status 445f5f2c9f..HEAD -- autobyteus-application-backend-sdk`; `git show 4b04d9097a -s` | Promote | This ticket | CR-001: remove them from the index (`git rm -r --cached autobyteus-application-backend-sdk/dist`) |
| CAND-02 | `ApplicationConfigurationValueStore` takes `platformStateStore?` and falls back to `new ApplicationPlatformStateStore()` per access | C-DEPS | Construction | Every construction passes it (`build-application-platform-runtime.ts` l.122; both integration tests): the fallback is unreachable in a new file, and if a caller ever omitted it the store would silently use a separately constructed platform state store instead of failing | grep of `new ApplicationConfigurationValueStore` (3 sites, all pass it) | Promote | This ticket | CR-002: make the dependency required and drop the getter fallback. The same pattern in older stores (`application-launch-override-store.ts` l.73-78) is untouched and not a finding |
| CAND-03 | `ApplicationConfigurationSaveRequest` (sdk-contracts l.131-133) is exported and used nowhere; the REST route redeclares the PUT body inline (`Body: { changes?: ApplicationConfigurationChange[] }`) and the composable builds `{ changes }` untyped | C-DEPS | — | Two representations of the PUT body contract; the named one is dead | grep: only its definition | Promote | This ticket | CR-002: type the route body and the composable's PUT body with it (or remove it) |
| CAND-04 | A frame member not in the app-data list could carry app data | SCN-006 | Buggy handler | Checked every frame builder in `worker/` and `protocol.ts`: the remaining members (`jsonrpc`, `id`, `method`, `error.code`, `params.capability/operation/action/sessionId/code/publishedAt`) are host- or protocol-owned; `code` is a number, `publishedAt` is set by the factory | grep and read listed under BEH-005 | Reject | — | No gap |
| CAND-05 | A secret could be written before `remember` runs | SCN-005/006 | Resolve | The value arrives on stdin; `resolveSecret` calls `rememberSecret` before returning the wrapper; no other code holds the result; frames built earlier cannot contain it | Context factory l.56-62 | Reject | — | Not reachable |
| CAND-06 | Unhandled promise rejections bypass the crash handler | SCN-006 | App code rejects without a catch | Node 22 default `--unhandled-rejections=throw` raises it as `uncaughtException`, which the handler prints through the text pass | Node default; worker installs no `unhandledRejection` listener (grep) | Reject | — | Covered |
| CAND-07 | Host logs the resolve result or the PUT body | BEH-003/005 | Save, resolve | Engine client writes `{id,result}` to stdin only (l.258-260); no request-body logging in server src (grep); vault events carry consumer IDs | grep `request.body`/logger | Reject | — | No path |
| CAND-08 | `Symbol.hasInstance` on `ApplicationConfigurationError` (commit `f96dd4a221`) is an undesigned mechanism | SCN-005 | Author's bundled backend catches `instanceof ApplicationConfigurationError` | A self-contained bundle carries its own class copy; the bridge throws the host's. Matching by `name` + valid `code` is the smallest fix; documented in the custom-application guide and recorded in the handoff | sdk-contracts l.167-187; contracts test | Reject | — | Reasoned implementation choice, not a defect |
| CAND-09 | Composable load has no stale-response guard when `applicationId` changes | SCN-002 | Route change | The panel's existing slot load has none either (panel l.300-345); the panel is per application route | Panel code | Reject | — | No supported multi-load race shown; consistent with the owner |
| CAND-10 | Integer/number secrets inside app data numbers stay visible (`{count: 1234}` with secret `1234`) | SCN-006 | App converts a secret to a number | A transformed copy; requirements Non-Goals and design Risks accept it | requirements Non-Goals; design Risks | Reject | — | Accepted non-goal |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | Pass | Feature / No Design Issue Found; the extension points named (bridge, platform state store, consumer pattern, shared parser) are the ones used | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | No behavior-defining supplements; prototype walks W1-W10 lifted into the service integration, redactor and real-worker tests | — |
| Data-flow spine inventory clarity and preservation under shared principles | Pass | DS-001…DS-005 traced in code (Basis table); call order matches the spines, including DS-004's position after `commitAndRecover` and before `finalizeAfterCommit` | — |
| Ownership boundary preservation and clarity | Pass | Service is the one entry for REST (`ApplicationConfigurationRestContract` Pick), bridge (launcher deps Pick) and removal (transition deps Pick); only `ApplicationConfigurationSecrets` uses the consumer (grep `applicationConfiguration"` in src) | — |
| Off-spine concern clarity | Pass | Shared validator in contracts; value-free error mapping in the secrets owner; localization strings only in the web catalogs | — |
| Existing capability/subsystem reuse check | Pass | `ApplicationPlatformStateStore`, `SecretManagementService` + catalog, context-capability bridge, error-code passthrough, `JsonLineFrameWriter` (extended with `writeLine`, not bypassed) | — |
| Reusable owned structures check | Pass | One parser/validator used by server, devkit and web (`findConfigurationDraftIssues` calls `validateApplicationConfigurationValue`) | — |
| Shared-structure/data-model tightness check | Pass | Discriminated unions per kind/action. Round 2: the PUT body has one representation, `ApplicationConfigurationSaveRequest`, used by the route (`Body: Partial<…>`) and the composable (`satisfies`) (CR-002 resolved) | — |
| Repeated coordination ownership check | Pass | Save order and compensation in one place (service l.83-112); removal policy in one place | — |
| Empty indirection check | Pass | `ApplicationConfigurationSecrets` owns allocation, mapping and removal policy; REST/bridge/transition dependencies are `Pick`s of the owner; `WorkerOutputRedactor` combines frame writing and stream patching (one choke point) | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | Three server files of one feature; redactor and worker secret in their own files; web split into composable / section / field input / REST client | — |
| Ownership-driven dependency check | Pass | Transition → service `Pick` (no package-owner dependency, AFB-003); engine → service `Pick`; web → contracts + REST only; IMP-12 architecture tests pass | — |
| Visible dependencies check (Core Principle 16) | Pass | The vault provider lookup is the designed one and meets the three conditions (A-10, `requireService()` throws). Round 2: `ApplicationConfigurationValueStore` takes a required `{ platformStateStore }` and has no fallback (CR-002 resolved; all three constructions pass it) | — |
| Authoritative Boundary Rule check | Pass | No caller reaches the store or the secrets owner beside the service (grep of constructors and imports: only the runtime builder and tests construct them) | — |
| File placement check | Pass | `application-platform/configuration/` beside `launch-configuration/`; worker files under `application-engine/worker/`; web files under `components/applications/setup/`, `composables/`, `utils/application/` | — |
| Flat-vs-over-split layout judgment | Pass | Readable; no artificial layers | — |
| Interface/API/query/command/service-method boundary clarity | Pass | `getView`/`saveChanges`/`readForBackend`/`resolveSecretForBackend`/`removeSecretsOfRemovedApplications`; host ID + key only; `WorkerFrameWriter(frame, appDataMembers)` | — |
| Naming quality and naming-to-responsibility alignment check | Pass | Names follow the glossary (configuration field, secret field, secret state, secret reference widened, redaction marker); "application configuration" vs "launch configuration" kept apart | — |
| No unjustified duplication of code / repeated structures in changed scope | Pass | Panel fetch helper moved to `applicationRestClient.ts`, not copied | — |
| Patch-on-patch complexity control | Pass | Three code commits; `f96dd4a221` is a contained follow-on fix with a test | — |
| Dead code removed in the touched files and modules (Core Principle 7) | Pass | Round 2: the store fallback is gone, `ApplicationConfigurationSaveRequest` is used, and `git ls-files autobyteus-application-backend-sdk/dist` is empty (CR-001, CR-002 resolved) | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Tests are named by AC/W walk; the redactor test asserts value-level redaction, protocol members untouched for `1234`/`2`, Buffers, crash output and N-2 limits; the real-worker test byte-searches both logs and the data folder | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | One fixture application drives the real-worker test; service tests share one builder | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | Pass | Three existing test doubles extended for the new required context member; AFB Vue count 11 → 13 | — |
| API/E2E readiness for the next workflow stage | Pass | Fixture app, coverage hints and the remaining suites are listed in the handoff | — |

## Source File Size And Structure Audit

Effective non-empty lines (raw `wc -l` in parentheses for the files near the limit).

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sdk-contracts/src/application-configuration.ts` (new) | 0 | 357 (405) | Pass | New file, one feature contract | Pass | Pass | OK | — |
| `server .../configuration/application-configuration-service.ts` (new) | 0 | 237 | Pass | New | Pass | Pass | OK | — |
| `server .../configuration/application-configuration-secrets.ts` (new) | 0 | 88 | Pass | New | Pass | Pass | OK | — |
| `server .../configuration/application-configuration-value-store.ts` (new) | 0 | 85 | Pass | New | Pass | Pass | OK (CR-002 resolved) | — |
| `server .../worker/application-worker-output-redactor.ts` (new) | 0 | 119 | Pass | New | Pass | Pass | OK | — |
| `server .../worker/application-worker-secret.ts` (new) | 0 | 19 | Pass | New | Pass | Pass | OK | — |
| `server .../api/rest/application-configuration.ts` (new) | 0 | 30 | Pass | New | Pass | Pass | OK (CR-002 resolved) | — |
| `server .../utils/application-manifest.ts` | 447 | 451 (489) | Pass | +5/-1 | Pass | Pass | OK | — |
| `server .../providers/file-application-bundle-provider.ts` | 453 | 455 (494) | Pass | +2 | Pass | Pass | OK | — |
| `server .../runtime/build-application-platform-runtime.ts` | 339 | 355 | Pass | +16 | Pass | Pass | OK | — |
| `server .../worker/application-worker-host-bridge-client.ts` | 93 | 113 | Pass | +26/-5 | Pass | Pass | OK | — |
| `server .../services/application-catalog-transition-service.ts` | 177 | 187 | Pass | +12/-2 | Pass | Pass | OK | — |
| Other changed server files (engine client, frame writer, protocol, handler, launcher, backend host, context factory, worker entry, contracts, route error, index, models, catalog, secret-id) | — | all < 280 | Pass | each ≤ +19 | Pass | Pass | OK | — |
| `web .../ApplicationLaunchSetupPanel.vue` | 496 (534) | 492 (529) | Pass (not grown) | +9/-14 | Pass | Pass | OK | — |
| `web .../setup/ApplicationConfigurationFieldInput.vue` (new) | 0 | 184 | Pass | New | Pass | Pass | OK | — |
| `web .../setup/ApplicationConfigurationSection.vue` (new) | 0 | 87 | Pass | New | Pass | Pass | OK | — |
| `web .../composables/useApplicationConfiguration.ts` (new) | 0 | 174 | Pass | New | Pass | Pass | OK | — |
| `web .../utils/application/applicationSetupGate.ts` | 78 | 107 | Pass | +37/-5 | Pass | Pass | OK | — |
| `web .../utils/application/applicationRestClient.ts` (new), localization catalogs, devkit validator, backend-sdk index | — | < 230 | Pass | small | Pass | Pass | OK | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Optional key under manifest v5; required context member (clean cut, three test doubles updated) |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules (Core Principle 7) | Pass | CR-001, CR-002 resolved in IR-002 |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | `Not Affected`: table created on first write (`ensureTableForWrite`); reads tolerate its absence (`hasTable`) |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | A row of the other kind is ignored by reads and replaced by the next save, as the data contract states |
| Approved transition mechanics match the reviewed design | Pass | No migration |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-application-backend-sdk/dist/**` (12 files, commit `c48c04d05b`) | ObsoleteFile (generated output tracked) | Untracked again in `abefd291fd`; `git diff --name-only 445f5f2c9f HEAD \| grep /dist/` is empty | — | Resolved (CR-001) |
| `ApplicationConfigurationValueStore` getter fallback `?? new ApplicationPlatformStateStore()` | DeadCode / silent fallback | Removed in `abefd291fd`; dependency required | — | Resolved (CR-002) |
| `ApplicationConfigurationSaveRequest` (sdk-contracts) | UnusedHelper (type) | Now used by the route `Body` and the composable's PUT body | — | Resolved (CR-002) |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: new manifest key, backend API, REST routes, vault consumer, worker redaction.
- Files or areas likely affected: already updated in this change: `docs/custom-application-development.md`, server `docs/modules/{applications,application_engine,secret_management}.md`, `autobyteus-web/docs/applications.md`, SDK READMEs, `GLOSSARY.md` (read; consistent with the code, including the app-data member list and the `instanceof` note). Delivery syncs again after API/E2E.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (digits-only secret vs JSON frames) | Confirmed | Implemented as designed: value-level redaction of app-data members only; numbers, booleans, null and protocol members untouched (redactor l.103-115, l.117-134); redactor tests with `1234` and `2`; real worker with `1` and `1234` keeps answering (handoff IMP-07) |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

- Overall score: 9.52 / 10 (simple average; not the decision rule)
- Pass bar applied: every category ≥ 9.4 (the user's standing bar).

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| `1` | `Data-Flow Spine Inventory and Clarity` | 9.6 | All five spines implemented in their designed call order; DS-004 placed exactly where the reviewed sequence requires | — | — |
| `2` | `Ownership Clarity and Boundary Encapsulation` | 9.5 | One service owns configuration; one owner per vault consumer; host owns application identity; redactor is the single output owner | — | — |
| `3` | `API / Interface / Query / Command Clarity` | 9.5 | Subject-owned methods, host ID + key only, typed value-free errors, `WorkerFrameWriter(frame, appDataMembers)` makes the app-data contract explicit at every call site | — | — |
| `4` | `Separation of Concerns and File Placement` | 9.5 | Files match owners; panel shrank; no file near the limit grew materially | — | — |
| `5` | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | 9.5 | Discriminated unions, one validator for three hosts; round 2: one named PUT-body contract used by both sides (CR-002 resolved) | — | — |
| `6` | `Naming Quality and Local Readability` | 9.5 | Glossary-aligned names; comments state why (e.g. removal before the finalizer) | — | — |
| `7` | `API/E2E Readiness` | 9.5 | Fixture app with every kind and every leak path; coverage hints concrete | Studio/standalone journeys still to run (expected) | — |
| `8` | `Runtime Correctness And Behavioral Fidelity` | 9.5 | Save order with compensation, readiness rules, kind-mismatch rows ignored, removal never throws, redaction verified member by member | — | — |
| `9` | `No Backward-Compatibility / No Legacy Retention` | 9.6 | Clean cut on the context member; no version branches | — | — |
| `10` | `Cleanup Completeness` | 9.5 | Panel helper moved, stale doc line fixed; round 2: generated SDK `dist/` untracked again, dead fallback removed, unused type now used (CR-001, CR-002 resolved) | The value store's `platformStateStore` getter now only returns the dependency (a harmless one-line accessor, not a finding) | — |

## Findings

None open. CR-001 and CR-002 (CRR-001) were resolved in IR-002 (`abefd291fd`) and verified in round 2; see `code-review-revision-record.md` CRR-002.

- CR-001 (generated backend-SDK `dist/` committed): resolved. `git ls-files autobyteus-application-backend-sdk/dist` is empty. `git diff --name-only 445f5f2c9f 3c4bf50d4c | grep /dist/` is empty.
- CR-002 (dead store fallback; unused PUT-body type): resolved. `ApplicationConfigurationValueStore` takes a required `{ platformStateStore }` with no fallback. The route uses `Body: Partial<ApplicationConfigurationSaveRequest>` and the composable sends `{ changes } satisfies ApplicationConfigurationSaveRequest`. The handoff's IR-002 checks ran on `abefd291fd`, which is the code reviewed here, so I did not rerun them: both typechecks pass at baseline, the service, real-worker and REST route tests pass (18), and the web composable and application component specs pass (46).

## Follow-ups

- Follow-ups this review added: None. FU-001…FU-005 checked: each is outside this ticket and the delivered design is as good without it (FU-005 is header copy for settings-only apps, a product wording decision).

## Classification

- None (Pass). Round 1 was `Local Fix` (CR-001, CR-002), resolved.

## Recommended Recipient

- API/E2E Engineer (`/api_e2e_engineer`, from `get_handoff_rules`: "implementation review passes and the cumulative package is ready for API, end-to-end, and executable coverage work"). Implementation Engineer gets the informational pass notification.

## Residual Risks

- The unrelated `tickets/done/kimi-tool-stream-visibility/...` log modification is no longer present in the worktree (IR-002) and was never committed.
- API/E2E still owns the Studio journeys, the standalone host with fields, the model-run byte search, and the whole `test:integration` and server E2E suites (see the handoff).
- Accepted by design and still true in code: output written outside `process.stdout/stderr.write` (`fs.writeSync(1, …)`, child processes with inherited stdio) is not redacted (ASM-001); over-redaction of very short secrets inside app data; transformed copies not redacted.
- The crash handler exits only after the stderr write callback; if stderr is already closed the callback may not run. No supported scenario produces that while the worker is otherwise healthy.

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-002)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.52 average; every category 9.5-9.6 (≥ 9.4 bar).
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the security-critical parts (redaction member list, frame integrity, crash path, secret custody, save order and compensation, removal placement and `withExisting…` use, host-derived identity) were checked in code and hold. Round 2 verified the two cleanup fixes; no new issue in the delta.
