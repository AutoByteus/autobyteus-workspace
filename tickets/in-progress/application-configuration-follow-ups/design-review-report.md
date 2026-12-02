# Design Review Report — application-configuration-follow-ups (autobyteus-39), Round B

Round A's review (ARCH-REV-001, Pass) is recorded in `architecture-review-revision-record.md` and in git history. Round A is delivered. This report is the latest result and covers Round B.

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-configuration-follow-ups/requirements-doc.md` (SR-004; REQ-008…REQ-011, AC-009…AC-014)
- Upstream Investigation Notes: `investigation-notes.md` (F-23…F-27 for Round B)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-004)
- Reviewed Design Spec: `design-spec.md`, part "Round B" (l.344-570), commit `f61bfe2151`
- Supplemental Task Artifacts Reviewed: `follow-ups.md` (FU-006, FU-007)
- Relevant Solution Revision IDs: SR-004
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2 (first round of Round B)
- Trigger: Architecture Design Complete, Round B (items 2, 3, 4), Medium / High
- Prior Review Round Reviewed: ARCH-REV-001 (Round A, Pass). No Round B findings to recheck.
- Latest Authoritative Round: 2
- Current-State Evidence Basis: code read in the worktree at `f61bfe2151` (base `origin/personal` @ `fb5ee68322`):
  - catalog transition service, plan, bundle service staging, file bundle provider scan;
  - configuration service removal method;
  - standalone host process-resource initialization, config materializer, `AppConfig.initialize`, standalone package validator;
  - devkit commands and dependency on the server.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`. It deletes persisted secrets, and it adds a second writer process that handles secret input.
- Independent review required: `Yes`.
- Correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved intent understood:
  - REQ-008: an operator command for standalone configuration, with secrets never in argv or output, working with the host running or stopped.
  - REQ-009: remove the secrets of really-gone apps after every committed reload, single-app reload or removal. Invalid apps keep theirs; removal includes invalid apps; a rollback removes nothing.
  - REQ-010: the setup header follows the declaration.
  - REQ-011: closed by decision (FU-006).
  - Approved under Ryan's explicit delegation (SR-004).
- Scope guardrail confirmed. Out of scope: the standalone web setup page; drops while the server is stopped (FU-007); non-secret settings of gone apps.
- Statements about existing code, opened at their lines:
  - Today the clean-up runs only for `kind === "remove"`, after the `try`, before `finalizeAfterCommit`, using valid-only `removedApplicationIds` (`application-catalog-transition-service.ts` l.108-134). `reloadAndReenter` never cleans up (l.53-80). Confirmed.
  - Diagnostics carry the folder-derived `applicationId`:
    - a broken manifest gives `createDiagnostic(root, localApplicationId=folder name, …)` (`file-application-bundle-provider.ts` l.236-246);
    - a valid app's id must equal its folder name (l.188-192);
    - validation-phase diagnostics are included (l.431-434).
    
    So "invalid" and "valid" use the same id for the same app. Confirmed: the F-14 guard is sound for manifest mistakes.
  - Staging the package and app candidates filters diagnostics by package or app (`application-bundle-service.ts` l.170-216). Confirmed.
  - The standalone host's sequence (`start-standalone-application-host.ts` l.116-196) is:
    1. disable the environment key source;
    2. materialize the config (sets `AUTOBYTEUS_SERVER_HOST` and `DATABASE_URL`);
    3. `appConfig.initialize()`;
    4. **logging bootstrap** (host-only);
    5. migrations;
    6. vault source selection;
    7. file-tool denied paths;
    8. Prisma;
    9. **token-usage schema check** (host-only);
    10. vault;
    11. app-data migrations and readiness.
    
    The host-only steps 4 and 9 sit **inside** the shared sequence (AR-B01).
  - `AppConfig.initialize()` calls `initializeBaseUrl()`, which throws `AppConfigError` when `AUTOBYTEUS_SERVER_HOST` is not set (`config/app-config.ts` l.87, l.247-258). The materializer sets it in `process.env`, and the `.env` it creates is empty (`standalone-host-config-materializer.ts`). Confirmed. This matters for AR-B01.
  - `validateStandaloneApplicationPackage` returns the bundle service, and its checks are static (`application-standalone-package-validator.ts` l.61-121). Confirmed: the command can reuse it.
  - The devkit already depends on `autobyteus-server-ts` (`start.ts`, `validate.ts`). Confirmed.

