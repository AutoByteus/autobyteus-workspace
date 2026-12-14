# Design Review Report — autobyteus-840 part 3 (the Linux layer follows the app)

Paths: `S/` = `autobyteus-server-ts/` and `W/` = `autobyteus-web/` in the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups` (branch `codex/autobyteus-840-windows-follow-ups` @ `0b32cacd13`, SR-004; round 1 was at `438785a84f`, SR-003; `origin/personal` is 20 commits ahead, none in `S/docker/wsl` or `W/electron`).

**Latest: round 2, ARCH-REV-002, `Pass` (9.95), with one Low (AR-003).** See "Round 2" below and "Latest Authoritative Result" at the end. The sections after Round 2 are round 1's, kept as written; their verdicts hold except where Round 2 says otherwise.

## Round 2: SR-004 Resolution Review (ARCH-REV-002)

- Trigger: SR-004 @ `0b32cacd13` (with DEC-8 at `76e337d861`, and part 2's code at `da9cf9ba9d`, which is not reviewed here).
- Evidence checked:
  - root `.gitattributes` (`autobyteus-server-ts/docker/wsl/layer/** text eol=lf`);
  - design-spec "Part 3": the layer's contract, the bytes, steps 4 and 5, the image build, App 1, 3 and 4, Tests, Change scope;
  - requirements REQ-10 / AC-10 and DEC-8;
  - `git ls-tree v1.5.17-beta.1 -- S/docker/wsl` (empty: beta.2 is the first archive in the field, so the invariant's baseline is right).

| ID | Resolution in SR-004 | Verified against | Status |
| --- | --- | --- | --- |
| AR-001 | `.gitattributes` makes every checkout write the layer with LF. `build.ts` refuses any `\r`, and under `CI` any difference from `git show HEAD:<path>`; the id algorithm stays only in the installer. AC-10 compares the released `build-windows` bundle's `--id` with the released `build-wsl` archive's mark. AC-7 installs a `build-windows` artifact. | `text eol=lf` applies on Windows whatever `core.autocrlf` is, so both jobs pack the same bytes. The build check and the release-artifact comparison now cover the app's bundle itself, not only the checkout. | Resolved |
| AR-002 | "The layer's contract with the image" states the invariant and its baseline, and the same text heads `install-wsl-layer.sh`. | design-spec "The layer"; the beta.1 tag has no WSL files | Resolved |
| Implementation notes 1-4 | In the design: all `.new` first, `wsl.conf` last, absolute paths; the abort signal; `app.isPackaged` (a packaged app without the bundle is an error); `/archive-check/layer/`. | Steps 4, App 3-4, the image build | Taken |

- **AR-003 (Low, category 1).** DEC-8 moves the base swap after stable, but two lines still say "before stable". See Findings.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (part 3: UC-3, REQ-7…10, AC-7…10, DEC-6, DEC-7; Approved)
- Upstream Investigation Notes: `investigation-notes.md` (P-8)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-003)
- Reviewed Design Spec: `design-spec.md` "Part 3" (builds on Part 2)
- Supplemental Task Artifacts Reviewed: `handoff-design-part3.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-001
- Current Review Round: 1
- Trigger: Architecture Design Complete, Medium / High
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - `S/docker/wsl/Dockerfile.wsl` (the layer as written today: three `COPY` lines and the generate `RUN`);
  - `S/docker/wsl/check-archive.sh` (mounts `docker/wsl` as `/archive-check`; runs `node /archive-check/desktop-programs.mjs check`);
  - `scripts/release/build-wsl-archive.sh` l.8, 16-23 (build context `S/docker/wsl`, run on `ubuntu-latest`);
  - `.github/workflows/release-desktop.yml` l.632-674 (`build-windows` on `windows-2022`, `actions/checkout@v4`, no line-ending setting);
  - `git ls-files --eol S/docker/wsl` (index `lf`, no `.gitattributes` rule; the repository has no root `.gitattributes`);
  - `W/electron/windows/wslHost.ts` (`environment()`, `command`, `asRoot`, `hold`, `terminate`);
  - `W/electron/server/windowsServerManager.ts` `prepareStart` (stops only when `/rest/health` answers), `launchServerProcess`;
  - `W/build/scripts/build.ts` l.246-325 (shared and platform `extraResources`);
  - `S/docker/wsl/autobyteus-wsl-start` l.6-9, 43-45, 222 (`/usr/bin/node`, `/usr/bin/setpriv`, the in-image starter's `--launch-credential-from-env`);
  - `git diff v1.5.17-beta.2 HEAD -- S/docker/wsl S/docker/starter` (empty: today's layer runs on beta.2's and beta.3's system level);
  - `scripts/desktop-package/check-release-trust.mjs` (the signing-code files: the workflow and the signer files; `build.ts` is not among them).

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`.
- Classification rationale reviewed: a new root update path that replaces system files in every existing install at every start; about eight files in two packages and the Windows build.
- Independent Architecture Review required by the classification: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Approved intent: an existing install runs the app's layer at its next start, keeping data, without a download (REQ-7). A matching layer costs one call and writes nothing (REQ-8). A failure never leaves the Linux unable to start (REQ-9). A new setup finds its layer unchanged (REQ-10).
- Scope guardrail: only the files the WSL build writes. Out of scope: packages, the base, the in-image starter, the server package (FU-792-01).
- Every prospective blocking finding traces to UC-3 / REQ-7 / REQ-10 / AC-7 / AC-10: `Yes`.

| UC ID | UC Status | Alignment | Trigger / Evidence | Spines | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-3 existing install, app updated | New | Pass | Pass (P-8; `prepareStart`) | Fail: the release build's bundle (AR-001) | Needs Correction | AR-001 |
| UC-3 new setup (REQ-10) | New | Pass | Pass | Fail: the bundle and the archive are built on different OSes (AR-001) | Needs Correction | AR-001 |
| Every start path (Restart Server, Restart AutoByteus, `restart-wsl`) | Passing through | Pass | Pass (all go through `prepareStart`) | Pass | Confirmed | — |
| A failed sync (REQ-9) | New | Pass | Pass | Pass (stage, check, mark last; logged; the start continues) | Confirmed | — |
| The Docker image (part 2 REQ-6) | Passing through | Pass | Pass (`Dockerfile.monorepo` untouched) | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `handoff-design-part3.md` | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

Pass. Feature (DEC-7). The existing owners absorb it: the WSL build owns the layer, `WslHost` owns starting Windows programs, and `WindowsServerManager.prepareStart` owns what runs before each start. One installer serves both the build and the app, so the layer has one writer. No refactor is needed.

## Data Contract Verdict

| Record / Message | Fields | Identity / Lifecycle | Walked | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `/etc/autobyteus/wsl-layer-id` (the layer's id) | Pass | Pass: written last, by the installer only | Pass | **Fail: the id is a hash of the bundle's bytes, but the archive's bundle (Linux checkout) and the app's bundle (Windows checkout) are not shown to be the same bytes** | Pass | **Fail (AR-001)** |
| `resources/wsl-layer.tar` (the app's bundle) | Pass | Pass | Pass | **Fail (AR-001)** | Pass | **Fail (AR-001)** |
| The `LAYER unchanged\|installed <id>[ restart]` line | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| The user's data, sign-ins and shared folders | Not affected | Pass: the layer touches only `/etc`, `/usr/local/bin` | Pass | N/A | Pass | — |
| The layer files on an existing install | Replaced in place | Pass | Pass: staged and checked first, renamed, mark last | Pass | Pass | — |

## Spine Inventory Verdict

| Spine | Readable | Owners | Verdict |
| --- | --- | --- | --- |
| Existing install: app start → `prepareStart` (stop if healthy) → `syncWslLayer` → `WslHost.rootWithInput` → fixed script → `install-wsl-layer.sh` → `LAYER` line → (terminate on `restart`) → hold `--start` → health → in-place server update | Pass | one per node | Pass |
| New setup: release build → `Dockerfile.wsl` runs the installer → archive with the id → import → first start → `LAYER unchanged` | Pass | one per node | Pass (the bundle's bytes: AR-001) |
| Bounded local: the installer (id → compare → stage/check → `.new` + rename → mark) | Pass | the installer | Pass |

## Boundary Encapsulation Verdict

Pass. `WslHost` stays the one place Windows programs start (`rootWithInput` beside `asRoot`). `wslLayer.ts` owns the fixed script and the reading of the `LAYER` line. `WindowsServerManager` calls only `syncWslLayer` and `host.terminate()`.

## Existing Capability / Subsystem Reuse Verdict

Pass. Searched for an existing writer of the Linux's system files: the image build (`Dockerfile.wsl`) and the root start script, which writes only under `/run` and the mount points. The design reuses the build's own steps by moving them into the installer.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| The layer's files and how they are made | `install-wsl-layer.sh` only (build and app) | one owner | Pass | — |
| The layer's id | the installer (`--id` and the mark) | one owner | Pass | — |
| The bundle's bytes | two producers: the WSL job (`ubuntu-latest`) and the Windows job (`windows-2022`) | not addressed | **Fail (AR-001)** | the id differs between the two, and the Windows copy can be unrunnable |

## Dependency Graph Verdict

The planned graph is explicit: `Pass`. New edges: `W/electron/server/windowsServerManager.ts` → `W/electron/windows/wslLayer.ts` → `W/electron/windows/wslHost.ts` (type) and `node:fs`. `electron/windows` imports nothing from `electron/server` (checked), so no cycle. There is no hidden dependency: the host comes from `this.services`, and `process.resourcesPath` is a read-only value.

| Break | Added? | Verdict |
| --- | --- | --- |
| Cycle | No | Pass |
| Back edge | No | Pass |
| Lower module depending on a higher one | No | Pass |
| Boundary bypass | No | Pass |
| Hidden dependency | No | Pass |
| Unused or missing edge | No | Pass |

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `WslHost.rootWithInput(script, input, timeout)` | root command in our distribution with stdin | Pass | Pass | Low: the same power as `command(['-d', name, '-u', 'root', '--exec', …])`, which exists today | Pass |
| `syncWslLayer(host, bundlePath)` → `{ state, id, restart }` | the layer | Pass | Pass | Low | Pass |
| `install-wsl-layer.sh <dir>` / `--id <dir>` | the layer | Pass | Pass | Low | Pass (the layer ↔ archive contract is unwritten: AR-002) |

Empty indirection check: `Pass`.

## Subsystem Allocation, Reusable Structures, Tightness, File Responsibility, Placement

Pass. `layer/` holds exactly what the installer installs, plus the installer itself. `check-listeners.mjs`, `check-sign-in.mjs` and `check-archive.sh` stay in `docker/wsl` as build checks. `wslLayer.ts` sits in `electron/windows` beside `wslArchive.ts`. Vocabulary: "layer" means one thing throughout.

## Removal / Decommission Completeness Verdict

Pass. The three `COPY` lines and the generate `RUN` are replaced by the installer. The files move rather than being copied.

## Legacy / Backward-Compatibility Verdict

Pass. There is no dual path: an old install without the mark simply takes the normal install branch.

## Change / Refactor Safety Verdict

Pass. Parts 2 and 3 are implemented together, and part 2's `Dockerfile.wsl` and `check-archive.sh` items are absorbed. The workflow file does not change (the build script keeps its context), so the signing-code rule is not triggered.

## Example Adequacy Verdict

Pass. The fixed script and the `LAYER` lines are written out.

## Design Walk Verdict

`Fail` (AR-001). My walk of the release path is the release build of the next beta:
- `build-wsl` on `ubuntu-latest` installs the layer from an LF checkout and writes id A.
- `build-windows` on `windows-2022` checks out with Git's line-ending conversion. The repository has no `.gitattributes` rule for these files, and GitHub's Windows image turns on `core.autocrlf` by default. So `build.ts` packs CRLF copies, whose id is B.
- On an existing or new install, the first start computes B ≠ A and runs `bash install-wsl-layer.sh`. Its CRLF lines fail on the first `set` line, so the sync exits non-zero. It is logged and the start continues.
- REQ-9 holds, but REQ-7 is never delivered, and REQ-10 fails: every new install logs a failed sync at every start.
- AC-10's check compares the archive with the Linux checkout, not with the app's bundle. A PC test with an app built on a Mac would pass.

The rest of the walk passes:
- **Matching layer:** one call, `unchanged`.
- **Broken file:** the check fails and nothing is replaced.
- **`wsl.conf` changed:** the distribution is terminated before the hold.
- **No bundle in a development run:** logged and skipped.
- **Every restart path:** each goes through `prepareStart`.

## Material Premise Validation

### MP-1: the Windows release job's checkout converts the layer files to CRLF

- Related requirement: REQ-7, REQ-10, AC-7, AC-10.
- Initiating basis: Operational. The release workflow's `build-windows` job (`release-desktop.yml` l.632-674) builds the app that every Windows user installs.
- Evidence:
  - the job runs on `windows-2022` with `actions/checkout@v4` and no line-ending setting;
  - `git ls-files --eol` shows no attribute on `S/docker/wsl/*`, and the repository has no `.gitattributes`;
  - GitHub's Windows image has `core.autocrlf` on by default (the Rust project disables it for this reason: [rust-lang CI script](https://rust.googlesource.com/rust/+/HEAD/src/ci/scripts/disable-git-crlf-conversion.sh)); Git for Windows' default is `true` ([GitHub: line endings](https://docs.github.com/en/get-started/git-basics/configuring-git-to-handle-line-endings?platform=windows)).
- Path: checkout (CRLF) → `build.ts` packs `resources/wsl-layer.tar` from the working tree → NSIS installer → the user's start → installer id ≠ archive id → `bash` on CRLF fails.
- Reachability: `Reachable`. One `git config --show-origin core.autocrlf` step in a build_only run would confirm the runner's setting. The fix is harmless either way.
- Consequence: the feature does not reach any user from a release build.

## Unresolved Gaps

None.

## Review Decision

Round 2 (ARCH-REV-002): `Pass`.

Round 1 (ARCH-REV-001): `Fail` (Design Impact, AR-001).

## Findings

Round 2 (ARCH-REV-002): AR-001 and AR-002 are resolved. AR-003 (Low) is open and can be fixed in passing.

### AR-003 — Low — category 1 (Behavior Basis): two lines still put the base swap before stable

- DEC-8 (the founder) moves FU-792-01's base swap after the stable release, "if ever needed". Two lines still say otherwise:
  - the design-spec's Change scope (l.124): "FU-792-01's base swap, before stable";
  - the requirements' part 3 Scope guardrail (l.49): "before stable (DEC-6)".
- `handoff-design-part3.md` l.8 has the same text. It is a handoff, so it need not change.
- Fix in writing: point both lines to DEC-8. Nothing that is built changes.

Round 1 (ARCH-REV-001):

### AR-001 — High — category 2 (Data Contract): the app's bundle is not guaranteed to be the archive's bytes

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: UC-3, REQ-7, REQ-10, AC-7, AC-10.
- Problem: the layer has two producers on two OSes, the WSL job (Linux) and the Windows job, and the id is a hash of the bytes. The design packs the app's bundle from the Windows working tree, which Git converts to CRLF (MP-1). On release builds:
  1. the installer and the scripts fail under `bash`, so no existing install is ever updated (REQ-7);
  2. the ids differ, so a new setup is not "unchanged" and logs a failed sync at every start (REQ-10);
  3. the planned checks miss it: AC-10 compares the archive with the Linux checkout, and the build test only lists the tar's entries.
- Required update (the Solution Designer chooses):
  - make the layer's bytes independent of the checkout's OS, for example a `.gitattributes` rule `autobyteus-server-ts/docker/wsl/layer/** -text` (or `text eol=lf`), or packing the tar from Git's blobs (`git archive`) instead of the working tree;
  - and add a check on the app's side that the shipped bundle equals the checkout's layer, so AC-10 covers the bundle. Use one id algorithm only, for example by refusing any `\r` in a layer file and comparing each tar entry with `git show HEAD:<path>`. Do not write the id algorithm a second time in TypeScript.
  - State in the Tests section which build the PC check (AC-7) installs: a `build-windows` artifact, not a local Mac build.
- Proportionate: one attribute line and one build check. Without them the feature does not work in any release.
- Recipient: Solution Designer.

### AR-002 — Low — category 7 (Interfaces): the layer's contract with the archive's system level is not written down

- The layer is now versioned with the app, while the system level it runs on is versioned with the archive the user imported once. That system level includes `/usr/bin/node`, `/usr/bin/setpriv`, supervisord, `base.conf`, `start-vnc.sh` and the in-image starter's `--launch-credential-from-env`.
- Today's layer runs on beta.2's and beta.3's system level (`git diff v1.5.17-beta.2 HEAD -- S/docker/wsl S/docker/starter` is empty). The rule that keeps it so appears only as this ticket's escalation trigger.
- A later change that relies on a newer package or starter flag would pass `bash -n` and the generate check, install, and then fail every existing install's start.
- Fix in writing: state the invariant in "The layer" and as a header comment of `install-wsl-layer.sh`: layer files use only what every released archive has. A change that needs more goes through FU-792-01's base swap.

## Review Scorecard

Round 2 (ARCH-REV-002):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-003 (Low) |
| 2 | Data Contract And Persisted Data | 10 | — (AR-001 resolved: one byte form on every OS, checked on the released artifacts) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — (AR-002 resolved) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (the release walk now ends in `LAYER installed` / `unchanged`) |

Overall: 9.95 / 10. Every category is at or above 9.5.

Round 1 (ARCH-REV-001):

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 7 | AR-001 (High) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (the bundle's two producers are AR-001's cause, scored once) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 9.5 | AR-002 (Low) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (the walk's failure is AR-001, scored once) |

Overall: 9.7 / 10. Category 2 is below 9.5.

## Classification

Round 2: none (`Pass`).

Round 1: `Design Impact` (AR-001; AR-002 Low).

## Recommended Recipient

Round 2: `/implementation_engineer` (Pass), then the informational notice to the Solution Designer.

Round 1: Solution Designer.

## Residual Risks

- A failure after the first rename (for example the Linux disk full) leaves a mix of old and new files for that one start. The next start reinstalls, because the mark is missing. This is accepted under REQ-9; implementation note 1 narrows the window.
- When the sync times out (120 s), `wsl.exe` ends but the Linux-side installer can still be running while the hold starts. Each rename is atomic. See implementation note 2.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002, SR-004 at `0b32cacd13`). AR-001 and AR-002 are resolved. AR-003 (Low) can be fixed in passing.
- Material-Premise Gate: `Pass`.
- Score: overall 9.95 / 10. Category 1 = 9.5 (AR-003); every other category 10.
- Implementation notes (not findings):
  1. **`.gitattributes` lands in the same commit as the move into `layer/`.** Check `git ls-files --eol autobyteus-server-ts/docker/wsl/layer` and expect `attr/text eol=lf` on every file.
  2. **The build check in `build.ts`:** read each file as bytes. Under `CI`, compare with `git show HEAD:<path>` using `execFile` (no shell). Fail with the file's name.
  3. **The installer's `.new` files:** remove stale ones and a leftover `.layer-staging` at the start. Let `cmp` on `/etc/wsl.conf` decide `restart` before the rename.
  4. **`syncWslLayer`:** on abort or timeout, reject and let `prepareStart` stop. A timed-out installer may still be running in the Linux; each rename is atomic, and the next start reinstalls if the mark is missing.
  5. **API/E2E (AC-10):** extract `wsl-layer.tar` from the `build-windows` installer's resources and run `install-wsl-layer.sh --id` on Linux.

## Round 1 Result (ARCH-REV-001, superseded)

- Review Decision: `Fail` (ARCH-REV-001, SR-003 at `438785a84f`), `Design Impact`.
- Material-Premise Gate: `Pass` (MP-1 Reachable).
- Score: overall 9.7 / 10. Category 2 = 7 (AR-001); category 7 = 9.5 (AR-002); every other category 10.
- Implementation notes for after the fix (not findings):
  1. **The installer:**
     - write every `<target>.new` first, then rename them, with `/etc/wsl.conf` last before the mark, so a failure never leaves a replaced `wsl.conf` unnoticed by `restart`;
     - remove a leftover `.layer-staging` and stale `.new` files at the start;
     - use absolute paths (`/usr/bin/node`, as `autobyteus-wsl-start` does), since `wsl.exe --exec` gives a minimal `PATH`;
     - find `start-vnc.sh` as today's `RUN` does.
  2. **`syncWslLayer`:** pass the start's abort signal, and have `prepareStart` call `signal.throwIfAborted()` after the sync. Log a timeout as a failed sync.
  3. **The development skip:** decide it by `app.isPackaged`, not by the tar's absence. A packaged app without the tar logs a failed sync, like any other failure.
  4. **`check-archive.sh`:** `desktop-programs.mjs` moves to `/archive-check/layer/desktop-programs.mjs`. `build-wsl-archive.sh` keeps `S/docker/wsl` as its build context, so the `source=layer` bind works.
