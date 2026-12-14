# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/autobyteus-344-harnesses-on-every-node/requirements-doc.md` (Approved by the founder, SR-001; SR-002 wording alignment)
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001, SR-002)
- Reviewed Design Spec: `…/design-spec.md` (SR-002, status `Ready`, design approved by the founder 2026-12-14)
- Supplemental Task Artifacts Reviewed: `probes/managed-store-probe.sh`, `probes/selfupdate.sh`, `evidence/managed-store-probe-run1.log`, `evidence/self-update-switches.txt`, `follow-ups.md`, `solution-designer-handoff.md`
- Relevant Solution Revision IDs: SR-002 (design), SR-001 (requirements basis)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete, `Large` / `High`
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-344-harnesses-on-every-node`, branch `codex/autobyteus-344-harnesses-on-every-node` at `c6f093ab84` (rebased onto `origin/personal` `76002e753d` during the review; the upstream commits change no file the design cites: `git diff --stat 3ffdc89654 76002e753d` touches agent-memory, two web Windows-setup files and their tests only). Files opened: `runtime-management/agent-runtimes/{agent-runtime-status-service,agent-runtime-strategy,agent-runtime-types,runtime-process-operation}.ts`, all five `strategies/*.ts`, `runtime-management/claude/client/claude-sdk-executable-path.ts`, the four other command resolvers, `compositions/{update-notifications-composition,agent-runtime-status-composition,build-studio-server}.ts`, `server-runtime.ts:150-215`, `update-notifications/services/{update-automation-settings-service,update-pass,runtime-update-source,update-notification-records,update-notification-service}.ts`, `update-notifications/domain/settings.ts`, `api/graphql/types/update-notifications.ts`, `config/desktop-embedded-node.ts`, `server-addressing/runs-in-container.ts`, `persistence/file/atomic-json-sync.ts`, `computers/computer-container-spec.ts`, `docker/Dockerfile.monorepo:70-160`, `scripts/server-package/check-system-level.mjs`, `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:29-100`, web `utils/ownNodeWindow.ts`, `components/settings/agent-runtimes/agentRuntimesPresentation.ts`, `DESIGN.md` (rules 1–13, Project-specific design documents), `docs/design/data_migration_guideline.md:95-110`, `GLOSSARY.md:206-220,748-770`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a new server capability with persisted data (store, `state.json`), a change to the one update path, a process-wide `PATH` change, new defaults for automatic updates, image content next to the system-level contract, and three launcher changes across three packages.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. Confirmed `Large` / `High`. The design's approval by the founder is `Obtained`, so the route is consistent.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: every long-lived node that runs the AutoByteus image installs, updates (on by default) and rolls back its own copies of the five agent runtimes; temporary computers use the image's copies; the Mac/Linux desktop and standalone servers stay as they are (DEC-002); recovery after a bad version (REQ-005, REQ-006); three launcher follow-ups.
- Relevant existing behavior and evidence confirmed: one update path in `AgentRuntimeStatusService.beginUpdate` (`agent-runtime-status-service.ts:328-359`); runtimes take part in update notifications only on the embedded node (`update-notifications-composition.ts:36`); automatic off when absent (`update-automation-settings-service.ts:74-81`); web Update only for `own` (`agentRuntimesPresentation.ts:10`); command resolution by name through `PATH`, Claude's path cached (`claude-sdk-executable-path.ts:13,75-76`); the system-level hash covers the runtime stage only up to the marker (`scripts/server-package/check-system-level.mjs:18,40-56`), so after-marker content keeps level 3 (T-1 holds).
- Scope guardrail confirmed: In Scope UC-001…UC-007, UC-009…UC-012; Preserved UC-008, UC-012, UC-013, the running-agent rule, notification records; Review Authority as written.
- Approved change, preserved behavior, and outside scope understood: `Yes`.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`.
- Remaining material ambiguity: None in the requirements.
- Use cases missing from the design: None. Side paths checked: install failure at first start (UC-001 error outcome), rollback (UC-004), no previous (UC-006), the switch off (UC-007), image upgrade older/newer (UC-009), temporary vs kept computer (UC-003), Mac desktop (UC-013).
- Statements about existing code the design relies on: all hold, except two stale line citations (AR-010): `agent-runtime-status-service.ts:303-336` for `beginUpdate` (it is at `:328-359`, also at the original base `3ffdc89654`) and `check:262-285` (it is at `:273-305`). One false claim about naming is AR-008.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Fail (error outcome: AR-003) | Needs Correction | AR-003 |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-004 | Changed | Pass | Pass | Fail (AR-001, AR-002) | Needs Correction | AR-001, AR-002 |
| UC-005 | Changed | Pass | Pass | Pass (shares DS-003; AR-002) | Confirmed | — |
| UC-006 | New | Pass | Pass | Fail after an image upgrade (AR-006) | Needs Correction | AR-006 |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-009 | Changed | Pass | Pass | Fail (AR-005 pin change; AR-006) | Needs Correction | AR-005, AR-006 |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-011 | New | Pass | Pass | Pass | Confirmed | — |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-013 | Passing through | Pass | Pass | Pass | Confirmed | — |

The basis is confirmed: every row's intent and trigger hold. The `Needs Correction` rows are target-path corrections, recorded as findings.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/managed-store-probe.sh` + `evidence/managed-store-probe-run1.log` | Pass | Pass (RT-01…RT-03, design Investigation Evidence) | Pass | Pass | Pass (evidence) | — |
| `probes/selfupdate.sh` + `evidence/self-update-switches.txt` | Pass | Pass (RT-04, C-4) | Pass | Pass (U-05 left open for implementation, stated) | Pass | — |
| `follow-ups.md` FU-001, FU-002 | Pass | Pass (T-1) | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec, Task Design Health Assessment | — |
| Root-cause classification is explicit and evidence-backed | Pass | `No Design Issue Found`; the status service is the healthy single owner (`:328-359`) | — |
| Refactor decision is explicit | Pass | The vendor logic moves into `UserInstalls` with the port | — |
| Refactor decision is supported by the design sections | Pass | Port and two implementations; one policy for four gates | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked, With An Example? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It Without Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 store layout | Pass | Fail (private Node folders have no lifecycle: AR-005) | Pass | Pass (RT-01) | Pass | Fail |
| C-2 `state.json` | Fail (`schemaVersion`: AR-004) | Fail (`previous` image reference goes stale: AR-006; the agents invariant is not enforced as written: AR-007) | Pass | N/A (new data) | Pass | Fail |
| C-3 `install.json` | Fail (`version` repeats the folder name; `runner` repeats the catalog: AR-005) | Fail (`nodeVersion` on a pin change: AR-005) | Pass | Pass (RT-02) | Fail (two owners of `runner`) | Fail |
| C-4 shim | Pass | Pass | Pass | Pass (RT-02, RT-04) | Pass | Pass |
| C-5 catalog, C-6 pin | Pass | Fail (pin change: AR-005) | Pass | Pass | Pass | Fail |
| C-7 GraphQL | Pass | Pass | Pass | N/A | Pass | Pass |
| C-8 environment and setting | Pass | Pass | Pass | Pass (`computer-container-spec.ts:27-40,58-74`: the flag on temporary computers only leaves kept computers' applied spec unchanged) | Pass | Pass |
| C-9 `launcher-revision.json` | Pass (`filesSha256` read by the revision test, a gate like `systemInputsSha256`) | Pass | Pass | N/A | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Store and `state.json` | `Discard or Rebuild` | Pass | Pass (sources are the image and vendors; a lost store is re-installed) | N/A | Pass | The format itself must follow the guideline (AR-004) |
| `AUTO_UPDATE_AGENT_RUNTIMES` | Not Affected (key unchanged; absent now reads the node's default) | Pass | Pass | N/A | Pass | — |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner Clear? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Off Main Line? | Secondary Spine Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass (`prepareAgentRuntimeNodeInstalls` → `AgentRuntimeNodeInstalls`) | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-001 at `AgentRuntimeNodeInstalls`) | Fail: its publication to the status service (`onCopiesChanged`) is on no spine and has no defined content (AR-003) |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Fail for the node branch's verification (AR-002, scored in category 5) | Pass | N/A | Pass for the spine itself |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Return/event | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-003 at `UpdatePass`) | Pass (its walk after a rollback: AR-001) |
| DS-006, DS-007 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRuntimeStatusService` | Pass | Pass | Pass (GraphQL and `UpdatePass` never call the installer) | Pass | — |
| `AgentRuntimeNodeInstalls` | Pass | Pass (only writer of `<store>`; strategies keep command names) | Pass | Pass | — |
| `AgentRuntimeNodePolicy` | Pass | Pass (only reader of the marker and the temporary flag) | Pass | Pass | A separate fact from `runsInContainer()` (`/.dockerenv`, absent on WSL), so no overlap |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Process with progress, time-out, cancel | Pass | Pass (`runtime-process-operation.ts`) | N/A | Pass | — |
| Version compare, source fetch, agy manifest, dsh package | Pass | Pass | N/A | Pass | — |
| Node-kind facts | Pass | Pass | Pass | Pass | — |
| Atomic file write | Fail (left to implementation: "implementation searches") | Fail (two new files each own an atomic write) | Fail | Fail | AR-009: `persistence/file/atomic-json-sync.ts` exists |
| Settings default | Pass | Pass | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "Does this node check runtimes?" | `update-notifications-composition.ts:36`, `update-automation-settings-service.ts:90`, `ownNodeWindow.ts:10-13` | One owner (policy) | Pass | — |
| Newest version | strategies' `readLatestVersion`; node installs' source | Separate (per mode, through the port) | Pass (the node needs the installable version, T-3) | — |
| Update refused while agents run | status service `:333` | One owner | Pass | — |
| Skipped version | store; status filters through the port | One owner | Pass for the fact; its effect on DS-005 is AR-001 | — |
| Update verification (REQ-005's check and rollback) | installer (pre-switch check, switch, skip, revert mechanics); status service (post-switch read, the mode's success rule, the revert decision) | Not checked by the design | Fail | AR-002 |
| Install in progress (row) | status service row `operation`; store queue | Separate | Pass for the queue; the row's state from background installs is AR-003 | — |
| Atomic write | `node-installs-state.ts`, `runtime-shim.ts`; existing `persistence/file/atomic-json-sync.ts:6` | Not checked | Fail | AR-009 |
| `runner` per command | catalog C-5; `install.json` C-3 | Not checked | Fail | AR-005 |
| Vocabulary: agent runtime / harness | `GLOSSARY.md:750-756` | "Docs define both words once" | Fail | AR-008 |

## Dependency Graph Verdict

Module graph of the current code: built with the TypeScript compiler's parser over `autobyteus-server-ts/src` at `c6f093ab84` (2,366 files; static, re-export and dynamic imports; type-only imports included; script `/tmp/ab344-review/graph.mjs`). In the area:

- Directory pairs that import each other: `runtime-management/agent-runtimes` ↔ `deepseek-harness`, ↔ `codex`, ↔ `grok` (strategies import their runtime's modules; `deepseek-harness-capability.ts`, `grok-build-capability.ts` import `runtime-version.ts`, `codex-account-sign-in.ts` imports `agent-runtime-sign-in-reader.ts`).
- One file-level cycle in the area: `agent-runtime-strategy.ts` ↔ `agent-runtime-sign-in-reader.ts` (type imports), inside a 400-file strongly connected component that also holds `services/server-settings-service.ts`.
- Each edge the design adds, checked: `agent-runtime-installs/*` → `runtime-process-operation.ts`, `runtime-version.ts`, `runtime-source-fetch.ts`, `agent-runtime-types.ts`, `deepseek-harness-identity.ts` reach no composition, update-notifications service or API file; → `antigravity-agent-runtime-strategy.ts` reaches only `update-notifications/domain/*`; `update-automation-settings-service.ts` → the policy, which imports only `config/desktop-embedded-node.ts` (no imports). None of `compositions/agent-runtime-status-composition.ts`, `build-studio-server.ts`, `update-automation-settings-service.ts`, `agent-runtime-status-service.ts` is in the large component, so no new edge closes or extends a cycle. The kept cycle is FU-003.

The planned graph is explicit: `Pass` (Dependency Rules: each edge by path, its spine step, forbidden back edges; the `PATH` contract named as a runtime contract; `onCopiesChanged` and `isAutomatic` passed from the composition; the `PATH` binding recorded with its Principle 13 reasons, which hold: before `buildStudioServer` only the database, vault and migrations run, `server-runtime.ts:150-213`).

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No (kept: FU-003) | `agent-runtime-strategy.ts` ↔ `agent-runtime-sign-in-reader.ts` | `SignInReading` is declared with a consumer, not with the strategy contract | Pass |
| An edge back against a spine | No | `agent-runtimes/*` → `agent-runtime-installs/*` forbidden | — | Pass |
| A lower-level module depending on a higher one | No | policy imports only config | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | `PATH` binding: set first, never undone, no harness started before (`server-runtime.ts:150-213`); policy facts are fixed configuration like `isDesktopEmbeddedNode` | — | Pass |
| An unused or missing edge | No | — | — | Pass |

Each claim about imports: `Pass` (the policy is a leaf; the status service knows only the port).

## Interface Boundary Verdict

| Interface / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `AgentRuntimeInstaller` | Pass | Pass (verification split is AR-002, category 5) | Pass | Low | Pass |
| `useAgentRuntimePreviousVersion(runtimeKind)` | Pass | Pass | Pass | Low | Pass |
| `agentRuntimeInstallMode` | Pass | Pass | N/A | Low | Pass |
| `UpdateAutomationSettings.checksAgentRuntimes` | Pass | Pass | N/A | Low | Pass |

Empty indirection check: `Pass`. The port has two real implementations with different sources, folders, checks and rollback.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership Allocation Is Clear? | Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `runtime-management/agent-runtimes` | Pass | Pass | Pass | Pass | — |
| `runtime-management/agent-runtime-installs` | Pass | Pass | Pass | Pass | — |
| `update-notifications`, `computers`, image, launcher, web | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Copy reference `{ source, version }` | Pass | Pass | Pass | Pass | — |
| Command catalog | Pass | Pass | Pass | Pass | `runner` also in `install.json`: AR-005 (category 2) |

## Shared Structure Tightness Verdict

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Variant Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `state.json` | Pass | Fail (`schemaVersion`) | Pass | N/A | Scored in category 2 (AR-004) | — |
| `install.json` | Pass | Fail (`version`, `runner`) | Fail | N/A | Scored in category 2 (AR-005) | — |
| GraphQL row additions | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed with a decision for each: `Pass` (settings field, row additions, update source, launcher config hash).

One meaning per word, one word per concept: `Fail` (AR-008).

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches The Owner? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-runtime-installs/*` (9 files) | Pass | Pass | Pass | Pass | Atomic write in two of them is AR-009 (category 5) |
| `agent-runtimes/agent-runtime-installer.ts`, `user-installs.ts` | Pass | Pass | N/A | Pass | — |
| Modified server, web, image, launcher files | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `runtime-management/agent-runtime-installs/` | Pass | Pass | Low | Pass | — |
| Port in `agent-runtimes/` | Pass | Pass (beside its user) | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Embedded-only runtime gate | Pass | Pass | Pass | Pass | — |
| `desktopEmbeddedNode` field (server, GraphQL, web, generated) | Pass | Pass | Pass | Pass | Five web spec files follow the code |
| Vendor argv in `beginUpdate` | Pass | Pass | Pass | Pass | — |
| `canUpdateHere(access)` and its comment | Pass | Pass | Pass | Pass | — |
| Docker README "DSH not included" | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Settings field rename | No | Pass | Pass | Web and server ship together (rule 9) |
| User installs | No (a supported path, UC-013) | Pass | Pass | — |
| Image system part | No | Pass | Pass | FU-001, FU-002 |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–8 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Example Was Needed? | Present And Clear? | Bad Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| State, shim, `install.json` | Yes | Pass | N/A | Pass | — |
| Finding the active copy, update on two modes | Yes | Pass | Pass | Pass | AR-002 asks for the node branch's settle shape |

## Design Walk Verdict

`Fail`. Repeated against the code:

- UC-004 bad version (AC-005): after the rollback, `AUTO_FAILED` is recorded on the waiting record (`update-pass.ts`, `update-notification-records.ts:94-98`). At the next check of that runtime, the status service reports `latestVersion` = the installed version, because the skipped version is filtered. `reconcileRecords` then deletes the waiting record: installed equals `fromRevision` and latest equals installed (`update-notification-records.ts:63-70`). The failure leaves the notification at the next page open (`checkAll`) or background pass. AR-001.
- UC-001 install fails at first start: the reason has no defined path to the row (AR-003).
- UC-006 after an image upgrade: AR-006.
- The other walks (UC-002, UC-003, UC-005, UC-007, UC-009 no downgrade, UC-010…UC-013) hold. Claude's cached path (`claude-sdk-executable-path.ts:13,75-76`) resolves to the always-present shim after the `PATH` binding, so it never sticks to an image copy.

## Material Premise Validation

### P-001 — A rolled-back automatic update's notification is deleted at the next check

- Related requirement: REQ-005, AC-005 ("notification shows the failure").
- Use cases: UC-004.
- Initiating basis kind: `System`.
- Trigger: the hourly update pass with automatic updates on by default (DEC-005), and a new version that fails its check (AC-005's own scenario).
- Path: `UpdatePass.update → runUpdate → node install → post-switch read fails → revertFailedSwitch(N) → failed` → `AUTO_FAILED` on the record for N → next `checkInBackground`/`checkAll` → `latestVersion` filtered to the installed version → `reconcileRecords` deletes the record (`update-notification-records.ts:63-70`).
- Consequence: the notification no longer shows the failure. Only the row's `skippedVersion` remains.
- Reachability: `Reachable`. Review consequence: AR-001.

### P-002 — `previous` refers to an image copy whose version the image upgrade changed

- Related requirement: REQ-006, REQ-007; UC-006, UC-009.
- Initiating basis kind: `Operational`, then `User`.
- Trigger: the owner's update moved codex from the image copy (0.177.4) to a store copy (0.178.0), so `previous = image:0.177.4`. Then the owner upgrades the Docker node's image (launcher `upgrade`) to a release whose image holds 0.177.9, which is not newer than the store copy. Then the owner chooses "Use previous version".
- Path: DS-002 keeps `active = store:0.178.0` (no newer image) and leaves `previous = image:0.177.4`. The row offers 0.177.4. `usePrevious` points the shim at the image copy, which now runs 0.177.9.
- Consequence: the row and the action name a version that no longer exists; C-2's invariant ("previous refers to … the image copy (by version)") is broken.
- Reachability: `Reachable` (two supported actions in sequence, not concurrent). Review consequence: AR-006.

### P-003 — A server update changes the private Node pin

- Related requirement: REQ-007 (survive in-place server updates), QR-003 (disk).
- Initiating basis kind: `Operational`.
- Trigger: a release changes C-6's pin (it is "pinned in the server package", e.g. a Node security release or a new dsh engine range), and the node takes the update in place (autobyteus-305) or on Windows.
- Path: store copies keep `install.json.nodeVersion` = the old pin; new installs ensure the new pin. No rule says whether `node/<old>` is kept while referenced, removed when unreferenced, or whether old copies move to the new Node.
- Consequence: either old Node folders accumulate forever, or a prune removes a Node a shim still runs and that harness stops.
- Reachability: `Reachable`. Review consequence: AR-005.

### P-004 — An agent starts while an update installs

- Related requirement: REQ-004.
- Initiating basis kind: `User` (starts an agent) during a `System` automatic update.
- Path: the refusal runs at `beginUpdate` (`:333`); the install takes about a minute; the switch follows; the agent runs on the copy that becomes `previous`, which is kept.
- Consequence: none for the running agent, but C-2's stated invariant "a switch never happens while that harness's agents run" is not what any owner enforces.
- Reachability: `Reachable`. Review consequence: AR-007 (Low, wording).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-001 — A rolled-back update's failure disappears from its notification at the next check

- Type: `Design Impact`; severity `Medium`; category 11 (Design Walk).
- Protects: REQ-005, AC-005 ("notification shows the failure"), UC-004.
- Scope: `Within Approved Scope`; changes approved behavior: `No`.
- Problem: the design filters a skipped version out of `latestVersion` and keeps the update source as is (Change Scope, Derived consumers). It does not walk DS-005 after the rollback. At the next check, the source reports latest = installed = the record's `fromRevision`, and `reconcileRecords` deletes the waiting record with its `AUTO_FAILED` outcome (`update-notification-records.ts:63-70`). A page open (`checkAll`) does this at once; otherwise the next hourly pass does.
- Evidence: P-001; `agent-runtime-status-service.ts:204-214`; `runtime-update-source.ts:14-25`.
- Required update: decide how the failure stays on the notification after the skip, and walk it through DS-005. Options include keeping the record for the skipped version until a newer version replaces it, or recording the rollback as a handled outcome. Name the owner that decides it. The Solution Designer chooses; the walk must show AC-005's notification state at and after the next check.
- Proportionate: one rule and one walk; no new mechanism required.
- Recipient: Solution Designer.

### AR-002 — The check and rollback of a node update are split between the status service and the installer

- Type: `Design Impact`; severity `Medium`; category 5 (Ownership Overlap And Reuse).
- Protects: REQ-005, UC-004, UC-005.
- Scope: `Within Approved Scope`; changes approved behavior: `No`.
- Problem: in DS-003's node branch the installer installs, checks before the switch, switches and marks the skip. The status service then reads the version, applies a node-only success rule (`== N`, where the user branch keeps "exit 0 and newer") and calls `installer.revertFailedSwitch(N)`, which `UserInstalls` must never receive. So the status service needs to know the mode, which is the `if (nodeInstalls)` the design says it avoids (Concrete Examples, "Update on two modes"). REQ-005's check is decided in two owners: changing it (T-4) touches both. The installer already receives `strategy` and `executable` in `startUpdate`, so it can read the version through the shim itself, "as AutoByteus will run it". The port's `startUpdate` returns a "`RuntimeProcessOperation`-like" result whose meaning for a multi-step install (pre-check failure, rollback, the failure text DS-005 shows) is undefined.
- Evidence: design DS-003, Interface Boundary Mapping (`revertFailedSwitch`: "User: not called"); `agent-runtime-status-service.ts:341-358` (today's one success rule).
- Required update: give the node update's verification one owner. For example, the installer's operation settles with a verified outcome (`updated to N` | `failed: reason`, rollback and skip already done), and the status service applies one rule to it for both modes. Alternatively, record why the split is needed. Define the port's operation and result type, including the text DS-005 records. Remove `revertFailedSwitch` from the port if it no longer has a caller.
- Proportionate: it moves one read and one decision; no new component.
- Recipient: Solution Designer.

### AR-003 — How a background install reaches the row is undefined

- Type: `Design Impact`; severity `Medium`; category 3 (Data-Flow Spines).
- Protects: UC-001's error outcome ("shows that harness as not installed with the reason and is retried"), AC-001 alternate, REQ-001.
- Scope: `Within Approved Scope`; changes approved behavior: `No`.
- Problem: DS-002 installs a missing harness inside the store. The row learns of it only through `onCopiesChanged`, which appears in the Ownership Map and pass 2 but on no spine. Its content is not defined: which command, started or ended, failed with which reason. It is also connected only after the status service exists, while DS-002 may start before then. The same `INSTALL` operation also arises a second way: `checkInBackground` → `installMissing` returns an operation. Who sets the row's `INSTALL running`/`failed` in each case, and how DS-002's failure reason reaches it, is left to implementation.
- Evidence: design DS-002 chain, Ownership Map ("Publishes to"), Interface Boundary Mapping (`onCopiesChanged` absent), Dependency Rules (set after the status service).
- Required update: draw the publication as a return/event spine attached at DS-002's install node. Define its payload, its typed contract and owner, and the row transitions it drives. Choose one path by which the row's `INSTALL` operation is set for both callers. State what a DS-002 install that starts before the listener is connected shows.
- Proportionate: one contract and one spine.
- Recipient: Solution Designer.

### AR-004 — `state.json` carries a schema version field the project forbids

- Type: `Design Impact`; severity `Medium`; category 2 (Data Contract And Persisted Data).
- Protects: REQ-003, REQ-007 (the store's persisted state); project rule (`DESIGN.md` → Data Migration Guideline).
- Scope: `Within Approved Scope`; changes approved behavior: `No`.
- Problem: C-2 has `schemaVersion: 1`. The guideline: "No schema version fields in new or changed formats. Recognize a shape by its structure" (`data_migration_guideline.md:101-103`). Its only reader is the writer, so it is also a field nothing uses.
- Required update: remove `schemaVersion` from C-2 and its example. State the tolerant reader (known fields, ignore unknown) and the exact writer.
- Proportionate: one field.
- Recipient: Solution Designer.

### AR-005 — `install.json` repeats facts, and private Node versions have no lifecycle

- Type: `Design Impact`; severity `Medium`; category 2.
- Protects: REQ-007 (UC-009: in-place server update), QR-003 (disk), REQ-002.
- Scope: `Within Approved Scope`; changes approved behavior: `No`.
- Problem: C-3's `version` repeats the folder name, and its `runner` repeats C-5's per-command runner. Two owners of one fact, and the tightness check says "Yes" to both. C-3's `nodeVersion` ties each copy to the Node pin of the server that installed it. C-6's pin lives in the server package, so a server update can change it (P-003). No rule says when `node/<v>` folders are kept or removed, or whether shims of older copies stay on the old Node. Pruning (C-1 invariants) covers harness version folders only.
- Evidence: design C-1, C-3, C-5, C-6, Shared Structure Tightness Check.
- Required update: give each fact one owner: drop `version` (the folder names it); keep `runner` in one place. Define the private Node lifecycle across a pin change: which versions are kept (those a kept copy's shim runs), when one is removed, and what DS-001/DS-002 do with copies on an older pin. Walk an in-place server update with a new pin.
- Proportionate: contract text and one walk.
- Recipient: Solution Designer.

### AR-006 — A `previous` image reference goes stale after an image upgrade

- Type: `Design Impact`; severity `Medium`; category 2.
- Protects: REQ-006, AC-006, REQ-007, UC-006, UC-009.
- Scope: `Within Approved Scope`; changes approved behavior: `No`.
- Problem: P-002. DS-002 reconciles only `active` against the image copy. A `previous` that names an image copy keeps the old version after the image changed. "Use previous version" then offers one version and runs another, and C-2's invariant fails.
- Required update: add DS-002's rule for an image reference whose version changed, for example refresh it to the image copy's current version, or drop `previous` when that copy is not older than `active`. Walk UC-009 followed by UC-006.
- Proportionate: one reconcile step.
- Recipient: Solution Designer.

### AR-007 — C-2's agent invariant says more than any owner enforces

- Type: `Design Impact` (wording); severity `Low`; category 2.
- Protects: REQ-004.
- Problem: "A switch never happens while that harness's agents run" is not enforced at the switch: the refusal runs when the update starts, and the installer never checks agents (P-004). What actually holds is that the start is refused while agents run, and that a copy an agent may still run (active or previous) is never pruned.
- Required update: state the invariant that holds.
- Recipient: Solution Designer.

### AR-008 — "Harness" becomes a second name for agent runtime, and the new terms are not in the glossary

- Type: `Design Impact`; severity `Medium`; category 5.
- Protects: REQ-001/REQ-002 texts and docs; project rule (`DESIGN.md` → `GLOSSARY.md`, Principle 9).
- Scope: `Within Approved Scope`; changes approved behavior: `No`.
- Problem: the glossary says "always say 'agent runtime'" and "there are no short forms" (`GLOSSARY.md:750-756`). The design's naming check says "user text says harness where the page already does" and "Docs define both words once". The page does not say harness: no "harness" in `localization/messages/en/agentRuntimesSettings.ts`, apart from the name DeepSeek Harness. The design also introduces node installs, user installs, store, image copy, store copy, active/previous copy, shim, skipped version and private Node, but the file mapping does not add them to `GLOSSARY.md`.
- Required update: use "agent runtime" in code, UI and docs, with "harness" only in the founder's quoted words. Add the new terms to `GLOSSARY.md` in the file mapping. Correct the naming-check row.
- Recipient: Solution Designer.

### AR-009 — Atomic writes get two new owners beside an existing one

- Type: `Design Impact`; severity `Medium`; category 5.
- Protects: UC-004, UC-006 (state and shim writes; "a crash never leaves half a shim").
- Scope: `Within Approved Scope`; changes approved behavior: `No`.
- Problem: the reuse check leaves the search to implementation ("implementation searches; reuse a helper if one exists"). The file mapping gives the atomic write to both `node-installs-state.ts` and `runtime-shim.ts`. `persistence/file/atomic-json-sync.ts:6` (`writeAtomicJsonSync`: temp file, fsync, rename) already owns this for JSON. The shim needs a text write with mode 0755, a small extension of the same owner.
- Required update: name `persistence/file/` as the owner. State and shim writes both use it, extended by a text write with a mode, and neither new file holds its own copy.
- Proportionate: one helper extended, two duplicates avoided.
- Recipient: Solution Designer.

### AR-010 — Two stale line citations

- Type: `Design Impact` (wording); severity `Low`; category 1 (Use Cases And Behavior Basis).
- Problem: `agent-runtime-status-service.ts:303-336` (`beginUpdate` is at `:328-359`, at the original base too) and `check:262-285` (at `:273-305`), in the design spec and investigation notes F-16.
- Required update: correct the lines.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-010 (Low) |
| 2 | `Data Contract And Persisted Data` | 8 | AR-004, AR-005, AR-006 (Medium); AR-007 (Low) |
| 3 | `Data-Flow Spines` | 8 | AR-003 |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 8 | AR-002, AR-008, AR-009 |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 8 | AR-001 |

Overall: 9.2 / 10 (101.5 / 11). Pass bar 9.5 in every category: not met (categories 2, 3, 5, 11).

## Classification

`Design Impact`. No Requirement Gap: every finding is a correction inside the approved requirements.

## Recommended Recipient

Solution Designer.

## Residual Risks

- U-02 (dsh 0.3.0-rc.1 in a real run) and U-05 (agy's switch name) stay with validation and implementation, as the design says. If agy's switch name is wrong, agy may rewrite its own version folder; the version read still reports what runs.
- `agent-runtime-installs` imports the whole Antigravity strategy module for `antigravityManifestUrl` (it reaches about 1,275 files). This is not a cycle and has one owner; moving the URL next to `antigravityCommand` would be a lighter edge. A suggestion, not a finding.
- The launcher's `storage` text (`container-config.sh:81-98`, `ContainerConfig.ps1:92-99`) lists the workspace volume. Implementation shows it only when the volume exists, as DS-006 does for the mount.
- FU-003 (kept cycle `agent-runtime-strategy.ts` ↔ `agent-runtime-sign-in-reader.ts`) is recorded in `follow-ups.md`.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (P-001…P-004 reachable, each tied to a finding)
- Score: overall 9.2/10. Below 10: category 1 at 9.5 (AR-010), category 2 at 8 (AR-004, AR-005, AR-006, AR-007), category 3 at 8 (AR-003), category 5 at 8 (AR-002, AR-008, AR-009), category 11 at 8 (AR-001).
- Notes: the approach holds: node installs in the data folder; shims first on the server's `PATH`; the image's system part unchanged (verified against `check-system-level.mjs`); one installer port; one node policy. The findings are corrections inside it.
