# Follow-ups: Computers (autobyteus-739)

Work found or decided during 739 that is not part of this ticket. Sent by the Solution Designer to the Project
Task Manager (FU-739-01 at once, on the founder's word, 2026-12-07; the others when 739 leaves the team).

## FU-739-01: Computers for applications (ticket 2, depends on 739) — founder-decided 2026-12-07

**Status: sent 2026-12-07; delivered as Project Task autobyteus-752 "Computers for applications" (depends on 739,
this file attached; not started until 739 is delivered and the founder says go).**

**Why separate.** The founder split the work: first refactor sandboxes into computers and make that foundation
solid (739); then, on top of it, make computers usable by custom applications. The application parts were worked
out with him on 2026-12-07 and moved here from 739's draft contract, so nothing is lost.

**The founder's framing for this ticket.** Start from the boundary between the platform and the application: the
bridge through which an application gets platform capabilities. Expose the computer as a platform service to
applications, and decide which capabilities it offers, possibly including streaming the computer's screen (GUI)
to the application. "The application logic decides what to do with the computer; the computer service must give it
enough capability." "Even though the user doesn't see the agents, they see the screen in the application and can
operate it."

**Draft ideas carried over (to be re-examined in that ticket's design, not decided):**

1. *Screen in the application page.* An application page is an opaque-origin iframe that can only reach its own
   application page path (`/rest|/ws/application-pages/<applicationId>/<pageToken>/…`;
   `api/security/application-page-origin.ts`); its own routes are under `backend/routes/*`, so a platform route
   `/ws/application-pages/<applicationId>/<pageToken>/computer-desktop?computerId=…&mode=view|control` does not
   collide. Same gate, stream bridge (`node-desktop-stream.ts`), input filter and close codes as 739's
   `/ws/computer-desktop`. Admitted only for a computer created by this application's agent runs; any other answers
   4404 unavailable (one application never learns another's computer exists).
2. *Frontend SDK helper.* `openComputerDesktop({ computerId, mode, container })` → `{ setMode, close, ended }`; the
   SDK brings the viewer (noVNC today only in `autobyteus-web`, custom build `1.7.0-g7c36fab`), so the app author
   writes no VNC code.
3. *Backend events.* The application learns about its computers from the platform, not from its agent: two new
   execution-event families on the existing journal (`eventHandlers`, at-least-once, with the run's `binding`):
   `COMPUTER_READY`/`computerReady` `{ computerId, agentRunId, expiresAt }` and
   `COMPUTER_REMOVED`/`computerRemoved` `{ computerId, agentRunId, reason: destroyed|expired|node-restarted }`. (Note 2026-12-07: 739's DEC-011 replaced the lifetime with idle removal, so `expiresAt` and
   `expired` no longer exist; read `idle` for the reason and drop `expiresAt` when ticket 2 designs these events.)
   Produced like `RUN_STARTED` (`application-run-observer-service.ts` →
   `ingressService.appendBindingLifecycleEvent`); `lookupStore` maps a run to its binding. The computer record gains
   `createdByApplicationId` (set when the creating run belongs to an application). The application's own logic then
   tells its page (`publishNotification`, its WebSocket or query); no page-side list from the platform.
4. *Standalone application hosts.* `autobyteus-app start` runs the same server code from an installation, hosting one
   application; platform routes under `/_autobyteus/…`; the page learns transport paths from the bootstrap
   (`StandaloneApplicationBootstrapPayload.transportPaths`, also the iframe bootstrap). Today it binds no sandbox
   manager ("Sandboxes are not available on this server") and has no remote collaboration. Idea: it owns plain
   computers (records in its standalone data dir), refuses computers with AutoByteus, serves
   `/_autobyteus/computer-desktop`, and both hosting modes' transport paths gain the computer desktop path so
   `openComputerDesktop` works unchanged.
5. *To prove there:* application agents get the computer tools by `toolNames` on every runtime (the MCP provider
   says "the catalog offers them only to agents whose definition lists them").
6. *Not there either:* an application backend creating computers without an agent (FU-739-03).

## FU-739-02: Remote computers from a paired node (follow-on named in the 739 Task)

A node without Docker uses computers of a paired node that has Docker. 739 keeps Docker details out of what agents
see, except host folder paths (`workspaceFolder`, `runMemoryFolder`), which a remote computer must replace.

## FU-739-03: Computer service for applications and a hosted service (idea, founder 2026-12-07)

Step 3: the same create/run/destroy/screen offered to applications through an API, without an agent. Step 4: a
hosted computer service (microVMs per computer, accounts, payment, abuse handling, users' sessions). Step 4 is a
business decision for the founder.

## FU-739-04: Plain computers on zh nodes (found in design, 2026-12-07)

A plain computer starts from the default base variant (`baseImages.default`); the node does not know its own
variant at runtime. A node from the `zh` release therefore gets a computer without the zh variant's Chinese fonts
and Pinyin input (browser-docker `Dockerfile:72-79,106-107`). To check first: whether the default image renders
Chinese pages acceptably. Suggested Task: let a node know its base variant and start plain computers from the same
variant. Not urgent. Sent: no.

## FU-739-05: Computers on the phone (found in design, 2026-12-07)

The phone's view is labelled "Computers" (DEC-009) but shows only the node desktop; `/ws/computer-desktop` and
`/rest/computers` are owner-only in 739 because no phone screen uses them (design SR-007). Suggested Task: computer
tiles in the phone's Computers view for the viewed run, and the two routes opened to phones (Node Access Model rows,
2 streams per phone as today). Not urgent. Sent: no.

## FU-739-06: An isolated instance's default data root is too deep for its node's control socket (found in API/E2E, 2026-12-08)

Found by the API/E2E engineer (execution report, API-L08). `pnpm isolated-app start` without `--data-root` creates
the data root under the macOS temp folder (`/private/var/folders/…/T/autobyteus-isolated-root-XXXXXX/server-data`).
The node's local control socket there is 131 bytes long, over the 103 a Unix socket path may have. So the node opens
no control socket, and `node dist/node-access-cli.js access-code --data-dir <root>/server-data` (and any other client of
that socket) fails with "The node's local control socket path is 131 bytes, longer than the 103 bytes a Unix socket
path may have … Use a shorter data folder path." Evidence: `evidence/API-L08/` (the probe now passes a short
`--data-root` under `/tmp`). Outside this ticket: the isolated-app launcher and the node-access socket are unchanged
by 739. Suggested Task: give isolated instances a short default data root on macOS (for example under `/tmp`), or say
in `docs/isolated-app-instances.md` that the access-code CLI needs `--data-root` with a short path. Not urgent. Sent: no.

## FU-739-07: A computer's browser shows Chromium's `--no-sandbox` warning bar (found in delivery, 2026-12-08)

- **Found by:** delivery engineer, verification from the evidence.
- **What is wrong, where:** every computer's Chromium starts with `--no-sandbox` (the base image's
  `CHROMIUM_NO_SANDBOX=1` switch), so it shows its own bar "You are using an unsupported command-line flag:
  --no-sandbox. Stability and security will suffer." The user sees it when viewing or controlling a computer. Neither
  the requirements nor the design says whether it may show.
- **Evidence:** `evidence/API-L08/API-L08-tile-control-typed.png` (the bar under the address bar).
- **Why it is outside this ticket:** every acceptance criterion passes with it; the risk it names is stated in the
  data contract's security statement. Removing it is a visible choice nobody has approved.
- **Urgent:** No.
- **Suggested Task description:** decide whether the bar should show; if not, turn the warning off in the desktop base
  image for the switch (for example Chromium's managed policy `CommandLineFlagSecurityWarningsEnabled`), publish
  `autobyteus/chrome-vnc` 1.5.1 and move the pin.
- **Decision so far (2026-12-08):** 1.5.0 was published with the bar. That is the Solution Designer's decision; the
  founder approved publishing the image, not the bar, and the PM has told him about it.
- **Sent:** no.
