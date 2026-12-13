# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/module-dependency-r2-apollo/requirements-doc.md` (SR-001, `e29838d7cf`)
- Upstream Investigation Notes: `tickets/in-progress/module-dependency-r2-apollo/investigation-notes.md` (A1–A5, measured baseline)
- Upstream Solution Revision Record: `tickets/in-progress/module-dependency-r2-apollo/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/module-dependency-r2-apollo/design-spec.md` (SR-002)
- Supplemental Task Artifacts Reviewed: `architecture-review-request.md`, `solution-handoff.md`, `follow-ups.md` (FU-001), `evidence/IMP-00`–`IMP-12`; implementation commit `f625bc712c`, used as evidence for the design's claims only (the code review stays with the code reviewer)
- Relevant Solution Revision IDs: SR-001, SR-002 (SR-003 adds the review request only)
- Architecture Review Revision Record: `tickets/in-progress/module-dependency-r2-apollo/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the user explicitly asked for an independent architecture review of Round 2 before finalization (request commit `c1fcc287ff`)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: base `ef4ec629c4`; implementation `f625bc712c`; worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r2-apollo`, branch `codex/module-dependency-r2-apollo`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: design-spec "Task size and architectural risk". It extracts one internal field declaration, with no change to who creates, writes, reads, retains or selects the client, and it lists the stop-and-reclassify conditions. The diff (`ef4ec629c4..f625bc712c`) bears this out: 3 production files (+9 new, 26 and 2 lines changed) and one spec.
- Independent Architecture Review required by the classification: `No`. The user requested it explicitly, and that overrides the classification route. This is not a routing inconsistency.
- Classification evidence or correction required: none. The classification holds.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: REQ-001 (one owner of the binding identity; the reader no longer reaches setup), REQ-002 (exactly one typed client per app, never silently created, replaced or shared), and REQ-003 (startup, per-operation endpoint and auth, and error and refusal handling preserved). DEC-001 authorizes this single round only. DEC-002 fixes the ownership of the name, not client lifetime.
- Relevant existing behavior and evidence confirmed: at base, `utils/apolloClient.ts:3` imported `BOUND_APOLLO_CLIENT_KEY` from `plugins/30.apollo.client.ts`, which also held `NuxtAppLike` and the `#app` augmentation. The getter at `utils/apolloClient.ts:6–12` throws a loud error when no client is bound. The plugin builds the link chain (credential refusal, error, auth, http) and registers the client before mount.
- Scope guardrail confirmed: In Scope is UC-001 and UC-002. UC-003 and UC-004 pass through unchanged. The 84 consumers, startup order, client lifetime, unrelated cycles and the checker are out of scope.
- Approved change, preserved behavior, and outside scope understood: yes.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.
- Use cases missing from the design: none. The unbound-app refusal (UC-002 contract edge), the cross-app separation, and the refusal and error paths (UC-004) all have spines.
- Statements about existing code opened at their cited lines: plugin:10–21 (key, augmentation, `NuxtAppLike`), plugin:23–120, plugin:31–65 (error and refusal links), accessor:6–12, and the A1 claim (no public consumers of the key beyond the plugin, its spec and the accessor). All hold. My grep found the key only in the leaf, plugin, accessor and spec, and found no import of `plugins/` from `utils/`.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-1) | Confirmed | None |
| UC-002 | Refactored | Pass | Pass | Pass (DS-2) | Confirmed | None |
| UC-003 | Passing through | Pass | Pass | Pass (DS-3) | Confirmed | None |
| UC-004 | Passing through | Pass | Pass | Pass (DS-4) | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `investigation-notes.md` (A1–A5, graph diagnostic) | Pass | Pass | Pass | Pass | Pass | None |
| `follow-ups.md` FU-001 (the server typecheck baseline fails on a clean install) | Pass | Pass | Pass | Pass. It is pre-existing on base: `IMP-05b-base` shows the same production error on `ef4ec629c4`, and it passes once the SDK is built (`IMP-05c`, `IMP-05d`). | Pass | None. It is not part of this ticket. |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec "Current-state read…" | None |
| Root cause explicit | Pass | Boundary/Ownership issue: the reader needs to know where the client is stored, not how it is built | None |
| Refactor decision explicit | Pass | "Refactor now" | None |
| Decision supported | Pass | Ownership map and dependency rules 1–4 | None |

## Data Contract Verdict

