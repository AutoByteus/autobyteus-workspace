# Solution Revision Record — autobyteus-945

| Revision ID | Phase | Trigger | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | The user's direction of 2026-12-24 | N/A | Draft | all | First coherent baseline |
| SR-002 | Requirements | Review of the Product Team's design | Draft | Draft | UC-001, 003, 007, 008, 011; REQ-005, 013, 014, 015; AC-011, 012; DEC-009 | Port can be changed; cloud start by command; new codes without removing devices |
| SR-003 | Requirements | The final design and its open choice | Draft | Draft | UC-005, REQ-013, AC-010, DEC-010 | Design approved; the phone connects with one tap |
| SR-004 | Requirements approval and architecture | The merged design; the measurements | Draft | Requirements Approved; design Ready | all | Contract, design spec; Large, High |
| SR-005 | Architecture | ARCH-REV-001, Fail (Design Impact) | Ready, not passed | Ready for review round 2 | AR-001 to AR-009 | Page and program contract added; eight rules corrected |
| SR-006 | Architecture | ARCH-REV-002, Fail (Design Impact) | Ready, not passed | Ready for review round 3 | AR-010 to AR-014 | Three error cases decided, two lists completed |
| SR-007 | Requirements | The user, 2026-12-24: the ticket includes the releases | Approved; design passed (ARCH-REV-003) | Approved | REQ-016, AC-013, DEC-011 | Release order added; software design unchanged |
| SR-008 | Evidence | IR-001: built parts done, prerequisite 834 open, iPhone check half run | Approved; design passed | Unchanged; ticket waits for autobyteus-834 | REQ-013 (D-11) | Three decisions on how to go on |
| SR-009 | Architecture | CRR-001, CR-945-02 (Design Impact), CR-945-03 | Passed (ARCH-REV-003) | Ready for review | CR-945-02, CR-945-03 | One clock for report and lookup; a code for another device is refused |
| SR-010 | Requirements | The user, 2026-12-24, chose the name | Approved; design passed (ARCH-REV-004) | Approved | DEC-005 | Shown name "AutoByteus VPN"; no permission needed |
| SR-011 | Evidence | The user, 2026-12-24: "the task should be continued, right? But now nobody is working" | Waits for autobyteus-834 | Goes on | none | Build on 834's reviewed branch instead of waiting for its merge |
| SR-012 | Requirements and architecture | API/E2E's question on Windows | Approved; design passed (ARCH-REV-004) | Approved within the direction; ready for review | UC-002, REQ-017, AC-001, AC-014, DEC-012 | The Windows app joins a VPN, but does not offer to run one |
| SR-013 | Architecture | ARCH-REV-005, Fail (Design Impact) | Ready, not passed | Ready for review | AR-017, AR-018 | Phone Setup in `nat` selects the VPN itself; wording |
| SR-014 | Requirements and architecture | CRR-006: CR-945-09, RG-1; FU-011 | Approved; design passed (ARCH-REV-006) | Approved within the direction; ready for review | REQ-013, REQ-015, REQ-018, AC-015 to AC-017, DEC-013 to DEC-015 | Firewall sentence, `lastAnswered`, the server computer's name |
| SR-015 | Architecture | ARCH-REV-007, Fail (Design Impact) | Ready, not passed | Passed (ARCH-REV-008) | AR-019; AC-016 | The old address is also tried at the present port |
| SR-016 | Release order only | Project Task Manager: autobyteus-60 also plans contract version 6 | Passed (ARCH-REV-008) | Unchanged | None | First to merge takes 6, the other 7; checked right before the merge |

## SR-001 — a VPN server as its own network provider
- Changed from the Task's text: the Task asked for a WireGuard server set up by hand for the user. In conversation he asked for the extension to run the server itself.
- Approval: the direction is the user's ("Let's build it"). The requirements are not yet approved as a whole.
- Evidence: `probes/hub-probe`, `evidence/01-hub-probe.txt`.
- Next: DEC-007, the open proofs, then the data contract and the design.

- 2026-12-24, after SR-001: DEC-005 (name) and DEC-007 (Product Team) decided; `product-design-request.md` added. No change to intended behavior.
- 2026-12-24: DEC-005 changed by the user to "AutoByteus WireGuard VPN"; trademark permission is needed before publishing.
- 2026-12-24: one scan on the phone (DEC-008, REQ-013, AC-010), the user's direction. REQ-007 evidence corrected: plain WireGuard takes 132 s for an idle device. The reconnect fix was left unmeasured. (Corrected 2026-12-24: this entry said "the user ended the experiments". He did not; how much to test is the Solution Designer's decision.)

## SR-002 — from the design review
- Cause: the design showed a fixed port, no way to start on a server without a window, and an address change that made the owner remove every device.
- Result: `product-design-review.md`. The main path of the design is approved; the final pictures are pending.
- Next: the final design, then the data contract and the architecture.

