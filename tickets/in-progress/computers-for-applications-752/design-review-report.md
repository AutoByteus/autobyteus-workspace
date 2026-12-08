# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved by the founder, SR-001)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002, SR-003)
- Reviewed Design Spec: `design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md`, `follow-ups.md` (FU-752-01–03), `prototype/`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-003 revision answering ARCH-REV-001
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail 9.3)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree `computers-for-applications-752`, base `origin/personal` `7d7e6b621d`, 0 commits behind; no code changed.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`.
- Classification rationale reviewed: it adds new public SDK contracts and events, a new boundary between a page and a computer screen, and a new boundary between a backend and computer removal. It changes the computer lifecycle (Stop, package removal, start-sweep order) and the node-access routes.
- Independent review required: `Yes`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: REQ-001–014, AC-001–011, QR-001–004, DEC-001–008.
- Relevant existing behavior and evidence confirmed:
  - **Run lookup.**
    - It is one global table (`application-run-lookup-store.ts`, `globalPlatformStateStore`).
    - Startup recovery rebuilds it from every binding, ended ones included (`application-orchestration-recovery-service.ts:91-98`). It is not cleared by `forgetGoneApplications` (`application-catalog-transition-service.ts:162-170`).
    - So `ownerOf` holds for ended bindings, for gone applications and at the start sweep after recovery.
  - **Missing handlers.** An old backend without the new handlers answers `missing_handler` (`application-backend-host.ts:169`). Dispatch acknowledges it like any successful call (`application-execution-event-dispatch-service.ts:171-180`), so new families never block an old application's journal.
  - **Ingress.** `appendEvent` is generic (`application-execution-event-ingress-service.ts:42-58`), and a stopped application's events are held by dispatch, not refused (`application-run-control-service.ts:49-53`; dispatch `:45`).
  - **Page base URLs (C3).**
    - Studio: `backendBaseUrl = <http>/rest<pagePath>/backend` and `agentCommunicationWebSocketBaseUrl = <ws>/ws<pagePath>/agent-communication` (`applicationHostTransport.ts:27-30`).
    - Standalone: `/_autobyteus/backend` and `/_autobyteus/agent` (`standalone-application-bootstrap-service.ts`).
    - The derivation is correct.
  - **Origin rule.** `Origin: null` is admitted only for a matched page route pattern (`application-page-origin.ts:22-31`, `node-access-plugin.ts:44-49`). The new WebSocket route falls under the page WebSocket plugin with its token hook (`api/websocket/application-pages.ts:24-25`). An unlisted WebSocket defaults to OWNER, and the page REST route needs an `isOwnerAction` entry (`node-route-permissions.ts:66-90`); the design lists it.
  - **Shared viewer count.** The one `DesktopViewers` instance is created in `api/websocket/index.ts:56`, beside the page WebSocket registration at `:76`.
  - **Composition and start sweep.** Composition is at `build-studio-server.ts:354`, and application services after it at `:370-384`. The start sweep currently runs at `computer-composition.ts:47`.
  - **Manager lines cited.** All hold: `:100`, `:210`, `:217`, `:266`, `:288`, `:393`, `:413`.
- Scope guardrail confirmed: Yes (standalone computers, kept sign-ins, remote computers and phones are out of scope).
- Every prospective blocking finding traces to an approved ID: Yes (AR-001 → REQ-006/QR-004/REQ-010; AR-002 → QR-002).
- Remaining material ambiguity: none beyond the findings.

| Behavior ID | Kind | Design Alignment | Trigger / Evidence | Outcome / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Preserved | Pass | Pass | Pass | Confirmed | — |
| BEH-002 | Contract | Pass | Pass | Pass | Confirmed | AR-004 resolved |
| BEH-003 | Contract | Pass | Pass | Pass | Confirmed | AR-001 resolved |
| BEH-004 | Operational | Pass | Pass | Pass | Confirmed | AR-001 resolved |
| BEH-005 | User | Pass | Pass | Pass | Confirmed | AR-001 resolved (a `starting` computer is claimed and removed with no event; folders kept) |
| BEH-006 | Operational | Pass | Pass | Pass | Confirmed | — |
| QR-002 | Contract | Pass | Pass | Pass | Confirmed | AR-002 resolved |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `prototype/` | Pass | Pass | Pass | Pass | Pass | — (evidence, not shipped) |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | Structural triggers listed | — |
| Root cause explicit | Pass | `No Design Issue Found`, plus two duplications removed | — |
| Refactor decision explicit | Pass | Only the close codes and the projection move | — |
| Supported by sections | Pass | O-12, O-13, removal plan | — |

## Data Contract Verdict

| Record / Message | Fields Have Meaning, Writer, Reader | Identities, Relationships, Lifecycle Explicit | Flows Walked With Examples | Checked Against Existing Data | Layers Follow Without Second Copies | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C1 `ApplicationComputer` | Pass | Pass | Pass | Pass | Pass | Pass |
| C2 computer events | Pass | Pass (lifecycle rule: ready by compare-and-set from `starting`; one removal claim; `removed` iff the claimed state was `ready`; the persisted state is the only record) | Pass | Pass | Pass | Pass |
| C3 page endpoints | Pass | Pass | Pass | Pass (prototype) | Pass | Pass |
| C4 SDK surface | Pass | Pass (`list()` errors defined: 409 gives `COMPUTERS_NEED_STUDIO`, anything else gives `COMPUTERS_UNAVAILABLE`) | Pass | Pass | Pass | Pass |
| C5 backend context / IPC | Pass | Pass | Pass | Pass | Pass | Pass |

## Spine Inventory Verdict

| Spine | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 list | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-002 screen | Pass | Pass | Pass | Pass (`desktopOf` → `ApplicationComputerDesktop`) | Pass | Pass | Pass |
| DS-003 ready event | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 removed event | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 backend list/remove | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 Stop | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-007 package removal | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-008 standalone | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-009 start order | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-010 relay | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ComputerManager` | Pass | Pass | Pass | Pass | Application side uses five named methods |
| `ApplicationComputerService` | Pass | Pass | Pass | Pass | Routes, IPC, run control and catalog depend only on it; the relay only on `ownerOf` |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner | Allowed Clear | Forbidden Explicit | Direction Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computers` → listeners | Pass | Pass | Pass | Pass | `computers` never imports applications |
| `application-computers` | Pass | Pass | Pass | Pass | — |

Collaborators come from the composition root; there is no process-wide binding. The single lifecycle listener is subscribed before `computers.start()`, so nothing is announced before it exists (Principle 16): `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Service `list/desktopOf/remove/removeAll/ownerOf` | Pass | Pass | Pass | Low | Pass |
| Manager `listComputers/remove/onLifecycle/start` | Pass | Pass | Pass | Low | Pass |
| Page REST / WS routes | Pass | Pass | Pass | Low | Pass |
| SDK `computers.list`, `showComputerScreen` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `ApplicationComputerService` has two host implementations.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Sound | New Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stream, viewer count, journal, IPC, lookup | Pass | Pass | N/A | Pass | — |
| Application ↔ computer relation | Pass | Pass | Pass | Pass | New area; neither side owns it today |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/computers/`, `src/application-computers/`, `api/`, engine, orchestration, SDKs, demo | Pass | Pass | Pass | Pass | — |
| `src/api/websocket/computer-desktop-closes.ts` | Pass | Pass | Pass | Pass | AR-003 resolved; `desktop-streams/` stays free of computers |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Close codes | Pass | Pass | Pass | Pass | Beside both routes |
| Record projection (`listComputers`) | Pass | Pass | Pass | Pass | O-13 |
| Page base derivation | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundancy Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationComputer`, event payload | Pass | Pass | Pass | Pass | Pass | — |

