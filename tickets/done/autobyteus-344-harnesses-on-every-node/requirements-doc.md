# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-005` (the founder added a beta release to this ticket: REQ-013, AC-014, DEC-012). Earlier: SR-002 aligned the wording of UC-007, DEC-005 and QR-003 with DEC-002, with no change of intended behavior
- Package identifier: `autobyteus-344-harnesses-on-every-node`
- Request / ticket: Project Task `autobyteus-344`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's words of 2026-12-14
- Requirements owner: Solution Designer
- Date: 2026-12-14
- Approved by and reference: `User` — the founder's answers in the Solution Designer conversation, 2026-12-14 (DEC-002: "for Mac or for Linux, the user normally installed by themselves but for our docker and for the computer feature … we make it available especially … Windows"; DEC-004: "of course anti-gravity should be there"); the other decisions are the Solution Designer's within the direction, founder informed. SR-005 (REQ-013 beta release): the founder, 2026-12-14, "Let's add requirement to do beta release for this ticket"
- Exact approved requirements baseline / solution revision: this document at SR-005 (SR-001, the SR-002 wording alignment, and REQ-013 added at SR-005)
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: a user must install each agent harness himself, on every node, and keep it current himself. A new Docker node lacks DeepSeek Harness, and its image runs Node 22, below dsh's required Node 24.22.3. Only the desktop's own node can update harnesses, automatic updates are off by default, and a broken new version cannot be undone.
- Affected actors or systems: node owners (desktop app users, Docker node owners, server owners); the five harnesses; the Docker image and launcher.
- Desired outcome: in the founder's words, every harness AutoByteus supports is "installed … automatic[ally] [on the] node itself so that user don't have to install by themselves", and the harnesses "automatically update". Docker first. Scope as he set it on 2026-12-14: "for Mac or for Linux, the user normally installed by themselves but for our docker and for the computer feature … we make it available especially … Windows … if the computer doesn't have like those harnesses installed then the user will find it really hard to install by themselves". So: every node that runs the AutoByteus image (Docker nodes, computers with AutoByteus, the Windows app's own node in WSL, which is built from the release image, F-12) has all five harnesses; the Mac and Linux desktop's own node and a standalone server stay as today (the user installs).
- Observable definition of success: on a new node that runs the AutoByteus image, Settings → Agent Runtimes shows all five harnesses installed (only sign-in left to the user), and a newer vendor version is installed without the user acting, never while that harness's agents run. A new version that fails its check is replaced by the previous one.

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
| UC-002 | Operational | The Windows app's own node starts (WSL Linux built from the release image, run as `vncuser`) | All five harnesses ready to sign in | As UC-001 | Changed | Four from the image; dsh missing; updates run as `vncuser`, who cannot write the image's global npm folder (F-12) | All five; updates work as that user | Supported Normal Scenario (founder: Windows) |
| UC-003 | Operational | An agent or the user creates a computer with AutoByteus (temporary or kept) | All five harnesses are in it from its first start; nothing is downloaded for them at start | — | Changed | Four from the image; dsh missing | All five | Supported Normal Scenario (founder: "the computer feature") |
| UC-013 | Operational | The Mac or Linux desktop's own node, or a standalone server, starts | Unchanged: the user installs harnesses himself; the page links to the vendors | — | Passing through | agent_runtimes.md | Same as current | Supported Normal Scenario (founder: "for Mac or for Linux, the user normally installed by themselves") |
| UC-004 | System | Background check on a node running the AutoByteus image (Docker node, kept computer, Windows app's node) finds a newer harness version | The node installs it without the user acting; waits while that harness's agents run; then checks it | Check fails → the previous version is restored and the failure shown; download fails → previous version stays, retried at the next pass | Changed | Desktop's own node only, switch off by default, no recovery (F-04) | Every node running the image, on by default, recoverable. A temporary computer uses the image's versions (it lives briefly; each release image brings current ones) | Supported Normal Scenario (founder) |
| UC-005 | User | Owner presses Update on Settings → Agent Runtimes | As UC-004, now | Refused while agents run (preserved wording) | Changed | Desktop's own node only | Every node that runs the image, and the Mac/Linux desktop's own node as today | Supported Normal Scenario |
| UC-006 | User | Owner goes back to the previous version of a harness | Previous version restored; automatic updates skip the version he left until a newer one appears | No previous version → not offered | New | No current supported behavior | Proposed: a "Use previous version" action on the row | Supported Explicit Edge Scenario (Task: "a bad new version must be recoverable") |
| UC-007 | User | Owner turns automatic harness installs and updates off for a node | The node stops installing and updating; installed harnesses stay | — | Changed | Per-kind switch exists (desktop) | Setting on every long-lived node that runs the image, on by default there; the Mac/Linux desktop's own node keeps today's switch (off by default) | Supported Normal Scenario |
| UC-008 | User | Owner signs in to a harness | Unchanged: the harness's own login (browser, command line or API key) | Unchanged | Passing through | agent_runtimes.md | Same as current | Supported Normal Scenario |
| UC-009 | Operational | A Docker node is upgraded (new image) or its server updated in place; a kept computer is rebuilt for a new release; the Windows app is updated | Harnesses and their logins are kept; no harness is downgraded | — | Changed | Upgrade replaces harnesses with the image's (F-01, 305 FU-002) | Harnesses survive both | Supported Normal Scenario |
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

UC-001…UC-007, UC-009…UC-012. UC-013 (Mac/Linux desktop node and standalone servers) is preserved: no installing on the user's own computer.

### Out Of Scope

- Signing in (UC-008) and any credential handling; keys never in files, chat or logs.
- New harnesses, and changes to how agents run on a harness.
- A stable release (only the beta of REQ-013 is in scope; the founder's word, 2026-12-14).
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
| REQ-001 | Every node that runs the AutoByteus image (Docker node, computer with AutoByteus, Windows app's node) has each of the five supported harnesses (Codex, Claude Code, Antigravity, Grok Build, DeepSeek Harness) installed, from the vendor's official source, without the user acting | UC-001…UC-003 | Must | Founder | Each vendor publishes an installer or npm package per OS (F-01, F-03); dsh needs Node ≥ 24.22.3 (F-02) | Task; DEC-002, DEC-003, DEC-004 |
| REQ-002 | A harness the node installed is found and run by AutoByteus exactly as a user-installed one is today | UC-001…UC-003 | Must | Integration unchanged | F-03 | — |
| REQ-003 | Every long-lived node that runs the image (Docker node, kept computer, Windows app's node) checks for newer harness versions and installs them without the user acting, on by default, with a node setting to turn it off; the update works as the user the node runs as | UC-004, UC-007 | Must | Founder | Existing pass and update path (F-04) | DEC-005 |
| REQ-004 | No harness is updated, rolled back or reinstalled while agents of that harness run; the node waits and tries again | UC-004…UC-006 | Must | Preserved rule | F-03 | Task |
| REQ-005 | After an update, the node checks the new version (it starts and AutoByteus can read it); a failed check restores the previous version and records the failure on the notification | UC-004 | Must | "A bad new version must be recoverable" | Design probe U-02 | Task |
| REQ-006 | The owner can go back to the previous version of a harness; automatic updates then skip the version he left until a newer one appears | UC-006 | Should | Recovery a check cannot catch | — | Task |
| REQ-007 | Harnesses, their versions and their logins survive a Docker node's image upgrade and in-place server update, a kept computer's rebuild and a Windows app update; no downgrade | UC-009 | Must | Otherwise updates are lost | 305 FU-002 | — |
| REQ-008 | Nothing is installed on the Mac or Linux desktop's own computer or a standalone server; harnesses the user installed there work as today | UC-013, UC-008 | Must | Founder | — | DEC-002 |
| REQ-009 | Each harness is obtained and run as its vendor's terms require: unmodified, users sign in themselves; proprietary binaries are not redistributed without a grant | UC-001…UC-003 | Must | Legal | F-08 | DEC-004 |
| REQ-010 | New Docker nodes no longer mount `<node>-workspace`; existing nodes and volumes are untouched | UC-010 | Should | FU-004 | F-10 | DEC-006 |
| REQ-011 | The launcher's upgrade, update and status print one line when a newer launcher is published, with the reinstall command; no API quota; a failed fetch prints nothing | UC-011 | Could | FU-009 | — | DEC-008 |
| REQ-012 | The PowerShell launcher's port selection is covered by a test that pwsh runs | UC-012 | Should | FU-006 | F-09 | DEC-007 |
| REQ-013 | After finalization on `personal`, this ticket ships as a beta release by the project's release guide (`RELEASE.md`): the next `vX.Y.Z-beta.N` tag, its GitHub pre-release, and the server image and packages its release workflows publish (the beta moves `:beta`, never `:latest`) | UC-001…UC-004 | Must | Founder | RELEASE.md (Beta; Server Docker Release) | DEC-012 |

## Acceptance Criteria

| AC | REQ | UC | Trigger | Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | A new Docker node from the built image (isolated, test data) | Agent Runtimes lists all five installed with versions; a dsh agent run starts (test key from the vault, isolated) | No network at first start → not installed with a reason; installed later | API/E2E: throwaway node |
| AC-002 | REQ-001, REQ-002, REQ-003 | UC-002, UC-004 | The Windows app's node (WSL image built from the release image) | All five installed; an update runs as `vncuser` and succeeds | — | The WSL image built and run in a container as `vncuser` on the Mac; a Windows run per evidence decision |
| AC-003 | REQ-001 | UC-003 | A computer with AutoByteus (temporary and kept) on the Mac's Computer Engine, from the locally built image | All five in it at first start; no download for them at start | — | Isolated Computer Engine run with a locally built image (no publication) |
| AC-013 | REQ-008 | UC-013 | Mac desktop's own node | Nothing installed; page unchanged | — | Review and existing tests |
| AC-004 | REQ-003, REQ-004 | UC-004 | A newer version appears (fake source) while an agent of that harness runs, then stops | No update while it runs; updated after; notification shows it | — | Server e2e with fake sources and CLIs |
| AC-005 | REQ-005 | UC-004 | The new version fails its check (fake broken version) | Previous version restored and runs; notification shows the failure; not retried for that version until a newer one | — | Server e2e |
| AC-006 | REQ-006 | UC-006 | Owner chooses the previous version | Previous version runs; the left version is not auto-installed again | No previous version → action not offered | Server + web e2e |
| AC-007 | REQ-003 | UC-007 | Setting turned off | No installs or updates; installed harnesses stay | — | Server e2e |
| AC-008 | REQ-007 | UC-009 | Docker node upgraded to a newer image and updated in place | Same harness versions or newer, logins kept | — | Throwaway nodes |
| AC-009 | REQ-009 | UC-001 | Published image and install sources reviewed | No proprietary harness binary inside a published image without a grant (per DEC-004); binaries unmodified | — | Review of Dockerfile and install code |
| AC-010 | REQ-010 | UC-010 | `new-container` (bash and PowerShell) | No `<node>-workspace` mount; existing nodes keep theirs | — | Launcher tests with fake docker |
| AC-011 | REQ-011 | UC-011 | Older launcher installed | One line with the reinstall command; offline → nothing | — | Launcher tests |
| AC-012 | REQ-012 | UC-012 | pwsh available | Port-selection test runs under pwsh and passes | — | Launcher tests |
| AC-014 | REQ-013 | UC-001…UC-004 | Ticket finalized on `personal` | A `vX.Y.Z-beta.N` tag from the finalized `personal` exists as a GitHub pre-release; its release workflows succeeded and published the expected assets, including `autobyteus/autobyteus-server:X.Y.Z-beta.N` with `:beta` moved and `:latest` unchanged; the published image lists all five agent runtimes | A failed workflow is triaged and fixed by RELEASE.md, never by moving a tag by hand | Delivery engineer's release checks per RELEASE.md, recorded in the delivery report |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` (Settings → Agent Runtimes states: installing, installed, update waiting, rolled back, "Use previous version"; the node setting). Existing page patterns; no Product Design requested.

## Quality And Non-Functional Requirements

| QR | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Operability | Installs run in the background; the node and its UI are usable during them | Every node | E2E |
| QR-002 | REQ-009 | Security | Installs only from the vendor's official source over HTTPS; nothing modified; no credential read or written | Every node | Review |
| QR-003 | REQ-001 | Operability | Disk: about 2 GB for the five harnesses (measured), up to twice that while a previous version is kept; stated in the Docker and computer docs | Nodes that run the image | Docs review |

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
| DEC-002 | On the desktop, does the node install the harnesses on the user's computer? | ≈2 GB of other companies' programs on his computer | (a) automatically; (b) ask once; (c) one-click; (d) not on the Mac/Linux desktop: the harnesses live in the AutoByteus image (Docker nodes, computers, the Windows app's WSL node) | (d), the founder's choice (2026-12-14): "for Mac or for Linux, the user normally installed by themselves but for our docker and for the computer feature … we make it available especially … Windows". It keeps the user's computer untouched, isolates agents' shells, and needs one Linux setup instead of one per OS | Founder | Decided |
| DEC-003 | Where do the harnesses live in the image, and where do updates go? | Temporary computers start often; updates must survive rebuilds and work as `vncuser` | Baked into the image; updates in a place that persists and the node's user can write | Baked into the image (a computer must not download ≈2 GB at each start; founder agreed to the computer approach). Where updates and the previous version are kept is a design decision (persisting volume or data folder per node kind) | Solution Designer (after the founder's DEC-002) | Decided |
| DEC-004 | Antigravity inside the published image | Google grants no redistribution that I found; Claude Code allows preinstalling under its conditions (met) | (a) keep `agy` in the image as today; (b) install it from Google at a node's first start | (a), the founder's decision (2026-12-14): "of course anti-gravity should be there right isn't it because it's also a harness with support". All five harnesses are baked into the image; the terms finding stays recorded (F-08) | Founder | Decided |
| DEC-005 | Automatic updates default | Founder: "automatically updates" | Off today, desktop only | On by default on every long-lived node that runs the image (Docker node, kept computer, Windows app's node); waits while agents run; checked after update; previous version restored on failure. The Mac/Linux desktop's own node keeps today's switch, off by default (DEC-002: the user installs there). Worded at SR-002 to match DEC-002; no change of intent | Solution Designer (founder's words) | Decided |
| DEC-006 | FU-004 `<node>-workspace` | User files may be in it | (a) inspect his volumes (needs approval and backup); (b) stop mounting on new nodes only | (b): no existing node or volume is touched, so no approval or backup is needed; existing nodes keep the mount until he decides | Solution Designer | Decided |
| DEC-007 | FU-006 | Already fixed (`17cb3dc5b8`) | — | Keep the fix; add a pwsh-run test if none exists | Solution Designer | Decided |
| DEC-008 | FU-009 | Small, not urgent, in the Task | — | Include: one line on upgrade, update and status | Solution Designer | Decided |
| DEC-009 | dsh's npm `latest` is a release candidate | Updates take prereleases | Follow `latest`; or pin | Follow the vendor's `latest`, as for the other harnesses: dsh is a developer preview with no stable line; REQ-005 protects against a broken one | Solution Designer | Decided |
| DEC-012 | Release this ticket? | The Task said "No release without his word"; nodes get dsh and the new install path only from a published release | (a) no release; (b) a beta release; (c) a stable release | (b), the founder's word (2026-12-14): "Let's add requirement to do beta release for this ticket". The delivery engineer releases by RELEASE.md (next beta number, signing readiness and pre-tag checks); no stable tag. The image keeps system level 3, so existing nodes accept the beta's server package | Founder | Decided |
| DEC-010 | Evidence for AC-001: may a real dsh agent turn use the DeepSeek test key? | The only check left that dsh 0.3.0-rc.2 works with AutoByteus; it spends a test key | (a) one real turn on an isolated throwaway node from this commit's image, key from the test vault; (b) accept the listing and availability evidence only | (a), the founder's word (2026-12-14): "No worries can use any keys". Key read from `AUTOBYTEUS_TEST_VAULT` only, never printed or written to files or logs; isolated node and test data only | Founder | Decided |
| DEC-011 | Evidence for AC-003: run the real Computer Engine test or accept the emulated computer runs? | Emulation leaves untested only the temporary flag's delivery through a real Computer Engine create; the real run takes ≈15 min and spends the vault's Anthropic, OpenAI and xAI test keys | (a) real isolated Computer Engine run (`computer-live.e2e.test.ts`) with the locally built image, no publication; (b) accept the emulated evidence | (a): the founder allowed any test keys (2026-12-14, "No worries can use any keys"), so AC-003 is validated as written. Keys from the test vault only, never printed; isolated computers only, none of his own | Founder | Decided |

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
| REQ-008 | UC-013, UC-008 | AC-013 |
| REQ-009 | UC-001…UC-003 | AC-009 |
| REQ-010 | UC-010 | AC-010 |
| REQ-011 | UC-011 | AC-011 |
| REQ-012 | UC-012 | AC-012 |
| REQ-013 | UC-001…UC-004 | AC-014 |

## Architecture Phase Input

- Approved use cases: UC-001…UC-013.
- Constraints: running-agent rule; vendor terms; never the founder's nodes, containers or volumes; publication only through the beta release of REQ-013 (DEC-012).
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
- Remaining content blocker: None (AC-002's Windows run is an evidence question for design)

### Approved Basis Ready For Design

- Approval recorded: `Yes`
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
