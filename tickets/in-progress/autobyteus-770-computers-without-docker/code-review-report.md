# Code Review Report — autobyteus-770 T-1 (macOS, Apple silicon)

Paths are relative to the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker`; `S/` = `autobyteus-server-ts/`; `EXT/` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-extensions`; `SK/` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-skills`. Line numbers are those of the reviewed commits below.

## Latest Result: CRR-003 — API/E2E Failure-Origin Review (round 1 of API/E2E, API-REV-001)

This section is the latest authoritative result. The implementation review below (CRR-002) is kept as the prior source-review result; its UC-007 row and category-1 rationale are corrected here (FO-1).

### Failure Context

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API/E2E (`/api_e2e_engineer`), API-REV-001 Fail, two AC-007 failures. Branch `codex/autobyteus-770-api-e2e` `b9630189d6` (worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-api-e2e`); source unchanged from code head `c8481d8492` (`git diff --stat c8481d8492 HEAD -- autobyteus-server-ts/src autobyteus-web autobyteus-application-sdk-contracts`: empty); extensions `c41988b`.
- Reports read: `api-e2e-execution-coverage-report.md`, `api-e2e-coverage-investigation.md`, `api-e2e-revision-record.md`.
- Evidence read: `evidence/api-e2e/CEL/CEL-11.json`, `CEL/cel-node-output-4.log` (l.180), `CEL-10-probe/CEL-10-probe.json`, `CEL-10-probe/process-samples.log`, `CEL-10-probe/probe-case.ts.txt`.
- How established: the code paths `Read` at the lines below; the behaviour `Reproduced` by API/E2E on a built test node with the real package and a real VM (DEC-012). I ran nothing: the evidence and the code agree, and nothing is left unexplained.
- Task size / risk: `Large` / `High`, unchanged.

| Failure | Case | Scenario basis | Failing scenario still approved behavior? |
| --- | --- | --- | --- |
| FO-1 | CEL-11: Off while a computer's container is starting | AC-007 ("Off / Update / Remove with a live computer → computers removed"); DS-004 step 3 names the start in flight explicitly. Supported Explicit Edge Scenario: the owner turns Off through the card while an agent's `create_computer` runs, two independent actors through real entry points | Yes |
| FO-2 | CEL-10 probe: Remove while the engine's VM is booting (`limactl start c`) | CRR-001/002 candidate C-4 (S-3), held as Unclear; no requirement or walk row covers Remove during a start | Not decided: needs the Solution Designer |

### FO-1 — Off during a computer's start leaves its record `removing` (AC-007, DS-004 step 3)

- Observed: the create answers `COMPUTER_START_FAILED`; the record stays `cmp_75855fa5b5:removing` (CEL-11.json `recordsAfter`); `[ERROR] [computers] Computer cmp_75855fa5b5 could not be cleaned up after a failed start: Error: docker rm failed: failed to connect to the docker API at unix:///…/vm/c8ce75/c/sock/docker.sock` (cel-node-output-4.log l.180). No `engineStopped` warning follows, because it skips the record silently.
- Path, in the order it runs:
  1. Off: `setEnabled(false)` awaits `part.stop()` with no bound (`S/src/extensions/services/extension-manager.ts:187-188`) and only then calls `announceStopped` (l.189). The package stops the VM while core still has the engine as running.
  2. The VM going down fails the computer's `docker run` in `startComputer`. That call is not in the engine's queue; only `ensureRunning`, which had already finished, was.
  3. The create's catch claims the record first, `starting → removing` (`S/src/computers/computer-manager.ts:158`, `claimRemoval` l.430-437), and runs `removeClaimed`.
  4. `removeClaimed` calls `engine.whenRunning(docker.remove)` (l.451). `running` is still `true`: `forget` is enqueued only by `engineStopped`, which has not run yet (`computer-engine.ts:45-49`, 64-69). So `docker rm` goes to a dead socket and fails.
  5. The failure restores only a `ready` claim (l.461-466). The `starting` claim stays `removing`, and the create's catch logs the error and counts it as its own cleanup (l.160-163).
  6. Then `announceStopped` → `engineStopped` → `forget` → `claimRemoval` returns `null` for a `removing` record (l.434), so it is skipped (l.304-306).
