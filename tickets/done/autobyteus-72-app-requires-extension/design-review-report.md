# Design Review Report: autobyteus-72

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-002, Approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, commit 377399b8e9)
- Supplemental Task Artifacts Reviewed: `ui/configuration-page-mock.png`, `probes/required-extension-state-probe.test.ts.txt`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-002
- Current Review Round: 2
- Trigger: handoff of SR-002, which answers AR-001 and AR-002
- Prior Review Round Reviewed: ARCH-REV-001
- Latest Authoritative Round: 2
- Current-State Evidence Basis: source at 1ef51a4a18 (v1.5.21-beta.8), opened at the lines the design cites

## Routing Classification Review

- Task size: Medium. Architectural risk: High
- Rationale reviewed: new key in the public package contract, SDK method, routes, phone permissions
- Independent Architecture Review required: Yes
- Correction required: None

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed
- Intended behavior: an application names the extensions it requires; its configuration page says what is missing and leads to the extension's card; nothing is blocked
- Existing behavior: the readiness notice, Enter's gate and the links with `extension=` stay
- Scope guardrail: confirmed. The listing is FU-001
- Every blocking finding cites a REQ, AC or UC: Yes
- Remaining ambiguity: None that needs the user
- Use cases missing: None

| UC ID | Status | Alignment | Trigger and evidence | Spines | Review status | Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | - |
| UC-002 | New | Pass | Pass | Pass | Confirmed | - |
| UC-003 | New | Pass | Pass | Pass | Confirmed | - |
| UC-004 | New | Pass | Pass | Pass | Confirmed | - |
| UC-005 | New | Pass | Pass | Pass | Confirmed | - |
| UC-006 | New | Pass | Pass | Pass | Confirmed | - |
| UC-007 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status clear | Action |
| --- | --- | --- | --- | --- | --- | --- |
| Page picture | Pass | Pass | Pass | Pass | Pass | Shows the new line |
| State probe | Pass | Pass | Pass | Pass | Pass | Now runs a newer contract and a missing build apart |

## Task Design Health Assessment Verdict

| Area | Result | Evidence |
| --- | --- | --- |
| Assessment present | Pass | Feature |
| Root cause classification | Pass | The two small issues are real: the rule in `voice-input-availability.ts`, the scroll in `ExtensionsManager.vue` |
| Refactor decision explicit | Pass | `isExtensionReady`, `joinNames`, `autobyteusUpdateLink` |
| Decision supported | Pass | Each has two users after the change |

## Data Contract Verdict

| Record / Message | Fields | Identity and lifecycle | Walked | Checked against real dependencies | Followed above | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `requiredExtensions` in `application.json` | Pass | Pass | Pass | Pass: both readers refuse unknown keys today, and the minimum AutoByteus version is computed from the SDK sources at the SDK release | Pass | Pass |
| `ApplicationRequiredExtension` | Pass | Pass | Pass | Pass: the designer ran every state on the real manager | Pass | Pass |

The state table is right for every item state in `extension-manager.ts` `itemOf`, also for a removal that runs, a failed install and a failed update.

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence | Proportionate | Migration safety | Verdict |
| --- | --- | --- | --- | --- | --- |
| Packages, node data | Not Affected | Pass | Pass | N/A | Pass |

## Spine Inventory Verdict

| Spine | Readable | Narrative | Facade vs owner | Naming | One owner per node | Off-spine | Attachment | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry point | Internals stay inside | Bypass controlled | Verdict |
| --- | --- | --- | --- | --- |
| `ApplicationRequiredExtensionService` | Pass | Pass: no `ExtensionItem` leaves it | Pass | Pass |
| Launch configuration view | Pass | Pass | Pass: the view is on every launch's path (`requireRunnableConfiguration`), so its own service and routes are the right place | Pass |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Sound | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Is an extension usable | Pass | Pass | Pass | Pass | - |
| A page reads a host's list | Pass | Pass | N/A | Pass | Same shape as `computers.list()` |
| Where "Update AutoByteus" leads | Pass | Pass | Pass | Pass | `pages/applications/index.vue:243`, moved, not copied |
| Notice on the page | Pass | Pass | Pass | Pass | The readiness notice gates Enter |

## Ownership Overlap Verdict

| Item | Owners | Design's verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| "Installed, on and ready" | `extension-item.ts` | One owner | Pass | - |
| List in memory, else one fetch | `ComputerEngineRole`, the new service | Separate | Pass | One asks for a role's provider, the other for ids |
| Why an extension is not available here | `extension-availability.ts` | - | Pass | The service keeps the one reason the user can solve apart |
| What is missing for an application | Readiness, the new service | Separate | Pass | - |

I searched the server and the web for another place that answers the new questions and found none.

## Dependency Graph Verdict

Module graph: TypeScript parser over `autobyteus-server-ts/src`, 2519 files, imports of types and dynamic imports included.

- `extensions/services/extension-manager.ts` and `extensions/domain/extension-item.ts` reach only `extensions/` and `distribution/`. So the new edge from `application-platform/` to `extensions/` closes no cycle.
- No `application-*` file imports `extensions/` today, and `extensions/` imports no `application-*`. The rule against the way back holds from the start.
- `application-platform/launch-configuration` and `application-orchestration` already reach `extensions/` through long existing chains (computers). They have no direct import. The planned test must therefore check direct imports, as `application-computers-dependency-rules.test.ts` does.
- Existing long chains between `application-bundles/` and `application-orchestration/` are not touched.

The planned graph is explicit: Pass.