| Behavior ID | Kind | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-005 | Operational | Pass | Pass | Fail: as written, the shared opener cannot run in the command, and it changes the host's order (DS-B1) | Confirmed (basis); design needs correction | AR-B01 |
| BEH-006 | System | Pass | Pass | Pass (DS-B2; gone/invalid and rollback analysed below) | Confirmed | — |
| BEH-007 | User | Pass | Pass | Pass (DS-B3) | Confirmed | — |
| BEH-008 | Contract | Pass (closed by decision) | N/A | N/A | Confirmed | — |

### Gone-versus-invalid rule (review focus)

Gone = (old valid ∪ old invalid of the package or app) − (candidate apps ∪ candidate diagnostics).

- **Manifest mistake:** JSON broken, field invalid, id mismatch, missing entry file, or a validation-phase error. Each yields a diagnostic with the same folder-derived id, so the app is not gone. AC-011 holds.
- **App folder deleted:** no record and no diagnostic, so the app is gone. AC-010 holds.
- **Removal while A is invalid:** the candidate is empty, and the old set now includes the live diagnostics, so A is gone. AC-012 holds. This needs `oldInvalidApplicationIds` from the live snapshot, as designed, because the participants token holds valid ids only (l.88-90).
- **Single-app reload:** the participants are `[A]` whether A is valid or invalid, and the candidate is filtered to A. Correct both ways.
- **Rollback:** a failure in `applyBeforeStage`, staging, the commit, or readiness after the commit goes to `catch`, then a restored commit (or AggregateError and quarantine), then a throw. The clean-up sits after the `try`, so it never runs.
  - The restored commit computes a plan too. The design must not clean up on that path. As written ("after a successful commit… both call…", placement as today) it does not.
  - One consequence: a readiness failure after a committed reload, or in `reloadAndReenter`, which quarantines, skips the clean-up. That is the safe direction (secrets kept), the same class as FU-007.
- **Material premises** (recorded below): an unreadable or missing package root, and a deleted manifest file. Neither drives a finding.

### Second writer to a running host's data dir (review focus)

- **Rows and vault values:** the host reads configuration rows and vault status and values per call. `ApplicationConfigurationService` keeps no cache (autobyteus-37 DEC-004), and `SecretManagementService` reads the store per call with the same root key from the data dir. A write by the command is therefore seen on the host's next read.
- **Migrations and vault bootstrap on an existing data dir:** both are no-ops or verification.
  - Concurrent *first-time* bootstrap of a fresh data dir by the host and the command at once is not a supported workflow (Principle 6), and the escalation trigger covers it.
- **SQLite contention:**
  - `platform.sqlite` uses `BEGIN IMMEDIATE` with no busy timeout. A collision fails immediately, and a standalone app with active runs writes journal and binding rows there. The design's answer, "a clear error, no retry", is proportionate, provided the command maps `SQLITE_BUSY` to a one-line message saying the host is busy and to try again (note N-B2).
  - AC-009 verifies with the host running.
- **Vault source:** the host and the command select it the same way (`appConfig.get(TEST_VAULT_SETTING_NAME)`), so they agree when they share an environment. See Residual Risks.

### Extraction keeping the host's startup order (review focus)

It does not, as written. See AR-B01.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `follow-ups.md` FU-006, FU-007 | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | Feature / behavior change | — |
| Root cause evidence-backed | Pass | Item 3: Missing Invariant (verified, l.124-126) | — |
| Refactor decision explicit | Pass | Two small extractions | — |
| Reflected in design | Fail | The opener's boundary and the host's order are stated wrongly (AR-B01) | AR-B01 |

## Data Contract Verdict

