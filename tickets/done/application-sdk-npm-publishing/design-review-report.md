# Design Review Report — application-sdk-npm-publishing (autobyteus-45)

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/requirements-doc.md` (SR-006, Approved; AC-005 verification intent adds terminal close)
- Upstream Investigation Notes: `…/application-sdk-npm-publishing/investigation-notes.md`
- Upstream Solution Revision Record: `…/application-sdk-npm-publishing/solution-revision-record.md`
- Reviewed Design Spec: `…/application-sdk-npm-publishing/design-spec.md` (SR-006, `Ready`)
- Supplemental Task Artifacts Reviewed: none exist; `follow-ups.md` (FU-001, FU-002); worktree `DESIGN.md` rule 9 (third exception) and the new anti-pattern case "A stop rule built from the signals the code handles"; `code-review-report.md` (CRR-001, CR-003 as the trigger)
- Relevant Solution Revision IDs: SR-001..SR-006
- Architecture Review Revision Record: `…/application-sdk-npm-publishing/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: Solution Designer SR-006 delta for code review CRR-001 CR-003 (terminal close), commit `7464fe3e40`
- Prior Review Round Reviewed: 3 (ARCH-REV-003, `Pass`)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: round 4 at `7464fe3e40` (diff `HEAD~1..HEAD` of the ticket documents and DESIGN.md). Code read at HEAD: `development-process-lifetime.ts` l.29-47 (`process.once` SIGINT/SIGTERM, both removed on the first signal); `waitForDevelopmentShutdown` callers `start.ts` l.55, `standalone-development-session.ts` l.87, `studio-development-session.ts` l.37; server `runtime-logger-bootstrap.ts` l.25-49, 150-155 (`FanoutWritable._write` calls `process.stdout.write(chunk, encoding)` with no callback, so a failed terminal write surfaces only as an `error` event on `process.stdout`, which the runner's listener absorbs; the log file write is unaffected). Earlier rounds: branch at `fc9bbd793f` (round 3: diff `5f9e42e608..fc9bbd793f`, ticket documents only). Round 2 basis at `5f9e42e608`: Round 1 code reads still hold: the revision changes no source, and the base is unchanged. Round 2 adds the diff `1544411459..5f9e42e608` of the ticket documents, the new probe record in the investigation notes (IPC stop and process-group SIGINT with the released v1.5.14 executable), and git: `git tag --contains 8bc8a19c1f -l 'v*'` (empty) and `git log -1 -- <three SDK src>` = `8bc8a19c1f`.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Unchanged and justified (see round 1).
- Independent Architecture Review required by the classification: `Yes`.
- Design approval `Not required`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. SR-004 changes no intended behavior. It corrects text in DEC-005 and DEC-008 and the verification intent of AC-005 and AC-009, within the direction, with Ryan informed.
- Relevant existing behavior and evidence confirmed: as round 1. The stop walks now match the code: `waitForDevelopmentShutdown` handles SIGINT/SIGTERM (`development-process-lifetime.ts` l.30-50), `dev` closes before repacking (`standalone-development-session.ts` l.50-54), and the precedent cited is `server-process-shutdown.ts` l.8/l.45 and `managedBackendShutdownClient.ts` l.50.
- Scope guardrail confirmed: Yes.
- Every prospective blocking `Design Impact` finding traceable: `Yes` (none open; AR-006 traced to AC-009 and REQ-009, now resolved).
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
| BEH-009, BEH-010 | Operational / Contract | Pass | Pass | Pass (AR-006 resolved: the minimum is checked only by `version` and `verify --tag`) | Confirmed | — |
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
| DS-005 publish | Primary | Pass | Pass | Pass | Pass | Pass (branch/dispatch: versions + ranges + packed check; tag: + tag version + minimum) | Pass | Pass |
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
| `validateWithEngine` / `startEngineHost` → `EngineHost {url, autobyteusVersion, stop(), exited}` | Pass | Pass | Pass | Low | Pass |
| CLI `--autobyteus`, `AUTOBYTEUS_INSTALLATION` | Pass | Pass | Pass | Low | Pass |

The round-2 nit is resolved: the parameter is named `installation` (SR-005).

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

Derived consumers listed: `Pass`. Vocabulary (Principle 15): `Pass` (AR-004 resolved).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/engine/autobyteus-installation.ts` | Pass | Pass | N/A | Pass | — |
| `src/engine/autobyteus-engine-controller.ts` | Pass | Pass | N/A | Pass | — |
| `src/engine/autobyteus-engine-runner.ts` | Pass | Pass | N/A | Pass | — |
| `src/engine/minimum-autobyteus-version.ts` | Pass | Pass | N/A | Pass | Initial development value `1.5.15-beta.7`, replaced by the first release step |
| `scripts/application-sdk/application-sdk-release.mjs` | Pass | Pass | N/A | Pass | `version` writes the minimum and refuses without a carrying release; `verify --tag` checks it |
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
| Release workflow / dry run | Pass (step 1 states the initial constant; step 5's branch `verify` no longer checks the minimum) | Pass | Pass | Pass |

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
- Review consequence: AR-006, now resolved (SR-005). Branch and dispatch runs no longer check the minimum, and `version` refuses when no carrying release exists.

## Unresolved Approved-Behavior Or Current-State Gaps

None in the requirements basis.

## SR-006 Delta Review (Round 4)

| Check | Result | Evidence |
| --- | --- | --- |
| Behavior basis | Confirmed | REQ-006 and QR-003 name terminal close. AC-005's verification intent now includes it, with no change to intended behavior |
| Stop rule: SIGHUP as a fifth `closeOnce()` trigger; SIGHUP listener kept until exit in both processes | Pass | The pty probe measured SIGHUP twice in one run, so a `once` listener would hand the second to the default action |
| "Output never ends a stop": runner ignores stdout/stderr write errors from its start | Pass | Without it, the runner dies on its first log write mid-close (`uncaught EIO`, measured). The host logs only through `process.stdout`/`process.stderr` (`FanoutWritable`), so the runner-side listener covers it with no server change (R2 untouched). The runner's lifetime stays owned by the stop rule and IPC, not by its output |
| Devkit ignores write errors from the moment its stop starts | Pass | Measured: without it the devkit dies on its first write. If a devkit write fails before SIGHUP arrives, the devkit dies, but the runner still closes, on its own SIGHUP or on IPC disconnect. Bounded; see Residual Risks |
| `development-process-lifetime.ts` moves Reuse → Modify; shared by `dev`, `start`, `dev --host studio` | Pass | One owner for the devkit's stop signals. Studio's terminal close now closes its watcher; the command ends either way |
| Data contract R1–R4, IPC `stop` as the only graceful stop, 10 s / 15 s budgets | Unchanged | — |
| Spines DS-002 / DS-006, lifecycle, contract validation row, file map, tests, risk note | Pass | Consistent across sections. The test list includes a pseudo-terminal close and a unit check for a write error during close |
| Windows console close | Pass, by rule | Node emits SIGHUP, then Windows ends the process about 10 s later. That fits the runner's 10 s close budget, and Windows ends the attached engine process as well. Covered by DEC-006, unit tests only |
| Probe runtime | Accepted | Measured with system Node 22; signal and TTY-write behavior come from Node/libuv and the kernel, which Electron's Node shares. Earlier SIGINT/IPC probes used the released Electron executable |
| DESIGN.md anti-pattern case | Pass | Records the miss and its lesson. Project-document ownership: Solution Designer |

## Review Decision

`Pass`. The SR-006 delta closes the terminal-close gap that CRR-001 CR-003 found, which REQ-006 names. My round-1 review (AR-001) traced Ctrl-C and Windows but not terminal close, so the stop rule I accepted had the same omission. The design is ready for implementation of CR-003.

## Findings

None open. AR-001..AR-006 resolved in earlier rounds; no new finding in round 4.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`); informational notice to the Solution Designer.

