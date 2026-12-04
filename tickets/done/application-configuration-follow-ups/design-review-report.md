# Design Review Report — application-configuration-follow-ups (autobyteus-39), Round B (revision SR-008)

Earlier results:

- Round A: ARCH-REV-001 (Pass, delivered).
- Round B: ARCH-REV-002 (Fail), ARCH-REV-003 (Pass), ARCH-REV-004 (Pass, SR-006), ARCH-REV-005 (Fail, SR-007: AR-B03, AR-B04).

This report is the latest result. It covers SR-008, which answers ARCH-REV-005. Verdicts on sections that SR-008 does not touch are carried from ARCH-REV-005, which reviewed SR-007's engine operation, capability check and secret path and found them sound.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-007: REQ-008/AC-009 and AC-010 refined)
- Upstream Investigation Notes: `investigation-notes.md` (F-33…F-39, read on the base)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-007)
- Reviewed Design Spec: `design-spec.md`, sections "Round B revision SR-007" (l.665-757, reviewed in ARCH-REV-005) and "Round B revision SR-008" (l.759-857), commit `85f106dfbc`
- Supplemental Task Artifacts Reviewed: `delivery-base-integration-findings-round-b.md` (DR-002)
- Relevant Solution Revision IDs: SR-004…SR-008
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-006`
- Current Review Round: 6 (fifth round of Round B)
- Trigger: SR-008, answering ARCH-REV-005 (AR-B03, AR-B04; suggestion taken; F-29 note corrected; AC-009 refined)
- Prior Review Round Reviewed: ARCH-REV-005 (Fail: AR-B03 Medium, AR-B04 Low)
- Latest Authoritative Round: 6
- Current-State Evidence Basis:
  - the base `origin/personal` @ `76049d5fe1`, read with `git show`: `DESIGN.md` rule 9 (third and fourth exceptions); devkit `src/engine/engine-protocol.ts`, `autobyteus-engine-runner.ts`, `autobyteus-engine-controller.ts`;
  - the branch: SDK `application-configuration.ts` (view and change types) and the devkit's `commands/config.ts` formatter.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`. SR-007 adds to a cross-version frozen contract and carries a secret across a process boundary.
- Independent review required: `Yes`.
- Correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved intent: REQ-008 (SR-007). `config` uses the AutoByteus found like the devkit's other commands. An AutoByteus without the capability is refused with one line and nothing changes. The secret reaches it only over the devkit's private channel. AC-010 now also covers an `update` that drops an app.
- Prior finding recheck: AR-B02 (Low, ARCH-REV-004) is resolved. The Node ≥ 22.16 requirement is placed where it applies (design l.711: a server-folder engine on the developer's Node; an installation brings Node 24), and IR-005 corrected F-29.
- Statements about existing code (base), opened:
  - **Rule 9, third exception.** It freezes `dist/index.js` exporting `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost` "with their inputs and the `{ url, close }` they return". It "grows only by optional fields; nothing is renamed or removed". It also says: **"The application package format itself (manifest, backend bundle and SDK contract versions) stays a clean cut."** Confirmed. This matters for AR-B03.
  - **Runner** (`autobyteus-engine-runner.ts`). It loads `<serverRoot>/dist/index.js` on `run`. `fail` sends `describeError(error)`, the error's message. It logs no request. The runner is devkit code running inside the engine's executable, so the capability check runs in the devkit's own (current) code even against an old engine. Confirmed.
  - **Controller** (`autobyteus-engine-controller.ts`):
    - one process per operation;
    - `stdio: ['ignore', 'inherit', 'inherit', 'ipc']` (l.92);
    - the `run` command, carrying the request, is sent only after the `engine` event and the minimum-version check (l.141-149);
    - `announceAndCheck` prints `Using AutoByteus <v> at <location>` (or `Using the AutoByteus server at …`) with `console.log`, to the **devkit's stdout** (l.190-195).
    
    Confirmed. This matters for AR-B04.
  - **The SDK view the export would return** (`application-configuration.ts` l.77-129) embeds each field's full **declaration** (`field: ApplicationConfigurationFieldDeclaration`: the manifest's `configurationFields` entry with label, description, options and validation properties). Its unions are closed: `state.kind`, `source`, `secretState`, `readiness.status`, issue `code`, change `action`. The devkit formatter reads only `field.key`, `field.kind` and `field.required`; `state.kind`, `secretState`, `source` and `value`; `readiness.status`; and `issues[].fieldKey` and `message` (`config.ts` l.45-81). Confirmed.