| Record / Message | Field / Writer / Reader | Identities / Lifecycle | Walked With Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Command operator contract (args, typing, secret input, output, errors) | Pass | Pass | Pass (example session) | Pass (validator messages F-27; view is value-free) | Pass | Pass |
| Transition plan `goneApplicationIds` | Pass | Pass | Pass (five rows) | Pass (provider and staging read) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner / Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-B1 | Primary | Pass | Pass | Pass | Pass | Fail: `openStandaloneDataDir`'s steps and order do not match the host's sequence (AR-B01) | Pass | Fail |
| DS-B2 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-B3 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `openStandaloneApplicationConfiguration` | Pass | Pass | Pass (the devkit never opens SQLite or the vault) | Pass | Gets its bundle service from `validateStandaloneApplicationPackage`, as the host does |
| `ApplicationConfigurationService` | Pass | Pass | Pass | Pass | — |
| Transition plan (pure) | Pass | Pass | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. The devkit imports only the server's exports and contract types. The configuration access composes its own collaborators. The plan has no I/O.

Composition (Principle 16): `Pass`. The command's composition passes its owners in. The vault provider lookup follows the existing precedent, and the vault is initialized by the opener before use.

## Interface Boundary Verdict

`Pass` for every row of the design's Interface Boundary Mapping. The mode of `resolveStandaloneApplicationTarget` is explicit, and the configuration access is identified by package, local id and data dir.

Empty indirection: `Pass`. The configuration access composes several owners across a process boundary. The opener serves two composition roots.

## Existing Capability / Subsystem Reuse Verdict

`Pass`:

- configuration service and validator: reused;
- clean-up method: reused, under a new name;
- package validator and bundle service: reused;
- provisioning precedent: F-23.

## Subsystem / Capability-Area Allocation Verdict

`Pass`:

- devkit: `standalone/standalone-application-target.ts`, `commands/config.ts`;
- server: `standalone-application-host/` (opener, configuration access);
- orchestration: transition rule;
- web: panel.

## Reusable Owned Structures / Tightness

`Pass`. Standalone target paths get one owner, and the plan keeps `removedApplicationIds` with its existing meaning beside the new `goneApplicationIds`.

Derived consumers: `Pass`. The readers of the plan are listed.

Vocabulary: `Pass`. "Gone application" and "standalone data dir" are added to the glossary, and the method is renamed to match its widened meaning.

## File Responsibility Mapping Verdict

