# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-003`
- Approved requirements: `requirements-doc.md` at SR-001, by the Solution Designer within the direction; the user was informed on 2026-12-30
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-30): `references/design-principles.md`, the project's `DESIGN.md`; `TESTING.md` and `RELEASE.md` where they concern this change
- Conflicts between project and general principles: none

## Current-State Read

`system-level.json` has one number, `level`. The image build writes it to two places with two meanings: `/opt/autobyteus/system-level` ("this image provides") and the package's `server-package.json` ("this server needs"). `check-system-level.mjs` demands a higher `level` for any change of the image's system part. So any change there also makes the server package refuse every installed node, whether the server needs the change or not. In Docker the user recreates the container. On Windows nothing can.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`: one data file, three small release scripts, one workflow step, one sentence on one screen, documents. Existing owners.
- Architectural risk: `High`: it changes which nodes accept a release (every level 3 node, Windows and Docker), and the release workflow. A wrong needed level would start a server on nodes that lack something.
- Escalation trigger: anything in the current server that does not work on the 1.5.16 image; or a need to change the starter or the layer in an installed Linux.

## Intended Change

Separate what the image provides from what the server package needs. The package needs level 3. A check in the release proves it on a real level 3 image. The Windows screen gets a sentence of its own.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-005; the server package release scripts, the package job of the server release, the Windows update failure in the app, the documents about levels.
- Derived consumers of `system-level.json`: the image build and `describe-server-package.mjs` (changed), `check-system-level.mjs` (changed), `computer-images.ts`, `build.sh`, `build-multi-arch.sh` and the workflow's base digest step (read `baseImages` only: keep), `docker-node-system-level.ts` (reads `level`, the image's: keep).
- Deliberately left alone: the starter (it is frozen in installed nodes, and its rule is right), the WSL layer, the archive build, the Linux itself, the `autobyteus-docker upgrade` texts for Docker nodes, the image's content.
- Follow-ups: FU-001, FU-002.

## Terminology

- **Provided level:** `level`, what the image has. **Needed level:** `serverPackage.needsLevel`, the lowest image the server runs on.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | app start -> `afterHealth` -> `POST /rest/node-update` -> starter `checkFit` -> refused | Same path; `checkFit` passes, because the description says 3 -> download, self-check, switch, confirm | DS-001 |
| UC-002 | Changed | - | New server start -> `AgentRuntimeNodeInstalls.open`/`reconcile`, unchanged code | DS-001 |
| UC-003 | Changed | refusal -> `updateFailed(message)` -> `WindowsSetup.vue` shows it | refusal -> `updateFailed` with the code -> the screen's own sentence | DS-002 |
| UC-004 | Changed | launcher or node page -> starter -> refused | As UC-001 | DS-001 |
| UC-005 | Changed | change -> `check-system-level` -> higher `level` | change -> `check-system-level` (two rules) -> image build -> package job runs the package on the needed level -> sign -> upload | DS-003 |
| UC-006, UC-007 | Passing through | - | Unchanged | DS-001, DS-002 |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`
- Structural triggers: one field with two meanings (Principle 3); response: two fields.
- Deliberate deviations: `None`
- Root cause classification: `Shared Structure Looseness`
- Refactor needed now: `No` beyond the split. The starter, the update path and the owners stay.
- Evidence: P-02, P-04; `describe-server-package.mjs:83`
- Residual risk: a need that a start doesn't show (a tool that the server calls later) is not found by the release check. The rule in the README names it, and the needed level is raised by the change that brings such a need.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`autobyteus-server-ts/docker/system-level.json`, the one source:

```json
{
  "level": 4,
  "serverPackage": {
    "needsLevel": 3,
    "checkedOn": "autobyteus/autobyteus-server:1.5.16@sha256:f4b4ddb919ff5e4356b7fb20aab81ea000424a83507cf5f5283cebdaa090b506"
  },
  "baseImages": { "default": "sha256:…", "zh": "sha256:…" },
  "systemInputsSha256": "c56265a2…"
}
```

