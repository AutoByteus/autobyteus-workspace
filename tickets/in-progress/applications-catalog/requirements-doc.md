# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-006` (requirements revised at SR-004: REQ-003 format version replaced by per-entry `requires`, listing vocabulary for REQ-002, DEC-012; at SR-006: the "Install it yourself" rows show no version)
- Package identifier: `applications-catalog`
- Request / ticket: Task autobyteus-46 (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), at the autobyteus-36 Solution Designer's request on Ryan's direction (2026-12-02)
- Requirements owner: Solution Designer (software engineering team)
- Date: 2026-12-02
- Approved by and reference: `User` (Ryan), in the Solution Designer's conversation, 2026-12-02: "I like your suggestion 1 2 3" (DEC-001 A, DEC-016 yes, DEC-014 yes), "Basically from the list, install from a folder and install from a file, this is how you planned?" → confirmed, then "as long as the bigger direction is correct you can continue". Earlier in the same conversation: GitHub link install removed (DEC-015), autobyteus.com not involved now (DEC-017).
- Exact approved requirements baseline / solution revision: this document at SR-006 (SR-002 approved by Ryan; SR-004 and SR-006 amendments approved by the Solution Designer within that direction, Ryan informed — see SR-004, SR-006)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: an application can be installed only from a local path or a public GitHub link the user must already know; a GitHub link installs whatever is on the default branch, every application in the repository (FW-003), with no checksum or signature, and a phone credential can trigger it. There is no list of available applications.
- Affected actors or systems: the node owner; the node; AutoByteus as list maintainer; application developers; people who receive an application from its developer.
- Desired outcome: Settings → Applications (with Applications on) offers three ways to install, nothing else:
  1. **From the list**: the applications AutoByteus offers, from a list AutoByteus signs; Install, Update, Remove. Each entry points to one released package in the application's own repository. Adding an application is a list change, not an AutoByteus change.
  2. **From a folder** (developers): a built application folder on the node; Reload, Remove.
  3. **From a file**: a released application file someone sent, installed after a warning that AutoByteus has not checked it.
- Observable definition of success: from the list, an owner installs a test application, opens its setup page, saves configuration (including a secret), updates it to a newer version with the configuration intact, and removes it with its secret gone from the vault; a folder and a file install work; no GitHub link install exists; a phone cannot install or remove anything.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-005 | Settings → Application Packages: install by node path or GitHub link; any credential that reaches GraphQL | Folder install stays (owner only), in the "Install it yourself" part of Settings → Applications, with Reload and Remove; GitHub link install removed | Folder install behavior (the folder is linked, not copied; Reload re-reads it) | Notes BEH-001 |
| BEH-002 | User | SCN-001 | Installed apps show in Applications with setup | Apps from the list or a file show the same way | Setup, configuration, launch | Notes BEH-002 |
| BEH-003 | User | SCN-003 | Package removal removes the apps' vault secrets, keeps data | Every Remove follows the same rule | Removal rules | Notes BEH-003 |
| BEH-004 | User | — | Extensions list and catalog | Unchanged | Extensions behavior and its catalog contract | Notes BEH-004 |
| BEH-005 | System | SCN-001, SCN-002, SCN-008 | Import runs no install script, build or dependency install | Same for every install and update | Import rule | Notes BEH-005 |
| BEH-006 | User | SCN-001..SCN-004, SCN-006 | No current supported behavior | Signed list of available applications with Install, Update, Remove (target trigger: Settings → Applications, with Applications on) | — | Notes BEH-006 |
| BEH-007 | User | SCN-008 | No current supported behavior | Install a released application file sent by its developer (target trigger: "Install from a file") | — | DEC-016 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Node owner (desktop app) | Find and install applications | List, Install, Update, Remove; file install | Owner credential |
| Node | Install only what is checked | List signature, package checksum, safe unpack, one application | Installed apps work offline |
| AutoByteus (Ryan) | Maintain and sign the list | Adding an entry needs no AutoByteus release | Repository, key and releases on Ryan's word |
| Application developer | Build and release own app | Folder install while developing; release file for the list or for direct sharing | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Owner sees the available applications (Applications on) | SCN-001, SCN-004, SCN-006 |
| UC-002 | Owner installs an application from the list | SCN-001 |
| UC-003 | Owner updates an installed application when the list has a higher version | SCN-002 |
| UC-004 | Owner removes an installed application (any way it was installed) | SCN-003 |
| UC-005 | AutoByteus adds an application to the list by a list change only | SCN-007 |
| UC-006 | Developer installs and reloads an application from a folder | SCN-005 |
| UC-007 | Owner installs (or replaces) an application from a file someone sent | SCN-008 |
| UC-008 | GitHub link install is removed | SCN-005 |

