# Design Review Report — application-sdk-npm-publishing (autobyteus-45)

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/requirements-doc.md` (SR-004, Approved)
- Upstream Investigation Notes: `…/application-sdk-npm-publishing/investigation-notes.md`
- Upstream Solution Revision Record: `…/application-sdk-npm-publishing/solution-revision-record.md`
- Reviewed Design Spec: `…/application-sdk-npm-publishing/design-spec.md` (SR-004, `Ready`)
- Supplemental Task Artifacts Reviewed: none exist; `follow-ups.md` (FU-001, FU-002); worktree `DESIGN.md` rule 9 (third exception)
- Relevant Solution Revision IDs: SR-001..SR-004
- Architecture Review Revision Record: `…/application-sdk-npm-publishing/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer revised design SR-004 for ARCH-REV-001, 2026-12-02
- Prior Review Round Reviewed: 1 (ARCH-REV-001, `Fail`)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: branch `codex/application-sdk-npm-publishing` at `5f9e42e608`. Round 1 code reads still hold: the revision changes no source, and the base is unchanged. Round 2 adds the diff `1544411459..5f9e42e608` of the ticket documents, the new probe record in the investigation notes (IPC stop and process-group SIGINT with the released v1.5.14 executable), and git: `git tag --contains 8bc8a19c1f -l 'v*'` (empty) and `git log -1 -- <three SDK src>` = `8bc8a19c1f`.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Unchanged and justified (see round 1).
- Independent Architecture Review required by the classification: `Yes`.
- Design approval `Not required`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. SR-004 changes no intended behavior. It corrects text in DEC-005 and DEC-008 and the verification intent of AC-005 and AC-009, within the direction, with Ryan informed.
- Relevant existing behavior and evidence confirmed: as round 1. The stop walks now match the code: `waitForDevelopmentShutdown` handles SIGINT/SIGTERM (`development-process-lifetime.ts` l.30-50), `dev` closes before repacking (`standalone-development-session.ts` l.50-54), and the precedent cited is `server-process-shutdown.ts` l.8/l.45 and `managedBackendShutdownClient.ts` l.50.
- Scope guardrail confirmed: Yes.
- Every prospective blocking `Design Impact` finding traceable: `Yes` (AR-006 → AC-009, REQ-009).
- Remaining material ambiguity: none in the requirements.
- Statements about existing code opened at their cited lines: Yes. Also confirmed: no `v*` tag contains the latest change to the three SDK `src` folders (`8bc8a19c1f`), which bears on AR-006.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001, BEH-002 | Contract / User | Pass | Pass | Pass | Confirmed | — |
| BEH-003 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-004 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-005, BEH-007 | User | Pass | Pass | Pass (AR-001 resolved) | Confirmed | — |
| BEH-006 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-008 | Operational | Pass | Pass | Pass | Confirmed | — |
| BEH-009, BEH-010 | Operational / Contract | Pass | Pass | Fail: the branch-push `verify` checks the minimum, which cannot be computed before an AutoByteus release carries the SDK `src` (AR-006) | Needs Correction | AR-006 |
| BEH-011 | User | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | Design spec | — |
| Root cause explicit and evidence-backed | Pass | `Boundary Or Ownership Issue` | — |
| Refactor decision explicit | Pass | `Yes` | — |
| Supported by concrete sections | Pass | `src/engine/`, removal plan, sequence | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked, With Examples? | Checked Against Real Dependencies? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| R1 AutoByteus installation `{kind, location, executable, serverRoot}` | Pass | Pass | Pass | N/A | Pass | Pass |
| R2 Engine entry (cross-version) | Pass | Pass | Pass | Pass (probes v1.5.14) | Pass | Pass |
| R3 start (`--kind`) and IPC commands `run` / `stop` | Pass | Pass (`run` only after the minimum check; `stop` during start waits for it to settle) | Pass | Pass (IPC stop measured with the released executable) | Pass | Pass |
| R4 events `engine` / `valid` / `ready` / `failed` / `closed` | Pass | Pass (terminal events per operation; unexpected-exit rule) | Pass (Ctrl-C, IPC stop, disconnect, timeout order, exit before/after ready) | Pass (process-group SIGINT measured) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node, In Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 validate | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-002 dev | Primary | Pass | Pass | Pass | Pass | Pass (rebuild: stop → wait exit → pack → start; Ctrl-C: both processes, runner closes once, devkit waits 15 s) | Pass | Pass |
| DS-003 start | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 pack | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 publish | Primary | Pass | Pass | Pass | Pass | Fail for the branch-push path: `verify` includes a minimum check that a pre-release branch cannot satisfy (AR-006) | Pass | Fail |
| DS-006 runner | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-007 events | Return/event | Pass | Pass | N/A | Pass (engine controller vs engine process) | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Engine controller (`validateWithEngine`, `startEngineHost`) | Pass | Pass | Pass | Pass | — |
| Engine entry R2 | Pass | Pass | Pass | Pass | — |
| Installation locator | Pass | Pass | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Clear | Forbidden Explicit | Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Devkit | Pass | Pass | Pass | Pass | — |
| Release scripts / workflow | Pass | Pass | Pass | Pass | — |