`Pass`, apart from `standalone-data-dir.ts`, whose step list depends on AR-B01.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`. The literal paths, the inline data-dir steps, the `kind === "remove"` condition, the old method name and the old return type are all named.

## Legacy / Backward-Compatibility Verdict

`Pass`. No compatibility path is kept.

## Persisted-Data Transition Verdict

`Not Affected`: no schema or stored-name change. The deletion is approved behavior (DEC-005). `Pass`.

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Step 1: host switched to the opener "with behavior unchanged" | Fail (AR-B01) | Pass | Pass | Fail |
| Steps 2-5 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The command session example and the plan rows are adequate.

## Material Premise Validation

### MP-B01 — A package root (or its `applications/` folder) that cannot be read at reload makes every app of the package "gone"

- Related requirement: REQ-009 (gone = neither valid nor diagnostic in the reloaded package).
- Initiating basis: `Operational`. The user reloads a local-path package whose folder was deleted, moved, or sits on a drive that is not mounted.
- Path: `scanBundleRoot` swallows the `readdir` error and returns `[]` (`file-application-bundle-provider.ts` l.251-256). The staged candidate is empty, so every old app is gone and its secrets are removed.
- Classification:
  - Folder **deleted or moved**: gone by the approved definition. A moved local package becomes a different package id on re-import, so the old secrets would be unreachable anyway.
  - Drive **unmounted or unreadable**: infrastructure or environment failure, outside scope by default (Principle 6). No product contract makes it supported.
- Reachability: approved behavior for the first case; `Not Reachable` as a supported scenario for the second.
- Consequence: no finding. Suggestion: a non-`ENOENT` read error could keep the package's previous state instead of reading as empty. That would be a requirements change if wanted; it is not required.

### MP-B02 — An app folder whose `application.json` was deleted counts as gone

- Path: `scanBundleRoot` skips folders without a manifest (l.266-268), so there is no diagnostic.
- Classification: by discovery rules the folder is no longer an app, so this is "gone" per REQ-009, not an "invalid manifest". The devkit's dev packaging is atomic (`atomic-application-pack.ts`), so a dev rebuild does not create the state.
- Reachability: approved behavior.
- Consequence: no finding. Worth one line in the module doc's clean-up rule ("a folder without `application.json` is not an application").

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. Item 3's rule, including the rollback case, is sound. Item 4 is sound, and so are the second-writer handling and the command's secret handling. One correction is needed in item 2's data-dir extraction before implementation (AR-B01).

## Findings

### AR-B01 — `openStandaloneDataDir` as specified cannot run in the command and does not keep the host's order

- Type: `Design Impact`
- Severity: Medium (blocking)
- Protects:
  - REQ-008 / AC-009: the command works with the host stopped or running.
  - The design's own "host switched to it, with behavior unchanged" (Change Sequence step 1).
  - Standalone startup.
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem (two concrete defects):
  1. **The command cannot open a data dir.**
     - The opener runs `appConfig.initialize()`, which throws `AppConfigError` when `AUTOBYTEUS_SERVER_HOST` is unset (`app-config.ts` l.87, l.247-258).
     - The design keeps "the `AUTOBYTEUS_SERVER_HOST` part of today's materializer" in the host, and the materializer writes it only to `process.env` (the `.env` it creates is empty).
     - So in the command process, `config list` fails on every run, even before the host ever ran.
  2. **The host's order is not "around" the opener.**
     - Two host-only steps sit inside the shared sequence: the logging bootstrap (after `appConfig.initialize()`, before migrations) and the token-usage schema check (after Prisma, before the vault) (`start-standalone-application-host.ts` l.127-163).
     - An opener that runs appConfig → migrations → Prisma → vault in one call forces both to move. Migration, Prisma and vault output would then happen before the host's logger exists, and the token-usage check would move after the vault.
     - That contradicts "behavior unchanged" and leaves the implementer to pick an order silently.
- Evidence: the lines above. This is the review focus "whether extracting keeps the host's startup order".
- Required update: state the opener's exact boundary and the host's resulting sequence. Specifically:
  - (a) What `AUTOBYTEUS_SERVER_HOST` is in the command's process. For example, the opener takes a public base URL; the host passes its own, and the command passes the target's default host URL or a documented placeholder, since it builds no URLs.
  - (b) How the logging bootstrap and the token-usage check keep their places. For example, split the opener into two calls (prepare app config / open repositories) with the host's steps between them. Or record a deliberate reorder with its reason: why moving each step causes no problem.
  - (c) Which steps the command does not need, such as the file-tool denied paths (it runs no tools) and logging. Keep them out of the shared part only if that does not change the host.
  - Name the owner that drives the sequence: the host's `initializeStandaloneProcessResources` and the command's configuration access are each a composition root that calls the opener's parts in order. No callback hooks into the opener.
- Why proportionate: a few lines in the Ownership Map and Change Sequence. No new mechanism, and no requirement change.
- Recommended recipient: Solution Designer.

## Classification

`Design Impact` (AR-B01). No requirement gap.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- N-B1: the transition must pass `oldInvalidApplicationIds` into `commitAndRecover`, which builds the plan, for both callers. The clean-up stays after the `try` in `runPackageTransitionExclusive`, and directly after `commitAndRecover` inside the `try` in `reloadAndReenter`, never on the restored-commit path. Test both rollback shapes for AC-012: a failure before the commit, and a readiness failure after it.
- N-B2: map `SQLITE_BUSY` (and Prisma's busy error) in the command to one value-free line, for example "the standalone host is busy writing; try again", with exit 1.
- Vault source agreement: if the operator's shell and the host process differ in `AUTOBYTEUS_TEST_VAULT`, they use different vaults. `list` would then show `Not set` for a secret the host holds, or `set-secret` would be refused as read-only. Not destructive, and both are test-vault tooling. Worth one line in the devkit README.
- MP-B01 (unreadable package root reads as empty) and MP-B02 (deleted manifest reads as gone): approved behavior or outside scope. One line in the module doc is suggested.
- FU-007 (drops while the server is stopped) stays a follow-up.

## Latest Authoritative Result

- Review Decision: `Fail` (ARCH-REV-002)
- Material-Premise Gate: `Pass` (MP-B01, MP-B02 recorded; neither drives machinery)
- Notes: on re-review, only AR-B01 and the sections it touches (Ownership Map `standalone-data-dir.ts`, Change Sequence step 1, DS-B1) need rechecking. Everything else in Round B passes.