- Consequence: the record and its folders stay until the next node start (`sweepAtStart` claims `leftRemoving`). Until then it counts toward the limit of four, and Off, Update and Remove do not remove it.
- Origin: `Design Impact`. DS-004 step 1 tells listeners after the part stopped (design-spec l.194), and step 3 (l.196) states that "a start in flight fails at its next Docker call or at `updateStarting` (`COMPUTER_REMOVED_WHILE_STARTING`, existing rule)". That holds only if `engineStopped` claims the record before the start fails. With the ordering step 1 prescribes, the provider's stop kills Docker first, so the start's own cleanup claims first and calls Docker on a stopped engine. The walk row "Provider turned Off during `start`" (l.359) covers the role's `start` action, not a container start after the engine runs. The implementation follows DS-004 as written. The fix chooses where the ordering or the claim's ownership changes: for example, `ComputerEngine` learning of the stop before the provider stops, or a failed start's cleanup leaving a record that `engineStopped` still removes. Either way it changes DS-004's steps across `ExtensionManager`, `ComputerEngine` and `ComputerManager`, so it is the Solution Designer's to decide; no mechanism is prescribed here.
- Update and Remove use `unload` with the same order (`extension-manager.ts:512-519`: stop, then announce), so the same race applies to them; the design revision should cover all three.
- Review gap: yes. CRR-001 and CRR-002 marked UC-007 `Confirmed` and traced DS-004 for `ready` computers. The order of step 1 (`await part.stop()` before `announceStopped`) and `startComputer`'s Docker calls outside the engine queue were both visible in the reviewed source. I should have traced a `starting` record through DS-004 step 3. Category 1 of CRR-002 (10) did not account for it; under the source review it would have been a High finding routed as Design Impact.

### FO-2 — Remove during the engine's start: C-4 confirmed, and the Remove itself fails (S-3)

