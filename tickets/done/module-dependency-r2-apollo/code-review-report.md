# Code Review Report — autobyteus-98 Round 2 `module-dependency-r2-apollo`

## CRR-002: Failure-Origin Review of API-REV-001 (latest authoritative result)

- Review Entry Point: `API/E2E Failure-Origin Review`. Review Scope: `N/A` (failure-origin round). No scorecard.
- Trigger: API-REV-001 `Fail`. Two red cases in the whole mobile-shell run that AC-003 requires:
  - API-05: MSP-08 and MSP-16, the text previews.
  - API-05b: MSP-781-7, the sockets that should close after the phone is removed.
  - Product/test commit `f625bc712c` is unchanged since CRR-001. Evidence commits `48f774d5d9` and `6a518c6813`.
- Classification: Small / Low (unchanged). This review was user-selected.
- Reviewed:
  - `api-e2e-execution-coverage-report.md` (Cases, AC proof, Failure analysis), `api-e2e-coverage-investigation.md`, `api-e2e-revision-record.md`, `follow-ups.md` (FU-003, FU-004)
  - evidence: `API-05-offline.log` / `-500.png`, `API-05b-whole.log`, `-fixture.log`, `-history.log`, `-781.log` / `-page.png`, `API-05c-781.log`

### Common ground: the change has no causal path to either failure

- `git diff --stat ef4ec629c4 HEAD` changes no file under `autobyteus-web/components`, `autobyteus-web/tests`, `autobyteus-web/package.json` or `pnpm-lock.yaml`. The only product delta is CRR-001's: the key moved to a leaf file, and the HttpLink takes the same resolver directly.
- Neither failing path goes through the Apollo binding:
  - The Monaco editor's asset loader is a browser script fetch.
  - MSP-781-7 tracks application-page and feed WebSockets.
- The binding itself is proven on both surfaces. MSP-01 (API-05/05b) rendered the same 8 run IDs on the desktop and the paired production phone, with HTTP 200 on `ListWorkspaceRunHistory` and `ListCollaborationRootHistory`.

### F-1: MSP-08 and MSP-16, text previews, offline Monaco loader

- **Cause:** `components/fileExplorer/MonacoEditor.vue:9,123` calls `loader.init()` from `@monaco-editor/loader` with no `loader.config({ paths })`. So the editor loads from the loader's default public CDN (jsDelivr `monaco-editor@0.55.1`).
  - SR-004 requires a private network with loopback only, so that request fails with `ERR_INTERNET_DISCONNECTED`.
  - The preview then times out, and MSP-16 shows Error 500 (`API-05-offline.log`, screenshot).
- **Control:** API-05b served exactly those pinned assets locally and changed no application code or assertion. Both cases rendered their text (`API-05b-history.log`).
- **Origin:** a pre-existing dependency of the product on a public CDN, exposed by the required private network. It is not caused by this change, and no source review could have caught it.

### F-2: MSP-781-7, an old echo socket counted as live

- **Cause:** a fault in how the probe picks the sockets to check.
  - `tests/e2e/mobile-applications-781-cases.mjs:252-256` records every socket for the whole module.
  - At `:668-681`, MSP-781-7 ignores the timeout when its own echo does not answer (`.catch(() => undefined)`).
  - It then takes the latest entry per path across all earlier cases (`latest()`).
  - The code's own comment says a socket of a removed frame "never reports its close".
- **Evidence:** `API-05b-781.log` shows that the only echo socket recorded came from MSP-781-2 (`closedAt None`).
  - MSP-781-5 later restarted the node twice, which ends every connection to it. So that socket cannot have been live during MSP-781-7.
  - MSP-781-7 opened no fresh echo, and it still counted the old entry as "still open".
  - The sockets it did own (feed and notifications) closed within 12–13 ms, old HTTP access got 403, and Check cleared the session.
- **Control:** API-05c ran the stock probe for this case alone, inside the private network. A fresh echo opened, and all four sockets closed within 1 ms with 4403 and 403. The session was gone after Check.
- **Not established:** why MSP-781-7's click produced no fresh echo late in the full sequence. That is a probe sequencing problem after the restarts, and FU-004's suggested task covers it ("require the current frame to observe an echo … fix the interaction if it did not occur"). Nothing in the evidence shows that a removed phone kept live access.
- **Origin:** a pre-existing fault in the test's attribution, in unchanged test code. Not caused by this change.

