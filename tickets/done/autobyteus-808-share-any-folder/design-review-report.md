# Design Review Report — autobyteus-808 Shared folders and computers you manage

Paths: `S/` = `autobyteus-server-ts/src/` in the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder` (base `origin/personal` `a8d348cd22`).

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved SR-016; SR-017 clarifications)
- Upstream Investigation Notes: `investigation-notes.md` (A-01…A-16)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-027)
- Reviewed Design Spec: `design-spec.md` (SR-027, branch `codex/autobyteus-808-share-any-folder` @ `efa4fc5d82`)
- Supplemental Task Artifacts Reviewed: `shared-folders-flow.md`, `architecture-handoff.md`, the Product Team's `ui-ux-spec.md` (`autobyteus-web-design/tickets/done/shared-folders-808/`, searched for the rebuild texts)
- Relevant Solution Revision IDs: SR-027 (extension contract version 4 for the Computer Engine role, DEC-045, from delivery DR-003), SR-025 (update-failure recovery, DEC-043; from the Linux review's AR27-005/006), SR-018 (answers ARCH-REV-001; DEC-038), SR-017 (design), SR-016 (approved requirements)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-027 (Architecture Design Complete, Large / High), from delivery DR-003 (Blocked, Design Impact): released apps v1.5.16-beta.6…8 support contract `[1, 2, 3]` and would install a version-3 engine that refuses every start. Earlier: SR-025 (round 3), SR-018 (round 2).
- Prior Review Round Reviewed: ARCH-REV-003 (Pass, 10)
- Latest Authoritative Round: ARCH-REV-004 (only the SR-027 delta re-reviewed; every other verdict carried from ARCH-REV-002/003)
- Current-State Evidence Basis: code at `a8d348cd22`, opened at the cited lines: `computer-manager.ts` (create l.107-170, `engineStopping` l.302-313, `sweepAtStart` l.327-341, `claimRemoval` l.432-440, `removeClaimed` l.449-478, `updateStarting` l.508-516, `serialized` l.523), `computer-engine.ts` (epoch, `startsPending`, `ensureRunning`, `whenRunning`, `release`, `removeLeftovers` l.20-117), `computer-docker.ts` (`run -d`, no restart policy, l.68), `extension-manager.ts` (`remove` with `removedListeners` after a successful Remove). Module reachability with a TypeScript import parser (`ts.preProcessFile` BFS, type-only imports included; `/tmp/ar808/reachdir.cjs`), not a line search; madge was not run because the Mac's load was above the agreed limit.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: three repositories; a security boundary (what the VM and computers read), new and reshaped stores, a growing lifecycle state machine with concurrency, a node-access change, a package contract shared with the Linux build.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's approval state is `Pending (the architecture review)` under the founder's standing rule, which is this review's role, not a routing inconsistency.

## Round 4: SR-027 Delta Review (ARCH-REV-004)

The change: the `computer-engine` role moves to extension contract version 4 (core's supported list and the role's minimum, the package's `contractVersion`, the packer's check, the fixtures and docs). No `mountPoint` fallback. The stamp and the data decisions are unchanged: no engine package was ever published.

| Check | Result | Evidence |
| --- | --- | --- |
| The premise correction | Pass | DR-003's evidence (`evidence/delivery/published-host.log`, from `check-published-host.mjs`): beta.6 (`1ae91b85c9`), beta.7 (`441b6f8666`) and beta.8 (`5e81330a61`) find the version-3 package available (`unavailableReason: null`), send four `{path, writable}` folders, and the package refuses the start. At tag `v1.5.16-beta.6`, `extension-description.ts:15, 29` has `[1, 2, 3]` and `"computer-engine": 3`. SR-017's "contract v3 unreleased" was checked on the engine side only; this is the error DR-003 found, now corrected in the design's basis and its data-continuity note. |
| Rule 9, second exception | Pass | DESIGN.md l.106-117: "`contractVersion` changes only for a change an older AutoByteus cannot handle, and an AutoByteus shows an extension that needs a newer contract as 'Needs a newer AutoByteus'". A start without `mountPoint` is exactly that change, and the extension contract is not a clean-cut area (it is frozen across versions), so a new version, not a change in place, is the rule. |
| Released apps refuse before Install | Pass | at `v1.5.16-beta.6`, `extension-availability.ts:23`: `if (!isSupportedContractVersion(entry.contractVersion)) return "newerAutoByteus"` comes first, from the catalog entry, before any role or install. So a version-4 entry is "Needs a newer AutoByteus" on beta.6…8, and nothing is installed. The proof re-runs the delivery check on all three tags. |
| Why version 4, not the alternatives | Pass, reasons hold | a derived `mountPoint` would mount the released apps' broad roots (`/Users`, `/Volumes`, `/private`), against AC-004/AC-005 and REQ-003; an app-first release does not help, because installed apps read the same signed catalog. |
| A version-3 description naming `computer-engine` | Pass | the existing rule `provides = role && contractVersion >= ROLE_CONTRACT_VERSION[role]` (`extension-description.ts:94`) gives it no role, as a version-2 one gets today; no such package was published (no catalog entry, no `computer-engine-*` tag), so this touches developer and test packages of 770 only. Such a package gets no `ctx.shortDir` (given by role) and no computer starts on it; Remove still deletes `shortDir` without regard to role (770 note 4), so a developer's old VM is not left behind. |
| What else in 808 an older AutoByteus could not handle | Pass | checked the rest of 808's package-facing changes: the stamp (package-internal), the in-place update (package and core-internal `swapIn`), `ctx.shortDir` (version 3, already shipped), the page's `{resize}` message (an optional message; an older host ignores it). Only `mountPoint` needs the boundary. |
| Ownership and dependencies | Pass | the version rule stays in `extension-description.ts` (its one owner); the packer mirrors the catalog-side check in the other repository as it already does for version 2/3 fields (`scripts/lib/extension-package.mjs:20-29`); no new edge. |
| Proof set | Pass | released apps: the delivery check re-run on the three tags, `newerAutoByteus` each; this app: durable core tests (version 4 provides the role; version 3 naming `computer-engine` provides none; version 5 is `newerAutoByteus`), package tests (description 4; the packer refuses `computer-engine` at 3), and the real-VM start's mounts (AC-004/005) on the final pair; Linux: declares 4 for the same C-2, told at merge (its AC-012 gates the Linux build). |
| Fixtures | Pass, with note 8 | the design lists the server fixtures; a search found version-3 engine fixtures in `extension-availability.test.ts`, `extension-manager.test.ts` and `tests/e2e/computers/helpers/test-engine.ts` (the design also lists `runtime-handover-notice-builder.test.ts`). The web's `contractVersion` uses are the application contract, unrelated. |

Implementation note (not a finding):
8. Find every engine fixture by search (`computer-engine` together with `contractVersion`), not only the listed files, in core, the package and the packer's tests; and change the packer's check (`extension-package.mjs:29`, `>= 3`) to `>= 4` together with the package's `extension.json`, so the repository's own pack check stays green.

## Round 3: SR-025 Delta Review (ARCH-REV-003)

The change: the stamp (C-D) marks the programs an in-place update is about to replace as `"replacing"` before the first replacement, and every stamp write is atomic; core's `swapIn` restores a refused publish and only logs a leftover `package.old` (C-J); Install clears `updateFailure`; the failed-Update steps no longer promise that the installed version works; SR-019's size bound for `index.mjs` is raised to 600. Code read: package `computer-engine/server/index.mjs` at `d2bf61e` (`readStamp` l.227-235, `writeStamp` l.237, `changedPrograms` l.238, `placeProgram` l.303-312, `clearUnfinished` l.361-368, `setUp` l.428-455, `updateInPlace` l.465-488, `install` l.490-510, `start`/`status` l.556-615); core `extension-package-installer.ts` `swapIn` l.51-60, `extension-manager.ts` `install` l.111-122, `runInstall` l.417-442, the item's `updateFailure` l.328/354-361, `extension-install-sweep.ts`.

AR27-005 — every crash point of an in-place update (the marker set before the first rename or VM start):

| Crash point | Stamp after it | What every version reads | Next `install` | Result |
| --- | --- | --- | --- | --- |
| a download or checksum (before the marker) | unchanged | the installed version works | — | Pass |
| after the marker, before any rename | marked | "Not set up: update it again" (`setUpStamp` null, l.240-243; `start` l.557, `status` l.613) | valid stamp → `updateInPlace` | Pass (conservative) |
| inside `placeProgram`, between `rename(target, old)` and `rename(staged, target)` | marked | not set up (no `limactl` → Absent, too) | `placeProgram` removes `.old`/`.new`, unpacks again, tolerates ENOENT on the first rename (l.307-310) | Pass |
| VM start or guest script for a new engine | `engine: "replacing"` | not set up | boots the kept VM, re-runs stop/unpack/start Docker | Pass |
| the stamp write itself | earlier or new, never torn (temp + rename) | as that stamp says | never `clearUnfinished` on a kept machine (l.495 runs it only when `readStamp` is null) | Pass |
| after the full stamp, before or at the publish | new pins | the old package: not set up (pins differ); Update offered | the retry's `install` finds nothing changed, publishes | Pass |

No path reaches `setUp`/`clearUnfinished` (which delete the VM) from a kept machine: both need `readStamp` to return null, and `"replacing"` keeps the stamp valid (`typeof … === 'string'`, l.230).

AR27-006 — `swapIn` outcomes:

| Outcome | State after it | Next step | Result |
| --- | --- | --- | --- |
| leftover removal or the first rename fails | nothing changed | the Update fails plainly | Pass |
| the publish rename fails, restore succeeds | old `package/`; marked or newer stamp | Update offered; converges | Pass |
| publish and restore both fail | no `package/`, state entry kept → `notInstalled`; the start sweep does not delete it (it needs no state entry, `extension-install-sweep.ts:29`) | Install (`install` l.114 allows a not-installed item); Install's `swapIn` removes the leftover `package.old` first; `install(ctx)` keeps the machine; a failed Install deletes nothing (`runInstall` catch only discards the staged package) | Pass |
| only removing `package.old` after the publish fails | published | logged, not a failure; the next swap removes it first | Pass |

Texts: the title ("Nothing was deleted: your computers and their files are kept.") and steps ("Press Update again", restart, "copy the line above") are true in both outcomes; after a double failure the item is `notInstalled` and carries `updateFailure: null` by construction (`extension-manager.ts:328`), so the steps (which say "Update") are not shown while the card offers Install. After a node restart the in-memory `updateFailures` is gone and the card shows the package's "Not set up: update it again in Settings → Extensions." (`TEXT.notSetUp`, l.73), which agrees.

Persisted data: the stamp's new value is within the unreleased package contract (Discard or Rebuild decision unchanged); `"replacing"` has one meaning, one writer (`updateInPlace`) and its readers (`setUpStamp`, `changedPrograms`). Ownership: unchanged (package owns the stamp; core's installer owns the publish; the manager owns `updateFailure`). Dependencies: none added. The size deviation's reason (one self-contained server module, contract §4) holds as accepted in SR-019.

Implementation notes (not findings):
6. Write the marker once for every changed program, after the downloads and before the first `placeProgram` call (or, engine only, before the `instanceYaml` rewrite and the VM start), so no replacement can precede it.
7. After the double failure the card shows Install with no failure line (the item is `notInstalled`); the log keeps the reason. Acceptable for this rare case; no change asked.

## Round 2: SR-018 Resolution Review (ARCH-REV-002)

| Finding | Result | Evidence in SR-018 (design-spec.md) |
| --- | --- | --- |
| AR-001 | Resolved | C-B "Start generation": a per-kept-computer generation and the promise of its sequence (`keptStarts`, memory only; DS-014 makes every kept record `stopped` at a node start, so nothing needs storing). `stopped → starting` begins a generation; every step compares `starting` **and** the generation; Stop, Restart now, engine stopping, the start sweep and Delete end it. An ended sequence writes nothing, makes no further Docker call except stopping what it created (`whenRunning(docker.stop)`: skipped at once after a release or a stop with no start pending, so it never waits on the engine queue inside the stop notice), and answers `COMPUTER_START_INTERRUPTED` (C-G). A new start or Delete waits for the previous sequence to settle before its first Docker call (DS-008: the wait comes before its `ensureRunning`), so two sequences never act on one container. `applied = null` across a rebuild covers a node crash mid-rebuild. Walk rows added. MP-1's path no longer reaches its consequence. |
| AR-002 | Resolved | DS-011: Delete never starts the engine. Running: `whenRunning(docker rm -f + volume rm)`, "not found" accepted (`computer-docker.ts:109-113` already tolerates "No such container"); not running (stopped, Off, not installed): container and volumes are leftovers of the next start's `removeLeftovers(keep)`; peer failure left to the start sweep; 204 in every case. Walk rows for Off and for a start in flight. |
| AR-003 | Resolved | DS-016: every stop stops kept computers, removes temporary ones; C-H `reason` withdrawn, `ExtensionManager` unchanged. DS-016b: `onRemoved` (`extension-manager.ts:68`, fired only after `reserve` returns, l.170) → `ComputerManager.engineRemoved()` forgets kept records and peers. A Remove whose stop fails keeps them (walk row); a node stop between Remove's last write and the notice leaves them listed and deletable. |
| AR-004 | Resolved | Dependency Rules: `shared-folders.ts → computer-manager.ts` is Forbidden; `SharedFolderRemovedListener` owned by `shared-folders.ts`, connected in the composition; C-B reworded ("the manager's next step"; `resolveKept` leaves an unknown name out meanwhile). |
| AR-005 | Resolved | DEC-038 (requirements-doc, flow §5): the access menu and the Remove dialog name the kept computers that use the entry and say what resets, en and zh-CN texts in Guidance, shown only when one uses it; REQ-020 kept as approved; the web joins two server facts, no rule of its own. |
| Notes 1–3 | Taken into the design | DS-005 enqueues `engine.stop()` and awaits it outside the tail; `SharedFolders` serializes its mutations; Delete accepts "not found". |

New implementation notes (not findings):
4. An ended sequence should also notice the end in its non-Docker waits (the pull stream's progress loop, `waitForBrowser`'s polling), not only around Docker calls, so the next start or Delete, which waits for it to settle, is not held until that wait's deadline.
5. `onRemoved` listeners are synchronous (`(removed) => void`, `extension-manager.ts:68`): the composition calls `engineRemoved()` with `void`, so it must log and never reject (as `engineStopping`).

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes (FR-1…FR-6, REQ-001…REQ-026, DEC-001…DEC-037).
- Relevant existing behavior and evidence confirmed: Yes (the cited lines above).
- Scope guardrail confirmed: Yes. In scope: UC-001…UC-007, UC-010…UC-022. Re-proved: UC-008, UC-009. Passing through: UC-023, UC-024. Out of scope: Linux build, Windows, release, hot-add.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: Yes.
- Remaining material ambiguity: AR-005 (REQ-020's "told before he confirms" for list changes).
- Use cases missing from the design: none missing as rows. Within UC-017/UC-012 the combination "an engine stop while a kept computer starts" has no rule (AR-001).
- Statements about existing code, opened: the Current-State Read citations hold (`engineStopping` :302-313, `sweepAtStart` :327-341, `removeLeftovers` in `computer-engine.ts`, `requireOwned` :490-502). The design states "Every transition is a compare-and-set in the serialized tail, as today"; today's CAS is state-only (`updateStarting` :508-516: `current?.state !== "starting"`), which is the basis of AR-001.

| UC ID | UC Status | Alignment | Trigger / Evidence | Spines | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 005, 013 | Changed / New | Pass | Pass | Pass (DS-001) | Confirmed | — |
| UC-002, 014 | New | Pass | Pass | Pass (DS-001, DS-018) | Confirmed | — |
| UC-003, 004, 007 | New / Changed | Pass | Pass | Pass (DS-001…004) | Confirmed | — |
| UC-006, 010 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | — |
| UC-008, 009 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-011 | New | Pass | Pass | Pass (DS-004) | Needs Correction | AR-005 |
| UC-012 | New | Pass | Pass | Pass (DS-004, DS-005) | Needs Correction | AR-001 (Restart now while a kept computer starts) |
| UC-015, 023, 024 | New / Passing through | Pass | Pass | Pass (DS-006, DS-017) | Confirmed | — |
| UC-016 | New | Pass | Pass | Pass (DS-007) | Confirmed | — |
| UC-017 | New | Pass | Pass | Fail (DS-008/DS-L1 re-entry) | Needs Correction | AR-001 |
| UC-018 | New | Pass | Pass | Pass (DS-013) | Confirmed | — |
| UC-020 | New | Pass | Pass | Pass (DS-010) | Needs Correction | AR-005 (folder changes made from the list) |
| UC-021 | New | Pass | Pass | Fail (DS-011 when the engine cannot start) | Needs Correction | AR-002 |
| UC-022 | New | Pass | Pass | Pass (DS-008, DS-012) | Confirmed | — |
| REQ-020 Remove the engine | New | Pass | Pass | Fail (DS-016 forgets before the Remove's result) | Needs Correction | AR-003 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `shared-folders-flow.md` | Pass | Pass | Pass | Fail (with REQ-020, AR-005) | Pass | AR-005 |
| Product Team UI/UX spec `0ef290c6` | Pass | Pass | Pass | Fail (UXJ-010 tells only on Edit, AR-005) | Pass | AR-005 |
| `evidence/mac-p2`, `mac-p1`, `linux-p2b`, `probes/design/identity-check.mjs` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec "Task Design Health Assessment" | — |
| Root cause explicit | Pass | records in the VM-writable folder (`computer-records-store.ts:63`, A-03); sweeps assume no computer outlives a restart (A-04) | — |
| Refactor decision explicit | Pass | records moved; folder owner created; sweeps take `keep`; pure parts of the manager moved out | — |
| Supported by the design | Pass | ownership map, file mapping | — |

## Data Contract Verdict

| Record / Message | Fields | Identities / Lifecycle | Walked, with examples | Checked against data and dependencies | Layers follow it | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-A Shared folders list | Pass | Pass | Pass | Pass (A-02 identity probe) | Pass | Pass |
| C-B computer record | Pass | Pass, except the re-entry of `starting` (AR-001) | Pass | Pass (P-2) | Pass | Pass (AR-001 is scored in Design Walk) |
| C-C `vmPathOf` / C-2 | Pass | Pass | Pass | Pass (P-1, P-1b, P-2c, validate.go:186) | Pass | Pass |
| C-D stamp | Pass | Pass | Pass | Pass (P-2 in-place update) | Pass | Pass |
| C-E REST | Pass | Pass | Pass | N/A | Pass | Pass |
| C-F tools, C-G codes | Pass | Pass | Pass | N/A | Pass | Pass |
| C-H stopping reason | Pass | Pass | Pass | Pass | Pass | Pass (its `remove` use: AR-003) |
| C-I Docker objects | Pass | Pass | Pass | Pass (P-2) | Pass | Pass |

C-B says an entry removed from the list is dropped from kept records "in the same step"; with the `onRemoved` listener it is the next step (AR-004, wording).

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| old `<appData>/computers/computers.json` | Discard or Rebuild | Pass: temporary records only, all removed at each start (`sweepAtStart` :327-341) | Pass | N/A | Pass | containers go by label at the first engine start, peers by the start sweep |
| `computer-lists/shared-folders.json` | Not Affected (new) | Pass | Pass | N/A | Pass | unreadable → defaults, file kept (rule 7) |
| package `engine.json` | Discard or Rebuild | Pass: unreleased 770 package | Pass | N/A | Pass | dev/test installs set up again |

## Spine Inventory Verdict

| Spine | Readable | Narrative | Facade vs owner | Naming | One owner per node | Off-spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001…DS-007, DS-009, DS-010, DS-012…DS-015, DS-017, DS-018 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-008 / DS-L1 (kept start, state machine) | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass as drawn; the missing rule is AR-001 (Design Walk) |
| DS-011 (Delete) | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass as drawn; its refusal path is AR-002 (Design Walk) |
| DS-016 (Off / Update / Remove) | Pass | Pass | Pass | Pass | Fail: for `remove` it forgets kept records at the stopping notice, before the Remove's outcome | Pass | N/A | Fail (AR-003) |
| DS-L2, DS-L3, DS-R1, DS-R2 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry clear | Internals internal | Bypass controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ComputerManager` | Pass | Pass | Pass | Pass | routes and tools call only it |
| `SharedFolders` | Pass | Pass | Pass | Pass | the engine gets `hostFolders` as a function |
| `ComputerEngineRole` | Pass | Pass | Pass | Pass | — |
| web stores | Pass | Pass | Pass | Pass | components never call REST |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision sound | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| folder refusals, access code, add-by-code, open node window, change address, run label, application ownership, JSON store, stopping notice | Pass | Pass | N/A | Pass | searched terms recorded in the design |
| "the engine was removed" for kept computers | Pass (I searched: `removedListeners`, `onRemoved` in `extension-manager.ts`) | Fail: DS-016 decides it at the stopping notice instead of the existing successful-Remove notification | N/A | Fail | AR-003 (scored in category 3) |
| pull with progress | Pass | Pass | Pass | Pass | Docker pull is the computers' own Docker |

