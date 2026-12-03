# Design Review Report — application-configuration-follow-ups (autobyteus-39), Round B (revision SR-006)

Round A's review is ARCH-REV-001 (Pass, delivered). Round B was reviewed in ARCH-REV-002 (Fail, AR-B01) and ARCH-REV-003 (Pass, SR-005). This report is the latest result. It covers SR-006, which revises Round B after the code reviewer's failure-origin review CRR-006 (CR-006) and decision DEC-009. Verdicts on Round B sections that SR-006 does not touch are carried from ARCH-REV-003 and marked so.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-006: REQ-010/AC-013 widened by DEC-009; AC-009 given its load condition)
- Upstream Investigation Notes: `investigation-notes.md` (F-28…F-32)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-006)
- Reviewed Design Spec: `design-spec.md`, section "Round B revision SR-006" (l.607-663), commit `d6d134f625`
- Supplemental Task Artifacts Reviewed:
  - `evidence/SD-03-sqlite-busy-timeout-probe.log` (`probes/sd03/run.sh`);
  - `evidence/SD-04-prisma-busy-probe.log`;
  - `evidence/B-11-config-under-write-load.log` (API/E2E).
- Relevant Solution Revision IDs: SR-004, SR-005, SR-006
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4 (third round of Round B)
- Trigger: SR-006, Design Impact CR-006 (CRR-006, from API-REV-002 F-2) and DEC-009 (from API/E2E FU-008)
- Prior Review Round Reviewed: ARCH-REV-003 (Pass, no open findings)
- Latest Authoritative Round: 4
- Current-State Evidence Basis:
  - code at `d6d134f625`: every `new DatabaseSync(` in `autobyteus-server-ts/src` (grep); `applicationSetupHeader.ts`; `ApplicationShell.vue` pill and gate uses; Node and image pins (`TESTING.md` l.182, workflows, `Dockerfile.monorepo`);
  - a local `node:sqlite` probe of a lock held on the same thread (below).

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High` (unchanged). SR-006 changes the open behavior of every application-storage database in both hosts, and the cross-process write path.
- Independent review required: `Yes`.
- Correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved intent:
  - REQ-008 / AC-009: the command works while the host runs. Under agent write load, B-11 measured 8 busy answers in 146 (F-28), so the earlier premise "short transactions make collisions unlikely" is contradicted, and the design's own escalation trigger fired.
  - REQ-010 / AC-013: widened by DEC-009 under Ryan's delegation. The card pill and the entry gate on the setup page follow the setup kind.
- Scope guardrail: unchanged. WAL is explicitly out of scope, with a recorded reason. CR-005 (hidden-prompt control keys) is a Local Fix owned by implementation and is not under review here.
- Statements about existing code, opened at their lines:
  - **F-31.** Exactly 16 `node:sqlite` open sites in application storage pass no timeout. Verified by grep:
    - `application-platform-state-store.ts` l.37, 150, 168, 196;
    - `application-global-platform-state-store.ts` l.16, 40;
    - `application-storage-lifecycle-service.ts` l.108, 128, 148, 149;
    - `application-migration-service.ts` l.73, 74;
    - `application-execution-event-journal-store.ts` l.100;
    - `application-run-binding-store.ts` l.82;
    - `application-engine-storage-health.ts` l.13.
    
    The only other site, `custom-provider-readable-id-application-selector-migrator.ts` l.160, is excluded with its reason. The configuration value store and the launch-override store open through the platform state store, so they are covered. Confirmed.
  - **F-29.** Timeout 0: the command got 92/200 busy and the writer 105/1,057. Timeout 5000: 0/0, longest wait 141 ms. Confirmed from the log.
  - **F-30.** Prisma waits about 5 s: a 2 s lock passed after 2,085 ms, and an 8 s lock failed at 5,093 ms. Confirmed from the log.
  - **F-32.** The kind is decided once in `buildApplicationSetupHeader` (`applicationSetupHeader.ts` l.15-28). The shell's fixed keys are at `ApplicationShell.vue` l.46 (pill), l.101 and l.104 (gate title and description through `preEntryGateDescription`, l.345-348), and l.233 (starting canvas). Confirmed. The grep finds no other use of the gate keys outside the shell.
  - F-29's runtime sentence names the Docker builder image (`node:22-bookworm`). The image that runs a Docker node is `autobyteus/chrome-vnc` (`Dockerfile.monorepo` l.73). See AR-B02.

| Behavior ID | Kind | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-005 | Operational | Pass | Pass (F-28…F-31 measured) | Pass (DS-B1: every application-storage open waits up to 5 s in both processes) | Confirmed | AR-B02 (Low) |
| BEH-007 | User | Pass | Pass (F-32) | Pass (DS-B3 extended: panel → `setup-kind-change` → shell texts) | Confirmed | — |
| BEH-006, BEH-008 | — | carried from ARCH-REV-003 | — | — | Confirmed | — |

### The bounded wait

- **Both directions.** `openApplicationDatabase` is shared code, so the host's writes wait for the command's short transactions just as the command waits for the host's. SD-03 measured the failure in both directions.
- **One bound for the data dir.** Prisma already waits about 5 s on the vault and operational database (SD-04). Using the same 5000 ms for application storage gives every store the two processes share the same bound. A lock held longer than that is a stuck holder, and the existing value-free busy line remains the answer.
- **Event-loop blocking in the host (the stated residual risk).** I checked whether the wait can turn into a freeze inside one process. `node:sqlite` waits synchronously:
  - A probe holding `BEGIN IMMEDIATE` on connection A and opening a writer B on the same thread made B fail after the full timeout (313 ms with a 300 ms bound). A reader B under A's RESERVED lock succeeded at once.
  - So a nested *write* to the same file inside an open host transaction would now freeze the process for 5 s before failing, where today it fails at once.
  - Today such a nesting fails on every call (timeout 0), so no working path contains it. Every store opens, runs its synchronous callback and closes, with no `await` in between (`application-platform-state-store.ts` l.145-200). Nested reads are unaffected.
  
  The premise is `Not Reachable` on current code (MP-B03). The design's residual risk, a 5 s bound on a cross-process wait, stands as stated.
- **WAL stays out.** WAL would change the journal mode of every stored application database (`-wal`/`-shm` files, read-only opens needing `-shm`), which is a Principle 5 transition. The measured problem does not need it. The decision is evidence-based. `Not Affected` is correct for this revision: a busy timeout changes no stored byte or file mode.

### Setup-kind texts (DEC-009)

- The panel's `buildApplicationSetupHeader` stays the one owner of the kind (Principle 11). It gains `kind` in its result, and the panel emits it beside `setup-state-change`.
- The shell keeps the received kind and maps it to texts with `applicationSetupGateTexts(kind)`, in the same file as the header builder. It does not recompute the kind.
- Both shell mounts of the panel (l.91 setup page, l.173 Configure panel) emit for the same application. The shell's gate texts are shown only on the setup page.
- The loading state uses the "both" title and the existing waiting reason, as REQ-010 states. A slots-only app shows "App setup" until it loads, then "Launch setup". That is approved (REQ-010: "Until the setup has loaded, the pills show 'App setup'").

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| SD-03 probe + log | Pass | Pass (F-29) | Pass | Pass | Pass (evidence) | — |
| SD-04 probe + log | Pass | Pass (F-30) | Pass | Pass | Pass (evidence) | — |
| B-11 log (API/E2E) | Pass | Pass (F-28) | Pass | Pass | Pass (evidence) | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | SR-006 Decision: a rule missing at every site | — |
| Root cause evidence-backed | Pass | Measured (SD-03) rather than read. The earlier unmeasured premise is named as the cause of the miss. | — |
| Refactor decision explicit | Pass | One owner for how databases are opened, applied at 16 sites | — |
| Reflected in design | Pass | Change Inventory | — |

## Data Contract Verdict

`N/A` for SR-006. No stored or exchanged shape changes: the busy timeout is connection behavior, and the setup kind is an in-component event within the web host. The command's operator contract is unchanged except for the load condition on AC-009. The Round B contract verdicts are carried from ARCH-REV-003.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner / Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-B1 | Primary | Pass | Pass | Pass | Pass | Pass. The open rule is an off-spine concern owned by `openApplicationDatabase`, which every store calls. | Pass | Pass |
| DS-B3 | Primary | Pass | Pass | N/A | Pass | Pass: panel (kind) → `setup-kind-change` → shell (texts) | Pass | Pass |
| DS-B2 | Primary | carried from ARCH-REV-003 | | | | | | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `openApplicationDatabase` | Pass | Pass | Pass (all 16 sites; the migrator is excluded with a reason) | Pass | A new `new DatabaseSync(` in application storage would bypass it. Worth a guard test (note N-B4). |
| `buildApplicationSetupHeader` (kind owner) | Pass | Pass | Pass (the shell does not recompute) | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. The orchestration stores and the engine's storage health already depend on application storage for their paths. Using its open function keeps the same direction.

Composition (Principle 16): `Pass`. A module function with a constant, and no lookup.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `openApplicationDatabase(filePath, { readOnly })` | one application-storage database | Pass | Pass | Low | Pass |
| `setup-kind-change` / `applicationSetupGateTexts(kind)` | setup kind | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `openApplicationDatabase` owns the wait, an invariant that today is missing at every caller. It is not a forwarder.

## Existing Capability / Subsystem Reuse Verdict

`Pass`:

- Prisma's existing wait is reused as the bound's reference rather than changed;
- the header builder is extended rather than duplicated in the shell.

## Subsystem / Capability-Area Allocation Verdict

`Pass`. `application-storage/utils/` owns how application storage is opened. The web util owns the setup kind and its texts.

## Reusable Owned Structures / Shared Structure Tightness

`Pass`. There is one constant and one function. `kind` is a closed union (`loading | slots | settings | both`) in the existing header result.

Derived consumers: `Pass`. The shell's four text positions are listed (pill l.46, gate l.101 and l.104, canvas l.233).

Vocabulary: `Pass`. "Setup kind" is used consistently, and the localization keys follow the existing pattern.

## File Responsibility Mapping Verdict

`Pass`. One new file. Each modified file keeps its concern.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`. The 16 bare `new DatabaseSync(` calls are replaced, and the shell's fixed pill and gate keys are replaced by kind-based texts. No dead code is introduced.

## Legacy / Backward-Compatibility Verdict

`Pass`. Nothing is kept side by side.

## Persisted-Data Transition Verdict

`Not Affected` for SR-006: the busy timeout changes no file. WAL is excluded for exactly this reason. `Pass`.

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| SR-006 change inventory + verification (unit wait test, B-11 rerun, specs per kind and locale, escalation trigger) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The function is given in full, and the texts are in the requirements doc.

## Material Premise Validation

### MP-B03 — A host transaction meets its own process's lock and freezes the event loop for the full wait

- Related: SR-006 residual risk; BEH-005.
- Initiating basis: `System`. A host store opens a second connection to the same file and writes while its own transaction is open.
- Path: measured. On one thread, a writer blocked by a held `BEGIN IMMEDIATE` waits the full timeout and then fails. A reader is not blocked.
- Lifecycle evidence:
  - The stores open, run a synchronous callback and close, with no `await` while a connection is open (`application-platform-state-store.ts` l.145-200).
  - A nested same-file write inside a transaction fails on every call today (timeout 0), so no working path contains one.
- Reachability: `Not Reachable` on current code.
- Consequence: no finding. Note N-B4 asks for a guard against new bare opens.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (ARCH-REV-004). The measured cause, the single-owner fix at all 16 sites, the bound shared with Prisma, the WAL exclusion and the DEC-009 wording flow are sound. One `Low` finding (AR-B02) is named for implementation.

## Findings

### AR-B02 — The wait depends on a Node version the design does not state for the standalone runtime

- Type: `Design Impact`
- Severity: `Low`. It changes neither what is built nor how it behaves on the project's Node. Category 1.
- Protects: REQ-008 / AC-009 (the command works under load).
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem:
  - `node:sqlite`'s `timeout` option exists from Node v22.16.0 and v23.10.0. On earlier 22.x releases (from 22.5, where `node:sqlite` exists) the option is ignored, so the busy answers would silently remain.
  - F-29 states support for "the Docker image `node:22-bookworm`". That is the builder stage; the runtime image is `autobyteus/chrome-vnc` (`Dockerfile.monorepo` l.10, l.73).
  - The runtime that matters for CR-006 is the operator's Node running `autobyteus-app start|dev|config`. The project pins only "Node 22" (`TESTING.md` l.182; workflows `node-version: 22`).
- Required update, in implementation, no design round:
  - state the minimum (Node ≥ 22.16) where the devkit documents its requirements;
  - correct F-29's sentence to name the operator's Node.
  
  A runtime check is not required.
- Why proportionate: one documentation line. The measured fix holds on the project's Node.
- Recommended recipient: Implementation Engineer, named in the pass handoff.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 9 | AR-B02 (Low) |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

- Overall: 9.9 / 10. Every category is at 9 or above, so this is a clean pass. ARCH-REV-003 recorded no scorecard, so every category is scored this round.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`). The Solution Designer gets an informational notification.

## Residual Risks

- N-B4 (implementation guidance): add a guard (an architecture or unit test) that application storage (`application-storage/`, `application-orchestration/stores/`, `application-engine/services/`) has no bare `new DatabaseSync(` outside `open-application-database.ts`. A new bare open would quietly drop the wait. The excluded migrator should be listed in the guard, not left implicit.
- N-B3 (from ARCH-REV-003) still applies: `AppConfig` prints `console.info` to stdout, so the command routes it to stderr.
- The host's event loop can wait up to 5 s on a lock held by another process (the design's stated residual risk). Today the same moment is a failed write.
- FU-007 is unchanged.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-004)
- Material-Premise Gate: `Pass` (MP-B03 Not Reachable)
- Score: 9.9 / 10; lowest category 1 (9, AR-B02 Low)
- Notes: Medium / High confirmed. CR-005 is implementation's Local Fix, folded into the same implementation round.
