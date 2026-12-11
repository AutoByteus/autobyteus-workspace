# Code Review Report — autobyteus-770 T-1 (macOS, Apple silicon)

Paths are relative to the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker`; `S/` = `autobyteus-server-ts/`; `EXT/` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-extensions`; `SK/` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-skills`. Line numbers are those of the reviewed commits below.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004 basis + DEC-011)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-006)
- Design Spec Reviewed As Context: `design-spec.md` (SR-006)
- Supplemental Task Artifacts Reviewed As Context: `probes/p3/engine-part.mjs` (compared with the package), `follow-ups.md`
- Relevant Solution Revision IDs: SR-006
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation engineer, IR-001 ready for code review (Large / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Reviewed commits: superrepo code head `ceed7e2364` (base `526161cb80`; `fcc9a8eb46` adds only ticket documents, checked with `git diff --stat`); `EXT/` `b6a52ca` + `3c198f0` (from `627cf13`); `SK/` `6145f6a` (from `a3599a3`). The worktree had no uncommitted tracked changes (only untracked SDK/devkit `dist/`).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. Three repositories, a new provider role in the frozen extension contract, two queues, removal of the only engine path, and a migration acting on external state.

## Review Scope

- Changed implementation and behavior reviewed: every changed source file in the superrepo (server `computers/`, `extensions/`, `compositions/`, `application-computers/`, the new migration and its registry entry, the SDK reason, the web role and text); the Computer Engine package (`EXT/computer-engine/**`, `EXT/scripts/lib/extension-package.mjs`); the skill table (`SK/autobyteus-computers/SKILL.md`); the contract docs (`S/docs/modules/computers.md`, `extensions.md`, `GLOSSARY.md`).
- Tests read for readiness: the new and changed unit tests (`computer-engine*.test.ts`, `computer-docker-endpoint.test.ts`, `computer-manager.test.ts`, `extension-availability.test.ts`, `extension-manager.test.ts`, the migration test), `EXT/tests/computer-engine.test.mjs`, `plain-computer-live.e2e.test.ts`, `run-binding-deletion-computers.integration.test.ts`.
- Checks I ran: madge 8.0.0 on base and head (`evidence/code-review/CR-01-madge-graph.txt`); `tsc --noUnusedLocals --noUnusedParameters --rootDir ..` filtered to the changed files (no TS6133/6138/6192/6196 hit in them; the TS4111 errors it prints are base-wide); line counts of the three largest changed files; sweeps for the removed names (`COMPUTER_DOCKER_UNAVAILABLE`, `checkComputerPlatform`, `computer-platform`, `checkPlatform`: 0 hits outside the ticket folder), for "Docker Desktop" in source, docs, web and skill, for fixtures that used contract version 3 as "unsupported" (none; the e2e catalog test derives it from `SUPPORTED_CONTRACT_VERSIONS`), and for web specs pinning the old container text (none).
- Reused, not rerun: IMP-01…IMP-11, IMP-13 (no code changed after them except what IMP-05 reran).
- Explicit exclusions: live suites, the real VM install and R-F (API/E2E, with the founder's yes for his Mac). T-2 (Linux).

## Use Cases And Behavior Basis

- Approved requirements basis understood: computers run only in the Computer Engine extension (DEC-009); refusal `COMPUTER_ENGINE_UNAVAILABLE` (DEC-010); one-time Docker Desktop cleanup (REQ-012); macOS Apple silicon in T-1 (DEC-008).
- Design spec's use cases and production paths verified against the implementation: every DS-001…DS-006 step, C-1…C-4 field and walk row traced to code (table below).
- Design review report and round confirmed: ARCH-REV-002 Pass on SR-006.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: whether Remove during an engine start is a supported workflow (candidate C-4, held).

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 Install | Confirmed, with F-1, F-2 | `ExtensionManager.install` → `runInstall` → `stageAndPrepare` (`S/src/extensions/services/extension-manager.ts:457-471`, `installingParts`) → package `install(ctx)` (`EXT/computer-engine/server/index.mjs:359-377`: clear unfinished without stamp, download+SHA all pins, `setUp` only when pins differ, drop other downloads); start sweep `S/src/extensions/services/extension-install-sweep.ts:20-34`; `stopAll` stops installing parts (`extension-manager.ts:284-297`) | F-1 (socket path limit), F-2 (card has no disk figure) |
| UC-002 create | Confirmed | `ComputerManager.create` → `engine.availability()` (`S/src/computers/computer-manager.ts:108-109`) → record write and `engine.ensureRunning()` enqueued in the same serialized step (l.138-149) → awaited outside (l.151-152) → `ComputerEngine.ensureRunning` (`computer-engine.ts:34-42`: `role.start(hostFolders)` → `docker.connect` → leftovers by label) → `startComputer` (l.347-405) | — |
| UC-003 no engine | Confirmed | `ComputerEngineRole.unavailable` (`computer-engine-role.ts:70-81`) in the C-3 order: container → provider on → item from memory, else one fetch → item state (`refusalOf`, l.33-45) → verified/not; `start` maps `EXTENSION_BUSY/OFF/NOT_INSTALLED` (l.108-115) | — |
| UC-004/005 Docker Desktop present | Confirmed | `ComputerDocker.run` refuses without an endpoint and strips every `DOCKER_*`, sets `DOCKER_HOST`/`DOCKER_CONFIG` from the endpoint (`computer-docker.ts:129-134`); `computer-platform.ts` deleted; madge: no `computers/*` edge to it remains | — |
| UC-006 remove / node stop | Confirmed | `removeClaimed` → `engine.whenRunning(docker.remove)` (`computer-manager.ts:451`) → record deleted, `void engine.stop()` when none left (l.469-474); node stop: `stopAll` → package lifecycle `stop` (`index.mjs:387-389`, 400 ms + 3 s + 1.4 s inside 5 s); next start `sweepAtStart` stops the engine first (l.325-339) | — |
| UC-007 Off / Update / Remove | Confirmed (C-4 held) | `setEnabled(false)` and `unload` call `announceStopped` (`extension-manager.ts:186`, 516, 519-528) → composition listener (`S/src/compositions/computer-composition.ts:62-64`) → `engineStopped` (`computer-manager.ts:300-311`) → `forget` → every record `computer_engine_stopped` | — |
| UC-008 not offered | Confirmed | `unavailableReason` (`S/src/extensions/domain/extension-availability.ts:22-27`) used by `itemOf`, `verifiedEntry`, `updateOf`; `roleUnavailableHere` (`extension-manager.ts:84-86`); web generic container text with `{{name}}` | — |
| UC-009 applications | Confirmed (passing through) | relay `REPORTED_REASONS` + SDK union widened | — |
| UC-010 folders | Confirmed | `computer-folders.ts` roots, `computersFolder` (created, real path), `engineHostFolders`; `computer-inputs.ts` refuses outside the roots with the C-3/DS-002 text | — |
| UC-012 upgrade | Confirmed | sealed `20261211_remove_docker_desktop_computers` (registered last, prerequisite `20261207_sandboxes_to_computers`, writes no app data, Docker called only with records) | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, REQ-001 | User | owner of an Apple-silicon Mac whose account short name has 18 or more characters (default data folder `~/.autobyteus/server-data`) | use computers without Docker Desktop | Settings → Extensions → Install | Normal | `install(ctx)` → `setUp` → `limactl start … vm.yaml` with `portForwards[0].hostSocket = {{.Dir}}/sock/docker.sock` | Install completes, On, Ready | REQ-001 ("a Mac with Apple silicon", no account condition); desktop data folder `~/.autobyteus/server-data` (`autobyteus-web/electron/appDataPaths.ts:4-9`) | Supported Normal Scenario | Use |
| S-2 | UC-001, REQ-004, AC-001 | User | owner before Install | know download and disk cost | Extensions card | Normal | card shows the catalog description (`extension.json`) | card states download size and disk | REQ-004, AC-001 ("card shows size/disk"), actor table ("knows the download and disk cost before Install"), design R-C ("Shown in the card text") | Supported Normal Scenario | Use |
| S-3 | UC-007, REQ-008, C-2 | User + System | owner clicks Remove while an agent's `create_computer` is starting the stopped engine | remove the extension | Extensions → Remove | Edge (concurrent) | `remove` → `unload` → lifecycle `stop` queued behind `start` in the package's one queue; core cuts it at 5 s (`extension-manager.ts:515`) → `fs.rm` of the folder (l.153) | VM and every file gone | design walk covers "Off during start" only; C-2 promises "a stop during a start stops what that start started" for the provider's queue, not for Remove's 5 s bound | Unclear | Investigate |
| S-4 | UC-006, R-A | Operational | node process crashed with the VM running | next start | node start | Explicit edge (design R-A, DS-006) | `sweepAtStart` → `engine.stop` → `role.stop` → `callAction(stop)` | VM stopped | design R-A, DS-006 | Supported Explicit Edge Scenario | Use (passes) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The engine's Docker socket path is `<data>/extensions/computer-engine/data/vm/ce/sock/docker.sock` = 86 + length(username) bytes; Lima refuses a `hostSocket` of 104 bytes or more | S-1 | Install by an owner whose short name has ≥ 18 characters | `setUp` → `limactl start` fails validation (or the socket cannot be bound) → Install `failed`; no computer can ever start for this account | `EXT/computer-engine/server/index.mjs:67-79` (layout `vm/ce`), l.127-129 (`hostSocket: "{{.Dir}}/sock/docker.sock"`), l.340-341; Lima `pkg/limayaml/validate.go`: `if len(rule.HostSocket) >= osutil.UnixPathMax { … "must be less than UNIX_PATH_MAX=%d characters" }` (darwin 104); handoff Known Risks l.133 computes the same 86 + n; P-3 ran in `/private/tmp/ab770p3` (short) | Promote → F-1 | This ticket | The new package introduced the layout; REQ-001 promises every Apple-silicon Mac |
| C-2 | The card text states the download but not the disk the engine may use | S-2 | owner opens Extensions before Install | card shows `extension.json` description only; no disk figure anywhere on the card or page | `EXT/computer-engine/extension.json:4` (+ zh-CN l.15); `ExtensionCard.vue` and `types/extensions.ts` have no size or disk field; `EXT/computer-engine/ui/index.html` has none; design R-C (design-spec l.338) vs C-1 text (l.40) | Promote → F-2 | This ticket | Must requirement and AC not met; the design's own C-1 text omitted it while R-C says it is shown |
| C-3 | The handoff's Known Risk "a lifecycle stop queued behind a start … the VM keeps running until the next node start, where the start sweep's stop brings it down" | engineering contract: handoff accuracy for API/E2E and delivery | — | after Remove, `enabledProvider` finds no provider (folder and state entry deleted), so `sweepAtStart`'s `role.stop` stops nothing (`computer-engine-role.ts:103-106`) | `extension-manager.ts:142-166`, 223-231; `computer-manager.ts:325-327` | Promote → F-3 | This ticket | The sentence is true for node stop and Update, false for Remove; a one-paragraph correction |
| C-4 | Remove during an engine start may leave the VM running with its files deleted | S-3 | concurrent Remove and create (≈ 8 s window) | see S-3 | as S-3 | Hold for Evidence | — | Two supported actions racing; no explicit contract for Remove-during-start. Recorded in Residual Risks for the Solution Designer; not scored, no machinery asked for |
| C-5 | `refusalOf`'s `container` branch (`computer-engine-role.ts:42`) is unreachable: step 1 decides the container case first | contract: C-3 | — | none (an exhaustive mapping of the item reason union) | — | Reject | — | No consequence; removing it would only weaken exhaustiveness |
| C-6 | Start sweep's reservation briefly makes `callAction(stop)` from `sweepAtStart` answer `EXTENSION_BUSY` | S-4 | crash + a millisecond overlap at start | VM left running until the next create (which reuses it and removes leftovers) | `extension-install-sweep.ts:25-33`; `server-runtime.ts:263` vs `build-studio-server.ts:302` | Reject | — | Artificial timing; consequence self-heals at the next engine start |
| C-7 | Off waits for a running `start` (no bound on `setEnabled(false)`'s stop) | design walk "Provider turned Off during start" | — | Off answers after the start finishes | `extension-manager.ts:184-185`; package queue | Reject | — | Designed behavior (walk row); pre-existing unbounded Off stop |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | F-1, F-2 (UC-001); every other use case traced (table above) | F-1, F-2 |
| Implementation matches behavior-defining supplements | 1 | N/A | none exist | — |
| Data contract followed | 2 | Pass | C-1 fields as designed (except the description text, F-2); C-2 `start` input `{hostFolders}` and output read strictly (`computer-engine-role.ts:51-55`; also requires `dockerConfig` absolute, which the contract implies); `stop {}`; C-3 texts match the design word for word; C-4 reads only `computerId` | — |
| Persisted-data transition followed | 2 | Pass | `computers.json`/peers unchanged; sealed migration writes no app data, frozen reader and labels, own Docker caller, registered last with its prerequisite; `released-migration-order.json` not edited | — |
| Reusable owned structures | 2 | Pass | availability rule in one file; `InstalledExtension` reader moved, not copied | — |
| Shared-structure tightness | 2 | Pass | `ComputerEngineEndpoint` three required fields; `HostFolder` two | — |
| Data-flow spine preserved | 3 | Pass | DS-001…DS-006 owners and order as designed; `ensureRunning`/`stop` enqueued inside the manager's serialized steps (`computer-manager.ts:148`, 473); `onStopped` attached at `setEnabled(false)` and `unload` only, not `stopAll` | — |
| Off-spine concern clarity | 3 | Pass | leftover-container pass in `ComputerEngine`; refusal texts in the role | — |
| Task design health | 4 | Pass | availability refactor done first (step 1); `ComputerEngine` is the new owner of engine state | — |
| Ownership boundary preservation | 4 | Pass | engine state only in `ComputerEngine`; provider lookup only in the role; availability only in `extension-availability.ts` (three former copies call it); deviation 3 (`remove` kept in the manager's Pick, called only inside `whenRunning`) keeps the decision with the manager and the gate with the engine | — |
| Existing capability reuse | 4 | Pass | role pattern of `PrivateNetworkRole`; extension lifecycle, signed catalog, migration framework reused | — |
| Repeated coordination ownership | 4 | Pass | one queue per side (core engine queue, package queue) | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | `ComputerEngine.availability` forwards one call, but the class owns state and the queue and is the manager's only boundary to the provider (designed forbidden edge manager → role) | — |
| Authoritative Boundary Rule | 4 | Pass | manager imports `computer-engine.ts` only (madge); no `computers/computer-manager.ts → extensions/**` | — |
| Dependency graph | 5 | Pass — deviation recorded, reason holds | madge (`CR-01-madge-graph.txt`): 37 edges added, 3 removed; every added edge is planned except `computer-engine-role → computer-docker` (T, deviation 1: the endpoint type sits with its consumer; the design both forbade `computer-docker → engine*` and declared the type in the role, which was not satisfiable) and the size-split edges (deviation 4: within `extensions/`, and `computer-manager → computer-calls → computer-inputs`); `engine → logging` (a logger, read-only process value). Forbidden edges: 0. File-level SCCs: 22 at base and head, all identical (no new or grown cycle). Module level: one new edge `computers → extensions`, planned; both folders were already in the base's 78-folder SCC, which does not grow | — |
| Visible dependencies | 5 | Pass | engine, role, extensions passed in (`computer-composition.ts:33`, 39-41); listener connected in the composition and released with it | — |
| Interface boundary clarity | 6 | Pass | `onStopped({id, provides})`, `roleUnavailableHere(role)`, `start(hostFolders)`; one subject each | — |
| Separation of concerns / file responsibility | 7 | Pass — deviation recorded, reason holds | deviation 4's four splits each move one concern to its owner's folder; no re-exports | — |
| File placement | 7 | Pass | `extensions/domain/extension-availability.ts`, `extensions/storage/installed-extension.ts`, `extensions/services/extension-install-sweep.ts`, `computers/computer-calls.ts` | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming / one vocabulary | 8 | Pass | "Computer Engine" (extension), role `computer-engine`, reason `computer_engine_stopped`, GLOSSARY entry added | — |
| Patch-on-patch control | 9 | Pass | — | — |
| Test scenarios and assertions | 11 | Pass | role rows, engine queue order, docker env isolation, manager start/stop/engineStopped, sweep cases, migration fixtures (8), package 12 tests with scripted `limactl`/`docker` | — |
| Test fixtures / structure | 11 | Pass | — | — |
| No stale or compatibility-only tests | 11 | Pass | registry-tail pins updated; platform cases replaced | — |
| API/E2E readiness | 11 | Fail (Low) | F-3: a Known Risk in the handoff misstates where the VM goes after a cut stop on Remove; live suites still need API/E2E's rework (named in the handoff) | F-3 |

## Source File Size And Structure Audit (If Applicable)

Counting: "non-blank" = lines with a non-space character (IMP-13's method); "effective" = non-blank minus lines starting with `//`, `/*` or `*`. Both measured with `git show <commit>:<path>`.

| Source File | Base (non-blank / effective) | Head (non-blank / effective) | `>500` | `>220` delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/src/computers/computer-manager.ts` | 499 / 418 | 492 / 406 | Pass | Pass (+45/−57) | Pass | Pass | — | — |
| `S/src/extensions/services/extension-manager.ts` | 471 / 428 | 492 / 436 | Pass | Pass (+78/−54) | Pass | Pass | — | — |
| `S/src/compositions/build-studio-server.ts` | 412 / 379 | 413 / 379 | Pass | Pass | Pass | Pass | — | — |
| every other changed source file (IMP-13 list; largest new: `EXT/computer-engine/server/index.mjs` 392) | — | ≤ 392 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `COMPUTER_DOCKER_UNAVAILABLE` replaced, not aliased; no Docker Desktop path in current code |
| No legacy old-behavior retention in changed scope | Pass | the only Docker Desktop caller is the sealed migration (design C-4) |
| Dead code removed in the touched files and modules | Pass | `computer-platform.ts`, `ComputerDocker.info()`, the labelled pass in `sweepAtStart` removed; tsc unused check clean for the changed files |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: F-2 changes the card text (`EXT/computer-engine/extension.json` en + zh-CN); `EXT/README.md`'s Computer Engine row may name the disk figure too. Design spec C-1 (l.40) holds the old text; the Solution Designer or delivery's doc sync updates it to the implemented one.
- Files or areas likely affected: `EXT/computer-engine/extension.json`, `EXT/README.md`, `design-spec.md` C-1; for F-1, `EXT/README.md` and `S/docs/modules/extensions.md` if the socket's location or a username bound is documented.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-1, MP-2 (ARCH-REV) | Confirmed | `installingParts`, start sweep, package install order and stamp implemented as designed |

New premises: S-1 and S-3 above (S-3 held).

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | F-1 (High), F-2 (High) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 9.5 | F-3 (Low) |

- Overall: 9.7 / 10 (summary only). Pass bar 9.2 in every category: **not met** (category 1).

## Findings

### F-1 — High, category 1 — Install fails on a Mac whose account name has 18 or more characters (UC-001, UC-002, REQ-001; candidate C-1)

- Problem: the package puts the engine's Docker socket at `{{.Dir}}/sock/docker.sock` inside `LIMA_HOME=<ctx.dir>/vm`, instance `ce` (`EXT/computer-engine/server/index.mjs:67-79`, 127-129). With core's `ctx.dir` = `~/.autobyteus/server-data/extensions/computer-engine/data`, the path is 86 + length(short name) bytes. Lima rejects any `hostSocket` of `UNIX_PATH_MAX` (104 on macOS) or more (`pkg/limayaml/validate.go`), and the socket could not be bound anyway. So for a short name of 18+ characters (for example `christopherjohnson`), `setUp`'s `limactl start` (l.340-341) fails, Install ends `failed`, and that owner can never run a computer. There is no workaround in the product. The handoff records the arithmetic as a Known Risk (l.133) but leaves it unhandled; P-3 ran in a short `/private/tmp` folder, so it never showed.
- Required action: make Install and `start` work for the account names macOS users have with the default data folder, and test it. Put a socket path for a long home folder through the package's yaml in `EXT/tests/computer-engine.test.mjs`, and assert that it stays under the limit. One bounded way: shorten the layout inside `ctx.dir`, for example `LIMA_HOME=<ctx.dir>/l` and `hostSocket: "{{.Dir}}/d.sock"`; also mind Lima's own `ha.sock`/`ssh.sock` in the instance folder. Then state the remaining bound. A path still too long (a very long custom data folder) should be refused before the 1 GB download, with a clear reason on the card. If the fix needs a folder outside `ctx.dir` (REQ-010 "own folders"; Remove deletes only `<extensions>/<id>/`) or a change to core's `ctx.dir`, route that part to the Solution Designer as Design Impact; do not decide it locally.
- Classification: `Local Fix`, owner implementation engineer.

### F-2 — High, category 1 — The card does not state the disk the engine may use (UC-001, REQ-004, AC-001; candidate C-2)

- Problem: REQ-004 and AC-001 require the card to state the download size and the disk the engine may use before Install ("card shows size/disk"). The design's R-C says the 100 GiB maximum is "Shown in the card text". The description (`EXT/computer-engine/extension.json:4`, zh-CN l.15) states only the downloads. The card (`ExtensionCard.vue`) has no other size or disk field, and neither does the page (`ui/index.html`). The implementation copied design C-1's text (design-spec l.40), which omitted it. The requirement governs.
- Required action: add the disk figure to the description in both languages: about 4 GB after Install (QR-003: 3.7 GiB measured), growing with computer images, at most 100 GB, freed by Remove (R-C). The exact words are yours. Keep `EXT/tests/computer-engine.test.mjs`'s description test in step with it, and the README row if it names sizes.
- Classification: `Local Fix`, owner implementation engineer. Doc note for the Solution Designer: design C-1's text needs the same sentence.

### F-3 — Low, category 11 — The handoff's Known Risk misstates the Remove case (engineering contract: handoff accuracy; candidate C-3)

- Problem: `implementation-handoff.md` l.134 says a lifecycle stop cut at 5 s leaves the VM "until the next node start, where the start sweep's stop brings it down". After **Remove**, the folder and state entry are gone (`extension-manager.ts:142-166`). `enabledProvider` then finds no provider (l.223-231), so `role.stop` stops nothing (`computer-engine-role.ts:103-106`), and no later start brings that VM down. The sentence holds for node stop and Update.
- Required action: correct the Known Risk so API/E2E (AC-007, "Remove leaves no extension file") and the Solution Designer see the real residual risk (Residual Risks below). No code change is asked for here.
- Classification: `Local Fix`, owner implementation engineer (with F-1 and F-2).

## Follow-ups

- Follow-ups this review added: None.

## Classification

- `Local Fix` (F-1, F-2, F-3), owner implementation engineer. F-1 becomes `Design Impact` only if its fix needs a folder outside `ctx.dir` or a core contract change.

## Recommended Recipient

- `/implementation_engineer` (rule: source review identifies an implementation-owned Local Fix).

## Residual Risks

- C-4 (held, Unclear): Remove while an engine start is in flight. The package's lifecycle stop waits behind `start` in its queue; core's `unload` stops waiting after 5 s (`extension-manager.ts:515`), then deletes the folder. When the start finishes, the queued stop finds no `limactl` (`index.mjs:197`, "Absent") and returns, so the VM may keep running with its files deleted until the Mac restarts. The window is one engine start (about 8 s warm). Whether this is a supported workflow is for the Solution Designer to decide. API/E2E can check it once in AC-007's Remove case, with a process listing.
- R-F (`/Volumes` inside the VM) and every live acceptance criterion remain with API/E2E, as the handoff says.
- `origin/personal` moved to 1177e7fe60 and is not merged; the merge and its rerun plan come later.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass` (S-3 held as Unclear, not scored)
- Material-Premise Gate: `Pass`
- Score: overall 9.7 / 10; category 1 = 7 (F-1, F-2); category 11 = 9.5 (F-3); all others 10.
- Recommended Recipient: `/implementation_engineer`
- Notes: the structure is sound. madge found no forbidden edge and no new or grown cycle. The four recorded deviations hold. The fixes are in the extension package and its text, plus a handoff correction. After the fix, re-review targets F-1…F-3, the package tests, and any core change F-1 brings.
