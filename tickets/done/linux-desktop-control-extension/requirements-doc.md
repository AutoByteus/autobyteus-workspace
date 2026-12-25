# Requirements: Desktop Control, an extension that lets agents see and use this computer's desktop

## Document Status
- Status: `Approved`
- Current solution revision ID: SR-006
- Package identifier: linux-desktop-control-extension
- Request / ticket: autobyteus-60
- Requested by: `/project_task_manager` for the user
- Requirements owner: Solution Designer; date 2026-12-24
- Approved by and reference: the user, 2026-12-24, in this conversation: "Yeah, that's fine." to the proposal and its
  recommendations, then "I trust your suggestions … now you can continue with your solution and continue with the ticket."
- Behavior-defining supplements: `card/desktop-control-card.html` and `.png`, the card's states and texts (shown to the
  user with the design; he delegated design choices)

## Problem And Desired Outcome
- Problem: on Ubuntu with GNOME on Wayland an agent cannot see or operate the desktop; the Computer Use Operator's
  scripts use X11 tools, which cannot control native Wayland windows.
- Outcome: the user installs one extension, allows control once in the desktop's own prompt, and an agent he chose can
  look at the screen, click and type. He sees when it is active and can stop it at any time.
- Success: from Settings → Extensions to an agent completing a click-and-type task on this desktop, with one prompt.

## Use Cases
| UC | Actor and trigger | Steps and outcome | Errors and refusals | Status | Basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | User installs Desktop Control in Settings → Extensions | The card checks what it needs and becomes ready to allow | A needed system package is missing: named with one administrator command line, never run. Not Linux, no usable portal, or a node in a container: not available, with the reason | New | The Task; the Computer Engine's Linux install is the precedent |
| UC-002 | User presses Allow on the card | GNOME's own prompt opens; the card says to turn on "Allow Remote Interaction". Afterwards the card says Allowed | Cancelled, unanswered, or a switch agents need left off (interaction, clipboard, remember): the card says so and offers Allow again | New | Prompt measured (E-02, E-03) |
| UC-003 | An allowed agent looks, clicks, scrolls, drags, types or presses keys | Control starts without a prompt, also after a restart; it ends by itself after 2 minutes without use | Not allowed yet, stopped, locked, in use by another agent, or not permitted: a clear refusal that says what the user can do | New | Measured (E-04, E-05) |
| UC-004 | User stops control: GNOME's top-bar button, or Stop on the card | Control ends at once and stays stopped until the user presses Resume on the card | An action in flight fails with "stopped by the user" | New | Top-bar stop measured (E-06) |
| UC-005 | The screen locks | Control ends. After the user unlocks, agents can use it again | While locked: "the screen is locked" | New | GNOME source read, not run (E-07) |
| UC-006 | User presses Forget permission, or removes the extension | The remembered permission is revoked; the next use needs the prompt. Remove leaves nothing of the extension behind | | New | Measured (E-08) |
| UC-007 | The Computer Use Operator gets a desktop task on this computer | It uses the new tools when available, and its X11 scripts elsewhere | | Changed | Its skill, read |

Rejected: controlling the locked screen or unlocking it (GNOME forbids it, and it is not asked for). Skipping the
prompt through GNOME's internal interface (possible, E-09, but it goes round the user's consent).

## Scope Guardrail
- Out of scope: KDE and other desktops (their portal may work, untested: follow-up); X11 sessions (today's scripts
  work there); Windows and macOS; reading the accessibility tree; sandboxing agents (autobyteus-55).
- Non-goal: protection against a malicious program running as the user (E-09).
- Preserved: the other extensions and their contract; the browser and computer tools; the operator's X11 path.
- Prerequisites: None.
- Review authority: blocking findings cite an ID here; new behavior is a Requirement Gap.

