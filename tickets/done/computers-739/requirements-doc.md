# Requirements Document: Computers (autobyteus-739, ticket 1)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-009` (AR-001 refinement of "use" in REQ-005, AC-004 and DEC-011; before that requirements content unchanged since `SR-006` apart from the DEC-011 consistency fixes in AC-002, REQ-007 and the UI section)
- Package identifier: `computers-739`
- Request / ticket: autobyteus-739 (Project Task Manager), with FU-731-01 and FU-731-02
- Requested by: the founder, through `/project_task_manager`; refined with the founder directly on 2026-12-07
- Requirements owner: Solution Designer
- Date: 2026-12-07
- Approved by and reference: Solution Designer within the direction, on the founder's go: his words to the PM on
  2026-12-07 17:05, "Can you please dispatch the first ticket for the, I mean my computer?" (Task autobyteus-739,
  PM comment of 17:05). DEC-004, DEC-007 and DEC-009 are taken as the Solution Designer's recommendations on the
  PM's instruction (not the founder's yes); they stay listed below and the founder may change any of them. The
  founder was informed in the Solution Designer's conversation on 2026-12-07. The design still goes to the founder
  before it is built (Task constraint).
- Exact approved requirements baseline / solution revision: this document at `SR-006`. The founder on 2026-12-07,
  asked about the migration: "renaming should be complete. Because when the renaming is complete, then we don't
  leave any confusing names, concepts in the project" (approves DEC-004 A and the complete rename); on the lifetime:
  "you will decide" (DEC-011).
- Behavior-defining supplements: [data-contract.md](data-contract.md) (approved with these requirements at `SR-003`;
  its design-time validation may refine it through the design spec)
- Split (founder, 2026-12-07): this ticket refactors sandboxes into computers and makes that foundation solid;
  computers for applications is ticket 2 ([follow-ups.md](follow-ups.md) FU-739-01).

## Problem And Desired Outcome

- **Problem:** an agent that must use a browser (for example to search for jobs) has only today's sandbox, a whole
  AutoByteus node paired with the user's node; a website that takes it over sits next to the user's node and
  providers (731). When it meets a login, the user cannot step in. Chromium does not start by itself in a sandbox
  (FU-731-01), and a timed-out command keeps running (FU-731-02). "Sandbox" names two different things and promises
  an isolation it only partly gives. The base image turns Chromium's switch on through a leftover name
  (`mobile-safe`).
- **Affected actors:** agents with the tools; the founder and node users in Studio; maintainers of the base image;
  operators upgrading from a beta with sandboxes.
