# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md) (SR-001, `Approved`)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md) (SR-002, commit `bdc4045512`)
- Supplemental Task Artifacts Reviewed: `evidence/` (five scripts), [follow-ups.md](follow-ups.md), [handoff.md](handoff.md)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: handoff of SR-002 by the Solution Designer
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree at `bdc4045512` (base `e34ade4fb5`, equal to `origin/personal` on 2026-12-30); GitHub Actions run 52696400984 (v1.5.22-beta.9); a container run of my own (below)

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: yes. It changes which nodes accept a release, and the release workflow
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Result In Short

**`Fail`, one blocking finding (AR-001).** The main decision is right: the server needs level 3, and the two levels must be separate numbers. The release check can't run as designed for arm64, because the package job runs both architectures on an x64 machine. As written, every release would stop there. The fix is small.

### Does anything in the current server need level 4? No.

| Evidence | Result |
| --- | --- |
| Difference between level 3 and 4 (`git diff v1.5.17 HEAD -- Dockerfile.monorepo system-level.json`) | Only the source of the Grok CLI. Same base image digests, same `apt` line |
| Rest of the image since 1.5.17 (entrypoint, supervisor conf, starter, everything after the marker) | No change |
| Server code that depends on Grok 2.x | Asks the running program, not the image: `grokChannelOf` in `grok-agent-runtime-strategy.ts:25`, the version in `grok-build-running-turn-messages.ts:28`. The minimum is 1.0.48 (`grok-build-capability.ts:12`); level 3 images have 1.0.112 |
| **My own run:** the published 1.5.22-beta.9 arm64 package, needing 3, on the unchanged **1.5.16** image (`sha256:f4b4ddb9…`), the first stable level 3 release and older than the 1.5.17 the package tested | Healthy after 12 s. A minute later the same server process still ran; `codex`, `claude`, `agy` and `grok` answered through the node's own launchers. `dsh` said that it is not installed yet: that image has none, and the server installs it itself |

The container, its volumes and the image I pulled were removed; the user's node was not touched.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes, SR-001 with DEC-001 to DEC-005
- Relevant existing behavior and evidence confirmed: yes, except the runner statement (AR-001)
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code, opened at their lines:
  - true: `describe-server-package.mjs:83`, `system-facts.mjs:18`, `package-verifier.mjs:70`, `check-system-level.mjs`, `Dockerfile.monorepo:66-69` and `:173`, `windowsServerManager.ts:149-190`, `WindowsSetup.vue:16` and `details`, the consumers of `system-level.json`, the levels of all tags with a Windows archive;
  - **false:** "on a runner of that architecture" (investigation notes, last row of the facts table) and "on a machine of its architecture" (design, below the spines): AR-001;
  - inexact: "the oldest supported image" (AR-003).

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger / Contract And Current-State Evidence | Has Its Spines; Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | - |
| UC-002 | Changed | Pass | Pass: `open`, `usableActive`, `reconcileCommand` walked | Pass (DS-001) | Confirmed | - |
| UC-003 | Changed | Pass | Pass: both places the code comes from exist (`requestUpdate`, `update.code`) | Pass (DS-002) | Confirmed | - |
| UC-004 | Changed | Pass | Pass, also on 1.5.16 (my run) | Pass (DS-001) | Confirmed | - |
| UC-005 | Changed | Pass | Pass | **Fail** for arm64 (DS-003, AR-001) | Confirmed as behavior; the path needs correction | AR-001 |
| UC-006 | Passing through | Pass | Pass: package 3 on image 4 fits | Pass | Confirmed | - |
| UC-007 | Passing through | Pass | Pass | Pass (DS-002) | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Internally Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/check-oldest-node-prototype.sh`, `real-update-on-level-3-linux.sh` | Pass | Pass | Pass (scripts; their results are in P-02 and P-04) | Pass | Pass | - |
| `evidence/expose.sh`, `carry.sh`, `linux-name-switch.ps1` | Pass | Pass | Pass | Pass | Pass, FU-001 only | - |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Bug fix, design issue found | - |
| Root-cause classification is explicit and evidence-backed | Pass | One field with two meanings; `Dockerfile.monorepo:66-69` writes both from it | - |
| Refactor decision is explicit | Pass | The split, nothing more | - |
| Refactor decision is supported | Pass | Existing owners stay | - |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader? | Identities And Lifecycle? | Flows Walked, With Examples? | Checked Against Real Dependencies? | Layers Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `system-level.json` | Pass | Pass: invariants stated; the hash inputs don't change | Pass: four cases | Pass: P-02, P-04, my run | Pass | Pass (AR-003, `Low`: one sentence about `checkedOn`) |
| `server-package.json` and description (C3) | Pass | Pass | Pass | Pass: installed starters read it | Pass; DESIGN.md rule 9 kept: same name and meaning | Pass |
| `UpdateFailure.code?` | Pass | Pass | Pass | Pass: C1 already carries `refused` and `update.code` | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Approved Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Starter state, node data | `Not Affected` | Pass | Pass | N/A | Pass | The releases' own migrations run as in every update, with the starter's copy and rollback |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative? | Facade Vs Owner? | Naming? | One Owner, Call Order? | Off-Spine Off Main Line? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass as a spine; it can't be carried out for arm64, scored once under Design Walk (AR-001) |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Starter | Pass | Pass | Pass | Pass | The check asks `cli.mjs status` (C2) and reads the image's level file, not the starter's modules |
| Electron main and window | Pass | Pass | Pass | Pass | Main gives the code, the window the words |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Area Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run a package on an older image | Pass | Pass | Pass | Pass | Searched `scripts`, `docker`, workflows for "health", "status", "docker run". `self-check.mjs` runs inside a node; `wsl/check-archive.sh` tests the archive's Linux; `server_docker_cli_smoke.py` says it is no server start test. None does this |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Needed level | `system-level.json`; copy in `server-package.json`, compared in step 1 of the check | One owner | Pass | - |
| "Does it fit" | `system-facts.mjs:12-22`; the check asks that starter | One owner | Pass | - |
| Lowest level of a Windows installation | Constant in `check-system-level.mjs` | One owner | Pass | - |
| Text for a refused update | `package-verifier.mjs:70` (Docker), `WindowsSetup.vue` (Windows) | Separate | Pass | A new launcher command changes only the first |

## Dependency Graph Verdict

Module graph: the change adds no import edge between modules. The scripts in `scripts/server-package/` import only Node built-ins, and the design keeps that; `WindowsSetup.vue`, `serverStore.ts`, `serverStatusManager.ts` and `windowsServerManager.ts` already have the edges they need. So no graph of the whole repository was built.

The planned graph is explicit: `Pass`. The rows are run-time reads and one workflow call, each used by DS-003, with one forbidden shortcut.

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | No new import | - | Pass |
| An edge pointing back against a spine | No | - | - | Pass |
| A lower-level module depending on a feature | No | - | - | Pass |
| A boundary bypass | No | C2 command only | - | Pass |
| A hidden dependency | No | A missing `serverPackage` fails, no fallback | - | Pass |
| An unused or missing edge | No | - | - | Pass |

Claims about imports: `N/A`

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `check-package-on-needed-level.mjs --package-dir [--system-level]` | Pass | Pass | Pass | Low | Pass |
| `UpdateFailure.code?` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`, no port, adapter or wrapper is added.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Allocation Clear? | Decision Sound? | Right Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server package release scripts | Pass | Pass | Pass | Pass | - |
| Windows app, server start | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

