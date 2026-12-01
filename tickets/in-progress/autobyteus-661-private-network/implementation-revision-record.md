# Implementation Revision Record — autobyteus-661 Stage 2: Private Network

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, design-review-report.md, ARCH-REV-004 Pass; build slice T-3 | N/A | `Initial Baseline` | SR-001 (+ the T-3 address decision (b), 2026-11-27), ARCH-REV-004 | Implemented; reviewed in CRR-001 |
| IR-002 | Code reviewer, code-review-report.md, CRR-001 (CR-001 Requirement Gap, CR-002 Design Impact), resolved by the Solution Designer | CR-001, CR-002 | `Requirement Gap` / `Design Impact` (decided upstream; implemented here) | CRR-001; contract §1 key rule, §3 case 1 (APP 32/32) | Implemented; back to code review (targeted round 2) |
| IR-006 | Solution Designer, PoC 2a ("shared by", option a) + FU-661-06 | N/A | `Design Impact` decided upstream (shared-in mark) / follow-up | IR-005 | Implemented in autobyteus-network e3192a4 + 417ddfa; to code review (that change only) |
| IR-005 | Solution Designer's next-slices direction (2026-11-27): T-2 now | N/A | `Initial Baseline` (build slice T-2) | design Ownership Map, DS-2, DS-6/7, AR-005 | Implemented (autobyteus-network 290a655); to code review |
| IR-004 | Code reviewer, code-review-report-t4.md, CRR-004 | T-4 CR-001 | `Local Fix` | IR-003 | Implemented in 168b42bb24; to targeted code review round 2 |
| IR-003 | Solution Designer's T-4 direction (2026-11-27): build what does not need real Tailscale; check 12 the implementation engineer's | N/A | `Initial Baseline` (build slice T-4) | SR-001, ARCH-REV-004; DS-2, DS-3, DS-6, DS-8, AR-003, AR-005 | Implemented; to code review |

## Revision Entries

### IR-001 — Build slice T-3: node keys, pairing, the peer record and its migration

- Triggering role, report path and round: `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-004 (Pass); build order T-1/T-3 first.
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline` (first slice of the build).
- Prior authoritative result: N/A.
- Current authoritative result: implemented on `codex/autobyteus-661-private-network` (base `origin/personal` @ 80420a8bf6) in commit 78d8aca27a (not pushed).
- Related solution revision IDs:
  - SR-001;
  - the address decision (b), made by the Solution Designer during T-3 after the implementation engineer's question: `/pair` carries ordered `addresses`, B keeps the first that answers as A; `addressForPeer` dropped;
  - recorded in pairing-contract.md §2 and solution-revision-record.md.

  Accepted notes:
  - the migration folder name follows the repo convention (`migrations/peers-to-node-keys/`, id `20261127_peers_to_node_keys`);
  - the body-hash header stays as the sixth peer header;
  - the design's `/ws/peer-run` is today's `/rest/remote/run-observations`.
- Related architecture-review revision IDs: ARCH-REV-004.
- Related code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline is recorded: the core pairing model (D-2…D-5, AR-001…AR-003, AR-006) that every later slice builds on.
- Approved behavior or requirement IDs affected: REQ-006, REQ-007, REQ-008, REQ-009, REQ-012; AC-004…AC-008, AC-011; D-2…D-5; AR-001, AR-002, AR-003, AR-006.
- Implementation delta:
  - `NodeKey`, `PeerRequestSigner`, `PeerConnector`, `NodeKeyPeerVerifier`, `PeerPairingClient`, `PeerPairing`;
  - the new peer record, tolerant store and directory;
  - the sealed migration;
  - the three senders rewired;
  - REST pairing routes, route table, GraphQL;
  - the sandbox spine;
  - removals: HMAC, invites, address resolver, switch;
  - web API, stores and connector; the switch removed from the UI;
  - docs.
