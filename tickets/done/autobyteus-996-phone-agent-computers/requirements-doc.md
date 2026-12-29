# Requirements Document: autobyteus-996

## Document Status

- Status: `Approved`
- Solution revision: `SR-003` (approved baseline `SR-002`; two clarifications: the ⋮ entry is always there, and a started computer opens by a tap)
- Package: `autobyteus-996-phone-agent-computers`
- Request: autobyteus-996, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer. Date: 2026-12-29
- Approved by: `User`, 2026-12-29, in the Solution Designer's conversation, with the drawing: "I think it looks fine. It's great. Maybe just the open computer, the word, just change it to open. … And everything else I think it's fine. Of course, it really is a new beta." (DEC-001 earlier the same day)
- Supplement: `evidence/phone-computers.png`, a drawing (not the app) shown to the user; the button in its first screen now reads "Open"

## Problem And Desired Outcome

- The user's words: "if the agent created a computer and the agent needs me to login inside the computer when I'm outside, I think the computer area should show the computer, then I can take over."
- Problem: an agent stops at what only he can do (a sign-in, a captcha, a code). A paired phone is refused every computer outside an application, so he must go back to the desktop.
- Outcome: with the phone alone he sees the agent's computer in Computers, takes it over, signs in and gives it back.

## Use Cases

| UC | Kind | Trigger | Steps -> Outcome | Errors | Status | Current (evidence) | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | In a run on the phone: ⋮ → Computers | A list of this run's computers, the ones that stay, and the node's desktop when it has one; a tap opens the existing viewer in View only | The node can't be asked: message with Retry. Nothing to list: "No computers" text as on the desktop | Changed | Opens the node's desktop only; the entry is missing on a node without one, such as the desktop app's (`MobileRunTargetView.vue`, `showDesktop`) | Normal: the request |
| UC-002 | User | In the viewer he switches to Control, signs in, goes back | Works as in the viewer today; going back gives the computer up | Too many viewers, computer gone: existing messages | New | Refused, 403 (NAS-69) | Normal: the request |
| UC-003 | User | **Open** (today "Open computer") on the agent's `create_computer` card | That computer's viewer opens | Computer gone: the viewer says so | New on the phone | Button hidden on the phone (`ToolCallIndicator.vue`) | Normal: the agent tells him to use it |
| UC-004 | User | Start on a stopped computer that stays | It starts and shows Running; a tap opens it | Four already run: the desktop's message | New on the phone | Desktop only | Normal: such a computer stops after 30 idle minutes, so he meets it stopped when he is out |
| UC-005 | System | Phone removed or Phone Access off while he watches | The stream ends at once and the phone is refused again | - | New for these computers | Same rule for the node's desktop | Edge: node access model NA-11 |
| UC-006 | System | An application's computer is removed while the phone's viewer shows it (995 FU-005) | The page says the computer was removed, without Try again | - | Changed | "This computer can't be shown" with Try again | Normal: agents remove their computers |
| UC-007 | Contract | A phone asks to create, stop, edit or delete a computer, for an access code, or for shared folders | Refused, as today | - | Passing through | Owner only (NAS-77) | Edge: least access |
| UC-008 | User | Computers on the desktop; an application's computers on the phone | Same as current | - | Passing through | 739, 808, 986, 995 | Normal |

Rejected: a computer of a run on another node (its screen is on that node; the desktop does not show it either). A second list of every computer on the phone's start screen: not asked; he comes from the agent's message.

## Scope Guardrail

- In scope: UC-001 to UC-006.
- Out of scope: how long a computer lives; notifications to the phone; the agents' computer instructions (the Computer Engine's own package, see `follow-ups.md`).
- Non-goals: managing computers from the phone other than Start.
- Preserved: UC-007, UC-008; at most 4 streams per node and 2 per phone; no new credential in a URL.
- Prerequisites: none.
- Release (DEC-003): this ticket is finished only when both releases are out. No other release belongs to it.

| Order | Release | Version | Why |
| --- | --- | --- | --- |
| 1 | AutoByteus beta, after the merge | the next unused beta, expected `v1.5.22-beta.5` | UC-001 to UC-005 |
| 2 | Application SDK on npm (its four packages, always together), once that beta is published | a patch, expected `0.9.1`, tag `application-sdk-v0.9.1` | UC-006; its minimum AutoByteus version is that beta |
- Review authority: a blocking finding cites a requirement, criterion or use case above; new behavior is a `Requirement Gap`.

## Requirements

