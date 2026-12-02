# Requirements Document

## Document Status

- Status: `Ready for Approval`
- Current solution revision ID: `SR-001`
- Package identifier: `applications-catalog`
- Request / ticket: Task autobyteus-46 (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), at the autobyteus-36 Solution Designer's request on Ryan's direction (2026-12-02)
- Requirements owner: Solution Designer (software engineering team)
- Date: 2026-12-02
- Approved by and reference: pending (DEC-001 needs Ryan)
- Exact approved requirements baseline / solution revision: pending
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: an application can be installed only from a local path or a public GitHub link the user must already know; a GitHub link installs every application in the repository (FW-003). There is no list of available applications.
- Affected actors or systems: the node owner; the node; AutoByteus as catalog maintainer; application developers.
- Desired outcome: with Applications on, Settings shows the applications AutoByteus offers, from a list AutoByteus signs; the owner installs, updates and removes one there. Each entry points to one released package in the application's own repository. Adding an application is a catalog change, not an AutoByteus change.
- Observable definition of success: from the list, an owner installs a test application, opens its setup page, saves configuration (including a secret), updates it to a newer version with the configuration intact, and removes it with its secret gone from the vault.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-005 | Install by path or GitHub link only | Still available, below the list, for developers | Its behavior, including installing every application in a GitHub repo | Notes BEH-001 |
| BEH-002 | User | SCN-001 | Installed apps show in Applications with setup | Catalog-installed apps show the same way | Setup, configuration, launch | Notes BEH-002 |
| BEH-003 | User | SCN-003 | Package removal removes the apps' vault secrets, keeps data | Catalog Remove follows the same rule | Removal rules | Notes BEH-003 |
| BEH-005 | System | SCN-001, SCN-002 | Import runs no install script, build or dependency install | Same for catalog install and update | Import rule | Notes BEH-005 |
| BEH-006 | User | SCN-001..SCN-004, SCN-006 | No current supported behavior | Signed list of available applications with Install, Update, Remove (target trigger: Settings → Applications, with Applications on) | — | Notes BEH-006 |
| BEH-004 | User | — | Extensions list and catalog | Unchanged | Extensions behavior and its catalog contract | Notes BEH-004 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Node owner (desktop app) | Find and install applications | List, Install, Update, Remove | Owner credential |
| Node | Install only what AutoByteus signed | Verify list signature and package checksum | Works offline for installed apps |
| AutoByteus (Ryan) | Maintain and sign the list | Adding an entry needs no app release | Releases and keys on Ryan's word |
| Application developer | Release a package from own repository | Entry points at it | Path/link import remains for development |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Owner sees the available applications (Applications on) | SCN-001, SCN-004, SCN-006 |
| UC-002 | Owner installs an application from the list | SCN-001 |
| UC-003 | Owner updates an installed application when the list has a higher version | SCN-002 |
| UC-004 | Owner removes an application installed from the list | SCN-003 |
| UC-005 | AutoByteus adds an application to the list by a catalog change only | SCN-007 |
| UC-006 | Developer still installs by path or GitHub link | SCN-005 |

### Out Of Scope

- Paid applications, third-party catalogs, reviews, ratings, search, categories.
- Changing the application manifest (v5), SDK or backend contracts, or the devkit (autobyteus-45 owns publishing outside the repo).
- Changing the Extensions contract or its behavior (shared code must keep it unchanged).
- Owner-only guarding of the existing path/link import, reload and remove (FU-001).
- Deleting an application's data on Remove (today's rule keeps it).
- Automatic background updates.
- Lead Radar's own release (autobyteus-36).

### Non-Goals

- A catalog for many hundreds of applications (size and paging tuned for tens).
- Running applications on a node that has Applications off.

### Preserved Behavior Boundary

BEH-001, BEH-002, BEH-003, BEH-004, BEH-005; REQ-011, REQ-012. Cross-cutting: an installed application keeps working with no internet and whatever the list's state.

### Prerequisites