- Changed files or areas: implementation-handoff.md, Current Implementation Summary.
- Local validation and result: implementation-handoff.md, Checks Run (IMP-01…IMP-06).
- Next recipient or routing: `/code_reviewer` (Large / High).
- Remaining limitations or risks: implementation-handoff.md, Known Risks and Frontend Rendered-Result Check. The private-network caller and the network relay are T-4. The Manage Nodes UI and its two browser probes are T-6.

### IR-002 — CRR-001: no key takeover; one click finds the other node's address

- Triggering role, report path and round: `/code_reviewer`, `code-review-report.md`, CRR-001.
- Triggering finding IDs: CR-001 (a pair could replace a held peer key), CR-002 (one click sent A's `pair` to the window's address of B, which A may not reach).
- Classification: Requirement Gap (CR-001) and Design Impact (CR-002). The Solution Designer decided both and updated pairing-contract.md §1/§2/§3 (APP 32/32), with option (a) for CR-001. This revision implements the decisions.
- Prior authoritative result: IR-001, commit 78d8aca27a.
- Current authoritative result: commits **f31a8818e6** and **b59628b4bf** (on top of 7f723d717b, which is T-4 part 1 and not part of this review round).
- Implementation delta:
  - CR-001:
    - `createPairingGrant` takes `forNodeId`; another node presenting the grant gets 403 `PAIRING_GRANT_INVALID`;
    - `PeerPairing.receivePair` refuses a request whose key differs from a held key with 409 `PEER_KEY_CONFLICT` ("Unpair it first"), with or without a grant, before any probing or pending request;
    - `PeerDirectory.savePairedPeer` refuses replacing a held key on every path (A's own save, Accept, `pair-accepted`, sandboxes);
    - the same key renews the record; a row without a key takes one (Pair again);
    - the sandbox grant names the host (`SandboxPairing.hostNodeId`).
  - CR-002:
    - the grant answer carries the granting node's ordered `addresses`;
    - `pairWithNode(address, addresses?, …)` with `nodeId` asks the window's address first, then those (at once, 5 s each), and pairs at the first that answers as B; none: `PEER_UNREACHABLE`, nothing sent;
    - the web connector and the e2e helpers (server and probe fixture) pass both.
  - Docs:
    - node_access_model.md: NA-6 states the bound of the exempt `pair` probing; NA-9 the key rule; vocabulary `forNodeId`; scenario NAS-53;
    - the remote-collaboration module doc (key rule, grant addresses) and sandboxes.md.
- Local validation:
  - server typecheck PASS;
  - 55 files / 377 tests (architecture, remote-collaboration, sandboxes, node-access, private-network, migration) pass, incl. new: NAS-53 (pairing and directory), the grant bound to its node, CR-002 address search;
  - web typecheck PASS; connector/API/store specs 21/21;
  - clean-env e2e pass; two-server e2e 61/61 (IMP-07).
- Next recipient: `/code_reviewer` (targeted round 2).

### IR-003 — Build slice T-4: private-network identity, discovery and the relay route

- Triggering role and direction: `/solution_designer`, 2026-11-27. T-4 builds the parts that do not rest on real Tailscale:
  - the listener and hand-over against a test program;
  - the gate identity;
  - FoundNodes with a test role;
  - local mDNS;
  - the relay route.

  T-2/T-5 stay provisional until the PoC. Check 12 (Windows named pipe) is the implementation engineer's. The branch push for it was approved by the Solution Designer under the founder's ticket direction, on the condition of a passing Secret Gate.
- Classification: `Initial Baseline` of the slice.
- Prior authoritative result: T-3 (IR-001, IR-002; CRR-002 Pass).
- Current authoritative result: commits 7f723d717b, 9d91e02118, 6da933a048, 7131a0fdb7, 805bda4598, d7b715ba48, c32948f4b8, 420ed0898d, 754bdc46f3, a40c8b4766 (pushed to `origin/codex/autobyteus-661-private-network`).
- Approved behavior affected: REQ-003, REQ-004, REQ-005, REQ-018 (and REQ-010's relay route); AC-003, AC-013 (automated parts); NAS-54.
- Implementation delta: `implementation-handoff-t4.md`, Current Implementation Summary.
- Decisions taken inside the design, flagged for review (handoff § Important Assumptions):
  - the program's port 8000 and relay user `autobyteus`;
  - controlled nodes are left out by the app;
  - a pair over the private network is probed back through the relay (one T-3 unit case adjusted).
- Local validation: `implementation-handoff-t4.md`, Checks Run. Windows: run 45975970710 found a path-join bug in the location check, fixed in a40c8b4766; run 45976524880 passed 7/7.
- Next recipient: `/code_reviewer` (Large / High).
- Remaining limitations: everything with the real program (T-1/T-2/T-5), and the desktop proxy and UI (T-6).

### IR-004 — CRR-004 T-4 CR-001: an extension is never started after its stop

- Triggering role, report path and round: `/code_reviewer`, `code-review-report-t4.md`, CRR-004 (Fail; one Local Fix). The reviewer accepted IR-003's five assumptions.
- Triggering finding: T-4 CR-001. `ServerPartHost.start` awaited `ensureDir()` before calling `module.start`, while `stop` called `module.stop` at once, so a stop could overtake a pending start. This was the cause of FU-661-03.
- Classification: `Local Fix`.
- Prior authoritative result: IR-003 (a40c8b4766 and the commits before it).
- Current authoritative result: **168b42bb24**.
  - The host prepares `ctx.dir` at load; `start` and `stop` call the module at once, in call order.
  - The manager's background start checks its token after the load: a start does not follow an unload.
  - `stopAll` waits for the log writes.
  - A deterministic test reproduces the race: on the old code `stop,start` in 3 runs of 3.
  - FU-661-03 is removed.

  Also **9aa7ee17ff**: the type of API/E2E's e2e child process (typecheck back to baseline).
- Local validation: `implementation-handoff-t4.md`, § CRR-004 round.
- Next recipient: `/code_reviewer` (targeted round 2).

### IR-005 — Build slice T-2: the AutoByteus Network program

- Triggering role and direction: `/solution_designer`, 2026-11-27, "next slices": T-2 now, then the T-1 PoC with its build, T-6 in parallel, T-5 after the PoC.
- Classification: `Initial Baseline` of the slice.
- Current authoritative result: `AutoByteus/autobyteus-network`, branch `codex/autobyteus-661-network-program`, **290a655**, pushed. CI run 46012466184 passed on macOS, Linux and Windows. Nothing on `main`, no tag, no release.
- Implementation delta and checks: `implementation-handoff-t2.md`.
- Decisions taken in the build, flagged for review:
  - the relay serves the absolute-form proxy request besides CONNECT (Chromium needs it for `http://` behind a PAC);
  - built with no log upload to Tailscale;
  - the program code has no licence (the founder's decision);
  - the stale-error window and the unreachable grace.
- Next recipient: `/code_reviewer` (Large / High).

### IR-006 — "shared by" for a machine shared into the tailnet, and the log-upload guard

- Trigger: PoC 2a check 3, 2026-11-30. Tailscale flags no shared-in machine: `ShareeNode` and `AltSharerUserID` are empty, `UserID` is the owner; the DNS name keeps the home tailnet.
  - The Solution Designer chose option (a): mark it by the DNS suffix and set `sharedBy` to the owner's account (DC-098 "shared by <account>").
  - Bundled with FU-661-06 (the reviewer's optional C-02).
- Current authoritative result: autobyteus-network **e3192a4** and **417ddfa** (pushed), on API/E2E's 4d0d80b. CI run 46359491043 passed.
- Checks: `implementation-handoff-t2.md` § Change after review.
- Next recipient: `/code_reviewer` (this change only), then API/E2E.


### IR-007 — Build slice T-7: the access code

- Triggering role and direction: `/solution_designer`, 2026-11-30.
  - Option (a): T-7 first, then T-6 and T-5.
  - T-7 decisions: (1) Create access code only for an address the node really listens on, the desktop's own node included; (2) the socket answers `access-code` only (a clean cut), the launcher is changed in the same commit, and the release notes say so.
  - Requirements corrected: UC-013, REQ-021.
- Classification: `Initial Baseline` of the slice.
- Current authoritative result: **63fd1213e1** (local, not pushed; Secret Gate PASS).
  - Node: the `abps_` format, `AccessCodeService` with the listen-address check, owner routes (NAS-55), the socket answering `access-code` only, and the CLI `access-code [--address]`.
  - Docker launcher (bash + PowerShell): `access-code` with the published address; an older node is asked to update at once.
  - Desktop: Needs connecting reads and checks access codes (`utils/accessCode.ts`).
  - Docs: NA-5, NAS-03/32/55, glossary, READMEs.
- Local validation, decisions for review and release-notes material: `implementation-handoff-t7.md`.
- Numbering: T-6 takes IR-008. The plans had it the other way round, before T-7 moved first.
- Next recipient: `/code_reviewer` (Large / High).

### IR-007a — CRR-013 T-7: two Local Fixes

- Triggering role and report: `/code_reviewer`, `code-review-report-t7.md`, CRR-013 (Fail; two low Local Fixes). All five build decisions were accepted.
- Classification: `Local Fix`.
- Prior authoritative result: IR-007 (63fd1213e1).
- Current authoritative result: **025024419c**.
  - CR-T7-001: `composeNodeExtensions` brings `build-studio-server.ts` to 498 effective lines, with no behavior change.
  - CR-T7-002: the remaining `setup-code` instructions in the edited docs now name `access-code`.
- Local validation: `implementation-handoff-t7.md` § CRR-013 round.
- Next recipient: `/code_reviewer` (targeted round 2).

### IR-007b — DEC-661-03: the PowerShell launcher on Windows; catalog wording

- Trigger: `/solution_designer`, evidence decision DEC-661-03 (2026-11-30) and the wording direction under REQ-022.
- Current authoritative result: **8cab6e504b**, **3f9f7d1940**, **17cb3dc5b8** (pushed; Secret Gate PASS).
  - `.github/workflows/docker-launcher-windows.yml` (windows-latest, narrow triggers): the pwsh parse test, where a skip fails the step; and `scripts/tests/windows/launcher-access-code-smoke.ps1`, which runs the real launcher against `scripts/tests/windows/docker.ps1`, a fake Docker.
  - Launcher, CLI and docs say "Manage Nodes > Add node > Access code". The PowerShell sources are ASCII only.
  - 17cb3dc5b8: `Get-UsedPorts` returns its set (`return ,$ports`). This is a defect from origin/personal (autobyteus-402) that broke the Windows `new-container`; the smoke found it. Its scope is pending the Solution Designer.
- Evidence: run **46385497999** passed every check. The earlier runs 46384640203 and 46385095852 show the defect and its stack trace. The run ID went to API/E2E for judgement.
- Next: the Solution Designer's scope call and review routing.

### IR-008 (in progress) — Build slice T-6: Manage Nodes

- Part c, **3d623e3f54**: Controlled by on the server (REQ-022, the Solution Designer's choice (a)).
  - `GET /rest/node-access/owner-credentials` marks the caller's entry `current`.
  - The launch credential's holder is listed first: this node's name, "since" = the node identity's `createdAt` (the process start only when the identity has no `createdAt`), "last used" = now. It is never revocable.
- Parts a, b1 and b2 were committed earlier (c7b7087fde, dbdbab8bcd, 30c3a30b01). The web sections follow, per `t6-plan.md` § Inventory.

### IR-007c — autobyteus-680 FU-001/FU-002 into T-7

- Trigger: `/solution_designer`, 2026-11-30, from autobyteus-680's delivery follow-ups.
- Current authoritative result: **4e1be003bc** (`docs(testing)`) and **28bd56dae2** (workflow on `personal`; new-container with 0, 1 and 2 nodes). Pushed; Secret Gate PASS.
- Evidence: run **46390392083** passed.
- Next recipient: `/code_reviewer`, in the same targeted T-7 review.

### IR-008 — Build slice T-6: Manage Nodes (the approved structure with 661)

- Trigger and decisions:
  - `/solution_designer`, 2026-11-30: option (a), after T-7.
  - Controlled by: choice (a); "since" is the identity's `createdAt`.
  - Launcher wording ("Manage Nodes > Add node > Access code") and O-T7-2.
- Classification: `Initial Baseline` of the slice.
- Current authoritative result: c7b7087fde … **14d6af47f5**, plus 057dbf306c (launcher) and 27dcd70bb1 (allowlist). The commit table is in `implementation-handoff-t6.md`.
- Checks:
  - web typecheck at baseline; guards; web specs;
  - server part c;
  - the Manage Nodes probe 8/8 and the Docker probe 5/5;
  - the rendered check in an isolated desktop instance (the full add-with-code → Pair → Remove flow).
- Decisions for review: `implementation-handoff-t6.md` § Decisions.
- Next recipient: `/code_reviewer` (Large / High).

### IR-008a — CRR-018 T-6: CR-T6-001

- `Local Fix`.
- Current authoritative result: **46c1160a6d**. `localAddress` takes the bound node's port, not the app page's; a spec and docs come with it.
- Next recipient: `/code_reviewer` (targeted round 2).

### IR-009 — Build slice T-5: the Private Network extension

- Trigger and decisions: `/solution_designer`, 2026-11-30.
  - (a) Pin with placeholders plus the developer override; tests on test-owned keys.
  - (b) Program 0.1.0, package 1.0.0.
  - `openUrl` as an optional contract §5 addition, with a 3 s limit.
- Classification: `Initial Baseline` of the slice.
- Current authoritative result:
  - workspace 68232a7c55, 44df7016c3, 66dee9c35d;
  - `autobyteus-extensions` 56b006b (branch `codex/autobyteus-661-private-network`);
  - `autobyteus-network` 12b3351.
  - All pushed; nothing released.
- Checks: the extension's tests; the web and Electron specs; the integration in an isolated desktop instance; log hygiene. Details in `implementation-handoff-t5.md`.
- Next recipient: `/code_reviewer` (Large / High).

### IR-006a — CRR-021 T-2: CR-T2-001

- `Local Fix`.
- Current authoritative result: autobyteus-network **36ff2d7** (pushed). One member rule (`isMember`) for `status`, `signIn` and `useAuthKey`; a program test with a slow control.
- Next recipient: `/code_reviewer` (targeted), then API/E2E reruns its probe.

### IR-009a — CRR-020/023/025 T-5: CR-T5-001 … CR-T5-004

- CR-T5-001: Requirement Gap, decided by `/solution_designer` as (b). Built in 1a392fa159.
- CR-T5-002/003: `Local Fix`, 44764f2ce3.
- CR-T5-004: `Local Fix`, 5b4d6fda4a. A window's probe is classified only against the machines of the network it took: the embedded node's, while it is joined.
- All pushed; details are in `implementation-handoff-t5.md` § Review fix rounds.
- Next recipient: `/code_reviewer` (targeted round 4).

### IR-008b — CRR-022 T-6: CR-T6-002, CR-T6-003, CR-T6-004

- `Local Fix` (three), commit **7815fdf636** (pushed).
- CR-T6-002: the main process's node requests go through Chromium on a node-request session. The route there is set by `PrivateNetworkProxy`, the same owner as for the windows. Proven in real Electron (10/10).
- CR-T6-003: plain-words connect refusals.
- CR-T6-004: the main process confirms a refused credential and forgets it; windows only report.
- For the designer: the DS-7 wording should also name the main process's node requests.
- Details: `implementation-handoff-t6.md` § CRR-022 round.
- Next recipient: `/code_reviewer` (targeted), then API/E2E reruns D1 and the D1/D2 revoke.

### IR-006b — CRR-028 T-2: CR-T2-002

- `Local Fix`, autobyteus-network **4d9d0f7** (pushed; CI success).
- `signIn` starts a key-free client before the interactive login, so a refused key never outlives its `useAuthKey`.
- Both join `Start`s give tsnet's prefs, so the coordination server is kept after `leave`.
- Two testcontrol tests that fail on the old code.
- Next recipient: `/code_reviewer` (targeted), then API/E2E reruns key-then-signin and continues T-5.

### IR-008c — CRR-029 T-6: CR-T6-005

- `Local Fix`, commit **e11b9b3545** (pushed).
- In a desktop window on a remote node, 401 `NODE_CREDENTIAL_REQUIRED` (and 4401 in the viewer) gets the approved Needs-connecting text like INVALID, and nothing raw is shown. Only INVALID is reported to the main process.
- Next recipient: `/code_reviewer` (targeted), then API/E2E reruns D2's window and the rest of T-6.

### IR-009b — CRR-032 T-5: CR-T5-005, CR-T5-006

- `Local Fix` (two), autobyteus-extensions **5c6380a** (pushed; not released).
- CR-T5-005: Off says the approved Off wording, not "starting".
- CR-T5-006: the open page refreshes every 15 s while joined, and when it is shown again.
- Next recipient: `/code_reviewer` (targeted), then API/E2E reruns those two cases.

### IR-008d — CRR-034 T-6: CR-T6-006

- `Local Fix`, commit **079f5a4cdc** (pushed).
- A paired row's role comes from `peer.relation` only; owner actions come from list membership.
- `othersAccount` guards every "{account}'s" text.
- Next recipient: `/code_reviewer` (targeted), then API/E2E reruns the labels and the rest of T-6.

### IR-009c — CRR-038: CR-661-01

- `Local Fix`, commit **8faf971b83** (pushed).
- The REQ-017 words moved to `PrivateNetworkReachability.explain`, so `peer-client.ts` is 498 effective lines. No behavior change.
- Next recipient: `/code_reviewer` (targeted), then API/E2E reruns the peer-request suites, then delivery.


### IR-010 — origin/personal merge and semantic review request

- Trigger: Solution Designer request 2026-11-30 following API-REV-016 pass; prior result: all slices passed. SR / ARCH-REV / CRR / DR: N/A for this merge request.
- Merge `5b4e3d5c56` and follow-up `2ef65ec167` (local only): regenerated GraphQL and resolved demo inventory; corrected demo coverage inventory and equivalent rem typography. No intended behavior change. Task size Large / risk High unchanged.
- Focused validation and full-suite limitations are in `merge-semantic-check.md` and the canonical implementation handoff. Current result: **pending semantic source review and API/E2E check**, not a delivery pass. Phase C remains unrun.
- Source review result: **Pass**, CRR-041, bounded post-personal merge semantic review at `2ef65ec167`; `code-review-report-merge.md`. Reviewer forwards to API/E2E; no duplicate forwarding.

### IR-011 — PoC phase C findings PC-F1 (T-2) and PC-F2 (T-6)

- Trigger: PoC phase C (2026-12-01; `poc-report.md`), Solution Designer decisions: both in-scope implementation gaps, no requirement or design change; fix after phase C cleanup.
- PC-F1: autobyteus-network **cd8421a**, `-tags ts_omit_logtail,ts_omit_peerapiserver` (Tailscale's own feature tag), a build with the peer API server refuses; the process test lists the joined program's TCP listeners on darwin, Linux and Windows and requires loopback only (failed on the old build; CI 46578636079 green).
- PC-F2: workspace **7e06a756f2**, one-click Pair passes this node's machine (grant `forMachine`) and the other's (`machine`), each read fresh from its own server; with a machine, pairing tries the other's private address first. Unit tests, a gated E2E on the test network driving the app's real connector (fails with the old connector), docs.
- Classification Large / High unchanged. Handoff: `implementation-handoff-pc.md`. Next: the origin/personal merge (Solution Designer, 2026-12-01), then one handoff to `/code_reviewer` for both rounds and the merge check, then API/E2E, then phase C round 2.

### IR-012 — origin/personal merge to b835c56f5c (v1.5.15-beta.5)

- Trigger: the founder, through the Solution Designer (2026-12-01): base on the latest origin/personal; PC-F2 committed first as its own commit.
- Merge **426d1b06e8** (local): 161 commits, 10 conflicts. Our migration re-dated **`20261201_peers_to_node_keys`** and appended after 677's released one (guideline §4); 675's removals kept; 654's compact node row with 661's paired line (+ MN-P in the Nodes probe); suites from personal that paired by switch and invite ported to grants (677's upgrade suite keeps the released build's pairing); server setting descriptions follow 661's settings; `graphql.ts` regenerated.
- Checks: `merge-semantic-check.md` → "Merge 2". Classification Large / High unchanged.
- Next: one handoff to `/code_reviewer` (T-2 PC-F1, T-6 PC-F2, this merge), then API/E2E, then phase C round 2 on the merged head.
- Source review: **Pass**, CRR-043, no findings, for IR-011 (PC-F1, PC-F2) and IR-012 (the merge); `code-review-report-pc.md`. The reviewer forwards to API/E2E; no duplicate forwarding.

### IR-013 — Local Fix: F-PC-01 (CRR-044) and UI-001 (O-PC-01)

- Trigger: API/E2E round 16 (API-REV-018) F-PC-01; failure-origin review CRR-044: Local Fix, implementation-owned. UI-001: the Solution Designer's decision on O-PC-01 (design-spec UI-001), done in the same round.
- Commit **5922c13e52** (local): 661's Manage Nodes parts switch by their card's width (container queries, 36 rem; the add band also 56 rem) instead of `sm:`/`md:`/`xl:`; an unpaired node's line has no button while the row shows its own Pair (`RowLine.fix` null; `turnOn` only while the row needs connecting).
- Checks: specs; web typecheck at baseline; full web suite 6,563 passed / 0 failed; MN probe Pass with MN-P 12/12 (plus one Pair per unpaired row); new `nodes-sections-layout-probe.mjs` 15/15, failing on the old components. Details: `implementation-handoff-pc.md` → "Local Fix round". Classification Large / High unchanged.
- Next: `/code_reviewer` (targeted), then API/E2E reruns MN-P.

### IR-014 — Local Fix round 2: CR-PC-01 (UI-001 revised) and CR-PC-02 (CRR-045)

- Trigger: code review CRR-045; the Solution Designer revised UI-001 (design-spec § UI-001 authoritative): an unpaired node's line never has a button. CR-PC-02: three production members read only by tests or by nothing (DESIGN.md rule 11).
- Changes: `rowViewOf` without `needsConnecting`; `nodeListStore.needsConnectingOf` and `turnOn` / `line.fixTurnOn` removed; `LocalNetworkAnnouncer.isAnnounced()`, the `PEERS_TO_NODE_KEYS_MIGRATION_ID` export and `thisNodeAccessStore.controllersLoaded` removed, their tests observing real effects.
- Classification Large / High unchanged. Details: `implementation-handoff-pc.md` → "Local Fix round 2". Next: `/code_reviewer` (targeted); then API/E2E reruns MN-P, the layout probe and a rendered needs-connecting unpaired row.
- Source review: **Pass**, CRR-046, no open findings, for IR-013 and IR-014; `code-review-report-pc.md`. The reviewer forwards to API/E2E; no duplicate forwarding.

### IR-015 — merge 3: origin/personal to aa6427ed70 (v1.5.15-beta.6)

- Trigger: the founder wants the latest base (Solution Designer, 2026-12-01), after the PC package passed (CRR-043…047, API-REV-019).
- Merge **481e728729** (local): 59 commits, no conflicts; tests and TESTING.md only on both sides. Checks: `merge-semantic-check.md` → "Merge 3". Classification Large / High unchanged.
- Phase C round 2 prepared as a delta in `poc-phase-c-steps.md` (not run). Next: `/code_reviewer`, a bounded semantic check of merge 3 (API/E2E only if the reviewer asks).

### IR-016 — merge 4: origin/personal to fb362a7e57 (delivery's base refresh, round 1)

- Trigger: the delivery engineer's Local Fix request (`delivery-base-refresh-request.md`): 64 commits (autobyteus-685 Rounds C, D1, D2; autobyteus-688 Part A), three conflicts. The Solution Designer confirmed: keep 661's form, its 36/56 rem and UI-001; carry NP-C2's coverage into an MN case.
- Merge **532a917b52** (local), on delivery's head 92a48d602e. Resolution:
  - `AddNodePanel.vue`: 661's form; 685's `add-node-grid` test ID. The new MN-C2 case found the English address placeholder clipped wherever the band had two or four columns, in 661's own arrangement. Fixed within the 36/56 rem thresholds: from 36 rem the address takes the whole line; from 56 rem it is the widest column.
  - The probe: 661's MN cases plus MN-C2.
  - `docs/settings.md`: 661's text, with the band's layout.
- Checks and semantic reading: `merge-semantic-check.md` → "Merge 4". Only what proves the resolution was run, per the founder and the PM's load rule; the broad suites are left to API/E2E. Classification Large / High unchanged.
- Next: `/code_reviewer` (the component, MN-C2, the docs lines), then API/E2E's rerun on the merged head, then the test-code check, then delivery resumes (DR-002).
- Source review: **Pass** for the resolution, CRR-049 (`code-review-report-merge.md`), with one Local Fix in 661's own code, CR-PC-03.

### IR-017 — Local Fix: CR-PC-03 (CRR-049), unused message keys

- Trigger: code review CRR-049. 661's Manage Nodes rewrite left 22 message keys that nothing reads (already unused before merge 4).
- Change: removed from `localization/messages/{en,zh-CN}/nodesPage.ts`: 18 `settings.components.settings.NodesPage.*` keys (collab.title/description; rules.title/lead/runtime/workspace/login/refused; list.description/empty; row.agentsHint/agentsLabel; add.collaborate/collaborateHint; access.needsConnectingText/codeLabel/codePlaceholder/disconnect). Removed from `privateNetworkNodes.ts`: 4 keys (nodes.sections.controlSample; nodes.dockerGuide.simulate/printedHead/printedTail). Before removing, a grep for each key over `.ts`/`.vue`/`.js`/`.mjs` outside the catalogs found no reader; the only other hits were in a stale build output (`resources/server/mobile-web`). No dynamic key builder for these prefixes.
- Checks: `guard:localization-boundary` and `audit:localization-literals` PASS; localization, literal-audit and Nodes specs 29 files 153/153; web typecheck PASS (0 production errors; tests at baseline 85 in 35). No behavior change. Classification Large / High unchanged.
- Next: `/code_reviewer` (targeted), then API/E2E's rerun on the merged head.
- Source review: **Pass**, CRR-050, no open findings, for IR-017; `code-review-report-merge.md`. The reviewer forwarded to API/E2E; no duplicate forwarding.