## Ownership Overlap Verdict

| Item | Owners | Design's verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| folder refusal rule | `computer-folders.ts:32`; mock `refusalOf` | one owner (server) | Pass | — |
| the VM's folders | `engineHostFolders` → `SharedFolders.hostFolders` | one owner | Pass | — |
| waiting | `SharedFolders.view` | one owner | Pass | — |
| when the engine stops | `:475` → `stopEngineIfIdle` | one owner | Pass | — |
| leftovers at engine start | engine (mechanism) / manager (`keep`) | separate owners | Pass: different subjects (containers vs records); "keep a temporary through a restart" would touch only `keep` | — |
| desktop entry of a kept computer | desktop's store | one owner | Pass | the server never stores the owner credential |

## Dependency Graph Verdict

Module reachability (parser, `a8d348cd22`): `node-access/domain/access-code.ts` is a leaf (reaches nothing in `computers/`); `remote-collaboration/settings/peer-directory.ts` does not reach `computers/` (40 files); `extensions/services/extension-stopping-listeners.ts` does not reach `computers/`; `computers/computer-manager.ts → remote-collaboration/…/peer-directory.ts` already exists. `application-platform/runtime/build-application-platform-runtime.ts` already reaches `computers/computer-manager.ts` through `application-computers/application-computer-service.ts`; the new input (the run lookup) comes from the studio composition, so no new edge from `computers/` to application code. The new module edges close no cycle.