None. (autobyteus-45 is parallel: the catalog accepts any released archive in the contract below; Lead Radar's entry waits for its release, not this ticket.)

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | With Applications on, Settings has an Applications section listing every application the verified list offers, each with icon, name, description, publisher and version, and its state (not installed, installed with version, update available, cannot run on this AutoByteus, busy, failed with reason). With Applications off, the section says so and points to the toggle. | BEH-006 | Must | User direction | N/A | Task; DEC-007 |
| REQ-002 | The list is a file AutoByteus signs (Ed25519, public key built into AutoByteus). The node fetches it when the section opens and at the start of Install and Update, each fetch bounded at 10 s; a list that does not verify is not used. | BEH-006 | Must | Same trust as Extensions | Extensions catalog in production | DEC-001, DEC-002 |
| REQ-003 | Each entry names one application (id, name, description, publisher, version, icon, optional translations of name and description, the contract versions it needs) and one released package (HTTPS URL and SHA-256) from the application's own repository. A new application or version is a list change only. | BEH-006 | Must | Grows without AutoByteus releases | N/A | DEC-003, DEC-008, DEC-009 |
| REQ-004 | Install downloads the entry's package, refuses it unless its SHA-256 matches, unpacks only plain files and folders inside the target, and accepts it only if it holds exactly one application, whose id is the entry's, valid by today's validation. Nothing from the package runs during install (no scripts, builds or dependency installs). | BEH-005, BEH-006 | Must | Integrity; FW-003 | N/A | DEC-005 |
| REQ-005 | After install the application appears in Applications as any installed application, with its setup page and configuration. | BEH-002 | Must | User direction | N/A | Task outcome 1 |
| REQ-006 | Update is offered when the list's version of an installed application is higher (semantic version). Update keeps the application's identity, so its data, setup, configuration values and secrets stay. A failed update leaves the previous version installed and working, with the reason shown. | BEH-006 | Must | Task outcome 4 | Identity derivation read (notes) | DEC-004, DEC-011 |
| REQ-007 | Remove follows today's package-removal rules: the application leaves Applications, its vault secrets are removed, its other data is kept. The confirmation says so. | BEH-003 | Must | Task outcome 4 | N/A | DEC-013 |
| REQ-008 | When the list cannot be reached, the section says so, still shows installed applications (with their installed version) and allows Remove; Install and Update are unavailable. When the list does not verify, the section warns and allows no Install or Update. | BEH-006 | Must | No-internet node | Extensions behavior | DEC-002 |
| REQ-009 | An entry whose contract versions this AutoByteus does not support shows "Needs a newer AutoByteus" (or not supported) and cannot be installed or updated to. | BEH-006 | Must | Safe growth | N/A | DEC-009 |
| REQ-010 | Listing, Install, Update and Remove from the list are owner actions: other credentials are refused. | BEH-006 | Must | Installs code on the node | Access model NA-7 | DEC-006 |
| REQ-011 | Install by local path or GitHub link stays available, unchanged, in the same section below the list. | BEH-001 | Must | Developers | N/A | Task outcome 5 |
| REQ-012 | Extensions behave exactly as before. | BEH-004 | Must | Shared code | N/A | Scope |
| REQ-013 | A developer can point a node at another signed list and key through the node's environment, read once at startup (as for Extensions), to test an entry before release. | BEH-006 | Must | Prove with a test entry; app developers | Extensions override | DEC-012 |
| REQ-014 | One lifecycle action per application at a time; the card shows it busy meanwhile. | BEH-006 | Must | Consistency | Transitions serialized (notes) | DEC-011 |
| REQ-015 | The catalog maintenance (where the list lives, how an entry's package is checked and the list signed and released) is documented, with the released package format an application's repository must produce. | BEH-006 | Must | Adding an entry is a catalog change; autobyteus-36/-45 need the format | N/A | DEC-001, DEC-005 |

## Acceptance Criteria

| AC ID | Requirement IDs | Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002, REQ-003 | SCN-001 | Applications on; a verified test list with two entries | Settings → Applications shows both cards with icon, name, description, publisher, version, Install | — | Server unit (list reading); web component; rendered check |
| AC-002 | REQ-004, REQ-005 | SCN-001 | AC-001; click Install | The application appears in Applications; its setup page opens; only that one application is installed | — | Server integration with a real archive; rendered check |
| AC-003 | REQ-004 | SCN-001 | Package bytes differ from the SHA-256 | Install refused with a reason; nothing installed | Also: archive with a link or `..` entry, two applications, a different id, an invalid bundle → refused, nothing installed | Server unit/integration |
| AC-004 | REQ-006 | SCN-002 | Installed 1.0.0 with saved configuration (a text value and a secret) and setup; list now has 1.1.0 | Card shows Update; after Update, version 1.1.0, configuration value and secret still set, setup intact, app data intact | Update whose package fails the check or validation → previous version still installed and opens; reason shown | Server integration; evidence of config/secret before and after |
| AC-005 | REQ-007 | SCN-003 | Installed from the list with a secret saved | Remove (after confirmation) → gone from Applications; its vault entry removed; card back to Install | — | Server integration (vault entry absent); rendered check |
| AC-006 | REQ-008 | SCN-004 | List URL unreachable | Section says the list cannot be reached; installed apps shown with Remove; no Install/Update; installed apps open normally | List with a bad signature → warning, no Install/Update | Server unit; web component |
| AC-007 | REQ-009 | SCN-006 | Entry needs an unsupported contract version | Card says it needs a newer AutoByteus; Install not offered; server refuses a direct install request | — | Server unit; web component |
| AC-008 | REQ-010 | SCN-001 | Phone credential | List/Install/Update/Remove refused `NODE_ROUTE_NOT_PERMITTED` | — | Server unit/E2E |
| AC-009 | REQ-011 | SCN-005 | Developer imports a local package path | Works as before, in the same section | — | Existing tests stay green; rendered check |
| AC-010 | REQ-012 | — | Extensions page and catalog | Unchanged behavior | — | Existing extension tests green |
| AC-011 | REQ-001 | SCN-001 | Applications off | Section shows "Applications is off" and a link to turn it on; no list | — | Web component |
| AC-012 | REQ-013 | SCN-007 | Environment points at a test list signed with a test key | The node uses that list | Without override, the built-in URL/key | Server unit |
| AC-013 | REQ-014 | SCN-002 | Install/Update/Remove in progress | Card busy; a second action on the same app refused | — | Server unit; web component |
| AC-014 | REQ-015 | SCN-007 | Docs | Module doc and catalog maintenance doc describe the list, entry format, package format, signing and release | — | Docs review |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator | Goal Or Event | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence / Decision | Related REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Owner | Install an application | Settings → Applications | Applications on, online | Open section → list loads → Install → busy → installed → Open/setup | App in Applications with setup | Check fails → reason, nothing installed | Supported Normal Scenario | Task outcome 1, 3 | REQ-001..005, 010; AC-001..003, 008 |
| SCN-002 | User | Owner | Update | Same | Installed, list has higher version | Update → busy → new version | Data/config/secrets kept | Fails → old version kept, reason | Supported Normal Scenario | Task outcome 4 | REQ-006, 014; AC-004, 013 |
| SCN-003 | User | Owner | Remove | Same | Installed from list | Remove → confirm → removed | Secrets removed, data kept | — | Supported Normal Scenario | Task outcome 4 | REQ-007; AC-005 |
| SCN-004 | User | Owner | Use AutoByteus without internet | Same | No network | Open section | Installed shown; "cannot reach the list" | Bad signature → warning | Supported Explicit Edge Scenario | Task "what happens on a node with no internet" | REQ-008; AC-006 |
| SCN-005 | User | Developer | Install own build | Same section, path/link | — | As today | As today | As today | Supported Normal Scenario | Task outcome 5 | REQ-011; AC-009 |
| SCN-006 | User | Owner | See an app this AutoByteus cannot run | Same | Entry needs newer contract | — | "Needs a newer AutoByteus" | — | Supported Explicit Edge Scenario | Safe growth of the list | REQ-009; AC-007 |
| SCN-007 | Operational | AutoByteus maintainer / developer | Add an entry; test a list | Catalog repository; node environment | Released package | Add entry → check → sign → release (on Ryan's word); developer sets override | Nodes show it at next open | — | Supported Normal Scenario | Task outcome 2 | REQ-003, 013, 015; AC-012, 014 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX supplement: N/A — not applicable (no Product Design requested; Extensions page is the visual model)
- Product ticket / design repo / confirmation: N/A — not applicable
- Required screens and states: Settings → Applications (renamed from Application Packages): header, Applications-off note, list state banners (unreachable, unverified), loading, empty list ("No applications are offered yet"), cards (icon, name, publisher, version, description, state, Install / Update / Remove / Open, busy, failed reason), Remove confirmation, then "Install from a folder or GitHub link" (today's import and package rows for path/link installs). Localized en and zh-CN.
- Product decisions that need the user: none beyond DEC-001 (layout decided within direction, DEC-007).

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, REQ-004 | Security | Unsigned or mismatched data never installs; unpack refuses links, devices, absolute and `..` paths | Every install/update | Unit tests with crafted archives |
| QR-002 | REQ-002 | Reliability | Each list fetch ≤ 10 s; package download ≤ 5 min | — | Unit (timeout) |
| QR-003 | REQ-008 | Operability | Installed apps unaffected by list state | — | Integration |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes`
- Must be preserved: every existing package record and application; a catalog-installed application's data, setup, configuration and secrets across Update.
- Acceptable loss: none. On Remove, today's rule (secrets removed, data kept).
- Constraints: an AutoByteus downgrade does not understand catalog-installed rows (RSK-001, accepted).
- Unknowns: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Catalog repository and signing key | Hosts the signed list; signs on release | DEC-001 | Where does the list live and which key signs it? | Owner actions (repo, key); security of the signing key; the future marketplace (Ryan, 2026-12-02: a marketplace on autobyteus.com where people publish and sell apps) | **A.** New repo `AutoByteus/autobyteus-applications` with its own key (Ryan creates the repo, runs the key setup script, sets the secret; AutoByteus builds in a second public key). **B.** The Extensions repository and key. | First recommendation was B (same trust level, no ceremony). Revised after Ryan's marketplace vision: the applications key is the one a marketplace on autobyteus.com would later sign with, on a web server; keeping it separate means moving it there never exposes the key that vouches for extensions, and the two can be rotated apart. **Recommend A.** | Ryan | Needs user |
| Application's own repository release | Publishes the package archive (format REQ-015) | autobyteus-45 | Lead Radar not yet released |
| GitHub release downloads | Reachable over HTTPS | Extensions | Offline handled (REQ-008) |

## Supplemental Artifacts

| Artifact Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| Task context `framework-task-proposals-application-distribution.md` | Direction input | all | Input | Not behavior-defining |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Application packages are platform-independent (prebuilt JS + assets) | No platform field needed | Bundle contract (Node ESM, self-contained) | Holds |
| ASM-002 | Tens of entries, icons small | Icon inside the list file | Non-goal | Holds |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Where does the list live and which key signs it? | Owner actions (repo, key); security of the signing key | **A.** New repo `AutoByteus/autobyteus-applications` with a new key: Ryan creates the repo, runs the key setup script on his Mac, sets the secret; AutoByteus builds in a second public key. **B.** The existing `AutoByteus/autobyteus-extensions` repository and its key: `applications-catalog.json` + `.sig` added to the same `catalog` release, signed by the same workflow with the same secret; the public key already built in. No new repo or key. | Both lists vouch for the same thing (code AutoByteus allows onto a node) at the same trust level, so a second key adds a ceremony without reducing what a compromise would allow. B reuses the checked tooling and the key already in every AutoByteus, needs no owner action beyond the release word Ryan gives anyway, and the two lists stay separate files with different top-level fields, so one can never be read as the other. Cost of B: the repository's name says "extensions" (its README gets an Applications section). **Recommend B.** A stays possible later as a coordinated key change. | Ryan | Needs user |
| DEC-002 | No internet / list problems | Offline nodes | Extensions behavior | Same as Extensions: installed apps unaffected; unreachable → note, Remove only; unverified → warning; Install/Update fetch first and refuse unless verified | Solution Designer | Decided |
| DEC-003 | Where do version and publisher live? | Manifest v5 rejects unknown keys | Change manifest (contract change, autobyteus-45 area) vs entry | Entry and the install record carry them; manifest unchanged | Solution Designer | Decided |
| DEC-004 | Identity of a catalog install | Data survives update | Canonical ID = package ID + local ID | One package identity per entry id, independent of version | Solution Designer | Decided |
| DEC-005 | Package format | One app per entry | Devkit output is `dist/importable-package/applications/<id>/` | A `.tar.gz` of the importable package root holding exactly `applications/<id>/`; id equals the entry's | Solution Designer | Decided |
| DEC-006 | Who may use it | Installs code | Extensions are owner-only | Owner only | Solution Designer | Decided |
| DEC-007 | Where the list appears | Visible layout | Settings (Task title), Extensions as model | Settings → Applications (the renamed Application Packages section): list first, path/link import below; Applications-off note links to the toggle | Solution Designer | Decided |
| DEC-008 | Translations | App is en + zh-CN | Extensions entries carry translations | Optional translations of name/description in the entry | Solution Designer | Decided |
| DEC-009 | Growth of contract versions | Older AutoByteus must not install what it cannot run | Exact versions today | Entry declares the manifest, frontend SDK and backend contract versions; unsupported → "Needs a newer AutoByteus", no Install | Solution Designer | Decided |
| DEC-010 | Same app also imported by path/link | Duplicate | Different package identities | Separate installs; the card reflects only its own install | Solution Designer | Decided |
| DEC-011 | Update/failed update/concurrency | Consistency | Transition service serializes, rolls back | One action per app; failed update keeps old version | Solution Designer | Decided |
| DEC-012 | Testing before release | Prove with a test entry; app developers | Extensions env override | `AUTOBYTEUS_APPLICATIONS_CATALOG_URL` and `…_PUBLIC_KEY`, read at startup | Solution Designer | Decided |
| DEC-013 | Remove and data | Today keeps data | Task: today's rules | Keep today's rule; confirmation states it | Solution Designer | Decided |
| DEC-015 | Keep install by folder and by GitHub link? (Ryan asked 2026-12-02 whether the package import is still needed) | Removes existing behavior; developers must still be able to build their own apps | Folder install is what `autobyteus-app dev` Studio mode uses (`studio-application-client.ts`: `importApplicationPackage` `LOCAL_PATH`, then `reloadApplicationPackage`). GitHub link install is not used by the devkit or the developer guide; it installs a branch snapshot with no checksum or signature, every app in the repo (FW-003), extracts with system `tar` without link checks, and a phone can trigger it (FU-001). Applications is off by default (`application_capability.md`: initialized `false` when the catalog is empty), so no user has GitHub-installed apps (Ryan, 2026-12-02). | Keep folder install as a developer option inside the Applications section; remove GitHub link install completely (clean cut, no compatibility for old GitHub rows); no "package" wording in the UI. | Ryan | Decided by Ryan (2026-12-02: "there is actually no install from GitHub") |
| DEC-017 | Which URL does AutoByteus read the list from? | Moving the list to a marketplace later | GitHub release URL (as Extensions) vs a stable address on autobyteus.com | Ryan, 2026-12-02: "No need to involve AutoByteus.com for now", the marketplace is a future idea. Use the GitHub release URL of the catalog repository, built in as one constant with the developer override; a later move to a marketplace changes that constant in an AutoByteus release. | Ryan | Decided by Ryan |
| DEC-018 | Prepare the list format for a marketplace | Identity can never change later without losing app data; a marketplace adds fields | Canonical application ID is built from the package ID (data folder) | Application identity in the list is `<publisher id>/<app id>` from day one (many publishers, no name clashes); the list file carries a format version, and readers ignore fields they do not know, so price, license or paid-download fields can be added later; install takes an entry and its bytes, so a paid download only changes how the bytes are fetched. Accounts, payment, licenses, an upload portal and stronger isolation of app backends are later Tasks. | Solution Designer | Decided |
| DEC-016 | How does a user use an app another person built? (Ryan, 2026-12-02) | The list grows from other people's apps; a user may want an app that is not (yet) in the list | (1) The developer asks AutoByteus to add an entry to the list pointing at the released package in his own repository; AutoByteus checks it, signs and releases the list. (2) Direct share: the developer sends the released package file (`.tar.gz`); the user installs it from file in the developer part, with the catalog's safe-unpack and one-application checks but no signature, after a warning that AutoByteus has not checked it. (Industry: VS Code Marketplace + "Install from VSIX"; Obsidian community list by pull request + manual install.) | Recommend both: (1) is the normal path and needs no code beyond this ticket (entries may point at any repository); (2) is small (reuses the install checks) and replaces what the GitHub link did, more safely. Third-party catalogs stay out of scope. | Ryan | Needs user |
| DEC-014 | First release of the list | Until a list is released, every node shows "cannot reach the list"; releasing needs Ryan's word | Repo README rule "Nothing is released without the founder's word" | Release an empty list (`{ "applications": [] }`) when this ticket is delivered, so nodes show "No applications are offered yet"; Lead Radar's entry is added in a later catalog release once its package is released. Test entries are never released; they are proven with the developer override (REQ-013). Delivery asks Ryan for the word before the release run. | Ryan (at delivery) | Needs user (at delivery) |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-006 | AC-001, AC-011 | SCN-001 |
| REQ-002 | UC-001 | BEH-006 | AC-001 | SCN-001 |
| REQ-003 | UC-001, UC-005 | BEH-006 | AC-001 | SCN-001, SCN-007 |
| REQ-004 | UC-002 | BEH-005 | AC-002, AC-003 | SCN-001 |
| REQ-005 | UC-002 | BEH-002 | AC-002 | SCN-001 |
| REQ-006 | UC-003 | BEH-006 | AC-004 | SCN-002 |
| REQ-007 | UC-004 | BEH-003 | AC-005 | SCN-003 |
| REQ-008 | UC-001 | BEH-006 | AC-006 | SCN-004 |
| REQ-009 | UC-001 | BEH-006 | AC-007 | SCN-006 |
| REQ-010 | UC-002..004 | BEH-006 | AC-008 | SCN-001 |
| REQ-011 | UC-006 | BEH-001 | AC-009 | SCN-005 |
| REQ-012 | — | BEH-004 | AC-010 | — |
| REQ-013 | UC-005 | BEH-006 | AC-012 | SCN-007 |
| REQ-014 | UC-002..004 | BEH-006 | AC-013 | SCN-002 |
| REQ-015 | UC-005 | BEH-006 | AC-014 | SCN-007 |

## Architecture Phase Input

- Approved scenario IDs: SCN-001..SCN-007.
- Constraints: Extensions unchanged; manifest unchanged; transitions through `ApplicationCatalogTransitionService`; owner-only; prebuilt-only import.
- Deferred to architecture: icon delivery; shared signed-list code; install folder; registry row shape; GraphQL shape; web store/components; catalog repo workflow change.
- Technical facts to verify: update via transition with file swap and rollback; secrets removal on catalog Remove; semantic-version compare.
- Risks: RSK-001, RSK-002.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: DEC-001 (Ryan)

### Approved Basis Ready For Design

- Approval recorded: `No`
- Exact requirements and supplement approval basis recorded: `No`
- Approved requirements package ready for architecture design: `No`
- Remaining blocker: Ryan's answer on DEC-001