`N/A`. No stored or exchanged shape changes. The one shared "shape" is the typed optional field on `NuxtApp`, which keeps its value `'__boundApolloClient'` and its type `ApolloClient<NormalizedCacheObject>`. It now has one declaring owner, the leaf. Its writer is the plugin and its reader is the accessor (see Shared Structures).

## Persisted-Data Transition Verdict

`N/A`. No persisted data.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-1 (UC-001 import reach) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-2 (UC-002 start → register → read) | Pass | Pass | Pass (Nuxt owns startup order and the current app) | Pass | Pass | Pass | N/A | Pass |
| DS-3 (UC-003 operation through the bound client) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-4 (UC-004 error and refusal return) | Pass | Pass | N/A | Pass | Pass | Pass | Pass (return from DS-3 at the link chain) | Pass |

The plugin is a framework pattern. Its flow is drawn on DS-2, as Nuxt runs plugins and then mounts. It is not listed as a dependency, which is correct.

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Accessor `getApolloClient` | Pass | Pass | Pass | Pass | Consumers keep importing only the accessor, which is auto-imported (`IMP-11` shows `getApolloClient` in `.nuxt/imports.d.ts`). The key is not auto-imported, because `nuxt.config.ts` has no `imports.dirs` and nested `utils/apollo/` is not scanned. |
| Startup plugin | Pass | Pass | Pass | Pass | The builders are exported for the spec only, as before. |
| Binding leaf | Pass | Pass | Pass | Pass | Holds the key and its typing, with no state. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A shared name and type for the bound field | Pass | Pass | Pass | Pass | No existing holder other than the plugin. A1's direct-node transport serves a different subject. Putting the key in the accessor was rejected for a recorded reason: the writer would then depend on the framework lookup adapter. The reason holds. |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Field identity and type | `utils/apollo/clientBinding.ts:1–9` only (removed from plugin:10–21) | One owner | Pass | None |
| Writing the client | `plugins/30.apollo.client.ts` `registerBoundApolloClient` only | One owner | Pass | None |
| Holding the per-app instance | Nuxt app | One owner | Pass | None |
| Reading and rejecting a missing client | `utils/apolloClient.ts:6–12` only | One owner | Pass | None |

## Dependency Graph Verdict

Module graph of the current code: `node scripts/module-cycles/check.mjs --ticket`, which uses TypeScript 5.9.3 and the Vue SFC compiler and includes type-only imports. I ran it myself at `f625bc712c` against its merge-base with `origin/personal`. Web: D1 12→11, D2 73→72, D3 82→81 pairs. `plugins ↔ utils` is gone at D1, D2 and D3. There are 0 new reciprocal pairs, and it exited 0. This matches `IMP-03`. `IMP-01`/`IMP-02` show the file-level reach of the reader falling from 134 (131 value) other files to 1 (the leaf). The plugin's reach is unchanged.

The planned graph is explicit: `Pass`. Dependency rules 1–4 name every edge: leaf → `@apollo/client/core` (type) and `#app` (augmentation); plugin → leaf, `#app` (type); accessor → leaf, `#app`; spec → leaf and plugin. They also list the forbidden shortcuts: no plugin re-export, no direct field string, no cached app or client, no indirect route to setup. The process-wide lookup (`useNuxtApp()` field) meets Principle 13. It is set before mount, so nothing uses it before it is set. A missing client fails loudly, and the error is kept. It hides no loop: the leaf imports nothing local.

| Common Dependency Break | Adds/Extends | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No (it removes one) | `utils/apolloClient.ts:3` now imports `~/utils/apollo/clientBinding`. The checker reports 0 new pairs. | Cause: the field identity sat in the startup plugin. Move: it now sits in a leaf owned by neither end. | Pass |
| Back-edge against a spine | No | The reader → setup edge is removed. | Same as above | Pass |
| Shared/lower depending on higher | No | The leaf imports only an external type and `#app`. | — | Pass |
| Boundary bypass | No | Consumers still use only the accessor. The key is not auto-imported (`IMP-11`). | — | Pass |
| Hidden dependency (Principle 13) | No | The registration and lookup are unchanged, and the lookup fails loudly. | — | Pass |
| Unused or missing edge | No | Every edge serves DS-1 or DS-2. | — | Pass |