## SR-003 — final design approved
- Design commit `772bdf6d`: the seven points are built. Checked from the specification and the pictures, not by operating it.
- The phone app connects with one tap instead of by itself (DEC-010).
- Next: the merge, then the data contract and the architecture.
- 2026-12-24: `data-contract.md` drafted ahead of the approval; not validated and not approved.
- 2026-12-24: contract probe added and run (`evidence/03-contract-probe.txt`). It changed the contract: a one-time ip for codes, and `ack`. Reconnect after a crash is being measured.

## SR-004 — requirements approved, design ready
- Approval: by the Solution Designer within the user's direction ("Let's build it"; "Your solution designer, you decide, okay?"). No open decision changes scope. The user is informed in the conversation.
- Evidence changed: REQ-002, 007, 009, 011, 013, 015 (`evidence/03` to `05`, code reading). No change to intended behavior.
- Contract: version 6 on top of autobyteus-834; an added phone gets an ordinary pairing link; new fields `homeNetwork`, `lastSent`, `refused`, `server.devices`, `last-known.json`; the cloud command's messages.
- Design: `design-spec.md`. Classified Large, High. Next: architecture review.
- Order: the program, the launcher and the phone apps can start now; the node, the package and the web app wait for autobyteus-834.

## SR-005 — answers to ARCH-REV-001
All nine findings accepted. Requirements, approval and classification (Large, High) unchanged.

| Finding | Answer | Where |
| --- | --- | --- |
| AR-001 | The pairing exchange is the one writer of `privateNetworkDevice`, for the tap and for the usual code; stored only for a phone of this node's own VPN server | C6, DS-4, Ownership Map |
| AR-002 | C8: the answer of `page`, every action with its refusals, one table of conditions; machines in C4; the port in `server` | data contract |
| AR-003 | `NodeVisibility` alone owns the defaults; the switch resets the shared setting only | DS-9, Ownership Map |
| AR-004 | `--address` through the command, C7 and `start` | C7, launcher |
| AR-005 | Not waited for only while it needs setup; otherwise today's rule | D-5, C5, DS-9, Ownership Map |
| AR-006 | Look only with an own address in `10.94.0.0/24` | D-11 |
| AR-007 | The socket declares the one method it asks; the composition passes the owner | Dependency Rules |
| AR-008 | Way to connect `vpn`; `GLOSSARY.md` in the change list with its entries | D-12, file mapping |
| AR-009 | The 404 of `/rest/remote/info` | Security rule 4, C6 |

Residual notes taken in: `vpn-start` never waits; `describesSameExtension`; the calling extension's id on `deviceRemoved`; no local network in a container; what Remove can revoke; no domain update from another network; removing the extension does not revoke phones (changed from SR-004, because the dialog does not say it).
Found while doing it: a computer that joins the same server again keeps its key, and so its row.

## SR-006 — answers to ARCH-REV-002
All five findings accepted. Requirements, approval and classification (Large, High) unchanged.

| Finding | Answer | Where |
| --- | --- | --- |
| AR-010 | The public address is also asked while the local network differs from `home`, and at each saved address. Unknown never means "another network" | D-9; C1; C8 |
| AR-011 | The launcher owns the check. Docker tries the port with a throwaway container before the node's container is touched; a VPN bind failure never changes the node's port | Launcher |
| AR-012 | `lastSwitch.cause`, from the new role field `problem`; three sentences in both languages; the way to a new code | C5; DS-9 |
| AR-013 | Four actions named; `domainUpdate` passed along with the same address, ended with a new one | Boundaries |
| AR-014 | `noAddress` in C6, `PORT_INVALID` and `ADDRESS_INVALID` in C7 | C6; C7 |

The three sentences of AR-012 are new: the approved screens have no text for a switch that went back.

## SR-007 — the releases belong to this ticket
- Trigger: the user, 2026-12-24: "Of course, this ticket includes the release of the extension. And if our products also are updated, should release both updates, please update your requirements. We should have release for both our core product and our extension."
- Added: REQ-016, AC-013, DEC-011; design, "Release order" (from the existing release guides).
- Not changed: product behavior, contract, owners, files. No new architecture review: ARCH-REV-003 still covers the software design. Classification unchanged (Large, High).
- Effect on permissions: his word for the extension's release and the AutoByteus beta is given. Stable waits until he has tried the beta. His own router, domain, phone and servers still need his yes each time.

## SR-008 — decisions after IR-001
Requirements and design unchanged.
1. **Wait for autobyteus-834.** It was a known prerequisite. The Project Task Manager is asked to say when it is in `personal`; the implementation engineer then rechecks C5 and builds the rest.
2. **The iPhone check does not hold the rest back.** Apple's documents support both open points (`investigation-notes.md`), and if the app still can't see the address, the way out is designed: Phone Setup's code as the second step (REQ-013). It touches no other part. It runs on the user's iPhone as soon as he agrees, at the latest with the beta.
3. **The finished parts are reviewed now, while the ticket waits:** the VPN program first, then the launcher and phone apps. The program listens on the internet, depends on nothing in 834, and a finding is cheapest before the node is built on it. This is a review of parts: it does not start API/E2E, and the full review still follows.