### Is an in-scope AC blocked? No.

- AC-003 asks for startup to working Runs data on the desktop renderer and the production phone, with query, mutation and failure behavior unchanged. MSP-01 proves this on both surfaces through the real bound client, and the isolated whole Nuxt suite passed (7028).
- The two red cases test the editor's asset loading and the probe's socket bookkeeping. Neither is Apollo behavior, and their failures have direct causes outside the change.
- So both are follow-ups (ticket-scope), not this ticket's problem or a prerequisite.

### Review gap: none

CRR-001 stands with no finding or score change.

### Follow-ups

- FU-003 and FU-004 are already recorded and sent to the user. Both are urgent: TESTING's rule for the whole probe needs the run green. I added no new follow-up.

### Classification and route

- Pre-existing problems, unrelated to this change. No source or test fix in this ticket.
- Returned to `/api_e2e_engineer` with FU-003 and FU-004, to record MSP-08/16 and MSP-781-7 as out of scope.
- No rerun is needed. SR-004 still applies to any Nuxt run. The strict module-cycles check on the integrated commit is for Delivery.

---

## Review Round Meta (CRR-001)

- Review Entry Point: `Implementation Review`, round 1 (CRR-001)
- Trigger: the user asked for a code review of the refactoring. Implementation Engineer, IR-001, after IR-001 had already gone to API/E2E.
- Commits: base `ef4ec629c4`, product/test commit `f625bc712c`, HEAD `5b6140ea87` (only evidence and docs since `f625bc712c`)
- Requirements Doc Reviewed: `requirements-doc.md` (SR-001; UC-001..004, REQ/AC-001..003)
- Design Spec Reviewed: `design-spec.md` (SR-002), with `solution-handoff.md` (SR-004: network isolation for Nuxt runs)
- Architecture Review Reviewed: `design-review-report.md` / `architecture-review-revision-record.md` (ARCH-REV-001 Pass). It reviewed the design only, so it does not replace this review.
- Implementation Handoff Reviewed: `implementation-handoff.md`, `implementation-revision-record.md` (IR-001)
- Project guides applied: root `DESIGN.md` (rule 11, dead code), `TESTING.md`, `autobyteus-web/AGENTS.md`; the shared design principles
- Follow-ups file: `follow-ups.md` (FU-001, FU-002, both pre-existing and already reported to the user)

## Routing Classification Review

- `task_size`: Small. `architectural_risk`: Low. Confirmed by the diff: three small production files (98 / 11 / 7 non-blank lines) and one spec. Who creates, writes, reads, keeps or selects the client does not change.
- Selected route: direct API/E2E. This review is the user's addition; it does not reclassify the risk.
- Independent source review required by the classification: `No`. It was requested by the user.

## Review Scope

`Full Review` (round 1) of `ef4ec629c4..f625bc712c` under `autobyteus-web`:
- `utils/apollo/clientBinding.ts` (new)
- `utils/apolloClient.ts`
- `plugins/30.apollo.client.ts`
- `plugins/__tests__/apollo.client.spec.ts`

