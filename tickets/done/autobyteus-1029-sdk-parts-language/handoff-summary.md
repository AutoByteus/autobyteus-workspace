# autobyteus-1029 — SDK controls follow the page language

DR-001 · Medium / High · independent architecture, code and test review.
Delivery integrated d6fa808bec into the reviewed branch at fc58b677e4. Impact checks passed.
AC-001–011 verified locally (API-REV-001, 97.0%). [Delivery record](release-deployment-report.md).

**For application authors:** rebuild with a frontend SDK containing this change. The startup screen
uses the browser language until the host supplies one. Chat and computer viewer then follow the
startup client's language automatically. To use your own choice, pass a language object with
current() and onChange(listener) to mountAgentChat and mountComputerViewer. Update application-supplied
chat labels with chat.setTexts(...) without remounting. Existing messages and node-supplied reasons
remain as sent. See docs/custom-application-development.md, “Your page in the user's language”.

FU-001 (node-written runtime switch sentence) and FU-002 (narrow frame in mobile emulation)
go to Solution Designer. No physical phone, live microphone or model tested. No release authorized.

Delivered on personal in bc15fc0a92. The archived branch at 2d12e56cec passed the
[SDK check](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52600850197) before
merge; [the merged commit passed too](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52601670808).
No publication. User checkout fast-forwarded. Ticket worktree and branches removed.