Composition and lookups (Principle 16): `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `resolveAutoByteusInstallation(...)` → R1 | Pass | Pass | Pass | Low | Pass |
| `validateWithEngine` / `startEngineHost` → `EngineHost {url, autobyteusVersion, stop(), exited}` | Pass | Pass | Pass | Low | Pass (nit below) |
| CLI `--autobyteus`, `AUTOBYTEUS_INSTALLATION` | Pass | Pass | Pass | Low | Pass |

Nit (non-blocking): Interface Boundary Mapping still names the first parameter `location` (`validateWithEngine(location, …)`). The Ownership Map names it `installation`, and R1 now has its own `location` field. Use `installation` in code.

Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Shutdown timeout | Pass | Pass | N/A | Pass | 15 s controller > 10 s runner (server's own budget) |
| Graceful cross-OS stop of a Node-mode child | Pass | Pass | N/A | Pass | IPC `stop`, the same pattern as the embedded server |
| Installed-app location, semver, workflow patterns | Pass | Pass | Pass | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Allocation | Decision | Supports Spine | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| devkit `src/engine/` | Pass | Pass | Pass | Pass | — |
| devkit commands/development/package | Pass | Pass | Pass | Pass | — |
| `scripts/application-sdk/` | Pass | Pass | Pass | Pass | — |
| workflow | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Spawn/stop/minimum across commands | Pass | Pass | Pass | Pass | One engine controller |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field | Redundant Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | Pass | Pass | Pass | N/A | Pass | AR-003 resolved |
| R3/R4 | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed: `Pass`. Vocabulary (Principle 15): `Pass` (AR-004 resolved; see the nit above).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/engine/autobyteus-installation.ts` | Pass | Pass | N/A | Pass | — |
| `src/engine/autobyteus-engine-controller.ts` | Pass | Pass | N/A | Pass | — |
| `src/engine/autobyteus-engine-runner.ts` | Pass | Pass | N/A | Pass | — |
| `src/engine/minimum-autobyteus-version.ts` | Pass | Pass | N/A | Pass | Its pre-release value: AR-006 |
| `scripts/application-sdk/application-sdk-release.mjs` | Pass | Pass | N/A | Fail | `verify` without `--tag` checks the minimum (AR-006) |
| Others | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Matches Owner | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/src/engine/` | Pass | Pass | Low | Pass | — |
| `scripts/application-sdk/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Four server imports; `pack` standalone check; server dependency; docs sentence | Pass | Pass | Pass | Pass | — |
| R1 `source`, IPC `proceed` | Pass | Pass (`kind`/`location`; `run`) | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Retention | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| In-process mode | No | Pass | Pass | — |
| Cross-version R2 | Approved exception (DEC-007) | Pass | Pass | — |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Standalone data dirs | Not Affected | Pass | Pass | N/A | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Devkit engine boundary | Pass | Pass | Pass | Pass |
| Release workflow / dry run | Fail: step 1 sets the minimum constant "to the value the version script computes", and step 5 needs the branch `verify` run to pass. Neither is possible before an AutoByteus release carries the SDK `src` (AR-006) | Pass | Pass | Fail |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| R3/R4 messages, stop rule, Ctrl-C walk | Yes | Pass | Pass | Pass | — |
| Engine use, missing/too-old messages | Yes | Pass | Pass | Pass | — |

## Material Premise Validation

### MP-001 — Ctrl-C in `dev`/`start` reaches the runner directly as SIGINT

- Status this round: still `Reachable`. The design now handles it: the runner's `closeOnce()` on SIGINT, and the devkit's IPC `stop` is ignored or skipped. Measured with the released v1.5.14 executable: a process-group `kill -INT` ran close once, exit 0, and left no process. Round 1 has the full record.