- Observed (CEL-10-probe.json, process-samples.log): `removeExtension` answers `EXTENSION_REQUEST_FAILED` "ENOTEMPTY: directory not empty, rmdir '<data>/extensions/computer-engine'". The item reads `notInstalled`, the extension folder is left (`folders.extension: true`), and the short folder `vm/c8ce75` is gone. `limactl hostagent` (in its own process group: pgid = its pid in process-samples.log) ran through all six samples over 60 s until the probe killed it. The create answers `COMPUTER_START_FAILED` ("the virtual machine did not start: … ha.stderr.log …").
- Path: `remove` → `unload` bounds the part's stop at 5 s (`extension-manager.ts:518`) while the package's queued stop waits behind `limactl start c` (`EXT/computer-engine/server/index.mjs:427-428`, the package's one queue) → `fs.rm(shortDir)` (l.155) deletes the booting instance → `fs.rm(<id>/)` (l.156) races the still-running `limactl` and package writing into `ctx.dir`: ENOTEMPTY. The state entry delete (l.157) is not reached. So the item shows `notInstalled` (no `package/`) while `<id>/` and its `state.json` entry remain, and the start sweep skips it at the next start (`extension-install-sweep.ts:29`, it needs no state entry). The hostagent keeps running with its folder deleted (C-4).
- This is worse than the C-4 hold expected: besides the VM process, the Remove fails and leaves extension files, against AC-007 "Remove leaves no extension file".
- Origin: `Unclear` → Solution Designer, as API/E2E proposed. The evidence now settles the consequence; what is missing is the authority: whether Remove (and Update) while an agent's computer start runs is a supported workflow, and if so how DS-004/SR-007 orders the part's stop against the folder deletion. FO-1 and FO-2 have the same root: core treats the provider's stop as finished when it stops waiting, and acts on Docker and the folders while the part's own start still runs. One design revision can cover both.
- Review gap: partly. I found the VM-process part in CRR-001 and held it as C-4. I did not see that `fs.rm` of `<id>/` could fail while the part still writes into it.

### Classification And Routing

| Failure | Classification | Owner | Note |
| --- | --- | --- | --- |
| FO-1 | `Design Impact` | Solution Designer | DS-004 steps 1 and 3 ordering; covers Off, Update and Remove |
| FO-2 | `Unclear` | Solution Designer | supportedness of Remove/Update during a start; then the ordering, with FO-1 |

- Not an API/E2E problem: both cases enter through real triggers (an agent's `create_computer`, the owner's Off/Remove through the product's API) on a real node and VM. CEL-11 should stay in the suite; the CEL-10 probe should come back as a durable case once the designer decides FO-2.
- Not a pre-existing problem: the triggers (a provider stop that kills Docker, Remove deleting a VM's folders) are new in this ticket.
- After the design revision: implementation, then source review, then API/E2E reruns CEL-11 and the CEL-10 case.
- Follow-ups this review added: none.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004 basis + DEC-011)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-007)
- Design Spec Reviewed As Context: `design-spec.md` (SR-007: `ctx.shortDir`, l.83-84, 174, 211-212, 298-299, 361-363, "SR-007 changes" l.409-415; C-1 text l.40 updated for F-2)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Relevant Solution Revision IDs: SR-006, SR-007
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003 Pass, "SR-007 Delta Review", implementation notes 4 and 5)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-002
- Current Review Round: 2
- Review Scope: `Full Re-Audit` of the round-2 changes; round-1 evidence carried forward for the code these changes do not touch
- Review Scope Evidence (round >1): SR-007 changes shared interfaces (`ServerPartHost.load` gains `shortDir`, `ExtensionStateStore` gains `appDataDir` and `shortDir(id)`, the part context gains `ctx.shortDir`), Remove and the start sweep. So every structural check was rerun for the changed files (`extensions-composition.ts`, `extension-state-store.ts`, `server-part-host.ts`, `extension-manager.ts`, `extension-install-sweep.ts`, the extensions doc, the package), madge was rerun over the whole tree, and the full scorecard was rescored. The computers side (`S/src/computers/**`, `computer-composition.ts`, the migration, web, SDK, skill) is unchanged since `ceed7e2364` (`git diff --stat ceed7e2364 c8481d8492`), so its round-1 evidence stands.
- Trigger: implementation engineer, IR-002 ready for targeted review of CRR-001 F-1…F-3 (Large / High); asked to rerun madge
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Reviewed commits: superrepo code head `c8481d8492` (base `526161cb80`; `a1a4c76355` adds only ticket documents, checked with `git diff --stat`); `EXT/` `2950057` + `c41988b` over `3c198f0`; `SK/` `6145f6a` (unchanged). The worktree had no uncommitted tracked changes (only untracked SDK/devkit `dist/`).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed, unchanged. SR-007 adds a core contract field (`ctx.shortDir`) to the extension contract.

## Review Scope