Derived consumers (Principle 11): `Pass`.

One meaning per word (Principle 15): `Pass`. The deviation is recorded: "screen" for people, "desktop stream" for transport. The reason holds. AR-004 is a name drift inside the design, not a second meaning.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All mapped files | Pass | Pass | Pass | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/api/websocket/computer-desktop-closes.ts` | Pass | Pass | Low | Pass | — |
| Others | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Route-local closes, `composeComputers` start, `listForRun` projection | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Wrapper / Dual Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Bootstrap, handler keys, families | No | Pass | Pass | Additive; old applications unchanged |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence | Proportionate | Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `computers.json` | Not Affected | Pass | Pass | N/A | Pass | Ownership derived |
| Event journal | Directly Usable | Pass (`family TEXT`, JSON payload) | Pass | N/A | Pass | — |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–7 | Pass | Pass | Pass | Pass. `DesktopViewers` and the service are passed to the page WebSocket registration, and step 7 lists the lifecycle and SDK tests |

## Example Adequacy Verdict

| Topic | Needed | Present | Avoided Explained | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| List, event, URLs, ownership check | Yes | Pass | Pass | Pass | — |
| Removing a `starting` computer | Yes | Pass | Pass | Pass | Lifecycle rule and spine-validation row |

## Material Premise Validation

### MP-001: Stop, package removal or the backend removes a computer that is still `starting`

- Related requirement: REQ-006, REQ-010, QR-004; contract "removed only after ready", "ready once".
- Behavior IDs: BEH-003, BEH-004, BEH-005.
- Initiating basis: `User`. The node owner presses Stop while the application's agent is in `create_computer`, which can take up to the 60 s Chromium wait, plus pairing for the AutoByteus kind. A backend `computers.remove` of a listed `starting` computer is the same.
- Forward path:
  1. Stop ends the bindings and then calls `removeAll`, which takes `listComputers()` (`starting` and `ready`). Ending a run does not cancel the manager's in-flight `create`.
  2. `removeRecord` sets `removing` (`computer-manager.ts:393-396`) and runs `docker rm`.
  3. Meanwhile `start()` continues. Its last step, `update(state: "ready")` (`:365`), spreads the current record, so it overwrites `removing` with `ready`. Then it returns success, and under this design it announces `ready`.
  4. Otherwise `waitForBrowser` fails, and `create`'s catch runs `removeRecord(keepFolders: false)` a second time (`:167-171`).
- Consequence: which outcome happens depends on timing, and either way the announcement rule is undefined.
  - `ready` can be announced for a computer that is being removed. Whether `removed` follows depends on where the manager records "ready was announced", which the design does not say. That can leave a phantom `COMPUTER_READY` with no `COMPUTER_REMOVED`, against QR-004.
  - A record in `removing` can flip back to `ready`.
- In 739 nobody removed another run's `starting` computer, so this path was unreachable. This design adds three such callers, so "Removal while starting follows 739's existing behavior (unchanged)" (Risks) is not a safe basis.
- Reachability: `Reachable`.
- Review consequence: AR-001, resolved at SR-003. The claim decides one remover, the ready compare-and-set cannot revive a `removing` record, and `create` ends with `COMPUTER_REMOVED_WHILE_STARTING` without a second removal.

### MP-002: A page built with the new SDK runs on an older AutoByteus

- Related requirement: QR-002, second clause ("told the computer service is not available instead of failing").
- Initiating basis: `Operational`. A published application is updated to the new SDK and is used on a node that has not updated.
- Forward path:
  1. `computers.list()` sends `GET <page base>/computers`.
  2. The older node has no such route, so `admitsApplicationPageOrigin` finds no matched page route and the CORS delegator grants nothing (`node-access-plugin.ts:44-55`). The `onRequest` origin check then refuses.
  3. The page, in an opaque origin, sees only a network failure (`TypeError`). It cannot read a 404 and cannot tell this case from "node unreachable".
- Consequence: C4 defines `COMPUTERS_UNAVAILABLE` only for a `null` agent-communication base. What the page is told on an older node is undefined.
- Reachability: `Reachable`.
- Review consequence: AR-002, resolved at SR-003. Any non-contract answer, including the CORS network failure, gives `COMPUTERS_UNAVAILABLE`, and an SDK test covers it.

## Unresolved Approved-Behavior Or Current-State Gaps

None beyond the findings.

## Review Decision

`Pass`

## Findings

The round-1 findings AR-001 to AR-004 are resolved; see ARCH-REV-002 in the revision record.

### AR-005: Change Scope still says the 739 tool contract is left alone

- Type: Design Impact
- Severity: Low, category 10 (Design Actionability)
- Protected: none at risk.
- Scope status: `Within Approved Scope`. Changes approved behavior: No.
- Problem:
  - `design-spec.md:114` says "Deliberately left alone: the 739 agent tools and their contract".
  - The escalation trigger at `:70-71` names "a change of the 739 agent tool contract".
  - SR-003 adds the refusal code `COMPUTER_REMOVED_WHILE_STARTING` to the tool result's `error.code` (`:619`, `computer-refusal.ts`).
  - The addition is right: it is the defined outcome of AR-001, and `computers.md` gains it. The scope text, however, still says the opposite.
- Required update: record the one additive refusal code in Change Scope, as the documented exception to "left alone". Implementation also lists it wherever the 739 refusal codes are listed: `computers.md:69` and the tool description if it names codes.
- Recommended recipient: Solution Designer (text only); implementation may proceed on the design as written.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 9 | AR-005 (Low) |

- Overall: 9.9 / 10. Every category is at 9 or above.

## Classification

- AR-005: `Design Impact` (Low, non-blocking)

## Recommended Recipient

The Solution Designer, as the handoff asks. The founder approves the design before implementation.

## Residual Risks

- **A crash between the `ready` write and the relay's append.** The backend can then get `COMPUTER_REMOVED` (`node_restarted`) for a computer it never saw ready. This is chosen deliberately over the opposite, and the developer docs will say it.
- **A computer with AutoByteus removed while it pairs.** It can leave a `computer`-marked peer until the next start sweep, as in 739. This is accepted.
- **Failed-start folders.** The new empty folders of a failed start are deleted, as in 739. The design keeps this through the claimer owning folders, but does not restate it in the new rule; implementation keeps 739's `keepFolders: false` for `start_failed`.
- **Start-sweep race.** FU-752-03, pre-existing.
- **Shared limits.** One application can use all 4 computers and 4 streams (DEC-007).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 and MP-002 are reachable and now handled)
- Score: overall 9.9/10. No category is below 9. Category 10 = 9 (AR-005, Low).
- Notes: the five handoff points hold, with the lifecycle now owned and guarded by `ComputerManager`.