## Use Cases And Behavior Basis

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | The reader (`utils/apolloClient.ts:3`) and the plugin (`plugins/30.apollo.client.ts:7`) both import the key from the leaf `utils/apollo/clientBinding.ts`. The leaf's only import is `import type` from `@apollo/client/core` (IMP-11 parse: `T @apollo/client/core`). The reader no longer reaches the plugin. | — |
| UC-002 | Confirmed | Nuxt starts the plugin → `buildBoundApolloClient(resolver)` → `registerBoundApolloClient(nuxtApp, client)` writes the one field (`:87-92`). `getApolloClient()` reads `useNuxtApp()[KEY]` on every call and throws the unchanged message when the field is absent (`utils/apolloClient.ts:6-12`). No caching, no fallback, no second registration. | — |
| UC-003 | Confirmed (passing through) | `HttpLink({ uri: resolveGraphqlHttpEndpoint })` calls the production resolver for every request, so the endpoint is still read when each request is sent. Before, a wrapper `() => resolve()` made the same call. Apollo passes the operation as an argument, and the production closure ignores it. Link order, cache defaults and auth headers are unchanged. | — |
| UC-004 | Confirmed (passing through) | The `onError` handler and `credentialRefusalLink` (`:19-53`) are byte-identical to base. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001, AC-001 | Operational | Contributor | Import the client getter without loading the startup plugin | `utils/apolloClient.ts` | Normal | reader → leaf only | No `plugins ↔ utils` pair; no new pair | `requirements-doc.md` UC-001; IMP-03 | Supported Normal Scenario | Use |
| SC-2 | UC-002, AC-002 | System | Nuxt client start (desktop, browser, phone) | Bind one client per app and read it back | plugin → app field → getter | Normal | DS-2 | Same client every time; another app never gets it | Design DS-2 | Supported Normal Scenario | Use |
| SC-3 | UC-002, AC-002 | Contract | Getter on an app with no client bound | Fail loudly | `getApolloClient()` | Explicit Edge | DS-2 | The exact existing error | Requirements, UC-002 contract edge | Supported Explicit Edge Scenario | Use |
| SC-4 | UC-003/004, AC-003 | User | Runs or Projects user | Queries and mutations, failures and refusals | stores → getter → link chain | Normal / Explicit Edge | DS-3/DS-4 | Unchanged behavior | Requirements UC-003/004 | Supported Normal / Explicit Edge | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | `uri: resolveGraphqlHttpEndpoint` now receives Apollo's operation argument directly | SC-4 | Every operation | The resolver takes no parameters and ignores the argument; it still runs per request | Plugin `:100-106`; spec "resolves the endpoint on each request": two requests reach two URLs | Reject | — | Behavior identical |
| C-2 | The `#app` augmentation moved to a nested leaf. Is it still part of the type program, and is the key auto-imported? | SC-1/2 | Typecheck, Nuxt auto-import | Both users import the leaf. Nuxt auto-imports only top-level `utils/`, and `nuxt.config.ts` adds no `imports.dirs` | IMP-04 (production 0 errors); IMP-11 (no auto-import of the key) | Reject | — | Holds as designed |
| C-3 | The spec swaps `window` for a bare object, not `Object.assign(globalThis.window, …)` | SC-4 | Test only | The refusal branches read only `window.electronAPI`. The old `Object.assign` mutated the real jsdom window, and `unstubAllGlobals` never undid it. The new form leaks nothing | Spec `:76-108`; exact text and report assertions pass | Reject | — | Improvement, not a defect |
| C-4 | The getter's contract test lives in `plugins/__tests__` | SC-2/3 | — | The design allows this location (step 4) | Design-spec step 4 | Reject | — | Design-sanctioned |
| C-5 | `vi.spyOn(nuxt, 'useNuxtApp')` on the `#app` namespace: does it reach the real getter loaded with `importActual`? | SC-2 | Test only | If it didn't, the getter would return the real app's client and the A→B→A switch assertions would fail | IMP-16: the test passes with A, A, B, A and the exact unbound error | Reject | — | The proof works |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Use Cases table. The getter, registration and error text are unchanged. Endpoint read per request (C-1) | — |
| Matches approved supplements | 1 | N/A | None exist | — |
| Data contract followed | 2 | Pass | Field name `__boundApolloClient` and type `ApolloClient<NormalizedCacheObject>` unchanged. One literal in production (`clientBinding.ts:3`) | — |
| Persisted-data transition | 2 | N/A | Not Affected | — |
| Reusable owned structures | 2 | Pass | One key and one augmentation, in one owner | — |
| Shared-structure tightness | 2 | Pass | `NuxtAppLike` removed. The plugin narrows locally with `Pick<NuxtApp, typeof KEY>` instead of a parallel shape | — |
| Data-flow spine preserved | 3 | Pass | DS-2: same order (plugin builds and registers before mount; the getter reads the current app). DS-3/4: link chain unchanged | — |
| Off-spine concern clarity | 3 | Pass | The leaf holds no state and does no work | — |
| Task design health assessment present and preserved | 4 | Pass | The design names a "Boundary Or Ownership Issue". The implementation extracts exactly the field definition | — |
| Ownership boundaries (Principle 10) | 4 | Pass | The leaf owns the key and type; only the plugin writes the field; only the getter reads it for features; Nuxt holds the instance. No second owner | — |
| Existing capability reuse | 4 | Pass | The existing getter and plugin are kept | — |
| Repeated coordination ownership | 4 | N/A | No shared policy is involved | — |
| No duplication | 4 | Pass | `git grep` finds the key defined only in the leaf | — |
| Empty indirection (Principle 8) | 4 | Pass | The leaf is a definition, not a forwarding wrapper. It removes a named problem: the reader loading startup code | — |
| Authoritative Boundary Rule | 4 | Pass | The 84 callers still use the getter only | — |
| Dependency graph (Principle 11) | 5 | Pass | Project checker (IMP-03, tool `44a3c7001612a0df`, `--ticket` against `ef4ec629c4`): `plugins <-> utils` gone at depths 1/2/3, web 12/73/82 → 11/72/81, **new reciprocal folder pairs: 0**, `review: no finding`. Real imports match the plan: plugin → leaf, reader → leaf, leaf → external types only (IMP-11). Edges now point one way, from setup to utilities | — |
| Visible dependencies (Principle 13) | 5 | Pass | The existing, design-kept `useNuxtApp()` lookup runs after the plugin has registered. A missing client fails loudly. No `?? fallback` | — |
| Interface clarity | 6 | Pass | `buildBoundApolloClient(resolveGraphqlHttpEndpoint: () => string)`: one input shape (the dead string arm is removed). `registerBoundApolloClient(app, client)` unchanged in meaning | — |
| File responsibility | 7 | Pass | Each file has one owner: definition, accessor, installer | — |
| File placement | 7 | Pass | `utils/apollo/` sits next to the reader and is nested so Nuxt doesn't auto-import the internal key (design A3) | — |
| Flat vs over-split | 7 | Pass | One small new file, as the design asked | — |
| Naming (Principle 9) | 8 | Pass | `clientBinding`, `ApolloBinding`, `resolveGraphqlHttpEndpoint` say what they are | — |
| Patch-on-patch control | 9 | Pass | One atomic commit | — |
| Test scenarios and assertions aligned to requirements | 11 | Pass | AC-002: real getter via `importActual`, real registration of two clients, A, A, B, A, then the exact unbound error. AC-003: per-request endpoint, GraphQL and network error reporting, the INVALID / REQUIRED / browser refusal distinctions kept with exact text | — |
| Fixtures and structure coherent | 11 | Pass | A shared `ask` helper. `afterEach` restores mocks and globals, replacing per-test try/finally | — |
| No stale or compatibility-only tests | 11 | Pass | The old string-endpoint tests moved to callbacks | — |
| API/E2E readiness | 11 | Pass | IMP-16 isolated whole Nuxt suite: 7028 passed, 3 existing skips. The real-stack mobile-shell check stays with API/E2E under SR-004 | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `plugins/30.apollo.client.ts` | 108 | 98 | Pass | Pass | Pass | Pass | — | — |
| `utils/apolloClient.ts` | 11 | 11 | Pass | Pass | Pass | Pass | — | — |
| `utils/apollo/clientBinding.ts` | 0 | 7 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No re-export of the key from the plugin, no alias |
| No legacy behavior kept | Pass | — |
| Dead code removed (Principle 17) | Pass | The string-endpoint arm and its normalization, used only by tests, are removed (DESIGN rule 11). `NuxtAppLike` is removed |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None remaining.

