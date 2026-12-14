# Requirements Document: autobyteus-816

## Document Status

- Status: `Approved` (Solution Designer within the direction, founder informed; releases on the founder's word, DEC-006). DEC-001 is `Needs user` and blocks nothing in this round
- Current solution revision ID: `SR-009a` (ARCH-REV-006: REQ-019 / AC-020, a listed app made for an older AutoByteus says so; DEC-017 superseded parts marked). Earlier: `SR-009` (one consolidated design; the ⋯ contrast in this ticket, REQ-018). Earlier: `SR-008i` (requirement rows reconciled to the approved UI; no behavior change). Earlier: `SR-008h`, `SR-008g`. Earlier: `SR-008f`. Earlier: `SR-008e` (DEC-018). Earlier: `SR-008d` (DEC-017). Earlier: `SR-008c` (DEC-016). Earlier: `SR-008b` (DEC-015). Earlier: `SR-008a` (DEC-014). Earlier: `SR-008` (DEC-013: three messages, two buttons). Earlier: `SR-007f`, `SR-007e` (Words: labels "Made for older AutoByteus", "Made for newer AutoByteus", "Broken"; Details only on Broken; DEC-012). Earlier: `SR-007d` (Product Team styling approved; texts aligned with working cards). Earlier: `SR-007c` (ARCH-REV-004 AR-004: requirement rows refer to Words-table states; REQ-002 reason in Details, owner only; REQ-014/AC-015 without "You have"). Earlier: `SR-007` (DEC-011: clearer words with version numbers; Reinstall for a broken listing app). Earlier: `SR-006` (DEC-010: "Its files have a problem." replaces "Can't be opened."). Earlier: `SR-005` (DEC-008: the refused card is greyed, Update stays bright). Earlier: `SR-004` (DI-001: wording only, no behavior change). Earlier: `SR-003` (SR-002: releases in scope, DEC-006; SR-003: ARCH-REV-001 answers, no behavior change except the non-owner card text, UC-013)
- Package identifier: `autobyteus-816-installed-apps-contract-cut`
- Request / ticket: Project Task autobyteus-816 (item A of autobyteus-812), project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`)
- Date: 2026-12-13
- Approved by and reference: Solution Designer within the direction, founder informed in this conversation (2026-12-13)
- Exact approved requirements baseline / solution revision: this document at SR-007c (architecture Pass ARCH-REV-005)
- Behavior-defining supplements: none (no Product Design request; the card and row follow the existing Applications page and phone screen)

## Problem And Desired Outcome

- **Problem.** Since AutoByteus 1.5.16-beta.7, the node accepts only frontend contract 7. An installed app that declares contract 6 is refused while the catalog is read. It becomes a catalog diagnostic with no record, and it disappears from every list without a word:
  - On the desktop Applications page, "Installed" lists the catalog only. "Available" leaves out every listing app that has an install record. A refused listing app shows in neither, so there is no Update button anywhere.
  - The phone says "No applications on <node>".
  - The founder's Lead Radar 1.1.0 and Proofline 0.2.2, both installed from the listing, vanished this way (his screenshot and the operator's view of his desktop, 2026-12-13).
  - Proofline has no contract-7 version at all.
- **Affected actors:** the node owner, on desktop and phone; installed apps' users; app publishers.
- **Desired outcome:**
  1. An installed app the node cannot run stays visible on desktop and phone as a greyed card or row whose info icon (desktop) or line (phone) says why, with one button on the desktop only when it can act. On the desktop that is one Update click when the listing has a version this node runs, and the app's data, settings and secrets are kept.
  2. Proofline has a contract-7 version, tested fresh and as an update from 0.2.2, ready to publish on the founder's word.
  3. Lead Radar 1.1.0 → 1.2.0 over a refused install is proven on an isolated node with real 1.1.0 data, including the manual node-update path the PM may offer the founder.
  4. The next beta's notes say what happens to installed apps at a contract cut.
- **Observable definition of success:**
  - On an isolated beta node holding a refused Lead Radar 1.1.0 (with data) and Proofline 0.2.2, both appear on desktop and phone as the approved refused-card UI (design-spec SR-008d–SR-008h; `ui-consistency-checklist.md`).
  - One Update click brings Lead Radar to 1.2.0 with its searches, leads, drafts, settings and key.
  - Proofline 0.3.0 installs fresh and updates from 0.2.2 with its settings and keys.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Node owner (desktop) | Keep using his installed apps after an AutoByteus update | Sees each refused app greyed, why in its info icon, and its one button when there is something to do | Installs and updates are owner actions (listing REQ-010) |
| Node owner (phone) | See his apps on the phone | Refused apps are listed, not "No applications" | The phone installs nothing (781: those stay on the computer) |
| App publisher (AutoByteus: Lead Radar, Proofline) | Ship versions the current node runs | Proofline 0.3.0 for contract 7 | Proofline's RELEASE.md; publication on the founder's word |
| Founder | Decide releases and contract policy | Evidence first, then his word | No release, tag or publication before it |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner opens the desktop Applications page; an app installed from the listing is refused, and the listing has a newer version this node runs | The app shows in Installed as a greyed card (name, installed version, info icon) with the one button **Update <version>** → one click updates it, and it opens as usual | Update refused (listing unreachable or unverified, busy, package refused): the card shows the refusal text, as an Update failure on a normal card does; the app stays installed as before | New | Card missing; no Update anywhere (`pages/applications/index.vue:80-81`; operator on the founder's desktop) | As stated | Supported Normal Scenario: the founder's Lead Radar 1.1.0 on beta.9 |
| UC-002 | User | Same, but the listing has no version this node runs (Proofline today: only 0.2.2, contract 6) | The greyed card has no button; its info icon says "Made for an older AutoByteus. No new version yet." | — | New | Card missing | As stated | Supported Normal Scenario: the founder's Proofline 0.2.2 |
| UC-003 | User | Owner opens the phone's Applications screen with refused apps installed | Each refused app shows as a row: the name plus the info sentence. The row does not open the app. The screen no longer says "No applications" when refused apps exist | Node unreachable: the existing banner | New | "No applications on <node>" (`MobileApplicationsScreen.vue` empty state; the founder's screenshot) | As stated | Supported Normal Scenario |
| UC-004 | User | An app installed from a file or a folder is refused | The desktop card has the one button **Reinstall** (file: opens the Install-from-file dialog; folder: reloads); the phone row shows the info sentence | — | New | Missing from every list | As stated | Supported Explicit Edge Scenario: "Install from file" is a supported path; Lead Radar 1.1.0's file is public for contract-6 nodes |
| UC-005 | User | An installed app is refused for another reason (damaged or invalid files, or made for a newer AutoByteus after a downgrade) | The desktop card's info icon says why (damaged / newer AutoByteus), with the node's message for the owner; its button is Reinstall or Update AutoByteus [{minimum}+] when it can act; the phone row shows the info sentence | — | New | Missing from every list | As stated: never silent | Supported Explicit Edge Scenario: the catalog's diagnostics exist for this (`application-bundle-service.ts:147`) |
| UC-014 | User | The owner sees a broken listing app (INVALID) whose listing still offers the same version | One **Reinstall** button puts the same version back in place, keeping the app's data, settings and keys | — | New | Today the only way out is Remove and install, which deletes its keys (E-18) | As stated | Supported Explicit Edge Scenario: the founder's "otherwise it leaves user no choice" |
| UC-006 | User | Owner removes a refused app from its card's ⋯ menu | The existing Remove dialog and behavior, as for any installed app | Remove refused: as today | New (entry point) | No card, so no Remove | As stated | Supported Normal Scenario: Remove exists for installed apps |
| UC-007 | User | Owner updates refused Lead Radar 1.1.0 (with searches, leads, drafts, settings, Tavily key) to 1.2.0 through UC-001 | After the update, every search, lead and draft is there, and the settings and key are kept; the 1.2.0 migration ran once; no second package and no empty data folder | — | New (proof) | Never proven: 789 proved fresh installs only | As stated | Supported Normal Scenario: the founder's case |
| UC-008 | Operational | Before the fix ships, the PM may offer the founder the node's update call (`updateListedApplication` for the Lead Radar listing id) | On an isolated node with the founder's state (refused 1.1.0 from the listing, with data), the call updates to 1.2.0 with the same outcome as UC-007 | The call refused: nothing changes | New (proof) | Not proven | Proven on an isolated node before any use on his node | Supported Explicit Edge Scenario: the PM's request (2026-12-13), an owner-only call the node already offers |
| UC-009 | User | Owner installs Proofline 0.3.0 on a current beta node (from its file, and from the listing once listed) | Setup page, vault keys, one dossier and one chat question work (Proofline TESTING.md "Node") | — | New | No contract-7 Proofline exists | As stated | Supported Normal Scenario |
| UC-010 | User | Owner updates a refused Proofline 0.2.2 (listing install, with its settings: model, Nebius key, NCBI key) to 0.3.0 through UC-001 | The settings and keys are kept, and Proofline opens and runs | — | New | — | As stated | Supported Normal Scenario: the founder's Proofline |
| UC-011 | Operational | The next AutoByteus beta's release notes | Say that apps made for the previous contract stay in the Applications list marked as needing an update, and are updated from the Applications page, and which listed apps have versions | — | New | beta.7/8 notes said "neither needs a user action" | As stated | Supported Normal Scenario: Task item 4 |
| UC-013 | User | A window without the owner credential (a supported mode of the Applications page) opens Applications with refused apps installed | The greyed card has no button and no ⋯; its info icon adds "Only the node's owner can fix it." and shows no node message | — | New | Missing | As stated | Supported Normal Scenario: the non-owner page mode (`pages/applications/index.vue` owner note) |
| UC-012 | User | Owner uses runnable installed apps and the listing | Cards, Open, Running, Update, Remove, Install, phone rows: unchanged | — | Passing through | Current behavior | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| Updating or installing from the phone | Technically Possible but Unsupported | 781 keeps installs and updates on the computer | 781 UIS-002 |
| Opening a refused app anyway (running a contract-6 page on a contract-7 node) | Unclear | That is the compatibility-window question, the founder's decision (DEC-001) | DEC-001 |
| Saved Proofline dossiers to keep across the update | Technically Possible but Unsupported | Proofline stores no dossiers or run log (Proofline DESIGN.md D-09, RELEASE.md "Nothing persists beyond the node's vault entries"). Its kept state is its settings and keys (UC-010) | Proofline source: no storage, no migrations |

## Scope Guardrail (Mandatory)

### In Scope

UC-001..UC-011.
- AutoByteus: the desktop Applications page, the phone Applications screen, the node read they need, and the next beta's notes.
- Proofline: version 0.3.0 for contract 7 on SDK 0.4.1, and its release preparation.
- Lead Radar: the proof only (no change to Lead Radar).

### Out Of Scope

- Running contract-6 pages on a contract-7 node (a compatibility window), and changing how contract numbers are bumped. Both are DEC-001: the founder decides, and a choice to build either is a later requirement change in this ticket.
- Changes to Proofline's features, claims, samples or eval files.
- Lead Radar code.
- The listing service's install/update rules.
- Removing apps automatically.

### Non-Goals

- An "Update all" action.
- Automatic updates.
- Notifications outside the Applications page and phone screen.

### Preserved Behavior Boundary

- UC-012.
- Listing install and update keep the package id, data, settings and secrets (`application-package-command-service.ts:146-158`).
- A refused app's secrets are kept: an invalid application is not gone (`application-catalog-transition-service.ts:156-159`).

### Prerequisites

None found. The update path already treats invalid applications of the package (`oldInvalidApplicationIds`); UC-007/UC-008 prove it.

### Review Authority

As in the template: every blocking finding cites a UC, REQ or AC. New policy or compatibility promises are a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Every installed app the node refuses is listed on the desktop Applications page (Installed) and on the phone Applications screen. None is left out | UC-001..UC-005 | Must | Never vanish silently | The data exists: package records and catalog diagnostics | Task item 2 |
| REQ-002 | A refused app made for an older frontend contract stays as a greyed card with its name and subtitle; its info icon gives the reason, and the node's message for the owner only (the approved refused-card UI (design-spec SR-008d–SR-008h; `ui-consistency-checklist.md`)) | UC-001, UC-002, UC-003, UC-004 | Must | The owner knows what happened | The diagnostic message names the contract | Task item 2 |
| REQ-003 | On the desktop (owner window), a refused listing app whose listing has a newer version this node runs offers one **Update <version>** button, using the existing listing update, which keeps data, settings and secrets. Without such a version, the card has no button and its info icon says "No new version yet." | UC-001, UC-002 | Must | One-click path; the only way for the founder | `updateListedPackage` keeps the package id | Task item 2, PM 2026-12-13 |
| REQ-004 | A refused file or folder install offers **Reinstall** (file: the Install-from-file dialog; folder: reload); the info icon gives the reason (DEC-014, DEC-018) | UC-004, UC-005 | Must | Never silent | — | DEC-003 |
| REQ-005 | On the phone, refused apps are rows showing the name plus the info sentence, with no version offer and no instruction; they do not open; the empty state shows only when nothing is installed at all | UC-003 | Must | The founder's screen | — | DEC-004 |
| REQ-006 | A refused app's card keeps Remove (owner, ⋯ menu, when its package is removable) with today's Remove dialog, which lists every app of the package that goes with it, refused ones included | UC-006 | Should | An owner can clean up | — | DEC-003 |
| REQ-007 | Updating refused Lead Radar 1.1.0 to 1.2.0 keeps every search, lead, draft, setting and the Tavily key, and leaves one package (the listing one) | UC-007, UC-008 | Must | The founder's data | To prove | Task item 3 |
| REQ-008 | Proofline 0.3.0: manifest 5, frontend contract 7, backend definition 7, SDK packages 0.4.1; behavior, claims, samples and eval files unchanged; no secrets in the package | UC-009 | Must | Founder: "build a new version for proofline" | SDK compatibility table | Task item 1 |
| REQ-009 | Updating Proofline 0.2.2 to 0.3.0 keeps its settings (model) and vault keys (Nebius, NCBI) | UC-010 | Must | The founder's setup | To prove | Task item 1 |
| REQ-010 | Proofline's release follows its RELEASE.md as Lead Radar 1.2.0's did: tag build, GitHub release with `.tar.gz` and `.sha256`, listing PR (`version`, `packageUrl`, `sha256`, `requires` frontend 7), and the signed list, in the order of DEC-006 | UC-009 | Must | Task item 1 | Proofline RELEASE.md | Task, DEC-006 |
| REQ-011 | The next AutoByteus beta's release notes say what happens to installed apps of the previous contract, and what to do | UC-011 | Must | beta.7/8 notes were wrong | — | Task item 4 |
| REQ-012 | This ticket releases: the AutoByteus beta with the fix, then Proofline 0.3.0 (GitHub release, listing PR merged, signed list released), each after its RELEASE.md checks; done when both are out and a fresh node shows Proofline 0.3.0 installable and a refused 0.2.2 updatable from the listing | UC-001, UC-009, UC-010, UC-011 | Must | The founder: "this ticket needs release as well" | — | DEC-006 |
| REQ-013 | Where AutoByteus can update a refused app, its desktop button names the version: "Update {version}" (SR-008; the version comes from the existing listing view, no new field) | UC-001 | Must | The founder: "updates use the version number" | E-16 | DEC-011, DEC-013 |
| DEC-012 | Labels and footers that never contradict (the founder, 2026-12-13, on the design reference: "Update needed, but no update yet. What is that? … updates needed, but no details … so strange") | A user reads label and footer together | (a) Keep "Update needed" (an action as label). (b) Label = what is wrong; footer = what to do | **(b)**: "Made for older AutoByteus" / "Made for newer AutoByteus" / "Broken". The footer is the action or the fact. Details only on Broken cards (closed, owner). The phone says "Check on your computer" when it does not know a version. Words table rules 1–5 | Solution Designer (on the founder's correction) | Decided |
| DEC-013 | How many messages a refused app has (the founder, 2026-12-13: "Can you please simplify the message? … There's so many different messages. It was so confusing. Just keep it short … you either reinstall, you either update the application … Then you either update the software itself … Why do you have so much … made for older? What's the point?") | The user must understand at a glance | (a) Cause label plus an instruction per source (SR-007e). (b) One line per need, a button when possible | **(b)**: "Needs an update" / "Needs reinstall" / "Needs a newer AutoByteus"; buttons "Update {version}" and "Reinstall"; nothing else. It supersedes DEC-010, DEC-011's texts and DEC-012's texts. Reinstall and "Update {version}" stay as designed (ARCH-REV-005) | Founder | Decided |
| DEC-014 | File and folder installs (the founder, 2026-12-13: "if it's … installed from a folder then just always reinstall … When user clicks reinstall it's just a corresponding logic and … trigger corresponding UI … we can keep it simple") | One action per source | — | **Reinstall always**, for any refusal except a newer AutoByteus. For a file, the button opens the existing Install-from-file dialog, and Replace keeps the data. For a folder, it runs the existing package reload. The line always matches the button | Founder | Decided |
| DEC-015 | The refused card's look (the founder, 2026-12-13: "you just show update version. Still the same button, but the card is grey. But that update is not grey … It's the same UI … same like a reinstall") | Simplest reading | — | The working card's layout, greyed. The working card's own Update button (outlined, white) is the one bright thing; Reinstall looks the same. A line appears only when there is no button | Founder | Decided |
| DEC-016 | How "needs a newer AutoByteus" reads (the founder, 2026-12-13: "why don't you write needs … AutoByteus version+ … it's typical") | The user must know which AutoByteus to get | Apps do not declare it (E-17); the listing can, additively | **"Needs AutoByteus {minimum}+"** from an optional listing field `minimumAutoByteus`, filled from the SDK compatibility table (SDK 0.4.1 → 1.5.16-beta.9); "Needs a newer AutoByteus" where it is not known (file, folder, phone, non-owner) | Founder (direction); Solution Designer (design) | Decided |
| DEC-017 | No text lines on refused cards (the founder, 2026-12-13: "The needs update should be changed to update version … since it needs reinstall, just put the reinstall button there") | Buttons, not words | — | Every refused card has exactly one button: Update {version} / Update (checks, then says "No new version yet" briefly) / Reinstall / Update AutoByteus {minimum}+. A non-owner sees it disabled. The phone shows the button's words plus "on your computer". Supersedes the lines of DEC-013 and DEC-016 on the card | Founder | Decided. Superseded in part: "A non-owner sees it disabled" and "The phone shows the button's words plus 'on your computer'" are history. DEC-018, SR-008g, REQ-017 and AC-018 rule: no disabled buttons, and the phone row is name + reason. "Update (checks, then says 'No new version yet')" is also history: no button without an action (SR-008f) |
| DEC-018 | Where the reason goes (the founder, 2026-12-13: "put that info into the three dots … or … as an info next to the app name itself … that's how people typically show info") | The reason stays available without words on the card | ⋯ menu item, or an info icon by the name | **An info icon by the name** (visible; the ⋯ menu keeps actions only, as on working cards). The popover shows one plain sentence, plus the node's message for the owner | Founder (direction); Solution Designer (choice) | Decided |
| REQ-014 | Withdrawn by SR-008 (DEC-013): "Needs a newer AutoByteus" has no version text and no second line | — | — | The founder: "keep it simple" | — | DEC-013 |
| REQ-015 | A broken app (INVALID) is a greyed card whose info icon says "Its files are damaged." (SR-008e). Remedy by source: listing with the same version listed → **Reinstall** (in place, keeps data, settings and keys; never Remove plus install); listing with a newer version → Update {version}; file → Reinstall (dialog); folder → Reinstall (reload); built-in → Update AutoByteus; not listed → no button ("No longer listed."); phone → the info sentence | UC-005, UC-014 | Must | The founder: "when file is broken … of course reinstall right? otherwise, it leaves user no choice" | E-18, E-19 | DEC-011 |
| REQ-016 | Where the listing names the AutoByteus release an app needs (`minimumAutoByteus`), the Available card says "Needs AutoByteus {minimum}+", and a refused installed card's button reads "Update AutoByteus {minimum}+"; elsewhere "Needs a newer AutoByteus" / "Update AutoByteus" (SR-008d). The listing entries of Lead Radar and Proofline carry it | UC-005 | Should | The founder: "AutoByteus version+ … it's typical" | E-17 | DEC-016 |
| REQ-017 | Every refused card on the desktop is the working card greyed, with an info icon after the name and **at most one button, shown only when its click acts now for this viewer**: Update {version} / Reinstall (listing, file dialog, folder reload) / Update AutoByteus [{minimum}+] (Settings → Updates or Nodes). No text lines, no disabled buttons, no Details; non-owner: no button, no ⋯. Phone: the name plus the info sentence. Authority: the approved refused-card UI (design-spec SR-008d–SR-008h; `ui-consistency-checklist.md`) | UC-001..UC-006, UC-013, UC-014 | Must | The founder: "just put the reinstall button there"; "why there's still update button?" | — | DEC-017, DEC-018 |
| REQ-018 | The ⋯ trigger on every Applications card reaches 3:1 (`text-slate-500`), and on refused cards its hover background differs from the card | UC-006 | Should | The founder: "It's not for follow up ticket … implement correctly in this ticket" | Product Team contrast check | FU-005 (pulled in) |
| REQ-019 | A listed app that was made for an older AutoByteus than this node says "Made for an older AutoByteus" on its Available card (no Install). It never shows a "Needs AutoByteus {minimum}+" or "Update AutoByteus" that points backwards | UC-005 | Must | ARCH-REV-006 AR-005; the founder: "implement correctly in this ticket" | design C2 | — |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002, 003 | UC-001 | Isolated current-beta node with a refused Lead Radar 1.1.0 listing install; listing offers 1.2.0 | Installed shows a greyed Lead Radar card: 1.1.0, the info icon ("Made for an older AutoByteus."), and the one button "Update 1.2.0" | Listing unreachable: the card stays, Update is not offered, and the remedy is the Words-table "listing not verified or unreachable" text | Isolated node + browser probe; component tests |
| AC-002 | REQ-003, 007 | UC-001, UC-007 | AC-001, with real 1.1.0 data (several searches with leads and drafts, settings, Tavily key in the vault) | One Update click: Lead Radar 1.2.0 opens with every search, lead and draft; settings and key unchanged; one package record; one data folder | — | Isolated node, before/after counts from the app's own reads |
| AC-003 | REQ-007 | UC-008 | Same state as AC-002 on a fresh copy | `updateListedApplication(listingId)` over the node's GraphQL as owner gives the same result as AC-002 | — | Isolated node; the exact call recorded for the PM |
| AC-004 | REQ-001, 002, 003 | UC-002 | Refused Proofline 0.2.2 listing install; listing has only 0.2.2 (contract 6) | Greyed card, no button; info icon "Made for an older AutoByteus. No new version yet." | — | Isolated node; component test |
| AC-005 | REQ-005 | UC-003 | Same node, phone screen (mobile-shell probe) | Both apps as rows: name plus "Made for an older AutoByteus." (no version offer, also after the desktop has verified the list); not "No applications"; tapping does not open them | — | Phone probe; component test |
| AC-006 | REQ-004 | UC-004, UC-005 | A refused file install; a damaged package | File install: the card's one button Reinstall opens the Install-from-file dialog; damaged package: info icon "Its files are damaged." plus the node's message (owner); phone rows show the info sentence | — | Component and server unit tests; one isolated check |
| AC-007 | REQ-006 | UC-006, UC-013 | Refused app card; a package with a runnable and a refused app; a non-owner window | ⋯ → Remove… opens today's dialog naming both apps of the package; removing works; no Remove for a built-in package or in a non-owner window, where the card has no button and no ⋯ and its info icon adds "Only the node's owner can fix it." | — | Component test |
| AC-008 | REQ-008 | UC-009 | Proofline 0.3.0 file on an isolated current-beta node | Installs; setup page, vault, one dossier and one chat question (Proofline TESTING.md "Node"), with a stand-in model and the fake key (DEC-007); `agent.js`, `sources/*`, `model-client.js` unchanged from 0.2.2; `validate` passes; `npm test` passes; secret scan clean | No real key held by any agent (DEC-007) | Proofline checks + isolated node |
| AC-009 | REQ-009 | UC-010 | Refused Proofline 0.2.2 listing install with model setting and keys; a listing that offers 0.3.0 (test listing or the real PR's entry) | Update → 0.3.0 opens with the same model and keys | — | Isolated node |
| AC-010 | REQ-010 | UC-009 | Before publishing | Built `.tar.gz` and `.sha256` (members only `applications/proofline/…` and `README.md`, no AppleDouble entries), the listing PR content ready, all RELEASE.md checks passed; then publication per DEC-006 (AC-013) | A failed check publishes nothing | Delivery |
| AC-011 | REQ-011 | UC-011 | Next beta notes | Notes state the behavior and the remedy | — | Delivery |
| AC-013 | REQ-012 | UC-001, UC-009, UC-010 | After both releases | The beta's release is out (all workflows green, assets verified); Proofline 0.3.0's release assets and SHA-256 verified; the listing offers 0.3.0 (signature verified); on an isolated node of the new beta, a refused Proofline 0.2.2 shows Update 0.3.0 and a refused Lead Radar 1.1.0 shows Update 1.2.0 from the live listing | A failed release job publishes nothing; fix forward with the next version | Delivery |
| AC-014 | REQ-013 | UC-001 | A refused Lead Radar 1.1.0; the verified listing offers 1.2.0 | Desktop: the greyed card's one button "Update 1.2.0", no text line; phone: "Made for an older AutoByteus." with no version | — | Component tests; isolated node |
| AC-015 | REQ-014 | — | Withdrawn by SR-008 | — | — | — |
| AC-016 | REQ-015 | UC-014 | A listing install with data, settings and a vault key, whose `application.json` is then damaged on an isolated node; the listing offers the same version | Greyed card with the one button Reinstall (info icon "Its files are damaged."); one click → the app opens with the same data, settings and key (same package id, same vault entry); `reinstallListedApplication` refuses when the listed version differs ("Use Update" / "not listed") and for a non-owner | — | Server unit and integration; isolated node |
| AC-017 | REQ-016 | UC-005 | A test listing entry with `minimumAutoByteus: "9.9.9"` and a `requires` this node lacks; one without the field; one with a malformed value | Available card: "Needs AutoByteus 9.9.9+"; without the field, or with a malformed value: "Needs a newer AutoByteus"; an older node build ignores the field | — | Server unit (reader), component tests; isolated node |
| AC-018 | REQ-017 | UC-001, UC-002, UC-004, UC-005, UC-013, UC-014 | One refused card per row of the design-spec DEC-017 table (with SR-008g), owner and non-owner windows | Each card matches `ui-consistency-checklist.md` rules 1–11: a button only where it acts (none for no new version, not listed, non-owner); Reinstall on a file card opens the install dialog, on a folder card reloads; Update AutoByteus opens Settings → Updates; the info popover holds the reason, the missing-button reason, and the node's message for the owner only; phone rows show the name plus the info sentence | — | Component tests; isolated node |
| AC-019 | REQ-018 | UC-006 | Working and refused cards | ⋯ dots at 3:1 or more; refused-card hover `bg-slate-200` | — | Component test; browser contrast check |
| AC-020 | REQ-019 | UC-005 | A node whose frontend contract is above a test listing entry's `requires`, the entry carrying `minimumAutoByteus` | The Available card reads "Made for an older AutoByteus", no Install, no minimum; GraphQL item `madeForOlderAutoByteus: true`, `needsNewerAutoByteus: false`, `minimumAutoByteus: null`; install refused "… was made for an older AutoByteus." | — | Server unit (`runnabilityHere`, item); component test; isolated node (or unit only where a second contract value cannot be built: evidence decision) |
| AC-012 | — | UC-012 | Runnable apps | Existing tests of the page, phone screen and listing pass unchanged | — | Existing suites |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. No Product Design request; this follows the existing card and row styles.
- Product ticket record, design repository revision, UI/UX confirmation reference, visual-reference baseline: N/A (not applicable).
- Required states:
  - Desktop card: the working card's layout, greyed; an info icon after the name (the reason; why there is no button where that applies; the node's message, owner only); exactly one button only when it acts (Update {version} / Reinstall / Update AutoByteus [{minimum}+]); no text lines, no Details, no disabled buttons; the ⋯ menu holds Remove only. Authority: the approved refused-card UI (design-spec SR-008d–SR-008h; `ui-consistency-checklist.md`).
  - Phone row: the name plus the info sentence ("Made for an older AutoByteus.", "Made for a newer AutoByteus." or "Needs AutoByteus {minimum}+.", "Its files are damaged."). It never offers a version or an instruction, and it does not open the app.
- Words: plain, no contract numbers in the main line. The node's technical message is available in the card's details (the existing info pattern).
- Product decisions that need the user: none beyond DEC-001.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-007, 009 | Compatibility | Zero loss of app data, settings or secrets across the update | Lead Radar, Proofline | AC-002, AC-003, AC-009 |
| QR-002 | REQ-010 | Security | No secrets in the Proofline package or repository; keys only from the test vault | Proofline | Secret scan; TESTING.md |
| QR-003 | All | Operability | Isolated nodes only; never the founder's node or installed apps; machine-load rule | Tests | TESTING.md |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: Yes (read only by this change; written by the existing update path).
- Must be preserved: Lead Radar's searches, leads and drafts, its settings and Tavily key; Proofline's settings and Nebius/NCBI keys; package identity (`application-listing:<id>`).
- Acceptable loss: none.
- Constraints: Lead Radar's 1.2.0 migration is one way; the data is never downgraded (789).
- Unknowns: whether the update stages cleanly over a refused package. The code handles it (`oldInvalidApplicationIds`), and AC-002/AC-003 prove it.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Signed listing (`AutoByteus/autobyteus-applications`) | Lead Radar 1.2.0 (frontend 7) is listed; Proofline 0.3.0 entry added by PR | 789 DR-004 | Merge and signing are the maintainers' after the founder's word |
| SDK 0.4.1 on npm | Proofline builds on it | Compatibility table | — |
| Proofline repo `AutoByteus/autobyteus-proofline` | RELEASE.md, TESTING.md | Clone at `c61d41b` | The Nebius key for the live dossier must come from the test vault |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Proofline 0.2.2's code runs unchanged on SDK 0.4.1 apart from the contract field | Keeps item 1 small | Build, validate, tests (implementation) | Open |
| ASM-002 | The test vault holds a Nebius key for Proofline's live check | AC-008 | `pnpm test-vault status` (API/E2E); otherwise an evidence decision | Closed: false (API-01: no Nebius ID; Proofline TESTING.md: an app configuration key has no vault ID). Evidence decision DEC-007 |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Should the node keep running the previous frontend contract for a while, or should an additive change like the chat panel bump the contract at all? | Decides whether the next cut hides apps again | (a) A compatibility window: the node accepts 6 and 7. It would need the stream projected per contract: contract 7 changed turn ends (`ERROR` ends a failed turn), and 6-era pages reject the new tool events (the 6 SDK's validator does not skip unknown types). (b) Keep the clean cut, but make the frontend SDK skip unknown event types and fields, so additive features no longer need a bump; bump only for real breaks. (c) As today | Recommend **(b)**, with this ticket's "Needs an update" as the safety net. Both of the founder's apps get contract-7 versions now, so a window would serve no one today and costs a second event projection. A tolerant SDK keeps the next additive feature from forcing every app to rebuild | Founder | Needs user (does not block this round; choosing (a) or (b) adds requirements to this ticket) |
| DEC-002 | Proofline's version number | Listing and tag | 0.3.0 (a contract change is a new minor in 0.x, as the SDK's own rule) | 0.3.0 | Solution Designer | Decided |
| DEC-003 | Show apps refused for other reasons, and keep Remove on refused cards | Consistency | — | Yes: "never vanish silently" applies to every refusal, and Remove is the owner's cleanup | Solution Designer | Decided |
| DEC-004 | Phone: show the state, update on the computer | 781 keeps installs on the computer | — | As stated | Solution Designer | Decided |
| DEC-005 | Order of work | The founder can only update with the fix | The visible state is the only way the founder can update; the founder (2026-12-13): "the task here now is to fix both applications" | Implementation round 1 carries both, the AutoByteus fix first; the Lead Radar proof with it | Solution Designer (the founder: "you are the solution designer") | Decided |
| DEC-006 | Publication: AutoByteus beta with the fix, Proofline 0.3.0 release, listing PR merge, signed list | Hard to undo; the ticket's done state | Release in this ticket vs. merge only | The founder (2026-12-13): "Please design solution this ticket needs release as well". The releases are in scope and part of done. Channel: **beta** (next free `v1.5.16-beta.N` after beta.9), decided by the Solution Designer under the founder's standing delegation (`semantic-global/founder-rule-release-decision-delegated.md`; a stable release stays his). Order: AutoByteus beta (the fix; notes per REQ-011) → Proofline 0.3.0 GitHub release → listing PR (`autobyteus/proofline` 0.3.0, `requires` frontend 7) merged and the signed list released. Each follows its repository's RELEASE.md checks; the SDK is not republished (no SDK source change) | Founder (release); Solution Designer (channel, under delegation) | Decided: release (beta) |
| DEC-007 | Evidence for AC-008 without a real Nebius key (API/E2E request, 2026-12-13) | Proofline TESTING.md asks for the gated live suite once per release candidate on an instance where the owner typed the key; no agent may hold that key, and the test vault has none | (a) The founder types his key into an isolated test node. (b) Stand-ins on an isolated node, with the live model reply as accepted untested scope | **(b)**. Proofline 0.3.0 changes no application code: against 0.2.2 (`c61d41b`) only `application.json`, `package.json`, `package-lock.json`, `README.md`, `ci.yml` and `test/manifest.test.js` differ; `agent.js`, `sources/*` and `model-client.js` are byte-identical, the files Proofline TESTING.md names as needing a live run. The isolated run covers everything the SDK and node change: install, setup page, the encrypted vault, the key read from the real vault and sent to a stand-in model, a dossier, a chat answer, sources and model choice, with the fake key `test-key-not-real`. Not proved before release: the real provider's availability, the founder's credentials, real answer quality. Residual risk is low (unchanged code, same request shape, checked by the stand-in's records). First live use is the founder's own Proofline after Update; if it fails there, it is fixed forward in 0.3.1. AC-008 is met with (b) plus a recorded check that those files are unchanged. AC-013 is unchanged | Solution Designer (evidence decision; the founder's time is not needed for code that did not change) | Decided |
| DEC-008 | How a refused app's card looks | The founder must see at a glance that the app cannot be opened and that Update is the one thing to do | (a) A normal white card with an amber line (SR-004). (b) A greyed card, with the Update button in full colour | **(b)**, the founder's idea (2026-12-13): "why not make the card like grey, but make the update version itself light". The grey says "cannot be opened now", and the one coloured control says what to do. The amber "Needs an update" line stays readable, and text keeps at least 4.5:1 contrast. The phone row is greyed the same way | Founder | Decided |
| DEC-009 | Running the whole checks while the Mac's load stays above 20 (API/E2E request, 2026-12-13) | TESTING.md "Machine load" says to start a narrower check instead; the load has been 34–113 all morning | (a) Defer the whole checks to a quiet runner. (b) Run them now, one at a time | **(b)**. The founder's standing word (2026-12-12, confirmed 2026-12-13 "no, not pausing"; global memory `founder-rule-machine-load.md`) overrides the narrower-check branch: read and record the load, then run, one heavy run at a time with capped workers, no wait loops, nothing deferred or waived. Order: whole server `pnpm test:e2e` (under `env -i`), then the fresh-start unsigned desktop build. After SR-005 lands: the mobile production build, the whole phone shell including MSP-816-1, and the card visual checks. A timing failure under load is reported as such, with the load at the time | Founder (standing rule); Solution Designer (evidence decision) | Decided |
| DEC-010 | Words for an app refused for broken or invalid files (UC-005) | The founder, seeing the phone rows (2026-12-13): "cant be opened?". Every refused app cannot be opened, so the label did not say what is different about this one or what to do | Keep "Can't be opened." / say what is wrong | **Say what is wrong:** label "Its files have a problem."; phone "See why in AutoByteus on your computer."; desktop: the reason in Details, open by default, and Remove… in the ⋯ menu when removable. The words "Can't be opened" are no longer used. Chinese: "它的文件有问题。" / "请在电脑上的 AutoByteus 中查看原因。" | Solution Designer (on the founder's question; he may still change the words) | Decided |
| DEC-011 | Clearer words (versions) and a way out for a broken app (the founder, 2026-12-13: "when your information is more clear, user knows what to do, like updates use the version number"; "when file is broken … of course reinstall right? otherwise, it leaves user no choice"; "investigate check whether its possible"; "continue please") | The user must know what to do | Investigated E-16..E-19 | (1) "Needs an update to {version}." from the listing copy in memory. (2) "Needs a newer AutoByteus." + "You have {current}." + "Update AutoByteus to {available}." where the desktop knows them; the exact minimum is FU-004 (an app's own files cannot carry it without the same break). (3) "This app is broken." + a real **Reinstall** in place for listing apps (keeps keys; Remove would delete them, E-18), "Install its file again." for files. Supersedes DEC-010's label | Founder (direction); Solution Designer (design) | Decided. The texts quoted here are history: SR-007b's Words table supersedes them ("You have {current}" is dropped) |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs |
| --- | --- | --- |
| REQ-001..003 | UC-001..003 | AC-001, AC-004, AC-005 |
| REQ-004 | UC-004, UC-005 | AC-006 |
| REQ-005 | UC-003 | AC-005 |
| REQ-006 | UC-006 | AC-007 |
| REQ-007 | UC-007, UC-008 | AC-002, AC-003 |
| REQ-008 | UC-009 | AC-008 |
| REQ-009 | UC-010 | AC-009 |
| REQ-010 | UC-009 | AC-010 |
| REQ-011 | UC-011 | AC-011 |

## Architecture Phase Input

- Approved use cases: UC-001..UC-012.
- Constraints: owner-only listing; the phone installs nothing; no change to the install/update rules; isolated nodes only.
- Deferred to design:
  - where the refused-app read lives (server), and its fields;
  - how the page and phone merge it with the catalog;
  - the wording of reasons;
  - how Proofline's build moves to SDK 0.4.1.
- Facts to verify: the update over a refused package (AC-002/003); what the 0.2.2 → 0.4.1 SDK move changes for Proofline.
- Risks: the update transition over an invalid application; the phone's data access (not owner-only).

## Readiness Check

- Content ready for approval: Yes. Use cases complete with side paths, scope clear, ACs traceable, rejected scenarios recorded, decisions reasoned.
- Approval recorded: Yes (within the direction; founder informed). DEC-001 and DEC-006 remain the founder's and block nothing in this round.
