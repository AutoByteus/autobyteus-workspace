# Product Design Request — autobyteus-781: Applications on the phone

- Purpose: `New Request`
- From: Solution Designer, Software Engineering Team (run `solution_designer_69396e58d15246ac923b11754b063779`), on the founder's word
- Date: 2026-12-11
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone/tickets/in-progress/autobyteus-781-applications-on-phone/`

## The founder's words

- "does it make sense to also show the applications on the mobile phone … currently I mostly use my phone to work, when I go out I can just show people: this platform actually is able to run vertical applications as well."
- After the investigation showed it is possible: "if it's possible then we definitely need to do it and we need to somehow to have some kind of design … ask a project product team think about the roughly done … you will communicate with the product team for the design."
- "let's build it after 774 but we can work on the UI design" — design now; the build starts after autobyteus-774 (the desktop Applications page) is merged.

## What the design must answer

The phone screens that let the founder, away from home, open his node's installed applications from the AutoByteus phone app (iOS and Android) and show one running to someone:

1. **Where Applications lives on the phone.** Today the paired phone has one main screen, the run list (`autobyteus-web/components/mobile/runList/MobileRunList.vue`): a header with the node button (name and connection state) and the ⋮ "On this phone" menu (text size), the runs, and the round "+" for a new run. There is no tab bar. How does one reach Applications and come back to runs? (Options I see, not prescribed: a Runs / Applications switch in the header; an Applications row or section on the run list; a bottom bar. Your call.)
2. **The Applications list** (UC-001): the node's installed applications, each with icon, name, short description and a Running mark. Nothing to install, update, remove or configure: no "Available" section (Apple's rules forbid a store inside the app; installing is an owner action on the desktop).
3. **An application open on the phone** (UC-002): full screen, showing the application's own page (it is the app's own web page, the same as the desktop shows; you design the frame around it, not its content), with a way back. The app page needs nearly all the screen. Show how the founder knows which app he is in and gets back, without taking much height.
4. **States**, each designed:
   - list loading; list empty ("No applications on <node>. Install them from AutoByteus on your computer."); node not reachable (the phone's existing banner);
   - application opening (the app's page is starting); opening failed (the node's reason and Try again);
   - **an application that is not running.** The founder has not yet decided whether the phone may start it (DEC-003). Design both: (a) tapping it starts it ("Starting Lead Radar…" then open), recommended; (b) "Lead Radar is not running. Start it from AutoByteus on your computer."
   - the node restarted or the phone was removed while an app is open (the page stops; Try again / the phone's usual "paired again" flow);
   - the application asks to open an outside link: "Open pubmed.ncbi.nlm.nih.gov in your browser?" Open / Cancel (DEC-006, decided).
5. **iPad landscape**: the phone shell shows the list as a 380 px pane and other screens in the right pane (autobyteus-279). Say what Applications does there (list in the pane, app in the right pane, or the app full width).

## Settled (do not reopen)

- Phone sees installed applications only; installing, updating, removing, configuring, stopping, reloading and computers stay on the desktop (requirements-doc DEC-005, Rejected Scenarios).
- No new screen for an application's agent runs: its runs already appear in the run list when "Show application runs" is on, and the app shows its activity on its own page (DEC-009).
- The list model is 774's catalog: `id`, `packageId`, `name`, `description`, `iconAssetPath`, plus Running state (774 `design-spec.md` §"Applications List Model", worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page`). Fields not in it (version, publisher) are not on the phone unless you make a case.
- The phone shell's existing look (header, text-size setting via `assets/css/phone-text-size.css`, 16 px inputs, 44 px touch targets) is the base.

## Feasibility (so nothing is designed on an unproven claim)

| What | Status | Evidence |
| --- | --- | --- |
| A phone app can run an application page (frame, handshake, requests, live updates) | Proven on iOS WebKit and Android Chrome engines | investigation-notes PROBE-01 |
| Lead Radar and Proofline fit at 320–412 px | Proven for their first screens | PROBE-02 screenshots (attached) |
| The node lets the phone open an app's page | **Not yet**: needs the build (the phone-bound page pass, DEC-002, still with the founder) | PROBE-02 |
| The phone starts a stopped app | Depends on DEC-003 (design both) | PROBE-02 (refused today) |
| The phone shows which apps are running | Needs the build (running feed opened to phones) | Read |

## Out of scope for this design

The applications' own pages; the desktop Applications page (774); the vault issue (autobyteus-782); store screenshots and descriptions.

## Founder review

The founder reviews the design with you as you normally do; I integrate the approved result into the requirements and design for the build. Questions about scope or behavior: ask me (`solution_designer_69396e58d15246ac923b11754b063779`).
