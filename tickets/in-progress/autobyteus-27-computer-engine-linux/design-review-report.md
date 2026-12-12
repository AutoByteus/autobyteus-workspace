# Design Review Report — autobyteus-27 Computer Engine on Linux hosts

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-004 basis, approved for linux-x64; DEC-006 open)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-006)
- Reviewed Design Spec: `design-spec.md` at branch `design/autobyteus-27-computer-engine-linux` @ `113fd2e16f` (SR-006)
- Supplemental Task Artifacts Reviewed: `evidence/P-2/readonly-probes.md` (cited), `evidence/P-2b/summary.md`, `evidence/P-2c/summary.md`, `folder-sharing-handoff-to-mac.md`, `phase1-recommendation.md` §3a (the `QEMU_STEP` source), `probes/p2b/engine-part-linux.mjs`
- Relevant Solution Revision IDs: SR-004, SR-005, SR-006
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: Solution Designer handoff (SR-005), then the SR-006 revision received during the round. This round reviews SR-006.
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: `1`
- Current-State Evidence Basis:
  - package `AutoByteus/autobyteus-extensions` `computer-engine/` @ `ac4ed3d` (read-only clone `/tmp/ab27-ro/ext`);
  - core at `origin/personal` `a8d348cd22` (the ticket worktree): `computer-engine-role.ts`, `extension-manager.ts`, `server-part-host.ts`, `computer-images.ts`, the live suites and `test-engine-host.mjs`;
  - a registry query for the computer images' platforms (below).

## Routing Classification Review

- Task size: `Medium`.
- Architectural risk: `High`.
- Classification rationale reviewed: the change touches one package module, its description and tests, plus core's live-suite gates and docs; no core source changes. Risk is High because the change adds a platform to the isolation boundary (on Linux, QEMU 9p enforces read-only on the host instead of vz), adds a host check that decides whether the engine may run, shares a module and text with 808, and adds a `platforms` value to a signed catalog.
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: none. User approval of the design is `Not required`, not `Pending`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Approved requirements and intended behavior: computers on Linux x86_64 hosts that are not in a container, as on the Mac:
  - Install refuses, before any download, when KVM, QEMU or the `ssh` client is missing, and names one administrator command (REQ-002);
  - the same check runs at start and in status (REQ-003);
  - isolation is not weaker than on the Mac (REQ-004);
  - 808's folder behavior works unchanged on Linux (REQ-005).
- Existing behavior confirmed in the code:
  - the package is darwin-only: `PLATFORM` `index.mjs:55`, `PINS` `:31-52`, `vmYaml` literals `:166-193`, `UNIX_PATH_MAX` `:64`, the refusal `:441`;
  - the part is one leaf module with Node built-ins only;
  - `ctx.platform` is set once for every server-part call (`server-part-host.ts:137`);
  - a thrown `start` error becomes `COMPUTER_START_FAILED` "The Computer Engine could not start: <message>" (`computer-engine-role.ts:23,113`);
  - `status.ready` only feeds the card (`extension-manager.ts:357`). `enabledProvider` ignores it (`:229-237`), so `status` returning `ready: false` with the step does not change the refusal path of UC-003.
- Scope guardrail confirmed: in scope are the package's Linux build, the host check, 9p, the texts, the live gates and the docs. Out of scope: `computer-folders.ts`, C-2's folder change, the folder rule and bind translation (all 808), Windows, arm64 (until DEC-006), and the project documents.
- Approved change, preserved behavior and outside scope: understood. The preserved behavior is UC-006 and every macOS behavior of 770. The only Mac-visible changes are listed in the Mac delta list, and the Mac reruns its checks before the merge.
- Every prospective blocking `Design Impact` finding traces to approved IDs: `Yes` (AR27-001 → REQ-002, AC-006, UC-002).
- Remaining material ambiguity: none in the requirements. 808's C-2 is planned, not final, and the design gates on it explicitly (status, escalation trigger, change sequence step 1).
- Use cases missing from the design: none.
  - Checked the side paths: Update re-runs `install` with its check; Remove; the lifecycle stop; status while the VM is stopped or running.
  - Checked one supported path the design does not mention: the computer images on an x86_64 VM. Both images are multi-arch:
    - the plain image `autobyteus/chrome-vnc@sha256:665ba198…` is an OCI index with `linux/amd64` and `linux/arm64` (registry query, 2026-12-12);
    - `autobyteus/autobyteus-server:latest` is an index with amd64 and arm64.
  - So UC-003 holds on linux-x64. This is not a finding.
