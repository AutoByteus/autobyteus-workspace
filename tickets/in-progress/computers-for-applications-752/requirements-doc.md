# Requirements Document: Computers for applications (autobyteus-752)

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-006 (use-case statuses and UC-010–UC-013 added, evidence only; earlier: SR-004 requirements delta: REQ-010 gains run deletion, REQ-006 one more unreported case; DEC-010)
- Package identifier: computers-for-applications-752
- Request / ticket: Project Task autobyteus-752 "Computers for applications"
- Requested by: the founder, through the Project Task Manager (`/project_task_manager`)
- Requirements owner: Solution Designer
- Date: 2026-12-08
- Approved by and reference: the founder, 2026-12-08, in conversation, after the proposal "page: list + show screen; backend: ready/removed events, list, remove; Stop removes them; Studio only; kept sign-ins a separate follow-up. Shall I take that as approved and start the design?" — his answer: "Anyway please do the design and send creates data flow spine for each use case afterwards validate that validates the ownership ... after it passes you can send for review". The design still needs his approval (Task).
- SR-004 delta (2026-12-09): approved by the Solution Designer within the direction of DEC-004 and REQ-001 (no computer may outlive its owner unowned); the founder informed. Trigger: the base refresh brought autobyteus-80's `agentExecution.delete`, which deletes a binding's lookup rows and so left its computers with no owner (IMP-13).
- Exact approved requirements baseline / solution revision: SR-001 as of 2026-12-08 (this document)
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: since autobyteus-739 an agent can create a computer (a Docker desktop) and the node owner can watch and
  operate it in Studio's Computers tab. A custom application's agents can be given the same tools, but the application
  itself cannot use the result: its page cannot show or operate the screen, its backend never learns that a computer
  exists or went away, and a standalone application host has no computers at all.
- Affected actors or systems: application developers, the node owner using applications, application agents, the
  application backend and page, the standalone host.
- Desired outcome: the computer becomes a platform service of the application platform. The application decides what
  to do with its agents' computers, and the platform gives it enough to do so: list them, show and operate their
  screens inside its page, learn when they are ready or removed, and manage them from its backend. One application
  never reaches another application's computers or the user's own.
- Observable definition of success: a custom application's page shows and operates its own agents' computer; its
  backend receives an event when that computer is ready and when it is removed; a second application gets nothing for the first application's computer.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | An agent with the computer tools creates a computer; the owner sees and operates it in Studio | Unchanged; also true for computers of application agents | Studio's Computers tab, owner-only Studio routes, the 739 tool contract | investigation-notes BEH-001 |
| BEH-002 | Contract | SCN-001, SCN-002, SCN-003 | An application page has no computer access | The page can list its agents' computers and show/operate their screens | Page isolation (opaque origin, page token, only its own endpoints) | BEH-002 |
| BEH-003 | Contract | SCN-004, SCN-005 | Backend events cover runs only | The backend also receives "computer ready" and "computer removed" events, at least once | Existing run events and their delivery | BEH-003 |
| BEH-004 | Operational | SCN-005 | Removal by agent, idle sweep, node start | Each removal of an application agent's computer is reported with its cause | 30-minute idle rule and what counts as use | BEH-004 |
| BEH-005 | User | SCN-007 | Application Stop ends its runs; their computers stay until idle removal | Stop and removal of the application also remove its agents' computers (DEC-004) | Everything else Stop does | BEH-005 |
| BEH-006 | Operational | SCN-008 | Standalone hosts have no computers; the tools fail with "Computers are not available on this server." | Unchanged for agents; the SDK tells a page or backend on a standalone host that computers need AutoByteus Studio (DEC-001) | Standalone's other behavior | BEH-006 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Application developer | Build an application around computers its agents use | A documented SDK surface: list, screen view, events, backend management | Older applications keep working unchanged |
| Node owner (application user) | Use the application, see what its agents do on the computer, step in | Screen visible and operable inside the application page | Studio keeps showing the same computers |
| Application agent | Create and use a computer with its tools | Unchanged 739 tools | — |
| Application backend | Run the application's logic | Learns about computers and can manage its agents' computers | Only its own agents' computers |
| Other applications | — | Never see or reach this application's computers | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Status | Use Case | Related Scenario IDs |
| --- | --- | --- | --- |
| UC-001 | New | The application page lists its agents' computers | SCN-001 |
| UC-002 | New | The application page shows a computer's screen (View) | SCN-001 |
| UC-003 | New | The application page operates a computer's screen (Control) | SCN-002 |
| UC-004 | New | The application backend learns that one of its agents' computers is ready | SCN-004 |
| UC-005 | New | The application backend learns that one of its agents' computers was removed, and why | SCN-005 |
| UC-006 | New | The application backend lists and removes its agents' computers (DEC-002) | SCN-006 |
| UC-007 | Changed | Stopping or removing the application removes its agents' computers (DEC-004) | SCN-007 |
| UC-008 | New | A computer application on a standalone host is told clearly that computers need Studio (DEC-001) | SCN-008 |
| UC-009 | New | Isolation between applications, and from the user's own runs | SCN-003 |
| UC-010 | Changed | An agent creates, uses and destroys its computer with the 739 tools (any run, an application's or the user's own); it now also gets `COMPUTER_REMOVED_WHILE_STARTING` and `COMPUTER_RUN_ENDED` (SR-003, SR-005) | 739 scenarios; SCN-001 |
| UC-011 | Passing through | The node owner watches and operates a computer in Studio's Computers tab (`/ws/computer-desktop`, `GET /rest/computers`); it shares the stream count, close codes and record projection with the page route | 739 scenarios |
| UC-012 | Changed | The application backend deletes one of its runs (`agentExecution.delete`, autobyteus-80); it now also removes the run's computers (DEC-010) | SCN-007 |
| UC-013 | Changed | Idle removal and the node's start sweep remove computers; they now announce `removed`, and the start sweep runs after the application side subscribed | SCN-005 |

