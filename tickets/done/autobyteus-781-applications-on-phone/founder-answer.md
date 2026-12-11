# Applications on the phone — the answer (autobyteus-781, 2026-12-11)

Result for the founder and the Project Task Manager. Investigation only: nothing was built.

## The answer: yes, with conditions

Your phone can show and run your applications. iPhone and Android, the store rules and the applications themselves are all fine. What stops it today is in AutoByteus: four access rules on the node, plus the phone screens that do not exist yet. The first version is one ticket of medium size. Its security change needs your yes, and it should be built after 774.

## What I checked, and what I found

**1. Can the phone open an application's screen?** Yes, the phones can run it. I built a stand-in node that serves an application page the way AutoByteus does: a locked-down frame, the handshake with the page around it, and the app's requests and live connections. I opened it on the iPhone simulator and on an Android emulator. Both ran it.

Four blockers on our side:

- **B1. The app's screen has no way to prove it comes from your phone.** On the desktop, the app attaches its key to every request the app's screen makes. A phone app cannot do that inside a frame. The frame also cannot read the phone's key, by design. Result: the node answers 401 to every request the app's screen makes (measured on a test node).
  - The fix that works on both phones: put a phone-specific pass into the app page's address. It is valid for that one phone and that one app only. It changes when the node restarts and stops when you remove the phone.
  - Cookies were the other idea. They fail on Android: the frame sends no cookie at all (measured).
- **B2. The app's live connections are closed to phones.** Lead Radar's updates and Proofline's live dossier run need them (measured: refused).
- **B3. A phone may not start an application.** Today only the desktop starts or stops apps (measured: refused).
- **B4. The phone cannot see which applications are running.** That feed is closed to phones (read in the code).

The way you reach your node from outside (Tailscale, home Wi-Fi, your VPN) works for applications too. Their pages come from the same address as the phone page.

**2. Do the applications fit a phone?** Yes. I installed Lead Radar (1.1.0) and Proofline (0.2.2) from the public list on a test node and opened them at 320, 360, 393 and 412 pixels wide, on iPhone and Android engines. Both open and fit, with no sideways scrolling.
- I only checked their first screens. Their result screens with real data need provider keys, which a test node does not have.
- Computer Desk (the 752 demo) is not a phone app yet: its computer screens are owner-only.
- No rule for app authors is needed for version 1. Later, I suggest a "works from 360 pixels wide" rule:
  - written in the application SDK's guide;
  - checked when an app is published to the signed list.

**3. What would the phone show?** My proposal:
- an Applications entry;
- the list of installed applications, with a Running mark (the same list model as 774);
- tap one to open it full screen, with Back.

Not on the phone: installing, updating, removing and configuring stay on the desktop. Apple's rules also forbid a store inside the app.

An app's own agent runs already appear in the phone's run list when "Show application runs" is on, so nothing new is needed there. The app shows its own activity on its page.

**4. Security: what a paired phone can reach.** Today a paired phone:
- can read the list of installed apps and their settings, but sees each secret only as "set" or "not set", never its value (measured);
- can already use an app's backend directly;
- cannot install, start, stop or configure apps.

The first version adds no new kind of access. It lets the app's screen use what the phone may already do, plus the live connections.

**One serious problem found on the way:** a paired phone can download the node's vault file and its key, which means every stored secret: provider keys, app keys, GitHub tokens. I measured it on a test node, not on your data. It is older than this ticket, and the PM opened **autobyteus-782 (urgent)** for it. It does not block the phone apps, but I recommend doing it first.

**5. Store rules.** What I read myself:
- **Apple's developer agreement, section 3.3.1(B).** Downloaded JavaScript is allowed if it does not change the app's advertised purpose and does not create a store for other apps.
- **Apple's review guidelines 2.5.2, 4.7 and 4.2.7.** Web apps (HTML5/JavaScript) are allowed in WebKit; no store for other software.
- **Google Play's policy.** JavaScript in a WebView is explicitly allowed.

So: allowed, as long as the phone shows only your own installed apps (no store) and the store descriptions mention applications. Two things I could not verify in advance, because they depend on the reviewer:
- whether Apple's reviewer reads node applications as "mini apps", which would add duties: a list of the software, and an age check;
- what App Review decides about a submission it has not seen yet.

**6. The smallest first version and its order.**
- **What it does:** the founder opens Applications on the phone, taps Lead Radar, and it works, live updates included.
- **What it takes:**
  - on the node: the phone-specific page pass, the live connections and the running feed opened to phones, and (if you agree) the phone allowed to start an app;
  - on the phone page: the list, and the full-screen app with Back;
  - in the native phone apps: nothing, as far as the code shows;
  - updated store descriptions.
- **Size:** medium. Because it changes a security rule, it gets the architecture review before building.
- **Order:** after 774 is merged (774 is rewriting the same application list code), and after or alongside 782.

## Your decisions

1. **Build it after 774?** I recommend yes.
2. **The phone-specific pass in the app page's address** (a change to the rule "no keys in addresses"). It is bound to one phone and one app, stops on restart or when you remove the phone, and is never logged. I recommend yes: it is the only way that worked on both phones without changing every app.
3. **May the phone start an application that is not running?** Stop, reload and configure stay on the desktop. I recommend yes: otherwise the demo fails whenever the app is stopped, for example after a node restart.
4. **Should the Product Team design the phone screens** (entry, list, full-screen app)? I recommend yes.

## Evidence (all in the ticket folder)

`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone/tickets/in-progress/autobyteus-781-applications-on-phone/`
- `investigation-notes.md`: sources, the three probes, the store rule texts, and the question-4 table.
- `requirements-doc.md`: the proposed first version (UC/REQ/AC) and decisions DEC-001..DEC-009.
- `solution-revision-record.md`: SR-001.
- `follow-ups.md`: FU-781-01, now autobyteus-782.
- `evidence/probes/`:
  - `probe01-*`: the phone engines (iOS and Android screenshots and results);
  - `probe02-*`: phone access on a real test node, and the eight phone-size screenshots of Lead Radar and Proofline;
  - `probe03-results.json`: the vault finding.

Every probe ran on test-owned nodes, data and devices; all were cleaned up. No credential or secret was printed or stored.

## Package context

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone`
- Branch: `codex/autobyteus-781-applications-on-phone`
- Base: `origin/personal` `a5fd91882b`
- No commit: the ticket documents stay uncommitted until the founder decides.
- Status: Ready for Approval. Waiting for the founder's four decisions. Nothing is built before he decides (Task constraint).
- Route: `get_handoff_rules` (2026-12-11) has no rule for an investigation result waiting for the user's decisions (its rules start at "Architecture Design Complete"), so the result returns to the delegating agent, `/project_task_manager`. Follow-ups: FU-781-01 was already sent (autobyteus-782); no unsent rows.
- Next action: when the founder answers, the Solution Designer records the decisions, briefs the Product Team (if decision 4 is yes) and designs the build after 774.