| Record | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `system-level.json` | Repository | `level` | What the image provides | Developer, with the check's help | Dockerfile (`/opt/autobyteus/system-level`), checks |
| | | `serverPackage.needsLevel` | The lowest provided level this server runs on | Developer, on purpose | `describe-server-package.mjs`, both checks |
| | | `serverPackage.checkedOn` | The first stable server image that provides exactly `needsLevel`. For 3 that is 1.5.16: it has a subset of what every later level 3 image has, so one check covers the Windows installations (first archive: 1.5.17-beta.2) and the Docker nodes from 1.5.16 on | Developer, together with `needsLevel` | The run check |
| `server-package.json` and the signed description (C3) | Release to installed node | `systemLevel` | The level this package needs. Same name, same meaning; the value comes from `needsLevel` | `describe-server-package.mjs` | The starter of every installed node |
| `UpdateFailure` | Electron main to window, one release | `code?` | The starter's code, when it gave one | `windowsServerManager.ts` | `WindowsSetup.vue` |

- Invariants: `1 <= needsLevel <= level`; `needsLevel <= 3`, the level every Windows installation has. `systemInputsSha256` keeps covering `baseImages` and the system part only, so its value does not change.
- Cases: image 3 with package 3: runs. Image 4 with package 3: runs. Image 3 with package 4 (the releases so far): refused, as today. Image 2 with package 3: refused, as today.

### Data Contract Validation

| UC ID | Flow Step | Served By The Contract? |
| --- | --- | --- |
| UC-001, UC-004 | An installed starter reads the description of a new package | Yes: P-04, with the 1.5.17 starter; the review's own run with 1.5.16; P-02 for the whole update with 1.5.19-beta.2 |
| UC-005 | A package that needs too much, or does not start | Yes: P-04, refused and broken |
| UC-006 | A level 4 image runs its own package that needs 3 | Yes: `system-facts.mjs:18`, `needed <= provided` |

## Persisted Data / State Transition Decision

`Not Affected`: no stored shape changes. The releases' existing migrations run as in every update.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-002, UC-004 | - | App start, or an update request | The node runs the new version | The starter's `UpdateService` |
| DS-002 | Return-Event | UC-003, UC-007 | DS-001 at `WindowsServerManager` | Refused or failed update | The Windows screen | `WindowsServerManager` for the fact, `WindowsSetup.vue` for the words |
| DS-003 | Primary End-to-End | UC-005 | - | A change, or a release run | A published, or stopped, package | The package job of `release-server-docker.yml` |

```text
DS-001  WindowsServerManager.afterHealth -> /rest/node-update -> UpdateService -> PackageVerifier.checkFit
        -> download -> SelfCheck -> switch -> confirm -> afterHealth sees the target version
DS-002  code + message -> update-failed -> ServerStatusManager -> serverStore.updateFailure -> WindowsSetup
DS-003  check-system-level -> image build -> publish image -> extract package -> run it on the needed level
        -> archive, describe, sign -> upload -> Desktop Release publishes its updater files
```

Why the run check stands there: this job already has the exact package, and it runs in a build-only run too. Today both of its legs run on `ubuntu-latest`, x64 (`release-server-docker.yml:468`), which was enough to copy files out of an image. To start the arm64 package, the arm64 leg moves to `ubuntu-24.04-arm`, the runner that the `build` job uses for the same architecture. Emulation is not used in this workflow (`test_no_tag_emulation_or_layer_cache`). When it fails, no package is published, so the Desktop Release stops at "Wait for the server packages" and no desktop or node is offered the version. The image's tags are published by then, as with every failure of this job today.

## Ownership Map

```text
system-level.json (existing, modified)
- Decides: the provided and the needed level, and the image that stands for the needed one

check-system-level.mjs (existing, modified)
- Now: the hash and the level belong together
- After: also the invariants of needsLevel; holds the one constant "every Windows installation has level 3"
- Does not own: whether the server really runs there

check-package-on-needed-level.mjs (planned)
- Decides: whether a package folder runs on `checkedOn`
- Creates and removes: one container of its own name
- Used by: the package job (DS-003); a developer with Docker

describe-server-package.mjs (existing, modified)
- Writes systemLevel from needsLevel

WindowsServerManager (existing, modified)
- Publishes code and message of a failed update; logs the starter's message
- Does not own: the words on the screen

WindowsSetup.vue (existing, modified)
- Decides: the sentence. NEEDS_NEW_IMAGE has its own; every other failure shows its message
```

## Ownership Overlap Check (Mandatory)

