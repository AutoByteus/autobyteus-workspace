# API/E2E Execution Coverage Report — autobyteus-661

Latest result: **Round 18, merge 4 (delivery's base refresh; CRR-049, CRR-050) on 143bb50790: Pass**, 94%. The merge's resolution and CR-PC-03 hold; the incoming cases that pair nodes pass on 661's pairing. Round 17 and the earlier rounds follow unchanged.

# Round 18 — merge 4 on 143bb50790: Pass

- Trigger: `/code_reviewer` CRR-049 + CRR-050, from `delivery-base-refresh-request.md`. Revision `API-REV-020`. Large / High.
- Head **143bb50790**: merge 532a917b52 (origin/personal fb362a7e57: 685 Rounds C, D1, D2; 688 Part A), docs 3e8e1f30ba, CR-PC-03 (22 unused message keys removed, en and zh-CN). Fresh clone `/tmp/661-api/r18/clone` (a reboot had cleared `/tmp`).
- Rules: one heavy run at a time, `--maxWorkers=2`, `uptime` before each (the start load is in each log line of `checks.sh`'s output: 9–18); env -i allowlist, fresh HOMEs, nothing under `~/.autobyteus`; no desktop this round (so no keychain).

## What this round had to test, and why (from the diff)

- Incoming product files (`481e728729..532a917b52`): 25. Touched by 661's own commits too: **one**, `AddNodePanel.vue` (the resolved conflict). The other 24 are 685/688 code that 661 never changed; their tickets validated them on origin/personal, and the implementation ran the incoming web specs here (263/263).
- After the implementation's checks: **CR-PC-03** only (message keys deleted): can break text lookups and rendered text.
- Test files the merge changed: the 685/688 cases that **pair nodes** were written for origin/personal's invites and run here on 661's grant pairing for the first time (`message-sender-built-server` MS-E2E-005; the phone probe's `mobile-person-avatar-cases.mjs`: MSP-124, MSP-685-2, MSP-685-3). The other changed probes and harnesses (`earlier-page-notice-cases` (its "paired" is the phone's Phone Access pairing), `mobile-conversation-order-688-cases`, `projects-feature-probe`, `stop-generation-wire`, `recent-run-projection-graphql`, `test-support/conversation-order`) pair no nodes.
- Not changed by the merge: `remote-delegation-two-server.e2e.test.ts` and the server's peer routes (`admitsOwner` included). Round 16's 61/61 holds for the RC-35 family.

| Area | Reused (by whom, where) | Run here |
| --- | --- | --- |
| Frozen install, server typecheck, `codegen:check` | implementation, 532a917b52 (`merge-semantic-check.md` → Merge 4) | install again only to set up the clone |
| `AddNodePanel.vue` resolution: Nodes specs, MN-C2 270/270 with screenshots | implementation, 532a917b52 | the rendered page once more, because CR-PC-03 came after (API-M4-02) |
| Incoming web specs (UserMessage, feed, projector, Team open, navigation, delegated runs, selection, run history) | implementation, 263/263 | — |
| CR-PC-03 | — | API-M4-01 |
| Incoming cases that pair nodes | — | API-M4-03, API-M4-05 |
| RC-35 family | my round 16 (61/61, 426d1b06e8; file and routes unchanged since) | — (a filtered run cannot stand alone; the whole-file run I started was stopped as not needed) |

## Cases

| Case ID | Criteria | Result | Command / environment | Evidence → what to look for |
| --- | --- | --- | --- | --- |
| API-M4-01 | CR-PC-03: no lookup of a removed key | **Pass** | web `pnpm typecheck`; `guard:localization-boundary`, `audit:localization-literals`, `guard:web-boundary`; `vitest run components/settings/nodes --maxWorkers=2` | `logs/m4-01-typecheck.log`: production errors 0, test-file errors 85 in 35 (baseline), PASS; `logs/m4-01-guards.log`: three passes; `logs/m4-01-nodes-specs.log`: 10 files, 96/96 |
| API-M4-02 | The add form in the real page (delivery's request), after CR-PC-03 | **Pass** | `node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` | `logs/m4-02-nodes-probe.log`: MN-01…08, MN-P, MN-C2 Pass. Screenshots read: `nodes-probe/MN-C2-add-node-960-default-en-2col.png` (address on its own line, its whole placeholder; name and code beneath), `…-1320-default-en-4col.png` (one line, placeholder whole), `…-800-extra-large-en-1col.png` (one column, readable) |
| API-M4-03 | 685 D2 / 688 on 661's pairing: two built servers paired by grant | **Pass** | `vitest run tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts --maxWorkers=2` (scripted AGY) | `logs/m4-03-message-sender.log`: 5/5 (MS-E2E-001…005) |
| API-M4-05 | 685 D2 labels on real paired nodes, phone and desktop, live and reloaded; a peer Team member run of beta opened on the phone (the paired-remote Team open path) | **Pass** | `mobile-shell-probe.mjs --cases=MSP-124,MSP-685-2,MSP-685-3` | `logs/m4-05-phone-685.log`: 3 Pass. `phone-685/MSP-685-3-team-member-reloaded.png`: "You" with alpha's picture, "Owner of node beta-node" with the default icon; `MSP-685-2-desktop-reloaded.png`. Note: in a first run with `--cases=MSP-105,MSP-124,MSP-685-2,MSP-685-3,MSP-688-1` the three failed at their first step (`mobile-run-tree` hidden): MSP-688-1 leaves the shared phone page in a member view (`logs/m4-05-phone.log`). A selection artifact of mine; in the probe's full order and alone they pass |
| Not needed, run anyway | 688 Part A harness; MSP-105; MSP-688-1 | Pass | `pnpm test:conversation-order`; the first phone run | 33/33; MSP-105 and MSP-688-1 Pass. They touch nothing 661 changed; listed for completeness, not counted as evidence of this round |

- Removed names did not return: `git grep` on the head finds 661's and 675's removed names only in the released-build upgrade suite (its own pairing, by design), 661's migration and tests that assert they are gone.
- Confidence unchanged from round 17: **94%** (the gap is still the real tailnet, phase C round 2, which has run on merge 3).
- Cleanup: no process of this round left (the stopped whole-file run's two servers were stopped too); the clone is kept for a possible rerun. Evidence: `evidence/api-e2e-merge4-r18/` (secret-scanned clean).
- **Result: Pass.** No durable test change by API/E2E. Next: `/code_reviewer` (the round's test-code check).

---


# Round 17 — F-PC-01, UI-001, CR-PC-02 on 35f360dedb: Pass

- Trigger: `/code_reviewer` CRR-046 (Pass; CRR-045 resolved F-PC-01). Revision `API-REV-019`. Large / High.
- **Code commit under test: 35f360dedb** (docs 26a263f36e), in API/E2E's clone `/tmp/661-api/r16/clone` (checked out from 426d1b06e8; lockfile unchanged; server rebuilt, `nuxi prepare`) and a fresh clone for the packaged desktop.
- Prior failure resolution:

| Prior | Classification | Resolution | Cases |
| --- | --- | --- | --- |
| F-PC-01 (API-REV-018) | Local Fix (implementation) | 5922c13e52: 661's Manage Nodes parts switch by their card's width (container queries, 36rem; the add band 56rem). MN-P green; the same check is red on the pre-fix card | API-PC-08, API-PC-08m, API-PC-11 |
| O-PC-01 (observation) | resolved as UI-001 (design) | 35f360dedb: an unpaired node's line is information only (`fix: null`); the action is the row's Pair or Needs connecting's Connect | API-PC-08 (MN-P), API-PC-12 |

- Reused from round 16 (code they exercise unchanged: `git diff --name-only 426d1b06e8 35f360dedb` has no file in the network program, the connector, the pairing route, the relay, the migration's behavior or the peer suites): API-PC-01, 02, 05, 06, 07, 09, 10.
- Durable coverage changed (API/E2E): `remote-nodes-page-probe.mjs` MN-P's squeeze rule counts only text that wraps (2+ lines); one line beside buttons in a wide card (a long node name at 1440 px, seen in API-PC-11) is not squeezed. Comments reordered so each sits on its check. Proven both ways (API-PC-08m). Implementation's durable changes in this package (MN-P's one-Pair check; `nodes-sections-layout-probe.mjs` and its fixture page) were run and judged here.
- Evidence: `evidence/api-e2e-pc-r17/`. Probe: `probes/api-e2e-pc/pc12-up.sh`, `pc12-needs-connecting.mjs`.

| Case ID | Criteria | Result | Command / environment | Evidence → what to look for |
| --- | --- | --- | --- | --- |
| API-PC-03r | Server delta (CR-PC-02): local network, migrations incl. peers-to-node-keys, architecture | **Pass** | `vitest run tests/unit/private-network tests/unit/app-data-migrations tests/app-data-migrations/peers-to-node-keys tests/architecture` (env -i) | `logs/server-delta.log`: `26 passed`, `147 passed` |
| API-PC-04r | Web delta: Nodes components, row status, list, access and network stores, localization; guards (a message key was removed) | **Pass** | `vitest run components/settings/nodes stores/… localization`; `pnpm guard:localization-boundary`, `audit:localization-literals`, `guard:web-boundary` | `logs/web-delta.log`: `32 passed`, `184 passed`; `logs/web-guards.log`: "Passed with zero unresolved findings", "[guard:web-boundary] Passed." |
| API-PC-08 | MN-01…08 and MN-P: 800/2560 px × default/large/extra-large × en/zh-CN; no squeezed text; exactly one Pair per unpaired controlled row | **Pass** | `node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` (env -i), committed probe; then with the tightened rule | `logs/mn.log`, `logs/mn2.log`: 9/9 Pass. `mn/remote-nodes-page-probe.json` MN-P facts: 12 combinations, `pairsPerUnpairedRow [1]`, `squeezed []`, cards 20.9–80 rem. `mn/MN-P-compact-smallest-extra-large-en.png`: the Private network sentence across the card, the button under it; `mn/MN-P-compact-smallest-default-zh-CN.png`: beta's row with one 配对 and the information line without a button |
| API-PC-08m | The squeeze check catches F-PC-01 (tightened rule) | **Pass** | `PrivateNetworkCard.vue` of 426d1b06e8 in the clone → MN probe; then restored | `logs/mn-mutation.log`: MN-P **Fail** on exactly the four round-16 findings (en default 145 px/9 lines, large 107/14, extra-large 69/20; zh-CN extra-large 149/7); card restored, tree clean |
| API-PC-11 | The states MN-P cannot reach (This node not set up / not ready / joined, access-code panel, Asking to pair by address and over the network, Pair by address with two outgoing requests, both Found lists): stacked at 800 px, side by side at 1440 px | **Pass** | `node tests/e2e/nodes-sections-layout-probe.mjs` (env -i); the fixture page is removed afterwards | `layout/nodes-sections-layout-probe.json`: 15 states Pass, 0 browser errors; at 800 every split `column`, at 1440 `row`; no sideways scroll. `logs/tree-after.log`: no tracked change, no page left. Screenshots read: e.g. `layout/F-PC-01-800-extra-large-en-joined-this-node-card.png`, `…-zh-CN-joined-private-network-requests.png`, `…-1440-default-en-joined-local-network-found-card.png`. Minor: at 800 px Extra large a long monospace address breaks inside its port (`studio-annex-workstation.local:2` / `9695`, `…-paired-list-card.png`); legible, not a finding |
| API-PC-12 | The packaged desktop (35f360dedb): a node added by address without a code is Needs connecting; only the notice's Connect; no row Pair; its line without a button; 800 and 1440 px | **Pass** | `probes/api-e2e-pc/pc12-up.sh` (plain built node C with no launch credential; `isolated-app start` of the packaged app; env -i, fresh HOMEs, data under `/private/tmp`), then `pc12-needs-connecting.mjs` | `logs/pc12.json`: at both widths `needsConnecting: true`, `rowPair: false`, `lineFixButton: false`, `pairButtons: 0`, `connect: true`, line "Agents here can't work with carol-c yet.", buttons: rename, Open, Remove, Connect; `squeezed: []`. `pc12/shots/pc12-needs-connecting-800.png`, `…-1440.png`. `logs/pc12-env-check.log`: HOMEs under `/private/tmp`, no `DATABASE_URL` / `ENABLE_*` / `*_API_KEY` |

## Environment incident: a macOS Keychain prompt (round 17, and very likely round 16)

- In the first API-PC-12 run the probe also pressed Connect with C's code. The desktop then stores the credential through Electron's `safeStorage` (`NodeCredentialStore`), i.e. the macOS Keychain. Under the safety rule's fresh HOME there is no login keychain: D1's main thread blocked in `SecItemAdd` → `makeLoginAuthUI` → `AuthorizationCopyRights` (`logs/pc12-first-run-d1-main-sample.txt`), and macOS's SecurityAgent started at that moment, so a keychain dialog was very likely shown on the owner's screen. D1 was stopped at once; afterwards no SecurityAgent or test window was on screen (window list by owner), and the owner's own AutoByteus app was untouched. The rerun does not press Connect (now `--connect`, off by default, with the reason in the probe's header).
- **Round 16's API-PC-10 did the same**: Found → Control stored B's credential in a fresh-HOME desktop. That probe took about 20 minutes and then finished; so a keychain dialog was very likely on the owner's screen then and was answered or dismissed. Its result (the pair's records and requests) does not depend on how the credential was stored ("without a keychain the credentials stay in memory for this run only").
- Not a product defect: the desktop's keychain use is by design; the prompt comes from running it with a HOME that has no keychain. The rule for API/E2E runs (in my lessons and for autobyteus-623): a fresh-HOME desktop must not store a node credential unless the keychain is avoided.

## Confidence

| Category | Score | Why |
| --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | F-PC-01 fixed and proven (red on the old card); UI-001 in browser and desktop states; PC-F1/PC-F2 and the merge from round 16 unchanged |
| Changed-boundary execution directness | 95% | The changed parts rendered at the sizes that failed, in the browser, the fixture and the packaged desktop |
| Cross-boundary integration realism and mock gap | 92% | Tailscale's test control, not a real tailnet: phase C round 2 (the owner's accounts and devices) closes it |
| Environment, configuration, identity, fixture fidelity | 93% | Packaged app, built servers, clean environments; the fixture probe stubs server calls (its states are layout only) |
| Failure, edge-case, lifecycle and recovery | 92% | Needs connecting, unreachable and outgoing-request states rendered; older-node and other-network pairing fallbacks only in unit specs |
| User surface, browser and desktop shell | 95% | MN-P 12 combinations, 15 fixture states, the desktop's Needs-connecting row at two widths; one minor address break at Extra large |
| Durable regression coverage | 95% | MN-P's squeeze and one-Pair checks proven both ways; the layout probe covers the states MN-P cannot reach |
| **Overall** | **94%** | The remaining gap is the real tailnet, which needs the owner's accounts and devices (phase C round 2), not more local runs |

- Broader validation: **Required**, run (API-PC-08, 11, 12). Only the owner can check, after what was tried here (test control, packaged desktop): a real Tailscale sign-in, pairing and signed requests between two real machines (phase C round 2).
- Cleanup: D1 stopped (`isolated-app stop`), C stopped, no process of this round left; the packaged-app clone and PC-12's data are removed after this report. Evidence secret-scanned clean.
- **Result: Pass.** Next: `/code_reviewer`, proportional review of the changed durable test code; then phase C round 2.

---


# Round 16 — PC-F1, PC-F2 and merge 2 (CRR-043): Fail (F-PC-01)

- Trigger: `/code_reviewer` CRR-043 (`code-review-report-pc.md`, Pass, no findings). Revision `API-REV-018`. Large / High.
- **Commits under test:** workspace **426d1b06e8** (merge of origin/personal b835c56f5c, v1.5.15-beta.5, on PC-F2 7e06a756f2); `AutoByteus/autobyteus-network` **cd8421a** (PC-F1).
- Environment: fresh `git clone --no-local` clones under `/tmp/661-api/r16` (`clone` for the checks and probes, `app-clone` for the packaged desktop, `base` at **v1.5.15-beta.4** for the upgrade suite), frozen installs and builds; the network program built with the README's release command (`-tags ts_omit_logtail,ts_omit_peerapiserver`; `go version -m`: those tags, vcs.revision cd8421afd7).
- **Safety rule (PM, 2026-12-01):** every server, probe and desktop ran under `env -i` with an allowlist (PATH + `/usr/sbin:/sbin`, HOME = a fresh temp folder, TMPDIR, USER, LANG and the run's own gates). Checked on the running PC-10 processes with `ps eww`: no `DATABASE_URL` except D1's own (`file:/private/tmp/661-api/r16/pc10/d1/server-data/db/production.db`), no `ENABLE_*`, no `*_API_KEY`; no file open under `~/.autobyteus`. Build steps ran under `env -i` with this agent's HOME (tool caches) and started no server.
- Durable coverage change: `autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` MN-P also fails on text squeezed beside a button (any text of 40+ characters using under 40% of its card's width), at every width × Display size × language it already visits. It flags exactly F-PC-01 and nothing else.
- Evidence: `evidence/api-e2e-pc-r16/` (`logs/`, `net/`, `pc07/`, `pc08/` (as written), `pc08b/` (with the new check), `pc09/`, `pc10/`, and the run scripts). Probe: `probes/api-e2e-pc/` (`pc10-up.sh`, `pc10-pair.mjs`, `ui.mjs`, `cdp.mjs`).

| Case ID | Criteria | Result | Command / environment | Evidence → what to look for |
| --- | --- | --- | --- | --- |
| API-PC-01 | PC-F1, REQ-014 on macOS: no TCP listener beyond loopback; a build with the peer API server refuses to start | **Pass** | clone of cd8421a; `env -i … go vet ./... && gofmt -l . && go test ./... -count=1 -timeout 20m -v`. Mutation: `releaseTags` without `ts_omit_peerapiserver` and the guard off → `go test . -run TestTheProcessAgainstTheTestNetwork` | `net/go-test.log`: 6 packages `ok`, `--- PASS: TestTheProcessAgainstTheTestNetwork`, `--- PASS: TestABuildWithThePeerAPIServerRefusesToStart`. `net/mutation.log`: `joined, the program listens on 0.0.0.0:58436, beyond loopback (all its listeners: [127.0.0.1:53360 0.0.0.0:58436])` → FAIL: the step sees the listener phase C found |
| API-PC-02 | PC-F1 on the three OSs | **Pass** (reused CI) | `gh run view 46578636079 -R AutoByteus/autobyteus-network` | headSha cd8421afd7…, conclusion success: Test (ubuntu-24.04), Test (macos-15), Test (windows-2022), Build every platform |
| API-PC-03 | Server suites: pairing, private network, node access, remote collaboration, migrations (incl. registry order), architecture | **Pass** | `vitest run tests/unit/remote-collaboration tests/unit/private-network tests/unit/node-access tests/integration/private-network tests/unit/app-data-migrations tests/app-data-migrations tests/architecture` (env -i, default timeouts) | `logs/pc03-server.log`: `Test Files 142 passed \| 1 skipped`, `Tests 1099 passed \| 1 skipped`, incl. `peer-pairing.test.ts` (PC-F2 case), `web-generated-graphql-current` and the two whole-tree architecture tests |
| API-PC-04 | Web: connector, API, machines util, Nodes components, privateNetworkNodesStore, demo coverage, codegen | **Pass** | `nuxi prepare`; `vitest run services/nodeCollaboration utils components/settings/nodes stores/__tests__/privateNetworkNodesStore.spec.ts scripts/__tests__/mobileBuildChecks.spec.ts demo/__tests__`; `node scripts/codegen-local.mjs --check` | `logs/pc04-web.log`: `129 passed`, `949 passed`; `logs/pc04-codegen.log`: `generated/graphql.ts is current` |
| API-PC-05 | PC-F2 end to end: the window's real connector and stores against two built servers on the test network | **Pass** | `RUN_PRIVATE_NETWORK_E2E=1 vitest run tests/integration/private-network-one-click-pair.integration.test.ts`; mutation: the connector of 7e06a756f2^ | `logs/pc05-one-click.log`: 1 passed. `logs/pc05-mutation-old-connector.log`: `expected [] to include '100.64.0.2:8000'` (the old connector pairs around the relay); connector restored, tree clean |
| API-PC-06 | Built-server E2E on the merge: PN suite (gated), pairing requests, peer-host refused, list running agents, peer runtime switch (ported), message sender built server (ported), usage-limit peer run (ported), remote delegation | **Pass** (remote delegation: see note) | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=…agy-failure-cli.mjs RUN_USAGE_LIMIT_PEER_E2E=1 vitest run …` | `logs/pc06-pn-gated.log`: 8/8 (PN-08 included). `logs/pc06-pairing-and-ported.log`: 6 files, 16/16. Remote delegation: first run 59/61 (`logs/pc06-remote-delegation.log`: RC-10 got "The agent's previous session was still shutting down…" instead of the closed-Task refusal; RC-57 `fetch failed … EPIPE` on a forged piece) during another agent's load test (load average up to 300); **rerun of the whole file 61/61** (`logs/pc06-remote-delegation-rerun.log`, 843 s, RC-10 and RC-57 ✓). The implementation's run on this commit was 61/61 too: load timing, not the merge |
| API-PC-07 | Released data meets both migrations: a v1.5.15-beta.4 build writes the data (pairs by invite), this build starts on it | **Pass** | base clone at v1.5.15-beta.4, server build; `MESSAGE_SENDER_UPGRADE_BASE_APP=<base>/autobyteus-server-ts/dist/app.js MESSAGE_SENDER_UPGRADE_KEEP=1 vitest run tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts`; the kept data roots read with `pc07/read-upgrade.mjs` (field names and non-secret fields only) | `logs/pc07-upgrade.log`: UP-001, UP-002 2/2. `pc07/pc07-ledger-peers.json`: on alpha and beta, `20261130_message_sender_marks` (id 73) then `20261201_peers_to_node_keys` (id 74), both `SUCCEEDED` (661's once; 677's twice on beta: UP-002's failed start and its retry); peers before `addedAt baseUrl name nodeId peerSecret`, after `addedAt address name nodeId`; `.env` loses `ENABLE_REMOTE_COLLABORATION` |
| API-PC-08 | Rendered Manage Nodes on the merge: MN-01…08 and MN-P (654's compact row with 661's paired line, 800/2560 px × default/large/extra-large × en/zh-CN) | **Fail (F-PC-01)** | `node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs --output-dir=…` under env -i; as written (`pc08/`), then with the squeezed-text check (`pc08b/`) | As written: all 9 cases Pass (`logs/pc08-remote-nodes.log`); the row grids are right in every screenshot. But the screenshots show This node's Private network line squeezed. With the check (`logs/pc08b-remote-nodes.log`): MN-01…08 Pass, **MN-P Fail**: `smallest default en … width 145, card 429, lines 9`; `large en … 107 / 423 / 14`; `extra-large en … 69 / 417 / 20`; `extra-large zh-CN … 149 / 417 / 7`. Look at `pc08b/MN-P-compact-smallest-extra-large-en.png` and `…-smallest-default-en.png` |
| API-PC-09 | `message-sender-probe.mjs` ported to grant pairing | **Pass** | `pnpm build:mobile-web`; `node autobyteus-web/tests/e2e/message-sender-probe.mjs --output-dir …` under env -i | `logs/pc09-message-sender.log`: D-001, D-002, D-003, O-001, O-002, D-004, P-001 Pass |
| API-PC-10 | PC-F2 + PC-F1 in the real product: packaged desktop D1 (426d1b06e8) whose embedded node runs the real program cd8421a on Tailscale's test network; it controls B (joined, 100.64.0.1) through Found on your private network → Control with B's access code, then B's row **Pair** | **Pass** | `probes/api-e2e-pc/pc10-up.sh` (testcontrol harness, the T-6 stack probe with B, `isolated-app start` of the packaged app, pn-real stand-in, sign-in completed on the test control), then `pc10-pair.mjs` | `pc10/pc10-pair.json`: Pair one click, 6.0 s; row "Paired · Private network · Agents on both nodes can work together." (`pc10/shots/pc10-b-paired.png`). D1's record of B: `address http://100.64.0.1:8000, machine TESTCTRL00000001`, own, paired. **B's record of D1: `address http://100.64.0.2:8000, machine TESTCTRL00000002` (D1's own test machine, abx-desk-a), never null**. `peerNodeAvailability` both ways `available: true`. D1's node: no TCP connection to 100.64.0.1 (`d1DirectToB: []`; this Mac's system Tailscale owns 100.64/10 routes, so only the relay reaches B). Both programs' TCP listeners: only `127.0.0.1:<port>` (`programListenersAllLoopback: true`). `pc10/d1-private-network.log`: "1 private addresses through the node's relay" |

## Failure F-PC-01 (API-PC-08, MN-P)

- **What:** Manage Nodes → This node → Private network (not joined: "Find your other AutoByteus nodes and pair with other people's nodes without typing addresses. Needs the Private Network extension on this node." + **Set up Private Network**). In an 800 px window the sentence sits in a column 69–149 px wide beside the button: 9 lines at the default Display size (en), 14 at Large, 20 at Extra-large; 7 lines in zh-CN at Extra-large. Every node without the extension shows this line, so most users see it.
- **Expected:** the sentence uses the card's width, with the button beside it only when there is room, or under it, as 654 DEC-002 made the node rows do (the row grid switches by the card's width, 48rem).
- **Source (observed):** `autobyteus-web/components/settings/nodes/PrivateNetworkCard.vue` line 6: `flex flex-col … sm:flex-row sm:items-center sm:justify-between`. `sm:` is the **viewport** (≥ 640 px); the card is ~26rem at 800 px because the app's sidebar takes 320 px, and the button is `flex-shrink-0` and `whitespace`-wide, so the text gets what is left. Unchanged since T-6 (e16624f693, last touched 079f5a4cdc); the merge did not cause it. Earlier rounds checked Manage Nodes at 1440 px only; MN-P (from 654) is the first check at 800 px with the Display sizes.
- **Preliminary classification:** Local Fix, implementation (web layout in 661's card), within REQ-020 / UIS-103 "as 516" and the founder's DEC-002 sizes. Recommended owner: `/implementation_engineer` after failure-origin review.
- **Proof of the fix:** MN-P with the new check (it fails today on exactly this element and nothing else).

## Observations (not failures)

- **O-PC-01, two Pair buttons on an unpaired controlled row.** After MN-03 unpairs beta, its row has the row's **Pair** and a line "Agents here can't work with beta yet." with a second **Pair** (`RowLine` `agentsOff`, fix `turnOn`, labelled `line.fixTurnOn` = "Pair"; `NodeRow.vue:161`, `nodeRowStatus.ts`). Both run the same connect. The approved UI spec (`private-network-661/ui-ux-spec.md`) names only the row's Pair. Visible in `pc08/MN-P-compact-very-wide-extra-large-zh-CN.png`, `pc08b/MN-P-compact-smallest-default-zh-CN.png`. For the reviewer and the Solution Designer to judge whether the line should stay for a row that already offers Pair.
- **B's name.** The controlled row before the pair shows the Found name "normy’s MacBook Pro"; after the pair the row and both records show the node's own name "normy-s MacBook Pro" (the test node's hostname-derived name, seen since round 14). Not changed by this round.
- **Machine load.** Another agent's load test (ticket 685, `with-load.sh 40 30`: 40 `yes` processes) ran during API-PC-06/10; the load average reached 300. Not stopped (not ours).

## Confidence (after repository and broader validation)

| Category | Score | Why |
| --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | REQ-014 (PC-F1): Go listener step on this Mac with a red mutation, CI on three OSs, and the real program in the product listening on loopback only. Contract §3 case 1 (PC-F2): integration E2E with a red mutation and the packaged product's row Pair with both records' machines. Released data through both migrations. Not 95+: F-PC-01 on REQ-020's page |
| Changed-boundary execution directness | 95% | Each changed boundary ran for real: the program's sockets, the connector, the server's pair route through the relay, the migration registry on released data, the merged row grid |
| Cross-boundary integration realism and mock gap | 92% | Real built servers, real program, real packaged desktop and PAC; Tailscale's own test control instead of a real tailnet (phase C round 2 closes that) |
| Environment, configuration, identity, fixture fidelity | 93% | Release-tagged program; released base v1.5.15-beta.4; clean environments per the safety rule; the test control's same-user accounts |
| Failure, edge-case, lifecycle and recovery | 90% | Mutations for both fixes; UP-002's failed migration and retry; the older-node and other-network fallbacks only in unit specs |
| User surface, browser and desktop shell | 70% | F-PC-01 fails at supported sizes; everything else rendered right (MN, message sender desktop and phone, packaged desktop row) |
| Durable regression coverage | 93% | The new E2E and listener tests are red without their fixes; MN-P now catches squeezed text |
| **Overall** | **89%** | Below the gate because of F-PC-01 (user surface) |

- Broader validation: **Required**, run (API-PC-08, API-PC-09, API-PC-10).
- Not tested here (phase C round 2, next, on real hardware): a real Tailscale sign-in; the receiver-side caller between two real machines; the streamed provider relay and the run view between them.
- Cleanup: PC-10's desktop (`isolated-app stop`, ports released), stack (stop file), test network and programs stopped; no process of this round left (`ps` check). Removed: the upgrade suite's kept data roots, the `app-clone`, `base` and network clones and PC-10's data folder. Kept for the F-PC-01 rerun: `/tmp/661-api/r16/clone` (API/E2E's own; no process). Evidence secret-scanned clean (keys, tokens, access codes, bearer credentials, `peerSecret` values).
- **Result: Fail (F-PC-01).** Next: `/code_reviewer`, failure-origin review.

---


# Round 15 — Post-merge semantic check (IR-010, CRR-041) on 2ef65ec167: Pass

- Trigger: Solution Designer explicit request (via `/implementation_engineer` IR-010) and `/code_reviewer` CRR-041 (`code-review-report-merge.md`, bounded semantic source review Pass). Classification: **Large / High**. Revision `API-REV-017`.
- **Commit under test: `2ef65ec167`** (merge `5b4e3d5c56` incorporating `origin/personal` through `918f75425c`; local, not pushed), built and executed in API/E2E's isolated clone `/tmp/661-api/t6d/clone` (`pnpm install --frozen-lockfile`, `prepare:source`, `build`, `test:integration:prepare`; clean `env -i` with fresh temp `HOME`).
- Delta `d604252271..2ef65ec167`: incoming collaboration composition / GraphQL run handling / restore changes (removal of test-only GraphQL restore; `/ws/peer-run` snapshot for peer conversation tests), regenerated `autobyteus-web/generated/graphql.ts`, demo coverage inventory (`autobyteus-web/demo/graphql/index.ts`, `unreachable-operations.json`), and equivalent `rem` typography in `NodeCodePanel.vue`. Private-network and node-access server implementation are unchanged; earlier full-system T-2/T-5/T-6 product journeys stand for unchanged boundaries.
- Durable test changes: none needed.
- Evidence: `evidence/api-e2e-merge-2ef65ec167/` (`setup.log`, `cases.log`, `remote-delegation.log`, `server-targeted.log`, `web-checks.log`).

| Case ID | Criteria | Result | Evidence |
| --- | --- | --- | --- |
| API-MERGE-01 | Isolated clone build & integration prerequisites at `2ef65ec167` | **Pass** | `pnpm install --frozen-lockfile`, `prepare:source`, `build`, `test:integration:prepare` exited 0 (`setup.log`). |
| API-MERGE-02 | Private-network relay, pairing, and restore E2E (gated scripted AGY, clean HOME) | **Pass** | `private-network-two-server.e2e.test.ts` (**8/8**, including `PN-08` cross-node delegation/messages/run-view through relays), `pairing-requests-real-servers.e2e.test.ts` (**5/5**), `own-stream-turns-read-once.e2e.test.ts` (**2/2**, stopped delegated run restore/reconnect/interrupt/error-ended turn), `work-journal-restore-transport.e2e.test.ts` (**1/1**, journal regeneration after restore): **4 files / 16 tests passed** in 79.36 s (`cases.log`). |
| API-MERGE-03 | Cross-node delegation, `/ws/peer-run` snapshot, and peer-run restore E2E (gated scripted AGY, clean HOME) | **Pass** | `remote-delegation-two-server.e2e.test.ts`: **61/61 passed** in 817.66 s (`remote-delegation.log`), covering RC-45/RC-46 (`/ws/peer-run` snapshot, reconnect, interrupt), RC-52 (owed close/reopen across restart), RC-60/RC-61, and RC-19 (`NAS-52` unpair). |
| API-MERGE-04 | Targeted server unit & ungated E2E suites + `os-file-event-probe` check (clean HOME) | **Pass** | `tests/unit/e2e-helpers/os-file-event-probe.test.ts` (**4/4** in 435 ms), `tests/unit/private-network`, `tests/unit/node-access`, `tests/unit/remote-collaboration`, `tests/e2e/node-access`, and ungated `private-network-two-server.e2e.test.ts` (7 passed \| 1 skipped): **50 files / 360 passed \| 1 skipped** in 52.00 s (`server-targeted.log`). |
| API-MERGE-05 | Web GraphQL codegen, demo inventory, font-size audit, and Nodes specs | **Pass** | `pnpm -C autobyteus-web codegen:check` passed; `demo/__tests__/demoInventory.spec.ts` (3/3), `tests/integration/app-font-size-fixed-px-audit.integration.test.ts`, and `components/settings/nodes` specs: **12 files / 99 tests passed** in 13.72 s (`web-checks.log`). |

### Assessment of Upstream Limitations and Skips (CRR-041)

- **Implementation's full server unit run (`os-file-event-probe.test.ts`):** Not a clean pass (2 tests timed out at 5000 ms under full-suite parallel load). Source inspection confirms those two cases wait on real OS `fs.watch` delivery (`INCONCLUSIVE` probe path), unrelated to `autobyteus-661`; our independent run passed 4/4 in 435 ms alongside all private-network, node-access, and remote-collaboration suites.
- **Electron suite (`appUpdateErrorClassifier`):** 3 failures are known pre-existing follow-up `FU-661-08`, unrelated to this merge.
- **Skipped live-provider and timing gates:** Live-provider restore suites (Anthropic, DeepSeek, Grok, search-memory) and `large-run-activation-timing.e2e.test.ts` remain skipped (no provider keys used). The deterministic scripted-AGY restore and peer-run suites prove the merged integration cleanly, but do not substitute for live-provider restore or performance timing.
- **Real-product Phase C (founder devices / real Tailscale):** Still outstanding; requires explicit coordination. No release or push is authorized.
- **Confidence:** Unchanged (**93%**, bounded by Phase C real Tailscale/founder devices).
- **Cleanup & Secret Gate:** Temp `HOME` dirs and `/tmp/661-api/merge-ir010` removed; no leftover processes; archived logs scanned clean for secrets.
- **Result: Pass.** Next: `/code_reviewer` (Large / High route).

---

# Round 14 — CR-661-01 on 8faf971b83 (no behavior change): Pass

- Trigger: `/code_reviewer` CRR-039. CR-661-01 moved REQ-017's classification words from `PeerClient`'s catch into `PrivateNetworkReachability.explain(peer, transport)`, which brings `peer-client.ts` back under 500 lines. Revision `API-REV-016`.
- **Commit under test: 8faf971b83**, in API/E2E's clone `/tmp/661-api/t6d/clone`. Server built, packaged desktop D1 built from it, program 4d9d0f7 guarded, the T-6 stack (B joined at 100.64.0.1 with the `pn-real` stand-in).
- Scope (proportionate, as asked): the server suites covering peer requests, and REQ-017's node-side case. No UI or web change, so the T-6 web results stand.
- Evidence: `evidence/api-e2e-t6-r5/`. Probes: `probes/api-e2e-t6/` (`setup-cr661-01.sh`, `repo-checks-cr661-01.sh`, `req017-node2.mjs`, `req017-row.mjs`, `pair-own-b-private.mjs`).

| Case ID | Criteria | Result | Evidence |
| --- | --- | --- | --- |
| API-T6F-01 | Server suites after the move | **Pass** | `tests/unit/remote-collaboration`, `tests/unit/private-network`, `tests/unit/node-access`, `tests/e2e/node-access`, `tests/architecture` in a clean env: **61 files / 420 tests passed**. Server typecheck at baseline (972/299, production 0). `peer-client.ts`: 498 effective lines (`repo-checks.log`, `server-tests.log`). The new `explain` case pins both agent-facing texts exactly. |
| API-T6F-02 | REQ-017 node side: online but not answering → possiblyBlocked | **Pass** | D1 paired with B (own) over the private network. B's extension off, its machine online: D1 `peerNodeAvailability` → `PEER_UNREACHABLE`, `unreachableReason: possiblyBlocked`; `privateNetwork.possiblyBlocked` = [B]. B's row: "Not reachable. normy-s MacBook Pro is online on your private network but doesn’t answer AutoByteus. Your tailnet’s access rules may block it. Check again", the same text as T-5 (`req017-blocked*.log`, `shots/blocked-row.png`). |
| API-T6F-03 | Offline → offline | **Pass** | testcontrol `AllOnline` off: `unreachableReason: offline`, the list empty; the row "Not reachable. normy-s MacBook Pro is offline on your private network." (`req017-offline*.log`, `shots/offline-row.png`). |
| API-T6F-04 | An answer clears it | **Pass** | From possiblyBlocked (list = [B]): machine online and B's extension on → available, `unreachableReason: null`, the list empty; the row back to "Paired … 1 Agent" (`req017-cleared*.log`, `shots/cleared-row.png`). |

- **Not rerun: the notice above the Private Network page.** It is mounted only for the real extension (id `private-network`), and this stack runs the `pn-real` stand-in. Its only input from the node is `privateNetwork.possiblyBlocked`, verified above; the notice's component and its texts are web code that did not change. Last proven end-to-end in T-5 (API-T5-17n).
- The agent-facing refusal text is not written to the node's log; the unit test pins `POSSIBLY_BLOCKED_TEXT` and `OFFLINE_TEXT`, and the peer-client suites pass.
- Guard: no log line shows an attempt toward a Tailscale host.
- Cleanup: D1 stopped, the stack and testcontrol stopped, their data roots and `stack.json` removed; no processes remain.
- **Result: Pass.** Next: `/code_reviewer`, for the final post-API/E2E review.

---

# Round 13 — slice T-6, F-T6-05 fixed by API/E2E (CRR-037) and the expiry panel: Pass

- Trigger: `/code_reviewer` CRR-037. F-T6-05 is stale test code, a Local Fix owned by API/E2E. Revision `API-REV-015`.
- **Commits:** product **079f5a4cdc** (unchanged); test fix **7c51154e41**.
- **Durable test change**, `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts`:
  - NAS-08's owner case now expects `possiblyBlocked: []` while not joined;
  - a new joined case binds a `PrivateNetworkReachability` in which two peers looked blocked; one was then renamed and the other unpaired. The overview gives only the still-paired peer, under its current name.
  - **Mutation:** with the resolver's joined `possiblyBlocked` emptied, the joined case fails (1 failed / 3 passed); the source was restored.

| Case ID | Criteria | Result | Evidence |
| --- | --- | --- | --- |
| API-T6E-01 | Repository checks after the fix | **Pass** | server `tests/unit/node-access`, `tests/e2e/node-access`, `tests/unit/private-network`, `tests/architecture`: **29 files / 172 tests passed** (`server-tests-fixed.log`); server typecheck at baseline (972/299, production 0). The web checks of Round 12 stand (unchanged web). |
| API-T6E-02 | REQ-021: Create access code expires on time (the panel) | **Pass** | A fresh packaged instance (D3), untouched while waiting. One minute before expiry: "Expires in 1:00 · works once". 3 s after: "**This code expired.**", "Create a new code" offered, Copy gone. Its setup code is then refused, 401 `NODE_SETUP_CODE_INVALID` (`expiry-check3.log`). |

- **Result: Pass.** T-6 is complete on 079f5a4cdc together with Round 12's product cases. Every T-6 result on 46c1160a6d is superseded.
- Next: `/code_reviewer`, for the test-code review of 7c51154e41 (Large / High).

---

# Round 12 — slice T-6 on 079f5a4cdc (after CR-T6-006): Fail (F-T6-05, a stale repository test)

## Round

- Trigger: `/code_reviewer` CRR-036 (CR-T6-006, **079f5a4cdc**; no open code findings). Revision `API-REV-014`.
- **Commit under test: 079f5a4cdc**, in API/E2E's clone `/tmp/661-api/t6d/clone`. The packaged desktop (D1, D2) and a linux/arm64 server package were built from it. Program 4d9d0f7, guarded.
- Environment as before. The harness gained `/sameuser?on=0`: machines registering after it get their own account. F, a built server with the stand-in, joined that way as a real teammate (`user-3@…`).
- Order: F-T6-04 first, then the rest of T-6. **Stopped at F-T6-05** (the repository checks, the last step). The Create access code expiry wait was stopped before its time.
- Evidence: `evidence/api-e2e-t6-r4/`. Probes: `probes/api-e2e-t6/` (`f-up.mjs`, `teammate-f.mjs`, harness `serve_test.go`).

## Cases

| Case ID | Criteria | Result | Evidence / observation |
| --- | --- | --- | --- |
| API-T6D-01 | F-T6-04: own peers show the own line, no Teammate, no owner actions | **Pass** | E (own grant, loopback): "Paired · Unpair · **Agents on both nodes can work together.**". B (own grant over the private network, account = the owner's): "Paired · Private network · Unpair · Agents on both nodes can work together.". Neither row has Open, Remove or a server version, nor "you's". |
| API-T6D-02 | A real teammate keeps "Teammate · <account>'s node" | **Pass** | F (own account `user-3@…`): D1's node asks over the private network; F's owner accepts (relation teammate). D1's row: "Paired · Private network · Unpair · **Teammate · user-3@fake-control.example.net's node** · peer only". No "you's" anywhere on the page. |
| API-T6D-03 | REQ-021 Create access code shown / used | **Pass** | Shown in D2's This node (`*:port`); D1 adds D2's node with it through the real exchange: "**Used: this node is now added in AutoByteus.**" after 1.5 s, "Create a new code" offered, D2's Controlled by lists D1 (with Revoke) and its own launch entry (This AutoByteus, no Revoke). Hidden for C (loopback only), shown for E (0.0.0.0). |
| API-T6D-04 | REQ-021 expiry on time | Not finished | A second code made at 14:56:42Z (expiry 15:26:40Z); the wait was stopped when the round stopped. The server half (setup code refused after expiry) passed in Round 6; the panel half is still unproven. |
| API-T6D-05 | CR-T6-001 with Pair by address | **Pass** | E's window: "Allow and make visible" → "**Visible as Node E at 192.168.2.158:54711**" (E's port). C's window: Pair by address with that → "Allow and pair" → "Waiting for its owner to accept"; E accepts. C holds E at `http://192.168.2.158:54711`, E holds C, both teammates. E's local visibility was then turned off. |
| API-T6D-06 | Remove on loopback | **Pass** | "Remove Node C from this AutoByteus? … its access is revoked on the node …"; the row goes; C's controllers drop D1's entry. |
| API-T6D-07 | "Paired before the update" with Pair again on migrated data | **Pass** | Released image paired by invite → this package on the same volumes: `relation: null, paired: false`. D1 controls rel-a; rel-a's window: rel-b "**Paired before the update · Pair again**" → "Allow and pair" → "Waiting for its owner to accept" → rel-b's owner accepts → both teammates; the row reads "Paired · Unpair · Teammate · peer only". |
| API-T6D-08 | MN-01…08, ND-01…05 | **Pass**, 8/8 and 5/5 | `mn/remote-nodes-page-probe.json`: every case `failedExpectations: []`; ND with this commit's package; its container was removed |
| **API-T6D-09** | Repository checks | **Fail: F-T6-05** | Pass: web typecheck at baseline (85/35); the three guards; web specs **399 files / 3118 tests**; server typecheck at baseline (972/299). Fail: server `tests/unit/node-access`, `tests/e2e/node-access`, `tests/unit/private-network` and `tests/architecture`: **1 failed / 170 passed** (`server-tests.log`). |

## Finding

| ID | Classification (suggested) | What |
| --- | --- | --- |
| **F-T6-05** | Local Fix (test code) | `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` "NAS-08 the private network's overview is the owner's …" expects the owner's overview `{state, message, machine, machines}`. Since T-5's REQ-017 commit 1a392fa159, the resolver also returns `possiblyBlocked: []`, so `toEqual` fails at line 64. The test came with T-6 part a (c7b7087fde) and wasn't updated in 1a392fa159 or 44764f2ce3. |

## Latest Authoritative Result (T-6, round 12)

- Result: **Fail** (F-T6-05, a stale unit test).
- F-T6-04 is resolved. Every product case of the rest of T-6 passes on 079f5a4cdc except the expiry panel, which was not finished.
- Next: `/code_reviewer`. After the fix: the repository checks, and the expiry panel.


---

# Round 11 — slice T-5, CR-T5-005/006 rerun (autobyteus-extensions 5c6380a): Pass

- Trigger: `/code_reviewer` CRR-033. Revision `API-REV-013`.
- **Commits:** workspace 5b4d6fda4a; `autobyteus-extensions` **5c6380a** (`npm test` 20/20, packed with its own `scripts/pack.mjs`); program 4d9d0f7 behind the guarded wrapper.
- Environment: a fresh packaged desktop (isolated instance) with a test-signed catalog and testcontrol.
- Evidence: `evidence/api-e2e-t5-r3/`.

| Case ID | Criteria | Result | Evidence / observation |
| --- | --- | --- | --- |
| API-T5-R3a | CR-T5-005: the Off extension's text | **Pass** | Plainly Off: "Private Network is installed but turned off on this node.". Stop during start (3 s slow start, Off 1 s after On; log "start: started · turned off · program stopped"): the same Off text, not "Starting…"; no program left running (`stop-during-start-r3.log`). |
| API-T5-R3b | CR-T5-006: the open page follows the network | **Pass** | Page open and joined; a new machine `abx-late-peer` joined. My machines went from 2 to 3 **7.4 s** later without reopening (polls every 15 s while joined) (`page-poll-r3.log`, `page-poll-late-peer.png`). |
| Guard | No Tailscale-host attempt; no secrets | Pass | The extension log has 0 Tailscale-host lines and no link or key |

- Result: **Pass**. T-5's open items are complete. O-T5-4 stays with T-6 (F-T6-04).

---

# Round 10 — slice T-6 on e11b9b3545 (after CR-T6-005), with T-5's window side: Fail (F-T6-04)

## Round

- Trigger:
  - `/code_reviewer` CRR-031 (CR-T6-005, e11b9b3545; T-6 had no open code findings);
  - CRR-032 (record O-T5-4 as a T-6 finding in this round; check whether an own node shows as Teammate).
- Revision `API-REV-012`.
- **Commit under test: e11b9b3545**, in API/E2E's clone `/tmp/661-api/t6c/clone`. The packaged desktop (D1, D2) was built from it. The program is **4d9d0f7**, behind the guard (closed proxy beyond this computer).
- Environment as in Round 8: testcontrol in its own process; the stack (B joined at 100.64.0.1 through the stand-in running the real program; C on loopback; E on 0.0.0.0); D1's embedded node joined at 100.64.0.2.
- Order: F-T6-03 first, then the fix's new behaviours, then T-5's window side (carried from Round 9), then the own-node labels. **Stopped at F-T6-04.** Not run in this round: the rest of T-6 (Create access code used/expiry, CR-T6-001 with Pair by address, Remove on loopback, migrated data, MN/ND, repository checks). Their results on 46c1160a6d stay preliminary.
- Evidence: `evidence/api-e2e-t6-r3/`. Probes: `probes/api-e2e-t6/`.

## Cases

| Case ID | Criteria | Result | Evidence / observation |
| --- | --- | --- | --- |
| API-T6C-01 | F-T6-03: D2's window on B after D1's revoke | **Pass** | D1 (controlling B at 100.64.0.1:8000 through Found → Control) revokes D2. D2's window on B shows "**This desktop is not connected to this node. Connect it on the Nodes page.**" (twice, the Workspaces panel) and no raw status text, **also after a reload**. D2's row: Needs connecting with the code box, no Pair. Stale content: the This node card still shows B's name, its private-network line and "Visible on my private network: On" (`d2-b-window-reloaded.png`). |
| API-T6C-02 | A remote entry added by address, never connected | **Pass** | D2 adds C by address (no code); C's window shows the same approved text, with no raw status text (`d2-c-window-never-connected.png`) |
| API-T6C-03 | The 20 s main-process timeout | **Pass** | Add node with a code at a server that accepts and never answers: "No answer within 20 seconds.", 25.5 s after the click (the form's own steps plus 20 s). With B's program dead, main's credential check returned at **20 005 ms**. |
| API-T6C-04 | `NODE_UNREACHABLE` plain-words causes (Add node and the row's Connect) | **Pass** | A closed port: "No answer from that address."; a name that doesn't resolve: "http://nohost-apie2e.invalid can't be found from here."; the row's Connect at a closed port: "Closed port could not be connected: Nothing answers at that address and port."; no "fetch failed", no `HTTP_…`, no status text. O-T6-1 below. |
| API-T6C-05 | A 5xx or a timeout never drops a credential | **Pass** | **Timeout:** D1's private entry for B with B's program dead → `checkNodeAccess` 20 s → still `connected`; after B is restored, the window's GraphQL is 200 with the same credential. **5xx:** a fake node (a test double) answered the real setup exchange (credential stored), then main's owner check with **500** → still `connected`; then with **401 `NODE_CREDENTIAL_INVALID`** (the control) → `needs_connecting`. |
| API-T6C-06 | T-5 REQ-017 window side (carried from Round 9): controlled rows classified only against the embedded node's machines | **Pass** | B controlled at 100.64.0.1:8000 in D1; B's program dead, its machine online. In **D1's main window** and in **C's window** (C is on no private network): "Not reachable. normy's MacBook Pro is online on your private network but doesn't answer AutoByteus. Your tailnet's access rules may block it." So the window used the embedded node's list, not the bound node's (`req017-window-main.png`, `req017-window-c.png`). |
| **API-T6C-07** | O-T5-4, recorded as a T-6 finding; does an own node show as Teammate? | **Fail: F-T6-04** | D1's node paired with **E** by a grant of relation `own` (loopback, no account): record `relation: own`, row "**Teammate** · peer only". Paired with **B** by a grant of relation `own` over the private network (account = the owner's): record `relation: own, account: user-123@…`, row "**Teammate · you's node** · peer only". `own-node-label.png`, `own-node-label-private.png` |

## Finding

| ID | Classification (suggested) | What |
| --- | --- | --- |
| **F-T6-04** | Local Fix (T-6 rows) | A paired peer whose relation is `own` is labelled "Teammate". When it has the owner's own account, the label also reads "**you's node**" (should be the owner's own node, e.g. "your node", or no account line). Seen on the Paired nodes rows (peer only), both over loopback and over the private network. |

## Observations (not findings)

- **O-T6-1:** the same closed port reads "No answer from that address." in Add node, but "Nothing answers at that address and port." on the row's Connect.
- **O-T6-2:** a desktop whose credential was revoked still shows the node's stale This node content (name, private-network line, "Visible on my private network: On") under the approved notice. The reviewer asked for this to be noted.

## Latest Authoritative Result (T-6, round 10)

- Result: **Fail** (F-T6-04).
- Pass: F-T6-03 is resolved, along with the never-connected window, the 20 s timeout, plain-words causes, credential kept on a 5xx and on a timeout, and T-5's REQ-017 window side.
- Next: `/code_reviewer`. The next round: F-T6-04 first, then the rest of T-6.


---

# Round 9 — slice T-5 continued after CR-T2-002 (program 4d9d0f7): Pass; the window side moves to the T-6 round

## Round

- Trigger: `/code_reviewer` CRR-030 (CR-T2-002, autobyteus-network **4d9d0f7**). Revision `API-REV-011`.
- **Commits under test:** workspace **5b4d6fda4a** (unchanged T-5 package), `autobyteus-extensions` **56b006b**, the program **4d9d0f7** (README build).
- Evidence: `evidence/api-e2e-t5-r2/`. Probes: `probes/api-e2e-t5/`.

## Disclosure (from CRR-030)

- In Round 7, my `key-then-signin.mjs` (join → leave → a made-up key) and the T-5 page's key-after-Leave step sent that **made-up key to login.tailscale.com**, not testcontrol. The cause was the program defect fixed in 4d9d0f7: after `leave`, a join action's `Start` gave no prefs, so the new login profile used Tailscale's own coordination server instead of `--control-url`.
- No account or real key was involved. F-T5-01's conclusion holds, but that refusal came from Tailscale's server.
- **Guard from now on:**
  - every program my probes or the test wrapper start runs with `HTTPS_PROXY`/`HTTP_PROXY` at a closed local port and `NO_PROXY=127.0.0.1,localhost`, so nothing beyond this computer is reachable;
  - a sign-in link must start with testcontrol's base URL, else the probe fails;
  - the probe fails on any log line showing an attempt toward a Tailscale host (the proxy settings' startup notice excepted).
- The guard was shown to work: on the old program, the stray `TryLogin` to controlplane.tailscale.com was stopped at the closed proxy (`key-then-signin-guarded-real.log`).

## Cases

| Case ID | Criteria | Result | Evidence / observation |
| --- | --- | --- | --- |
| API-T5-F01r | F-T5-01 on the bare program | **Pass** | join → leave → a made-up key `AUTH_KEY_REFUSED` → `signIn` gives **testcontrol's** link in 341 ms → completing it joins; no attempt toward Tailscale's service (`key-then-signin-guarded-4d9d.log`). The same probe on 36ff2d7 still gives `NO_SIGN_IN_LINK`, and the guard blocked its stray login. |
| API-T5-F01k | A refused key, then a valid key | **Pass** | A network that requires a key: made-up key → `AUTH_KEY_REFUSED`; the network's key → joined; no key in the output; no Tailscale attempt (`key-after-refused-4d9d.log`) |
| API-T5-F01p | The page: Use an auth key (refused) → Sign in instead → link | **Pass** | Packaged desktop, the real extension, guarded wrapper (4d9d0f7). "Sign in instead" → "Sign in with Tailscale" → "Finish signing in…"; the link is testcontrol's; completed → "This machine macbookpro 100.64.0.2 …". The extension log has no Tailscale-host lines and no key or link. The refusal text itself was shown in Round 7; here the page was still "Joining…" after 5 s. |
| API-T5-CR | Crash restart, backoff, redaction | **Pass**, with an observation | The program killed, then the wrapper's crash mode (prints a made-up link and key, exits 1). The log reads "program stopped unexpectedly (exit 1): api-e2e crash: see **<link>** with key **<auth key>**"; nothing unredacted. Restarts at +1.1 s and +2.0 s; the next start after crash mode ended came 5 s after the previous restart ("program dev started"). O-T5-1 below. |
| API-T5-SD | Stop during start | **Pass**, with an observation | Wrapper slowed by 3 s; On then Off 1 s later. The node finished the start, then "turned off · program stopped"; **no program left running**; the extension is Off. O-T5-2 below. |
| API-T5-XSS | The page escapes tailnet-controlled names | **Pass** | A peer joined with the machine name `<img src=x onerror=window.__xss=1><b>evil</b>` (the program and the role pass it raw). The page's My machines shows it as **literal text**: no `img[src=x]`, no injected `<b>`, `window.__xss` undefined. The app window doesn't show it (no node there). |
| API-T5-2N | Two nodes with the real extension | **Pass** | D1's embedded node and B (a built server) each installed the real extension from the test catalog and joined through their own guarded program (100.64.0.2, 100.64.0.4). Paired over the private network with a grant: both records hold the other's 100.64 address and machine, relation own. |
| API-T5-17n | REQ-017 node side | **Pass** | B's extension Off (machine still online): D1 `peerNodeAvailability` → `unreachableReason: possiblyBlocked`; `privateNetwork.possiblyBlocked` = [B]. Notice above the extension's page: "normy-s MacBook Pro is online on your private network but doesn't answer AutoByteus. Your tailnet's access rules may block it." plus the advice "In the Tailscale admin console, under Access controls, let your machines reach each other."; B's row: "Not reachable. … may block it." Offline (testcontrol `AllOnline` off): `offline`, the list empty, no notice, the row "… is offline on your private network." Online and B On again: available, the list empty (an answer clears it). en and zh-CN texts are in the catalogs (`privateNetworkNodes.ts`). |
| API-T5-17w | REQ-017 window side (controlled rows, classified only against the embedded node's machines) | **Moved to the T-6 round on e11b9b3545** | It needs a credentialed controlled row at a private address. This T-5 commit predates F-T6-01's fix, so the desktop can't connect one. A credential-less row shows Needs connecting and isn't classified, and a merged peer row stays at its loopback address with no Change address. e11b9b3545 contains both T-5's window code and the T-6 fix. |
| API-T5-OU | §5 `openUrl`: Electron main repeats the check; never logged | **Pass** | `electronAPI.openExtensionPageUrl` with http, `javascript:`, `file:`, `data:` and a non-URL → `{opened: false}` each, and main logs "refused a link for private-network: only https links open" with no link. Not run: opening a real https link and the 3 s limit (they would open the owner's own browser); the bridge and `externalLinkIpc` specs cover them. |

## Observations (not findings)

- **O-T5-1:** a status action starts the program at once, outside the crash backoff (the third restart came 1.5 s after the second instead of 5 s). In a crash loop, the role's polling restarts faster than the backoff.
- **O-T5-2:** after a stop during start, the Off extension still reports the message "Starting the network program…".
- **O-T5-3:** an open Private Network page doesn't add a machine that joins while it is open. It appeared after reopening the page.
- **O-T5-4 (T-6 area):** a paired peer's row reads "Teammate · you's node", which should probably be "your node".

## Latest Authoritative Result (T-5)

- Result: **Pass**. F-T5-01 is resolved on 4d9d0f7. Every remaining T-5 case passes. The REQ-017 window side is carried into the T-6 round on e11b9b3545 and reported there.


---

# Round 8 — slice T-6, fresh round after CR-T6-002/003/004 (7815fdf636): Fail

## Round

- Trigger: `/code_reviewer` CRR-027 (the CR-T6-002/003/004 fix, 7815fdf636). Revision `API-REV-010`. Round 6's results on 46c1160a6d stay preliminary.
- **Commit under test: 7815fdf636**, in API/E2E's clone `/tmp/661-api/t6b/clone`. The packaged desktop was built from it, as two isolated instances (D1, D2).
- Environment: as in Round 6. testcontrol in its own process; the stack (catalog with the `pn-real` stand-in, which runs the real program; B joined at 100.64.0.1; C, E). The program is **36ff2d7**. D1's embedded node joined at 100.64.0.2; its proxy log reads "1 private addresses through the node's relay".
- Order: F-T6-01/02 and the flows the fix touches first. **Stopped at the first Fail** (F-T6-02, window part). Not run: the new behaviours (the 20 s timeout, `NODE_UNREACHABLE` causes, 5xx/timeout keep the credential) and the rest of T-6.
- Evidence: `evidence/api-e2e-t6-r2/`.

## Cases

| Case ID | Criteria | Result | Evidence / observation |
| --- | --- | --- | --- |
| API-T6R-01 | F-T6-01: Found on your private network → Control, at a private address | **Pass** | B, found at "100.64.0.1 · added by you", Control with a code from B's CLI (`--address 100.64.0.1:8000`) → under Controlled nodes at `100.64.0.1:8000` with Pair; no "fetch failed". B's controllers gain D1's entry. |
| API-T6R-02 | B's window over the private address | **Pass** | This node: B at `http://100.64.0.1:8000`, Controlled by "MacBookPro · This AutoByteus" (B's launch entry not shown), Create access code shown. `d1-b-private-window.png` |
| API-T6R-03 | Remove revokes on a private-address node | **Pass** | "Remove … gives up control of it (its access is revoked on the node) …"; the row goes; B's controllers drop D1's entry (only B's launch entry left), so the revoke went through the relay. |
| API-T6R-04 | F-T6-01: Add node with an access code at a private address | **Pass** | "Access code for the node at 100.64.0.1:8000 …" → Node B under Controlled nodes, no error; B lists D1 again. |
| API-T6R-05 | Node update status of a private-address node | Not observable here | The built test servers have no server-package version ("Server version unknown"; the same on loopback nodes), so the update client's private route can't be told apart. The reviewed Electron route run and the specs cover it. |
| API-T6R-06 | F-T6-02, the row: D1 revokes D2 → D2's row | **Pass** | D1's window on B: Revoke → "MacBookPro loses control of this node; it can control it again only with a new access code." D2's row for B: "**Needs connecting.** This AutoByteus does not control Node B yet. Run the access-code command …", with the code box and **no Pair**. `d2-after-revoke.png` |
| **API-T6R-07** | F-T6-02, the window: D2's window on B shows the approved text, no raw 401 | **Fail** | D2's window on B shows "**Response not successful: Received status code 401**" twice (Workspaces panel), also after a reload of that window. The approved Needs-connecting text is nowhere in it, and This node still shows B's earlier content. `d2-b-window-after-revoke.png`, `d2-b-window-reloaded.png` |
| API-T6R-08 | F-T6-02: D2 pastes a new code → controls B again | **Pass** | A new code in the row's box → the row is back with Pair; B lists D2 again; D2's window on B, reloaded, has no 401. `d2-b-window-reconnected.png` |

## Finding

| ID | Classification (suggested) | What | Where |
| --- | --- | --- | --- |
| **F-T6-03** (F-T6-02 not fully resolved) | Local Fix | After another desktop revokes it, the revoked desktop's **window on that node** still shows the raw "Response not successful: Received status code 401" (twice, in the Workspaces panel), even after a reload, and nowhere the approved Needs-connecting text. The row part is fixed. A likely cause, to confirm: `credentialRefusalLink` and the error link map a refusal only while `useNodeAccessStore().windowUsesOwnerCredential()` holds. Once the main process has forgotten the refused credential (as intended), that may no longer hold, so the window's later 401s pass through raw. | `autobyteus-web/plugins/30.apollo.client.ts` (`credentialRefusalLink`, the error link); `stores/nodeAccessStore.ts` |

## Latest Authoritative Result (T-6, round 8)

- Result: **Fail** (F-T6-03). F-T6-01 is resolved: Found → Control, Add node by code, the window and Remove at a private address all pass. F-T6-02's row and reconnect parts pass.
- Next: `/code_reviewer` (failure origin). The next round starts with F-T6-03, then the new behaviours, then the rest of T-6.


---

# Round 7 — slice T-5 (the Private Network extension): Fail

## Round

- Trigger: `/code_reviewer`, `code-review-report-t5.md` (CRR-020, then CRR-023, CRR-025, CRR-026). Handoff `implementation-handoff-t5.md` (IR-009, IR-009a). Revision `API-REV-009`.
- **Commits under test:**
  - workspace **5b4d6fda4a** (T-5 head on top of T-6 46c1160a6d), in API/E2E's clone `/tmp/661-api/t5/clone`;
  - `autobyteus-extensions` **56b006b**;
  - the program at **36ff2d7** (README build), the head of `codex/autobyteus-661-network-program`.
- Environment:
  - a packaged desktop (isolated instance) built from the clone;
  - a test-owned catalog signed with a key made for this run, never AutoByteus's catalog key, listing `private-network-1.0.0.tar.gz` packed by the repository's own `scripts/pack.mjs`;
  - the developer program folder (`AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL`) with an archive whose `autobyteus-network` is a **test wrapper**, not a product file: it runs the real 36ff2d7 binary with `--control-url` of this run's testcontrol (the extension passes none);
  - testcontrol, DERP and STUN in their own process.
- Evidence: `evidence/api-e2e-t5/`. Probes: `probes/api-e2e-t5/`.
- **The round stopped at the first product failure (F-T5-01)**, per the process rule. Not run: crash restart and backoff with redaction, stop during start, name escaping, REQ-017 `possiblyBlocked` (node and window), two nodes with the real extension, the https half of `openUrl`.

## Cases run

| Case ID | Criteria | Result | Evidence / observation |
| --- | --- | --- | --- |
| API-T5-R1 | the extensions repository's tests | Pass | `npm test` at 56b006b: 19 pass, 0 fail |
| API-T5-I01 | Placeholders refuse before any download | Pass | Install from the test catalog without an override: `failureMessage` "The network program 0.1.0 is not released yet, so Private Network cannot be installed. Nothing was downloaded." It came 2 ms after "package verified", and the extension's data folder stayed empty. |
| API-T5-I02 | A checksum mismatch installs nothing | Pass | A developer folder whose `SHA256SUMS` doesn't match: "The network program download does not match its checksum (autobyteus-network-0.1.0-test-darwin-arm64.tar.gz). Nothing was installed."; 0 files |
| API-T5-I03 | Developer folder: install, binary only, start flags | Pass | Installed 1.0.0 and turned on. The data folder holds only `installation.json`, `state/…` and `program/autobyteus-network`. The program runs with `--state-dir <data>/extensions/private-network/data/state --hostname macbookpro --caller-socket <data>/private-network/caller.sock --listen-port 8000`. Card: "Not on your private network yet. Sign in with Tailscale below." This node: the same text with "Open Private Network". |
| API-T5-S01 | The page's sign-in; §5 `openUrl` https only, the link never logged | Pass | The page (a sandboxed iframe served by the node): "Join your private network" → "Sign in with Tailscale" → "Finish signing in to Tailscale in your browser. This page continues by itself. Open the sign-in page again · Cancel". testcontrol's link is `http://`, so the app refused it: "Extensions: refused a link for private-network: only https links open" (no link in the line). The link completed on testcontrol → "This machine macbookpro 100.64.0.1 Tailscale · user-123@…", My machines. **No sign-in link** in the data root, the extension log or the app log ("sign-in link made for the owner (the link itself is never logged)"). |
| API-T5-S02 | Leave; a refused auth key; secrets never logged | Pass | Leave asks "Leave this private network? macbookpro signs out of your tailnet. Its pairings over the private network stop working…" → back to Join. A made-up key → "Tailscale did not accept that auth key: it may be mistyped, used or expired. Make a new one in the admin console under Settings → Keys." The key is in no log, no data file and not on the page. |
| **API-T5-F01** | Sign in by link after a refused auth key | **Fail: F-T5-01** | Then "Sign in instead" → "Sign in with Tailscale": every `signIn` fails after 30 s with "The network gave no sign-in link in time. Try again." `status` is `notJoined`. On the **bare program (36ff2d7)**: join → leave → `useAuthKey` (a made-up key, `AUTH_KEY_REFUSED`) → `signIn` → `NO_SIGN_IN_LINK` after 30 300 ms. After a program restart, `signIn` gives a link (`key-then-signin.log`). |

## Finding

| ID | Classification (suggested) | What | Where |
| --- | --- | --- | --- |
| **F-T5-01** | Local Fix in the program (T-2 code, found through T-5's page) | After a refused auth key, sign-in by link never gets a link until the program restarts. `UseAuthKey` calls `Start(ipn.Options{AuthKey: key})` ("Start keeps the key for the next login"). On refusal the key stays in the backend's options, and `SignIn` only calls `StartLoginInteractive`, so its login still carries the refused key. With Tailscale's real service that key would be rejected again, which the code makes likely there too. On the page this is a dead end: a wrong key, then Sign in, then "no sign-in link", until Off/On. | `autobyteus-network/internal/membership/network.go` `UseAuthKey` (Start with the key), `SignIn` |

## Latest Authoritative Result (T-5)

- Result: **Fail** (F-T5-01). The cases above it pass.
- Next: `/code_reviewer` (failure origin). The next round starts with F-T5-01, then the cases not yet run.


---

# Round 6 — slice T-6 (Manage Nodes): Fail; the other results are preliminary

> **Stopped after the Fail, at the founder's request (code reviewer's message after CRR-022).** A product failure ends
> the round with the failure-origin request. Here, other checks went on after F-T6-01 was found, and that was a process
> error of mine. Every result below except F-T6-01, F-T6-02 and the proxy cases P01–P07 is **preliminary**: it is from
> 46c1160a6d, before the fix for CR-T6-002/003/004. That fix changes the main process's requests to nodes and the
> handling of a refused credential, the flows behind Controlled by, Revoke, Create access code and Remove. The next round
> starts fresh on the fixed commit, F-T6-01/02 and the checks the fix touches first. The panel half of the expiry check
> (D2) was stopped before its time.

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) § Round 6. Revision `API-REV-008`; progress log [api-e2e-test-progress.md](api-e2e-test-progress.md).
- Trigger: `/code_reviewer`, `code-review-report-t6.md` CRR-019 (Pass after CR-T6-001). Handoff `implementation-handoff-t6.md`.
- **Commit under test: 46c1160a6d** (the reviewed T-6 head), in API/E2E's clone `/tmp/661-api/t6/clone`.
  - The packaged desktop was built from it with `isolated-app start --build`; two isolated instances, D1 and D2.
  - The network program: autobyteus-network 417ddfa, then 36ff2d7 for the CR-T2-001 rerun. Both are README builds.
- Evidence: `evidence/api-e2e-t6/`. Node IDs are shortened, and codes and credentials are masked. No screenshot showing a code or its QR is kept. Probes: `probes/api-e2e-t6/`.

## Environment

| Env | What |
| --- | --- |
| T6-NET | Tailscale's testcontrol, DERP and STUN on 127.0.0.1 in their own process (`AllOnline`, `AllNodesSameUser`) |
| T6-STACK | `t6-stack.probe.e2e.test.ts`: the signed catalog with `pn-real` (a stand-in server part that runs the real program), node B (built server of the clone, joined at 100.64.0.1 through its program, Visible on the private network), C (built server on 127.0.0.1 only), E (built server on 0.0.0.0) |
| D1 | packaged desktop, isolated instance; its embedded node got the catalog and the program settings through `server-data/.env`, installed `pn-real` and joined at 100.64.0.2 |
| D2 | a second packaged desktop instance (no private network) |
| REL | two nodes on the released image (local `:beta`, never pulled), paired the old way by invite, then the same volumes on this branch's linux/arm64 server package |

## Cases

| Case ID | Criteria | Result | Evidence / observation |
| --- | --- | --- | --- |
| API-T6-P01 | DS-7: a listed private address goes through the relay; the proxy login answers the 407 | Pass | An app window's `POST http://100.64.0.1:8000/rest/remote/info` → **200 with B's node ID**. Only a private-network caller gets that, so the request went through the relay with its credential. D1 log: "private network: 1 private addresses through the node's relay". |
| API-T6-P02 | An unlisted address (another 100.64/10 address) goes DIRECT | Pass | 100.64.0.99 and D1's own 100.64.0.2 time out (a no-cors fetch: no HTTP answer at all); the listed B answers in 4 ms. |
| API-T6-P03 | Private Network Off → DIRECT; On → relay again | Pass (proxy) | Off: log "all addresses DIRECT", B times out. On: "through the node's relay". The relay itself first answered 502 because of the T-2 defect CR-T2-001 (below). After 36ff2d7, On reaches B at once. |
| API-T6-P05 | The program dead (relay failed, state `unreachable`) → DIRECT | Pass | After `kill -9` of the program: `privateNetwork.state` is `unreachable`, the relay route gives 502, the log says "all addresses DIRECT", and B times out. |
| API-T6-P06 | The in-app browser gets no PAC | Pass | `openBrowserTab(http://100.64.0.1:8000/…)` → `ERR_CONNECTION_TIMED_OUT`, while app windows reach B. |
| API-T6-P07 | The relay credential only goes to the relay's challenge | Pass | Another server's 401 Basic challenge: 1 request, no Authorization header. |
| **API-T6-F01** | Control a node at a private address (Add node with a code; Found on your private network → Control) | **Fail: F-T6-01** | Both paths end with **"fetch failed"**, and nothing is controlled (B lists no new controller). The setup exchange, the revoke on Remove and node updates use Node's `fetch` in Electron main (`nodeConnectService.ts`, `nodeUpdateClient.ts`), which doesn't follow the session's PAC. `shots/d1-add-private-fetch-failed.png`, `d1-found-control*.png` |
| API-T6-R22a | REQ-022: each desktop sees its own entry "This AutoByteus" (no Revoke) and the other with Revoke; the launch entry only in the desktop that started the node | Pass (preliminary) | D1's and D2's windows on B: 2 entries each, own entry marked. B's launch entry (the stack's) is not shown. D1's own node: only its launch entry, "This AutoByteus", no Revoke. D1's window on D2's node: only D1's entry, D2's launch entry not shown. `shots/d1-b-window.png`, `d2-b-window.png`, `d1-window-on-d2-node.png`, `d1-this-node.png` |
| API-T6-R22b | Revoke of the other entry ends that desktop's access (NA-11) | Pass for access (preliminary); **Fail: F-T6-02** for the revoked side | The confirmation reads "MacBookPro loses control of this node; it can control it again only with a new access code.", and B goes from 3 controllers to 2. D2's window on B: GraphQL 401 `NODE_CREDENTIAL_INVALID`, plus the raw "Response not successful: Received status code 401" twice over a stale This node. D2's row: green dot, "**Not reachable.**", Pair offered, **no Needs-connecting box**. `shots/d2-after-revoke.png`, `d2-b-window-after-revoke.png` |
| API-T6-R21a | REQ-021: Create access code shown only with a reachable address | Pass (preliminary) | Shown: D1 (private 100.64.0.2:8000), D2 (`*:65340`, this Mac's Tailscale), B (private), E (0.0.0.0). Hidden: C (127.0.0.1 only). |
| API-T6-R21b | "Used" when another AutoByteus adds the node with it, through the real exchange | Pass (preliminary) | D2's panel: QR, Copy, "Expires in 29:59 · works once", the password warning. D1 adds the node with that code ("Access code for the node at 100.127.30.107:65340 …"). **1.5 s** later D2 reads "Used: this node is now added in AutoByteus.", offers "Create a new code", and Controlled by lists D1. |
| API-T6-R21c | The code expires on time | Server: Pass (preliminary). Panel: not proven (stopped). | A code made at 11:52:50Z, expiring 12:22:50Z: its setup code was refused 3 s after expiry (401 `NODE_SETUP_CODE_INVALID`). The panel half of that run was void: a later script of mine navigated D1's main window, which closed the panel. The panel was rerun on D2. |
| API-T6-L18 | CR-T6-001 (REQ-018): a window bound to a node on its own port shows `<LAN IP>:<that port>`; a colleague's Pair by address with it works | Pass (preliminary) | E's window: "Accept connections from this network? … Allow and make visible" → "**Visible as Node E at 192.168.2.158:53449**" (E's port). C's window: Pair by address `192.168.2.158:53449` → "Allow and pair" → "Waiting for its owner to accept". E: "normy's MacBook Pro at 127.0.0.1:53337 wants to pair" → Accept. **C holds E at `http://192.168.2.158:53449`**, E holds C; both teammates, paired. E was visible on the real LAN for under a minute, then turned off. |
| API-T6-RM | Remove gives up control (revokes on the node) | Pass (preliminary) (loopback node) | "Remove Node C from this AutoByteus? … its access is revoked on the node …"; the row goes; C's controllers lose D1's entry. A private-address node can't be removed cleanly (F-T6-01). |
| API-T6-MIG | "Paired before the update" with Pair again on migrated data | Pass (preliminary) | Released invite pairing → this package on the same volumes: both peers `relation: null, paired: false`. D1 controls rel-a (access code from its new CLI). rel-a's window: rel-b under Paired nodes, "**Paired before the update · Pair again**". Pair again → "Allow and pair" → "Waiting for its owner to accept"; rel-b's owner accepts → both teammates, paired; the row reads "Paired · Unpair · Teammate". `shots/migrated-*.png` |
| API-T6-MN | MN-01…MN-08 (browser probe, rewritten) | Pass (preliminary), 8/8 | `mn/remote-nodes-page-probe.json`: every case has `failedExpectations: []`. Sections in the approved order, one-click Pair without a dialog, the Unpair and Remove texts, Pair by address waiting, offers only to alpha. Judged adequate. |
| API-T6-ND | ND-01…ND-05 (Docker probe, with this branch's package) | Pass (preliminary), 5/5 | `nd/`; the container was removed |
| API-T6-REPO | Repository checks | Pass (preliminary) | Web typecheck at baseline (85/35); the three web guards; web specs (settings, stores, composables, utils, `electron/privateNetwork`, `electron/nodeAccess`, localization) **396 files / 3098 tests**; server typecheck at baseline (972/299); server node-access, private-network and architecture tests 29 files / 171 tests |
| API-T2-CR001 | T-2 defect found here: `signIn` during a restart's reconnect drops a joined membership | Fail at 417ddfa (sent); **Pass at 36ff2d7** (CRR-024) | Bare binary with the control delayed 8 s: at 417ddfa `{loginUrl}`, `signedOut`, relay 0/502; at 36ff2d7 `ALREADY_JOINED`, joined, relay 200. Desktop Off → On at 36ff2d7: `ALREADY_JOINED`, no new link, B reached at once. `t2-signin-after-restart/` |

## Findings

| ID | Classification (suggested) | What | Where |
| --- | --- | --- | --- |
| **F-T6-01** | Local Fix (implementation) or Design Impact (DS-7 names only the windows) | A node at a private address can't be controlled, removed cleanly or updated from the desktop: main-process requests (`nodeConnectService` exchange and revoke, `nodeUpdateClient`) use Node's global `fetch`, which doesn't follow `session.defaultSession`'s PAC. The user sees the raw "fetch failed". | `electron/nodeAccess/nodeConnectService.ts:93,136,153`; `electron/nodeAutoUpdate/nodeUpdateClient.ts` |
| **F-T6-02** | Local Fix | After another desktop revokes it, a desktop's row says "Not reachable." (green dot, Pair offered) with no Needs-connecting box. Its window on that node shows raw "Received status code 401" text. `needs_connecting` comes only from no stored credential or a WebSocket close 4403. | `nodeConnectService.ts:68`; `utils/nodeDesktopClient.ts:53` |

Both were sent to `/code_reviewer` as they were found. CR-T6-002…004 (CRR-022) are the code reviewer's own findings, now with implementation.

## Observations (not findings)

- O-T6-1: the "Server version unknown" line on the rows of locally started built servers (B, C, E, D2's node). These servers run from the repository's `dist`, not a server package, so there is probably no version to read. Not judged.
- O-T6-2: a pair request from a node that listens on loopback only names its loopback address ("… at 127.0.0.1:53337"), which only works on the same computer.

## Latest Authoritative Result (T-6)

- Result: **Fail** (F-T6-01, F-T6-02). The proxy cases P01–P07 pass. Everything else passed **preliminarily** on 46c1160a6d and is rerun in the next round.
- Next: `/code_reviewer` (failure origin; sent as found). The rerun after the fix covers F-T6-01 (Add node and Found → Control at a private address, Remove and updates of such a node), F-T6-02, and CR-T6-002…004.


---

# Round 5 — slice T-7 (the access code)

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) § Round 5. Revision `API-REV-007`; progress log [api-e2e-test-progress.md](api-e2e-test-progress.md).
- Trigger: `/code_reviewer`.
  - CRR-014 (T-7, Pass after round 1's Local Fixes), CRR-015 (round 3: DEC-661-03 and the Windows fix) and CRR-016 (round 4: the Windows smoke with 0/1/2 existing nodes; TESTING.md Rule 11).
  - Handoff `implementation-handoff-t7.md`.
  - Evidence decision DEC-661-03: (b) on top of (a).
- **Commits the evidence is from:**
  - Node, CLI, desktop and the Docker test image: **025024419c** (reviewed T-7 head), in API/E2E's clone `/tmp/661-api/t7/clone`.
  - Launcher (bash and PowerShell): **17cb3dc5b8** (reviewed round-3 head: the catalog wording and `Get-UsedPorts`), extracted with `git archive`.
  - Windows (TESTING.md Rule 11, the passing runs named): **46385497999** at 17cb3dc5b8 and **46390392083** at 28bd56dae2. Round 4 changes no launcher source: `scripts/public/docker/` is unchanged since 17cb3dc5b8; only the smoke, the workflow and TESTING.md changed.
  - Not part of this evidence: the unreviewed T-6 commits (parts a, b1 and b2 before T-7 are in the clone; parts c 3d623e3f54 and d 32125ac85c are not).
- Test images: `abx661-t7:local` = the local `autobyteus/autobyteus-server:beta` plus this branch's linux/arm64 server package. `abx661-old:local` = the same released beta image under a local name (never pulled, never retagged); its server predates access codes.
- Evidence: `evidence/api-e2e-t7/`; every access code, setup code and credential in it is masked. Probes: `probes/api-e2e-t7/`.
- Deviations: none. My own probe and setup errors were fixed; each is recorded in its case row.

## Routing Classification

- `Large` / `High`; input route `Reviewed`.
- Output: `/code_reviewer`, for the test-code review of one durable change (sandbox-live SBX-05) and the probes.

## Safety Of The Real-Docker Runs (TESTING "Docker server nodes")

- The founder's nodes `autobyteus-server-0/1/2` share this Docker daemon.
- **Launcher runs:**
  - A temp HOME and state directory.
  - A `docker` shim first on PATH. It refuses any `pull` but this run's `abx661-*` images, and any change, exec, run or volume command naming anything but `autobyteus-server-3`.
  - Self-test: the shim refused a pull of `:beta`, `rm` / `exec` on founder nodes, `volume rm autobyteus-server-5-data`, and `run --name autobyteus-server-0`.
  - A guard before each case: no `autobyteus-server-3` container or volume exists, and indexes 0–2 are taken, so `new-container` picks 3. Volumes of 5–7 exist from the founder.
  - After each case: the container and its named volumes are removed.
- Other test containers: the e2e suites' own; `abx661-t7-new` / `abx661-t7-old` for the desktop; the `pwsh` image.
- At the end:
  - the founder's three containers have the same IDs and are still up (L-08, and after every suite);
  - `:beta` is still 8c29c938dec1;
  - no `autobyteus-server-3/4` volume, no sandbox container and no `abx661-*` image or container is left.
- Exposure: L-06 and N-12…N-14 published or listened on this Mac's Tailscale address, and L-05 and N-17/N-18 on its LAN address. Each lasted seconds, with every request needing the node's credential, on test-owned data, removed right after. Nothing was announced (no mDNS).

## Cases

| Case ID | Criteria | Boundary | Command Or Steps | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| API-T7-R1 | T-7 behaviour | units, typechecks, guards | reused: handoff Checks Run, CRR-015 | Pass (reused) | handoff | server 73 files / 421 tests; web 295 / 2426 plus 19 / 55; launcher suites | |
| API-T7-01 | NAS-55, decision 1 (really listens), socket, CLI | built server started with real `--host`; this Mac's Tailscale and LAN interfaces | `node nas55-built-server.mjs <server root>` (N-01…N-19) | Pass | `nas55-run5.log` | "SUMMARY 19/19 pass" | My own errors in runs 1–4: the `/tmp` symlink; the socket path over 104 bytes under `TMPDIR`; the LAN node's base URL. Each was fixed. |
| API-T7-02 | launcher suites | bash launcher, fake Docker | `python3 -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'` at 17cb3dc5b8 | Pass | `launcher-unittests.log` | "Ran 64 tests … OK (skipped=3)" | skipped: 2 × pwsh parse (no pwsh), 1 × port 8001 busy. Run 1: 3 doc tests errored because I had not extracted the READMEs |
| API-T7-03 | DEC-661-03 (a) | PowerShell 7 (Linux) | parse of all six `.ps1` in `mcr.microsoft.com/powershell`; the `.ps1` client JS run inside real nodes (L-04, L-07) | Pass | `pwsh-parse.log`, `launcher-real-run2.log` | "parsed …Commands.ps1" ×6; L-04 exchange 201; L-07 exit 3 | the `.ps1` client JS has no double quote (safe as a native argument in PowerShell 5.1 and 7) |
| API-T7-04 | DEC-661-03 (b), TESTING Rule 11: PowerShell on Windows | windows-latest, fake Docker (`docker.ps1`), real `Get-NetIPConfiguration` | runs **46385497999** (17cb3dc5b8) and **46390392083** (28bd56dae2), `docker-launcher-windows.yml` | Pass | `win-run-46385497999.log`, `win-run-46390392083.log` | parse test "OK" (fails if skipped). Every smoke check `PASS`: new-container code at 127.0.0.1 with the note; access-code; setup-code pointer; older node in 1 s; `--allow-local-network` → "10.1.0.27" from `Get-NetIPConfiguration`. 46390392083 adds `new-container` with 1 and 2 existing nodes → autobyteus-server-1 and -2, "three nodes, three different backend ports (58026, 58027, 58028)", and LAN "10.1.0.218" | Judged as the Windows evidence. The fake answers `exec` with a canned code; the client JS itself is proven by API-T7-03. Runs 46384640203 and 46385095852 found the `Get-UsedPorts` defect (FU-661-09), fixed in 17cb3dc5b8. |
| API-T7-05 | launcher against a real container | bash launcher → real Docker → this branch's node | `launcher-real.sh` (L-01…L-08) | Pass | `launcher-real-run2.log`, `launcher-real/` | "SUMMARY 19/19 pass" | run 1: 18/19; my L-07 check counted the normal start-up wait; replaced by L-07b |
| API-T7-06 | Docker e2e pairing through `access-code` | CLI and sandbox pairing in node containers | `docker-e2e.sh`; sandbox-live rerun with the documented environment | Pass, with two environment blocks (see below) | `running-runs.log`, `github-private.log`, `sandbox-live-run2.log`, `sandbox-live-evidence-run2/` | running-runs "1 passed"; sandbox-live "1 failed \| 7 passed" | see the three rows below |
| API-T7-07 | REQ-021 in the desktop: Needs connecting | packaged app (isolated instance, built from the clone) → two test-owned Docker nodes | `desk-cases.mjs` over CDP (D-00…D-07) | Pass | `desk-run1.log` | "SUMMARY 9/9 pass" | build run 1 needed `AUTOBYTEUS_UPDATER_REPOSITORY` (the clone's origin is a path) and an existing data root |

API-T7-06 in detail:

| Suite | Result | Note |
| --- | --- | --- |
| `running-runs-docker-node` | Pass, 1/1 (RUN-D-01, 180 s) | The node's owner credential comes from `node-access-cli.js access-code --address` inside the container. |
| `github-private-repository-docker-node` | **Blocked (environment)** | It stops before any node exists: GitHub answers **401** to the vault's `test.github.token` (`expected 401 to be 200` at its token pre-check). The token is expired or revoked; the founder needs to renew it. Its access-code step is the same as running-runs'. |
| `sandbox-live` | 7/8. SBX-01 is blocked (environment). | **SBX-01:** the relayed codex turn gets "401 Unauthorized: Your API key has expired" (the vault's OpenAI key); the founder needs to renew it. Sandbox creation and pairing through `access-code` pass in SBX-02…SBX-08, seven creations.<br>**SBX-05:** run 1 failed on a **stale expectation since T-3**, now a Local Fix in the durable test (below).<br>**SBX-08:** run 1 failed because I gave the suite a temp HOME instead of its documented real HOME (my deviation); it passes in run 2. |

### API-T7-01 (built server, N-01…N-19)

| Case | Observation |
| --- | --- |
| N-01, N-02 | `--host 127.0.0.1`: GET `{address: null}`; POST **409** `NODE_NO_REACHABLE_ADDRESS` "This node has no address another computer can reach: join the private network, or allow this local network." |
| N-03, N-04 | No credential: 401 on GET and POST; a credential the node never issued: 401. A **phone** credential, created through Phone Access, a pairing session and an exchange: **403** on GET and POST. |
| N-05, N-06 | Socket: `setup-code` → `{"error":"UNKNOWN_REQUEST"}`; `access-code` → `{nodeId: srv_…, address: null, setupCode, expiresAt}` |
| N-07…N-11 | CLI:<br>• no address → exit 1 "Pass --address <host:port> …";<br>• `--address 127.0.0.1:<port>` → `Access code: abps_…` plus validity, decoding to that node and address;<br>• its setup code exchanges once (201), then 401 `NODE_SETUP_CODE_INVALID`;<br>• a malformed `--address` → 2, and `setup-code` → 2 "setup-code is now access-code. Usage: …";<br>• a stopped node → 1. |
| N-12…N-15 | `--host 0.0.0.0` with the local network **not** allowed: this Mac's Tailscale address `100.127.30.107:<port>`. POST 201, and the code decodes to the same address and expiry (30 min). **An exchange over the Tailscale address works (201).** The CLI with no `--address` uses the same address. |
| N-16 | `0.0.0.0` with the local network allowed: Tailscale still comes first |
| N-17, N-18 | The same data folder restarted on `--host 192.168.2.158` (LAN allowed): `192.168.2.158:<port>`, since Tailscale is not listened on. POST 201; an exchange over the LAN address: 201. |
| N-19 | Observation (NA-3, not T-7): a **fresh** node on `--host <LAN IP>` refuses this computer's own LAN-source requests (`NODE_NETWORK_REFUSED`) until its local network is allowed. Allowing it needs a request, so such a node can't be set up through its only address. |

### API-T7-05 (bash launcher at 17cb3dc5b8, real container, L-01…L-08)

| Case | Observation |
| --- | --- |
| L-01 | No Tailscale (shim), `new-container --image abx661-t7:local`: exit 0 in 13 s, printing "Access code for autobyteus-server-3: abps_…" and "Valid once, until …. Paste it in AutoByteus: Manage Nodes > Add node > Access code. It connects to 127.0.0.1:8004.", plus the "Only AutoByteus on this computer…" note. The exchange at 127.0.0.1:8004: 201. |
| L-02 | `access-code --name`: a new code, the same address, and stdout holds only the code lines. The L-01 code (used) gets 401; the new one 201 once, then 401. |
| L-03 | `setup-code --name` → exit 1, "error: setup-code is now access-code: autobyteus-docker access-code --name <node>" |
| L-04 | The **PowerShell** launcher's client JS run inside the real node gives a valid code; exchange 201 |
| L-05 | `--allow-local-network`, no Tailscale: the code carries `192.168.2.158:8004`, with no note; **the exchange over the LAN address: 201** |
| L-06 | This Mac's real Tailscale: the code carries `100.127.30.107:8004`; **the exchange over it: 201** |
| L-07, L-07b | An older node (`abx661-old:local`): `new-container` fails with "runs a server older than access codes: update it (autobyteus-docker update --name autobyteus-server-3), then try again." That came at 16 s, including the container start (it answered as soon as the started node did), not at the 90 s bound. `access-code --name` on the running older node gives the same failure in **1 s** with no waiting line. The older node answers `access-code` with `{"error":"UNKNOWN_REQUEST"}`, and the PowerShell client exits 3. |
| L-08 | The founder's nodes are untouched; nothing of `autobyteus-server-3` is left; the shim refused nothing the launcher asked |

### API-T7-07 (packaged desktop, Needs connecting, D-00…D-07)

| Case | Observation |
| --- | --- |
| D-00 | Both nodes, added through the real Add node panel by address, show Needs connecting. The current node's row key is its node ID (`srv_…`), so the another-node check applies. |
| D-01 | `abps_not a whole code`, and a code whose `nodeId` is not a node ID → "This is not a whole access code. Copy it again, from “abps_” to its end." |
| D-02 | An expired code carrying a **real** fresh setup code → "This access code has expired. …". A direct exchange of that setup code afterwards: **201**, so it was never sent. |
| D-03 | A code for another node ID, carrying this node's real fresh setup code → "This access code is for another node, not T7 New Node." The direct exchange afterwards: **201**, never sent. |
| D-04 | A code already used → the node refuses: "The access code was used or has expired. Create a new one on the node’s computer." |
| D-05 | A valid access code connects (the box is gone) |
| D-06 | The released node's own CLI prints a bare "Setup code: …" (no access-code). Pasted as it is, it connects the older node. |
| D-07 | No row needs connecting |

## Acceptance-Criteria Proof (T-7)

| Criterion | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| §6 format: `abps_` + base64url `{nodeId, address, setupCode, expiresAt}`, from all three producers | Yes | N-08, N-13, L-01, L-04, D-05 | Proven | the server CLI and REST, the bash client and the PowerShell client in real nodes |
| Decision 1: a code carries an address the node really listens on; loopback-only → none (409); Tailscale before LAN; LAN only while allowed | Yes | N-01, N-02, N-12…N-18 | Proven (with real interfaces) | |
| The code's address really reaches the node | Yes | N-14, N-18, L-01, L-05, L-06 | Proven | |
| NAS-55: owner only; phone 403; none 401 | Yes | N-03, N-04 | Proven | |
| NA-5/NA-10 inside: one use, 30 min | Yes | N-09, N-13, L-02, D-04 | Proven | |
| Decision 2: `setup-code` cut (socket UNKNOWN_REQUEST; CLI exit 2; launcher pointer) | Yes | N-05, N-10, L-03, API-T7-04 | Proven | |
| Newer launcher vs older node: "update it" at once | Yes | L-07, L-07b, API-T7-04 | Proven (bash with a real older node; PowerShell on Windows with the fake) | |
| Launcher addresses: Tailscale, else LAN with `--allow-local-network`, else 127.0.0.1 with the note | Yes | L-01, L-05, L-06; API-T7-04 for Windows' `Get-NetIPConfiguration` | Proven | |
| PowerShell on Windows (DEC-661-03, Rule 11: runs 46385497999, 46390392083) | Yes | API-T7-03, API-T7-04 | Proven (parse, the client JS in a real node, smoke and the LAN branch on Windows) | the Windows run uses a fake Docker, by design |
| Desktop: malformed / expired / another node refused before any request; used refused by the node; valid connects; bare setup code connects an older node | Yes | D-01…D-06 | Proven in the packaged app | |
| Docker e2e and sandbox pairing through `access-code` | Yes | API-T7-06 | Proven (running-runs; sandbox-live SBX-02…08) | github-private and SBX-01 blocked by expired vault keys, not T-7 |

## Validation Confidence Scorecard (T-7)

| Category | Post-Repository | Final | Supports | Residual |
| --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | API-T7-01…07 | two suites blocked by vault keys |
| Changed-boundary execution directness | 75% | 96% | built server with real `--host`; real launcher on real Docker; packaged desktop | — |
| Cross-boundary integration realism and mock gap | 70% | 93% | real interfaces (Tailscale, LAN); a real older node; desktop → Docker nodes | Windows uses a fake Docker |
| Environment, configuration, identity, and fixture fidelity | 80% | 91% | released image as the older node; real phone credential; isolated instance | github and OpenAI keys expired |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 96% | 401/403/409; used, expired, malformed, another node; stopped node; older node | — |
| User-surface, browser, desktop-shell | 70% | 93% | packaged app, the real Add node panel and Needs-connecting box | driven over CDP (DOM events) |
| Durable regression coverage quality and relevance | 85% | 90% | SBX-05 corrected; implementation's units and Windows job | the built-server and real-launcher probes are not durable (they need this Mac's interfaces and Docker) |

- Overall post-repository: 79%; **final: 93%** (simple average of seven categories).
- Every critical criterion is proven: `Yes`. No category is below 90%.

## Durable Coverage Changed (T-7)

| Path | Change | Why |
| --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/sandboxes/sandbox-live.e2e.test.ts` | SBX-05: the expected refusal is now `RELAY_PEER_UNAVAILABLE` "is not a paired peer of this node"; header and evidence key updated | Since T-3, a host's Unpair tells the other node (signed `unpaired`). The sandbox therefore drops the host and refuses the call itself before sending it, instead of the host answering 401 (`RELAY_PEER_NOT_ACCEPTED`). AC-003 still holds: 0 relayed lines. Gated live suite, not rerun at T-3. Server typecheck at baseline (972 / 299). |

## Observations (not findings)

- **O-T7-1 (NA-3, not T-7):** a node started on one LAN IP (`--host <LAN IP>`) refuses requests from its own computer (`NODE_NETWORK_REFUSED`) until its local network is allowed. Allowing it needs such a request, so the node can't be set up through its only address (N-19). An unusual configuration; for the Solution Designer.
- **O-T7-2:** `new-container`'s URL block prints "Next step: paste an access code (autobyteus-docker access-code) …" *and then* the code itself. The pointer is redundant right before the code; wording only.
- **Environment (for the founder):** the test vault's `test.github.token` gets 401 from GitHub, and its OpenAI API key is expired (codex "Your API key has expired"). Renew both to run github-private and SBX-01.

## Temporary Methods And Cleanup (T-7)

| Item | Cleanup | Result |
| --- | --- | --- |
| test nodes `autobyteus-server-3` (launcher), `abx661-t7-new/old`, the e2e suites' containers, sandboxes | `docker rm -f -v` and named-volume removal; the suites' own `afterAll` | none left; founder nodes unchanged |
| images `abx661-t7:local`, `abx661-old:local` (a second tag only), `mcr.microsoft.com/powershell` | `docker rmi` | removed; `:beta` unchanged |
| isolated instance `iso-60400-a3db` | `isolated-app stop` | stopped |
| clone `/tmp/661-api/t7/clone`, server package, launcher extracts | removed after the round | removed |

## Latest Authoritative Result (T-7)

- Result: `Pass`, 93%.
- Next recipient: `/code_reviewer` (SBX-05 test fix; probes).
- Residual risks:
  - github-private and SBX-01 need renewed vault keys;
  - the PowerShell launcher on Windows ran against a fake Docker (DEC-661-03 accepted that);
  - O-T7-1;
  - cross-version: an older launcher against a newer node gets "unknown command" (release notes, delivery).

---

# Merge check — origin/personal merged into the branch (c28efc3e4e, 123 commits)

- Trigger: `/implementation_engineer`, asked by the Solution Designer before T-6. Revision `API-REV-006`.
- Merge scope, read from the diff `d45868679b..c28efc3e4e`:
  - Server source in agent collaboration, delegation, run events, runtime switch, context files and avatars changed; `api/rest/index.ts` only adds avatar routes.
  - **No change** in `api/security`, `remote-collaboration` (source), `private-network`, `node-access`, `extensions`, the e2e helpers or the lockfile.
  - `autobyteus-web/package.json` changed only its version.
- Rerun on a fresh clone at c28efc3e4e (frozen install, `prepare:source`, `build`, `test:integration:prepare`; `env -i` with a fresh HOME). Evidence: `evidence/api-e2e-merge-c28efc3e4e/`.

| Check | What it covers | Result | Look For |
| --- | --- | --- | --- |
| T-4 `private-network-two-server.e2e.test.ts`, gated (scripted AGY) | PN-01…PN-08, including cross-node delegation, messages and run view through the relays (the merged collaboration code) | Pass | "Tests  8 passed (8)" |
| the same, ungated | as the whole suite runs it | Pass | "7 passed \| 1 skipped" |
| T-3 `pairing-requests-real-servers.e2e.test.ts` | PRQ-01…PRQ-05 | Pass | "Tests  5 passed (5)" |
| `remote-delegation-two-server.e2e.test.ts`, gated | cross-node delegation (merged delegation code) | Pass | "Tests  61 passed (61)" |
| `usage-limit-switch-peer-run.e2e.test.ts`, gated (`RUN_USAGE_LIMIT_PEER_E2E=1`), ported to grant pairing | ULP-01, ULP-02, independent of implementation's run | Pass | "Tests  2 passed (2)" |
| real-program probe R-01…R-08 (autobyteus-network 417ddfa, testcontrol) | the T-2 program with the merged node | Pass | "Tests  8 passed (8)" |

- Result: **no difference**. The executable coverage of T-3, T-4 and T-2 holds on the merge. Confidence unchanged (93%).

---

# Round 4 — slice T-2, change after review (IR-006: "shared by", the log-upload guard)

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) § Round 4.
- Revision: `API-REV-005`; progress log [api-e2e-test-progress.md](api-e2e-test-progress.md).
- Trigger: `/code_reviewer`, `code-review-report-t2.md` CRR-010 (Targeted Delta, Pass, no findings). Prior: API-REV-004 Pass 93%; its test review CRR-009 Pass.
- **Commit under test: autobyteus-network 417ddfa** (e3192a4 + 417ddfa on top of API/E2E's 4d0d80b; pushed by implementation), in API/E2E's clone `/tmp/661-api/t2r/net`. Node side: built server at 303c81c92b (product unchanged since 1bd18104ff), clone `/tmp/661-api/clone6`.
- Scope: only what IR-006 touches. These two changes:
  - `machines` → `sharedBy` for a machine outside this tailnet's MagicDNS suffix;
  - a build without `ts_omit_logtail` refuses to start.

  Rerun around them: the whole Go suite (with the process tests), the CI run, and the whole-system probe.
- Evidence: `evidence/api-e2e-t2-ir006/`. Probes: `probes/api-e2e-t2-ir006/`. The harness gained `/rename` (testcontrol `UpdateNode`) to give a machine another tailnet's DNS name.
- Deviations: none. One error in my own probe (R-08, run 1) was fixed; it is recorded below.

## Cases

| Case ID | Criteria | Boundary | Command Or Steps | Env | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-T2-11 | repository checks with the change | the program's tests | `go vet ./...`; `gofmt -l .`; `go test ./... -count=1`; `go test -race ./cmd/... ./internal/membership/` | T2-ENV-1 at 417ddfa | Pass | in-session (all `ok`) | every package `ok`: `cmd` 18.7 s, including `TestReleaseBuildHasNoLogUpload`, `TestTheProcessAgainstTheTestNetwork` and `TestABuildWithLogUploadRefusesToStart`; race `ok` | the guard does not affect the tagged process tests |
| API-T2-12 | CI on three OSs | runners | `gh run view 46359491043` | GitHub | Pass | — | windows-2022, macos-15, ubuntu-24.04 and "Build every platform" all ✓ | **closes Round 3's residual**: 4d0d80b's process test has now run on Windows |
| API-T2-13 | FU-661-06 guard | the built binary | `guard-checks.sh` | T2-ENV-1 | Pass | `guard-checks.log` | untagged `--version`, no flags, every flag: "exit=1 stdout=[] … build with -tags ts_omit_logtail"; the state folder was not made; tagged `--version` exit 0 `dev`; tagged no flags exit 2 as before | the guard comes before flag checks and before any file or network action |
| API-T2-14 | `sharedBy` for a shared-in machine | the built binary, separate testcontrol | `node shared-cases.mjs <net>` (S-01…S-07) | T2-ENV-1 (`ONLINE`) | Pass | `shared-run1.log` | "SUMMARY 7/7 pass" | details below |
| API-T2-15 | DC-098 on the node: a shared-in machine is not `mine` | two real servers + the real program | probe R-01…R-08 (`pn-real-program.probe.e2e.test.ts`, R-08 new) | T2-ENV-1 (`ONLINE SAMEUSER`) + T2-ENV-2 | Pass | `real-run2.log` | "Tests  8 passed (8)" | run 1 (`real-run1.log`): R-08 timed out in my own test. Found lists only unpaired nodes, and R-05 had left A and B paired (the programs' log showed `sharedBy` set). Fixed by unpairing first; rerun on a fresh network. |

### API-T2-14 (S-01…S-07, the built binary)

| Case | Key observation |
| --- | --- |
| S-01 | under the own suffix (`abx-e2e-b.tail-scale.ts.net`): no `sharedBy` |
| S-02 | renamed into `other-tailnet.ts.net`: `sharedBy: "user-2@fake-control.example.net"` (the owner's account); `id`, `ip`, `account`, `online` unchanged |
| S-03 | the hand-over is unchanged (`"machine":"TESTCTRL00000001"` at B's node) |
| S-04 | `…eviltail-scale.ts.net` (ends with the suffix text, not the label): shared — the `.` boundary holds |
| S-05 | `ABX-E2E-B.Tail-Scale.TS.NET.`: not shared (letter case ignored) |
| S-06 | back under the own suffix: `sharedBy` gone at the next `machines` |
| S-07 | stdout only JSON lines; both exit 0 |

### R-08 (two real servers)

- Unpaired and Visible, A's Found has B `mine: true`.
- B's machine is renamed into another tailnet. A's Found then gives `{address http://<B ip>:8000, mine: false, machine: {id, name, account: user-123@…, sharedBy: user-123@…}}`.
- The account is the same owner's: `sharedBy` alone makes it not `mine`, which is DC-098's "shared by <account>".
- Renamed back: `mine: true`, `sharedBy: null`.

## Acceptance-Criteria Proof (IR-006)

| Criterion | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| `sharedBy` set for a machine shared into the tailnet (no Tailscale flag; another tailnet's DNS name) | Yes | API-T2-14, `machines_test` (unit, reused) | Proven on testcontrol | the real reading of a shared machine is PoC 2a's (the handoff's evidence from the founder's tailnet) |
| a shared-in machine is not `mine` in Found (DC-098) | Yes | API-T2-15 R-08 | Proven end to end | |
| no suffix → nothing shared | — | `TestSharedInNeedsAnotherTailnetsName` (unit, reused) | Proven (unit) | testcontrol always has a suffix here |
| FU-661-06: an untagged build refuses to start; tagged unchanged | Yes | API-T2-13, `TestABuildWithLogUploadRefusesToStart`, API-T2-11 | Proven | |
| Round 3's cases unaffected | Yes | API-T2-11 (whole suite), R-01…R-07 | Proven | |

## Validation Confidence Scorecard (IR-006 round)

| Category | Final | Supports | Residual |
| --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | API-T2-11…15 | real sharing (PoC 2a) |
| Changed-boundary execution directness | 96% | built binary; real nodes' Found | — |
| Cross-boundary integration realism and mock gap | 91% | separate control, two programs, two nodes | a shared machine is simulated by its DNS name (exactly the mark the code reads) |
| Environment, configuration, identity, and fixture fidelity | 90% | README builds, untagged build, clean node env | testcontrol accounts |
| Failure, edge-case, lifecycle, and recovery evidence | 94% | suffix label boundary, letter case, back-and-forth, guard before any action | MagicDNS-less real tailnet: unit only |
| Durable regression coverage quality and relevance | 92% | implementation's guard and shared-in unit tests, my process tests, Windows CI | the whole-system probe stays a probe (home: T-5) |

- **Final: 93%** (average of six applicable categories; user surface N/A). Every critical criterion proven: `Yes`. No category below 90%.

## Durable Coverage Changed (IR-006 round)

- None by API/E2E. Implementation added `logupload_guard_test.go`, `TestSharedInNeedsAnotherTailnetsName` and a shared-in `machines_test` case (reviewed at CRR-010). API/E2E's 4d0d80b tests ran unchanged and pass.

## Observations (not findings)

- **O-5:** machines whose DNS names are outside the tailnet's suffix but are not shared machines also get `sharedBy`. One possible example is Tailscale's Mullvad exit nodes, named under `mullvad.ts.net` (unverified). They were already in `machines` if they have a 100.x address. Found asks them on :8000 and leaves them out when no node answers, so nothing visible changes. PoC 2a could look whether the founder's tailnet has such peers.
- **O-1 (open, for delivery's doc sync):** the README's "caller's private IPv4" wording.

## Temporary Methods And Cleanup (IR-006 round)

| Item | Cleanup | Result |
| --- | --- | --- |
| testcontrol processes `t2r/tn1…tn3` | stop files | stopped |
| clones `/tmp/661-api/t2r/net`, `/tmp/661-api/clone6` | removed after the round | removed |

## Latest Authoritative Result (IR-006 round)

- Result: `Pass`, 93%.
- Next recipient: `/code_reviewer` (no new test code from API/E2E this round; the probe's R-08 is evidence, not durable).
- Residual risks: real sharing, `Online`, ACLs and Tailscale's service (PoC 2a); O-5; tsnet pin v1.106.1.

---


# Round 3 — slice T-2 (the AutoByteus Network program)

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) § Round 3.
- Revision: `API-REV-004` ([api-e2e-revision-record.md](api-e2e-revision-record.md)); progress log [api-e2e-test-progress.md](api-e2e-test-progress.md).
- Trigger: `/code_reviewer`, `code-review-report-t2.md` CRR-008, Pass, no findings.
- **Commit under test: autobyteus-network 290a655**, in API/E2E's clone `/tmp/661-api/t2/net`.
  - Durable tests added as **4d0d80b**, committed on `codex/autobyteus-661-network-program` in `/Users/normy/autobyteus_org/autobyteus-network`. **Not pushed:** origin is still at 290a655.
- Node side: built server at 0fffb7cabf (product = reviewed T-4 head 1bd18104ff), clone `/tmp/661-api/clone5`.
- Binary under test: `CGO_ENABLED=0 go build -trimpath -tags ts_omit_logtail` (the README command). Go 1.27.4, tsnet v1.106.1.
- Evidence: `evidence/api-e2e-t2/`. Probes: `probes/api-e2e-t2/`.
- Deviations: none. Three of my own probe or test errors were fixed; they are recorded in the case rows.

## Routing Classification

- `Large` / `High`; input route `Reviewed`; output: `/code_reviewer` for test-code review (one new Go test file, one changed test).

## Tested Builds And Environments

| Env ID | Commit | Platform | Build | Settings |
| --- | --- | --- | --- | --- |
| T2-ENV-1 | 290a655 (+ 4d0d80b) | macOS 26 arm64 | README command | testcontrol + DERP + STUN on 127.0.0.1 in a **separate process** (probe `serve_test.go`, `ABN_E2E_SERVE`). Options: `ONLINE` (`AllOnline`), `SAMEUSER` (`AllNodesSameUser`), `AUTHKEY` (`RequireAuthKey`); sign-in by link completed through the admin endpoint. |
| T2-ENV-2 | node 0fffb7cabf | macOS 26 arm64 | frozen install, `prepare:source`, server `build`; Node 22.23.1 | `env -i PATH HOME=<temp> TMPDIR`. Two built servers on 127.0.0.1, each with a signed-catalog extension `provides: private-network` whose server part **starts the real binary** with `ctx.privateNetwork.callerSocketPath` and forwards `status`/`machines`/`relay`. |
| T2-ENV-3 | 290a655 | cross-compile | five release targets | `go version -m`, `go tool nm` |

## Cases

| Case ID | Criteria | Boundary | Command Or Steps | Env | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-T2-R1 | T-2 behavior | unit, program, CI | Reused T2-01…08 | — | Pass (reused) | handoff | CI 46012466184: ubuntu-24.04, macos-15, windows-2022 and the build job all ✓ (checked with `gh run view`) | |
| API-T2-01 | repository checks | the program's tests | `go vet ./...`; `gofmt -l .`; `go test ./... -count=1`; `go test -race ./cmd/... ./internal/...` | T2-ENV-1 | Pass | `go-test-run1.log`, `go-full-run.log`, `go-head-run.log` | "VET-OK", "gofmt: []", every package `ok`, "RACE-EXIT 0"; at 4d0d80b all `ok` | |
| API-T2-02 | DS-2, DS-6/7, role actions, the README's process contract | the built binary ↔ stdin/stdout, relay, caller socket, separate control | `node binary-cases.mjs <net>` (B-01…B-14) | T2-ENV-1 | Pass | `binary-run2.log` | "SUMMARY 55/55 pass" | run 1: 54/55, my B-08c check compared JSON-escaped text; fixed |
| API-T2-03 | `useAuthKey`, secrets, env keys | binary with `TS_AUTHKEY`/`TS_AUTH_KEY` and `--verbose` | `node authkey-cases.mjs <net> <key>` (K-01…K-06) | T2-ENV-1 (`AUTHKEY`) | Pass | `authkey-run1.log` | "SUMMARY 8/8 pass" | |
| API-T2-04 | five platforms, privacy, notices | builds | `go-full.sh` (builds, `go version -m`), `go tool nm`, `tools/notices` | T2-ENV-3 | Pass | `go-full-run.log`, `cmd-test-checks.log` | all five "tagged:1". `logtail.(*Logger).upload`/`uploading` in no tagged build (present in a plain build). Notices: 2395 lines, Tailscale's BSD notice present. | amd64 builds contain the string `log.tailscale.com`: see O-2 |
| API-T2-05 | whole system: DS-2, DS-3, DS-6, NAS-47, NAS-54, AC-003 | node A → A's program relay → tailnet → B's program :8000 → B's caller socket → B's gate, records, Found | `env -i … ABN_NET_DIR ABN_BIN vitest run pn-real-program.probe.e2e.test.ts` (R-01…R-07) | T2-ENV-1 (`ONLINE SAMEUSER`) + T2-ENV-2 | Pass | `real-run2.log` | "Tests  7 passed (7)" | run 1: 6/7; my R-04 expected B's code, but the asker gets `PEER_PAIRING_REFUSED` with B's message (as T-3's PRQ-05 defines); fixed and rerun on a fresh network |
| API-T2-06 | durable process tests | built binary in CI | `go test ./cmd/... ./internal/program/` natively and with `GOARCH=amd64`; `GOOS=windows/linux go vet`; mutations | T2-ENV-1 | Pass | `cmd-test-checks.log` | native and amd64 `--- PASS`. Mutations: env keys taken → FAIL "with a key in the environment: joined, 1 machines registered"; no tag → FAIL "is made with -tags ts_omit_logtail"; tag check bypassed → FAIL "links Tailscale's log uploader". | my first version searched for the host string and would have failed on amd64 (O-2); replaced before commit |

### API-T2-02 (built binary, B-01…B-14)

| Case | Proves | Key observation |
| --- | --- | --- |
| B-01 | flags and exit codes | `--version` → `dev`, exit 0. No flags or a bad port → exit 2, the reason on stderr, stdout empty. An unmakeable state folder → exit 1. |
| B-02 | start | First line `{"event":"ready","result":{"version":"dev"}}`. `notJoined`, no machine; `machines` `[]`. The relay is there from the start (43-character credential). **The only TCP listener is `127.0.0.1:<relay>`** (`lsof`). State folder 0700. |
| B-03 | sign-in by link | The link `http://127.0.0.1:<control>/auth/…` appears in one stdout line only, never on stderr. Joined: `{name, ip 100.64.0.1, id TESTCTRL…, account user-1@…}`. A second sign-in → `ALREADY_JOINED`. `status` and `machines` events sent. `membership.json` 0600. |
| B-04 | `machines` | A's list has B with B's own status id, ip, name and account, `online: true`, no `sharedBy`; A leaves itself out. The ids are the control's StableIDs. |
| B-05 | hand-over (CONNECT) | B's node gets exactly `AUTOBYTEUS-CALLER {"machine":"TESTCTRL00000001","account":"user-1@fake-control.example.net","ip":"100.64.0.1"}\n`, then the request bytes unchanged. That machine is the id B's own `machines` gives for A, and the account agrees. |
| B-06 | absolute form | `GET http://100.64.0.2:8000/rest/remote/info?x=1` through the relay reaches the node as origin-form with the caller line. It carries no `Proxy-Authorization`, no `Proxy-Connection` and no `X-Forwarded-*`; other headers are kept. |
| B-07 | relay rules | Without a credential: 407 with `Proxy-Authenticate: Basic realm="AutoByteus Network"`. Wrong password, other user, Bearer, or absolute form without a credential: 407. With the credential, **403** for every target outside the private network: `127.0.0.1`, `localhost`, 192.168/10/172.16, 8.8.8.8, `example.com`, the MagicDNS short and full names, 100.128.0.1, 100.63.255.255, `::1`, `fd7a:115c:a1e1::1`, `::ffff:127.0.0.1`, `0.0.0.0`; the same in absolute form. **A loopback sink got 0 requests.** CONNECT to B's `fd7a:115c:a1e0:…` is handed over. A port nothing listens on → 502. |
| B-08 | no node behind the caller socket | The tunnel opens (200) and closes with no bytes; B logs "the node's caller socket could not be reached". The node comes back → handed over again with no restart. |
| B-09 | protocol | Not JSON → `BAD_REQUEST`, the program keeps running. `UNKNOWN_ACTION`. `useAuthKey` with no input or `""` → `AUTH_KEY_INVALID`. `version`. 20 concurrent requests all answered. |
| B-10 | restart | Stdin closed → exit 0. stdout carried only JSON lines. A restart rejoins by itself with the same machine id and a **new credential**; the old credential gets 407; the hand-over works again. |
| B-11 | signals | SIGTERM → exit 0; SIGINT → exit 0. |
| B-12 | expiry | The control expires every node → `expired` ("This machine's sign-in has expired. Sign in again."). |
| B-13 | leave | `notJoined`; `machines` `[]`; a new sign-in link; a restart after leaving stays `notJoined`. |
| B-14 | stop | Both stop with exit 0; only JSON lines on stdout. |

### API-T2-03 (auth key, K-01…K-06)

- K-01: started with `TS_AUTHKEY` and `TS_AUTH_KEY` set to the network's valid key. After 10 s it is still `notJoined`, and the control registered no machine.
- K-02: "not a key" → `AUTH_KEY_INVALID`.
- K-03: a refused key → `AUTH_KEY_REFUSED` in 1.7 s; a `status` asked meanwhile was answered in 195 ms.
- K-04: the key → the reply is the status, `joined`.
- K-05: the key again → `ALREADY_JOINED`.
- K-06: neither key (valid or refused) appears in stdout or in the 51 KB `--verbose` stderr log.

### API-T2-05 (two real servers + the real program, R-01…R-07)

| Case | Proves | Key assertions |
| --- | --- | --- |
| R-01 | extension → program | Each extension started the binary with `ctx.privateNetwork` = `{callerSocketPath: <data>/private-network/caller.sock, nodePort}`. `GET /rest/private-network/relay` gives the program's live relay (credential of 43 URL-safe characters); that relay answers 407 without the credential. Found state `joined`. |
| R-02 | AC-003, contract §2/§4 over the real program | Not visible: `info` through A's real relay to `B:8000` gets Fastify's exact 404. Visible: `{nodeId, name}`, and the TCP port still 404. A finds B: `address http://<B ip>:8000`, `mine: true`, `machine {id: <B StableID>, name: abx-node-b, account, sharedBy: null}`. B finds A. X (no node) is left out. Visible off → gone, 404. |
| R-03 | DS-3 one click | A grant for A's node and A's **real** machine id. Paired: both records keep the other's real machine id, private address and account (the hand-over's). Availability both ways true, with no reason. |
| R-04 | grant machine binding with the real caller line | A grant made for machine X, presented by A (the program names machine A) → the asker gets `PEER_PAIRING_REFUSED` "This pairing grant is not valid here. Pair again."; B keeps no record |
| R-05 | contract §3 case 2 | Pair → B's pending request shows A's real machine, private address and account → Accept; both records; availability both ways |
| R-06 | NAS-47 with real identity | A's key through program X's relay (the hand-over names X) → 401 `NODE_CREDENTIAL_INVALID`; through A's relay → 200; on B's TCP port → 401 |
| R-07 | lifecycle | Extension Off → the program stops (its relay port refuses connections) → `PEER_UNREACHABLE`. On → the program starts again, rejoins by itself, with a new credential; reachable both ways again. |

## Acceptance-Criteria Proof (T-2)

| Criterion | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| DS-2: every connection on `<ip>:8000` reaches the node with the caller the network proved | Yes | B-05, B-07f, B-08, R-02…R-06 | Proven on testcontrol | real tailnet: PoC 2a; unknown caller: unit |
| Machine identity agrees across hand-over, `machines`, `status` (the node's records) | Yes | B-04, B-05b, R-03, R-05 | Proven (normal machines) | shared-in machines: PoC check 3 |
| DS-6/DS-7: 127.0.0.1 only; per-start credential; 407 challenge; private literals only; CONNECT and absolute form | Yes | B-02e, B-06, B-07, B-10d/e, R-01 | Proven | |
| Role actions and states: status, machines, relay, signIn, useAuthKey, leave | Yes | B-02…B-04, B-12, B-13, K-01…K-05 | Proven (testcontrol) | `waitingApproval` reused from program_test; `unreachable` not exercised (C-04) |
| Secrets never logged or echoed (sign-in link, auth key) | Yes | B-03b/c, K-06, durable cmd test | Proven | |
| No log upload (`ts_omit_logtail`) | Yes | API-T2-04, durable `TestReleaseBuildHasNoLogUpload` | Proven for the README/CI/release builds | a plain `go build` links the uploader (C-02 recommendation stands) |
| Process contract (exit codes, stdin closed, signals, stdout JSON only, env keys cleared) | Yes | B-01, B-09…B-14, K-01, durable cmd tests | Proven | |
| AR-005: five platforms | Yes | API-T2-04, API-T2-R1 (CI windows pipes) | Proven (build; Windows run in CI) | |
| T-4 node with the real program (reviewer's request) | Yes | API-T2-05 | Proven on testcontrol | |

## Validation Confidence Scorecard (T-2)

| Category | Post-Repository | Final | Supports | Residual |
| --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | API-T2-01…06 | real Tailscale (PoC) |
| Changed-boundary execution directness | 80% | 96% | the built binary as a process; the real program inside real nodes | — |
| Cross-boundary integration realism and mock gap | 70% | 91% | four processes (control, two programs, two nodes, X) over real DERP/STUN on loopback | testcontrol, not Tailscale's service |
| Environment, configuration, identity, and fixture fidelity | 80% | 90% | README build; clean env for nodes; real StableIDs and logins | testcontrol accounts; no shared machines |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | 407/403 matrix, no node, closed port, restart, signals, expiry, leave, extension Off/On | `unreachable` not exercised |
| User-surface, browser, desktop-shell | N/A | N/A | no T-2 UI (T-6 uses the relay) | — |
| Durable regression coverage quality and relevance | 85% | 92% | process tests with mutation proof; `online` asserted | the whole-system probe is not durable (home: T-5) |

- Overall post-repository: 81%; **final: 93%** (simple average of the six applicable categories). Every critical criterion is proven at the program's boundary: `Yes`. No category is below 90%.

## Broader Validation Decision (T-2)

- `Required` (executed): `Worker or Distributed` (separate control process, multiple programs and nodes), `Lifecycle` (process start/stop/restart; extension Off/On), `Security boundary` (relay credential and target rule, loopback sink).

## Durable Coverage Changed (T-2)

| Path (autobyteus-network) | Change | Cases |
| --- | --- | --- |
| `cmd/autobyteus-network/main_test.go` | Added: `TestFlagsAndExitCodes`, `TestReleaseBuildHasNoLogUpload`, `TestTheProcessAgainstTheTestNetwork` | API-T2-06 |
| `internal/program/program_test.go` | `AllOnline`; the peer must be `online` | API-T2-06 |

Commit 4d0d80b, local only; CI runs it on Windows at the next push.

## Dependencies Mocked Or Emulated (T-2)

| Dependency | Method | Limitation |
| --- | --- | --- |
| Tailscale coordination, DERP, STUN | Tailscale's own `testcontrol` + `RunDERPAndSTUN` on 127.0.0.1, in a separate process | no real sign-in page, ACLs, shared machines, internet paths: PoC 2a |
| The extension's server part (T-5) | a minimal server part in the probe that starts the binary and forwards three actions | T-5's real part (states, events, sign-in UI) not built yet |

## Observations (not findings)

- **O-1, README wording.** The README says the caller line carries "the caller's private IPv4". A connection made to a machine's `fd7a:115c:a1e0::/48` address carries the caller's IPv6 instead (B-07f: `"ip":"fd7a:115c:a1e0:ab12:4843:cd96:6240:1"`).
  - The node only checks that `ip` is text of 64 characters or fewer (`private-network-listener.ts:35`), so nothing breaks.
  - The README could say "private address", or the program could always name the IPv4.
  - For implementation or the Solution Designer.
- **O-2, auditing the binary.** The tagged **amd64** builds contain the string `log.tailscale.com` and the arm64 builds do not.
  - The string comes from `net/tlsdial/tlsdial.go:118` (`dialedHost == "log.tailscale.com" && hostinfo.IsNATLabGuestVM()`), a host comparison, not an upload.
  - The uploader is not linked in any tagged build.
  - Anyone checking the privacy claim with `strings` would get a false alarm; the durable test checks symbols instead.
- **O-3, testing T-5 with testcontrol.** testcontrol reports no `Online` unless `AllOnline` is set, and FoundNodes skips offline machines, so Found stays empty. Set `AllOnline`.
- **O-4.** CONNECT to a private address on a port nothing listens on → 502 (the tunnel is refused before it opens).

## Temporary Methods And Cleanup (T-2)

| Item | Cleanup | Result |
| --- | --- | --- |
| testcontrol processes (`tn1`…`tn4`) | stop files | stopped |
| programs, stand-in nodes, nodes, catalog | the probes' own cleanup / `afterAll` | stopped, temp roots removed |
| `internal/e2enet/serve_test.go` (probe harness) | never committed to the program's repository; copied to `probes/api-e2e-t2/` | — |
| clones `/tmp/661-api/t2`, `/tmp/661-api/clone5` | remove after the round | removed at the end of the round |

## Latest Authoritative Result (T-2)

- Result: `Pass`, 93%.
- Next recipient: `/code_reviewer` (test-code review of 4d0d80b).
- Residual risks: real Tailscale (PoC 2a, T-1); shared-in machine account agreement (PoC check 3); the new cmd test's Windows run (next CI); C-02 for plain local builds; tsnet pin v1.106.1 (an update needs these tests and the PoC again).

---


# Round 2 — slice T-4 (private-network identity, discovery, relay route)

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) § Round 2.
- Revision: `API-REV-002` ([api-e2e-revision-record.md](api-e2e-revision-record.md)); progress log [api-e2e-test-progress.md](api-e2e-test-progress.md).
- Trigger: `/code_reviewer`, `code-review-report-t4.md` CRR-005 Pass. Prior round: API-REV-001 (T-3), Pass; its test review (CRR-003) Pass, label note fixed in d68bd559e1.
- Test review CRR-006 (Fail, T4-TR-001, Local Fix): PN-03 turned on "Visible on my local network" on a real server, so it announced the production type on the real LAN in an ungated test. Fixed (option a: the block removed, the refusal check kept); file rerun gated 8/8, ungated 7 + 1 skipped; typecheck PASS. Revision `API-REV-003`.
- **Commit under test: 1bd18104ff** (reviewed T-4 head), in API/E2E's own clone `/tmp/661-api/clone4`.
- Deviations: none. My own test's setup errors were fixed and are recorded in the case rows.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/evidence/api-e2e-t4/`.

## Routing Classification

- `Large` / `High`; input route `Reviewed`; output: `/code_reviewer` for proportional test-code review (one new e2e file, one helper member).

## Tested Builds And Environments

| Env ID | Commit | Platform | Build | Settings |
| --- | --- | --- | --- | --- |
| T4-ENV-1 | 1bd18104ff | macOS 26 arm64 | clone, frozen install, `prepare:source`, server `build`, `test:integration:prepare`; Node 22.23.1 | `env -i PATH HOME=<temp> TMPDIR`; two built servers on 127.0.0.1, each with its own data root; a catalog the test signs and serves; stand-in relays per node |
| T4-ENV-2 | 1bd18104ff | GitHub runners | `release-desktop.yml` build-only | five desktop targets |
| T4-ENV-3 | 1bd18104ff | fresh clone | frozen install, `build:electron:mac -- --arm64` | release env of TESTING.md |

## Cases

| Case ID | Criteria | Boundary | Command Or Steps | Env | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-T4-R1 | T-4 behavior | units, typechecks, Windows pipe, gated mDNS, two-server | Reused IMP-T4-01…10 | — | Pass (reused) | handoff Checks Run | IMP-T4-05 "Run 45976524880 at a40c8b4766: 7/7"; IMP-T4-07 "61/61"; IMP-T4-10 whole unit 9227 tests (1 pre-existing sandbox expiry failure, FU-661-04) | unit reused: 9aa7ee17ff and 1bd18104ff after IMP-T4-10 are test type/indent only |
| API-T4-01 | NAS-47, NAS-54, AC-003, REQ-003/004/005, contract §1 `provides`, §2 `info`, §3 (both cases) over the private network, §4, DS-3, DS-6 | two real servers, real caller sockets, gate, role, Found, connector, every sender | `env -i … [RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=…/agy-failure-cli.mjs] pnpm -C autobyteus-server-ts exec vitest run tests/e2e/private-network/private-network-two-server.e2e.test.ts --no-watch` | T4-ENV-1 | Pass | `API-T4-01-private-network-two-server.log` | gated "Tests  8 passed (8)"; ungated "7 passed \| 1 skipped"; server typecheck "[typecheck] PASS" at baseline | see the case list below; runs 1–2 failed in my test only (stand-in folder; Phone Access off; tunnel reuse) |
| API-T4-02 | REQ-018, AC-013 (this computer) | real multicast DNS | `env -i … RUN_LOCAL_NETWORK_MDNS=1 … local-network-mdns.integration.test.ts` | T4-ENV-1 | Pass | `API-T4-02-local-mdns.log` | "✓ AC-013 announced: found with its name, node ID and address; switched off: gone" | two computers: PoC 2a |
| API-T4-03 | gate, admission (TESTING) | every server E2E route | `env -i … pnpm test:e2e` | T4-ENV-1 | Pass | `API-T4-03-server-e2e.log` | "Test Files  130 passed \| 176 skipped (306)", "Tests  587 passed" | includes both new e2e files |
| API-T4-04 | owners' inputs | server integration | `pnpm -C autobyteus-server-ts test:integration` | T4-ENV-1 | Pass | `API-T4-04-server-integration.log` | "Test Files  93 passed", "Tests  534 passed" | |
| API-T4-05 | build inputs | fresh-start build | fresh clone at 1bd18104ff, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64`, verify steps | T4-ENV-3 | Pass | `API-T4-05-fresh-start-build.log` | "Lockfile is up to date, resolution step is skipped"; "[typecheck] PASS"; "build exit 0"; "prisma verify: PASS"; "terminal runtime verify: PASS" | |
| API-T4-09 | new dependencies in every desktop package | release runners | `pnpm release:test --ref codex/autobyteus-661-private-network` (run 45990822513) | T4-ENV-2 | Pass | `API-T4-09-build-only-release.log` | "conclusion success"; macOS ARM64, macOS Intel x64, Windows x64, Linux x64, Linux ARM64: success | nothing pushed by API/E2E |

API-T4-01 cases (three real processes: two nodes and the test; the stand-in role and relays as described in the file header):

| Case | What it proves | Key assertions |
| --- | --- | --- |
| PN-01 | `provides` and `ctx.privateNetwork` in a real node; one provider per role | each provider's `ctx.privateNetwork` = `{callerSocketPath: <data>/private-network/caller.sock, nodePort}`, the socket exists; a second provider installs `enabled: false`; On → `EXTENSION_ROLE_TAKEN`; the first stays On |
| PN-02 | NAS-54 on a running node | owner 200 `{port, credential}` of its relay, `cache-control` has `no-store`; a phone credential (Phone Access on, pairing session, exchange) 403; an unknown credential 401; the extension's `relay` failing → 502; provider Off → 409 `PRIVATE_NETWORK_NOT_SET_UP` |
| PN-03 | AC-003, REQ-005, contract §2/§4 | not visible: `info` over the private network = `{"message":"Route POST:/rest/remote/info not found","error":"Not Found","statusCode":404}` and Found empty; Visible on: A finds B `mine: true` with its machine, B finds A `mine: false` (account bob@…); the machine without AutoByteus asked and left out, the offline one not asked, never itself; visible on the private network only: the TCP port answers 404; local visibility refused `LOCAL_NETWORK_NOT_ALLOWED` (the local switch is never turned on: T4-TR-001, it would announce `_autobyteus._tcp` on the real LAN; info's local answer: `node-info.test.ts`); off → gone at the next look, info 404 again |
| PN-04 | contract §3 case 1, DS-3, DS-6 | grant for A's node and machine; both records keep machine, private address, account; B probes A back through B's relay; after closing tunnels, A's and B's signed availability/offers each open a tunnel through their own relay; no relay credential refused |
| PN-05 | NAS-47 | A's own key via another machine's relay → 401 `NODE_CREDENTIAL_INVALID`; the same request via A's relay → 200; on B's TCP port (no caller) → 401 |
| PN-06 | DS-6 "never direct" | relay failing or provider Off: `{available:false, refusalCode:"PEER_UNREACHABLE", unreachableReason:null}` and no CONNECT made |
| PN-07 | contract §3 case 2 | Unpair removes B's record through the relay (signed `unpaired`); Pair → B's pending shows A's private address, `machine-a` and the account; Accept → both `teammate` with machines; signed both ways |
| PN-08 (gated) | DS-6 every sender | `delegate_task` A→B (packet on B; A's relay opened a tunnel), `send_message_to` B→A (B's relay), A's `/ws/peer-run` view of B's run (snapshot; A's relay); each step after closing the tunnels |

## Acceptance-Criteria Proof (T-4)

| Criterion | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| REQ-003 / AC-002 (node part): only handed-over connections carry a caller; a request without it is not a private-network caller | Yes | PN-03, PN-05 (TCP vs caller socket), API-T4-R1 (listener, Windows pipe) | Proven (node part) | the program's listener and real tailnet: PoC 2a |
| REQ-004 / AC-003: Found; Visible off removes it | Yes | PN-03 | Proven (with the stand-in machine list) | real machine list and who-is: PoC 2a |
| REQ-005: Visible off by default, no discovery answer | Yes | PN-03 | Proven | |
| NAS-47 (contract §5 machine rule) | Yes | PN-05 | Proven | |
| NAS-54 (relay route) | Yes | PN-02 | Proven | |
| DS-3 pairing over the private network (both cases) | Yes | PN-04, PN-07 | Proven | |
| DS-6 every sender through the relay, never direct | Yes | PN-04, PN-06, PN-08 | Proven | |
| Stage 1 contract `provides`, `ctx.privateNetwork`, one provider per role | Yes | PN-01 | Proven | |
| REQ-018 / AC-013 | Yes | API-T4-02 (this computer) | Proven here; two computers: PoC 2a | |
| AC-001, AC-009, AC-010, AC-012 | — | — | Not in T-4 | T-1/T-2/T-5/T-6 |

## Validation Confidence Scorecard (T-4)

| Category | Post-Repository | Final | Supports | Residual |
| --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | API-T4-01…05, 09 | real program (PoC) |
| Changed-boundary execution directness | 80% | 95% | real nodes, sockets, gate, extension manager, connector | the program's side is a stand-in by necessity |
| Cross-boundary integration realism and mock gap | 75% | 95% | three processes; every sender across them | no real tailnet |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | real catalog install, real credentials (owner, phone), Phone Access, local-network allow | — |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 96% | 401/403/409/502, role taken, never-direct, Unpair through the relay | — |
| User-surface, browser, desktop-shell | N/A | N/A | no T-4 UI (T-6) | — |
| Durable regression coverage quality and relevance | 80% | 95% | new e2e in the whole suite (ungated cases run there) | PN-08 gated on the scripted runtime |

- Overall post-repository: 82%; final: 95% (simple average of six applicable categories). Every critical criterion proven at the node's boundary: `Yes`. No category below 90%.

## Broader Validation Decision (T-4)

- `Required` (executed): `Worker or Distributed` (two servers with stand-in network relays and caller sockets), `Lifecycle` (extension install/On/Off/remove).

## Durable Coverage Changed (T-4)

| Path | Change | Cases |
| --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts` | Added | API-T4-01 (also inside API-T4-03) |
| `autobyteus-server-ts/tests/helpers/fake-network-relay.ts` | Updated (`closeTunnels()`) | API-T4-01 |

## Dependencies Mocked Or Emulated (T-4)

| Dependency | Method | Limitation |
| --- | --- | --- |
| AutoByteus Network program (role answers) | an installed `provides: private-network` extension whose actions read a test-written file | the program's states, sign-in, real machine list: PoC 2a |
| The program's inbound listener and outbound relay | `fake-network-relay.ts`: CONNECT relay writing the caller line into the other node's caller socket | real tailnet transport: PoC 2a |

## Observations (not findings)

- Without a relay the Nodes API answers `PEER_UNREACHABLE` with `unreachableReason: null`; the connector's reason ("this node's Private Network is not on") reaches agents' tool answers, not the window. T-6's Manage Nodes may need a reason value to word "Private Network is off" for a paired node (for the Solution Designer / T-6).
- A wrong machine with the right key, and a private-network record's key on the TCP port, both get the generic 401 `NODE_CREDENTIAL_INVALID` (no hint to a caller), as NA-9 refusals are.

## Temporary Methods And Cleanup (T-4)

| Item | Cleanup | Result |
| --- | --- | --- |
| nodes, relays, catalog server, temp roots | the test's own `afterAll` | removed |
| clone `/tmp/661-api/clone4`, fresh clone | `rm -rf` after the round | removed |

## Latest Authoritative Result (T-4)

- Result: `Pass`
- Next recipient: `/code_reviewer`.

---

# Round 1 — slice T-3 (kept as recorded)


## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: round 1 (T-3), code review CRR-002 Pass.
- Prior round reviewed: none.
- Deviations from the plan: none in scope. Setup issues of my own, fixed and recorded per case (a probe path through the `/tmp` symlink; `test:integration:prepare` missing in my clone before the full E2E run; no `.nuxt` before the demo spec).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/evidence/api-e2e/`; temporary probes: `…/probes/api-e2e/`.

**Commit under test: b59628b4bf** (the reviewed T-3 commits 78d8aca27a, f31a8818e6, b59628b4bf **and 7f723d717b**, T-4 part 1, which is not code-reviewed: every case below ran that code too). All runs used API/E2E's own clone (`/tmp/661-api/clone`), never the shared worktree, whose uncommitted T-4 work is not part of any run.

## Routing Classification

- Task size: `Large`; architectural risk: `High`. Input route: `Reviewed`. Successful-output route: `Code Review` (proportional test-code review), then the next slice or delivery as the team decides.
- Proportional test-code review decision: `Required` (one new durable e2e file).

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | b59628b4bf | macOS 26 arm64 (10 cores, 64 GB) | Node 22.23.1; clone with frozen install, `prepare:source`, server `build`, later `test:integration:prepare` | `env -i PATH HOME=<fresh temp> TMPDIR`; load average 40–70 from other agents |
| ENV-2 | b59628b4bf | Docker 29.0.1, linux/arm64 | this commit's server package (`docker buildx … --target server-package`, version 1.5.15-beta.2) mounted read-only over the image `autobyteus/autobyteus-server:beta` | containers started as the public launcher does (`AUTOBYTEUS_SERVER_HOST=http://localhost:<port>`, `-p 127.0.0.1:<port>:8000`); owner credentials by setup code + exchange, kept in memory or a 0600 file deleted after |
| ENV-3 | released 1.5.14-beta.7 | Docker linux/arm64 | the local image `autobyteus/autobyteus-server:beta` (8c29c938dec1), not pulled or retagged | test-owned named volumes, removed after |
| ENV-4 | b59628b4bf | macOS arm64 | "desk": this commit's built server on 127.0.0.1 with a launch owner credential, as the desktop starts its own node | stands for the desktop's embedded node (same server; the window's calls replayed exactly) |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R1 | T-3 behavior | typechecks, unit, web specs, selected e2e, two-server e2e | Reused IMP-01…IMP-07 | — | Pass (reused) | handoff Checks Run | IMP-07 "61/61" two-server at b59628b4bf | Whole unit and integration rerun as API-06 (owners' inputs changed after IMP-03) |
| API-01 | AC-005, AC-007, NAS-49…51 | Pair → Accept / Reject / Cancel, three real servers over HTTP | `env -i PATH HOME=<temp> TMPDIR pnpm -C autobyteus-server-ts exec vitest run tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts --no-watch` (PRQ-01…03) | ENV-1 | Pass | `API-01-02-pairing-requests-real-servers.log`; also inside `API-05-server-e2e.log` | "✓ PRQ-01 …", "✓ PRQ-02 …", "✓ PRQ-03 …"; run 2 "Tests  5 passed (5)" | PRQ-01: waiting on both sides, nothing stored before Accept; both `teammate`, each holds the other's actual node key (read from the other's `node-key.pem`); signed requests both ways. PRQ-02: "declined", nothing stored. PRQ-03: Accept after Cancel → `PEER_PAIRING_REFUSED` "This node did not ask to pair, or withdrew it.", the accepting node's record removed again |
| API-02 | NAS-53, CR-001 | key rule over HTTP | same file (PRQ-04, PRQ-05) | ENV-1 | Pass | same | raw `POST /rest/remote/pair` naming paired alpha with another key → `{"status":409,"code":"PEER_KEY_CONFLICT"}` without and with a grant; the grant presented by gamma → `{"status":403,"code":"PAIRING_GRANT_INVALID"}` (and through gamma's Pair: `PEER_PAIRING_REFUSED` with that message); alpha (same key) pairs again with the grant once, a second use refused | Run 1 failed on my expectation only: Pair again keeps the row's existing name ("alpha-here"), as the handoff states ("Pair again replaces a row in place and keeps its name"); the grant's `nameForAsker` names only a new row |
| API-03 | AC-011, REQ-012, D-3, D-4 | migration on data a released build wrote; Pair again | released 1.5.14-beta.7 nodes a, b, c paired by invite text with the switch on (released GraphQL); containers removed, volumes kept; this commit's package on the same volumes and ports; one click Pair again from a's window; restart | ENV-2, ENV-3 | Pass | `API-03-released-data-migration.log`; scripts `probes/api-e2e/released-upgrade/` | released rows `{nodeId,name,baseUrl,addedAt,peerSecret}` → `{nodeId,name,address,addedAt}`; `.env` `ENABLE_REMOTE_COLLABORATION=true` (last line, no final newline) removed, other lines byte-identical ("after = released other lines + one final newline: true" ×3); modes 600/644 kept; ledger `20261127_peers_to_node_keys|…|SUCCEEDED|1|…|Scanned 2; migrated 2…` on each node; every row `paired:false relation:null` ("Pair again"); Pair again a+b, a+c `paired`, names kept, `relation own`, signed availability and offers true both ways; second start: file hashes unchanged, ledger still one row, attempts 1 | Released shapes with `role` are not producible by 1.5.14-beta.7 (predates sandboxes): the migration tests' fixtures cover them. The old shared secrets never appear (redacted, length kept) |
| API-04 | AC-004, CR-002, decision (b) | one click with Docker nodes | `node probes/api-e2e/docker-one-click-probe.mjs --server=<clone>/autobyteus-server-ts --package=<pkg> --image=autobyteus/autobyteus-server:beta --out=…` | ENV-2, ENV-4 | Pass | `API-04-docker-one-click/evidence.json`, `node-*.log` | D-1: desk keeps x at `http://127.0.0.1:<x>`, x keeps desk at `http://host.docker.internal:<desk>`; signed availability/offers both ways; Unpair removes both. D-2a-control: window's address alone → `PEER_UNREACHABLE`, nothing stored. D-2a: x keeps desk at `host.docker.internal:<desk>` (one of desk's own `addresses`). D-2b: x keeps y and y keeps x at `host.docker.internal:<port>` | Runs 1–2 failed in the probe only: the server path went through the `/tmp` symlink, so `app.js`'s main-module check did not match and it exited 0 (fixed with `realpath`) |
| API-05 | gate, credentials (TESTING) | every server E2E route | `env -i PATH HOME=<fresh temp> TMPDIR pnpm test:e2e` | ENV-1 | Pass | `API-05-server-e2e.log` | full run "Tests  568 passed \| 840 skipped", 126 files passed; 3 suites failed in setup "Brief Studio importable package missing … test:integration:prepare"; after that step the three files "Tests  12 passed (12)" | the setup step was mine (TESTING names it); no test failed |
| API-06 | owners' inputs | server unit + integration | `pnpm -C autobyteus-server-ts test:unit`; `test:integration` | ENV-1 | Pass | `API-06-server-unit-integration.log` | unit "Test Files  1101 passed \| 5 skipped", "Tests  9199 passed"; integration "Test Files  93 passed \| 21 skipped", "Tests  534 passed" | |
| API-07 | GraphQL operations | demo coverage + iOS demo build | `mobileBuildChecks.spec.ts`; `autobyteus-ios/scripts/prepare-demo-web.sh --build`; `build:mobile-web` | ENV-1 | Pass | `API-07-ios-demo.log` | "The demo answers all 259 compiled operations"; spec "Tests  8 passed (8)"; "The /mobile build holds no demo code." | spec run 1 collected nothing before the clone had `.nuxt` |
| API-08 | build input (`generated/graphql.ts`) | fresh-start build | fresh `git clone --no-local`, checkout b59628b4bf, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64` with the release env, the workflow's two verify steps | fresh clone | Pass | `API-08-fresh-start-build.log` | "Lockfile is up to date, resolution step is skipped"; "[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)", "[typecheck] PASS"; "Build completed"; "build exit 0"; "prisma verify: PASS"; "[terminal-runtime] ok: node-pty spawn probe", "terminal runtime verify: PASS" | signing, notarization and other OS builds need the runners; no build step or gate changed, so no build-only release run (RELEASE.md) |

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| AC-004 (own nodes, one click; REQ-006) | Yes | API-04, API-03 (Pair again), API-R1 (two-server RC-03) | Proven | incl. CR-002 (a), (b) and decision (b) |
| AC-005 (Pair → Accept / Reject / Cancel) | Yes | API-01 | Proven | |
| AC-006 (signed requests and refusals; REQ-007) | Yes | API-R1 (unit, two-server RC-20, node-access-model e2e), API-01/03/04 (signed requests work after each pair), API-05 | Proven | the private-network machine rule has no producer before T-4 |
| AC-007 (pair by plain address) | Yes | API-01 (PRQ-01 by plain address) | Proven | |
| AC-008 (Unpair both sides) | Yes | API-R1 (two-server RC-19), API-04 D-1 | Proven | |
| AC-011 (after the update: Pair again, switch deleted) | Yes | API-03 | Proven | on data the released build wrote |
| NAS-53 (CR-001) | Yes | API-02 | Proven | over HTTP, with and without a grant |
| AC-001…003, 009, 010, 012, 013 | — | — | Not in T-3 | T-1/T-2/T-4/T-5/T-6 |

## Validation Confidence Scorecard (Mandatory)

| Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 96% | every T-3 criterion above | — | — |
| Changed-boundary execution directness | 85% | 96% | real servers over HTTP, real containers, a real released build's data | the window's calls replayed (UI is T-6) | T-6 probes |
| Cross-boundary integration realism and mock gap | 80% | 95% | three servers; Docker networking (container loopback, host alias); released → new upgrade | — | — |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | launcher-shaped containers; setup-code credentials; released data not hand-written | desk stands for the packaged desktop's embedded node | a packaged desktop run (T-6) |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 96% | Reject, Cancel, key conflict, grant misuse, address control, second start | — | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | no T-3 UI (removals and API plumbing; T-6 owns the UI) | — | — |
| Durable regression coverage quality and relevance | 85% | 95% | new e2e file; whole suites green | Docker scenarios stay temporary probes | — |

- Overall post-repository: 84%; final: 95% (simple average of six applicable categories: 96, 96, 95, 95, 96, 95).
- Every critical criterion directly proven: `Yes`. Any category below 90%: `No`. Target met: `Yes`.
- Residual risks: 7f723d717b (T-4 part 1) ran unreviewed in every case; the T-6 UI and its probes are not covered here (FU-661-02).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed): `Live API` (three real servers), `Worker or Distributed` (Docker nodes), `Lifecycle` (released upgrade, restart).
- Gap addressed: pairing across processes and networks, and the migration on real released data, which repository tests reached only in-process or on synthesized files.
- Browser validation: not needed for T-3 (no UI of its own; T-6).

## Persisted-Data Transition Checks

- Decision: `Migration Required` (`20261127_peers_to_node_keys`).
- Representative data: written by the released build 1.5.14-beta.7 (three nodes, three rows, switch on).
- Approved transition followed: `Yes`. Version-specific branch or fallback in runtime: `No` (rows without a key read as "Pair again" only).
- Residual: shapes with `role` (since 581) are covered by synthesized fixtures only.

## Compatibility / Legacy Scope Check

- Backward compatibility in scope: `No`; observed: `No` (old rows are converted, not read; no HMAC path; switch line removed).

## Durable Coverage Changed In The Codebase

| Path / Test | Change | Case IDs |
| --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts` | Added | API-01, API-02 (also run in API-05) |

- Attached for proportional test-code review: `Yes`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Limitation |
| --- | --- | --- | --- |
| The desktop window (connector) | its exact GraphQL calls replayed (`createPairingGrant`, then `pairWithNode(address = window's address, addresses, grant, nodeId)`), as the shared e2e helper `pairNodes` does | the Manage Nodes UI is T-6 | the UI wording and states are not covered |
| The desktop's embedded node | a built server on 127.0.0.1 with a launch credential | same server code, started the same way | not the Electron-bundled Node |

## Temporary Methods And Cleanup

| Item | Owned | Cleanup | Result |
| --- | --- | --- | --- |
| containers `661-api-rel-*`, `661-api-new-*`, `autobyteus-661-api-*` and volumes `661-api-rel-*-data` | Yes | `docker rm -f -v`, `docker volume rm` | removed (`docker ps -a` / `volume ls` show none) |
| owner credentials file, ledger DB copies | Yes | deleted | deleted |
| desk node and temp roots | Yes | stopped, removed | removed |
| clone `/tmp/661-api/clone`, server package `/tmp/661-api/pkg`, fresh clone `/tmp/661-api/fresh` | Yes | `rm -rf` after the round | removed |

## Latest Authoritative Result

- Result: `Pass`
- Next recipient: `/code_reviewer` (Large/High: proportional test-code review of the new e2e file).
- Notes: observations, not findings — (1) Pair by request takes about 5 s: the receiver waits for every address probe (≤ 5 s each) even after an earlier one answered (code review noted it for T-6 UX). (2) A node offers every non-loopback interface address it has, including its public IPv6 and Tailscale addresses, even when it listens on 127.0.0.1 only; they reach the other node in `pair` (by design, contract §2).