## Docs-Impact Verdict

None. The getter's doc comment still names the plugin that binds the client. That is accurate and not an import.

## Additional Material Premise Validation (When Required)

ARCH-REV-001 premises (A1–A5) are confirmed by the code:
- A1: only tests used the string endpoint.
- A3: no auto-import of the key.
- A4: a narrow cast is needed on the Nuxt callback app.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall 10/10.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-001 (server typecheck needs a local SDK build) and FU-002 (Nuxt tests can reach host `localhost:8000`) are pre-existing, outside this change and already reported.

## Classification

`Pass`: no classification.

## Recommended Recipient

- `/api_e2e_engineer` (primary). It already holds IR-001; this result does not restart its validation.
- `/implementation_engineer` (informational).

## Residual Risks

- The real Nuxt startup and app selection on the desktop browser and the production phone (AC-003, MSP-01 within the mobile-shell suite) are proven only by API/E2E's real-stack run. Unit tests stub the app selection.
- SR-004 applies to every further Nuxt run.
- The strict module-cycles check on the integrated commit remains for delivery.

## Latest Authoritative Result

- Result: **`Pass`, 10/10**, with no findings. CRR-001.
- Reused, not rerun: IMP-03, IMP-04, IMP-11 and IMP-16, all on product code `f625bc712c`, which is unchanged since.
