# Requirements Document

## Document Status

- Status: `Ready for Approval` (decisions DEC-002, DEC-003, DEC-004 need the founder)
- Current solution revision ID: `SR-001`
- Package identifier: `autobyteus-344-harnesses-on-every-node`
- Request / ticket: Project Task `autobyteus-344`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's words of 2026-12-14
- Requirements owner: Solution Designer
- Date: 2026-12-14
- Approved by and reference: pending
- Exact approved requirements baseline / solution revision: pending
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: a user must install each agent harness himself, on every node, and keep it current himself. A new Docker node lacks DeepSeek Harness, and its image runs Node 22, below dsh's required Node 24.22.3. Only the desktop's own node can update harnesses, automatic updates are off by default, and a broken new version cannot be undone.
- Affected actors or systems: node owners (desktop app users, Docker node owners, server owners); the five harnesses; the Docker image and launcher.
- Desired outcome: in the founder's words, every harness AutoByteus supports is "installed … automatic[ally] [on the] node itself so that user don't have to install by themselves", and the harnesses "automatically update". Docker first.
- Observable definition of success: on a new node, Settings → Agent Runtimes shows all five harnesses installed (only sign-in left to the user), and a newer vendor version is installed without the user acting, never while that harness's agents run. A new version that fails its check is replaced by the previous one.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Node owner | Use any supported harness | Nothing to install or update by hand; signs in himself | His own installs and logins are not broken |
| Agent runs | Keep working | No update under a running agent | Running-agent rule |
| Founder / AutoByteus | Ship legally | Each vendor's terms are met | Claude Code: unmodified, own sign-in; Antigravity: no redistribution grant |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Operational | Owner creates a Docker node (launcher `new-container`) | Node starts → all five harnesses are ready to sign in | An install that fails shows that harness as not installed with the reason and is retried; the node and the other harnesses work | Changed | Four harnesses from the image; dsh missing (F-01) | All five, dsh included | Supported Normal Scenario (founder; Task) |
| UC-002 | Operational | The desktop app's own node starts | All five harnesses become ready without the user installing them (how: DEC-002, DEC-003) | As UC-001; no network → retried later | Changed | User installs each (F-03) | Installed by the node | Supported Normal Scenario (founder: "every node"; Task lead) |
| UC-003 | Operational | A standalone server node starts | As UC-002 | As UC-001 | Changed | User installs | Installed by the node | Supported Normal Scenario (node kinds, F-05) |
| UC-004 | System | Background check finds a newer harness version | The node installs it without the user acting; waits while that harness's agents run; then checks it | Check fails → the previous version is restored and the failure shown; download fails → previous version stays, retried at the next pass | Changed | Desktop only, switch off by default, no recovery (F-04) | Every node, on by default, recoverable | Supported Normal Scenario (founder) |
| UC-005 | User | Owner presses Update on Settings → Agent Runtimes | As UC-004, now | Refused while agents run (preserved wording) | Changed | Desktop's own node only | Every node | Supported Normal Scenario |
| UC-006 | User | Owner goes back to the previous version of a harness | Previous version restored; automatic updates skip the version he left until a newer one appears | No previous version → not offered | New | No current supported behavior | Proposed: a "Use previous version" action on the row | Supported Explicit Edge Scenario (Task: "a bad new version must be recoverable") |
| UC-007 | User | Owner turns automatic harness installs and updates off for a node | The node stops installing and updating; installed harnesses stay | — | Changed | Per-kind switch exists (desktop) | Setting on every node, on by default | Supported Normal Scenario |
| UC-008 | User | Owner signs in to a harness | Unchanged: the harness's own login (browser, command line or API key) | Unchanged | Passing through | agent_runtimes.md | Same as current | Supported Normal Scenario |
| UC-009 | Operational | Owner upgrades a Docker node (new image) or updates its server in place | Harnesses and their logins are kept; no harness is downgraded | — | Changed | Upgrade replaces harnesses with the image's (F-01, 305 FU-002) | Harnesses survive both | Supported Normal Scenario |
| UC-010 | Operational | Owner creates a Docker node with the launcher | `<node>-workspace` is no longer mounted for new nodes (FU-004) | — | Changed | Mounted, likely unused (F-10) | Not mounted on new nodes; existing nodes unchanged | Supported Normal Scenario |
| UC-011 | Operational | Owner runs the launcher's upgrade, update or status | One line says a newer launcher exists, with the reinstall command (FU-009) | Fetch fails → no line | New | No current supported behavior | Proposed: one line | Supported Normal Scenario (Task comment) |
| UC-012 | Operational | Windows owner creates or resets a node (PowerShell launcher) | Fresh ports are picked (FU-006) | — | Passing through | Fixed by `17cb3dc5b8` (F-09) | Same as current, with a test run by pwsh | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why | Evidence |
| --- | --- | --- | --- |
| Installing ZCode | Technically Possible but Unsupported | Not an integrated runtime | Task |
| Pinning harness versions per node | Unclear | Not asked; rollback covers a bad version | — |
| Updating harnesses on the node of another owner (a remote node the user only uses) | Unclear | The node's own owner's setting governs (UC-007) | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001…UC-007, UC-009…UC-012.

