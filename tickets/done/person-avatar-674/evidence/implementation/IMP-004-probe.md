# IMP-004 — Rendered probe (AC-001, AC-002, AC-004)

`autobyteus-web/tests/e2e/person-avatar-probe.mjs` runs on an owned stack, which it removes at the end:
- the worktree's `dist/app.js` with its own data root and HOME;
- the scripted AGY CLI (no inference);
- `nuxt dev` for the desktop;
- the node's `/mobile` bundle (`build:mobile-web`), reached as `192.168.77.69:<port>` and paired through Phone Access.

The picture is synthetic: an amber square with a white "Y". 7 of 7 cases pass. The record is `IMP-004/evidence.json`, with 13 screenshots.

| Case | What it shows | Screens |
| --- | --- | --- |
| S-001 | Profile is the first Settings item. With no picture: the icon, "Upload picture", no Remove, and the texts. After the upload, the preview draws the picture (80×80, round) and "Change picture" and "Remove picture" appear. `personProfile` and `person-profile.json` hold the address, and the node serves its bytes | `desktop-1440x900-settings-profile-{empty,picture}` |
| D-001 / D-002 / D-003 | Agent run, Team member (`editor` of a Team run) and stored (terminated) run. Every "You" row draws the picture: 36×36, round, `aria-label` "You", from the bound node | `desktop-1440x900-{agent-run,team-member,stored-run}` |
| P-001 | Phone, agent run and stored run: 22×22, "You", from a `blob:` object URL. The picture's requests carry `Authorization: Bearer <phone credential>`, and no credential appears in the address | `phone-390x844-{agent-run,stored-run}` |
| B-001 | A broken address (a missing file): the desktop and the phone show the person icon, and the slot keeps its size (36 and 22) | `*-broken-address` |
| R-001 | Settings → Remove: the preview shows the icon, the node keeps `{}`, and the conversation shows the icon | `desktop-1440x900-settings-profile-removed`, `desktop-1440x900-agent-run-removed` |

Console notes:
- The phone's 13 console 401s are all `GET /favicon.ico` on the node's origin (see `backend.log`). The browser asks for the favicon without the phone's credential. The 669 probe recorded the same, so it is a base condition.
- The one 404 is B-001's broken address, as intended.

Not covered by the probe: AC-003 (a peer run's "You" rows show the icon) needs a second node. `AgentEventMonitor.personAvatar.spec.ts` covers it instead, with the real run view, feed, rows, `UserMessage`, avatar and store, and with the run tree's peer decision doubled. That spec also shows that no picture is fetched for a peer run.

Run: `node autobyteus-web/tests/e2e/person-avatar-probe.mjs --output-dir <fresh dir>`, after the server build and `pnpm -C autobyteus-web build:mobile-web`.