| Common break | Added or extended | Evidence | Verdict |
| --- | --- | --- | --- |
| Cycle | No | Above | Pass |
| Edge against a spine | No | - | Pass |
| Shared module on a feature | No | The rule sits in `extension-item.ts` | Pass |
| Boundary bypass | No | Routes reach runtime contracts only | Pass |
| Hidden dependency | No | `ApplicationExtensionsHost` names both hosts, handed over by both roots | Pass |
| Unused or missing edge | No | - | Pass |

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ApplicationRequiredExtensionService.list(applicationId)` | Pass | Pass | Pass | Low | Pass |
| The three routes | Pass | Pass | Pass | Low | Pass: owner, phone, page token as for the other page reads |
| `applicationClient.requiredExtensions.list()` | Pass | Pass | Pass | Low | Pass |
| `ApplicationExtensionsHost` | Pass | Pass | Pass | Low | Pass |
| Notice's `nodeName` and `linksToSettings` | Pass | Pass: words and links are two facts | Pass | Low | Pass |

Empty indirection check: Pass.

## Subsystem, File And Placement Verdict

| Area | Allocation | Reuse decision | Files singular | Placement | Verdict |
| --- | --- | --- | --- | --- | --- |
| Contracts, devkit, frontend SDK | Pass | Pass | Pass | Pass | Pass |
| Server service, routes, composition | Pass | Pass | Pass | Pass | Pass |
| Web notice, settings link | Pass | Pass | Pass | Pass | Pass |

`buildApplicationPlatformRuntime` has two callers in `src` and one test file; the mapping names both callers.

## Reusable Owned Structures And Tightness Verdict

| Structure | Extraction | Meaning per field | No redundancy | Verdict |
| --- | --- | --- | --- | --- |
| `ApplicationRequiredExtension` | Pass | Pass | Pass | Pass |
| `isExtensionReady`, `joinNames` | Pass | N/A | Pass | Pass |

Derived consumers: `ApplicationBundle`, one consumer, named. One meaning per word: Pass.

## Removal, Legacy, Change Safety And Examples

| Check | Verdict | Notes |
| --- | --- | --- |
| Removal | Pass | `applicationNameList.ts` has two callers, both in the mapping |
| Compatibility paths | Pass | None |
| Change sequence | Pass | Release order (AutoByteus, then the SDK packages) is what `application-sdk-release.mjs` enforces |
| Examples | Pass | - |

## Design Walk Verdict

Pass. Both cases of ARCH-REV-001 now go through: an extension that needs a newer AutoByteus, on the desktop, the phone and the application's page; and the window of another node, where the words name the node and the links stay in that window's Settings or Nodes.

Walked without a problem: a wrong, empty and absent declaration in both readers; not installed → Settings → install → back; off; a failed install; an update that runs; offline before the first catalog; an unknown id; the standalone host; an older node without the route; a phone; Enter while something is missing; the links of UC-008.

ASM-001 holds by reading. The page's component is created again when its route is opened (nothing is kept alive). Going to Settings from the application closes its Configure panel (`setShownApplication`), so it reads again when it is opened. The rendered check stays useful.

## Material Premise Validation

### PRM-001 — A required extension needs a newer AutoByteus

- Related requirement: REQ-002, AC-004, DEC-003
- Use cases: UC-002, UC-004, UC-005, UC-006
- Basis kind: Contract
- Trigger: an extension is released with a new `contractVersion`. The catalog offers one version, so every AutoByteus that does not know that version cannot install it any more
- Support evidence: DESIGN.md rule 9: "an AutoByteus shows an extension that needs a newer contract as 'Needs a newer AutoByteus'". The number is at 7 now (`SUPPORTED_CONTRACT_VERSIONS`)
- Forward path in SR-001: `unavailableReason` → `newerAutoByteus` → item `notAvailableHere` → the new service → `notAvailable` → "{{extension}} isn't available on this computer.", no link, no Check again
- Coincidences: none beyond an AutoByteus that is not the newest
- Run by the designer's extended probe on the real manager
- Reachability: Reachable
- Response: AR-001, resolved in SR-002

### PRM-002 — The configuration page is shown in a desktop window of another node

- Related requirement: REQ-002, AC-004
- Use cases: UC-002, UC-004
- Basis kind: User
- Trigger: the user opens the window of another node (Nodes), for example one in Docker, and an application's page there
- Support evidence: `windowNodeContextStore.isEmbeddedWindow`; Settings → Extensions says for such a window "Extensions of {node}", with its address instead of "this computer", and "Not available on this node" for a container
- Forward path in SR-001: the desktop panel passes `nodeName: null` → the texts for "this computer", while the status is the other node's
- Reachability: Reachable
- Response: AR-002, resolved in SR-002

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Pass.** AR-001 and AR-002 are resolved.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 10 | - |
| 3 | Data-Flow Spines | 10 | - |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 10 | - |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 10 | - |
| 11 | Design Walk | 10 | - |

Overall: 10

## Classification

N/A (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- For implementation: in another node's window the name comes from the node store and can be missing. It must not become `null` then, because `null` means "this computer". `ExtensionsManager.vue` falls back to "this node".
- Nothing was rendered yet. The rendered checks named in the Guidance (both languages, phone width, a second node's window, the way back from Settings) are the proof for the words and links.
- In a browser the link ends at "Extensions are managed in the AutoByteus desktop app". That is true and enough.
- `list()` asks every installed extension for its status (RISK-001): it delays the notice only.

## Latest Authoritative Result

- Review Decision: Pass
- Material-Premise Gate: Pass
- Score: 10/10, every category 10
- Notes: this round read the changed documents and the code behind the new link. The probe's result is the designer's; I read the probe and did not run it again
