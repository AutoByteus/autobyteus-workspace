# Requirements: extensions say which environment they need (autobyteus-94)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: `extension-environment`
- Request / ticket: Project Task autobyteus-94
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: Solution Designer within the direction (user informed in the Solution Designer's conversation, 2026-12-26, for SR-001 and again for SR-003); no `Needs user` decision
- Exact approved requirements baseline: SR-003 (SR-001 plus the Windows case, UC-012)
- Behavior-defining supplements: `screens/card-states.png` (source `screens/card-states.html`), SR-003

## Problem And Desired Outcome

The user's words (dictated): "the desktop control extension, but I think it's not like one extension can be installed on
any computer, is that right? Because it has the hardware requirement. [...] I think in the extension.json file we need to
add some kind of require stuff [...] environment require or require just operating system stuff like that. So that's just
this extension even though it's available but it's disabled when the environment is not the correct one. [...] When the
environment is not satisfied, it's basically disabled, the user cannot install it."

- Problem: `extension.json` can say the operating system and processor (`platforms`), not the desktop. On KDE, on X11 or
  on Ubuntu 24.04 the user can install Desktop Control and learns only afterwards that it does not work there.
- Desired outcome: an extension says in `extension.json` what desktop it needs. Where the node's computer does not have
  it, the extension is still listed, has no Install button, and its card says what it needs and what this computer has.
- Success: with the same catalog, Desktop Control can be installed on GNOME 50 with Wayland, and cannot on KDE, on X11,
  on GNOME 46, in the Windows app and without a desktop; each card says why.

## Actors

| Actor | Goal | Required outcome |
| --- | --- | --- |
| Owner of a node | Install what works here | Sees before installing whether it can work here, and why not |
| Extension author | Say once what the extension needs | One optional field in `extension.json`; a wrong form is refused before release |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Refusals | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner opens Settings → Extensions on a computer that fits | Card shows Install -> installs | as today | Passing through | Install works | Same as current | Normal: the user's own computer, GNOME 50.1 with Wayland |
| UC-002 | User | Owner opens Extensions on another desktop (KDE) or another session type (X11) | Card is listed, without Install, with the reason | A direct install request is refused with the same reason | Changed | Install is offered; the reason comes afterwards (`desktop-control/server/index.mjs:644`) | See left | Normal: KDE, and X11 sessions of Ubuntu 24.04, are common |
| UC-003 | User | Owner opens Extensions on GNOME older than the extension needs | As UC-002; the reason names both versions | As UC-002 | Changed | As UC-002 | See left | Normal: Ubuntu 24.04 has GNOME 46 (measured) |
| UC-004 | User | Owner opens Extensions of a node that runs without a desktop (a server, a node started over SSH) | As UC-002; the reason says AutoByteus sees no desktop there | As UC-002 | Changed | As UC-002 | See left | Normal: nodes on servers are supported |
| UC-005 | User | Owner opens Extensions of a node in Docker | "This node runs in Docker; …" | as today | Passing through | `extension-availability.ts:27` | Same as current | Normal |
| UC-006 | User | Extension is installed; the owner signs in to another desktop session | Stays installed, says itself that it does not work on this desktop; Off and Remove work; an Update that needs another desktop is not offered | A direct update request is refused with the reason | Changed (only the Update) | "Not available on this desktop." (`index.mjs:60`) | See left | Normal: one computer can have several desktop sessions |
| UC-007 | Contract | A released AutoByteus reads a catalog whose entry has the new field | It ignores the field: lists, installs and updates as today | — | Passing through | Reader ignores unknown fields (`extension-description.ts:137`) | Same as current | Normal: extensions are released apart from the app |
| UC-008 | Contract | A later catalog asks for something this AutoByteus does not know | Listed as "Needs a newer AutoByteus" | Install refused the same way | New | No current supported behavior | See left | Edge, contract: the extension contract is frozen, so this release must already say what it does with what comes later; same rule as the application listing (`DESIGN.md:148`) |
| UC-009 | System | Author packs an extension or checks the catalog | A right `requires` is packed and listed | A wrong form fails the check and names the field | Changed | The check does not know the field, so a difference between package and catalog entry would pass | See left | Normal: every release runs these checks |
| UC-010 | User | Owner opens an agent's Extensions, or an application that needs an extension, on a computer that does not fit | "Not available on this node." / "… isn't available on this computer." | as today | Passing through | `extensionKit.ts:20`; `application-required-extension-service.ts` | Same as current, now also for a desktop that does not fit | Normal |
| UC-011 | User | Extension without the new field, on any computer | As today | as today | Passing through | — | Same as current | Normal: every listed extension except Desktop Control |
| UC-012 | User | Owner opens Extensions in the Windows app. Its node runs in a Linux of its own (WSL): `linux-x64`, not a container, started without desktop variables | Desktop Control is listed without Install; the reason says this computer runs Windows | As UC-002 | Changed | Install is offered, though it cannot work: that Linux has an Xfce desktop on X11 of its own, not the user's Windows screen (`docker/wsl/check-archive.sh:41-46`, `DESIGN.md:138`) | See left | Normal: the Windows app is released |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| The Windows node started with desktop variables of its own Linux desktop | Not built | Its starter gives the node a fixed environment without them |
| The desktop changes while the node runs | Contrived | A new desktop session starts new programs; signing out ends the desktop app's node |
| The user changes environment variables to get past the check | Contrived | It protects nobody; the extension's own check still refuses to work |
| Declaring memory, disk, GPU, KVM or missing packages now | Unsupported now | No extension has asked for it, and the user can fix most of these: an extension names them itself with instructions |

## Scope Guardrail

### In Scope
UC-002, UC-003, UC-004, UC-006, UC-008, UC-009, UC-012; Desktop Control's own declaration; the release of all three parts (below).

### Out Of Scope
- Making Desktop Control work on KDE, X11, older GNOME, arm64 or several screens (autobyteus-77).
- Moving the Computer Engine's tools (done on the Mac); its own checks of KVM and packages.
- New Desktop Control functions (zoom, moving the pointer).
- How `platforms`, `needsThisComputer` and `needsHostNetwork` work.

### Non-Goals
- A general system of requirements: only the desktop can be declared now. The field can grow.

### Preserved Behavior Boundary
UC-001, UC-005, UC-007, UC-010, UC-011. No contract version changes: `SUPPORTED_CONTRACT_VERSIONS` stays as it is.

### Prerequisites
None.

### Review Authority
A blocking finding cites a requirement, criterion or use case here. New behavior is a Requirement Gap. Other concerns are follow-ups.

## Requirements

| ID | Requirement | UC | Priority | Rationale / Evidence |
| --- | --- | --- | --- | --- |
| REQ-001 | An extension can say in `extension.json`, and so in its catalog entry, which desktops it works on: the desktop's name and, optionally, the session type and the lowest version. Several can be named; one that fits is enough. The field is optional and changes no contract version | 002-004, 007, 011 | Must | The user's request; before Install the node knows only the catalog entry |
| REQ-002 | On Linux, where none of the named desktops fits, the extension is listed as not available and has no Install. The node also refuses Install and Update requests with the reason. The Windows app's node is a Linux node, so this holds there too | 002-004, 006, 012 | Must | The user's request |
| REQ-003 | The card says what the extension needs and what this computer has, or that AutoByteus sees no desktop there, or that the computer runs Windows; in English and Chinese | 002-004, 012 | Must | "says why" |
| REQ-004 | A version that cannot be read does not meet a lowest version. It is read again the next time, not remembered | 002, 003 | Must | DEC-004 |
| REQ-005 | An installed extension stays as it is when the desktop does not fit; an Update that does not fit is not offered | 006 | Must | DEC-005 |
| REQ-006 | An entry whose `requires` names a kind of requirement this AutoByteus does not know is listed as "Needs a newer AutoByteus". A desktop named in a form it does not know does not count; when none of the others fits, the entry is listed the same way. No other entry is affected | 008 | Must | DEC-003 |
| REQ-007 | The extensions repository's checks accept a right form, refuse a wrong one by name, and refuse a catalog entry that differs from its package in this field | 009 | Must | The package and its entry must say the same |
| REQ-008 | Desktop Control declares GNOME 48 or newer with Wayland, in a new package version, listed in the catalog. Its own exact check stays | 001-004 | Must | DEC-002 |
| REQ-009 | Released: an AutoByteus beta, then the Desktop Control package, then the catalog | all | Must | The Task's "Done when"; the user's standing wish to release after a ticket |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 002 | 001 | Real node, test-signed catalog with Desktop Control's new entry, GNOME 48 or newer with Wayland | Listed with Install; installing works | Built server; real GNOME in the test container for the facts |
| AC-002 | 002, 003 | 002 | Same catalog, KDE with Wayland; GNOME 50 with X11 | No Install; the card names "GNOME 48 or newer with Wayland" and "KDE with Wayland" / "GNOME 50.1 with X11"; `installExtension` is refused with `EXTENSION_NOT_AVAILABLE` and the same reason | Built server; card in both languages |
| AC-003 | 002, 003 | 003 | Same catalog, GNOME 46 with Wayland, real `gnome-shell` 46 | As AC-002 with "GNOME 46.0 with Wayland" | Ubuntu 24.04 container for the version |
| AC-004 | 002, 003 | 004 | Same catalog, no desktop variables | As AC-002 with "AutoByteus does not see a desktop here." | Built server |
| AC-005 | 002 | 005 | Same catalog, node in a container | Reason `container`, as today | Unit |
| AC-006 | 004 | 002 | GNOME is named but GNOME Shell does not answer (older Budgie: `Budgie:GNOME`) | Not available; the card names Budgie | Unit |
| AC-007 | 005 | 006 | Desktop Control installed; desktop does not fit; the catalog has a newer version that needs another desktop | Still installed, its own message, Off and Remove work, no Update; `updateExtension` is refused with the reason | Integration |
| AC-008 | 001 | 007 | The latest released beta reads a catalog with the new field | Lists and installs as today | Released code, test-signed catalog |
| AC-009 | 006 | 008 | Entry with an unknown key in `requires`; a named desktop with an unknown key or value; an empty list; `requires` of another type | "Needs a newer AutoByteus"; other entries unaffected; when another, known desktop fits, Install is offered | Unit |
| AC-010 | 001 | 011 | macOS, or an entry without `requires` on any computer | As today | Unit |
| AC-011 | 007 | 009 | Pack and check with a right form, wrong forms, and a catalog entry that differs from its package only in `requires` | Right passes; each wrong one fails and names `requires` | Extensions repository tests |
| AC-013 | 002, 003 | 012 | The Windows app's node: `linux-x64`, `runsInContainer` false, no `XDG_CURRENT_DESKTOP`; its own window in the Windows app, and another computer's window of it | No Install. Own window: "This computer runs Windows."; another computer's window: "AutoByteus does not see a desktop here." | The rule in the real Windows archive (`check-archive.sh`); the card in both windows |
| AC-012 | 009 | all | After release, on a test-owned node of the released beta with the public catalog | The public catalog's Desktop Control entry has `requires`; it can be installed where it fits and not where it does not | Delivery, published artifacts |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. The existing card for "not available" is used; only its text line is new. No Product Design needed.
- Reference: `screens/card-states.png`.
- Texts (English / Chinese):

| Case | English | Chinese |
| --- | --- | --- |
| Needs | Works on GNOME 48 or newer with Wayland. | 适用于使用 Wayland 的 GNOME 48 或更高版本。 |
| Has another | This computer runs KDE with Wayland. | 本电脑运行的是使用 Wayland 的 KDE。 |
| Has an older one | This computer runs GNOME 46.0 with Wayland. | 本电脑运行的是使用 Wayland 的 GNOME 46.0。 |
| Has none that AutoByteus sees | AutoByteus does not see a desktop here. | AutoByteus 在这里看不到桌面。 |
| Windows, in the Windows app's own window | This computer runs Windows. | 本电脑运行的是 Windows。 |

  Several desktops are joined with "or" / “或”. Without a version or a session type that part is left out.
  The pill is "Not available on this computer" / “本电脑不可用”, as for a missing build.

## Quality And Non-Functional Requirements

| ID | REQ | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | 002 | Performance | Reading the desktop adds no noticeable time to the list: one short program call (measured 0.02-0.04 s), once per node run when it succeeds and never two at the same time; none on macOS and where no desktop calls itself GNOME, as in the Windows app's node | Unit: count with a stand-in that takes time and several entries |
| QR-002 | 002 | Safety | Reading the desktop opens no window and asks the user nothing | Test container |

## Data Continuity

- Persisted data affected: No. `state.json` and installed packages do not change. An installed package without the field reads as today.

## External Contracts And Dependencies

| Contract | Required behavior | Evidence |
| --- | --- | --- |
| Extension contract (`autobyteus-server-ts/docs/modules/extensions.md`) | Frozen; grows only by optional fields | `DESIGN.md`, rule 9, second exception |
| `XDG_CURRENT_DESKTOP`, `XDG_SESSION_TYPE` | Set by the desktop's session; names are separated by `:` | Read on the user's node: `ubuntu:GNOME`, `wayland` |
| `gnome-shell --version` | Prints `GNOME Shell <version>` without a display | Measured with 46.0, 50.1 |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | What can be declared? | Operating system and processor are already declared by `platforms`. The only thing missing for an extension we have is the desktop, so only that is added (DESIGN.md rule 13: no field nobody reads). It sits inside `requires`, which can grow | Solution Designer | Decided |
| DEC-002 | What is "new enough" for Desktop Control? | It needs desktop portal 1.19.4 or newer, which no user knows. Every distribution checked with that portal has GNOME 48 or newer, and none with GNOME 48 has an older one. Only Fedora 41 with updates (GNOME 47) could work and is refused. So: GNOME 48. We ourselves tested only GNOME 50; the extension's own check of the portal stays for the rest | Solution Designer | Decided |
| DEC-003 | A requirement this AutoByteus does not know | "Needs a newer AutoByteus" is true and tells the user what to do; ignoring it would offer something that may not work. Same as the application listing | Solution Designer | Decided |
| DEC-004 | GNOME's version cannot be read | Where GNOME runs, GNOME Shell is there and answers. When it is not there, another desktop only calls itself GNOME too (Budgie did, as `Budgie:GNOME`; its current version says `Budgie`). So it does not fit | Solution Designer | Decided |
| DEC-005 | An installed extension on a desktop that does not fit | It says so itself today, and nothing is lost: when the user signs in to GNOME again, it works. Removing or switching it off for him would be wrong. A second message from AutoByteus would only repeat it | Solution Designer | Decided |
| DEC-006 | Does the contract version go up? | No. An older AutoByteus ignores the field and behaves as today. A new version would hide Desktop Control from everyone who has not updated | Solution Designer | Decided |
| DEC-007 | macOS | The field speaks of Linux desktops. An extension for macOS and Linux can then name what it needs on Linux and stays available on macOS | Solution Designer | Decided |
| DEC-008 | The Windows app, whose node is a Linux node | Desktop Control cannot work there: the user's screen is Windows, and that Linux has another desktop of its own. Today he can install it and it says "Not available on this desktop." So: no Install, as everywhere else it does not fit. "Does not see a desktop" would puzzle someone sitting at a Windows desktop, so his own window says "This computer runs Windows." Another computer's window does not know that and shows the general sentence, which is true there too | Solution Designer | Decided |
| DEC-009 | Is the release approved? | Yes. The Task's "Done when" says: "merged, AutoByteus beta released, Desktop Control and the catalog released as needed". The user's standing word (2026-12-24): "after every ticket we need to release, right? A new version." All three releases were named to him on 2026-12-26, and he confirmed them the same day, after the design: "we need to release a new beta for this [...] If the application also needs to release, then we also do that. Basically, we need to release in this ticket." | User | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | 001-004, 007, 011 | AC-001, 008, 010 |
| REQ-002 | 002-004, 006, 012 | AC-001 to 005, 007, 013 |
| REQ-003 | 002-004, 012 | AC-002 to 004, 013 |
| REQ-004 | 002, 003 | AC-006 |
| REQ-005 | 006 | AC-007 |
| REQ-006 | 008 | AC-009 |
| REQ-007 | 009 | AC-011 |
| REQ-008 | 001-004 | AC-001 to 004, 012 |
| REQ-009 | all | AC-012 |

## Release

Order, each after the one before is checked: (1) AutoByteus beta with the new check; (2) `desktop-control` package with
`requires`; (3) the signed catalog with that entry. Right before merging into `origin/personal`, fetch it and check the
contract version list: the Mac's work on the Computer Engine may have changed it.

## Readiness Check

- Use cases, scope, criteria, decisions complete and traceable: Yes
- Decisions that need the user: none
- Approval recorded: Yes. Ready for architecture design: Yes