| REQ | Requirement | Use cases | Source |
| --- | --- | --- | --- |
| REQ-001 | A paired phone may list, view and control the computers the desktop's Computers tab shows for the open run: the run's own and the ones that stay | UC-001, UC-002 | DEC-001 |
| REQ-002 | A paired phone may start a stopped computer that stays; every other change stays the owner's | UC-004, UC-007 | DEC-001 |
| REQ-003 | Computers is in the ⋮ menu of every run on the paired node, as the desktop's tab is always there. A node with only its own desktop opens it in one tap, as today | UC-001 | The request |
| REQ-004 | Each row shows the desktop's name, state and Temporary mark; the existing viewer opens, unchanged, titled with that name | UC-001, UC-002 | DEC-002 |
| REQ-005 | The card's button works on the phone and reads **Open**, on the desktop too | UC-003 | The request |
| REQ-006 | Removing the phone or turning Phone Access off ends the access at once | UC-005 | NA-11 |
| REQ-007 | After a removal the application's page says the computer was removed, without Try again | UC-006 | Task comment |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001, 003, 004 | On a node without a desktop of its own, a run whose agent made a computer offers Computers; the list shows it by name | Phone-size browser and Android emulator with a real computer |
| AC-002 | 001, 004 | From the phone: open, Control, type into a sign-in page, press its button, go back; the page received it and no stream is left | Same |
| AC-003 | 005 | The card's button reads Open and opens that computer, on the phone and on the desktop | Phone-size browser |
| AC-004 | 002 | Start on a stopped computer brings it to Running; its earlier login is still there; with four running, the desktop's message | Real computer |
| AC-005 | 002 | Create, stop, restart, edit, delete, close, access code, shared folders and engine restart from a phone: refused as before | Node access tests |
| AC-006 | 006 | Remove the phone, or turn Phone Access off, with the viewer open: the stream closes at once, the next request is refused | Node access tests |
| AC-007 | 007 | Remove an application's computer while the phone's viewer shows it: the page's words and no Try again | Phone-size browser |
| AC-008 | - | Desktop Computers tab and applications on the phone behave as before | Existing tests |

Data continuity: no stored data changes.

## Decisions

| DEC | Question | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Which computers may a paired phone reach, and what protects them? | (a) only the open run's temporary ones; (b) also the ones that stay, with Start; (c) (b) behind an extra unlock such as Face ID. Recommend (b). An agent that needs a login kept uses a computer that stays, so (a) misses many of his cases. A phone can already start an agent, and an agent may use every computer that stays (`listUsable`), so the phone gains no new kind of power. The protection stays the phone's own lock and removing the phone, which ends access at once. (c) needs work in both phone apps and guards only this door **The user, 2026-12-29:** "if the agents on the computer can create a computer, and the computer will be shown on the computer's area. Why not? … I think it's better to make the phone have the same behavior." So (b): the phone's Computers does what the desktop's Computers tab does. Creating, changing and deleting are in the desktop's Settings, not in that tab, and stay there | User | Decided |
| DEC-002 | The look | A list in the phone's existing row style, then the existing viewer; see the drawing. **The user:** "looks fine … just change [Open computer] to open" | User | Decided |
| DEC-003 | Release after the merge | An AutoByteus beta, as for 986 and 995, so that he can use it on his phone. No stable release. UC-006 touches the application SDK, so the SDK goes to npm after the beta. **The user:** "Of course, it really is a new beta." And later on 2026-12-29: "we need to do releases in these tickets"; he left the number of releases to the team: two (Scope Guardrail, Release) | User | Decided |
| DEC-004 | A temporary computer is removed after 30 minutes without use, also while the agent waits for him | Measured in the code (`COMPUTER_LIMITS.idleMinutes`); a node cannot tell a waiting computer from a forgotten one, and each may hold up to 6 GB. A computer that stays is only stopped, and keeps its login. So keep 30 minutes, let the phone Start a stopped one (UC-004), and have agents use one that stays when a sign-in needs him (FU-001). The user is told | Solution Designer | Decided |
| DEC-006 | The button's word: on the phone only? | One card, one word: it says **Open** on the desktop too; for a screen reader its name stays "Open computer". The user is told | Solution Designer | Decided |
| DEC-005 | Must the phone's viewer and the list change for zoom or keyboard? | No, 986 did that for every screen the viewer shows | Solution Designer | Decided |

## Readiness Check

Content ready for approval: `Yes`. Approval recorded: `Yes`, SR-002. Ready for architecture design: `Yes`.