| Item | Owners | Verdict |
| --- | --- | --- |
| "Which level does the package need" | `system-level.json`; `server-package.json` is the copy made from it | One owner |
| "Does the package fit" | The starter on a node. The run check asks that starter, with its own rule | One owner |
| "The lowest level of a Windows installation" | The constant in `check-system-level.mjs` | One owner |
| The text for a refused update | Starter (Docker words), `WindowsSetup.vue` (Windows words) | Separate owners: different readers |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `check-package-on-needed-level.mjs` | `system-level.json`, Docker, the image's `cli.mjs status` (C2) | DS-003 | Allowed |
| `release-server-docker.yml`, package job | `check-package-on-needed-level.mjs` | DS-003 | Allowed |
| Electron main | Texts for the screen | - | Forbidden: the window translates |

## Interface Boundary Mapping

| Interface | Responsibility | Notes |
| --- | --- | --- |
| `check-package-on-needed-level.mjs --package-dir <dir> [--system-level <file>]` | Exit 0 when the package runs on `checkedOn`, else 1 with the reason and the last server log lines | The behavior is below |
| `UpdateFailure.code?: string` | Lets the window choose words | Optional: a failure without a code has none |

**The run check, in order:**

1. Refuse when the package's `systemLevel` is not `needsLevel`.
2. Start `checkedOn` with the package mounted read-only over `/opt/autobyteus/server-package`: a unique container name, no published port, no volume.
3. Refuse when the image's `/opt/autobyteus/system-level` is not exactly `needsLevel`. Without this, a level 4 image in `checkedOn` would let everything pass.
4. For at most 180 s, ask `node /opt/autobyteus/starter/cli.mjs status` until it is `running` with the package's version and `/rest/health` answers inside the container. `needsNewImage` fails at once.
5. Ten seconds later the same server process (`server.pid`) must still run and answer. supervisord restarts a server that keeps ending, so one good answer is not enough.
6. Remove the container and its anonymous volumes, whatever happened.

**`check-system-level.mjs`** keeps its rules and adds: `serverPackage.needsLevel` is a whole number from 1 to `level`, `checkedOn` has a digest, and `needsLevel` is not above 3. The last one says: Windows installations keep the Linux of their first setup, which provides 3; a server that needs more must first bring a way to replace it (FU-001 of autobyteus-1037). When the system part changed, the text asks for the new `level` and hash, and says to leave `needsLevel` unless the server does not work without the change.

**The screen:** `updateReason` is the one value for the text and the details: with code `NEEDS_NEW_IMAGE` the new key `windowsSetup.updateFailed.linuxTooOld`, otherwise `update.message`. Texts are in the requirements. `afterHealth` passes the code from both places it can come from: `response` and `status.update`.