### Out Of Scope

- FU-739-02: computers on a paired remote node.
- FU-739-03: an application creating a computer without an agent; a hosted computer service.
- Computers in standalone application hosts (DEC-001, the founder 2026-12-08: applications run inside Studio; standalone
  exists to make development easier, and `autobyteus-app dev --host studio` already develops against Studio). Left as
  a follow-up.
- Changing the 739 limits (4 computers per node, 4 screen streams per node) or the idle rule.
- Phone access to application pages.
- Replacing 739's records file with an in-memory list (the founder's open question; a separate follow-up).
- Publishing the SDK packages to npm or releasing AutoByteus (needs the founder's word; DEC-006).

### Non-Goals

- No application-specific screen features (recording, clipboard sync, file transfer through the screen).
- No new agent tools.

### Preserved Behavior Boundary

- BEH-001 (Studio's Computers tab and owner-only Studio routes), the 739 tool contract, limits and idle rule (except
  REQ-010's new causes of removal), page isolation (opaque origin, page token, no node API access), existing run events
  and their delivery semantics, and every application built with SDK 0.1.2 or older (QR-002).

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance
  criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility
  promise, or operational contract is a `Requirement Gap`; it requires the founder's approval before becoming
  authoritative.
- An adjacent concern outside the boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this basis; the Solution Designer updates it and obtains renewed approval.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An application's computers are exactly the computers created by agent runs that application owns: the runs it started and, for a team, every member run. Ownership stays with the application after the run or binding ended, until the computer is removed. | BEH-002, BEH-003 | Must | One rule for page, backend and events | Run ownership reader covers binding and member runs (`application-run-owners.ts`) | Task "one application never sees another application's computer" |
| REQ-002 | The application page can list its application's computers that are starting or ready: computer ID, state, the agent run that created it and its binding. | BEH-002 | Must | The page must know what to show | Studio already lists per run | Task |
| REQ-003 | The application page can show a ready computer's screen inside an element of the page, in View mode (watch only) or Control mode (keyboard and pointer), without writing a screen protocol client itself. | BEH-002 | Must | "The computer's screen shown and operated inside an application page" | 739 screen pipe + noVNC in Studio | Task; DEC-003 |
| REQ-004 | The page learns why a screen ended: the computer was removed, it is not ready or unknown, too many screens are open on the node, or the connection failed. | BEH-002 | Must | The application decides what to show next | 739 close codes 4404/4429/4502 | — |
| REQ-005 | The application backend receives a "computer ready" event when one of its computers becomes ready, with the computer ID, its kind (plain, or with AutoByteus), the creating agent run and the binding. | BEH-003 | Must | Task | Journal + dispatch exist | Task |
| REQ-006 | The application backend receives a "computer removed" event when one of its computers that was ready is removed, with the computer ID, the creating agent run, the binding and the cause: removed by its agent, idle, removed by the application, application stopped, or node restarted. No event is sent when the computer goes because the application's package was removed or because the backend deleted the run that created it (REQ-010): nobody receives the first, and the backend asked for the second. | BEH-003, BEH-004 | Must | The backend keeps its own state right | Start sweep knows earlier computers from the records file | Task |
| REQ-007 | Computer events have the same at-least-once delivery as run events, also when the backend is not running at that moment (delivered when it next runs). | BEH-003 | Must | Consistency with existing events | Journal semantics | — |
| REQ-008 | The application backend can list its application's computers (as REQ-002) at any time. | BEH-003 | Must | Reconcile after missed or replayed events | — | DEC-002 |
| REQ-009 | The application backend can remove one of its application's computers. | BEH-004 | Should | "The application logic decides what to do with the computer"; kept small (the founder: balance, not super complicated) | Manager's `destroy` exists | DEC-002 |
| REQ-010 | Stopping the application, and removing its package, removes its computers (folders kept, as on every 739 removal). The backend deleting one of its runs (`agentExecution.delete`, autobyteus-80) removes the computers that run's agents created before the run's ownership records go; if one cannot be removed, the delete fails and a repeated delete finishes it (DEC-010). | BEH-005 | Should | A stopped application's computers otherwise run unused for up to 30 minutes | — | DEC-004 |
| REQ-011 | A page, backend or event of one application never lists, shows, operates, removes or reports a computer of another application or of the user's own runs. A request for such a computer gets the same answer as for an unknown computer. | BEH-002 | Must | Task | Page token + run ownership | Task |
| REQ-012 | Watching from an application page is not use; Control input from an application page and backend commands are use (the 739 idle rule). | BEH-004 | Must | Same rule wherever the screen is shown | 739 DS-005 | — |
| REQ-013 | On a standalone host, an application page or backend that uses the computer service is told that computers need AutoByteus Studio, instead of failing in an unclear way; the agents' tools keep their current refusal. | BEH-006 | Should | Developers must see why it does not work there | Standalone composes no computer manager | DEC-001 |
| REQ-014 | This ticket builds a very small demo application that uses the computer service end to end (DEC-005), and the developer documentation describes the service (page, backend, events, standalone, limits, trust) and the minimum AutoByteus and SDK versions, using the demo as its example. | — | Must | No application uses computers today, so nothing else can prove it; developers must be able to use it | — | DEC-005 (founder) |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | SCN-001 | The application's agent created a computer | The page's list shows it with state `starting`, then `ready`, with the creating run and binding | A team member's computer is listed too | API/E2E with the sample |
| AC-002 | REQ-003, REQ-012 | SCN-001 | A ready computer; the page opens its screen in View | The screen appears and updates inside the page; keyboard and pointer do nothing; `lastUsedAt` unchanged | — | E2E real computer |
| AC-003 | REQ-003, REQ-012 | SCN-002 | The page opens the screen in Control | Typing and clicking act in the computer; the computer counts as used | — | E2E real computer |
| AC-004 | REQ-004 | SCN-002 | The computer is removed while shown; or a 5th stream is opened | The page is told "removed" / "too many screens" | Unknown or not-ready computer → "not available" | API/E2E |
| AC-005 | REQ-005, REQ-007 | SCN-004 | The application's agent creates a computer | The backend's ready handler runs once per delivery with ID, kind, run, binding | Backend stopped at that time → delivered when it next runs | API/E2E |
| AC-006 | REQ-006, REQ-007, REQ-010 | SCN-005, SCN-007 | Each cause: agent `destroy_computer`, idle sweep, backend removal, application Stop, node restart | The backend's removed handler gets the matching cause | A computer that never became ready produces no events | API/E2E per cause (idle with a shortened limit) |
| AC-007 | REQ-008, REQ-009 | SCN-006 | Backend lists, then removes | Correct list; computer removed with cause "removed by the application" | Another application's computer ID → "unknown computer" | API/E2E |
| AC-008 | REQ-011 | SCN-003 | Two applications A and B; A's agent has a computer; the user's own run has another | B's page list and backend list are empty of both; B's screen request and backend command for them are answered as unknown; B gets no events; A sees only its own | — | API/E2E |
| AC-009 | REQ-013 | SCN-008 | The demo application on a standalone host | Its page's list and its backend's computer calls answer "computers need AutoByteus Studio"; the agent's tool refuses as today | — | API test standalone |
| AC-010 | QR-002 | SCN-009 | An application built with SDK 0.1.2 (Brief Studio as released) | Starts and works unchanged on the new node | — | Regression test |
| AC-012 | REQ-010, REQ-001 | SCN-007 | The backend deletes a binding whose agent has a ready computer (and, separately, a starting one) | The computers are removed; no `computerRemoved` event; the page's list no longer shows them; the node's computer count drops at once | A computer that cannot be removed: the delete fails, the binding and its records stay, a repeated delete finishes; an ended (not deleted) binding keeps its computers | Unit + API/E2E |
| AC-011 | REQ-014 | — | Docs and sample | The doc sections and the sample exist and match the behavior | — | Review |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator | Goal | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Node owner in an application | Watch the agent work on its computer | Application page | App's agent has the tools | Agent creates computer → page lists it → page shows screen | Screen visible in the page | Docker missing: agent's refusal, nothing listed | Supported Normal | Task | REQ-001–003, AC-001–002 |
| SCN-002 | User | Node owner | Step in on the computer | Application page, Control | SCN-001 | User types/clicks in the page's screen | Acts in the computer | Removed meanwhile → page told | Supported Normal | Task | REQ-003–004, AC-003–004 |
| SCN-003 | Contract | Another application | — | Its page/backend | Two apps installed | B asks for A's computer | Unknown | — | Supported Explicit Edge (security) | Task | REQ-011, AC-008 |
| SCN-004 | System | Application backend | Track computers | `eventHandlers` | App's agent creates one | Ready event delivered | Backend state updated | Backend down → later delivery | Supported Normal | Task | REQ-005, REQ-007 |
| SCN-005 | System | Application backend | Track removal | `eventHandlers` | A ready computer | Removed by agent/idle/app/stop/restart | Removed event with cause | — | Supported Normal | Task | REQ-006 |
| SCN-006 | System | Application backend | Manage computers | Backend context | Ready computer | List, remove | Results as in AC-007 | Unknown ID refused | Supported Normal | DEC-002 | REQ-008–009 |
| SCN-007 | User | Node owner | Stop or remove the application | Studio Stop / remove package | App has a computer | Stop | Computer removed; event queued | — | Supported Normal | DEC-004 | REQ-010 |
| SCN-008 | User | Developer | Run a computer application standalone | `autobyteus-app dev/start` | — | Page or backend uses the computer service | Clear "needs Studio" answer | — | Supported Normal | DEC-001 | REQ-013 |
| SCN-010 | User | A user who installed a published application from the listing (the founder's example: a job-application application) | The application's agents apply for jobs for the user on websites | The application page in Studio | Application installed from the listing; Docker available | The agent creates a computer → the page shows its screen → the agent fills the forms in the computer's browser → when a site needs the user (sign-in, a check, a confirmation) the user takes Control in the page, then hands back | The application completed for the user; the backend knows when the computer is ready and removed | Sign-ins are lost when the computer is removed (DEC-008) | Supported Normal (the motivating journey) | The founder, 2026-12-08 | REQ-001–012 |
| SCN-009 | Contract | Existing application | Keep working | Any host | Built with SDK ≤ 0.1.2 | Start, use | Unchanged | — | Supported Normal | QR-002 | AC-010 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, for the SDK's ready-made screen view only (inside the application's own page; the application
  decides the layout around it).
- Linked UI/UX supplement: N/A — not applicable (no Studio screen changes; Studio's Computers tab is unchanged).
- Required states: connecting, showing, ended with a reason (REQ-004); the view scales the screen to its element; in View
  mode it takes no keyboard or pointer input.
- Product decisions that need the user: none open (DEC-003 approved).

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-011 | Security | A page reaches a computer screen only through its own page path with its valid page token and the node's owner credential, and only for its application's computers | Studio host | API tests with wrong token, wrong application, foreign computer |
| QR-002 | — | Compatibility | Pages and backends built with SDK 0.1.2 or older run unchanged; a new-SDK page on an older AutoByteus is told the computer service is not available instead of failing to start | All hosts | Regression + SDK test |
| QR-003 | REQ-003 | Performance | Application-page screen streams count in the node's one limit of 4 streams and use the 739 buffering bound | — | Reuse 739 tests |
| QR-004 | REQ-006 | Reliability | No removal of an application's ready computer goes unreported, including removal at node start after a crash | — | API/E2E |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: Yes — the application event journal gains new events; the computer records may
  need what is necessary to report removal at node start.
- Must be preserved: existing journals, records and computers' folders.
- Acceptable loss: none beyond 739 (computers do not survive a node restart).
- Unknowns: whether an application's identity must be recorded per computer to report removal at start (design).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Iframe bootstrap contract v4 | Old pages reject unknown bootstrap keys | `application-iframe-contract.ts:209,230` | Design must not add a key old pages see |
| Standalone bootstrap v1 | Same strictness | `standalone-application-bootstrap.ts:74` | Same |
| npm SDK packages | New versions needed for developers outside the repo | package.json `publishConfig` | Publication needs the founder (DEC-006) |
| noVNC (MPL-2.0) | Screen client for the SDK view | `autobyteus-web/package.json` | License fine as a dependency; design picks packaging |
| Docker | As 739 | 739 | — |

## Supplemental Artifacts

None yet.

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Application agent runs (native, Codex, Claude) get the computer tools when their definition lists them | The app's agents must create computers | Confirmed by code in architecture (one Agent Tools MCP catalog built from the default providers, including the computer tools, serves every session, application sessions included: `agent-tools-mcp-host.ts:55-80`, `default-agent-tool-mcp-adapter-providers.ts:34`); E2E proves it with the demo | Confirmed (code) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Do standalone hosts get computers in this ticket? | A standalone host has no access gate and no peers | (a) yes, plain computers; (b) only on a loopback bind; (c) not in this ticket | The founder (2026-12-08): applications run inside Studio; standalone was made to make development easier. `autobyteus-app dev --host studio` already develops against a running Studio with reload. **Decided (c): no standalone computers; a clear "needs Studio" answer (REQ-013); follow-up FU-752-01.** | Founder | Decided |
| DEC-002 | What may the backend do with its computers? | "Enough capability" vs. scope | (a) events only; (b) + list; (c) + remove; (d) + run a command | The founder (2026-12-08): find a balance, not super complicated; the application uses a computer service the platform provides. List is needed to reconcile; remove lets the application's logic end a computer; the work inside the computer is the agent's, so running commands from the backend is left out. Creating stays out (FU-739-03). **Recommend (c): events, list, remove.** Approved. | Founder | Decided |
| DEC-003 | How does a page show a screen? | Developer effort, SDK size | (a) a ready-made screen view in the frontend SDK; (b) only a stream the developer connects his own client to | Without (a) every developer bundles and wires noVNC. **Recommend (a)**; it brings noVNC with it (only into applications that use it). Approved. | Founder | Decided |
| DEC-004 | Do Stop and package removal remove the application's computers? | Otherwise they run unused up to 30 min | yes / no (idle only) | Stop already ends every run the application started; nothing can use the computers afterwards. **Recommend yes.** Approved. | Founder | Decided |
| DEC-005 | How is it proven and taught? | Done-when needs a custom application, and none uses computers today | new small sample / extend Brief Studio | The founder (2026-12-08): "create a very very small application for demonstration for this ticket". **Decided: a very small demo application in `applications/`, built in this ticket: one agent with the computer tools; a page with a prompt box, the list of its computers and the screen of the chosen one (View/Control switch); a backend that records the ready/removed events and shows them on the page.** It is the proof for AC-001–AC-009 and the docs' example. | Founder | Decided |
| DEC-006 | Publish new SDK versions to npm? | Outside developers need them to build applications that use computers; until then only applications built from this repository have them | (a) after the merge: an AutoByteus beta carrying 752, then SDK 0.1.4 on npm (RELEASE.md: the SDK minimum must be an existing release); (b) wait for a later release; (c) no publication | Computers for applications are the point of this ticket for published applications (SCN-010); the beta channel reaches only users who opted in; 0.1.3 is already on npm, so 0.1.4 is the next. **(a).** | Solution Designer, on the founder's delegation 2026-12-09: "You decide release you are solution designer" | Decided: (a) |
| DEC-008 | Should a computer keep the user's website sign-ins after it is removed, for the next computer of the same application? | SCN-010: today the browser's data lives inside the container and goes with it (`computer-folders.ts`, `computer-docker.ts` `rm -f -v`), so the user signs in to job sites again on every new computer (after 30 minutes idle, Stop, or a node restart) | (a) not in this ticket, follow-up; (b) in this ticket: a browser profile folder per application kept on the node and given to its next computer | Kept sign-ins are stored cookies of the user's accounts: a new security and privacy decision (who may read them, removal with the application) and a change to the 739 computer. This ticket's journey works within one computer's life. **Recommend (a), follow-up FU-752-02.** Approved. | Founder | Decided |
| DEC-009 | Which licence does the demo application `applications/computer-desk` carry? | Delivery found it (2026-12-08): the sample declares Apache-2.0, but `LICENSING.md` and `scripts/check_licensing.py` do not list it, so the licensing check that the release workflows run fails | (a) Apache-2.0 like the other samples (`brief-studio`, `socratic-math-teacher`, LICENSING.md:23-24): one row and one list entry; (b) AGPL-3.0-only like the rest of the repository: change its license field and delete its LICENSE | A sample is meant to be copied into developers' own applications, as the other two are. **Recommend (a).** The founder chose (b), 2026-12-09: "Demo app of course agpl". | Founder | Decided: (b) AGPL-3.0-only |
| DEC-010 | What happens to a run's computers when the application backend deletes that run (`agentExecution.delete`, autobyteus-80)? | Found at the base refresh (IMP-13): the delete removes the run's lookup rows, so its computers stay running with no owner: invisible to the page and backend, not removed by Stop, counting toward the limit of 4 for up to 30 minutes | (a) the delete removes them first; (b) keep lookup rows while computers exist; (c) refuse the delete while computers exist | (a) follows DEC-004 (when nothing can use the computers any more, they go) and keeps one owner for every computer; (b) keeps a deleted run's records alive, against 80's delete; (c) adds a refusal to 80's API and leaves the backend to remove computers first. **(a)**, without an event (the backend asked for the delete). | Solution Designer, within DEC-004 and REQ-001; the founder informed | Decided |
| DEC-007 | One application can use all 4 computers and 4 streams | Studio and other apps get refusals | keep shared limits / per-app quotas | 739's limits are per node and simple; quotas are a new policy. **Decided: keep the shared limits; document them.** | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001, UC-009 | BEH-002 | AC-001, AC-008 | SCN-001, SCN-003 |
| REQ-002 | UC-001 | BEH-002 | AC-001 | SCN-001 |
| REQ-003 | UC-002, UC-003 | BEH-002 | AC-002, AC-003 | SCN-001, SCN-002 |
| REQ-004 | UC-002, UC-003 | BEH-002 | AC-004 | SCN-002 |
| REQ-005 | UC-004 | BEH-003 | AC-005 | SCN-004 |
| REQ-006 | UC-005 | BEH-003, BEH-004 | AC-006 | SCN-005 |
| REQ-007 | UC-004, UC-005 | BEH-003 | AC-005, AC-006 | SCN-004, SCN-005 |
| REQ-008 | UC-006 | BEH-003 | AC-007 | SCN-006 |
| REQ-009 | UC-006 | BEH-004 | AC-007 | SCN-006 |
| REQ-010 | UC-007 | BEH-005 | AC-006, AC-012 | SCN-007 |
| REQ-011 | UC-009 | BEH-002 | AC-008 | SCN-003 |
| REQ-012 | UC-002, UC-003, UC-006 | BEH-004 | AC-002, AC-003 | SCN-001, SCN-002 |
| REQ-013 | UC-008 | BEH-006 | AC-009 | SCN-008 |
| REQ-014 | all | — | AC-011 | — |

## Architecture Phase Input

- Approved scenario IDs: SCN-001 to SCN-009 (after approval).
- Constraints: page isolation; strict bootstrap keys (QR-002); owner-only Studio routes unchanged; 739 limits and idle
  rule; at-least-once events through the existing journal.
- Deferred to design: how the page finds its computer endpoints without a new bootstrap key; how the computer service
  tells the application platform about ready/removed; reporting removals at node start; the standalone "needs Studio" answer;
  packaging of the screen view.
- Facts to verify: ASM-001; ordering of the computers' start sweep against the application platform's start.
- Risks: RISK-001 (bootstrap compatibility), RISK-003 (shared limits). RISK-002 closed by DEC-001.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: Yes
- Desired and preserved behavior are explicit: Yes
- Scope and non-goals are clear: Yes
- Requirements and acceptance criteria are testable and traceable: Yes
- Applicable scenarios are covered with validity and evidence: Yes
- Product design and supplemental evidence is integrated consistently: N/A
- Applicable UI/UX approval and final visual-reference basis are recorded: N/A
- Material assumptions and decisions are visible, each with reasoning and recommendation: Yes
- Content ready for approval: Yes
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: Yes (the founder, 2026-12-08)
- Exact requirements and supplement approval basis recorded: Yes
- Approved requirements package ready for architecture design: Yes
- Remaining blocker: None