### MP-002 — The branch-push `verify` runs while no `v*` release carries the branch's SDK `src`

- Related requirement: AC-009 (verification by the `verify` run of the pushed ticket branch), REQ-009, DEC-008.
- Behavior IDs: BEH-009.
- Initiating basis kind: `Operational` (an engineer pushes the ticket branch, as RELEASE.md's new dry-run rule requires).
- Trigger and forward path: a push to `codex/application-sdk-npm-publishing`, or to any later ticket branch that changes the three SDK `src` folders, matches the path filter. The `verify` job runs `pnpm application-sdk:verify` without `--tag`. That script checks that the minimum "recomputed and equal" to `MINIMUM_AUTOBYTEUS_VERSION`. Recomputing it means finding the earliest `v*` tag from which the three `src` folders are unchanged.
- State at that point: today the latest change to those folders is `8bc8a19c1f`, and `git tag --contains 8bc8a19c1f -l 'v*'` is empty. No release carries the branch's SDK `src`, so the minimum has no value: the script must fail, or it compares against an undefined constant. The same holds after merge on `personal` until the next AutoByteus release, and on every future ticket that changes the SDK `src`.
- Consequence: the `verify` run fails, so AC-009's verification intent cannot be met, and RELEASE.md's required pre-merge dry run blocks every SDK-changing ticket. The constant to commit in this ticket (Change Sequence step 1) is undefined.
- Reachability: `Reachable` (this ticket's own next push).
- Review consequence: AR-006.

## Unresolved Approved-Behavior Or Current-State Gaps

None in the requirements basis.

## Review Decision

`Fail`. AR-001..AR-005 are resolved; see the revision record. The design is ready except for one new, narrow problem in the release script's check. It came with the branch-push dry run added for AR-005 and blocks AC-009 on this branch (AR-006).

## Findings

### AR-006 — Branch `verify` requires a minimum that cannot exist before a release carries the SDK `src`

- Type: `Design Impact`. Severity: Medium (blocking).
- Protects: AC-009, REQ-009 (the dry run publishes nothing and passes), DEC-008.
- Scope status: `Within Approved Scope`. Changes approved behavior: No.
- Problem: `application-sdk-release.mjs verify` (without `--tag`) recomputes the minimum and requires it to equal the constant. The new branch-push trigger runs it for every push that touches the four packages. DEC-008 defines the minimum as an existing `v*` release carrying the SDK `src`, and no such release exists for a branch that changed that `src`. This ticket's branch is one of them today (MP-002). So this ticket's AC-009 `verify` run fails, and so does the post-merge dispatch dry run before the next AutoByteus beta. The constant this ticket commits is also undefined: Change Sequence step 1 says it is set "to the value the version script computes".
- Evidence: MP-002; design spec, File Mapping row for `application-sdk-release.mjs` and the Change / Refactor Sequence steps 1 and 5; RELEASE.md content, "Dry run" and "When".
- Required update: decide which checks belong to which run, and what the committed constant holds between releases. One proportionate shape: the minimum is computed and checked only when releasing (`version`, and `verify --tag` on the tag push). Branch and dispatch `verify` runs check the shared version, the template ranges and the packed packages, but not the minimum. Between releases the constant keeps the value the last `version` run wrote, or an explicit "not yet released" value that the release step must replace, which `verify --tag` then enforces. Update the step 1 wording, the release-script row and the RELEASE.md text to match.
- Why proportionate: it moves one check to the run that can satisfy it. No new component.
- Recipient: Solution Designer.

## Classification

`Design Impact` (AR-006).

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- DEC-006: macOS/Windows discovery and the Windows IPC stop are verified by unit tests only. The stop no longer depends on signal semantics.
- RSK-002 (autobyteus-39 `config`) as designed.
- RELEASE.md's new rule, "a devkit change that would alter the generated package without a contracts change is not allowed", is a process rule that no check enforces. Accepted, because the rule is stated and DEC-008 records its reason.
- Implementation note for the workflow: put `branches`, `tags` and `paths` under one `push` key. GitHub does not apply path filters to tag pushes, so tag runs still trigger.
- Each `dev` rebuild starts a new engine process (accepted in round 1).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 handled; MP-002 Reachable and drives AR-006)
- Notes: `ARCH-REV-002`; SR-004; AR-001..AR-005 resolved; AR-006 (Medium) open. task_size=Large, architectural_risk=High preserved.