### Out Of Scope

- Signing in (UC-008) and any credential handling; keys never in files, chat or logs.
- New harnesses, and changes to how agents run on a harness.
- Releasing the app or publishing an image (the founder's word, later).
- Updating the desktop app itself.

### Non-Goals

- Offline first start: a node without internet installs its harnesses when it is online.
- Version pinning or choosing a release channel per harness.

### Preserved Behavior Boundary

UC-008, UC-012; the running-agent rule (no update while that harness's agents run); the update notification records; the vendor's own update and login commands where the design keeps them.

### Prerequisites

None known.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| REQ | Requirement | UC | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Every node installs each of the five supported harnesses (Codex, Claude Code, Antigravity, Grok Build, DeepSeek Harness) that it lacks, from the vendor's official source, without the user acting | UC-001…UC-003 | Must | Founder | Each vendor publishes an installer or npm package per OS (F-01, F-03); dsh needs Node ≥ 24.22.3 (F-02) | Task; DEC-002, DEC-003, DEC-004 |
| REQ-002 | A harness the node installed is found and run by AutoByteus exactly as a user-installed one is today | UC-001…UC-003 | Must | Integration unchanged | F-03 | — |
| REQ-003 | Every node checks for newer harness versions and installs them without the user acting, on by default, with a node setting to turn it off | UC-004, UC-007 | Must | Founder | Existing pass and update path (F-04) | DEC-005 |
| REQ-004 | No harness is updated, rolled back or reinstalled while agents of that harness run; the node waits and tries again | UC-004…UC-006 | Must | Preserved rule | F-03 | Task |
| REQ-005 | After an update, the node checks the new version (it starts and AutoByteus can read it); a failed check restores the previous version and records the failure on the notification | UC-004 | Must | "A bad new version must be recoverable" | Design probe U-02 | Task |
| REQ-006 | The owner can go back to the previous version of a harness; automatic updates then skip the version he left until a newer one appears | UC-006 | Should | Recovery a check cannot catch | — | Task |
| REQ-007 | Harnesses, their versions and their logins survive a Docker node's image upgrade and in-place server update; no downgrade | UC-009 | Must | Otherwise updates are lost | 305 FU-002 | — |
| REQ-008 | The user's own harness installs and their login folders keep working; AutoByteus never removes or modifies them | UC-002, UC-008 | Must | His computer | — | DEC-003 |
| REQ-009 | Each harness is obtained and run as its vendor's terms require: unmodified, users sign in themselves; proprietary binaries are not redistributed without a grant | UC-001…UC-003 | Must | Legal | F-08 | DEC-004 |
| REQ-010 | New Docker nodes no longer mount `<node>-workspace`; existing nodes and volumes are untouched | UC-010 | Should | FU-004 | F-10 | DEC-006 |
| REQ-011 | The launcher's upgrade, update and status print one line when a newer launcher is published, with the reinstall command; no API quota; a failed fetch prints nothing | UC-011 | Could | FU-009 | — | DEC-008 |
| REQ-012 | The PowerShell launcher's port selection is covered by a test that pwsh runs | UC-012 | Should | FU-006 | F-09 | DEC-007 |

## Acceptance Criteria

| AC | REQ | UC | Trigger | Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | A new Docker node from the built image (isolated, test data) | Agent Runtimes lists all five installed with versions; a dsh agent run starts (test key from the vault, isolated) | No network at first start → not installed with a reason; installed later | API/E2E: throwaway node |
| AC-002 | REQ-001, REQ-002, REQ-008 | UC-002 | Desktop's own node on macOS with a temporary home | All five installed by the node; a pre-existing user install and its login are unchanged | — | API/E2E: isolated app data and HOME |
| AC-003 | REQ-001 | UC-002, UC-003 | Linux and Windows | Same as AC-002 | — | Evidence decision before approval: CI runners or a VM |
| AC-004 | REQ-003, REQ-004 | UC-004 | A newer version appears (fake source) while an agent of that harness runs, then stops | No update while it runs; updated after; notification shows it | — | Server e2e with fake sources and CLIs |
| AC-005 | REQ-005 | UC-004 | The new version fails its check (fake broken version) | Previous version restored and runs; notification shows the failure; not retried for that version until a newer one | — | Server e2e |
| AC-006 | REQ-006 | UC-006 | Owner chooses the previous version | Previous version runs; the left version is not auto-installed again | No previous version → action not offered | Server + web e2e |
| AC-007 | REQ-003 | UC-007 | Setting turned off | No installs or updates; installed harnesses stay | — | Server e2e |
| AC-008 | REQ-007 | UC-009 | Docker node upgraded to a newer image and updated in place | Same harness versions or newer, logins kept | — | Throwaway nodes |
| AC-009 | REQ-009 | UC-001 | Published image and install sources reviewed | No proprietary harness binary inside a published image without a grant (per DEC-004); binaries unmodified | — | Review of Dockerfile and install code |
| AC-010 | REQ-010 | UC-010 | `new-container` (bash and PowerShell) | No `<node>-workspace` mount; existing nodes keep theirs | — | Launcher tests with fake docker |
| AC-011 | REQ-011 | UC-011 | Older launcher installed | One line with the reinstall command; offline → nothing | — | Launcher tests |
| AC-012 | REQ-012 | UC-012 | pwsh available | Port-selection test runs under pwsh and passes | — | Launcher tests |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` (Settings → Agent Runtimes states: installing, installed, update waiting, rolled back, "Use previous version"; the node setting). Existing page patterns; no Product Design requested.

## Quality And Non-Functional Requirements

| QR | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Operability | Installs run in the background; the node and its UI are usable during them | Every node | E2E |
| QR-002 | REQ-009 | Security | Installs only from the vendor's official source over HTTPS; nothing modified; no credential read or written | Every node | Review |
| QR-003 | REQ-001 | Operability | Disk: about 2 GB for the five harnesses (measured), shown to the owner where installs are explained | Desktop | — |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes` — harness programs and the harnesses' own login folders.
- Must be preserved: logins and settings of every harness; the user's own installs.
- Acceptable: re-downloading a harness.
- Unknowns: FU-004 volume contents (not touched).

## External Contracts And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Vendor installers and npm | Official sources per OS | F-01, F-03 | A vendor changes its installer |
| Claude Code terms | Unmodified; users' own sign-in; Commercial Terms for preinstalling | F-08 | — |
| Antigravity terms | No redistribution grant | F-08 | DEC-004 |
| dsh engine | Node ^24.22.3 or ≥ 26.13.1; npm `latest` is a release candidate | F-02 | U-01, U-02 |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Harness logins live in the user's home folders and are shared by any copy of the same harness | A node-installed copy keeps the user's login | Design probe per harness | Open |

## Decisions

| DEC | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which harnesses | Scope | The five Agent Runtimes rows; ZCode is not integrated | The five | Solution Designer | Decided |
| DEC-002 | On the desktop, does the node install the harnesses on the user's computer without asking? | It puts ≈2 GB of other companies' programs on his computer | (a) Automatically, on by default, can be turned off; (b) ask once at first start; (c) one-click Install per harness | (a): the founder asked that users install nothing. The setting (UC-007) lets an owner say no. Settings → Agent Runtimes shows "Installing…" and the size. The vendors' terms are accepted by the user when he signs in, as today | Founder | Needs user |
| DEC-003 | Where do node-installed harnesses live? | Updates, rollback, the user's own installs | (a) AutoByteus's own folder on each node (its data folder), one version folder per harness and the previous one kept, used by AutoByteus only; (b) the vendors' system-wide installers, the same as a user's own install | (a): the same mechanism on Docker, desktop and servers; rollback is switching folders; the user's own installs and Homebrew/npm setups are never touched; logins are shared because they live in the home folder (ASM-001). Cost: a harness the user also installed himself exists twice | Founder | Needs user |
| DEC-004 | Does the published Docker image keep the harnesses inside it? | Antigravity grants no redistribution; Claude Code allows preinstalling under its conditions | (a) Image ships none; the node installs all five at first start from the vendors (DEC-003a); (b) keep shipping four, add dsh | (a): nothing proprietary is redistributed, every node runs the same mechanism, and harnesses are current at first start. Cost: the first start downloads ≈2 GB and needs internet. It also makes the image ≈1.3 GB smaller | Founder | Needs user |
| DEC-005 | Automatic updates default | Founder: "automatically updates" | Off today, desktop only | On by default on every node; waits while agents run; checked after update; previous version restored on failure | Solution Designer (founder's words) | Decided |
| DEC-006 | FU-004 `<node>-workspace` | User files may be in it | (a) inspect his volumes (needs approval and backup); (b) stop mounting on new nodes only | (b): no existing node or volume is touched, so no approval or backup is needed; existing nodes keep the mount until he decides | Solution Designer | Decided |
| DEC-007 | FU-006 | Already fixed (`17cb3dc5b8`) | — | Keep the fix; add a pwsh-run test if none exists | Solution Designer | Decided |
| DEC-008 | FU-009 | Small, not urgent, in the Task | — | Include: one line on upgrade, update and status | Solution Designer | Decided |
| DEC-009 | dsh's npm `latest` is a release candidate | Updates take prereleases | Follow `latest`; or pin | Follow the vendor's `latest`, as for the other harnesses: dsh is a developer preview with no stable line; REQ-005 protects against a broken one | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001…UC-003 | AC-001…AC-003 |
| REQ-002 | UC-001…UC-003 | AC-001, AC-002 |
| REQ-003 | UC-004, UC-007 | AC-004, AC-007 |
| REQ-004 | UC-004…UC-006 | AC-004 |
| REQ-005 | UC-004 | AC-005 |
| REQ-006 | UC-006 | AC-006 |
| REQ-007 | UC-009 | AC-008 |
| REQ-008 | UC-002, UC-008 | AC-002 |
| REQ-009 | UC-001…UC-003 | AC-009 |
| REQ-010 | UC-010 | AC-010 |
| REQ-011 | UC-011 | AC-011 |
| REQ-012 | UC-012 | AC-012 |

## Architecture Phase Input

- Approved use cases: pending approval.
- Constraints: running-agent rule; vendor terms; never the founder's nodes, containers or volumes; no image publication without his word.
- Deferred to design: install locations and layout, Node 24 for dsh, how strategies find node-installed copies, the post-update check, the image's system level.
- Facts to verify: U-01…U-03, ASM-001.
- Risks: dsh 0.3.0-rc.1 compatibility; vendors changing installers.

## Readiness Check

### Content Ready For Approval

- Every use case listed with status, current and desired behavior: `Yes`
- Scope and non-goals clear: `Yes`
- Requirements and acceptance criteria testable and traceable: `Yes`
- Supported scenario basis and rejected scenarios recorded: `Yes`
- Product design and supplemental evidence: `N/A`
- UI/UX approval basis: `N/A`
- Decisions visible with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: DEC-002, DEC-003, DEC-004 (founder); AC-003's proof environment (evidence decision during design)

### Approved Basis Ready For Design

- Approval recorded: `No`
- Remaining blocker: the founder's answers
