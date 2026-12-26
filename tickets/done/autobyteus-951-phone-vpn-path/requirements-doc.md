# Requirements — autobyteus-951: connecting a phone over AutoByteus VPN

## Document Status
- Status: `Approved`, 2026-12-25. The user approved the screens and wording on the condition that the Solution Designer's review of them passes (DEC-005). It passed for round 2 (`453cd235` of the design; investigation notes F-16). He has not seen round 2 himself.
- Current solution revision ID: SR-004
- Package identifier: `autobyteus-951-phone-vpn-path`
- Requested by: `/project_task_manager`, from the user's request
- Requirements owner: Solution Designer. Date: 2026-12-25

## Problem And Desired Outcome
- **Problem:** the phone needs two apps, WireGuard and AutoByteus, and Phone Setup offers a code for each. In the user's trial they looked alike, nothing pointed to the second one, and no message said what to do after a wrong scan. His words: "It's so easy for the user to make. ... I'm the producer of this product. I made this mistake."
- **Outcome:** at every moment the page shows one next step and at most one QR code, the right one. A wrong scan tells the user what to do.
- **Success:** a person who has never seen it connects a phone without help and without scanning a wrong code. The user has tried it and is content.

## Use Cases
| ID | Actor and trigger | Steps and outcome | Status | Today (investigation notes) |
| --- | --- | --- | --- | --- |
| UC-001 | Owner adds a new phone, on the computer that runs the VPN | On the VPN extension's page: "Add a phone", WireGuard's code → the page sees the phone on the VPN and leads to Phone Setup → AutoByteus's code there → the page says the phone is connected | Changed | Two codes side by side (F-1) |
| UC-002 | Owner opens Phone Setup while a phone is on the VPN and AutoByteus on it is not connected (page closed in between, or an older phone app) | Phone Setup shows AutoByteus's code as its main action, like the other tabs | Changed | Only a small link (F-1) |
| UC-003 | User scans the WireGuard code in AutoByteus | Phone on the VPN: AutoByteus offers the computer, one tap connects. Not on the VPN: the app says that this code is for the WireGuard app, and helps to get there | Changed | "That isn’t an AutoByteus QR code." (F-2) |
| UC-004 | Phone has an older saved connection to the same computer, for example over Tailscale | The way to the new connection is clear on the phone; "Can't reach" names no VPN that the phone does not use | Changed | Always offers Tailscale (F-4) |
| UC-005 | Phone does not get onto the VPN: the port was never reached from outside | The page names the likely cause and leads to the fix, before the user tries again and again | Changed | The code is shown as if all were well (F-5) |
| UC-006 | "New code" for a phone after a change of address or port | WireGuard's step; then AutoByteus's step if the app on that phone was never connected, else finished | Changed | "is back on your VPN", no next step (F-10) |
| UC-007 | Owner looks at the devices | Every row can be told apart; a code nobody used leaves no phone behind | Changed | Two rows "Phone" (F-6) |
| UC-008 | Phone Setup on a computer that only joined the VPN, for example a Docker node | A phone on the VPN connects with AutoByteus's code, as today; the page names the app that scans it | Changed (wording) | One code; works |
| UC-009 | Same Wi-Fi, Tailscale, "Your VPN", company address | Same as current | Passing through | — |

Rejected: an owner who reads two codes from two pages on purpose (contrived).

## Scope Guardrail
- **In scope:** the VPN extension's page where it leads to a phone; Phone Setup's VPN tab; the first screens and messages of the Android and iPhone apps; English and Chinese (phone apps as today); 1440 px and 390 px. Takes in autobyteus-945's FU-005 and FU-016.
- **Out of scope:** WireGuard inside the phone app (DEC-001); opening the router's port automatically; payment; Windows as the server; putting a Docker node onto the VPN (undecided with the user); the node rows of Manage Nodes (autobyteus-952, 950).
- **Preserved:** UC-009; security of autobyteus-945 (a phone's one-time offer only to that phone, 30 minutes; never connecting without the owner's tap; codes not logged).
- **Prerequisites:** none.
- **Review authority:** a blocking finding cites an ID above. New behaviour is a `Requirement Gap`.