### Out Of Scope

- Paid applications, accounts, licenses, a marketplace website, third-party lists, reviews, ratings, search, categories, an upload portal (later Tasks; DEC-018 keeps the list format open for them).
- Changing the application manifest (v5), SDKs, backend contract, or the devkit (autobyteus-45 owns building and publishing outside the repo).
- Changing the Extensions contract or its behavior.
- Deleting an application's data on Remove (today's rule keeps it).
- Automatic background updates.
- Isolating application backends from the node (needed before an open marketplace; later Task).
- Lead Radar's own release (autobyteus-36).

### Non-Goals

- A list for many hundreds of applications (tuned for tens).
- Running applications on a node that has Applications off.
- Compatibility with GitHub-installed packages (none exist: Applications is off by default; DEC-015).

### Preserved Behavior Boundary

BEH-002, BEH-003, BEH-004, BEH-005; the folder-install behavior in BEH-001; REQ-012. Cross-cutting: an installed application keeps working with no internet and whatever the list's state.

### Prerequisites

None. autobyteus-45 runs in parallel: the list accepts any released file in the format of REQ-015; Lead Radar's entry waits for its release, not this ticket.

Owner actions (not prerequisites; needed before delivery): OA-001 Ryan creates `AutoByteus/autobyteus-applications` and its signing key with the setup script the design provides (DEC-001); OA-002 Ryan's word for the first (empty) list release (DEC-014). Update 2026-12-03, Ryan: "whatever you can do then you'll do it … I will only do the stuff when you want me to step in … you are in control, you can plan and delegate": his word covers OA-001 (the Solution Designer runs the setup script in the team's environment, as in autobyteus-657) and OA-002 (the empty listing release at delivery). Ryan steps in only to back up the private key file (no agent opens it).

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

