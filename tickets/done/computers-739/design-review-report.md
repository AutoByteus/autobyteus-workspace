# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/computers-739/requirements-doc.md` (Approved; REQ-005/AC-004/DEC-011 refined at SR-009)
- Upstream Investigation Notes: `tickets/in-progress/computers-739/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/computers-739/solution-revision-record.md` (through SR-009)
- Reviewed Design Spec: `tickets/in-progress/computers-739/design-spec.md` (SR-009)
- Supplemental Task Artifacts Reviewed: `data-contract.md`, `rename-inventory.md`, `follow-ups.md`, `handoff-architecture-review.md`, `probes/`
- Relevant Solution Revision IDs: SR-006, SR-007, SR-008, SR-009
- Architecture Review Revision Record: `tickets/in-progress/computers-739/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: revised package (SR-009) answering ARCH-REV-001
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree `computers-739`, branch `codex/computers-739`, base `origin/personal` `7bba46634d`, 0 commits behind at round 1; round 2 is a design-only revision, with code citations re-opened; browser-docker `start-chrome.sh` on disk.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a cross-repository rename of a shipped concept, a new kind of computer, a generalized desktop pipe shared with `/ws/node-desktop`, new owner routes, a sealed migration that calls Docker, and a base-image change that affects every Docker node.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`. AR-001's Requirement Gap is closed at SR-009: "use" now includes any signed request a computer's node makes to this node, approved by the Solution Designer as owner of DEC-011 under the founder's delegation, with the founder informed.
- Approved requirements / intended behavior understood: REQ-001 to REQ-013 and DEC-001 to DEC-011, as summarized in the handoff. The tools, data and UI rename to "computer"; a plain computer is added; a computer with AutoByteus keeps 581 exactly; computers are removed after 30 minutes idle and at node start; Studio gets a Computers tab; a sealed migration handles the upgrade.
- Relevant existing behavior and evidence confirmed: the sandbox manager, Docker caller, cleanup after a failed start, start sweep, peer mark, node-desktop route, viewer registry and stream, route permissions, composition order, migration runner and precedents, packaging, and the system-level check. Details below.
- Scope guardrail confirmed: Yes. Applications (FU-739-01), remote computers (FU-739-02), phones (FU-739-05) and the zh plain image (FU-739-04) are out of scope. `/ws/node-desktop`, the 581 relay and pairing, and Docker nodes on the new base are preserved.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or preserved-behavior ID: Yes. AR-002 traces to REQ-011 / AC-010.
- Remaining material ambiguity: none.
- Statements about existing code the design relies on, opened at their cited lines:
  - `sandbox-manager.ts:142-151`: the failed-start cleanup. Holds.
  - `server-runtime.ts:174` before `:201`: migrations run before `buildStudioServer`. Holds.
  - `build-studio-server.ts:354` composition before `:464,:473` route registration. Holds.
  - `node-route-permissions.ts`:
    - `isOwnerAction` is the place for `/rest/computers`;
    - an unlisted WebSocket defaults to OWNER (`PHONE_WEBSOCKET_ROUTES`). Holds.
  - `peer-store.ts:41-75` drops unknown fields on the next write. Holds; contract §3.3 is correct.
  - `api/websocket/node-desktop.ts:46` creates a registry per registration. Holds.
  - `package.json` "files" is `dist, prisma, application-packages`; `prepare-server.mjs:191-193` stages with `pnpm deploy`, which honours "files". Holds.
  - `tsconfig.build.json` uses `rootDir: src`, `outDir: dist`, so `../../docker/system-level.json` resolves from both `src/computers/` and `dist/computers/`. Holds.
  - `Dockerfile.monorepo` builds both architectures from the same digest (`build-multi-arch.sh:17`), so `baseImages.default` is an index digest and can be pulled on Apple Silicon. Holds.
  - browser-docker `start-chrome.sh:11` is the only reader of `mobile-safe`. Holds.
  - `RightSideTabs.vue:175` is cited for the viewed run. Stale: the reader is at `:137` (`activeWorkspaceTarget.context.state.runId`), and `activeAgentContext` is the same value (`activeContextStore.ts:153-154`). The claim holds; only the line is wrong (AR-005).
  - `peers-to-node-keys-migration.ts` is cited as the precedent. Its status mapping (`:99`) contradicted the round-1 Recovery line when combined with `app-data-migration-runner.ts:87` (AR-002). SR-009 deliberately departs from it, and says so.
  - Round 2, DS-009:
    - The gate admits peers in a root `onRequest` hook and checks the body signature in a root `preValidation` hook (`node-access-plugin.ts:59,95`). A `preHandler` in a child scope of the remote routes therefore runs only after a verified signature.
    - The relay handler reads `caller.nodeId` from `getClientIdentity` (`remote.ts:93-96`).
    - The remote routes are registered through `registerRemoteCollaborationRoutes` from `api/rest/index.ts:65`, under the `/rest` prefix (`build-studio-server.ts:471`).
    - The claims hold. The cited lines are stale (AR-006).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 rename | Change | Pass | Pass | Pass | Confirmed | AR-004 resolved |