| Behavior ID | Kind | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-005 | Operational | Pass | Pass (F-33…F-38) | Pass (SR-008: dedicated frozen shapes; announcement to stderr; refusal before the prompt) | Confirmed | — |
| BEH-006 | System | Pass | Pass (F-37) | Pass (the post-commit clean-up already runs for every kind; AC-010 extended) | Confirmed | — |
| BEH-007, BEH-008 | — | carried from ARCH-REV-004 | — | — | Confirmed | — |

### The three review-focus questions

1. **Is one function the right size?** Yes. `list` is `changes: []`; `set`, `set-secret` and `clear` are one change each. One engine operation matches `validate`. The export owns its value-free errors, and the internal `openStandaloneApplicationConfiguration` stops being exported. Round 5 found that the frozen scope was too wide (AR-B03). SR-008 narrows it to dedicated shapes; see Prior Findings Recheck.

2. **Capability check versus a version floor:** sound. Adding an export is growth, not a break, so rule 9's "raised minimum" for deliberate breaks does not apply. A version floor cannot be set before the release is known and cannot apply to server folders. The check sits in the devkit's own runner, so it works against any engine. Its refusal is an explicit result with its own message (Principle 13). The existing minimum-version check still runs first.
   - Suggestion only: with `set-secret` at a terminal, the user would type the secret before learning that the engine cannot accept it. The engine protocol is devkit-internal, not frozen, so the runner could report the capability in its `engine` event, and the command could prompt only after that.

3. **Does the secret's path keep REQ-008 across the process boundary?** Yes:
   - The secret is read in the devkit (hidden prompt or stdin).
   - It is sent only inside the IPC `run` message, after the version check: not argv, not the environment (the controller passes `process.env` unchanged), not a file.
   - Neither the controller nor the runner logs or echoes a request.
   - The runner's `failed` message is the error's message, and the export guarantees that every error it throws is value-free (it owns them, with a generic fallback that names only the error class).
   - The engine's stdout and stderr carry only server log lines, which are value-free (autobyteus-37 redaction and logging rules).
   - A failed capability check reaches the runner with the secret in memory but sends nothing back except the update line.
   
   The planned fake-engine test ("the secret appears in no output") and the real-engine run cover it, with an escalation trigger.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `delivery-base-integration-findings-round-b.md` | Pass | Pass (SR-007 trigger) | Pass | Pass. Its five questions are each answered in SR-007. | Pass (evidence) | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | DR-002 trigger, base boundary | — |
| Root cause evidence-backed | Pass | TS2307 on the merged devkit (F-35) | — |
| Refactor decision explicit | Pass | Third engine operation; export replaces the in-process call | — |
| Reflected in design | Pass | Change Inventory, tests | — |

## Prior Findings Recheck (ARCH-REV-005)

- **AR-B03: resolved.**
  - The export now takes and returns shapes that the entry owns: `StandaloneConfigurationChange` and `StandaloneConfigurationResult` (design l.771-791). They hold only what `config` prints. The export translates them from the internal view at the boundary.
  - Nothing about the manifest declarations, the SDK types or the Studio REST view is frozen. The rule 9 text (l.829) freezes only those fields and says that the declarations behind them stay the package format's clean cut. That matches the exception's own clause.
  - The word fields (`kind`, `valueSource`, `secretState`) are open strings with their current words listed, and `state.kind` is no longer carried.
  - The design states the reader rule (unknown word printed as given, never mapped to another state; extra properties ignored; a missing optional property shown as `(none)`; nothing throws) and the engine rule (an unknown action refuses the whole call with a value-free update line, before anything is written).
  - Two examples are given, one with an unknown member and an unknown word. The normative text lives in `docs/modules/applications.md`.
  - The server and the devkit declare their own types, because the devkit may not depend on the server (F-33). The real-engine `test:engine-config` run proves they agree. That deviation is recorded with its reason, and the reason holds.