Vocabulary (SR-004, GLOSSARY.md): "the list" in this document is the **application listing**; one item in it is a **listing entry**, named by its **listing ID** `<publisher id>/<application id>`. "Catalog" keeps its existing meaning: the applications installed on the node.

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | With Applications on, Settings has an **Applications** section (replacing Application Packages; no "package" wording): first the list of available applications, each card with icon, name, description, publisher and version and its state (not installed; installed with version; update available; needs a newer AutoByteus; busy; failed with reason), then an "Install it yourself" part (REQ-011, REQ-016). With Applications off, the section says so and links to the switch. | BEH-006 | Must | User direction | N/A | Task; DEC-007 |
| REQ-002 | The list (the **application listing**) is a file signed with AutoByteus's applications key (Ed25519; its own key, the public half built into AutoByteus), published as `applications-listing.json` (with `applications-listing.json.sig`) on the fixed release `listing` of `AutoByteus/autobyteus-applications`. The node fetches it when the section opens and at the start of Install and Update, each fetch bounded at 10 s; a list that does not verify is not used. | BEH-006 | Must | Same trust model as Extensions; separate key | Extensions catalog in production | DEC-001, DEC-002, DEC-017 |
| REQ-003 | The listing file carries no file-level format version; instead each entry declares the contract versions it needs (`requires`), and an entry with a `requires` key the node does not know shows as "Needs a newer AutoByteus" instead of installing. Each entry names one application by `<publisher id>/<application id>` with name, description, publisher name, version, icon, optional translations of name and description, plus one released package (HTTPS URL and SHA-256) from the application's own repository. Fields a reader does not know are ignored. A new application or version is a list change only. | BEH-006 | Must | Grows without AutoByteus releases; ready for a marketplace | N/A | DEC-003, DEC-008, DEC-009, DEC-018 |
| REQ-004 | Install from the list downloads the entry's package, refuses it unless its SHA-256 matches, unpacks only plain files and folders inside its target, and accepts it only if it holds exactly one application, whose id is the entry's application id, valid by today's validation. Nothing from the package runs during install (no scripts, builds or dependency installs). | BEH-005, BEH-006 | Must | Integrity; FW-003 | N/A | DEC-005 |
| REQ-005 | After any install the application appears in Applications as any installed application, with its setup page and configuration. | BEH-002 | Must | User direction | N/A | Task outcome 1 |
| REQ-006 | Update is offered when the list's version of an installed application is higher (semantic version). Update keeps the application's identity, so its data, setup, configuration values and secrets stay. A failed update leaves the previous version installed and working, with the reason shown. | BEH-006 | Must | Task outcome 4 | Identity derivation read (notes) | DEC-004, DEC-011 |
| REQ-007 | Remove (any install kind) follows today's package-removal rules: the application leaves Applications, its vault secrets are removed, its other data is kept. The confirmation says so. | BEH-003 | Must | Task outcome 4 | N/A | DEC-013 |
| REQ-008 | When the list cannot be reached, the section says so and still shows installed applications (with their version) with Remove; Install and Update from the list are unavailable. When the list does not verify, the section warns and allows no Install or Update from it. Folder and file installs work either way. | BEH-006 | Must | No-internet node | Extensions behavior | DEC-002 |
| REQ-009 | An entry whose contract versions this AutoByteus does not support shows "Needs a newer AutoByteus" and cannot be installed or updated to. | BEH-006 | Must | Safe growth | N/A | DEC-009 |
| REQ-010 | Every install, update, reload and remove of an application (list, folder, file) and the list itself are owner actions: other credentials are refused with `NODE_ROUTE_NOT_PERMITTED`. | BEH-001, BEH-006, BEH-007 | Must | Installs code on the node; closes FU-001 | Access model NA-7 | DEC-006, DEC-019 |
| REQ-011 | Install from a folder stays for developers: a path on the node to a built application folder; the folder is used in place; Reload re-reads it; Remove. GitHub link install is removed (UI, API, server code, docs). | BEH-001 | Must | Developers; DEC-015 | N/A | DEC-015 |
| REQ-012 | Extensions behave exactly as before. | BEH-004 | Must | Shared code | N/A | Scope |
| REQ-013 | A developer can point a node at another signed list and key through the node's environment, read once at startup (as for Extensions), to test an entry before release. | BEH-006 | Must | Prove with a test entry | Extensions override | DEC-012 |
| REQ-014 | One lifecycle action per application at a time; its card or row shows it busy meanwhile. | BEH-006 | Must | Consistency | Transitions serialized (notes) | DEC-011 |
| REQ-015 | Documented: where the list lives, its format, how an entry's package is checked and the list signed and released, the released package file format an application's repository produces (a `.tar.gz` holding exactly `applications/<id>/…`), and how to share an application as a file. | BEH-006, BEH-007 | Must | Adding an entry is a list change; autobyteus-36/-45 need the format | N/A | DEC-001, DEC-005 |
| REQ-016 | Install from a file: the owner picks a released application file on his computer (desktop app); it reaches the node whatever node the window uses; after a warning that AutoByteus has not checked it, it is installed with the same checks as REQ-004 except the list's checksum. Installing a file of an application already installed from a file replaces it (after a confirmation), keeping its identity and data as REQ-006. | BEH-007 | Must | Sharing an app outside the list | N/A | DEC-016, DEC-020 |

## Acceptance Criteria