| BEH-002 plain computer | New | Pass | Pass | Pass | Confirmed | — |
| BEH-003 computer with AutoByteus | Preserved (581) | Pass | Pass | Pass | Confirmed | AR-001 resolved (DS-009) |
| BEH-004 ready on CDP | New | Pass | Pass | Pass | Confirmed | — |
| BEH-005 timeout stops the command | Change | Pass | Pass | Pass | Confirmed | — |
| BEH-006 Computers tab, Open computer | New | Pass | Pass | Pass | Confirmed | — |
| BEH-009 base image switch and pin | Change | Pass | Pass | Pass | Confirmed | — |
| BEH-010 removal and upgrade | Change | Pass | Pass | Pass | Confirmed | AR-001, AR-002 resolved |
| `/ws/node-desktop` | Preserved | Pass | Pass | Pass | Confirmed | AR-003 resolved (log labels keep the node's lines exact) |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Pass | Pass | Pass | §1.4 and §3.1 revised for AR-001 |
| `rename-inventory.md` | Pass | Pass | Pass | Pass | Pass | K1–K8, with the gate's evidence recorded at implementation |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | FU-739-01 now notes that `expiresAt` / `expired` are gone |
| `probes/` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Current state, the reuse check, the allocation and the tradeoffs | — |
| Root-cause classification is explicit and evidence-backed | Pass | Client-only timeout (`sandbox-docker.ts:124`); a registry per route (`node-desktop.ts:46`); hard-wired web route | — |
| Refactor needed now / no refactor / deferred is explicit | Pass | Desktop pipe generalized now; `src/computers/` stays flat | — |
| Refactor decision is supported by the concrete sections | Pass | File mapping, Folder Boundary Check | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `create_computer` / `run_in_computer` / `destroy_computer` | Pass | Pass | Pass | Pass | Pass | Pass |
| `computers/computers.json` `ComputerRecord` | Pass | Pass (`lastUsedAt` writers include peer activity) | Pass | Pass | Pass | Pass |
| `GET /rest/computers`, `/ws/computer-desktop` | Pass | Pass | Pass | Pass | Pass | Pass |
| Container spec (name, labels, ports, env) | Pass | Pass | Pass | Pass (probe) | Pass | Pass |
| Peer mark `computer: true` | Pass | Pass | Pass | Pass (`peer-store.ts:41-75`) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 create | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-002 run | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 remove | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 tab | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 stream | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 idle sweep | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-009 peer activity | Primary | Pass | Pass | Pass (hook → `ComputerManager`) | Pass | Pass | Pass | Pass. The hook is scoped to the remote routes only, fire-and-forget, throttled, and never fails a request |
| DS-007 migration | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-008 release | Operational | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ComputerManager` | Pass | Pass | Pass | Pass | Routes get a narrowed `Pick<>`; records only through the manager |
| `DesktopStream` + `DesktopViewers` | Pass | Pass | Pass | Pass | One registry created in `registerWebsocketRoutes`, passed to both routes |
| `desktopStreamClient.ts` (web) | Pass | Pass | Pass | Pass | — |
| Docker | Pass | Pass | Pass | Pass | `ComputerDocker` at runtime; the migration's own sealed caller only reads old labels and removes. A second caller is right for a sealed migration (it may import nothing outside its folder) |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/computers/` | Pass | Pass | Pass | Pass | No `api/*` |
| `api/rest/remote.ts` → computers | Pass | Pass | Pass | Pass | Receives only a `(nodeId) => void` function; remote collaboration does not import computers; a hook on the whole `/rest` scope is forbidden |
| `src/desktop-streams/` | Pass | Pass | Pass | Pass | Knows `{host, port}` only |
| Migration folder | Pass | Pass | Pass | Pass | Boundary test enforces it |

Owners receive their collaborators from the composition root; process-wide bindings meet Principle 16: `Pass`. The one binding, `computer-process-binding.ts`, is kept and renamed for the statically registered tools. It is bound in the composition (`sandbox-composition.ts` precedent, before routes at `build-studio-server.ts:354` vs `:464`) and fails loudly when missing.

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Manager methods | Pass | Pass | Pass | Low | Pass |
| `GET /rest/computers?runId=` | Pass | Pass | Pass | Low | Pass |
| `/ws/computer-desktop?computerId&mode` | Pass | Pass | Pass | Low | Pass |
| `DesktopStream({…closes, onInput})`, `DesktopViewers.admit` | Pass | Pass | Pass | Low | Pass |

Empty indirection check (Principle 13): `Pass`. `closes` and `onInput` serve a real second target.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Lifecycle, pairing, folders | Pass | Pass | N/A | Pass | Renamed |
| Screen bridge, filter, count | Pass | Pass | N/A | Pass | Generalized |
| Plain image | Pass | Pass | N/A | Pass | `system-level.json` shipped; one source |
| Readiness | Pass | Pass | Pass | Pass | Small new owner |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/computers/` | Pass | Pass | Pass | Pass | — |
| `src/desktop-streams/` | Pass | Pass | Pass | Pass | — |
| `src/node-desktop/` | Pass | Pass | Pass | Pass | Availability only |
| Migration folder | Pass | Pass | Pass | Pass | — |
| Web tab, tile, client | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Desktop target, close set, web target | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Variant Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ComputerRecord` | Pass | Pass | Pass | Pass | Pass | `node` object for the kind |
| Create result | Pass | Pass | Pass | Pass | Pass | — |

Derived consumers listed with a decision each (Principle 11): `Pass` (GraphQL `computer`, NodeRow chip, converters, settings descriptions).

One meaning per word (Principle 15): `Pass`. Chromium's "sandbox" is kept in its own meaning. The "Computers" tab also holds the node desktop; this is recorded and accepted.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches The Intended Owner? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/computers/*` (11 files) | Pass | Pass | Pass | Pass | `computer-refusal.ts` split so the tools do not import the manager |
| `src/desktop-streams/*` | Pass | Pass | Pass | Pass | — |
| Routes, migration, web files | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/computers/` | Pass | Pass | Low | Pass | — |
| `src/desktop-streams/` | Pass | Pass | Low | Pass | — |
| `app-data-migrations/migrations/sandboxes-to-computers/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Obsolete Piece Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/sandboxes/*`, tools, MCP provider, converters, composition | Pass | Pass | Pass | Pass | — |
| Lifetime machinery, `CreatedSandbox.nodeId/.image` | Pass | Pass | Pass | Pass | — |
| `node-desktop` stream/viewers/filter, web viewer files, `vnc` tab | Pass | Pass | Pass | Pass | — |
| Final search gate (`git grep -il sandbox`, each hit one of K1–K8) | Pass | N/A | Pass | Pass | AR-004 resolved |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Tool names, setting key, peer mark, records file, `mobile-safe`, `lifetimeMinutes` | No | Pass | Pass | Rejection log complete; old shapes only in the sealed migration |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Reader / Semantic Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Old containers, `sandboxes.json`, `sandbox: true` peers, `sandboxes/<id>/`, `.env` key | Migration Required | Pass | Pass | Pass | Pass | AR-002 resolved. Items are retryable or final. Any retryable failure gives `FAILED`, which the runner re-runs (`:87`); a final one gives `SUCCEEDED_WITH_WARNINGS`, recorded once. Docker absent gives `SKIPPED`. Timeouts are 20 s for `ps` and 60 s per `rm`. There are fixtures for Docker down then up, a hang, an existing target and an unparsable file |

Ordering, isolation and concurrency hold:
- migrations run before services (`server-runtime.ts:174` < `:201`);
- the peer store, which would drop `sandbox` on a write, is not yet built;
- old containers have no restart policy (`sandbox-docker.ts:55-66`), so with Docker down they are not running;
- the start sweep reads only new names.

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Server steps 2–6 | Pass | Pass | Pass | Pass |
| Desktop pipe (step 4) | Pass | Pass | Pass | Pass. AR-003 resolved: the route tests keep their assertions, the registry and stream tests move, and each route passes a log label |
| Release order (steps 1, 11) | Pass | Pass | Pass | Pass. Publish browser-docker on the founder's word, then pin the digests, raise `level` with the hash (`check-system-level.mjs` enforces it, RELEASE.md:781-782), re-run live, then merge. The merge waits for the publish |

## Example Adequacy Verdict

| Topic | Example Was Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Timeout, timedOut, viewer count, plain image, Open computer | Yes | Pass | Pass | Pass | — |
| Migration item → migration status | Yes | Pass | Pass | Pass | The status mapping is stated, and so is the departure from the precedent |

## Material Premise Validation (Only When Needed)

### MP-001: A delegated run on a computer with AutoByteus outlasts 30 minutes with no command or screen input

- Related approved requirement or established contract: REQ-003 / AC-003 / SCN-003 ("delegate to its node → read results → destroy", "as today's sandbox"); DEC-011; data-contract §1.4.
- Relevant behavior ID(s): BEH-003, BEH-010.
- Initiating basis kind: `User` (an agent's task).
- Independent product-supported initiating trigger: an agent calls `create_computer({autobyteus: {agentPackages}})`, then `delegate_task` with `node = computerId` (the tool contract tells it to: `sandbox-tool-contract.ts:14`), and waits for the delegated run's result.
- Support evidence: today a sandbox lives 120 minutes by default and up to 480 (`sandbox-settings.ts:9-10`), so delegated work longer than 30 minutes is part of the shipped behavior.
- Forward path: the delegated run executes on the computer's node, reached through the peer channel. Under DS-002 and DS-005 only `run_in_computer` and Control-mode input write `lastUsedAt`, so nothing updates it. DS-006 removes the computer at `now − lastUsedAt ≥ 30 min`.
- Lifecycle preconditions and material consequence: the computer is `ready`, and the delegated run is still working. The container is removed mid-run: the work is lost and the waiting agent gets a failed delegation.
- Reachability: `Reachable`.
- Review consequence: AR-001, resolved at SR-009 by DS-009. A working delegated run calls this node for every model call through the 581 relay. The stated residual is one silent step of 30 minutes or more.

### MP-002: Docker does not answer during the migration on the first start after the upgrade

- Related approved requirement: REQ-011 / AC-010.
- Relevant behavior ID(s): BEH-010.
- Initiating basis kind: `Operational`.
- Independent product-supported initiating trigger: the user starts AutoByteus after the update while Docker Desktop is not started yet, or is still starting. The design itself handles this case (item 1 "When Docker does not answer: FAILED").
- Forward path: item 1 is FAILED while items 3–5 are MIGRATED or SKIPPED. A summary like the precedent's (`peers-to-node-keys-migration.ts:99`) gives `SUCCEEDED_WITH_WARNINGS`. `runPending` skips that status at every later start (`app-data-migration-runner.ts:87`).
- Lifecycle preconditions and material consequence: the old containers and their volumes stay forever, together with `sandboxes.json` (item 2 is gated on item 1). Nothing at runtime reads the old label, so AC-010's "container gone" fails. A Docker CLI that hangs while Docker Desktop starts would also block the node's start, because the migration runs before the server is built.
- Reachability: `Reachable`.
- Review consequence: AR-002, resolved at SR-009. The "Docker down, then up" and "Docker hangs" fixtures cover it.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| What counts as "use" for a computer with AutoByteus (AR-001) | Idle removal could end delegated work | Decided at SR-009 (DS-009) | Closed |

## Review Decision

`Pass`

## Findings

The round-1 findings AR-001 to AR-005 are resolved; see ARCH-REV-002 in the revision record.

### AR-006: Stale `remote.ts` line citations

- Type: Design Impact
- Severity: Low, category 1 (Behavior Basis And Product Reality)
- Protected: none at risk; the claims hold.
- Scope status: `Within Approved Scope`. Changes approved behavior: No.
- Problem:
  - The UC-004 row cites `api/rest/remote.ts:74-77` for the relay caller and `remote.ts:29-49` for the other peer routes.
  - In the current file, the relay route and its caller are at `:88-96`. The gateway posts are at `:51-68`, the pairing posts at `:120-124`, and `run-observations` at `:132`.
- Required update: correct the lines when the design is next touched, or let implementation ignore them. Nothing built depends on them.
- Recommended recipient: Implementation Engineer, noted only.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 9 | AR-006 (Low) |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

- Overall: 9.9 / 10. Every category is at 9 or above.

## Classification

- AR-006: `Design Impact` (Low, non-blocking)

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`). The Solution Designer is informed.

## Residual Risks

- **Silent delegated runs.** A delegated run that makes no call to this node for 30 minutes (one long tool step) is treated as idle. This is stated and accepted at SR-009. The live E2E proves a working run is kept, with the idle time shortened by injection.
- **Docker not on the app's PATH.** The migration takes spawn `ENOENT` to mean "Docker not installed" and gives `SKIPPED`. If a packaged app could not find `docker` on its PATH while Docker Desktop is installed, old containers would stay. The runtime spawns the same `docker` command, so sandboxes would not have worked in that case either. The live AC-010 run from the packaged app or Electron path would confirm it.
- **The merge waits for the browser-docker publish** (DEC-008). This order is intended.
- **The screen port has no password on loopback.** This is stated in the security statement (contract §8).
- **One viewer count is shared** by the node desktop and computers. On today's platforms they do not meet: computers run on macOS only, and node desktops on Docker nodes.
- **The migration's prerequisite** on `20261206_peer_private_network_provider` holds back all five items. It is harmless because that migration fails only on an unreadable `peers.json`, and a blocked run stays `NOT_RUN` and is tried at the next start.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 and MP-002 are reachable and now handled)
- Score: overall 9.9/10. No category is below 9. Category 1 = 9 (AR-006, Low).
- Notes:
  - The round-1 checks still hold: the desktop-streams generalization, the owner-only routes, the shipped `system-level.json` and its packaging, the sealed Docker caller, and the release order.
  - DS-009's hook runs after the gate's signature check and is scoped to the remote routes.
