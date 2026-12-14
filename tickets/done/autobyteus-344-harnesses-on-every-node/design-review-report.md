# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/autobyteus-344-harnesses-on-every-node/requirements-doc.md` (approved by the founder, SR-001; SR-002 wording alignment; unchanged at SR-003)
- Upstream Investigation Notes: `…/investigation-notes.md` (F-21 added at SR-003; F-16 citations corrected)
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001, SR-002, SR-003)
- Reviewed Design Spec: `…/design-spec.md` (SR-003, status `Ready`; the founder approved the design direction at SR-002, and the behavior is unchanged at SR-003)
- Supplemental Task Artifacts Reviewed: `probes/`, `evidence/`, `follow-ups.md` (FU-001…FU-003), `solution-designer-handoff.md` (round 2)
- Relevant Solution Revision IDs: SR-003 (design revision), SR-002 (design), SR-001 (requirements basis)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: design revision SR-003 after ARCH-REV-001 (`Fail`, `Design Impact`)
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: branch `codex/autobyteus-344-harnesses-on-every-node` at `a5c0669684`, base `origin/personal` `76002e753d`.
  - Since round 1 (`c6f093ab84`), only ticket documents changed: `git diff --stat c6f093ab84..a5c0669684 -- ':!tickets'` is empty. So round 1's code evidence and its module graph (2,366 files) still apply.
  - Opened again this round: `update-notifications/services/update-notification-records.ts:30-73`, `update-pass.ts:100-177`, `runtime-management/agent-runtimes/agent-runtime-status-service.ts:175-215,273-330`, `runtime-version.ts:53-61`, `persistence/file/atomic-json-sync.ts` and its importers, `api/graphql/types/agent-runtimes.ts`, `GLOSSARY.md`.

## Routing Classification Review

- Task size `Large`, architectural risk `High`. The rationale is unchanged and confirmed.
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: None.
- Design approval: `Obtained`. SR-003 changes how the design is built, not the behavior the founder was shown. Each SR-003 change maps to an ARCH-REV-001 finding inside the approved requirements.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements and intended behavior: unchanged since round 1.
- Relevant existing behavior, confirmed again this round:
  - A shim that exits 127 makes `readRuntimeVersion` return null (`runtime-version.ts:61`), so `readInstalled` reports the runtime as not installed (`agent-runtime-status-service.ts:308-317`). C-4's claim holds, and so does DS-009's trigger.
  - `reconcileRecords` (`update-notification-records.ts`):
    - a waiting record whose latest version is unchanged is kept as it is (`:52-59`);
    - a handled record is left alone when latest = installed (`:62`);
    - a waiting record with latest = installed = `fromRevision` is deleted (`:63-70`).
  - Every refusal other than "agents running" maps to `skipped` (`update-pass.ts:162`), and `toReport` returns null for it, so nothing is recorded (`:176`).