Each import claim in the design ("a leaf module", "no outbound runtime dependencies", "the reader reaches 1 other local file") was checked with the same checker and with grep: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `getApolloClient()` (unchanged) | Pass | Pass | Pass (the current app, implicit through Nuxt, as before) | Low | Pass |
| `buildBoundApolloClient(resolveGraphqlHttpEndpoint: () => string)` | Pass | Pass | Pass | Low | Pass. Removing the string arm, which only tests used, leaves one production callback. `uri: resolveGraphqlHttpEndpoint` is equivalent, because HttpLink calls `uri(operation)` and the extra argument is ignored. |
| `registerBoundApolloClient(nuxtApp: Pick<NuxtApp, typeof KEY>, client)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`. No port, adapter or wrapper is added. The narrow `nuxtApp as ApolloBinding` cast is designed (A4) and replaces the removed `NuxtAppLike`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `utils/apollo/` (binding leaf) | Pass | Pass | Pass | Pass | Holds only `clientBinding.ts`. |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The field key and its type | Pass | Pass | Pass | Pass | Name and type move together into one file. |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `NuxtApp[BOUND_APOLLO_CLIENT_KEY]?: ApolloClient<NormalizedCacheObject>` | Pass | Pass | Pass | N/A | Pass | `NuxtAppLike` is removed, and `Pick<NuxtApp, …>` derives from the one augmentation. |

Derived consumers listed with a decision (Principle 14): `Pass` (A1: the plugin, accessor and spec; no others). Domain words (Principle 9): `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `utils/apollo/clientBinding.ts` | Pass | Pass | N/A | Pass | |
| `plugins/30.apollo.client.ts` | Pass | Pass | Pass | Pass | It no longer declares the field. |
| `utils/apolloClient.ts` | Pass | Pass | N/A | Pass | One import line changed. |
| `plugins/__tests__/apollo.client.spec.ts` | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Mixed/Over-split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `utils/apollo/clientBinding.ts` | Pass | Pass | Low | Pass | Nesting it keeps the internal key out of Nuxt's top-level `utils/` auto-import. That matches the design's A3, which I verified against `nuxt.config.ts` and `IMP-11`. |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Plugin-local key, augmentation, `NuxtAppLike` | Pass | Pass (the leaf; `Pick<NuxtApp,…>`) | Pass | Pass | Grep shows no remaining `NuxtAppLike`. |
| Plugin import in the accessor | Pass | Pass | Pass | Pass | |
| String endpoint arm (used only by tests) | Pass | Pass | Pass | Pass | All spec calls pass callbacks. |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Key export | No (no re-export from the plugin) | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One atomic edit; public getter and plugin path kept | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Leaf vs key-in-accessor | No | N/A | Pass | Pass | The rejected alternative is explained in rule 3. |

## Design Walk Verdict

`Pass`. My walk:
- **UC-001:** the reader → leaf edge only. Checker exit 0; `plugins ↔ utils` is gone.
- **UC-002:**
  - The client-only plugin builds the client and writes the field on the app it is given, before mount.
  - The getter reads the same key through `useNuxtApp()`.
  - When the field is missing, the getter throws the unchanged error.
  - The spec covers this through `vi.importActual` of the real accessor, bypassing the global mock in `tests/setup/websocket.ts`. It controls only `useNuxtApp` (`vi.spyOn(nuxt,'useNuxtApp')`, which the accessor imports from `#app`). It proves the same object comes back on repeated reads, that apps A and B are kept separate, and that an unbound app throws (`IMP-12`, 6/6).
- **UC-003:** the endpoint is resolved per request. The spec switches endpoints between two queries and sees both URLs.
- **UC-004:** the GraphQL error, network error and the 401 INVALID/REQUIRED cases still reach `uiErrorStore` and give the approved text.

No rule is left for implementation to decide.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A (no stored or exchanged shape changes) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (10 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`. The implementation `f625bc712c` is already built and under validation, so no rebuild is needed. The informational note goes to `/solution_designer`.

## Residual Risks

- FU-001 (the server typecheck baseline fails on a clean install until the frontend SDK is built) is pre-existing on base and stays outside this ticket.
- The spec's real-getter proof relies on `vi.spyOn` of the `#app` namespace export. If the Nuxt test environment ever stops allowing a spy on that export, the test will fail loudly rather than pass silently, so this is acceptable.
- Web D1–D3 still has 11, 72 and 81 other reciprocal pairs. They are out of scope (DEC-001: one round only).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (no premise needed)
- Score: overall 10.0/10; no category below 10
- Notes: the classification (Small/Low) would not require review; the user requested it explicitly. I reproduced the graph evidence independently with the project checker.
