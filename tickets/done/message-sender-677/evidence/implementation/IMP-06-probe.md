# IMP-06 — Rendered probe (AC-001, AC-002, AC-003)

- Command: `node autobyteus-web/tests/e2e/message-sender-probe.mjs --output-dir <this folder>/IMP-06`.
- Built after `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-web build:mobile-web`. Commit `03f263d9d4`; darwin-arm64; headless Chrome; 2026-11-30.
- The stack is owned and removed: two built nodes (beta, the window's node; alpha, its peer), `nuxt dev`, the phone bundle and a scripted LM Studio.
- The person's picture is synthetic (an amber square with a "Y").
- Result: **4 of 4 pass** (`IMP-06/evidence.json`).
- Since that run, the probe changed only in cleanup: alpha's log is now sanitized too.

| Case | Checks | Screens |
| --- | --- | --- |
| D-001 | Delegated agent run on the desktop, before and after a reload. One "New task" notice holds the packet; no user row holds it; the one user row is "You" with the picture, 36×36 | `desktop-1440x900-delegated-agent-run.png`, `…-reloaded.png` |
| D-002 | The delegated Team's coordinator: the same | `desktop-1440x900-delegated-team-coordinator*.png` |
| D-003 | A run alpha delegated to beta. Its packet is a "New task" notice (the node form). Alpha's owner's message shows the default icon, named "Owner of node alpha"; no picture and no "You" | `desktop-1440x900-peer-owner-message*.png` |
| P-001 | Phone 390×844: the same three. The person's own row is 22×22 with the picture and "You"; the peer owner's has the icon and "Owner of node alpha" as its speaker line | `phone-390x844-*.png` |

Console: 11 phone 401s, all `/favicon.ico` without a credential. This is 674's recorded base condition; no page response failed.
