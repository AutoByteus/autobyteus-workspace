# Design Review Report: autobyteus-72

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-001, commit 93a4b20382)
- Supplemental Task Artifacts Reviewed: `ui/configuration-page-mock.png`, `probes/required-extension-state-probe.test.ts.txt`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-001
- Current Review Round: 1
- Trigger: handoff of SR-001
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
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
- Use cases missing: None. Two situations inside UC-002 are not carried: an extension that needs a newer AutoByteus (AR-001), and a desktop window that shows another node (AR-002)

| UC ID | Status | Alignment | Trigger and evidence | Spines | Review status | Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | - |
| UC-002 | New | Pass | Pass | Fail | Needs Correction | AR-001, AR-002 |
| UC-003 | New | Pass | Pass | Pass | Confirmed | - |
| UC-004 | New | Pass | Pass | Fail | Needs Correction | AR-001, AR-002 |
| UC-005 | New | Pass | Pass | Fail | Needs Correction | AR-001 |
| UC-006 | New | Pass | Pass | Fail | Needs Correction | AR-001 |
| UC-007 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status clear | Action |
| --- | --- | --- | --- | --- | --- | --- |
| Page picture | Pass | Pass | Pass | Pass | Pass | A new text of AR-001 needs no new layout |
| State probe | Pass | Pass | Fail | Pass | Pass | It did not run an extension with a newer contract (AR-001) |

## Task Design Health Assessment Verdict

| Area | Result | Evidence |
| --- | --- | --- |
| Assessment present | Pass | Feature |
| Root cause classification | Pass | The two small issues are real: the rule in `voice-input-availability.ts`, the scroll in `ExtensionsManager.vue` |
| Refactor decision explicit | Pass | `isExtensionReady`, `joinNames` |
| Decision supported | Pass | Both have two users after the change |

## Data Contract Verdict

| Record / Message | Fields | Identity and lifecycle | Walked | Checked against real dependencies | Followed above | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `requiredExtensions` in `application.json` | Pass | Pass | Pass | Pass: both readers refuse unknown keys today, and the minimum AutoByteus version is computed from the SDK sources at the SDK release | Pass | Pass |
| `ApplicationRequiredExtension` | Fail: `notAvailable` holds two answers | Pass | Fail | Fail: `newerAutoByteus` was not run | Pass | Fail: AR-001 |

The other rows of the state table are right for every item state in `extension-manager.ts` `itemOf`, also for a removal that runs, a failed install and a failed update.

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
| Notice on the page | Pass | Pass | Pass | Pass | The readiness notice gates Enter |

## Ownership Overlap Verdict

| Item | Owners | Design's verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| "Installed, on and ready" | `extension-item.ts` | One owner | Pass | - |
| List in memory, else one fetch | `ComputerEngineRole`, the new service | Separate | Pass | One asks for a role's provider, the other for ids |
| Why an extension is not available here | `extension-availability.ts` | - | Pass | The owner is right; the new service drops one of its reasons (AR-001) |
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
| Notice's `nodeName` (`null` on the desktop) | Fail | Fail: it decides the words "this computer" and whether there is a link | Pass | - | Fail: AR-002 |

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
| `ApplicationRequiredExtension` | Pass | Pass, except `state` (AR-001) | Pass | Pass |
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

Pass, except for the two places scored in categories 2 and 7.

Walked without a problem: a wrong, empty and absent declaration in both readers; not installed → Settings → install → back; off; a failed install; an update that runs; offline before the first catalog; an unknown id; the standalone host; an older node without the route; a phone; Enter while something is missing; the links of UC-008.

ASM-001 holds by reading. The page's component is created again when its route is opened (nothing is kept alive). Going to Settings from the application closes its Configure panel (`setShownApplication`), so it reads again when it is opened. The rendered check stays useful.

## Material Premise Validation

### PRM-001 — A required extension needs a newer AutoByteus

- Related requirement: REQ-002, AC-004, DEC-003
- Use cases: UC-002, UC-004, UC-005, UC-006
- Basis kind: Contract
- Trigger: an extension is released with a new `contractVersion`. The catalog offers one version, so every AutoByteus that does not know that version cannot install it any more
- Support evidence: DESIGN.md rule 9: "an AutoByteus shows an extension that needs a newer contract as 'Needs a newer AutoByteus'". The number is at 7 now (`SUPPORTED_CONTRACT_VERSIONS`)
- Forward path: `unavailableReason` → `newerAutoByteus` → item `notAvailableHere` → the new service → `notAvailable` → "{{extension}} isn't available on this computer.", no link, no Check again
- Coincidences: none beyond an AutoByteus that is not the newest
- Established by reading, not run
- Reachability: Reachable
- Response: AR-001