## Requirements
| ID | Requirement | UC | Feasibility |
| --- | --- | --- | --- |
| REQ-001 | Desktop Control is offered in the signed catalog on `linux-x64` nodes that run directly in a GNOME Wayland session; elsewhere it is not available, with the reason | 001 | Read: Computer Engine |
| REQ-002 | Only the desktop's own prompt grants control. The grant is remembered until revoked, and later use needs no prompt, however AutoByteus was started and after an update of it | 002, 003 | E-04, E-26 |
| REQ-003 | An allowed agent can look (picture of the screen), click (left, right, double), drag, scroll, press keys and type any text, umlauts and Chinese included, at points it read from the picture, at any display scale. It sees the one screen the user chose in the prompt | 003 | E-04, E-05 |
| REQ-004 | An action is reported done only after it was sent in a session ready for input; the first action of a session is not lost | 003 | E-05 |
| REQ-005 | Only agents whose definition lists the tools get them. The Computer Use Operator does. Agents run by an application are always refused | 003, 007 | Read: computer tools |
| REQ-006 | One agent run controls the desktop at a time; another is told it is in use | 003 | N/A |
| REQ-007 | While control is active GNOME's indicator shows it, and the card names the agent. It ends after 2 minutes without use | 003, 004 | E-06 |
| REQ-008 | After a stop by the user nothing reconnects until he presses Resume, also after a restart of AutoByteus | 004 | E-06 shows this must be built |
| REQ-009 | Locking ends control; nothing is captured or sent while locked | 005 | Read (E-07) |
| REQ-010 | Forget, and Remove, revoke the grant in the desktop's permission store and delete the stored token. Remove also deletes the file that names the extension to the desktop (DEC-010) | 006 | E-08 |
| REQ-011 | The extension's pictures are files only the user's account can read and are deleted after 24 hours, or sooner when the extension is turned off or starts again; pictures, typed text and the token are never written to a log (the conversation itself, tool calls included, is kept in AutoByteus's run history as for every tool). Text the user had on the clipboard is put back after a paste | 003 | E-05 |
| REQ-012 | The card says in plain words what this allows: an agent sees everything on the shared screen; pictures go to the agent's AI model provider and stay in that conversation; it does not protect against a harmful program running as him | 002 | E-09, E-16 |
| REQ-013 | The ticket ends with both releases: AutoByteus as a beta that contains this change, then the Desktop Control extension as a public package with its entry in the signed catalog, and the Computer Use Operator's update merged. Each only after every check before it has passed | 001, 007 | DEC-009; the extension cannot run on an AutoByteus without the contract version of DEC-012 |

## Acceptance Criteria
| ID | REQ | Expected outcome | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | Install works on this Ubuntu; a missing package is named with its command; a container node shows the reason | Isolated app; container |
| AC-002 | 002 | One prompt; after a restart of AutoByteus, also one that starts it another way or as an update does, an agent acts without a prompt | GNOME test desktop; a real login session on a virtual machine (restarts, log out, reboot, a real update). After the release once on the user's desktop (DEC-013) |
| AC-003 | 003, 004 | In a test window: the first click after a new session counts once, and `äöü ß € 你好` arrives exactly | GNOME test desktop |
| AC-004 | 002 | Interaction, clipboard or remember left off, Cancel, or no answer: the card says so; Allow asks again | GNOME test desktop |
| AC-005 | 005, 006 | An agent without the tools, an application's agent, and a second run are refused with a reason | Server tests |
| AC-006 | 007, 008 | Top-bar stop during use: the next action fails with "stopped by the user"; no session opens until Resume, also after a restart | GNOME test desktop |
| AC-007 | 009 | Lock: control ends, actions say locked; after unlock an action works without a prompt | A real login session on a virtual machine; after the release on the user's desktop (DEC-013) |
| AC-008 | 010 | After Forget, a copy of the old token brings the prompt back. After Remove, the extension's naming file is gone too | GNOME test desktop |
| AC-009 | 011 | File modes, deletion and logs checked; the previous clipboard text is back | GNOME test desktop |
| AC-010 | 003, 007 | The Computer Use Operator completes a click-and-type task in a test window | A real login session on a virtual machine; after the release on the user's desktop (DEC-013) |
| AC-011 | 013 | The AutoByteus beta is published. The public catalog offers Desktop Control and its package matches the catalog's checksum. A node on the beta installs it from the catalog; a node on an older version shows "Needs a newer AutoByteus" | Delivery, after the releases, on isolated nodes |

## Data Continuity
New data only: the remembered token, the stopped state and short-lived pictures. Nothing existing changes.

## Decisions
| ID | Question | Evidence and reasoning | Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | How do agents reach the extension? | (a) AutoByteus offers tools, the extension does the work, as with Computer Engine: only chosen agents, never application agents, control tied to one run. Needs a new AutoByteus version and the extension. (b) The extension brings a command any agent with a shell can call: no new AutoByteus version, but nobody chooses which agents | (a) | User | Decided as recommended, 2026-12-24 |
| DEC-002 | Remember the permission? | Without it every start asks. With it a stop must also pause (REQ-008) | Remember | User | Decided as recommended, 2026-12-24 |
| DEC-003 | Who may use it at first? | Tools are opt-in per agent | Only the Computer Use Operator; never application agents | User | Decided as recommended, 2026-12-24 |
| DEC-004 | A smaller step first? | The existing helper (`session.py`) needs a prompt at each start and types only by key codes. A better interim helper would be replaced soon after | No separate interim build | User | Decided as recommended, 2026-12-24 |
| DEC-005 | Which desktops first? | Only GNOME 50 on Ubuntu 26.04 was tested | GNOME on Wayland; KDE as a follow-up | Solution Designer | Decided |
| DEC-006 | End control after how long without use? | GNOME's indicator should mean "an agent is using it"; reconnecting took 0.05 s | 2 minutes | Solution Designer | Decided |
| DEC-008 | May an agent's call ever open the prompt? | The permission is checked first without a window. The case known when this was decided, a restart or update under another app id, is removed by DEC-010. Should the desktop refuse a permission it still holds for a reason we do not know, its window appears for at most 1 s, once | Accept only as this safety net; no known case opens it | Solution Designer, under his delegation of design choices; user informed 2026-12-24 | Decided; narrowed in SR-005 |
| DEC-009 | Publish the extension? | The user, 2026-12-24: "this ticket needs to be released for the extension, okay? It's a public extension, just like my other public extensions." This covers the public package and its entry in the signed catalog, once all checks pass, the user's own desktop check included. The package needs an AutoByteus release with the contract version of DEC-012 first; he approved that too the same day: "you know the best, right? Because you're the solution designer … So this ticket needs to release, do release." He left the kind of release to the Solution Designer | Publish publicly in `AutoByteus/autobyteus-extensions`, in this order: AutoByteus as a **beta** (a new feature that controls the screen meets a smaller group first), package, catalog entry. A stable release is a later decision of his | User; beta chosen by the Solution Designer | Approved: all three, once every check has passed. The Project Task Manager is told before the merge into `origin/personal` |
| DEC-010 | Under which name does the desktop remember the permission? | GNOME keeps it per app id, and by default takes that id from how the program was started, so an ordinary restart could lose it (API-V02, E-25). The extension can name itself, which needs one small file in the user's applications folder (E-26) | One fixed name of its own, `com.autobyteus.DesktopControl`. The file is hidden from the app grid and deleted on Remove | Solution Designer, under the same delegation; user informed 2026-12-24 | Decided |
| DEC-011 | What about desktops where a program cannot name itself? | This needs xdg-desktop-portal 1.19.4 (February 2025) or newer. Ubuntu 26.04 has it; Ubuntu 24.04 (1.18) does not, and was never tested (DEC-005) | "Not available on this desktop", whose text already says "or too old", instead of a permission that may be lost. Ubuntu 24.04 is FU-010 | Solution Designer, under the same delegation; user informed 2026-12-24 | Decided |
| DEC-013 | Does the release wait for the user's check on his own desktop? | The user, 2026-12-25: "I don't need to test at all. Can you please ask it to release right now immediately. Only after release I can do the test." The same journeys passed in a real login session on a virtual machine (API-V01 to V05, V07) | No. The beta, the package and the catalog entry follow as soon as the build with contract version 7 has passed its checks. His check of AC-007, AC-010 and his part of AC-002 comes after the release, on the released version, when he wants; a fault found then is a new fix release. This replaces "the user's own desktop check included" in DEC-009 | User | Decided 2026-12-25 |
| DEC-012 | Which contract version? | Version 5, planned here, was released meanwhile by autobyteus-834 with another role (beta.4, beta.5). There our package would install, show On and give no agent the tools (E-29), against AC-011 | 7. autobyteus-945 took 6: it was merged and released (beta.7) on 2026-12-25, before us. If 7 is taken too, the next free one | Solution Designer, under the same delegation | Decided 2026-12-24 |
| DEC-007 | Implement with which program? | Deferred to design. Every part the probe needed ships with Ubuntu's GNOME desktop | N/A | Solution Designer | Decided: Ubuntu's Python, `design-spec.md` |

## Readiness Check
Approved. The user checks AC-007, AC-010 and his part of AC-002 himself after the release (DEC-013); only he answers his desktop's prompt.