- Statements about existing code, opened at their cited lines: all held. That covers the `index.mjs` lines, `extension-description.ts:133`, the live-suite gates (`computer-engine-live:103-104, :336, :477`) and `test-engine-host.mjs` (it passes `platform: ${process.platform}-${process.arch}`).

| UC ID | UC Status | Alignment With Intent | Trigger / Current-State Evidence | Spines; Outcome / Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass (`index.mjs:440-459`) | Pass (DS-001, DS-004) | Confirmed | — |
| UC-002 | New | Pass | Pass (P-2b log 01) | Fail: two refusal outcomes of REQ-002 have no designed step text (AR27-001) | Needs Correction | AR27-001 |
| UC-003 | New | Pass | Pass (`computer-engine-role.ts:105-113`; images are multi-arch) | Pass (DS-002, DS-004) | Confirmed | — |
| UC-004 | New (808's rule; the VM side here) | Pass | Pass (P-2b run 2; SR-006 planned C-2) | Pass: core's `vmPathOf` owns the place, and the package reads `mountPoint` through `mountPointOf` | Confirmed (gated on 808) | — |
| UC-005 | New | Pass | Pass (`index.mjs:309-330, 473-518`; P-2b) | Pass (DS-003, unchanged) | Confirmed | — |
| UC-006 | Passing through | Pass | Pass (770 C-3, `computer-engine-role.ts:33-47`) | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose / Scope Clear | Linked | Internally Complete | Consistent | Status / Approval Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/P-2b/summary.md` | Pass | Pass | Pass | Pass | Pass | — |
| `evidence/P-2c/summary.md` | Pass | Pass | Pass | Pass (DEC-009) | Pass | — |
| `folder-sharing-handoff-to-mac.md` | Pass | Pass | Pass | Pass (superseded in part by SR-006's core-owned `mountPoint`; the design is consistent with SR-006) | Pass | — |
| `phase1-recommendation.md` §3a (`QEMU_STEP`) | Pass | Pass | Fail: QEMU packages only; no `ssh` package and no too-old-QEMU text (AR27-001) | Pass | Pass | AR27-001 |
| `probes/p2b/engine-part-linux.mjs` | Pass (a draft, "not code to copy") | Pass | N/A | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec § Task Design Health | — |
| Root cause explicit and evidence-backed | Pass | platform facts scattered (`index.mjs:31-64, 166-193, 441`) | — |
| Refactor decision explicit | Pass | local: `BUILDS` + `buildFor`, done first as a pure refactor (sequence step 2) | — |
| Supported by the design sections | Pass | build table, ownership map, tests 1–7 | — |

## Data Contract Verdict

| Record / Message | Field Meaning / Writer / Reader | Identities / Lifecycle | Flows Walked With Examples | Checked Against Real Data / Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-2 `start {hostFolders}` (808 adds `mountPoint`; this ticket only reads it) | Pass: core's `vmPathOf` writes it; the package's `vmYaml` reads it through `mountPointOf` | Pass | Pass (P-2b run 2 with the `/host<path>` layout) | Pass (P-2b, P-2c) | Pass: no recomputation in the package (SR-006) | Pass |
| stamp `engine.json {pins}` | Pass: four names; on Linux `engine` = `cli` SHA. `samePins` (`index.mjs:233`) reads it unchanged | Pass | Pass | Pass: the Mac stamp is unchanged because the darwin pins are unchanged | Pass | Pass |
| `extension.json` `platforms` (a value added) | Pass: core's refusal rule reads it; the test ties it to the `BUILDS` keys | Pass | Pass (UC-006) | Pass (`scripts/lib/extension-package.mjs:18`) | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| stamp, `ctx.dir`, `ctx.shortDir` | Not Affected | Pass: same names and pins on darwin; Linux installs are new | Pass | N/A | Pass | A kept Mac VM keeps its stamp; `isSetUp` stays true. |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node, Call Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary (UC-001, UC-002) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary (UC-003, UC-004) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary (UC-005) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Bounded local (`hostCheck`) | Pass | Pass | N/A | Pass | Pass | Pass | Pass: DS-001 `install`, DS-002 `start`, `status` | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| the part (default export: `install`, `status`, `stop`, `actions`) | Pass | Pass (`BUILDS`, `hostCheck`, the probe, `vmYaml`) | Pass: core never reads `BUILDS` or checks KVM itself | Pass | The test exports (`BUILDS`, `TEXT`, `QEMU_STEP`, the factory) follow today's pattern (`PINS`, `TEXT`). |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| platform of this computer | Pass | Pass (`ctx.platform`) | N/A | Pass | — |
| program runner for `qemu --version` | Pass | Pass (`run`, `index.mjs:128`) | N/A | Pass | — |
| host check | Pass | Pass | Pass | Pass | I searched `kvm`, `qemu`, `os-release` and `prerequisite` in core and the extensions repo. Nothing in either checks host prerequisites today. |
| folder's place in the VM | Pass | Pass (core `vmPathOf`, 808) | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code | Problem |
| --- | --- | --- | --- | --- |
| platform list | `extension.json` `platforms`; `BUILDS` keys | One owner (the description), test asserts equality | Pass: the reason for not reading `extension.json` at runtime holds (frozen contract data, one-module part) | — |
| folder's place in the VM | core `vmPathOf` (808); package `mountPointOf` (reads) | One owner: core | Pass: SR-006 removes the second computation the SR-005 form implied. Core uses the same place for the bind source. | — |
| step text | `hostCheck`; card | One owner: `hostCheck` | Pass: the card shows `failureMessage` as is (`extension-manager.ts:335-336`) | — |
| KVM readiness at boot | `hostCheck`; Lima (silent TCG fallback) | One owner: `hostCheck`, before every boot | Pass | — |
| tool lookup path | `hostCheck` (`TOOL_PATH`); `limactl` env (`index.mjs:259`) | (implicit) one constant `TOOL_PATH` | Pass: both read the same constant, so the check and Lima find the same programs | — |

## Dependency Graph Verdict

**Module graph of the current code.** Built with the TypeScript parser (`ts.createSourceFile`, imports, exports and dynamic `import()`), over the package @ `ac4ed3d` and core @ `a8d348cd22`, for every file in the change inventory:

- `computer-engine/server/index.mjs` imports Node built-ins only, so it is a leaf;
- `tests/computer-engine.test.mjs` → `index.mjs`, `scripts/lib/extension-package.mjs` and, dynamically, `scripts/pack.mjs` and `scripts/lib/tar-gz.mjs`;
- `test-engine-host.mjs` loads `<package>/server/index.mjs` through a computed `import()`. This is the plugin-host shape: it loads the part as a node would.
- the seven live suites import `./helpers/test-engine.js` and their existing harnesses.

No module pair imports each other in the area. The design adds no edge.

The planned graph is explicit: `Pass`.
- Inside the part there are no imports, and the call direction is stated.
- The forbidden calls are named: `hostCheck` → `limactl`, and any read of `process.platform`.
- Core adds no edge.
- Collaborators come in through `createComputerEngine({ builds, env, host })`, the existing pattern. No process-wide lookup is added.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | leaf part; no new edges | — | Pass |
| Back edge against a spine | No | — | — | Pass |
| Lower module on higher | No | — | — | Pass |
| Boundary bypass | No | core reaches the part only through C-2 actions | — | Pass |
| Hidden dependency | No | the host probe is passed in, with the real host as the default | — | Pass |
| Unused or missing edge | No | — | — | Pass |

Import claims ("one module, Node built-ins only"; "live suites import `helpers/test-engine.ts` as today"), checked with the parser: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `buildFor(platform)` | build | Pass | Pass (`<os>-<cpu>`) | Low | Pass |
| `hostCheck(host)` | host prerequisites | Pass | Pass | Low | Pass |
| host probe `{ openKvm, findProgram, qemuVersion, osRelease }` | host facts | Pass | Pass | Low | Pass |
| `mountPointOf(folder)` (808's) | a folder's VM place, read from C-2 | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. The host probe sits at a real I/O boundary, with two implementations (the real host and a scripted one).

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear | Decision Sound | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| extensions `computer-engine/` | Pass | Pass (extend) | Pass | Pass | — |
| core `tests/e2e/computers/`, docs | Pass | Pass | Pass | Pass | AR27-002 is about how the inventory is written, not the allocation. |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated | Shared File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| build (`BUILDS` row) | Pass | Pass (in the one module) | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field | Redundant Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| build `{ pins, vm, socketLimit, hostCheck }` | Pass | Pass | Pass | Pass: optional `ninePCache` and `legacyBIOS` are real per-build facts, not OS flags read by branches | Pass | — |

- Derived consumers: `Pass`. `platforms` feeds the catalog entry and core's refusal rule, and the description feeds the card in both languages.
- Vocabulary: `Pass` (build, host check, step).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computer-engine/server/index.mjs` | Pass (one module by contract §4) | Pass | N/A | Pass | — |
| `computer-engine/extension.json` | Pass | Pass | N/A | Pass | — |
| `tests/computer-engine.test.mjs` | Pass | Pass | N/A | Pass | — |
| core live suites and `test-engine-host.mjs` | Pass | Pass | N/A | Pass, with AR27-002 (Low) | The CEL-03 macOS-specific probes and the R-F folder location are not inventoried precisely. |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Folder Matches Boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| all inventory paths | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `PLATFORM`, `PINS`, `UNIX_PATH_MAX`, `vmYaml` literals | Pass | Pass (`BUILDS`, `buildFor`, `socketLimit`) | Pass | Pass | The only importer of `PINS` and `UNIX_PATH_MAX` is `tests/computer-engine.test.mjs:14` (parser). The design moves it to `BUILDS`. |
| "No administrator password." for every platform | Pass | Pass (the two-OS sentence) | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Kept | Clean Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| package exports | No | Pass (rejection log) | Pass | — |

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| 808 first → pure refactor → Linux row → core gates/docs → Phase 2 → Mac rerun → release on the founder's word | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| build table, step text | Yes | Pass | Pass | Pass | The step example covers QEMU and KVM only (see AR27-001). |

## Design Walk Verdict

`Fail`, for AR27-001. My own walk of UC-002 through DS-004, following REQ-002's list of checked items:

| Item missing on the host | Step the design gives |
| --- | --- |
| `/dev/kvm` absent | the firmware text |
| `/dev/kvm` not openable | `usermod -aG kvm` |
| QEMU or `qemu-img` missing | the `QEMU_STEP` line per family |
| the `ssh` client missing | none; the design checks it (DS-004; test 3 "no `ssh`") but names no package or command for any family |
| `qemu-system-x86_64` older than 6.2 | none; the design checks it (test 3 "QEMU 6.1 (too old)") but names no text, and no package command fixes it on that distribution release |

The rule for joining these into one line is designed only for QEMU together with KVM.

The other walks pass:
- UC-001, UC-003, UC-004 (gated on 808), UC-005 and UC-006;
- status while stopped or running;
- Update through `install`.

The change inventory covers the area, with AR27-002 (Low) noted.

## Material Premise Validation (Only When Needed)

None. AR27-001 rests on REQ-002 itself: the `ssh` client and QEMU ≥ 6.2 are among the items it lists as checked. No assumed scenario was needed.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| 808's C-2 folder change (planned, not final) | UC-004 | The design already gates on it: if more than the `mountPointOf` call changes, the design comes back here | Tracked by the design; not a finding |
| DEC-006 (linux-arm64) | AC-008 | The arm64 row is a design revision when the founder decides | Open with the founder; not a finding |

## Review Decision

`Fail`. One open `Medium` finding (AR27-001) in category 11. Every other category is at `9.5` or above.

## Findings

### AR27-001 — The host check's step is not designed for a missing `ssh` client or a QEMU older than 6.2

- Type: Design Impact.
- Severity: `Medium`. It lowers category 11 (`Design Walk`): a rule a use case needs is left for implementation to decide.
- Protects: REQ-002, AC-006, UC-002 (and UC-003 through REQ-003, since the same check runs at start and in status).
- Scope status: Within Approved Scope. The requirements defer "the check's text per distribution" to the design.
- Changes approved behavior: No. It completes the behavior REQ-002 already requires.
- Affected behavior: Install's refusal before any download, the start refusal and the status message, each of which must name "the exact step … one line combining what is missing".
- Problem:
  - `hostCheck` checks `ssh` and the QEMU version (DS-004; tests 3 "no `ssh`" and "QEMU 6.1 (too old)"). For those outcomes, the design and its source table (`phase1-recommendation.md` §3a) give no step:
    - no `ssh` package per family (for example Debian/Ubuntu `openssh-client`, Fedora `openssh-clients`, Arch `openssh`);
    - no rule for adding the `ssh` package to the family's one install command;
    - no generic line for "other" that mentions `ssh`;
    - no text for a QEMU that is present but too old. There, no package command of that release helps, so the step is something else, and the text needs the version found and the 6.2 minimum.
  - The draft probe's `install openssh-client` (`probes/p2b/engine-part-linux.mjs:80`) is Debian-only and not a command.
  - Implementation would have to invent user-facing refusal texts and the joining rule, and the package tests in test 3 would assert texts the design never set.
- Evidence: `design-spec.md` DS-004 (line 139), the test list (line 321), the step example (line 363); `phase1-recommendation.md` §3a table; `requirements-doc.md` REQ-002.
- Required update: extend the step table that `hostCheck` owns (`QEMU_STEP` or a renamed `STEPS`):
  - for each family (debian, fedora, arch, other), the package that adds `ssh` and how it joins the same install command;
  - the too-old-QEMU text, naming the found and minimum versions and what the user does;
  - the joining rule for every combination that REQ-002's one line covers. That includes too-old QEMU with denied KVM, and `ssh` with QEMU.

  Add these to the step example and to test 3's expected texts.
- Why proportionate: a few table rows and one text. Both are refusal outcomes the approved requirement names, and the design itself already checks for them.
- Recommended recipient: Solution Designer.

### AR27-002 — The core live-suite rows of the change inventory leave the macOS-specific CEL-03 probes and the Linux R-F folder location unclear

- Type: Design Impact (how the design is written).
- Severity: `Low`. It lowers category 9 (`Owner-To-File Mapping`).
- Protects: AC-002, AC-003, AC-007 (their verification on Linux).
- Scope status: Within Approved Scope. Changes approved behavior: No.
- Problem: in `computer-engine-live.e2e.test.ts`, the inventory names only the gate lines and the R-F folder.
  - Other macOS-specific lines are not covered:
    - CEL-03's in-VM and in-container probes `ls /Users /Volumes /private` (`:594`);
    - the expected VM mounts `/Users`, `/Volumes`, `/private` (`:624-626`);
    - the gate's header text (`:49-55`: "on macOS", "PINS", "a clone under /private/tmp", 65 bytes);
    - `test-engine-host.mjs`'s usage line `--share-ro /Users …`.
  - 808 will rewrite some of these for the new layout. The design does not say which lines 808 rewrites and which Linux branch this ticket adds.
  - The R-F folder is described as "a test folder under `/home/ryan-ai/hdd_drive/ab27/…`-style test root". This reads as a machine-specific path in a checked-in test, where the intent seems to be the suite's own folder under its data root.
- Required update: name these lines with their change, split into 808's part and this ticket's Linux part. State that the Linux R-F folder is created by the suite under its own test root (on another file system per AC-007 where available), not at a fixed personal path.
- Why proportionate: wording in two inventory rows; nothing that is built changes.
- Recommended recipient: Solution Designer. It can be fixed with AR27-001.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 9.5 | AR27-002 (Low) |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 8 | AR27-001 (Medium) |

Overall: 9.8 / 10 (summary only). The pass bar is not met in category 11.

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- **Status time budget.** Core gives `status()` 5 s (`server-part-host.ts:9`). `vmState` may use up to 4 s (`LIMITS.list`) before `hostCheck` spawns `qemu --version`. Suggestion: give the probe's run a short explicit bound (for example 1 s) so a stopped VM's status stays inside core's budget.
- **Mac delta 2.** Unpacking only the member `docker/docker` assumes the Mac CLI archive has that member path. Check it with `tar -tzf` on the pinned Mac file during implementation; the Mac rerun confirms it.
- **`mountPointOf` "checks" the value core sent (808).** Its check should validate shape only (for example an absolute path). It should not re-encode the `/host` rule, which would give the rule a second owner. This is for 808's review; it is not this ticket's to decide.
- **QEMU lookup only on `TOOL_PATH`.** This matches Lima's PATH (`index.mjs:259`), so the check and Lima agree. A QEMU installed only under `/usr/local/bin` is refused, and the refusal names the distribution's package command. Consider a wording that also fits this case when settling AR27-001.
- **linux-arm64 (DEC-006).** Adding the row brings a UEFI firmware-file check and the aarch64 step lines (`qemu-efi-aarch64` / `edk2-aarch64`). If the founder chooses A, route that row back through review.
- **Computer images.** Linux x86_64 needs amd64 images. Both are published multi-arch today (verified). A release that published only arm64 would break UC-003 on Linux; the release workflow is not in this ticket.

## Latest Authoritative Result

- Review Decision: `Fail`.
- Material-Premise Gate: `Pass` (no premise needed).
- Score: overall 9.8 / 10. Below 10: category 11 `Design Walk` 8 (AR27-001); category 9 `Owner-To-File Mapping` 9.5 (AR27-002).
- Notes:
  - The structure is sound:
    - one build table per platform;
    - one `hostCheck` owner before every boot;
    - core owns the folder's place in the VM (SR-006);
    - a leaf module with no new edges.
  - The fix is limited to the step table and the inventory wording.
