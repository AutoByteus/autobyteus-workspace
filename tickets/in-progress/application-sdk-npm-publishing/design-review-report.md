# Design Review Report — application-sdk-npm-publishing (autobyteus-45)

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/requirements-doc.md` (SR-003, Approved)
- Upstream Investigation Notes: `…/application-sdk-npm-publishing/investigation-notes.md`
- Upstream Solution Revision Record: `…/application-sdk-npm-publishing/solution-revision-record.md`
- Reviewed Design Spec: `…/application-sdk-npm-publishing/design-spec.md` (SR-003, `Ready`)
- Supplemental Task Artifacts Reviewed: none exist; `follow-ups.md` (FU-001, FU-002) and the worktree's `DESIGN.md` rule 9 (third exception) read
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `…/application-sdk-npm-publishing/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer `Architecture Design Complete` (SR-003), 2026-12-02
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing`, branch `codex/application-sdk-npm-publishing` at `1544411459` (base `origin/personal` `5dd41fbd33`). Code read: devkit `validate.ts`, `start.ts`, `dev.ts`, `package-assembler.ts`, `standalone-development-session.ts`, `development-process-lifetime.ts`, `src/index.ts`, `package.json`; server `src/index.ts`, `start-standalone-application-host.ts`, `server-runtime.ts`, `shutdown/server-process-shutdown.ts`, `compositions/native-command-shutdown.ts`, `codex-app-server-client.ts`; `autobyteus-web/electron/server/managedBackendShutdownClient.ts`, `windowsServerManager.ts`; `autobyteus-ts/.../anchored-command-launcher.ts`. Git: tag ancestry and `git diff --quiet <tag> HEAD -- <sdk src>`. GitHub: repo public, default branch `personal`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: new process boundary replacing in-process calls; new cross-version contract (rule 9 exception); new publishing workflow with a credential and irreversible publishing; ~25 files across two subsystems.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. Design approval `Not required` (not `Pending`).

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. The devkit stops importing the server; engine work runs in the developer's installation in a child process; `pack` is engine-free; four packages published together through a tag-triggered workflow; R2 frozen by the DESIGN.md rule 9 third exception (Ryan, DEC-007).
- Relevant existing behavior and evidence confirmed: the four server imports are where the spec says (`validate.ts` l.7, `start.ts` l.2, `package-assembler.ts` l.12, `standalone-development-session.ts` l.2-5). `pack`'s standalone check is at `package-assembler.ts` l.98-103 (current numbering). Server `index.ts` l.7-17 exports both R2 functions. Host handle `{config, applicationId, url, close}` confirmed. `dev` today closes the host *before* packing (`standalone-development-session.ts` l.50-54), and Ctrl-C runs `close()` through `waitForDevelopmentShutdown` (SIGINT/SIGTERM, `development-process-lifetime.ts` l.30-50).
- Scope guardrail confirmed: Yes (UC-001..UC-007; out of scope: end-user standalone runtime, server publishing, contract changes, FW-012, autobyteus-39 `config`).
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or preserved-behavior ID: `Yes`.
- Remaining material ambiguity: DEC-008 says "four application packages' `src`"; the design's release script says three. See AR-002.
- Statements about existing code the design relies on, opened at their cited lines: all four import citations, the `pack` check, `standalone-application-host-config.ts` input, the `macOSServerManager`/`serverRuntimeEnv` run-as-node fact (also used by `windowsServerManager.ts` l.38 with an IPC stdio slot), and `build.ts` NSIS per-user default are consistent with the code. One design statement is false in production: the Ctrl-C stop chain of DS-002/DS-006 (AR-001).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001, BEH-002 | Contract / User | Pass | Pass | Pass | Confirmed | — |
| BEH-003 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-004 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-005, BEH-007 | User | Pass | Pass | Fail (stop path, AR-001) | Needs Correction | AR-001 |
| BEH-006 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-008 | Operational | Pass | Pass | Pass | Confirmed | — |
| BEH-009, BEH-010 | Operational / Contract | Pass | Pass | Fail (dry run before merge, AR-005; minimum rule, AR-002) | Needs Correction | AR-002, AR-005 |
| BEH-011 | User | Pass | Pass | Pass (contract tightness AR-003) | Confirmed | AR-003 (minor) |

## Supplemental Artifact Coherence Verdict

None. (The investigation notes' supplement inventory lists only the Task proposal as direction input.)

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec, Task Design Health Assessment | — |
| Root-cause classification is explicit and evidence-backed | Pass | `Boundary Or Ownership Issue`: four in-process server imports in a tool that must be published; server private/AGPL/0.5–1.1 GB | — |
| Refactor decision is explicit | Pass | `Refactor needed now: Yes` | — |
| Refactor decision is supported by the concrete design sections | Pass | `src/engine/` owner, removal plan, sequence | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It Without Mappings Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| R1 Engine location | Fail (AR-003): `source` has value `repository` with no writer (repository detection was removed, SR-003) and no real reader (the "Using …" line depends on kind/version/path, not source); the kind R3 `engineKind` needs is not in R1 | Pass | Pass | N/A | Fail (kind re-derived downstream) | Fail (minor) |
| R2 Engine entry (cross-version) | Pass | Pass | Pass | Pass (probes on released v1.5.14; `git diff v1.5.14` of entry and host config) | Pass | Pass |
| R3 Runner request / R3b proceed | Pass | Pass | Pass | Pass (probe runner) | Pass | Pass |
| Stop (R3b second row) | Fail (AR-001): SIGTERM is not a graceful stop on Windows, and Ctrl-C reaches the runner as SIGINT, which the contract does not handle | Fail (AR-001) | Fail: the Ctrl-C walk is absent; the QR-003 walk covers only `kill -9` of the parent | Partial (disconnect measured on Linux) | — | Fail |
| R4 Runner events | Pass | Pass | Pass | Pass (IPC in Node mode measured) | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 validate | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-002 dev | Primary | Pass | Pass | Pass | Pass | Fail: the Ctrl-C branch `process lifetime → session close → host.stop → runner close` does not happen in that order; the runner receives the terminal's SIGINT directly (AR-001) | Pass | Fail |
| DS-003 start | Primary | Pass | Pass | Pass | Pass | Fail (same stop path) | Pass | Fail |
| DS-004 pack | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 publish | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass (dry run timing: AR-005) |
| DS-006 runner | Bounded local | Pass | Pass | N/A | Pass | Fail: stop triggers incomplete (AR-001) | Pass | Fail |
| DS-007 events | Return/event | Pass | Pass | N/A | Fail (minor, AR-004: "engine process" names the devkit owner and the child) | Pass | Pass | Pass with AR-004 |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Devkit engine owner (`validateWithEngine`, `startEngineHost`) | Pass | Pass | Pass | Pass | Commands never spawn the runner; RSK-002's `config` routes here too |
| Engine entry R2 | Pass | Pass | Pass | Pass | Runner imports only `<serverRoot>/dist/index.js` |
| Engine locator | Pass | Pass | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Devkit | Pass | Pass (no server import; one runtime path) | Pass | Pass | Removes the backward dependency on an unpublishable package |
| Release scripts / workflow | Pass | Pass | Pass | Pass | — |

Composition and lookups (Principle 16): `Pass`. Location and inputs are passed as arguments, and no process-wide binding is added.

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `resolveAutoByteusInstallation(...)` → R1 | Pass | Pass | Pass | Low | Pass |
| `validateWithEngine(location, {packageRoot, localApplicationId})` | Pass | Pass | Pass | Low | Pass |
| `startEngineHost(location, …)` → `EngineHost {url, autobyteusVersion, stop()}` | Pass | Pass | Pass | Low | Pass |
| CLI `--autobyteus`, env `AUTOBYTEUS_INSTALLATION` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. No port is added. The engine owner owns a real process boundary.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Shutdown timeout | Pass | Pass (`closeWithinTimeout`, `waitForDevelopmentShutdown`) | N/A | Pass | — |
| Graceful stop of a Node-mode child across OSes | Fail | Fail | — | Fail | The repository already stops its Node-mode server child through an IPC request because signals do not carry a graceful stop on Windows (`server-process-shutdown.ts` l.45: SIGINT, SIGTERM and an IPC `request`; `managedBackendShutdownClient.ts` l.50). The design does not use this pattern (AR-001) |
| Installed-app location | Pass | Pass (new; `isolated-app` is an AGPL repository script) | Pass | Pass | — |
| Semver | Pass | Pass | Pass | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| devkit `src/engine/` | Pass | Pass | Pass | Pass | — |
| devkit commands/development/package | Pass | Pass | Pass | Pass | — |
| `scripts/application-sdk/` | Pass | Pass | Pass | Pass | — |
| `.github/workflows/release-application-sdk.yml` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Spawn/stop/minimum check across validate/start/dev | Pass | Pass | Pass | Pass | One owner |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Variant Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | Fail (minor) | Fail (`source`) | Fail (kind re-derived) | N/A | Fail | AR-003 |
| R3/R4 | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed with a decision for each: `Pass`. R2 has one consumer kind, and the package format is unchanged.

Vocabulary (Principle 15): `Fail` (minor, AR-004).

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/engine/autobyteus-installation.ts` | Pass | Pass | N/A | Pass | — |
| `src/engine/autobyteus-engine-process.ts` | Pass | Pass | N/A | Pass | Name: AR-004 |
| `src/engine/autobyteus-engine-runner.ts` | Pass | Pass | N/A | Pass | — |
| `src/engine/minimum-autobyteus-version.ts` | Pass | Pass | N/A | Pass | — |
| `scripts/application-sdk/*.mjs`, workflow | Pass | Pass | N/A | Pass | — |
| Modified commands/session/assembler/cli/package.json | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/src/engine/` | Pass | Pass | Low | Pass | — |
| `scripts/application-sdk/` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant Piece Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Four server imports | Pass | Pass | Pass | Pass | — |
| `pack`'s standalone check | Pass | Pass | Pass | Pass | `dev` still gets the engine check: `startStandaloneApplicationHost` calls the validator itself (`start-standalone-application-host.ts` imports it) |
| Server dependency in devkit `package.json` | Pass | Pass | Pass | Pass | — |
| Docs sentence | Pass | Pass | Pass | Pass | — |
| R1 `source: repository` (has no writer in the target) | Fail | — | — | Fail (minor) | AR-003 |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| In-process mode | No | Pass | Pass | The in-repo apps use the same process path with a server folder |
| Cross-version R2 | Approved exception (DEC-007, rule 9) | Pass | Pass | No negotiation, only the minimum refusal |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `.autobyteus/dev/data`, `.autobyteus/standalone-data` | Not Affected | Pass | Pass | N/A | Pass | Same server code writes them, and the server's own migration rules apply |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Devkit engine boundary | Pass | Pass | Pass | Pass |
| Release workflow / dry run | Fail (step 5 dispatches a workflow that is not yet on the default branch, AR-005) | Pass | Pass | Fail |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| R3/R4 messages | Yes | Pass | N/A | Pass | — |
| Engine use, missing/too-old messages | Yes | Pass | Pass | Pass | — |
| Stop sequence per OS | Yes | Fail | — | Fail | AR-001 |

## Material Premise Validation

### MP-001 — Ctrl-C in `dev`/`start` reaches the runner directly as SIGINT

- Related approved requirement: REQ-006 ("Stopping the command (Ctrl-C, terminal close) stops the host; no host process is left running"), QR-003, AC-005.
- Relevant behavior IDs: BEH-005, BEH-007.
- Initiating basis kind: `User`.
- Trigger: the developer presses Ctrl-C in the terminal running `autobyteus-app dev` or `start` (or `pnpm dev`). This is the documented stop and named in REQ-006.
- Forward path: the terminal driver sends SIGINT to the whole foreground process group. The design spawns the runner with `stdio: ['ignore','inherit','inherit','ipc']` and no `detached`, so the runner is in that group. The runner handles only SIGTERM and IPC disconnect (DS-006). Without a SIGINT listener, Node, including Electron in Node mode, terminates on SIGINT. Importing the server entry adds no SIGINT listener: `ServerProcessShutdown` is created only inside `startConfiguredServer` (`server-runtime.ts` l.44), and the standalone host adds none. Windows: a console Ctrl-C reaches every process attached to the console, and `child.kill('SIGTERM')` terminates the child forcefully without running any handler (Node `subprocess.kill` on Windows).
- Claimed state and consequence: the runner exits before the devkit's `host.stop()` arrives, so the host's `close()` is skipped. That close stops runs, the MCP host, app workers, the general process supervisor, Prisma and the vault (`start-standalone-application-host.ts`, close chain). Today `close()` runs on Ctrl-C (`waitForDevelopmentShutdown`). Descendants that the host starts in their own process group survive the terminal's SIGINT: the Codex app-server is spawned `detached: true` on POSIX (`codex-app-server-client.ts` l.106), and anchored terminal commands are spawned detached (`anchored-command-launcher.ts` l.67). Whether each one then exits depends on its own orphan defenses (stdin EOF, IPC anchor), not on the host's ordered shutdown. On Windows the same holds for every stop and for every rebuild restart in `dev`.
- Reachability: `Reachable` (POSIX Ctrl-C, all stops on Windows).
- Review consequence: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| DEC-008 "four packages' `src`" vs design "three" | The approved rule and the implemented rule differ | AR-002 | Open |

## Review Decision

`Fail`. The design is sound in structure: the data contract comes first, there is one engine owner, the dependency direction is clean, and the publishing path is reasonable. It needs a targeted revision of the runner's stop contract (AR-001), reconciliation of the minimum-version rule with DEC-008 (AR-002), and a dry-run path that can actually run before merge (AR-005). AR-003 and AR-004 are small and can be fixed in the same revision.

## Findings

### AR-001 — Stop contract skips the host's close on Ctrl-C (all OSes) and on every stop on Windows

- Type: `Design Impact`. Severity: High (blocking).
- Protects: REQ-006, QR-003, AC-005 (BEH-005, BEH-007 preserved stop behavior).
- Scope status: `Within Approved Scope`. Changes approved behavior: No (restores it).
- Problem: the design stops the host by sending SIGTERM to the runner, and the runner listens only for SIGTERM and IPC disconnect (R3b stop row; DS-006; file map "stop (SIGTERM → closeWithinTimeout → SIGKILL)"). (1) On Ctrl-C the terminal sends SIGINT to the runner itself, which exits before the devkit's stop arrives, so `close()` never runs (MP-001). The DS-002 Ctrl-C chain `process lifetime → session close → host.stop → runner close → exit` therefore does not happen as written. (2) On Windows, `child.kill('SIGTERM')` is a forced termination, so no stop and no `dev` rebuild restart ever runs `close()`. Today `close()` runs on Ctrl-C (`development-process-lifetime.ts` l.30-50) and on every rebuild (`standalone-development-session.ts` l.50-52). The ordered shutdown of runs, workers, the MCP host, Prisma and the vault is lost. Whether detached descendants (Codex app-server, anchored commands) exit then depends on their own defenses, so QR-003 rests on unverified per-child behavior.
- Evidence: MP-001. Repository precedent: the embedded server's shutdown owner listens to SIGINT, SIGTERM and an IPC `request` message (`server-process-shutdown.ts` l.45), and the desktop stops its Node-mode server child through that IPC request (`managedBackendShutdownClient.ts` l.50; Windows spawns with an `ipc` slot, `windowsServerManager.ts` l.38).
- Required update: make stop an explicit part of the R3/R4 contract that works on every OS, and state who drives the sequence and in what order. One proportionate shape: the devkit's engine owner stops the host by sending an IPC message (for example `{"command":"stop"}`) on the channel that already carries `proceed`. It waits for exit within `closeWithinTimeout` and force-kills only after the timeout. The runner treats the IPC stop, SIGINT, SIGTERM and IPC disconnect as one idempotent close: `close()` within its own timeout, which is shorter than the devkit's, then exit. Alternatively the runner ignores SIGINT and waits for the devkit's stop. Either is acceptable if it is written down. Add the Ctrl-C walk and the Windows stop walk to the Data Contract Validation, correct DS-002/DS-003/DS-006, and add a test that sends SIGINT to the process group, or an equivalent, alongside the existing `kill -9` probe. Also state what the engine owner does when the runner exits without a terminal event (before `valid`/`ready`/`failed`, for example a wrong executable): a failure with exit 1, never a hang or a pass.
- Why proportionate: it reuses the IPC channel already in the contract and follows the repository's own pattern for the same problem. No new component is needed.
- Recipient: Solution Designer.

### AR-002 — Minimum-AutoByteus rule differs between DEC-008 and the design

- Type: `Design Impact` (cross-artifact inconsistency with an approved decision). Severity: Medium (blocking).
- Protects: REQ-007, REQ-008, AC-007, DEC-008.
- Scope status: `Within Approved Scope`. Changes approved behavior: possibly. If DEC-008 is corrected, record the approval (the Solution Designer approved DEC-008 within the direction, so it can correct it the same way and inform Ryan).
- Problem: DEC-008 sets the minimum as the earliest `v*` release "whose four application packages' `src` equals the SDK release commit's". The design's release script compares only the three SDK packages' `src` (contracts, frontend, backend). As written, the four-package rule cannot be satisfied. The release step writes `MINIMUM_AUTOBYTEUS_VERSION` into `autobyteus-application-devkit/src/engine/minimum-autobyteus-version.ts`, so the release commit's devkit `src` differs from every earlier tag. The three-package rule is self-consistent but does not cover devkit-only changes to the package output. The server parses manifest keys in its own `application-bundles/utils/application-manifest.ts`, and the devkit writes the backend bundle manifest (`backend-bundle-manifest-writer.ts`). Measured today: the three SDK `src` folders differ from v1.5.15-beta.5..beta.7, while devkit `src` is equal to them.
- Required update: make DEC-008 and the release-script rule say the same thing, with the reason (for example three packages, and why devkit output changes are covered by a contract change). Alternatively choose a rule that excludes the generated constant. Update REQ-008/RELEASE.md wording to match.
- Why proportionate: a text and rule reconciliation, with no new machinery.
- Recipient: Solution Designer.

### AR-003 — R1 carries a field with no writer or reader and lacks the kind its consumers need

- Type: `Design Impact`. Severity: Low.
- Protects: REQ-003, REQ-007 (Principle 17: every field has a writer and a reader).
- Problem: R1 `source` lists `repository`, but SR-003 removed repository detection (Backward-Compatibility Rejection Log; REQ-003). Nothing reads `source`, because the "Using AutoByteus <version> at <path>" / "Using the AutoByteus server at <path>" line depends on the installation kind. R3 `engineKind` is "written by the engine locator", but R1 has no kind field, so the engine owner must re-derive it from `executable` to choose the spawn mode (`ELECTRON_RUN_AS_NODE` vs `process.execPath`). DEC-005's reasoning still says "then the repository's own server when inside a checkout". The SR index table lists only SR-001.
- Required update: give R1 a `kind` (`installation` | `serverFolder`) and drop `source`, or name a real reader for it. Align DEC-005's text with REQ-003 and update the SR revision index.
- Recipient: Solution Designer.

### AR-004 — "Engine process" names both the devkit owner and the child process

- Type: `Design Impact`. Severity: Low.
- Protects: REQ-010 (docs) and the GLOSSARY addition made in this change (Principle 15).
- Problem: the Ownership Map, DS-007 and R3b ("Written By: Engine process") use "engine process" for the devkit module `autobyteus-engine-process.ts`. The Data Contract ("in the engine's process"), the Runner row ("inside the engine") and the Terminology section use the same words for the child OS process that runs the engine. An implementer or doc reader cannot tell which side a sentence means. This matters most for AR-001's stop sequence, where both sides act.
- Required update: give the devkit-side owner a name that says it is the devkit's controller of the engine process, so that "engine process" means only the child. Use it in the GLOSSARY entry, the file name and the spec.
- Recipient: Solution Designer.

### AR-005 — The pre-merge dry run dispatches a workflow that does not exist on the default branch

- Type: `Design Impact`. Severity: Medium (blocking).
- Protects: AC-009 ("dry run on the branch"), REQ-009 (dry run), the Change Sequence step 5.
- Problem: the design runs the dry run as `gh workflow run release-application-sdk.yml --ref <branch> -f dry_run=true` on the ticket branch, and RELEASE.md will require it before merging workflow changes. The workflow file is new, and the repository's default branch is `personal` (`gh repo view`). GitHub's documentation says a `workflow_dispatch` workflow must be on the default branch to be triggered. So the first dry run, and AC-009 as written, cannot run before merge.
- Required update: choose and record how the dry run runs before the first merge and later. Options: a `pull_request` or branch `push` trigger (path-filtered to the four packages, the scripts and the workflow) that runs only the `verify` job; running the same verify steps locally plus the workflow dry run right after merge and before any tag; or another path. Adjust AC-009's verification intent and the RELEASE.md rule to match.
- Why proportionate: one trigger line or a sequencing note. No new component.
- Recipient: Solution Designer.

## Classification

`Design Impact` (AR-001..AR-005). No `Requirement Gap`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- DEC-006: macOS/Windows default discovery, and the Windows IPC/run-as-node stop, are verified by unit tests only. After AR-001 the stop path no longer depends on signal semantics, which lowers this risk.
- RSK-002 (autobyteus-39 `config`): it adds an R2 export, which then falls under the rule 9 exception. That is acceptable as designed.
- An unexpected runner exit after `ready` (an engine crash) is not described for `dev`/`start`. Today an in-process crash ends the command. Suggestion: `start` exits 1, and `dev` reports it and waits for the next change (see AR-001's last sentence).
- Each rebuild in `dev` now starts a new Electron Node-mode process plus a full host composition. Today it is the same host startup, in-process. Accepted.
- Suggestion (not a finding): pass R3 over the IPC channel rather than as a JSON argv string, to avoid Windows command-line quoting. argv works with `spawn` without a shell.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 Reachable; no machinery rests on an unsupported premise)
- Notes: `ARCH-REV-001`; SR-003; findings AR-001 (High), AR-002 (Medium), AR-005 (Medium), AR-003 (Low), AR-004 (Low). task_size=Large, architectural_risk=High preserved.