| AC ID | Requirement IDs | Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002, REQ-003 | SCN-001 | Applications on; a verified test list with two entries | Settings → Applications shows both cards with icon, name, description, publisher, version, Install | — | Server unit (list reading); web component; rendered check |
| AC-002 | REQ-004, REQ-005 | SCN-001 | AC-001; Install | The application appears in Applications; its setup page opens; only that one application is installed | — | Server integration with a real archive; rendered check |
| AC-003 | REQ-004 | SCN-001 | Package bytes differ from the SHA-256 | Install refused with a reason; nothing installed | Archive with a link, device, absolute or `..` entry; two applications; a different id; an invalid bundle → refused, nothing installed | Server unit/integration |
| AC-004 | REQ-006 | SCN-002 | Installed 1.0.0 with saved configuration (a text value and a secret) and setup; the list now has 1.1.0 | Card shows Update; after Update: version 1.1.0, configuration value and secret still set, setup intact, app data intact | Update whose package fails a check → previous version still installed and opens; reason shown | Server integration; evidence of configuration and secret before and after |
| AC-005 | REQ-007 | SCN-003 | Installed from the list with a secret saved | Remove (after confirmation) → gone from Applications; its vault entry removed; card back to Install | Same for a folder and a file install | Server integration (vault entry absent); rendered check |
| AC-006 | REQ-008 | SCN-004 | List URL unreachable | Section says the list cannot be reached; installed apps shown with Remove; no Install/Update; installed apps open normally; folder/file install still work | List with a bad signature → warning, no Install/Update | Server unit; web component |
| AC-007 | REQ-009 | SCN-006 | Entry needs an unsupported contract version | Card says it needs a newer AutoByteus; no Install; the server refuses a direct install request | — | Server unit; web component |
| AC-008 | REQ-010 | SCN-001, SCN-005, SCN-008 | Phone credential | List, install (list, folder, file), update, reload, remove refused `NODE_ROUTE_NOT_PERMITTED` | — | Server unit/E2E |
| AC-009 | REQ-011 | SCN-005 | Developer installs a folder path | Installed in place; Reload re-reads it; Remove works; no GitHub link field, option or API remains | — | Server tests; web component; rendered check |
| AC-010 | REQ-012 | — | Extensions page and catalog | Unchanged behavior | — | Existing extension tests green |
| AC-011 | REQ-001 | SCN-001 | Applications off | Section shows "Applications is off" and a link to the switch; no list | — | Web component |
| AC-012 | REQ-013 | SCN-007 | Environment points at a test list signed with a test key | The node uses that list | Without override, the built-in URL and key | Server unit |
| AC-013 | REQ-014 | SCN-002 | An action in progress | Busy shown; a second action on the same application refused | — | Server unit; web component |
| AC-014 | REQ-015 | SCN-007 | Docs | Module docs and the applications repository README describe the list, entry and package formats, signing, release, and file sharing | — | Docs review |
| AC-015 | REQ-016 | SCN-008 | A released application file on the desktop | Warning → Install → app appears with setup; a second file of the same application → confirm replace → new version, data and configuration kept | A file failing a check → refused, nothing installed; works for a Docker node window too | Server integration; web component; rendered check |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator | Goal Or Event | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence / Decision | Related REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Owner | Install an application | Settings → Applications | Applications on, online | Open section → list loads → Install → busy → installed → Open/setup | App in Applications with setup | Check fails → reason, nothing installed | Supported Normal Scenario | Task outcomes 1, 3 | REQ-001..005, 010; AC-001..003, 008 |
| SCN-002 | User | Owner | Update | Same | Installed; list has higher version | Update → busy → new version | Data, setup, configuration, secrets kept | Fails → old version kept, reason | Supported Normal Scenario | Task outcome 4 | REQ-006, 014; AC-004, 013 |
| SCN-003 | User | Owner | Remove | Same | Installed | Remove → confirm → removed | Secrets removed, data kept | — | Supported Normal Scenario | Task outcome 4 | REQ-007; AC-005 |
| SCN-004 | User | Owner | Use AutoByteus without internet | Same | No network | Open section | Installed shown; "cannot reach the list" | Bad signature → warning | Supported Explicit Edge Scenario | Task: "what happens on a node with no internet" | REQ-008; AC-006 |
| SCN-005 | User | Developer | Install own build | Same, "Install it yourself" → folder | Built folder on the node | Enter path → Install; rebuild → Reload | App in Applications | Invalid folder → reason | Supported Normal Scenario | Task outcome 5; DEC-015 | REQ-011; AC-009 |
| SCN-006 | User | Owner | See an app this AutoByteus cannot run | Same | Entry needs newer contract | — | "Needs a newer AutoByteus" | — | Supported Explicit Edge Scenario | Safe growth | REQ-009; AC-007 |
| SCN-007 | Operational | Maintainer / developer | Add an entry; test a list | Applications repository; node environment | Released package | Add entry → check → sign → release (Ryan's word); developer sets override | Nodes show it at next open | — | Supported Normal Scenario | Task outcome 2 | REQ-003, 013, 015; AC-012, 014 |
| SCN-008 | User | Owner | Use an app a developer sent | Same, "Install it yourself" → file | Released file on the desktop | Choose file → warning → Install | App in Applications | Fails a check → reason; same app again → replace | Supported Normal Scenario | Ryan, 2026-12-02 (DEC-016) | REQ-016, 010; AC-015, 008 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX supplement: N/A — not applicable (no Product Design requested; the Extensions page is the visual model)
- Product ticket / design repo / confirmation: N/A — not applicable
- Required screens and states: Settings → Applications: header; Applications-off note with link; list state banners (unreachable, unverified); loading; empty list ("No applications are offered yet"); cards (icon, name, publisher, version, description, state, Install / Update / Remove / Open, busy, failed reason); Remove confirmation (secrets removed, data kept); "Install it yourself": folder path field with Install, "Install from a file" with the unchecked warning and replace confirmation, and the rows of applications installed by folder or file (name: the folder name, or the application id for a file install; how it was installed; folder path or package file name; Reload for folders, Remove). These rows show no version: folder and file installs carry none (the manifest has no version; only listing entries do, DEC-003) (SR-006, CR-003). Localized en and zh-CN.
- Product decisions that need the user: none open.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, REQ-004, REQ-016 | Security | Unsigned or mismatched list data never installs; unpack refuses links, devices, absolute and `..` paths | Every install/update | Unit tests with crafted archives |
| QR-002 | REQ-002 | Reliability | Each list fetch ≤ 10 s; package download ≤ 5 min | — | Unit (timeout) |
| QR-003 | REQ-008 | Operability | Installed apps unaffected by list state | — | Integration |
| QR-004 | REQ-016 | Security | An uploaded file has a size limit and is refused beyond it | — | Unit |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes`
- Must be preserved: every folder-installed package record; an application's data, setup, configuration and secrets across Update and file replace.
- Acceptable loss: GitHub-installed package records and their folders (none exist; DEC-015). On Remove, today's rule (secrets removed, data kept).
- Constraints: an AutoByteus downgrade does not understand list- or file-installed rows (RSK-001, accepted).
- Unknowns: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| `AutoByteus/autobyteus-applications` and its signing key | Hosts the signed listing on release `listing`; signs on release | DEC-001; OA-001 | Created by Ryan (owner action) |
| Application's own repository release | Publishes the package file (REQ-015 format) | autobyteus-45 | Lead Radar not yet released |
| GitHub release downloads | Reachable over HTTPS | Extensions | Offline handled (REQ-008) |

## Supplemental Artifacts

| Artifact Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| Task context `framework-task-proposals-application-distribution.md` | Direction input | all | Input | Not behavior-defining |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Application packages are platform-independent (prebuilt JS and assets) | No platform field | Bundle contract (Node ESM, self-contained) | Holds |
| ASM-002 | Tens of entries, small icons | Icon inside the list file | Non-goal | Holds |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Where does the list live and which key signs it? | Owner actions; security of the key; future marketplace | A: new repo `AutoByteus/autobyteus-applications` + own key. B: the Extensions repository and key. | First recommended B (same trust level). Revised after Ryan's marketplace vision: the applications key is the one a future marketplace would sign with on a web server; a separate key never exposes the extensions key and rotates apart. Recommended A. | Ryan | Decided by Ryan: A |
| DEC-002 | No internet / list problems | Offline nodes | Extensions behavior | Installed apps unaffected; unreachable → note, Remove only; unverified → warning; Install/Update fetch first and refuse unless verified | Solution Designer | Decided |
| DEC-003 | Where do version and publisher live? | Manifest v5 rejects unknown keys | Manifest change (autobyteus-45 area) vs entry | Entry and the install record carry them; manifest unchanged | Solution Designer | Decided |
| DEC-004 | Identity of a list install | Data survives update | Canonical ID = package ID + local ID | One package identity per entry (`<publisher>/<app>`), independent of version | Solution Designer | Decided |
| DEC-005 | Package file format | One app per entry | Devkit output `dist/importable-package/applications/<id>/` | A `.tar.gz` of that root holding exactly `applications/<id>/` | Solution Designer | Decided |
| DEC-006 | Who may use the list | Installs code | Extensions are owner-only | Owner only | Solution Designer | Decided |
| DEC-007 | Where it appears | Visible layout | Settings (Task title), Extensions as model | Settings → Applications: list first, "Install it yourself" below; off-note links to the switch | Solution Designer | Decided (confirmed by Ryan's "this is how you planned?" exchange) |
| DEC-008 | Translations | App is en + zh-CN | Extensions entries carry translations | Optional translations of name/description | Solution Designer | Decided |
| DEC-009 | Growth of contract versions | Older AutoByteus must not install what it cannot run | Exact versions today | Entry declares manifest, frontend SDK and backend contract versions; unsupported → "Needs a newer AutoByteus" | Solution Designer | Decided |
| DEC-010 | Same app installed two ways | Duplicate | Different package identities | Separate installs; each card or row reflects its own install | Solution Designer | Decided |
| DEC-011 | Update, failure, concurrency | Consistency | Transition service serializes and rolls back | One action per app; failed update keeps old version | Solution Designer | Decided |
| DEC-012 | Testing before release | Prove with a test entry | Extensions env override | `AUTOBYTEUS_APPLICATIONS_LISTING_URL` and `AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY`, read at startup ("listing", because "catalog" already means the installed applications; SR-004) | Solution Designer | Decided |
| DEC-013 | Remove and data | Today keeps data | Task: today's rules | Keep; confirmation states it | Solution Designer | Decided |
| DEC-014 | First release of the list | Without a release every node shows "cannot reach the list" | Repo rule: nothing released without the founder's word | Release an empty list when this ticket is delivered; Lead Radar's entry in a later list release; test entries never released | Ryan | Decided by Ryan: yes (the release run itself still on his word at delivery, OA-002) |
| DEC-015 | Keep folder and GitHub link install? | Removes behavior | Folder install used by `autobyteus-app dev` Studio mode; GitHub link unused by devkit/guide, unsafe (FW-003, no checksum, system `tar`, phone-reachable); Applications off by default so nobody has GitHub installs | Keep folder install; remove GitHub link install completely, no compatibility | Ryan | Decided by Ryan |
| DEC-016 | Using an app another person built | Sharing outside the list | (1) Entry in the list pointing at his repository; (2) file install with warning | Both | Ryan | Decided by Ryan: yes |
| DEC-017 | URL of the list | Future marketplace | GitHub vs autobyteus.com | GitHub release URL now; autobyteus.com not involved (Ryan) | Ryan | Decided by Ryan |
| DEC-018 | Prepare the list format for a marketplace | Identity cannot change later without losing data | — | `<publisher id>/<application id>` identity; no file-level format version: per-entry `requires` with the unknown-key rule (SR-004); unknown fields ignored; install takes entry + bytes | Solution Designer | Decided |
| DEC-019 | Owner-only for folder install, reload, remove too (FU-001) | Security consistency; this ticket reworks these actions | Phones reach unguarded GraphQL mutations today | All application install/update/reload/remove actions are owner actions; FU-001 absorbed | Solution Designer | Decided |
| DEC-020 | Identity of a file install | Replace keeps data | Archive has `applications/<id>/` only | One package identity per application id for file installs (`application-file:<id>`); a second file of the same id replaces it after confirmation | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-006 | AC-001, AC-011 | SCN-001 |
| REQ-002 | UC-001 | BEH-006 | AC-001 | SCN-001 |
| REQ-003 | UC-001, UC-005 | BEH-006 | AC-001 | SCN-001, SCN-007 |
| REQ-004 | UC-002 | BEH-005 | AC-002, AC-003 | SCN-001 |
| REQ-005 | UC-002, UC-007 | BEH-002 | AC-002, AC-015 | SCN-001, SCN-008 |
| REQ-006 | UC-003 | BEH-006 | AC-004 | SCN-002 |
| REQ-007 | UC-004 | BEH-003 | AC-005 | SCN-003 |
| REQ-008 | UC-001 | BEH-006 | AC-006 | SCN-004 |
| REQ-009 | UC-001 | BEH-006 | AC-007 | SCN-006 |
| REQ-010 | UC-002..UC-007 | BEH-001, BEH-006, BEH-007 | AC-008 | SCN-001, SCN-005, SCN-008 |
| REQ-011 | UC-006, UC-008 | BEH-001 | AC-009 | SCN-005 |
| REQ-012 | — | BEH-004 | AC-010 | — |
| REQ-013 | UC-005 | BEH-006 | AC-012 | SCN-007 |
| REQ-014 | UC-002..UC-004 | BEH-006 | AC-013 | SCN-002 |
| REQ-015 | UC-005, UC-007 | BEH-006, BEH-007 | AC-014 | SCN-007 |
| REQ-016 | UC-007 | BEH-007 | AC-015 | SCN-008 |

## Architecture Phase Input

- Approved scenarios: SCN-001..SCN-008.
- Constraints: Extensions unchanged; manifest unchanged; package changes through `ApplicationCatalogTransitionService`; owner-only; prebuilt-only.
- Deferred to architecture: icon delivery; shared signed-list and unpack code; install folders; registry row shape; GraphQL/REST shape (file upload); web store and components; the applications repository's contents and workflows; the key setup script for OA-001.
- Technical facts to verify: update and file replace as a transition with swap and rollback; secrets removal on Remove; semantic-version compare; GitHub installer removal surface.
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
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes`
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