- Changed implementation and behavior reviewed in this round: core `c8481d8492` (`S/src/compositions/extensions-composition.ts`, `S/src/extensions/storage/extension-state-store.ts`, `S/src/extensions/server-parts/server-part-host.ts`, `S/src/extensions/services/extension-manager.ts`, `S/src/extensions/services/extension-install-sweep.ts`, `S/docs/modules/extensions.md`); the package (`EXT/computer-engine/server/index.mjs`, `EXT/computer-engine/extension.json`, `EXT/README.md`); the handoff's Known Risks.
- Tests read for readiness: `S/tests/unit/extensions/extension-manager.test.ts` (SR-007 Install/Update/Remove case; unfinished-install sweep case), `S/tests/unit/extensions/extension-parts.test.ts` (host gives `ctx.shortDir` by role only; store path), `S/tests/fixtures/extension-packages.ts`, `EXT/tests/computer-engine.test.mjs` (card text in en and zh-CN; machine in `ctx.shortDir`; too-long folder refused at Install and start, through a symlink too; missing `ctx.shortDir` refused).
- Checks I ran: madge 8.0.0 on base and the new head (`evidence/code-review/CR-02-madge-graph-r2.txt`); sweeps for every `host.load(` and `new ExtensionStateStore(` caller in `src` and `tests` (all pass the new arguments: `extension-manager.ts:464`, 503-504; `extension-install-sweep.ts:33`; `extensions-composition.ts:35`; tests updated) and for other users of `<app data>/vm` in `src` (none); the socket budget arithmetic against Lima's checks; the handoff's line citations.
- Reused, not rerun: IMP-15 (typecheck 0; unit 296/296), IMP-16 (integration 595/596; the one failure is `file-explorer/file-system-watcher.integration.test.ts`, a 30 s timeout in a folder this ticket does not touch, passing alone 14/14 in `IMP-16-watcher-rerun.log`), IMP-17 (extensions 52/52), IMP-12, IMP-13. They ran on the reviewed commits.
- Explicit exclusions: live suites, the real VM install and R-F (API/E2E, with the founder's yes for his Mac). T-2 (Linux).

## Use Cases And Behavior Basis

- Approved requirements basis understood: unchanged (DEC-009, DEC-010, REQ-012, DEC-008). REQ-001 (every Apple-silicon Mac) and REQ-004/AC-001 (card states download and disk) are the ones CRR-001 F-1 and F-2 protected.
- Design spec's use cases and production paths verified against the implementation: SR-007's `ctx.shortDir` path traced end to end (below); every other DS/C row as in CRR-001.
- Design review report and round confirmed: ARCH-REV-003 Pass on SR-007 (10/10), notes 4 and 5 followed (note 4: short folder deleted before `<id>/`; note 5: in the handoff for API/E2E).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none beyond SR-007. A custom app data folder over 65 bytes, or an account name over 34 characters with the default one, gets a named refusal at Install (design residual, accepted by ARCH-REV-003).
- Remaining material ambiguity: whether Remove during an engine start is a supported workflow (candidate C-4, still held).

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 Install | Confirmed | `stageAndPrepare` loads the staged part with the catalog entry and `store.shortDir(id)` (`S/src/extensions/services/extension-manager.ts:464`) → `ServerPartHost.bind` sets `ctx.shortDir` only when `provides === "computer-engine"` (`server-part-host.ts:138`) → package `install` runs `checkSocketPaths` first (`EXT/computer-engine/server/index.mjs:400`; real path as Lima measures it, `realPathOf` l.106-110, walking up to the nearest existing parent), then the round-1 order; Lima's home is `ctx.shortDir`, instance `c` (l.82-90). Budget: `/Users/<n>/.autobyteus/server-data` (31 + n) + `/vm/` + 6 hex + `/c/` + `ssh.sock.1234567890123456` = 69 + n < 104, so n ≤ 34, matching the handoff and design l.84. The card text states the disk in en and zh-CN (`EXT/computer-engine/extension.json:4`, 15) | — |
| UC-002 create | Confirmed | as CRR-001; the package's `start` checks the folder again (`index.mjs:435`) and answers `dockerHost` inside `ctx.shortDir` | — |
| UC-006 remove / node stop | Confirmed | as CRR-001 | — |
| UC-007 Off / Update / Remove | Corrected by CRR-003: Fail for a `starting` record (FO-1); C-4 confirmed (FO-2) | Update keeps the short folder (only `package.new` is swapped; the manager test asserts the machine file survives 1.0.0 → 1.1.0). Remove: `unload` → `fs.rm(store.shortDir(id))` → `fs.rm(store.folder(id))` → state entry deleted (`extension-manager.ts:155-157`), in note 4's order. Start sweep of an unfinished Install: staged part loaded with its own description and the short folder, stopped, then short folder, then `<id>/` (`extension-install-sweep.ts:32-37`); a stale `package.new` keeps the short folder (l.36-37) | F-4 (handoff text for Update only) |
| UC-003, 004/005, 008, 009, 010, 012 | Confirmed (carried) | unchanged since CRR-001 | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, REQ-001 | User | owner of an Apple-silicon Mac with a long account short name | use computers without Docker Desktop | Settings → Extensions → Install | Normal | as in the UC-001 row | Install completes, On, Ready | REQ-001 | Supported Normal Scenario | Use (now passes up to 34 characters; beyond, a named refusal before download, the accepted design residual) |
| S-2 | UC-001, REQ-004, AC-001 | User | owner before Install | know download and disk cost | Extensions card | Normal | card shows `extension.json` description | card states download and disk | REQ-004, AC-001, design R-C | Supported Normal Scenario | Use (passes) |
| S-3 | UC-007, REQ-008, C-2 | User + System | owner clicks Remove while an agent's `create_computer` is starting the stopped engine | remove the extension | Extensions → Remove | Edge (concurrent) | `remove` → `unload` cuts the queued lifecycle stop at 5 s → short folder and `<id>/` deleted | VM and every file gone | no explicit contract for Remove-during-start | Unclear | Investigate (carried) |
| S-5 | UC-007, the handoff's Known Risks | Engineering contract | — | API/E2E plans AC-007's Update case from the handoff | `implementation-handoff.md` Known Risks | — | `runUpdate` → `unload` (`extension-manager.ts:443`, bounded at l.518) → host `stop` calls `module.stop(ctx)` once and bounds only the wait (`server-part-host.ts:172-174`) → the package's queued `stopVm` still runs after the start (`index.mjs:427-428`) | the handoff states what happens | the handoff is the API/E2E input | Contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | (round 1) socket path too long for long account names | S-1 | — | resolved by SR-007 | UC-001 row; package tests "SR-007: the machine is in ctx.shortDir…" and "a short folder whose socket paths reach macOS's limit…" | Resolved (F-1) | — | — |
| C-2 | (round 1) card has no disk figure | S-2 | — | resolved | `extension.json:4`, 15; package test asserts both languages | Resolved (F-2) | — | — |
| C-3 | (round 1) Known Risk misstated Remove | contract | — | resolved: Remove bullet (handoff l.148) now says the VM keeps running from a deleted folder and nothing in AutoByteus stops it | `index.mjs:234-235` (queued stop finds no `limactl` → "Absent") | Resolved (F-3) | — | — |
| C-4 | Remove during an engine start may leave the VM running with its files deleted | S-3 | concurrent Remove and create (≈ 8 s window) | unchanged by SR-007: the short folder and `<id>/` are deleted after the 5 s cut; the queued stop then finds no `limactl` | as S-3 | Hold for Evidence | — | Carried; recorded in Residual Risks; not scored, no machinery asked for |
| C-8 | The handoff's Update bullet: "the VM keeps running … the next `start` finds it running" | S-5 | Update while a `start` is running | the old module's queued `stopVm` runs once its `start` finishes. Update keeps `ctx.dir` and `ctx.shortDir`, so `limactl` exists, `vmState` is Running, and `limactl stop c` stops the VM a few seconds later. The next `start` (new version) finds it Stopped and boots it, which works | `server-part-host.ts:172-174`; `index.mjs:427-428`, 234-235; `extension-manager.ts:443`, 518 | Promote → F-4 | This ticket | Same contract as F-3. My CRR-001 F-3 text said the old sentence "holds for … Update", which was wrong too; one bullet to correct, no code change |
| C-9 | The handoff's Off bullet cites `extension-manager.ts:185`, l.291, l.515; at `c8481d8492` they are l.188, 294, 518 | contract | — | none: the statements are right, the lines are `ceed7e2364`'s | `git show c8481d8492:…extension-manager.ts` | Reject | — | Cosmetic; mentioned to the implementer with F-4 |
| C-10 | A stale `package.new` (an Update cut by node stop) gets the installed short folder in the sweep, so its `stop(ctx)` may stop a running VM at start | UC-007 / DS-001 | node stop during Update, then node start | `extension-install-sweep.ts:32-34`: same as round 1, where the VM sat in the shared `ctx.dir`; `sweepAtStart` stops the engine at start anyway | round-1 code | Reject | — | Not changed by this round; the stop is what the start sweep wants |
| C-11 | Update with changed pins while the old module's start or stop is still queued: two `limactl` on the same instance | S-5 | Update during start | `setUp` runs only after every new pin is downloaded and hashed (≈ 1 GB), long after the old start and stop finish | `index.mjs` install order | Reject | — | Not reachable within any real window |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | F-1, F-2 resolved (UC-001 row); every other use case carried from CRR-001 | — |
| Implementation matches behavior-defining supplements | 1 | N/A | none exist | — |
| Data contract followed | 2 | Pass | `ctx.shortDir?: string` (`server-part-host.ts:35`) given only to `provides === "computer-engine"` and only when core has a short folder (l.138), like `ctx.privateNetwork`; `shortDir(id)` = `<app data>/vm/<6 hex of SHA-256(id)>` (`extension-state-store.ts:35`), as design l.83; core neither creates nor fills it (host test asserts it does not exist after load) | — |
| Persisted-data transition followed | 2 | Pass | no persisted data changes; the package 1.0.0 is unreleased, so the old `ctx.dir/vm/ce` layout has no installs to carry | — |
| Reusable owned structures / tightness | 2 | Pass | one path owner (`ExtensionStateStore`) used by manager, sweep and composition | — |
| Data-flow spine preserved | 3 | Pass | DS-001 Install/Update/Remove and the start sweep in design order; note 4's delete order in both places | — |
| Ownership boundary preservation | 4 | Pass | the store owns the path, the host decides who gets it (by role, as for `privateNetwork`), the manager and the sweep own its deletion; the package owns its creation and contents | — |
| Existing capability reuse / no duplication | 4 | Pass | the sweep reuses `readInstalledExtension` for the staged description rather than reading JSON itself | — |
| Dependency graph | 5 | Pass | madge (`CR-02-madge-graph-r2.txt`): against CR-01, one edge more, `extension-install-sweep → installed-extension` (same folder, toward storage; the reader the manager already uses). Forbidden edges: 0. File-level SCCs: 22 at base and head, identical. Module level: one new edge `computers → extensions` (planned, as in CR-01); the 78-folder SCC does not grow. ARCH-REV-003's "no new module edge" holds | — |
| Visible dependencies | 5 | Pass | `appDataDir` passed to the store in the composition (`extensions-composition.ts:35`); `shortDir` passed to `host.load` explicitly | — |
| Interface boundary clarity | 6 | Pass | `load(id, packageDir, dataDir, description, shortDir)`: two optional trailing arguments, each with one meaning; every caller passes both | — |
| Separation of concerns / file placement | 7 | Pass | path in storage, context in server-parts, lifecycle in services; package: `layout(ctx)` and `checkSocketPaths` beside the layout | — |
| Naming / one vocabulary | 8 | Pass | `shortDir` in core, docs, package and design | — |
| No legacy retention | 9 | Pass | the package has no fallback to the old `ctx.dir/vm` layout; a missing `ctx.shortDir` is refused (`TEXT.noShortDir`) rather than falling back | — |
| Cleanup completeness | 10 | Pass | Remove and the sweep delete the short folder; Update keeps it; docs (`S/docs/modules/extensions.md`, `EXT/README.md`) and design C-1 match | — |
| Test scenarios and assertions | 11 | Pass | manager: Install gives the folder, Update keeps it and stops with it, Remove deletes both, `vm/` empty after both removals, a non-engine part gets none; sweep: staged part stopped with its short folder, both folders gone; host: by role only, not created; package: long `ctx.dir` installs, limit at 103/104 bytes exactly, symlink measured by real path, no downloads on refusal | — |
| API/E2E readiness | 11 | Pass with one Low | handoff names note 5 (test nodes need app data ≤ 65 bytes real path); F-4 in Known Risks | F-4 |

## Source File Size And Structure Audit (If Applicable)

| Source File | Base (non-blank) | Head (non-blank) | `>500` | `>220` delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/src/extensions/services/extension-manager.ts` | 471 | 495 | Pass | Pass (+83/−56) | Pass | Pass | — | — |
| `S/src/extensions/storage/extension-state-store.ts` | 76 | 99 | Pass | Pass | Pass | Pass | — | — |
| `S/src/extensions/server-parts/server-part-host.ts` | 159 | 168 | Pass | Pass | Pass | Pass | — | — |
| `EXT/computer-engine/server/index.mjs` | new | 429 | Pass | n/a (new) | Pass | Pass | — | — |
| every other changed source file (IMP-13) | — | ≤ 492 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | no alias for the old layout; `ctx.shortDir` is part of the unreleased contract version 3 |
| No legacy old-behavior retention in changed scope | Pass | carried from CRR-001 |
| Dead code removed in the touched files and modules | Pass | the package's `layout(dir)` callers all moved to `layout(ctx)`; no unused export |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this round: `S/docs/modules/extensions.md` (the role section and the folder layout name `ctx.shortDir`), `EXT/README.md` (disk figure, the machine in `ctx.shortDir`), design C-1 text (l.40). Delivery's doc sync has nothing left from F-1/F-2.

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-1, MP-2 (ARCH-REV) | Confirmed | unchanged; the sweep now also deletes the short folder |
| ARCH-REV-003 notes 4, 5 | Confirmed | note 4: `extension-manager.ts:155-156`, `extension-install-sweep.ts:36-37`; note 5: in the handoff |
| Lima measures socket paths after resolving symlinks | Confirmed as the implementer reports for Lima 2.3.1; the package measures the same way, and the symlink test pins it | the real VM install is still API/E2E's |

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (F-1, F-2 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 9.5 | F-4 (Low) (F-3 resolved) |

- Overall: 9.95 / 10 (summary only). Pass bar 9.2 in every category: **met**.

## Findings

### F-1 — Resolved — Install failed on a Mac with a long account name (UC-001, REQ-001)

- Resolution: SR-007 (ARCH-REV-003 Pass) puts Lima's home in `ctx.shortDir`, instance `c`; account names up to 34 characters work with the default data folder; longer paths are refused before any download, naming the folder and its length; `start` checks too. Verified in code (UC-001 row) and in the package tests (boundary at exactly 103/104 bytes, symlink case). The implementer found the real bound tighter than CRR-001 said (Lima's `ssh.sock.<16 digits>` in the instance folder, 9+ characters failing before); the arithmetic checks out.

### F-2 — Resolved — The card did not state the disk (UC-001, REQ-004, AC-001)

- Resolution: `EXT/computer-engine/extension.json:4` and l.15 state about 4 GB after Install, growth with images to 100 GB at most, and that Remove frees it; the package test asserts both languages; README and design C-1 match.

### F-3 — Resolved — The handoff's Known Risk misstated Remove

- Resolution: Known Risks now treats node stop, Update, Off and Remove separately; the Remove bullet (l.148) is right. The Update bullet is not; see F-4.

### F-4 — Low, category 11 — The handoff's Known Risk misstates the Update case (engineering contract: handoff accuracy; candidate C-8)

- Problem: `implementation-handoff.md` l.146 says that after a cut stop on Update "the VM keeps running … the next `start` finds it running and uses it". Core bounds only its wait: the host calls `module.stop(ctx)` once (`S/src/extensions/server-parts/server-part-host.ts:172-174`), so the old module's queued `stopVm` (`EXT/computer-engine/server/index.mjs:427-428`) still runs when its `start` finishes. Update keeps `ctx.dir` and `ctx.shortDir`, so `limactl` is there, the VM is Running, and it is stopped a few seconds later. The next `start` finds it Stopped and boots it, which works. My CRR-001 F-3 text said the old sentence held for Update; that was wrong as well.
- Required action: correct the Update bullet (the VM is stopped by the old version's queued stop once its start ends; the next start boots it). While there, the Off bullet's line numbers are `ceed7e2364`'s (185, 291, 515 → 188, 294, 518 at `c8481d8492`). No code change.
- Classification: `Local Fix`, owner implementation engineer; it does not block API/E2E.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- `Pass`, with one Low finding (F-4).

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule), then `/implementation_engineer` (informational, with F-4).

## Residual Risks

- C-4 (held, Unclear): Remove while an engine start is in flight. `unload` stops waiting after 5 s (`extension-manager.ts:518`) and deletes the short folder and `<id>/` (l.155-156); the queued stop then finds no `limactl` (`index.mjs:234-235`, "Absent"), so the VM may keep running with its files deleted until the Mac restarts. The window is one engine start (about 8 s). The handoff now states this. Whether it is a supported workflow is the Solution Designer's call; API/E2E can check it once in AC-007's Remove case, with a process listing.
- A custom app data folder over 65 bytes (real path), or an account name over 34 characters with the default one, cannot run the engine; the refusal names the folder and length (accepted by ARCH-REV-003). API/E2E test nodes need such a short folder (note 5).
- The real VM install, R-F (`/Volumes` inside the VM) and every live criterion remain with API/E2E. The base is not merged; the merge and its rerun plan come later.

## Latest Authoritative Result

- Latest result: CRR-003, `API/E2E Failure-Origin Review` (section at the top). FO-1 `Design Impact`, FO-2 `Unclear`, both to `/solution_designer`. No scorecard for this entry point.
- Prior source-review result (CRR-002): `Pass`, 9.95, F-4 (Low) open. Its UC-007 row and category-1 rationale are corrected by FO-1: the source would not have passed category 1 had the `starting` path been traced.