- Scope guardrail: unchanged. UC-007 ("the node stops installing and updating") matches `startInstall` returning null while the switch is off. Manual Update still works, because the switch governs only automatic work, as it does today.
- Every prospective blocking finding traceable to an approved ID: N/A (no blocking finding).
- Remaining material ambiguity: None.
- Use cases missing from the design: None.
- Statements about existing code: all hold this round. This includes the corrected `:328-359` and `:273-305`, the new `:52-59`, `:62`, `:64-71`, `update-pass.ts:100-117` and `:158-162`, and `antigravityManifestUrl` (`antigravity-agent-runtime-strategy.ts:20`).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-009 row path; DS-008) | Confirmed | — |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-004 | Changed | Pass | Pass | Pass (C-10 outcome; C-11 and the DS-005 walk) | Confirmed | — |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass (DS-002 steps 2–3) | Confirmed | — |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-009 | Changed | Pass | Pass | Pass (C-6 pin change; image references) | Confirmed | — |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-011 | New | Pass | Pass | Pass | Confirmed | — |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-013 | Passing through | Pass | Pass | Pass (`UserInstalls` with today's rule) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Probes and evidence | Pass | Pass | Pass | Pass (the design says the contract replaces the probe's `install.json`, which is only an illustration) | Pass | — |
| `follow-ups.md` FU-001…FU-003 | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Task Design Health Assessment, SR-003 | — |
| Root-cause classification is explicit and evidence-backed | Pass | `No Design Issue Found` | — |
| Refactor decision is explicit | Pass | Vendor rule moved into `UserInstalls`; atomic write extended | — |
| Refactor decision is supported by the design sections | Pass | C-10, Ownership pass 3, file mapping | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked, With An Example? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It Without Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 store layout | Pass (the version is the folder name) | Pass (staging → rename; C-6 Node lifecycle) | Pass | Pass (RT-01) | Pass | Pass |
| C-2 `state.json` | Pass (no schema version; tolerant reader, exact writer) | Pass (image references refreshed; the invariants state what holds) | Pass | N/A (new) | Pass | Pass |
| C-4 shim | Pass | Pass | Pass | Pass (exit 127 → not installed, `runtime-version.ts:61`) | Pass | Pass |
| C-5 catalog | Pass (the one owner of entry and runner) | Pass | Pass | Pass | Pass | Pass |
| C-6 private Node | Pass | Pass (install, choice, pin change, removal, offline) | Pass (walk "UC-009 with a new pin") | Pass | Pass | Pass |
| C-7 GraphQL | Pass | Pass | Pass | N/A | Pass | Pass |
| C-8, C-9 | Pass | Pass | Pass | Pass | Pass | Pass |
| C-10 installer port | Pass | Pass (the outcome never rejects; rollback and skip happen before it settles) | Pass | Pass | Pass (`RuntimeUpdateResult` stays the status service's answer, built from the outcome) | Pass |
| C-11 skipped-version rule | Pass | Pass (when a skip ends) | Pass (DS-005 after a rollback and after going back) | Pass (`update-notification-records.ts:52-62`, `update-pass.ts:162,176`) | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Store and `state.json` | `Discard or Rebuild` | Pass | Pass | N/A | Pass | The format now follows the guideline |
| `AUTO_UPDATE_AGENT_RUNTIMES` | Not Affected | Pass | Pass | N/A | Pass | — |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner Clear? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Off Main Line? | Secondary Spine Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded local | Pass | Pass | N/A | Pass | Pass (it installs nothing now) | Pass | Pass | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass (the installer verifies; the status service applies one rule) | Pass | N/A | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Return/event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-006, DS-007 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-008 | Return/event | Pass | Pass | Pass (publisher and handler named) | Pass | Pass | Pass | Pass (at DS-002's switch) | Pass |
| DS-009 | Primary | Pass | Pass | Pass | Pass | Pass (the one row-visible install path) | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRuntimeStatusService` | Pass | Pass | Pass | Pass | The only caller of `startUpdate`, `startInstall` and `startUsePrevious` |
| `AgentRuntimeNodeInstalls` | Pass | Pass | Pass | Pass | — |
| `AgentRuntimeNodePolicy` | Pass | Pass | Pass | Pass | — |
| `persistence/file` | Pass | Pass | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Process, version, source fetch, manifest, dsh package | Pass | Pass | N/A | Pass | — |
| Atomic write | Pass | Pass (`writeAtomicTextSync` beside `atomic-json-sync.ts`; the JSON write calls it with mode 0600, as today) | Pass | Pass | Its four importers (`person-profile-store.ts`, `github-rate-limit-gate.ts`, `github-skill-source-store.ts`, `personal-settings-store.ts`) keep the same behavior |
| Record behavior after a skip | Pass | Pass (reused unchanged) | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Update verification | node installer; `UserInstalls` (rule moved from `agent-runtime-status-service.ts:341-358`) | One owner per mode | Pass | — |
| Atomic write | `persistence/file` | One owner | Pass | — |
| Runner, entry and version of a copy | catalog; folder name | One owner each | Pass | — |
| Row-visible install | status service (DS-009) | One path | Pass | — |
| Skipped version and its meaning | store (the fact); status service (the C-11 rule) | One owner each | Pass | — |
| Install mode (`USER`/`NODE`) | policy (decides); the port's `readonly mode` (the chosen installer) | Not listed | Pass for the decision: the composition chooses the installer from the policy, so the port's `mode` follows it | It is not named which of the two GraphQL reads (AR-011, Low) |
| Vocabulary | `GLOSSARY.md` | "agent runtime" only | Pass (no "harness" left in the design except DeepSeek Harness and the ticket name) | — |

## Dependency Graph Verdict

The round 1 module graph applies unchanged, because no source file changed. The edges new this round:

- `persistence/file/atomic-json-sync.ts` → the new `atomic-text-sync.ts`. Both import only Node built-ins, so there is no cycle.
- `agent-runtime-installs/*` → `persistence/file/*`. `persistence/file` reaches nothing in `runtime-management`, and the design lists the reverse edge as forbidden.
- `agent-runtime-installs/*` → `agent-runtimes/agent-runtime-installer.ts`. The port imports only types from `agent-runtimes`, and nothing there reaches back to `agent-runtime-installs` (that edge is forbidden).

The planned graph is explicit except for one edge (AR-011). The GraphQL query `agentRuntimeInstallMode` is served by `api/graphql/types/agent-runtimes.ts`, which today imports only the status service (`:3-4`).

- The Ownership Map and the Boundary Map list "GraphQL" as a user of the policy.
- The Dependency Rules table has no edge from `api/graphql/types/agent-runtimes.ts` to `agent-runtime-installs/agent-runtime-node-policy.ts`.
- Nor does it give a path through the status service to the port's `mode`.

Either edge is safe: the policy is a leaf, and the resolver already imports the status service. The planned graph should still name the one in use, so the check after implementation can verify it.

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No (kept: FU-003) | round 1 graph; the new modules are leaves | — | Pass |
| An edge back against a spine | No | the forbidden edges are listed | — | Pass |
| A lower-level module depending on a higher one | No | `persistence/file` → `runtime-management` is forbidden | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | `PATH` is bound before any agent runtime can start (Principle 13, `server-runtime.ts:150-213`). The composition connects the listener; an early event is dropped harmlessly because rows start `notChecked` | — | Pass |
| An unused or missing edge | Yes, in the plan only | the GraphQL reader of the install mode | The reader of the fact is not named: name it, and drop the port's `mode` if nothing reads it | Low (AR-011) |

## Interface Boundary Verdict

| Interface / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `AgentRuntimeInstaller` (C-10) | Pass | Pass | Pass | Low | Pass |
| `RuntimeInstallOperation.finished` | Pass | Pass | N/A | Low | Pass |
| `startUsePrevious(kind)` | Pass | Pass | Pass | Low | Pass |
| `writeAtomicTextSync(destination, text, mode)` | Pass | Pass | Pass | Low | Pass |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership Allocation Is Clear? | Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-runtimes`, `agent-runtime-installs`, `persistence/file`, `update-notifications`, `computers`, image, launcher, web | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Copy reference, catalog, install operation and outcome | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Variant Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `state.json` | Pass | Pass | Pass | N/A | Pass | — |
| `RuntimeInstallOutcome` vs `RuntimeUpdateResult` | Pass | Pass | Pass (the outcome is the installer's answer; the result is the status service's answer to its callers) | Pass | Pass | — |
| GraphQL row additions | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers are listed with a decision for each: `Pass`. One meaning per word: `Pass`.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches The Owner? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-runtime-installs/*` (8 files; `install.json` is gone) | Pass | Pass | Pass | Pass | — |
| `agent-runtimes/agent-runtime-installer.ts`, `user-installs.ts` | Pass | Pass | N/A | Pass | — |
| `persistence/file/atomic-text-sync.ts` | Pass | Pass | Pass | Pass | — |
| `GLOSSARY.md` and docs | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-runtime-installs/`, the port in `agent-runtimes/`, `persistence/file/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The embedded-only gate, `desktopEmbeddedNode`, the vendor rule in `beginUpdate`, `canUpdateHere(access)`, the README line, and the JSON write's own temp/rename body. `revertFailedSwitch` and `installMissing` were never built and are dropped from the design | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Settings field, `schemaVersion`, user installs | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–9 | Pass (the atomic write comes first, and the port lands with existing tests green before node installs) | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Example Was Needed? | Present And Clear? | Bad Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| State, shim, update on two modes, no downgrade, failure stays visible | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`. Repeated against the code:

- **UC-004, a bad version, and its notification (AR-001):**
  1. The rollback settles `failed("N did not start…")`, which is recorded as `AUTO_FAILED` on the record waiting for N.
  2. At the next check, C-11 (`failedCheck`) reports latest N. N ≠ installed M, and the record already waits for N, so `:52-59` leaves it unchanged.
  3. The pass retries the candidate after the interval (`:105`). `runUpdate` is refused with `VERSION_SKIPPED`. `:162` maps that to `skipped`, and `toReport` returns null (`:176`).
  4. The record keeps `AUTO_FAILED` until N' replaces it.
- **UC-006, the notification after going back (`wentBack`):** after an automatic update to N, the record is handled. Going back makes installed = M, and C-11 reports latest = M. `:62` skips a handled record, so no "N available" notification comes back.
- **UC-001 on an older image:**
  1. The shim exits 127, `readRuntimeVersion` returns null (`runtime-version.ts:61`), and the row is not installed (`agent-runtime-status-service.ts:186`).
  2. DS-009's `startInstall` runs. It returns null on a temporary computer or when the switch is off.
  3. A failure shows on the row and is retried at the next due check.
- **UC-009 followed by UC-006:** DS-002 steps 2–3 refresh or drop the image reference.
- **UC-009 with a new Node pin:**
  - C-6 installs the pinned Node, rewrites the node-runner shims, and removes the old Node only when no shim names it.
  - Offline, nothing changes, and the install is retried at the next start.
- **DS-008 before the listener is set:** the event is dropped. Rows start `notChecked`, and the first check reads the shim as it is, so no row is wrong.
- **UC-013:** `UserInstalls` keeps today's rule (`:341-358`), with no store and no `PATH` change.

## Material Premise Validation

The round 1 premises, rechecked:

- P-001 (`Reachable`): answered by C-11 and the DS-005 walk.
- P-002 (`Reachable`): answered by DS-002 steps 2–3.
- P-003 (`Reachable`): answered by C-6.
- P-004 (`Reachable`): answered by the restated invariant.

This round needed no new premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

### Prior findings (ARCH-REV-001)

| ID | Status | Verified In |
| --- | --- | --- |
| AR-001 | Resolved | C-11; the DS-005 walk; checked against `update-notification-records.ts:52-62` and `update-pass.ts:105,162,176` |
| AR-002 | Resolved | C-10 (outcome type; node steps 1–7; `UserInstalls` holds today's rule); DS-003; Ownership pass 3; `revertFailedSwitch` removed |
| AR-003 | Resolved | DS-008 (payload, owner, behavior before the listener is set); DS-009 (the one row path); DS-002 installs nothing. C-4's "not installed" checked at `runtime-version.ts:61` |
| AR-004 | Resolved | C-2: no schema version; tolerant reader, exact writer, key-set test |
| AR-005 | Resolved | C-1 (no `install.json`), C-5 (entry, runner), C-6 (Node lifecycle), Data Contract Validation row "UC-009 new Node pin" |
| AR-006 | Resolved | DS-002 steps 2–3; walk "UC-006 after UC-009" |
| AR-007 | Resolved | Invariants: what holds about running agents |
| AR-008 | Resolved | The "Words" line; Terminology entries for `GLOSSARY.md`; naming check corrected |
| AR-009 | Resolved | `persistence/file/atomic-text-sync.ts`, which the JSON write calls; Ownership Boundaries |
| AR-010 | Resolved | The design and F-16 cite `:328-359` and `:273-305` |

### AR-011: The reader of the install mode is not in the planned graph (new, Low)

- Type: `Design Impact` (wording); severity `Low`; category 6 (Dependency Graph).
- Protects: UC-005. The web's `canUpdateHere(access, installMode)` and `showsAgentRuntimeUpdates` read C-7's `agentRuntimeInstallMode`.
- Problem:
  - The install mode has a decider, the policy, and a derived copy, the port's `readonly mode` on the installer the composition chose.
  - The Ownership and Boundary Maps say GraphQL uses the policy.
  - The Dependency Rules table has no edge from `api/graphql/types/agent-runtimes.ts` to the policy, and no path to the port's `mode` either.
  - Nothing else in the design reads `mode`.
- Required update (in passing): name one reader path in the Dependency Rules. Either option is safe, because the policy is a leaf and the resolver already imports the status service.
  - Option 1: the GraphQL resolver imports `agent-runtime-installs/agent-runtime-node-policy.ts`. Remove `mode` from the port if nothing else reads it.
  - Option 2: a status-service method returns its installer's `mode`. Remove "GraphQL" from the policy's users.
- Recipient: implementation fixes it in passing. The Solution Designer may correct the table.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 9.5 | AR-011 (Low) |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 10 | — |

Overall: 9.95 / 10 (109.5 / 11). Every category meets the pass bar of 9.5.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer, then the Solution Designer (informational).

## Residual Risks

- **When "Use previous version" cannot read the version.** The design says `startUsePrevious` re-reads the version through the shim and settles `installed(previous version)`. It does not say what happens when that read fails. No supported path leads there: the previous copy ran before, and DS-002 drops vanished image references. Implementation should still settle `failed` with the reason and switch back, so the operation never reports a version it could not read.
- **U-02 and U-05.** These stay with validation and implementation, as the design says.
- **The `antigravityManifestUrl` import.** The import of `antigravity-agent-runtime-strategy.ts` for `antigravityManifestUrl` is heavy. It is not a cycle, and the design records it as a residual note.
- **A pin change while an agent runs.** A pin change removes an old private Node while an agent started on it may still run. Linux keeps the loaded executable, but any `node` process that agent later starts by absolute path would fail. The design's Risks cover this with "Use previous version". Validation should run a pin change while an agent runs.
- **The kept cycle.** It is recorded in FU-003.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10. Below 10: category 6 at 9.5 (AR-011, Low).
- Notes: all ten ARCH-REV-001 findings are resolved, each verified in the current artifacts against the code. AR-011 is a Low for implementation to fix in passing.