## Final File Responsibility Mapping And Change Inventory

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-server-ts/docker/system-level.json` | Modify | The two levels and `checkedOn` |
| `scripts/server-package/describe-server-package.mjs` | Modify | `systemLevel` from `serverPackage.needsLevel`; its error names that field |
| `scripts/server-package/check-system-level.mjs` | Modify | The added rules and texts; the header comment |
| `scripts/server-package/check-package-on-needed-level.mjs` | Add | The run check |
| `.github/workflows/release-server-docker.yml` | Modify | Job `publish-server-package`: the matrix gets the `build` job's `runner` values (`ubuntu-latest`, `ubuntu-24.04-arm`), and `runs-on: ${{ matrix.runner }}`. One step after "Extract the built-in server package" and before "Archive, describe and sign". The job's comment |
| `autobyteus-server-ts/docker/Dockerfile.monorepo` | Keep; comments only if they mix the two levels | `/opt/autobyteus/system-level` stays `level`. No change above the end-of-system-part marker: it would change the hash |
| `scripts/tests/test_server_package_release.py` | Modify | New shape in the fixtures; AC-001, AC-006, AC-007; the run check with a fake `docker` for good, refused, broken, wrong image and a server that keeps ending. `PackageJobTest`: the matrix lines in `test_job_runs_for_the_default_variant_only_and_alone_may_write_contents` get the runner, with an assertion that each leg runs on its own architecture |
| `autobyteus-web/types/serverStatus.ts` | Modify | `UpdateFailure.code?` |
| `autobyteus-web/electron/server/windowsServerManager.ts` | Modify | Code and message to `update-failed`; logs the message |
| `autobyteus-web/components/windowsSetup/WindowsSetup.vue`, `localization/messages/{en,zh-CN}/windowsSetup.ts` | Modify | The sentence |
| `WindowsServerManagerShutdown.spec.ts`, `WindowsServerConnections.spec.ts`, `WindowsSetup.spec.ts` | Modify | The code from both places; no "Docker" in text and details, in both languages |
| `autobyteus-server-ts/docker/starter/**`, `docker/wsl/**`, `scripts/release/build-wsl-archive.sh`, `NodeServerUpdate.vue`, `tests/support/docker-node-system-level.ts` | Keep | - |
| `autobyteus-server-ts/docker/README.md` | Modify | "Server Package, Starter And System Level": the two levels, when to raise which. "Manual Build (Advanced)": the sentence that a level 3 node must be recreated for the server. "GitHub Release Automation": the package job's runners and the run check, also in a build-only run |
| `GLOSSARY.md` "System level", `RELEASE.md` "Server Docker system level" | Modify | The same rule, short. RELEASE.md also says what to do when the run check fails: nothing was offered to a desktop or a node; fix the cause and release the next version; running the job again does not help |
| `autobyteus-web/docs/electron_packaging.md`, Windows section | Modify | The needed level never passes the Linux of the oldest installation; replacing the Linux is not built |
| `docs/design-cases.md` | Modify | The case below, with the next free number at the merge |

**The design case (to add):** *One Number For Two Questions (autobyteus-884, autobyteus-1037).* Principle 3. The design said: the image's system part changes, so by the rule the level goes from 3 to 4; existing containers are recreated. What it missed: the same number also told every installed node that the new server can't run there. That was not true, and a Windows installation can't be recreated. Why nobody saw it: the rule was followed exactly, and the tests set the level file to 4 to get past the refusal. The user asked: "The OS is the OS, the server package is the server package. Why reinstall the OS?" The fix: two fields, and a release check that runs the package on the oldest stable image of the needed level. How to notice it: a rule that raises a requirement because a file changed; or a test that overrides a refusal. Ask who is refused by it, and whether the refusal is true.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `describe-server-package.mjs` reading `level` | The wrong meaning | `serverPackage.needsLevel` |
| README text "To use a server package that requires level 4 on an older node, recreate the container" | Not true any more | The rule for the needed level. Recreating is still how a node gets the image's Grok 2.x without the Switch |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Reason |
| --- | --- | --- |
| Fall back to `level` when `serverPackage` is missing | Rejected | It would bring the fault back silently. The script fails |
| Let the app or the layer write 4 into an installed Linux | Rejected | The level would no longer say what the Linux has |
| Special handling for the already published level 4 packages | Rejected | They are signed; the next release replaces them |

## Change / Refactor Sequence

1. `system-level.json`, `describe-server-package.mjs`, `check-system-level.mjs` and their tests.
2. The run check and its tests, then the workflow step.
3. The app: code, sentence, tests.
4. Documents and the design case.
5. The Server Docker Release's build-only run on the branch (DESIGN.md rule 12).

## Key Tradeoffs

- The release check pulls about 2.4 GB compressed, less the layers it shares with the new image, for each architecture: a few minutes per release, for the proof that the needed level is true.
- Docker nodes on level 3 get server updates again without a new image. They keep their image's Grok 1.x with the Switch, as autobyteus-884 built it.

## Risks

- A server feature starts to need a new tool of the image without raising the needed level: the rule in the README, and the review of the change. A start alone does not show it.
- `checkedOn` disappears from Docker Hub: the job fails with the image's name, before publishing.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, UC-004 | Pass | P-02 and P-04 walked it with released programs |
| UC-002 | Pass | P-06 |
| UC-003, at once and after acceptance | Fixed | The refusal on the PC came with the later status, so both places pass the code; the details line showed the message too |
| UC-005: system part changes; server needs more; wrong `checkedOn`; server ends again and again | Fixed | Steps 3 and 5 of the run check |
| UC-005, package job, arm64 | Fixed | The architecture review showed that this leg runs on x64 (AR-001); it moves to the arm64 runner |
| UC-006: new setup, level 4 | Pass | Package 3 on image 4 |
| UC-007 | Pass | Message as today |
| Overlap, dependencies, inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: `evidence/check-oldest-node-prototype.sh`, with the published 1.5.16 image and a package folder.
- Test notes: AC-002 needs a package signed with a test key, that key mounted over the starter's public key, and `AUTOBYTEUS_SERVER_PACKAGE_SOURCE`. Do not mount a level file: the unchanged level 3 is the point. AC-003 runs in a test Linux with its own name and folder; the start script and the update are in `evidence/real-update-on-level-3-linux.sh` (port 29700).
- Never touch the user's `AutoByteus` Linux or his files in `D:\AutoByteus`.