### PRM-002 — The configuration page is shown in a desktop window of another node

- Related requirement: REQ-002, AC-004
- Use cases: UC-002, UC-004
- Basis kind: User
- Trigger: the user opens the window of another node (Nodes), for example one in Docker, and an application's page there
- Support evidence: `windowNodeContextStore.isEmbeddedWindow`; Settings → Extensions says for such a window "Extensions of {node}", with its address instead of "this computer", and "Not available on this node" for a container
- Forward path: the desktop panel passes `nodeName: null` → the texts for "this computer", while the status is the other node's
- Reachability: Reachable
- Response: AR-002

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Fail** (Design Impact). The structure, the ownership and the dependencies pass, among them the three points the handoff asked about first: the separate service and routes, and the settings link, are right; the five states are right except for one case (AR-001).

## Findings

### AR-001 — "Needs a newer AutoByteus" is told as "isn't available on this computer"

- Type: Design Impact. Severity: Medium, category 2
- Protects: REQ-002, AC-004, UC-002, UC-004, UC-005, UC-006
- Scope: Within Approved Scope. It adds one case to the words of REQ-002 and AC-004
- Problem: the state `notAvailable` holds "no version for this computer", which is final, and "needs a newer AutoByteus", which the user can solve by updating. The notice then says the extension isn't available on this computer, and offers nothing. DEC-003's own rule is that each state says what to do. The extension's card and `ComputerEngineRole` both say the right thing for the same item, so the user reads two different answers
- It also reaches the application's own page. `state` is part of a public SDK, so a case that is missing now is harder to add once pages read it
- Evidence: PRM-001
- Required update: the answer must tell this case apart, for the notice and for the page, with its words on the desktop and on the phone, and what is offered with it (link, Check again). Name it in REQ-002, AC-004 and in the test of the state rule
- Proportionate: one more state, or the reason beside `notAvailable`, and one text
- Recipient: Solution Designer

### AR-002 — In a window of another node the notice speaks of "this computer"

- Type: Design Impact. Severity: Medium, category 7
- Protects: REQ-002, AC-004, UC-002, UC-004
- Scope: Within Approved Scope. Changes approved behavior: No
- Problem: the notice gets `nodeName`, which is `null` on the desktop. It decides two things at once: the words, and whether there is a link. A desktop window can show another node, and then the words are wrong. Example: Computer Engine is installed on the user's computer, and he opens an application in the window of his Docker node. He reads "Computer Engine isn't available on this computer"
- Evidence: PRM-002. Settings → Extensions already tells the two windows apart
- Required update: pass the two facts apart: the node's name whenever the node is not this computer, and whether this screen has a link. The phone's texts "on {{node}}" can serve the window of another node, with the link. Name the case in AC-004
- The readiness notice beside it has the same weakness today; that is existing behavior and not part of this finding. A line in `follow-ups.md` is enough
- Proportionate: one more prop and the existing texts
- Recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 8 | AR-001 |
| 3 | Data-Flow Spines | 10 | - |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 10 | - |
| 7 | Interface Boundaries | 8 | AR-002 |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 10 | - |
| 11 | Design Walk | 10 | - |

Overall: 9.6

## Classification

Design Impact

## Recommended Recipient

`/solution_designer`

## Residual Risks

- Suggestion: an entered application's page is kept while the user is in Settings, so an answer it read at its start is old when he comes back. The document for developers and the sample should read again when the part is used.
- Suggestion: DS-003 says "once". Today the page scrolls again when the wanted extension becomes installed, which the first start on Windows uses (`WindowsSetup.vue`). Say whether the scroll after an install stays, since UC-008 promises no change.
- In a browser the link ends at "Extensions are managed in the AutoByteus desktop app". That is true and enough.
- `list()` asks every installed extension for its status (RISK-001): it delays the notice only.

## Latest Authoritative Result

- Review Decision: Fail
- Material-Premise Gate: Pass
- Score: 9.6/10; 2 = 8 (AR-001), 7 = 8 (AR-002). The average does not decide: every category must reach 9.5
- Notes: the module graph was run; both findings were established by reading the code, nothing was rendered