## Residual Risks

- SR-006: a devkit write that fails before the terminal's SIGHUP is delivered ends the devkit early. The runner still closes, on its own SIGHUP or on IPC disconnect, so QR-003 holds. Accepted.
- SR-006: a second Ctrl-C ends the devkit by the default action, as it does today in-process. The runner's close continues through disconnect.

- DEC-006: macOS/Windows discovery and the Windows IPC stop are verified by unit tests only. The stop no longer depends on signal semantics.
- RSK-002 (autobyteus-39 `config`) as designed.
- RELEASE.md's new rule, "a devkit change that would alter the generated package without a contracts change is not allowed", is a process rule that no check enforces. Accepted, because the rule is stated and DEC-008 records its reason.
- Workflow: one `push` key with `branches`, `tags` and `paths` (adopted in SR-005). GitHub ignores path filters for tag pushes.
- Between merge and the first SDK release, a devkit built from `personal` carries the development minimum `1.5.15-beta.7`. Nothing is published with it, because `verify --tag` gates publishing.
- Each `dev` rebuild starts a new engine process (accepted in round 1).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001, MP-002 handled; terminal close is a requirement-named trigger, REQ-006)
- Notes: `ARCH-REV-004`; SR-006 delta for CRR-001 CR-003. task_size=Large, architectural_risk=High preserved. R2 unchanged; no server change.