## Requirements
| ID | Requirement | UC | Feasibility |
| --- | --- | --- | --- |
| REQ-001 | Each code has one home (DEC-004). The WireGuard code is shown only on the VPN extension's page, where the phone is added to the VPN. Phone Setup shows only AutoByteus's code. No page offers both, and each says which app scans its code | 001, 002, 008 | Known |
| REQ-002 | When the phone is on the VPN, the page goes on by itself: the WireGuard code disappears, the extension's page says that the phone is on the VPN, and its next step leads to AutoByteus's code in Phone Setup. So a phone app that finds the computer by itself needs one tap, and an older one a scan; neither is a dead end | 001, 002, 006 | Known: the page already learns `onNetwork` and `paired` per phone |
| REQ-003 | Phone Setup's VPN tab fits what is true: no phone on the VPN yet, it leads to "Add a phone" on the extension's page; a phone on the VPN that waits for AutoByteus, its code is one press on the main button, not a small link; a phone that needs a new WireGuard code, it leads straight to that code; all phones connected, the main action is adding another phone, because a phone outside the VPN can't use AutoByteus's code. Adding another phone starts on the extension's page | 002 | Known |
| REQ-004 | AutoByteus on the phone recognises a WireGuard code and answers as in UC-003, on Android and iPhone. It never shows or keeps the key in it | 003 | Known: text format (F-2); the search for the computer exists |
| REQ-005 | "Can't reach" on the phone gives advice that fits the way that saved computer is reached; it names Tailscale only for a Tailscale address | 004 | Known from the saved address |
| REQ-006 | While the port was never reached from outside, the page says so before or beside the phone's code, with the way to fix it (open the port, or change it). It promises no test | 005 | Known: the server records it (F-5). An outside test is not possible without another service |
| REQ-007 | A code nobody used leaves no phone in the list after it is replaced or has expired. Two phones are never shown with the same name | 007 | Known |
| REQ-008 | No step asks for something the phone's app version cannot do without saying what to do instead | 001 | Known (F-3) |
| REQ-009 | The owner's guide (`docs/private_vpn.md`) describes the new path | all | Known |
| REQ-010 | The ticket ends with a beta release (DEC-006) that carries everything the path needs: the desktop app and server, both phone apps and the VPN extension, each where it changed. The path works with the versions a user gets from that beta. No stable release | 001 | Known: the ways of autobyteus-945's beta |

## Acceptance Criteria
| ID | REQ | UC | Expected | How it is checked |
| --- | --- | --- | --- | --- |
| AC-001 | 001, 002, 008 | 001 | From "Add a phone" to the open app: one code at a time, each with its app's name; the page goes on by itself within 5 s after the phone is on the VPN | Web tests; Android emulator with the real WireGuard app |
| AC-002 | 003 | 002 | App closed after the first scan; Phone Setup opened: AutoByteus's code with one press on the main button. With no phone on the VPN: it leads to "Add a phone" | Same |
| AC-003 | 004 | 003 | The WireGuard code scanned in AutoByteus: on the VPN it leads to the one-tap offer; not on the VPN it says what to do. The log holds no key | Both apps' tests; emulator |
| AC-004 | 002, 008 | 001 | The path also ends well with phone app 1.5.20 | Emulator with 1.5.20 |
| AC-005 | 005 | 004 | Saved Tailscale entry and the phone on AutoByteus VPN: no advice to open Tailscale for a computer on the VPN; the way to the new connection is on the screen | Both apps' tests; emulator |
| AC-006 | 006 | 005 | Port never reached: the page says it and leads to the fix; after a phone came in from outside it is gone | Server and web tests |
| AC-007 | 007 | 007 | Three codes made, one used: one phone in the list; two phones have different names | Program tests |
| AC-008 | 002 | 006 | "New code" for a phone whose app was never connected: ends with the app connected | Web test; emulator |
| AC-009 | all | 001 to 004 | A first-time user, a clean agent that knows only "connect your phone", finishes on a phone with an old saved connection without scanning a wrong code | One observed run, before the release |
| AC-012 | 010 | 001 | The beta is published; the changed extension is offered in its catalog; the beta's notes name the new path; nothing stable was published | Release receipts and the public pages |
| AC-010 | — | 009 | The other tabs are unchanged; the Phone access switch above them lines up with the card in narrow windows | Existing tests |
| AC-011 | all | 001 | The user connects his own phone and is content | User, with the beta |

## Decisions
| ID | Decision | Reasoning | Owner |
| --- | --- | --- | --- |
| DEC-001 | The WireGuard app stays; no WireGuard inside the phone app "for now" | Recommended by the Solution Designer and proven in a test app (F-7). The user first agreed, then: "No, I wouldn't risk it for now." Kept as FU-001 | User, 2026-12-25 |
| DEC-004 | The WireGuard code moves from Phone Setup to the VPN extension's page; Phone Setup keeps only AutoByteus's code | The user: "why ... was displayed in that area in the phone setup area instead of under the extension ... the VPN itself is provided by ... our VPN server then naturally that code QR code should be displayed there". It also makes Phone Setup's tab work like Tailscale's: first on the network, then the app's code | User, 2026-12-25 |
| DEC-005 | The user approves the screens and wording in advance, once the Solution Designer's review finds the logical flow good, the user experience good and the UI clean; the work then goes on without waiting for him until the task is finished | The user: "if your role review is successful and meaning that the logical flow is good, the user experience is good, and the UI is clean, and then it's automatic. Approval from my side as well. You don't have to wait for me." | User, 2026-12-25 |
| DEC-006 | The ticket includes a beta release. A stable release still needs his word | The user: "writing the requirements that there should be a beta release". He said nothing of stable | User, 2026-12-25 |
| DEC-002 | Two codes one after the other, not one code for both apps | One code for both would leave phone app 1.5.20 without a way on, and WireGuard must scan first anyway. The page that goes on by itself gives the same clarity | Solution Designer |
| DEC-003 | A warning about the port, no block | The port may be open although nobody has come in yet | Solution Designer |

## Data Continuity
Phones already added keep working without a new code. An unused phone entry may be dropped (REQ-007).

## Screens And Wording
The design's `ui-ux-spec.md` (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-vpn-path-951/ui-ux-spec.md`, merged as `cc9e01d7`) is the authority for screens, states and every sentence.