- **Desired outcome:** one concept, the **computer**: a disposable Linux desktop with a running Chromium that an
  agent creates and operates from outside, optionally with AutoByteus inside (today's sandbox). The user sees and
  operates its screen in Studio. No leftover names in either repository.
- **Observable definition of success:** an agent creates a plain computer, drives its browser, meets a login, the
  user logs in on the computer's screen in Studio, the agent continues and destroys the computer; the same tools
  create a computer with AutoByteus that behaves as today's sandbox.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Scenarios | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | SCN-001, 003, 004 | Tools `create_sandbox`, `run_in_sandbox`, `destroy_sandbox`; codes `SANDBOX_*` | Tools `create_computer`, `run_in_computer`, `destroy_computer`; codes `COMPUTER_*`; old names gone | Arguments and meaning of shared folders, lifetime, argv | Notes §2.1 |
| BEH-002 | System | SCN-001 | No current supported behavior: every sandbox is an AutoByteus node | A computer without AutoByteus: desktop and Chromium only, no server, pairing, key or token | — | Notes §2.1, §3 |
| BEH-003 | System | SCN-003 | A sandbox: node from this release, paired, relayed, packages imported | Same, as `create_computer` with an `autobyteus` block | All of it (DEC-111 option B rights, relay, folders) | Notes §2.1 |
| BEH-004 | System | SCN-001 | Chromium in a sandbox fails without a switch (FU-731-01) | Chromium runs and its debugging port answers inside every computer when `create_computer` returns | — | 731 evidence; Notes §3 |
| BEH-005 | System | SCN-001 | A timeout kills only the Docker client; the command keeps running (FU-731-02) | A timed-out command is stopped inside the computer; the result says it timed out | Intentional background jobs (`nohup`) are not killed | Notes §2.1, §3 |
| BEH-006 | User | SCN-001 | No current supported behavior: a sandbox's screen cannot be shown | Studio's VNC Viewer tab, renamed "Computers" (DEC-009), shows a tile per computer of the viewed run; Open computer on a `create_computer` call goes there | The node desktop tile and its limits | Notes §2.2 |
| BEH-009 | Operational | SCN-005 | Base image adds `--no-sandbox` only for `AUTOBYTEUS_NODE_PROFILE=mobile-safe` (a removed profile) | A clearly named switch; no `mobile-safe` anywhere in code | Every other base image behavior | Notes §2.4 |
| BEH-010 | Operational | SCN-004 | Sandboxes are removed at expiry and at node start | Same for computers; upgrade leftovers per DEC-004 | Sandbox result folders | Notes §2.1 |

(BEH-007 and BEH-008, the application behaviors, moved to ticket 2.)

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Agent | Use a browser and shell safely | A ready computer it controls with three tools | Only its own computers |
| Founder / node user (Studio) | See and help the agent | The run's computer screens in the Computers tab; log in by hand | The node's gate decides who may view |
| Base image maintainer | Clean image | A clearly named Chromium switch | The image repo's release guide |
| Operator (upgrade) | Upgrade without leftovers | Per DEC-004 | Result folders kept |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Scenarios |
| --- | --- | --- |
| UC-001 | An agent creates, uses and destroys a plain computer | SCN-001 |
| UC-002 | The user views and operates a computer's screen in Studio (login handoff) | SCN-001 |
| UC-004 | An agent creates a computer with AutoByteus and delegates to its node (today's sandbox) | SCN-003 |
| UC-005 | Computers are removed at destroy, expiry and node start | SCN-004 |
| UC-006 | The base image gets a clear Chromium switch; the product uses that image | SCN-005 |
| UC-007 | Agents learn the tools from a public skill (`autobyteus-computers`) | SCN-001, SCN-003 |

(UC-003, computers for applications, moved to ticket 2.)

### Out Of Scope

- Computers for applications: the screen in application pages, events to application backends, standalone
  application hosts (ticket 2, FU-739-01).
- Remote computers from a paired node (FU-739-02); an API for applications and a hosted service (FU-739-03).
- Saved per-user browser profiles (its own Task, per the PM).
- A Computers panel listing every computer of the node; microVMs or other runtimes; network restrictions (full
  network, DEC-110). (The Desktop tab asks the node for the viewed run's computers: data-contract §2.)
- Publishing a new base image or server release without the founder's word.
- Merging into `personal` before the stable v1.5.15 tag exists (autobyteus-756; PM, 2026-12-07). The founder's
  word for the browser-docker 1.5.0 publish is asked by the PM once the build is validated.
- Any change to the node desktop viewer's behavior, DEC-111 peer rights or the provider relay.
- Linux and Windows hosts (unchanged: macOS with Docker Desktop, as sandboxes).

### Non-Goals

- Making a computer a strict security boundary beyond a container (shared kernel, full network).
- Coordinating user and agent input on the screen beyond the skill's guidance.

### Preserved Behavior Boundary

BEH-003 (preserved column); REQ-005; the node desktop (`/ws/node-desktop`, its tile and limits); the 581 relay
and pairing; Docker nodes' behavior on the new base image (ASM-002).

### Prerequisites

None. (The base image change is part of this ticket, UC-006, in its own repository.)

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement,
  acceptance criterion or preserved-behavior ID.
- A finding that would add product behavior, policy, threat model, migration obligation, compatibility promise or
  operational contract is a `Requirement Gap` and needs the founder's approval.
- Adjacent concerns are non-blocking risks or follow-ups unless they are prerequisites.
- A reviewer comment does not amend this basis.

## Requirements

| ID | Requirement | Behaviors | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | One concept, **computer**, with three agent tools `create_computer`, `run_in_computer`, `destroy_computer` (native and MCP). The rename is complete: no code, test, wire field, stored name, setting, label, UI text, doc, glossary entry or skill names our concept "sandbox" any more; no aliases. Other meanings of "sandbox" (Chromium's, Electron's, Codex's, the iframe's) and history stay ([rename-inventory.md](rename-inventory.md)). | BEH-001 | Must | One word per thing; the founder: "we don't leave any confusing names, concepts" | N/A | DEC-001 |
| REQ-002 | `create_computer` without `autobyteus` creates a computer with a Linux desktop and a running Chromium, with no AutoByteus server, pairing, key, token or credential inside. | BEH-002, BEH-004 | Must | The safe kind for browsing (731) | Prototype: Chromium and CDP up in ~2–3 s | 739 Task |
| REQ-003 | `create_computer` with `autobyteus: { agentPackages }` creates a computer whose node behaves exactly as today's sandbox node (release image, pairing, relay, imported packages, delegation by `peerName`). | BEH-003 | Must | Keep 581 | Shipped since beta.5 | DEC-001 |
| REQ-004 | `create_computer` returns only when Chromium's debugging port answers inside the computer (and, with `autobyteus`, the node is paired and the packages imported). | BEH-004 | Must | FU-731-01 | Prototype | FU-731-01 |
| REQ-005 | Guardrails, for both kinds counted together: only the creating run uses or removes it; at most 4 per node; 6 GB, 4 CPUs; protected folders refused; removed 30 minutes after its last use (a command, user input on its screen in Control mode, or, for a computer with AutoByteus, any request its node makes to this node, such as a relayed model call or a delegated run's result) and at node start; full network; no credential inside. No lifetime is chosen up front (DEC-011). | BEH-010 | Must | Same guardrails | Shipped | 739 Task |
| REQ-006 | `run_in_computer` stops a timed-out command inside the computer and reports `timedOut`, separate from truncated output; intentional background jobs survive. | BEH-005 | Must | FU-731-02 | Prototype (`timeout`, 124) | FU-731-02 |
| REQ-007 | In Studio, the Computers tab (formerly VNC Viewer, DEC-009) shows a tile for each computer of the run being viewed (Connect, View/Control, Maximize; gone when removed), above the node desktop tile; the `create_computer` call in the conversation offers **Open computer**, which opens that tab and connects that tile. Viewing is for the owner through the node's gate (phones: FU-739-05; design SR-007). | BEH-006 | Must | Login handoff | RFB probe | DEC-002, DEC-007 |
| REQ-010 | The desktop base image starts Chromium without its own sandbox through a clearly named switch; `mobile-safe` / `AUTOBYTEUS_NODE_PROFILE` is removed from both repositories' code; the product pins the new base image. | BEH-009 | Must | Clean code | Image repo release guide | DEC-003 |
| REQ-011 | At the first start after the upgrade, one sealed migration removes leftover sandboxes (their containers, their peers, the old records file), keeps their result folders under the new name (`computers/`), and renames the image setting's key when set; afterwards nothing reads a sandbox name. | BEH-010 | Must | Clean upgrade; DESIGN.md rule 10 | Predecessor peers migrations (`20261206_peer_private_network_provider`) | DEC-004 |
| REQ-012 | A public skill `autobyteus-computers` (replacing `autobyteus-sandboxes`) tells agents how to use computers, drive the browser inside, and wait while a login is shown; delivered as a PR to the skills repository, not to `main`. | — | Must | Usage | — | 739 Task |
| REQ-013 | A security statement: what a plain computer removes from the 731 risk and what remains. | — | Must | Founder asked | Draft in contract §8 | 739 Task |

(REQ-008 and REQ-009, the application requirements, moved to ticket 2.)

## Acceptance Criteria

| AC ID | REQ | Behavior / Scenario | Precondition / Trigger | Expected Outcome | Alternate / Failure Outcome | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 | An agent lists the three tools | They work natively and over MCP; old names are unknown tools; repository search finds no "sandbox" name for computers outside history | — | Unit + search |
| AC-002 | REQ-002, REQ-004 | SCN-001 | `create_computer({})` | Returns `computerId`, `workspaceFolder`, `sharedFolders`, `node: null`; inside it no AutoByteus process, no pairing, no credential; Chromium's debugging port answers | Docker missing → `COMPUTER_DOCKER_UNAVAILABLE` | Live (Docker) |
| AC-003 | REQ-003 | SCN-003 | `create_computer({ autobyteus: { agentPackages } })` | `node` holds `peerName`, `runMemoryFolder`, agents, teams; delegation to it works as today's sandbox | Bad package → `COMPUTER_PACKAGE_INVALID`, nothing left behind | Live |
| AC-004 | REQ-005 | SCN-004 | A 5th computer; another run's computer; 30 minutes without use; a user typing in Control mode keeps it; only watching does not; a delegated run working on a computer with AutoByteus keeps it; node restart | `COMPUTER_LIMIT_REACHED`; `COMPUTER_NOT_YOURS`; removed after the idle time; kept while used (including delegated work); removed at start | — | Unit (clock) + live |
| AC-005 | REQ-006 | SCN-001 | `run_in_computer` with `sleep 30`, `timeoutSeconds: 2` | `timedOut: true`, `exitCode: null`; no `sleep` process left inside; a `nohup` job started earlier still runs | — | Live |
| AC-006 | REQ-007 | SCN-001 | A run with a ready computer; the user clicks Open computer | The Computers tab shows the computer's tile and connects; View sends no input; Control types into Chromium; another run's view shows its own computers | Removed computer → tile says gone | Live + web tests |
| AC-009 | REQ-010 | SCN-005 | New base image | Chromium starts with the new switch; Docker nodes behave as before; no `mobile-safe` in either repository's code | — | Image repo checks + live |
| AC-010 | REQ-011 | SCN-004 | Node data with a sandbox record, a running sandbox container, a `sandbox: true` peer, two result folders and the old setting key | First start: container and peer gone, records file gone, folders under `computers/` with their files, key renamed with its value; a second start changes nothing; no data → nothing happens | An unreadable file is left as it is and reported | Unit (fixtures per shape) + live with seeded data |
| AC-011 | REQ-012 | — | Skills PR | `autobyteus-computers` exists, `autobyteus-sandboxes` removed, stale lines gone | — | Review |
| AC-012 | REQ-013 | — | Ticket docs | Security statement present and matches the built behavior | — | Review |

## Relevant Scenarios And Journeys

| ID | Kind | Actor | Goal | Trigger | Start | Steps | Outcome | Alternate | Validity | Evidence | REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Agent + Studio user | Browse with a login | Agent's task | macOS, Docker Desktop | create → drive Chromium with `run_in_computer` → login page → user opens the tile, Control, logs in → agent sees the login gone, continues → destroy | Task done, computer gone | Expiry removes it; timeouts stop commands | Supported Normal Scenario | Founder 2026-12-07 | REQ-002..007 / AC-002, 005, 006 |
| SCN-003 | System | Agent | Evaluate an agent package | Agent's task | Same | create with `autobyteus` → delegate to its node → read results → destroy | As today's sandbox | — | Supported Normal Scenario | 581 | REQ-003 / AC-003 |
| SCN-004 | Operational | Node | No leftovers | destroy, expiry, start, upgrade | — | removal paths; upgrade per DEC-004 | Nothing left but folders | — | Supported Normal Scenario | 581 | REQ-005, 011 / AC-004, 010 |
| SCN-005 | Operational | Maintainer | Clean base image | Ticket | — | change switch → checks → publish (founder's word) → product pin | Chromium starts in computers by the clear switch | — | Supported Normal Scenario | Founder D3 | REQ-010 / AC-009 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, small: computer tiles in the existing tab, renamed Computers (same look and states as the node desktop
  tile, plus "gone"), and an **Open computer** action on the `create_computer` call.
- Linked UI/UX supplement, runnable reference, design repository, Product ticket: `N/A`: no new visual design
  (DEC-007).
- Product decisions that need the user: DEC-007 (reuse), DEC-009 (tab name).

## Quality And Non-Functional Requirements

| ID | REQ / AC | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, REQ-004 | Performance | A plain computer is ready within 30 s | Image already pulled, this Mac | Live timing |
| QR-002 | REQ-003 | Performance | A computer with AutoByteus within today's sandbox bound (90 s) | Image pulled | Live timing |
| QR-003 | REQ-007 | Security | Screen ports only on the host's loopback; streams only through the node's gate | — | Live + unit |
| QR-004 | REQ-002 | Security | Nothing credential-like enters a plain computer (environment, mounts, files) | — | Inspection in live test |

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`: the sandbox records file, peers rows marked `sandbox`, labels of running
  containers.
- Must be preserved: every other peers row; sandbox workspace and run-memory folders (results).
- Acceptable loss: running sandboxes at upgrade (they would be removed at that start anyway).
- Unknowns: none known.

## External Contracts And Dependencies

| Dependency | Required Behavior | Authority | Risk |
| --- | --- | --- | --- |
| `AutoByteus/browser-docker` | New version with the clear switch, both variants, two architectures | Its `RELEASE.md` | Publish needs the founder's word |
| Docker Desktop on macOS | `run`, `exec`, `rm`, loopback port publish | 581 | Unchanged |
| `AutoByteus/autobyteus-skills` | PR with the new skill | Its repo | — |

## Supplemental Artifacts

| Path | Purpose | REQ / AC | Status | Approval |
| --- | --- | --- | --- | --- |
| [data-contract.md](data-contract.md) | Every field of tools, stream, records | All | Draft | With these requirements |
| [investigation-notes.md](investigation-notes.md) | Evidence | All | Current | — |
| [follow-ups.md](follow-ups.md) | Ticket 2 and later work | — | Current | FU-739-01 founder-decided |
| [rename-inventory.md](rename-inventory.md) | Every place the concept is renamed, and the other meanings kept | REQ-001, AC-001 | Current | With these requirements |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-002 | Docker nodes are unaffected by removing the `mobile-safe` check | REQ-010 | Launcher code: nodes run with `SYS_ADMIN` + `seccomp=unconfined`, never `mobile-safe` (investigation notes §5); image release checks confirm | Supported by evidence |
| ASM-003 | Studio sees a run's `create_computer` / `destroy_computer` results (to refresh the tab and for Open computer) | REQ-007 | `agentActivityStore` keeps each run's tool activities with results (investigation notes §5) | Supported by evidence |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Name | Vocabulary | Two names vs one family | One family, AutoByteus optional | Founder | Decided 2026-12-07 |
| DEC-002 | How the user unblocks the agent | Simplicity | A waiting tool vs the screen itself | The screen is the communication; the agent checks the page | Founder | Decided 2026-12-07 |
| DEC-003 | Chromium switch | Clean code | (a) reuse `mobile-safe`, (b) clear switch, (c) privileges | (b), whatever the cost | Founder | Decided 2026-12-07 |
| DEC-004 | Upgrade leftovers | Stored data | (A) sealed migration; (B) no transition code | A: DESIGN.md rule 10 and the Data Migration Guideline §3 require stored names to follow a rename that removes a wrong meaning | Founder | Approved 2026-12-07 ("renaming should be complete … we don't leave any confusing names") |
| DEC-007 | Studio screen design | Effort | New design round vs reuse the node desktop tile in the VNC Viewer tab | Reuse; Open computer is a shortcut to the tab | Founder | Taken as recommended on the PM's instruction 2026-12-07; founder may change |
| DEC-008 | Publishing the new base image and the server release | Release rules | — | Only on the founder's word, at the end | Founder | Approved 2026-12-08 for the base image only (`autobyteus/chrome-vnc` 1.5.0 and 1.5.0-zh, amd64 and arm64, moving `latest` and `zh`), relayed by the PM with his words: "Of course publish immediately is there a doubt". His yes covers the publish; his question did not mention Chromium's `--no-sandbox` warning bar, so it is not his approval of shipping with the bar. Publishing as is (the bar left for FU-739-07, 1.5.1) is the Solution Designer's decision on its own recommendation; the PM has told the founder about the bar and will pass on any answer. No product release |
| DEC-009 | Tab name | Clarity | "VNC Viewer", "Desktop", "Computers" | "Computers": it matches `create_computer`, and "Desktop" collides with the AutoByteus desktop app. Same label in Studio and on the phone; the call's action reads "Open computer" | Founder | Revised 2026-12-07 to "Computers" (the founder's question, the PM's recommendation, relayed by the PM); founder may still change it |
| DEC-011 | Lifetime of a computer | Simplicity; resources (6 GB each) | (A) `lifetimeMinutes` as today; (B) fixed lifetime; (C) idle removal | C: removed 30 minutes after the last use: a command, Control-mode input, or for a computer with AutoByteus a request from its node (revised 2026-12-07 for ARCH-REV-001 AR-001: delegated work is that kind's main use); no up-front lifetime, no hard maximum. The agent no longer guesses; active work and logins are never cut off | Solution Designer (the founder left it to the SD: "you will decide") | Decided 2026-12-07 |
| DEC-012 | Evidence for AC-003's Codex turn on a computer's node (API/E2E round 1, code `e180c02607`) | The test vault's OpenAI key is expired (`401 expired_secret_key`); only the founder can renew it | (a) founder renews the key, rerun CMP-01; (b) accept on other evidence; (c) user-only check at delivery | (b). Risk is low and bounded: IMP-09 proved the relay carries a Codex model call to OpenAI and back (OpenAI's own 401 returned), and native, Claude and Grok turns completed through the same relay; 581 API-L01 (runs 5, 6, `7296a698d6`) completed a real Codex turn through this relay code, which 739 only renames. Unverified scope: one Codex turn completing with paid inference through the relay on 739's code. Not taken: (a), which needs the founder to renew a credential | Solution Designer | Decided 2026-12-08 |
| DEC-010 | Split into two tickets | Size, order | One ticket vs foundation first, applications next | Foundation first | Founder | Decided 2026-12-07 |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001, UC-004 | BEH-001 | AC-001 | SCN-001, SCN-003 |
| REQ-002 | UC-001 | BEH-002, BEH-004 | AC-002 | SCN-001 |
| REQ-003 | UC-004 | BEH-003 | AC-003 | SCN-003 |
| REQ-004 | UC-001 | BEH-004 | AC-002 | SCN-001 |
| REQ-005 | UC-001, UC-005 | BEH-010 | AC-004 | SCN-004 |
| REQ-006 | UC-001 | BEH-005 | AC-005 | SCN-001 |
| REQ-007 | UC-002 | BEH-006 | AC-006 | SCN-001 |
| REQ-010 | UC-006 | BEH-009 | AC-009 | SCN-005 |
| REQ-011 | UC-005 | BEH-010 | AC-010 | SCN-004 |
| REQ-012 | UC-007 | — | AC-011 | SCN-001, SCN-003 |
| REQ-013 | — | — | AC-012 | — |

## Architecture Phase Input

- Scenarios to map: SCN-001, SCN-003, SCN-004, SCN-005.
- Constraints: the data contract; DESIGN.md rules 8 (clean cut), 9 (same release), 13 (contract first), 15
  (one vocabulary), 16 (visible dependencies); the image repo's release guide.
- Deferred to design: the Studio tiles and how a run's computers are known (ASM-003); the shared viewer limit;
  where the plain computer's image reference comes from at runtime (`system-level.json`); the order across the two
  repositories (image first, then product pin).
- Ticket 2 must be able to build on this without reshaping it: keep the screen pipe and the computer records
  general (no Studio-only assumptions in the server).
- Technical facts to verify: ASM-002, ASM-003.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `Yes`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A` (reuse, DEC-007)
- Material assumptions and decisions are visible: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (SR-006)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