## SR-009 — answers to CRR-001
Requirements and classification (Large, High) unchanged.
- **CR-945-02.** Cause: two independent clocks, so a lookup could not say on which network it was made. The program's own lookup clock goes; each report starts the lookup, and a changed address counts only when the next report names the same network. Considered and not taken: only waiting for a newer report while both clocks stay (the cause stays, and more orders to test); the program comparing its own interface addresses (two owners of "which network", and it sees nothing useful in a container).
- **CR-945-03.** Refuse, not clear the other row: clearing would show the wrong name for the computer, and the one that needed the code would stay cut off without a word.
- CR-945-01 and CR-945-04 are local fixes within the design.
- Left as it is: a server that looks up its address elsewhere, sleeps before the next report and wakes at home takes the foreign address until the second report after that, then corrects itself.

## SR-010 — the name is "AutoByteus VPN"
- Trigger: the user, 2026-12-24: "If you need to draft an email, then change the name. Yeah, use A", where A was "AutoByteus VPN".
- Changed: DEC-005; the name in the solution documents. Ids, program name, contract and behavior stay. No new architecture review: only a shown text changes, and the approved screens planned for it.
- Earlier entries, the Product Team's files and the reviewers' reports keep the old name as history.
- To change in built parts: comments and help texts in the launcher, the phone apps and three READMEs (implementation engineer).

## SR-011 — build on top of 834 now
Replaces decision 1 of SR-008. Requirements and design unchanged; only the order of work.
- Why it is safe: 834's code passed its review (its CRR-006, commit `a2b36d98ca`); only its API/E2E run is open. Its extension contract is unchanged since the commit this design was read against (`f4e92880db`). A trial merge of both branches has no conflict (`git merge-tree`, 2026-12-24).
- What it costs: if 834 still changes, this ticket merges the change and rechecks C5.
- What still waits for 834 in `personal`: this ticket's own merge, every push of its workspace and extensions branches (they hold 834's commits), and its releases.
- Closed, 2026-12-24: 834 is in `personal` (merge `58d0740f99`, beta v1.5.21-beta.4) and in the extensions repository's `main` (`b3ec7c6`). Both contain the commits this ticket builds on. After them only documents changed and no code or contract (checked with `git diff a2b36d98ca origin/personal`, `git diff 445864b origin/main`). Nothing waits for 834 any more.

## SR-012 — Windows
- Trigger: the API/E2E engineer: requirements and design never said that the Windows app's node runs in WSL, where other devices usually can't reach it. A gap of the first investigation, passed by every later stage.
- Decided (DEC-012): no Start in the Windows app; the page says where to start it. Join and Phone Setup work there.
- Also found: on a joined Windows computer Phone Setup's WSL card would hide the VPN's code.
- **Evidence decision** (asked for by API/E2E): alternative B. Microsoft's documents are enough to show that the server can't be offered; no Windows run is needed for something that is not offered. AC-014 is proven on a node that is told it runs in the Windows app. Joining from a real Windows PC stays unproven until one is on; accepted until the beta, because it needs outgoing connections only.
- Approval: Solution Designer, within "Your solution designer, you decide, okay?"; it narrows UC-002, so the user is told at once and can reverse it. Classification unchanged (Large, High).

## SR-013 — answers to ARCH-REV-005
Requirements' behavior and classification (Large, High) unchanged.
- **AR-017:** in `nat` the panel selects `vpn` after every load, ready or not; the block carries the VPN's name; two cases in the Design Walk, to be tests.
- **AR-018:** all five: Docker on Windows and the PowerShell `vpn` in D-13 and DEC-012; Windows in the guide's row; `autobyteus-web/docs/remote_access.md` in the file mapping; the card exists only in `nat`; `host()` reworded.

## SR-014 — answers to CRR-006
Classification unchanged (Large, High).
- **CR-945-09** (DEC-013, D-14): the port note on a Mac names macOS's question before it comes; the help says where to allow it. No signing in this version.
- **RG-1** (DEC-014, D-15): a joined computer keeps the last address that answered until the new one answers.
- **FU-011, in part** (DEC-015, D-16): found while reading the evidence. On the main path for a cloud server the phone would say "1e09d39d66fa is on your VPN. Connect only if this is your computer". That breaks REQ-013's check by name, so the `vpn` command gives the container the server computer's name.
- CR-945-07 and CR-945-08 are local fixes, passed on to the implementation engineer.
- Approval: Solution Designer, within the user's direction; the user is told.

## SR-015 — answers to ARCH-REV-007
Classification unchanged (Large, High).
- **AR-019:** the order to try and the moment of writing `lastAnswered` are exact now (C1); the case is in the Design Walk and in AC-016, with a network that behaves like a home router.
- Both suggestions taken: the launcher's node name is the fallback for the host name; whether macOS asks again after an update is tried once before the release, and the owner's guide mentions it.

## SR-016 — who takes contract version 6
Proposed by the autobyteus-60 designer, agreed here. The two changes share no field, so either order works. Only the number can change, so no new architecture review.