The planned graph is explicit: `Fail` for one row (AR-004). The row "`computers/shared-folders.ts` → `computer-manager.ts` (type `Pick<ComputerManager, "forgetFolder">`)" plus "`computer-manager.ts` → `shared-folders.ts` (type `Pick<SharedFolders, …>`)" is a two-file type-import cycle, while the Collaborators paragraph chooses a notification (`sharedFolders.onRemoved(manager.forgetFolder)`), which needs no import of the manager.

| Common break | Added? | Evidence | Cause / move | Verdict |
| --- | --- | --- | --- | --- |
| cycle | Yes, in one row (AR-004) | Dependency Rules row 6 vs Collaborators | the listener contract belongs to `SharedFolders` (it defines `onRemoved`); drop the type edge | Fail (Low: the design's own text chooses the listener) |
| back edge without a need | No | — | — | Pass |
| lower depending on higher | No | `computers/*` → `agent-execution`, `application-*`, `run-history` forbidden; functions passed | — | Pass |
| boundary bypass | No | — | — | Pass |
| hidden dependency | No new | `getProcessComputerManager` kept with the 739 reasons; `isApplicationRun` passed in | — | Pass |
| unused or missing edge | No | each row cites its spine | — | Pass |

Import claims: "`computers/*` must not import `application-*`, `run-history/*`" — consistent with the parser result. `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `createKept/startKept/stopKept/restartKept/editKept/deleteKept`, `closeTemporary` | Pass | Pass | Pass (`computerId`, kind checked) | Low | Pass |
| `runIn(caller, {computerId} \| {computerName})` | Pass | Pass | Pass (union) | Low | Pass |
| `list()` / `listUsable(caller)` | Pass | Pass | Pass | Low | Pass |
| `SharedFolders.add/setAccess/remove/setSharedRootAccess/view/resolveForComputer/resolveKept/hostFolders` | Pass | Pass | Pass | Low | Pass |
| REST C-E (`/added/:name` vs `/autobyteus-shared`; `/close` vs `DELETE`) | Pass | Pass | Pass | Low | Pass |

Empty indirection: `N/A` (no port or wrapper added; `computer-container-spec.ts` and `computer-views.ts` are pure owners of rules).

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear | Decision | Spine owners | Verdict |
| --- | --- | --- | --- | --- |
| `src/computers`, `agent-tools/computers`, `api/rest`, `extensions`, web stores/panels, package, skill | Pass | Pass | Pass | Pass |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File | Owner | Verdict |
| --- | --- | --- | --- | --- |
| `AppliedFolder` `{name, vmPath, writable}` | Pass | `computer-folders.ts` | computers | Pass |
| `FolderRefusal` | Pass | `computer-folder-refusals.ts` | computers | Pass |

## Shared Structure Tightness Verdict

| Structure | One meaning | Redundant removed | Overlap controlled | Core vs variant | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ComputerRecord` (owner union, `applied`) | Pass | Pass (`createdByRunId` → `owner`) | Pass | Pass | Pass |
| `SharedFolders` stored vs view | Pass | Pass | Pass | N/A | Pass |

Derived consumers listed with a decision each: `Pass` (Change Scope list). Vocabulary: `Pass` (kept = owner `user`, recorded in GLOSSARY plan; "access" = `writable` everywhere).

## File Responsibility Mapping Verdict

| File | Singular | Matches owner | Re-tightened | Verdict |
| --- | --- | --- | --- | --- |
| `shared-folders.ts`, `shared-folders-store.ts`, `computer-folder-refusals.ts`, `computer-container-spec.ts`, `computer-views.ts` | Pass | Pass | Pass | Pass |
| `computer-manager.ts` (both kinds' lifecycle) | Pass | Pass | Pass (pure parts moved out) | Pass |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder matches | Risk | Verdict |
| --- | --- | --- | --- | --- |
| `src/computers` flat (17 → 22 files) | Pass | Pass | Low | Pass |
| `components/settings/sharedFolders` | Pass | Pass | Low | Pass |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict |
| --- | --- | --- | --- | --- |
| roots, `withinSharedRoots`, `engineHostFolders`, `resolveSharedFolders`, `listForRun`, `RunComputer`, `?runId`, `useRunComputers`, `maxComputers`, `createdByRunId`, `:475`, `removeLeftovers` (all), package VM-recreating update | Pass | Pass | Pass | Pass |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy retained | Clean cut | Verdict |
| --- | --- | --- | --- |
| records, stamp, `?runId`, `{path}` outside the list, `computerId` taking names | No | Pass | Pass |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| steps 1–8 (contracts → list → package → records/tools → kept lifecycle → web → docs → validation) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad shape | Verdict |
| --- | --- | --- | --- | --- |
| records, C-2, REST payloads, kept start, engine stop, `{name}` | Yes | Pass | Pass | Pass |

## Design Walk Verdict

`Fail`. My walks against the code found three rules left undecided (AR-001, AR-002, AR-005); the rest of the design's 31 walk rows hold. Walked: UC-001 (listed, outside, pending, link to `~/.ssh`, ambiguous name); UC-006 at engine start with a folder left out; UC-012 Later and Restart now; UC-016 4 running; UC-017 node quit, idle, engine Off; UC-018 an application's agent; UC-020 Edit while running; UC-021 Delete with the engine stopped and Off; UC-022 release and port change; REQ-020 Remove (success, and the stop-failure path 770 supports); DEC-032.

## Material Premise Validation

### MP-1 — an engine stop reaches a kept computer while it starts, and it is started again before the first start ends

- Related requirement: REQ-006 (Restart now), REQ-020, REQ-021; DS-005/DS-016 move kept `starting` records to `stopped`.
- Use cases: UC-012, UC-017, UC-018.
- Initiating basis kind: `User` (and `User → agent`).
- Trigger: the user starts "Research" on the engine page (or an agent's `run_in_computer {computerName}` starts it, DS-013); while it starts (an image pull of minutes with progress, DS-L3, or the readiness wait), the user adds a folder and clicks **Restart now**, whose confirm lists the starting computer (DS-005 includes `starting`); then the user, wanting the new folder, clicks **Start** on "Research" (or the agent retries).
- Support evidence: the engine page's Start, the waiting row's Restart now, `run_in_computer` (C-F) are all supported product surfaces; the flow (§10) says kept computers "stop and come back Stopped".
- Path: Restart now → kept `starting → stopping → stopped` (DS-005). The first start's sequence is still running outside the tail (its Docker steps and `waitForBrowser` deadline). Start → `stopped → starting` (DS-008). The first sequence's CAS (`updateStarting`, state-only, `computer-manager.ts:508-516`) now finds `starting` and passes.
- Consequence: two start sequences for one computer (`docker rm -f` + `run` of the same container name; one marks `ready` with its own `applied`, the other's CAS fails and runs its failure path, which for a kept computer sets `stopped` while a container runs). A running container with a `stopped` record escapes the running limit (REQ-021) and `stopEngineIfIdle` can stop the VM under it.
- Reachability: `Reachable` (each step is a supported user action; the concurrency is the user's own follow-up after Restart now, not artificial timing).
- Review consequence: AR-001.

### MP-2 — Delete a kept computer while the engine cannot start

- Related requirement: REQ-020 (kept until the user deletes it), UC-021; DS-016 (Off keeps kept records, `stopped`).
- Initiating basis kind: `User`.
- Trigger: the user turns the Computer Engine **Off** (card toggle); kept computers stay listed, stopped; the user deletes one.
- Path: `deleteKept` → claim `removing` → `engine.ensureRunning(keep without it)` (DS-011) → the role refuses (`EXTENSION_OFF` → `COMPUTER_ENGINE_UNAVAILABLE`, `computer-engine.ts` `ensureRunning`).
- Consequence: the design does not say what Delete answers or what state the record is left in (`removing` until the next node start, back to `stopped`, or dropped).
- Reachability: `Reachable` if the Computers panel lists kept computers while the engine is Off (the design keeps their records through Off). If the panel hides them while Off, the rule is still needed for the same case through a stale page, and the design should state it.
- Review consequence: AR-002.

### MP-3 — Remove of the engine whose part's stop fails

- Related requirement: REQ-020; 770 DS-004 step 5 and its walk row "Remove whose part's stop runs over 5 s anyway" (`EXTENSION_STOP_FAILED`, nothing deleted, "try again").
- Initiating basis kind: `User` (Remove), with the stop failure 770 explicitly supports.
- Path: Remove → `onStopping({reason: "remove"})` → DS-016 forgets every kept record and its peer → the part's stop fails → Remove answers `EXTENSION_STOP_FAILED`, the extension stays installed with its VM and the kept computers' volumes → the next engine start's `removeLeftovers(keep = [])` deletes their containers and volumes.
- Consequence: the kept computers are lost although the engine was not removed (REQ-020: "It goes only when the user deletes it, or when the user removes the Computer Engine").
- Reachability: `Reachable` as 770's supported explicit edge (rare: the cancelling stop makes an overrun unlikely).
- Review consequence: AR-003.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| REQ-020 "told before he confirms" vs list access change / Remove | kept computers using the entry are rebuilt at their next start (programs reset) with no notice | AR-005 | Open |

## Review Decision

`Pass` (ARCH-REV-004, SR-027; ARCH-REV-003 passed SR-025, ARCH-REV-002 SR-018). The round-1 sections below are kept as written; where they say `Fail` or `Needs Correction` for AR-001…AR-005, read "resolved in SR-018" (section above).

## Findings

None open. AR-001…AR-005 (ARCH-REV-001) are resolved in SR-018; see "Round 2: SR-018 Resolution Review" and the revision record.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 (carried from ARCH-REV-001) | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 (carried) | — |
| 8 | Shared Structures | 10 (carried) | — |
| 9 | Owner-To-File Mapping | 10 (carried) | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10 / 10.

## Classification

N/A (Pass)

## Recommended Recipient

Implementation Engineer (primary); Solution Designer (informational)

## Residual Risks

- Lima refusing `/host/r/…`, `/host/w/…` mount points (the design's escalation trigger; the final Mac run and the Linux PTM prove it).
- The in-place update's new-image path is package-tested only.
- Implementation notes from round 1, now taken into the design (SR-018):
  1. `restartEngine` (DS-005): enqueue `engine.stop()` inside the serialized step and await it outside, as every other step does (770: tail steps only enqueue engine work), so `list()` and record steps are not held for the VM's stop.
  2. Serialize `SharedFolders`' mutations (add, setAccess, remove, setSharedRootAccess): the 10-entry limit, unique names and the nesting refusals are read-modify-write invariants over one file.
  3. `deleteKept`'s Docker removal tolerates "not found": an engine start just before it may already have removed the container and volumes as leftovers.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-004, SR-027). Under the founder's standing rule this Pass is his design approval.
- Material-Premise Gate: `Pass` (unchanged).
- Score: overall 10/10; no category below 10 (SR-027 delta scored in its section; other categories carried from ARCH-REV-002/003).
- Notes: version 4 is the boundary DESIGN.md rule 9's second exception requires; released apps refuse it before Install; a version-3 engine description provides no role. Implementation notes 4–8 apply.
