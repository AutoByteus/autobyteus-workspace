# Product Design Request: autobyteus-749, one header for an entered application

- Purpose: `New Request`
- Requested by the founder, 2026-12-07: "we could try, but send to product team to work on ui first".
- From: Solution Designer (Software Engineering Team), package `application-header-and-links-749`, Task autobyteus-749.

## The founder's words

- The problem, with screenshots (`evidence/founder/20.png` Proofline, `21.png` Lead Radar, `22.png` Lead Radar's leads): "both applications top look like they are duplicated, i guess the reason is that we have a special top row to show one control row, but that control row, make it a bit look duplicated."
- He first proposed: "maybe we could remove this separate control row, but making these two control buttons as overlays on the application page top corner itself, just put this maximize inside the three dots, and make the three dots menu on the top right corner of the application itself."
- Then he withdrew it: "no still a bad idea because it could happen that some vertical applications have some menus, then our platformc ontrol might hide the menu."
- He asked for the Solution Designer's suggestion (below), then said: "we could try, but send to product team to work on ui first".

## What the design must answer

How AutoByteus shows its controls for an entered application without a second header row and without covering the application's page. The controls are:
- the count of working agents (opens Agent activity);
- Full screen;
- the ⋯ menu: Agent activity, Configure, Reload page, Stop application;
- in Full screen: Exit full screen and Back to AutoByteus.

## Founder's rules for this design

- One header: the application's own. AutoByteus adds no row above the application's page.
- **Nothing of AutoByteus covers an application's page**, permanently or by default. An app's own menus and buttons, in any corner, must stay reachable. This also applies to today's Full screen floating button: its top-right corner position is what he now rejects.
- Every control the bar has today stays reachable.

## The Solution Designer's suggestion, the starting point the founder agreed to try

- **Beside the navigation:** the controls live in the application's running row of the left navigation (the row under Applications that already marks the shown app). The row reads "● Lead Radar · 2 working · ⛶ · ⋯".
  - With the panel collapsed to the icon strip, the app's strip icon opens the same menu.
  - In a narrow window (drawer), the drawer's row has the controls.
  - Rough picture: `evidence/mockup/mock-header.png`. It is DOM rearranged on a test instance, not a design.
- **Full screen:** the application has the whole window with nothing over it. Moving the pointer to the window's top edge slides down a thin AutoByteus strip (Exit full screen, Back to AutoByteus, ⋯), which hides again when the pointer leaves, as browsers and video players do in full screen. A keyboard way to reach it is needed too.

Product decides the visual form, the states and the details, and may propose something better that keeps the founder's rules.

## Current state and context

- The current design is the Product Team's approved autobyteus-732 package: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md` (VIS-001…VIS-025; the bar is VIS-005/VIS-006, Full screen VIS-007/VIS-021/VIS-025). This request changes its bar and Full screen control.
- Source today: `autobyteus-web/components/applications/fullMode/ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue`, `ApplicationFullModeHost.vue`, `components/applications/RunningApplicationRows.vue`, `components/layout/LeftSidebarStrip.vue`; base `origin/personal` @ `032c69e8e1`.
- Reproduction of today's duplication (installed 1.5.15-beta.12, test app): `evidence/repro/r1/01-entered-two-headers.png`.
- Real applications' headers (founder's screenshots):
  - Proofline: icon, name, and "How we measure" at the right.
  - Lead Radar: icon, name, and a note "Runs on your own runtime · nothing is posted" at the right.

## Required states (from the approved 732 behavior, which stays)

- Starting, running with and without working agents, couldn't start, stopping, Stop confirmation.
- Agent activity and Configure side panels.
- Panel expanded and collapsed to the strip; narrow window (390 px); Full screen; keyboard and screen-reader access to every control.
- Several running applications in the navigation, only one shown.

## Constraints and non-goals

- No change to the applications (Lead Radar, Proofline belong to the Applications Project).
- The phone runtime has no Applications.
- Links inside applications are a separate part of this Task (an engineering decision pending with the founder). They need no visible AutoByteus element.
- All other approved 732 behavior is preserved: leaving keeps the app running, the page as left, Stop, Agent activity, the simplified application page.

## Canonical artifacts

- Requirements (`Ready for Approval`; DEC-001 waits for this design): `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/requirements-doc.md`
- Evidence: `investigation-notes.md` (same folder)

## Solution Designer consistency check, round 1 (2026-12-07)

- Received: the founder's conditional approval after round 6 ("lets keep it, send to solution designer to validate to check the consisttencies if all good then its approve automatically"). Design branch `design/application-header-and-links-749` @ `6dddb4e4`, spec and VIS-001…017.
- Result: not yet consistent, four fixes:
  1. The desktop app shows no "Press Esc to exit full screen" note; that note is Chrome's interface. The spec must say what the desktop user sees on entering Full screen.
  2. The menu's items in the starting, couldn't-start and stopping states.
  3. The couldn't-start copy "or go back to AutoByteus" refers to the removed way back.
  4. Clarifications: (a) the red row appears only in the window that pressed Enter; (b) Esc leaves Full screen even when the app uses Esc itself, which is accepted.
- Requirement impacts to integrate on "consistent": REQ-002 and AC-001/AC-002 move to the navigation row and strip tile; Full screen is left by Esc; 732's REQ-003 "Back to AutoByteus" has no control.

## Product Design Request 2 (New Request, 2026-12-07): the link confirmation box

- The founder: "If many apps already do it like this, you know, they, I mean, why not just if this is, I mean, what already many apps already doing then let's do it. You know, it's like already industry practices." This followed the Solution Designer's explanation that Slack and Discord confirm before opening an outside link, and the suggestion of a box with "Don't ask again for <app>".
- What to design (REQ-006, REQ-007, AC-006):
  1. **The box** AutoByteus shows when an entered application asks to open a web link:
     - the full address, with the site emphasized (e.g. `x.com`);
     - **Open** (default, Enter) and **Cancel** (Esc);
     - "Don't ask again for <app>".
     
     Desktop app: it opens in the default browser. Browser (remote access): it opens in a new tab. It is a dialog the user triggered, like the Stop question, so it may cover the app while open (the founder's rule 2 is about permanent AutoByteus elements).
  2. **Taking it back:** in that application's Configure, a setting "Ask before opening links" (on by default; off after "Don't ask again").
- Constraints:
  - The box belongs to AutoByteus; the app's page cannot draw or press it.
  - Links open only from the application on screen.
  - en and zh-CN.
  - Narrow window (390 px) and keyboard (focus on Open; Esc cancels; focus returns to the app).
- Not to design: when the box appears is engineering's (a link click in the app). Apps built with the current SDK do not ask, so the box never appears for them.
- Context:
  - the integrated header design (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-header-and-links-749/ui-ux-spec.md`);
  - the 732 dialog style (Stop question);
  - requirements `requirements-doc.md` (DEC-003, REQ-006, REQ-007).

### Request 2: consistency check, round 1 (2026-12-07)

- Received: the founder's conditional approval of the link box ("approved", consistency check by the Solution Designer). Branch `design/application-link-confirmation-749` @ `7608ec0d`, VIS-021…VIS-030.
- Result: two fixes.
  1. Desktop Full screen and Esc must match the browser (A-02: Chromium's own Esc leaves the window's full screen, and the page never sees the key).
  2. The Links section shows for every application: the package cannot tell which apps can open links.
- Decided by the Solution Designer within the founder's approval: `mailto:` stays outside REQ-004 (he approved without asking for email links).