`N/A`: no repeated structure is added.

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | No Redundancy? | No Overlap? | Core / Variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `system-level.json` | Pass | Pass | Pass | N/A | Pass | This is what the change repairs |

Derived consumers listed with a decision for each: `Pass`. Vocabulary (provided level, needed level; GLOSSARY is updated): `Pass`.

## File Responsibility Mapping Verdict

| File | Singular? | Right Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The two check scripts | Pass | Pass | N/A | Pass | One needs no Docker, the other does |
| Other files of the inventory | Pass | Pass | N/A | Pass | One section of the README is missing: AR-002 |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Right Folder? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `scripts/server-package/check-package-on-needed-level.mjs` | Pass | Pass | Low | Pass | Already in the job's sparse checkout |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `describe-server-package.mjs` reading `level` | Pass | Pass | Pass | Pass | - |
| README text about recreating for level 4 | Pass | Pass | Pass | Pass | It is at `docker/README.md:537-539`, under "Manual Build (Advanced)" |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path? | Clean Cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Fallback to `level` | No | Pass | Pass | Rejected with a good reason |
| Published level 4 packages | No | Pass | Pass | - |

## Change / Refactor Safety Verdict

| Area | Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Five steps, with the build-only run (DESIGN.md rule 12) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present? | Bad Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `system-level.json`, the four level cases | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Fail`, UC-005 for arm64 (AR-001). My walks:

- **UC-001, UC-004:** `afterHealth` -> request -> `checkFit` with 3 <= 3 -> download -> self-check -> switch -> confirm. Pass.
- **UC-002:** the npm Grok folder has no `grok/<version>/grok`, so `open` points the launcher at the image's copy at once; `reconcileCommand` records it; the update then installs from xAI. Pass.
- **UC-003:** refused at once: `response.code`; refused later: `status.update.code`; text and details from one value; Continue unchanged. The other refusal with a Docker command, `NO_PACKAGES_VOLUME`, can't occur on Windows: `autobyteus-wsl-start:190` always makes that folder its own mount. Pass.
- **UC-005:** system part changed, needed level 4, level missing, wrong `checkedOn`, a server that ends again and again: pass. Package job, x64: pass. **Package job, arm64: fails.**
- **UC-006, UC-007:** pass.

## Material Premise Validation

### MP-001: a new container of an arm64 image does not start in today's package job

- Related requirement: REQ-007, AC-008
- Use case: UC-005
- Initiating basis kind: `Operational`
- Trigger: every release tag, and every build-only run
- Support evidence: `.github/workflows/release-server-docker.yml:468` has `runs-on: ubuntu-latest` for both legs, and the job's matrix has no `runner`. GitHub's record of run 52696400984 shows "Publish Server Package (linux/arm64)" on `ubuntu-latest`, "Build Server Image (linux/arm64)" on `ubuntu-24.04-arm`
- Forward path: tag -> images -> package job, arm64 leg on x64 -> `docker create` and `docker cp` work, because nothing runs -> the new step runs a container
- Consequence: the multi-arch `checkedOn` gives an x64 image, which refuses the arm64 package; its arm64 image doesn't start without emulation. The step fails, the arm64 package isn't published, and "Wait for the server packages" stops the Desktop Release
- Reachability: `Reachable`
- Response: AR-001

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-001: the release check can't run for arm64 where the design puts it

- Type: `Design Impact`. Severity: `High`. Category 11, Design Walk
- Protects: REQ-007, AC-008, UC-005, and the preserved release path
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- **Problem:** the design puts the check in the package job because "this job already has the exact package on a machine of its architecture". It doesn't: both legs run on `ubuntu-latest`, which is x64. Until now that didn't matter, because the job only copies files out of the image. As written, the arm64 leg fails in every release, and no desktop gets that release.
- Evidence: MP-001. The change inventory lists only "One step in the package job". Emulation is no way out: `test_no_tag_emulation_or_layer_cache` (`test_server_package_release.py`) forbids `setup-qemu-action` in this workflow.
- **Required update:**
  1. Correct the statement in the investigation notes and the design.
  2. Decide the runner. The smallest way: give this job's matrix the `runner` values of the `build` job (`ubuntu-latest`, `ubuntu-24.04-arm`) and `runs-on: ${{ matrix.runner }}`.
  3. Put it in the change inventory, with `PackageJobTest.test_job_runs_for_the_default_variant_only_and_alone_may_write_contents`, which compares the matrix lines word for word, and an assertion that the arm64 leg runs on arm64.
- Proportionate: two workflow lines and one test, for a check that otherwise blocks every release.
- Recommended recipient: Solution Designer

### AR-002: one README section is missing from the document list

- Type: `Design Impact`, not blocking. Severity: `Low`. Category 9, Owner-To-File Mapping
- Protects: REQ-008, AC-009. Scope: `Within Approved Scope`. Changes approved behavior: `No`
- **Problem:** the inventory names the README section "Server Package, Starter And System Level". "GitHub Release Automation" (`docker/README.md:714-747`) lists the package job's steps and what a build-only run proves, and would leave out the new check.
- **Required update:** name that section in the README row, and in RELEASE.md one sentence on what to do when the check fails: fix it and cut the next version; a rerun does not help.
- Recommended recipient: Solution Designer

### AR-003: 1.5.17 is not the oldest image the package will be accepted on

- Type: `Design Impact`, not blocking. Severity: `Low`. Category 2, Data Contract
- Protects: UC-004. Scope: `Within Approved Scope`. Changes approved behavior: `No`
- **Problem:** the design case says that the check runs "on the oldest supported image". Level 3 began with v1.5.16-beta.1. The 1.5.16 image has level 3 too, but no `dsh`, and an older starter that doesn't give the server `AUTOBYTEUS_RELEASE_VERSION`. Docker nodes on it will accept the package. It works today (my run).
- **Required update:** correct the sentence, or use 1.5.16 as `checkedOn`. I suggest 1.5.16: what it has is a subset of 1.5.17, so one check covers Windows and every stable level 3 Docker node. Digest: `sha256:f4b4ddb919ff5e4356b7fb20aab81ea000424a83507cf5f5283cebdaa090b506`.
- Recommended recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-003 |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-002 |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 7 | AR-001 |

- Pass bar: `9.5` in every applicable category. Not met in category 11.
- Overall: 9.6

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- **A need that a start doesn't show** (a tool called later) stays unseen by the check. The design says so, and the rule in the README is the right answer for now.
- **Images are tagged before the package is checked.** The design names it; the same is true for every failure of this job today.
- **Suggestion:** a manual republish of a tag from before this change, with the new workflow, fails in the new step because that tag has no such script. It fails loudly, and republishing with the tag's own workflow works, as the README already says for older tags. A clear message like the one in "Check system level" would help.
- **Suggestion:** after this change the test helper `docker-node-system-level.ts` has no use on any image from level 3 on. It is the "test that overrides a refusal" of the design case. Removing it, with its place in TESTING.md, could be a follow-up.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 reachable)
- Score: overall 9.6/10; category 11: 7 (AR-001); category 2: 9.5 (AR-003); category 9: 9.5 (AR-002)
- Notes: DEC-001 (no new Linux) and the needed level 3 hold. Only AR-001 blocks.