- **AR-B04: resolved.** The announcement line goes to stderr for `configure` (l.839), so stdout holds only the command's lines.
- **Suggestion taken.** The runner reports `canConfigure` in its `engine` event, and `config` refuses before any secret prompt. The runner's check at `run` stays as a second guard. See note N-B6 on the order change this brings.
- **F-29 corrected.** The runtime that matters is the engine's. AC-009 is refined to match.

## Data Contract Verdict

| Record / Message | Field / Writer / Reader | Identities / Lifecycle | Walked With Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Engine protocol `configure` / `configured`, plus `canConfigure` in `engine` (devkit-internal) | Pass | Pass | Pass | Pass (base protocol) | Pass | Pass |
| Frozen `StandaloneConfigurationChange` / `StandaloneConfigurationResult` (cross-version) | Pass: each field has its writer (the export's translation) and its reader (the devkit formatter) | Pass: open words, reader rule, engine rule for changes | Pass: two examples, one with unknown members | Pass: the real-engine run proves both copies agree | Pass: the translation sits at a real boundary, not as a second copy inside one owner | Pass |
| `list` operator output | Pass (the announcement goes to stderr) | Pass | Pass | Pass | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner / Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-B1 (SR-007) | Primary | Pass | Pass | Pass | Pass | Pass: `config` → `resolveAutoByteusInstallation` + `resolveStandaloneApplicationTarget` → secret input → controller (spawn, version check, `run`) → runner (capability check, export) → export (validate → Part 1 → Part 2 → Prisma → vault → save or view → close) → `configured` → print | Pass | Pass |
| DS-B2, DS-B3 | Primary | carried from ARCH-REV-004 | | | | | | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Engine controller (the only spawner) | Pass | Pass | Pass | Pass | `config` never spawns or reads events itself |
| Frozen export (owns value-free errors) | Pass | Pass (`openStandaloneApplicationConfiguration` internal) | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. The devkit reaches the server only through the runner and the frozen entry, as on the base. The plain `test` gate stays server-free. The real-engine script builds the server through the server's build owner (rule 12).

Composition (Principle 16): `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `configureStandaloneApplication(input)` | one standalone app's configuration | Pass | Pass (package root + local id + data dir) | Low | Pass. Its frozen input and result are the dedicated shapes (SR-008). |
| `configureWithEngine(installation, request)` | one engine call | Pass | Pass | Low | Pass |

Empty indirection: `Pass`. The export composes validation, data-dir opening, the service and error ownership across a process boundary.

## Existing Capability / Subsystem Reuse Verdict

`Pass`:

- the base's installation resolution, controller, runner and fake engine are reused;
- Round B's target resolver, service and value-free errors are reused.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures / Shared Structure Tightness

`Pass`. The SDK shapes stay internal, and the frozen entry owns its own two small shapes. The translation sits at the cross-version boundary, so it is not a second copy inside one owner.

Vocabulary: `Pass`.

## File Responsibility Mapping Verdict

`Pass`.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`:

- the `openStandaloneApplicationConfiguration` export is removed;
- the in-process server import in `config.ts` is removed;
- the stale comment and the design-case renumbering are listed.

## Legacy / Backward-Compatibility Verdict

`Pass`. The new frozen addition is rule 9's own sanctioned exception, not legacy retention. No dual path.

## Persisted-Data Transition Verdict

`Not Affected` (unchanged).

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Merge items + engine operation + tests | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| What crosses the frozen boundary, and an unknown member | Yes | Pass (l.808-825) | Pass (SR-007's whole-view freeze named as the avoided shape) | Pass | — |

## Material Premise Validation

### MP-B04 — A newer AutoByteus returns a view member an older devkit does not know

- Related: rule 9, third exception ("grows only by optional fields"; devkit and AutoByteus released separately); REQ-008.
- Initiating basis: `Contract`. The devkit is published to npm separately, and an installed AutoByteus can be newer than the devkit. That is the very reason the exception exists.
- Path: a later release adds a configuration field kind or a secret state; the manifest and SDK change as a clean cut. A developer with an older devkit runs `config list`. The newer engine returns the new member, and the older formatter handles it by accident:
  - unknown `secretState` prints "Vault unavailable";
  - unknown `state.kind` is formatted as a value with `source` undefined (`config.ts` l.62-66).
- Reachability: `Reachable` under the governing contract.
- Consequence: AR-B03 in round 5, resolved in SR-008. Open words and the reader rule make the new member print as given (example l.820-825).

### MP-B05 — Loading the engine entry before the version check hides the update message for an installation below the minimum

- Related: rule 9, third exception ("…a raised minimum AutoByteus version, which the devkit enforces with a message to update"); the base runner and controller order (the entry is imported only at `run`, after the controller's minimum-version check, `autobyteus-engine-controller.ts` l.141-149).
- Initiating basis: `Operational`. A developer with an AutoByteus below the devkit's minimum runs `validate`, `start`, `dev` or `config`.
- Path:
  - SR-008 has the runner import `<serverRoot>/dist/index.js` before its `engine` event, for every operation, because the runner learns the operation only at `run`.
  - Installation resolution already guarantees that the file exists (`autobyteus-installation.ts` l.69-86).
  - So the update message is lost only if importing an older server's entry throws, or hangs, in the runner. A load failure would then be reported instead of "Update AutoByteus".
- Reachability: `Unclear`. No evidence that an older entry fails to import, and it normally imports cleanly.
- Consequence: not a finding. Note N-B6 keeps the base order at no cost.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (ARCH-REV-006). AR-B03 and AR-B04 are resolved, as verified against SR-008 and the base code. The rest of SR-007 (one engine operation, the capability check, the secret's path, the merge items) stands from ARCH-REV-005. Round B is ready for implementation.

## Findings

None open. AR-B03 and AR-B04 are resolved (see `architecture-review-revision-record.md` ARCH-REV-006).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | — (AR-B03, AR-B04 resolved) |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 (carried from ARCH-REV-005) | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10. The two declared copies have a reason that holds: the devkit may not depend on the server, the doc is the normative owner, and the real-engine test proves they agree. | — |
| 7 | Separation of Concerns and File Placement | 10 (carried from ARCH-REV-005) | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 (carried from ARCH-REV-005) | — |
| 9 | Cleanup Completeness | 10 (carried from ARCH-REV-005) | — |
| 10 | Design Actionability | 10 | — |

- Overall: 10.0 / 10. A clean pass.

## Classification

N/A (Pass). Round 5 was `Design Impact`.

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`). The Solution Designer gets an informational notification.

## Residual Risks

- N-B6 (implementation guidance): keep the base order for `validate`, `start` and `dev`, where the minimum-version check comes before the engine entry is imported. Do it by loading the entry early only when the runner is started for `configure`, for example a `--operation configure` argument from the controller, which already passes `--kind`. Alternatively, report `canConfigure` in a short exchange after the version check. Either keeps rule 9's update message first for installations below the minimum (MP-B05) and costs nothing.
- Between the capability check and the hidden prompt, the engine process is idle but alive. Its log lines go to stderr, the same terminal as the prompt. If the entry's import prints anything, it can show up next to the prompt. This is cosmetic, but worth one check in the pseudo-terminal cases.
- `set` on an unknown `kind`: the devkit sends the value as text and the engine's validator decides. This follows from today's typing rule; worth one line in the normative subsection.
- Interrupting `config` mid-save is out of scope by default (vault-first ordering leaves at most an unreferenced entry).

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-006)
- Material-Premise Gate: `Pass` (MP-B04 resolved by the reader rule; MP-B05 Unclear, no finding, note N-B6)
- Score: 10.0 / 10
- Notes: Medium / High confirmed. The rule 9 addition is being flagged to Ryan by the Solution Designer.
