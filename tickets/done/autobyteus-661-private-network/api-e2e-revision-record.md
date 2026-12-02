# API/E2E Revision Record — autobyteus-661

The latest coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, code-review-report.md, CRR-002 (slice T-3) | SR-001 (+ decision (b), CR-001/CR-002 decisions), ARCH-REV-004, IR-001, IR-002, CRR-001, CRR-002 | N/A | Pass / 95% |
| API-REV-002 | Code reviewer, code-review-report-t4.md, CRR-005 (slice T-4) | SR-001, ARCH-REV-004, IR-003, IR-004, CRR-004, CRR-005 (T-3 test review CRR-003 Pass) | Pass / 95% (T-3) | Pass / 95% (T-4) |
| API-REV-003 | Code reviewer, api-e2e-test-review-report-t4.md, CRR-006 (T-4 test review, Fail: T4-TR-001) | CRR-006 | Pass / 95% (T-4) | Pass / 95% (T-4) |
| API-REV-004 | Code reviewer, code-review-report-t2.md, CRR-008 (slice T-2, the AutoByteus Network program) | IR-005, CRR-008 | Pass / 95% (T-4) | Pass / 93% (T-2) |
| API-REV-005 | Code reviewer, code-review-report-t2.md, CRR-010 (T-2 change after review, IR-006) | IR-006, CRR-009, CRR-010 | Pass / 93% (T-2) | Pass / 93% (T-2 IR-006) |
| API-REV-006 | Implementation engineer, merge of origin/personal (c28efc3e4e), check before T-6 | — | Pass / 93% (T-2 IR-006) | Pass / 93% (no change) |
| API-REV-007 | Code reviewer, code-review-report-t7.md, CRR-014 + CRR-015 + CRR-016 (slice T-7, the access code; DEC-661-03) | IR-007, CRR-013…CRR-016, DEC-661-03 | Pass / 93% (T-2) | Pass / 93% (T-7) |
| API-REV-008 | Code reviewer, code-review-report-t6.md, CRR-019 (slice T-6, Manage Nodes) | IR-008, IR-008a, CRR-018, CRR-019 | Pass / 93% (T-7) | **Fail** (F-T6-01, F-T6-02; the rest preliminary) |
| API-REV-009 | Code reviewer, code-review-report-t5.md, CRR-020/023/025/026 (slice T-5) | IR-009, IR-009a | Fail (T-6) | **Fail** (F-T5-01) |
| API-REV-010 | Code reviewer, CRR-027 (T-6 fix CR-T6-002/003/004, 7815fdf636) | CRR-027 | Fail (T-6, API-REV-008) | **Fail** (F-T6-03) |
| API-REV-011 | Code reviewer, CRR-030 (CR-T2-002, program 4d9d0f7), T-5 continued | CRR-028, CRR-030 | Fail (F-T5-01, API-REV-009) | **Pass** (window side → T-6 round) |
| API-REV-012 | Code reviewer, CRR-031 (CR-T6-005, e11b9b3545) + CRR-032 (O-T5-4 as a T-6 finding) | CRR-031, CRR-032 | Fail (F-T6-03, API-REV-010) | **Fail** (F-T6-04) |
| API-REV-013 | Code reviewer, CRR-033 (CR-T5-005/006, extensions 5c6380a) | CRR-032, CRR-033 | Pass (T-5, API-REV-011) | **Pass** (T-5 complete) |
| API-REV-014 | Code reviewer, CRR-036 (CR-T6-006, 079f5a4cdc) | CRR-036 | Fail (F-T6-04, API-REV-012) | **Fail** (F-T6-05) |
| API-REV-015 | Code reviewer, CRR-037 (F-T6-05 is stale test code, owned by API/E2E) | CRR-037 | Fail (F-T6-05, API-REV-014) | **Pass** (T-6 complete) |
| API-REV-016 | Code reviewer, CRR-039 (CR-661-01, 8faf971b83, no behavior change) | CRR-039 | Pass (API-REV-015) | **Pass** |
| API-REV-017 | Solution Designer (via IR-010) + Code reviewer, CRR-041 (post-personal merge semantic check at 2ef65ec167) | IR-010, CRR-041 | Pass / 93% (API-REV-016) | **Pass / 93%** (no change) |
| API-REV-018 | Code reviewer, CRR-043 (PoC phase C findings PC-F1, PC-F2; merge 2 to b835c56f5c) | IR-011, IR-012, CRR-043 | Pass / 93% (API-REV-017) | **Fail / 89%** (F-PC-01) |
| API-REV-019 | Code reviewer, CRR-046 (F-PC-01 fix 5922c13e52, UI-001 + CR-PC-01/02 35f360dedb; CRR-045) | IR-013, IR-014, CRR-045, CRR-046 | Fail / 89% (API-REV-018) | **Pass / 94%** |
| API-REV-020 | Code reviewer, CRR-049 + CRR-050 (merge 4, delivery's base refresh; CR-PC-03) | IR-016, IR-017, CRR-049, CRR-050 | Pass / 94% (API-REV-019) | **Pass / 94%** |

## Revision Entries

### API-REV-001 — slice T-3 (node keys, one pairing model, migration) at b59628b4bf

- Trigger: `/code_reviewer`, `code-review-report.md` (CRR-002, Pass).
- Commit under test: b59628b4bf, which also contains 7f723d717b (T-4 part 1, not code-reviewed); runs in API/E2E's own clone.
- Coverage changes: new durable `autobyteus-server-ts/tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts` (PRQ-01…05).
- Cases: API-01…API-08, API-R1 (IMP-01…07 reused).
- Environment: three built servers; Docker nodes with this commit's server package; the released 1.5.14-beta.7 image for the upgrade.

#### Prior Failure Resolution

None.

- Canonical artifacts: investigation, report, progress log (new).
- Current result: Pass, 95%.
- Remaining risks: 7f723d717b unreviewed (reviewed with T-4); the Manage Nodes UI and probes are T-6 (FU-661-02); the private-network machine rule has no producer before T-4.

### API-REV-002 — slice T-4 (private-network identity, discovery, relay route) at 1bd18104ff

- Trigger: `/code_reviewer`, `code-review-report-t4.md` (CRR-005, Pass).
- Commit under test: 1bd18104ff (the reviewed T-4 head); API/E2E's own clone.
- Coverage changes: new durable `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts` (PN-01…PN-08, PN-08 gated on the scripted AGY runtime); `tests/helpers/fake-network-relay.ts` gains `closeTunnels()`.
- Cases: API-T4-01…05, API-T4-09, API-T4-R1 (IMP-T4-01…10 reused).
- Environment: two built servers, each with a stand-in `provides: private-network` extension installed from a catalog the test signs, and a stand-in network relay into the other node's real caller socket; the build-only release run 45990822513.

#### Prior Failure Resolution

None (T-3 round passed; its test review CRR-003 passed; the label note was fixed by implementation in d68bd559e1).

- Current result: Pass, 95%.
- Remaining risks: the real AutoByteus Network program, Tailscale sign-in, real machine list and tailnet transport, mDNS across two computers and the Electron PAC (PoC 2a, T-2, T-5, T-6). Observation for T-6: the Nodes API gives no reason value for "Private Network is off" on a private-network peer.

### API-REV-003 — T-4 test review fix (CRR-006, T4-TR-001)

- Trigger: `/code_reviewer`, `api-e2e-test-review-report-t4.md` (CRR-006, Fail, one Local Fix for API/E2E).
- T4-TR-001: PN-03 allowed B's local network and turned "Visible on my local network" on; B's real `LocalNetworkAnnouncer` then published the production type `_autobyteus._tcp` with this computer's name on the real LAN, in an ungated test of the whole E2E suite.
- Fix (option (a) of the review): the block that allowed the local network and turned the switch on is removed. Kept: the `LOCAL_NETWORK_NOT_ALLOWED` refusal (nothing announced) and a check that the local switch stays off. "Visible off → gone at the next look" now uses the private switch, ungated. Info's local answer stays covered by `node-info.test.ts`; real announcing with a test-only type by the gated `local-network-mdns.integration.test.ts`. No product change (DESIGN.md rule 11).
- Rerun: the whole file at 00b867adf5 + the fix: gated 8/8, ungated 7 + 1 skipped; server typecheck PASS at baseline.

#### Prior Failure Resolution

| Prior Reference | Classification | Resolution | Cases |
| --- | --- | --- | --- |
| T4-TR-001 (CRR-006) | Local Fix (API/E2E test code) | block removed; refusal check kept | API-T4-01 (PN-03…PN-08 rerun) |

- Current result: Pass, 95%.

### API-REV-004 — slice T-2 (the AutoByteus Network program) at autobyteus-network 290a655

- Trigger: `/code_reviewer`, `code-review-report-t2.md` (CRR-008, Pass, no findings).
- Commit under test: autobyteus-network 290a655 (API/E2E's clone). Node side: built server at 0fffb7cabf (product: reviewed T-4 head 1bd18104ff).
- Coverage changes, in the program's repository, commit 4d0d80b (local, not pushed):
  - new `cmd/autobyteus-network/main_test.go`: the built program as a process;
  - `internal/program/program_test.go` asserts `online` (`AllOnline`).
- Cases:
  - API-T2-01…06 and API-T2-R1;
  - the binary probe B-01…B-14 (55/55);
  - the auth-key probe K-01…K-06 (8/8);
  - the whole-system probe R-01…R-07 (7/7) with two real servers and the real program.
- Environment: Tailscale's testcontrol, DERP and STUN in a separate process (probe harness); the README build command.

#### Prior Failure Resolution

None (T-4 rounds passed; the T4-TR-001 fix awaits its short re-review).

- Current result: Pass, 93%.
- Remaining risks:
  - real Tailscale and shared-in machines (PoC 2a, check 3);
  - the Windows run of the new cmd test (next CI);
  - C-02 for plain local builds.
- Observations O-1…O-4: README "IPv4" wording vs the IPv6 caller line; `log.tailscale.com` in amd64 builds is tlsdial's comparison, not an upload; `AllOnline` for T-5 tests; a closed port gives 502.

### API-REV-005 — T-2 change after review (IR-006) at autobyteus-network 417ddfa

- Trigger: `/code_reviewer`, CRR-010 (Targeted Delta, Pass). The test review of API-REV-004 (CRR-009) passed.
- Commit under test: 417ddfa (e3192a4 + 417ddfa). Node side: built server at 303c81c92b.
- Coverage changes: none by API/E2E. The probe gained `/rename` (harness) and R-08 (node probe), both in `probes/api-e2e-t2-ir006/`.
- Cases: API-T2-11…15.
  - Guard: untagged builds exit 1 before anything; tagged builds unchanged.
  - Shared-in on the binary, S-01…S-07: 7/7.
  - Two real servers, R-01…R-08: 8/8. Run 1 failed in my own R-08 (Found lists only unpaired nodes); fixed.
  - CI 46359491043 green on all three operating systems, which closes Round 3's Windows residual.

#### Prior Failure Resolution

None (API-REV-004 passed; CRR-009 passed).

- Current result: Pass, 93%.
- Remaining risks: real sharing and Tailscale's service (PoC 2a); O-5 (non-shared peers outside the suffix, e.g. Mullvad exit nodes, would read as shared; no effect in Found); O-1 README wording (delivery).

### API-REV-006 — merge check, origin/personal into the branch (c28efc3e4e)

- Trigger: `/implementation_engineer`, for the Solution Designer before T-6.
- Rerun at c28efc3e4e, all Pass:
  - T-4 PN e2e gated 8/8 and ungated 7 + 1 skipped;
  - T-3 PRQ 5/5;
  - remote-delegation-two-server (gated) 61/61;
  - usage-limit-switch-peer-run (gated, ported to grant pairing) 2/2;
  - the real-program probe 8/8.
- No coverage changes. Current result: Pass, 93%; no semantic change.

### API-REV-007 — slice T-7 (the access code)

- Trigger: `/code_reviewer`, CRR-014, CRR-015 and CRR-016. Evidence decision DEC-661-03: (b) on top of (a); TESTING Rule 11.
- Commits:
  - node, CLI and desktop: 025024419c;
  - launcher: 17cb3dc5b8;
  - Windows: runs 46385497999 (17cb3dc5b8) and 46390392083 (28bd56dae2).
  - The unreviewed T-6 commits are not part of the evidence.
- Cases, all Pass:
  - API-T7-01: built server, 19/19;
  - API-T7-02: launcher suites, 64, 3 skipped;
  - API-T7-03: pwsh parse and the PowerShell client in real nodes;
  - API-T7-04: the Windows run, judged;
  - API-T7-05: the launcher on real Docker, 19/19;
  - API-T7-06: Docker e2e. running-runs 1/1; sandbox-live 7/8. SBX-01 and github-private are blocked by expired vault keys.
  - API-T7-07: the packaged desktop, 9/9.
- Coverage change: `sandbox-live.e2e.test.ts` SBX-05, a stale expectation since T-3 (the sandbox now refuses with `RELAY_PEER_UNAVAILABLE` "not a paired peer"). Local Fix by API/E2E.

#### Prior Failure Resolution

None (prior rounds passed).

- Current result: Pass, 93%.
- Remaining risks:
  - the vault keys (GitHub token, OpenAI) for github-private and SBX-01;
  - O-T7-1 (a node on one LAN IP can't be set up through it);
  - the Windows launcher proven against a fake Docker.

### API-REV-008 — slice T-6 (Manage Nodes) at 46c1160a6d: Fail

- Trigger: `/code_reviewer`, CRR-019.
- **F-T6-01:** a node at a private address can't be controlled from the desktop. The main process's `fetch` (setup exchange, revoke, node updates) bypasses the session's PAC, and the user sees "fetch failed".
- **F-T6-02:** a desktop revoked by another desktop reads "Not reachable." with no Needs-connecting box, and its window shows raw 401 text.
- Both were sent for failure-origin review. The fix is CR-T6-002/003/004 with implementation.
- Pass: the Electron proxy in a packaged app (P01–P07).
- **Preliminary** (on 46c1160a6d, run after the Fail, which was a process error of mine; the round was stopped at the founder's request):
  - Controlled by across two desktops; Revoke;
  - Create access code shown / used / server expiry;
  - CR-T6-001 with Pair by address;
  - Remove;
  - "Paired before the update" on migrated data;
  - MN 8/8, ND 5/5;
  - the repository checks.
- Also found: a T-2 defect, CR-T2-001. It failed at 417ddfa and its fix 36ff2d7 passes (CRR-024).
- Next round: fresh, on the fixed commit, starting with F-T6-01/02 and the flows the fix touches.

### API-REV-009 — slice T-5 (the Private Network extension): Fail

- Commits: workspace 5b4d6fda4a, extensions 56b006b, program 36ff2d7.
- Pass:
  - the extensions repository's tests;
  - placeholders refuse with nothing downloaded;
  - a checksum mismatch installs nothing;
  - the developer folder installs the binary only and starts it with the documented flags;
  - the page's sign-in (`openUrl` refuses http, the link never logged);
  - Leave;
  - a refused auth key with the approved text, never logged.
- **F-T5-01:** after a refused auth key, sign-in by link gets no link until a restart (the program's `Start` keeps the refused key). Reproduced on the bare program.
- Stopped at the Fail. The next round starts with F-T5-01, then the cases not run.

### API-REV-010 — slice T-6 fresh round on 7815fdf636: Fail

- Trigger: CRR-027.
- **F-T6-01 resolved**, in the packaged desktop on testcontrol with the real program:
  - Found → Control at 100.64.0.1:8000;
  - B's window over the private address;
  - Remove revokes through the relay;
  - Add node with a code at a private address.
- **F-T6-02:** the row is resolved (Needs connecting with the code box, no Pair; a new code restores control). **Not resolved:** the revoked desktop's window on the node still shows the raw "Received status code 401" (also after a reload), with no approved text. That is **F-T6-03**.
- Stopped at the Fail. Not run: the new behaviours (20 s timeout, `NODE_UNREACHABLE` causes, 5xx/timeout keep the credential) and the rest of T-6.

### API-REV-011 — T-5 continued on program 4d9d0f7: Pass

- Trigger: CRR-030.
- **Disclosure recorded:** the Round 7 probe and page step sent a made-up key to login.tailscale.com (the program defect after `leave`). The guard now applies: a closed proxy for everything beyond this computer, testcontrol-only links, and any Tailscale-host attempt fails the probe.
- **F-T5-01 resolved:** bare program, refused key then valid key, and the page flow.
- Then, all Pass:
  - crash restart, backoff and redaction;
  - stop during start;
  - name escaping;
  - two nodes with the real extension;
  - REQ-017 node side (possiblyBlocked, offline, cleared; notice and advice);
  - main's https-only check, with the link never logged.
- The REQ-017 window side needs a controlled private-address row, which needs F-T6-01's fix; it moves to the T-6 round on e11b9b3545.
- Observations O-T5-1…4.

### API-REV-012 — T-6 on e11b9b3545: Fail (F-T6-04)

- **F-T6-03 resolved:** the revoked desktop's window shows the approved "This desktop is not connected to this node. Connect it on the Nodes page.", also after a reload; a never-connected entry's window shows the same.
- **The fix's new behaviours pass:**
  - the 20 s timeout;
  - plain-words causes in Add node and on the row's Connect;
  - a 5xx (fake node) and a timeout keep the credential, and 401 INVALID forgets it.
- **T-5's REQ-017 window side passes:** a controlled private row is classified against the embedded node's machines in the main window and in a window bound to a node with no private network.
- **F-T6-04:** an own peer is labelled "Teammate", and with the owner's account "you's node".
- Stopped at the Fail. The rest of T-6 is not run in this round.

### API-REV-013 — T-5 CR-T5-005/006 rerun on extensions 5c6380a: Pass

- The Off extension says "Private Network is installed but turned off on this node.", also after a stop during start; no program is left running.
- The open, joined page lists a newly joined machine within 7.4 s without reopening.
- T-5 complete.

### API-REV-014 — T-6 on 079f5a4cdc: Fail (F-T6-05)

- **F-T6-04 resolved:** own peers (E over loopback, B over the private network with the owner's account) show the own line with no owner actions; a real teammate (F, its own account) reads "Teammate · user-3@…'s node"; no "you's".
- **Rest of T-6, Pass:**
  - Create access code shown / used (1.5 s);
  - CR-T6-001 with Pair by address;
  - Remove on loopback;
  - migrated data with Pair again;
  - MN 8/8, ND 5/5;
  - web checks, and the server typecheck at baseline.
- **F-T6-05:** `private-network-resolver.test.ts` NAS-08 doesn't expect `possiblyBlocked` (added by T-5's REQ-017): 1 failed / 170 passed.
- The expiry panel wait was stopped with the round. Stopped at the Fail.

### API-REV-015 — T-6 F-T6-05 fixed (7c51154e41) and the expiry panel: Pass

#### Prior Failure Resolution

| Prior Reference | Classification | Resolution | Cases |
| --- | --- | --- | --- |
| F-T6-05 (CRR-037) | Local Fix (API/E2E test code) | NAS-08 expects `possiblyBlocked: []`; a joined case pins it against the current peers; mutation-checked | API-T6E-01 |

- Server folders: 172 tests passed. Typecheck at baseline.
- The expiry panel shows "This code expired." on time, and the setup code is refused afterwards.
- Current result: Pass. T-6 is complete on 079f5a4cdc.

### API-REV-016 — CR-661-01 on 8faf971b83: Pass

- Rerun proportionate to a move with no behavior change: the server suites (61 files / 420 tests), typecheck at baseline, and REQ-017's node side (possiblyBlocked, offline, cleared by an answer) with the same row texts.
- The notice was not rerun: it needs the real extension; its input was verified and its web code did not change.
- Current result: Pass.

### API-REV-017 — Post-merge semantic check (IR-010, CRR-041) on 2ef65ec167: Pass

- Trigger: Solution Designer explicit request (via `/implementation_engineer` IR-010) and `/code_reviewer` CRR-041 (Large / High).
- Commit under test: `2ef65ec167` (merge `5b4e3d5c56` incorporating `origin/personal` `918f75425c`, local, not pushed), in API/E2E's isolated clone with clean `HOME`.
- Independent execution, all Pass (`evidence/api-e2e-merge-2ef65ec167/`):
  - `private-network-two-server.e2e.test.ts` gated 8/8 (including PN-08) and ungated 7 + 1 skipped;
  - `pairing-requests-real-servers.e2e.test.ts` 5/5;
  - `own-stream-turns-read-once.e2e.test.ts` 2/2 and `work-journal-restore-transport.e2e.test.ts` 1/1;
  - `remote-delegation-two-server.e2e.test.ts` gated 61/61 (including `/ws/peer-run` snapshot and restore);
  - targeted server unit & node-access E2E + `os-file-event-probe.test.ts` (4/4): 50 files / 360 passed | 1 skipped;
  - web `codegen:check` + `demoInventory.spec.ts` + `app-font-size-fixed-px-audit.integration.test.ts` + `components/settings/nodes`: 12 files / 99 passed.
- Upstream limitations assessed: implementation's full server unit run was not a pass (two OS `fs.watch` 5 s timeouts in `os-file-event-probe.test.ts`, unrelated to 661; passes 4/4 independently); Electron has 3 known `FU-661-08` failures; live-provider restore and timing gates remain skipped; Phase C on founder devices remains outstanding.
- No coverage changes. Current result: **Pass**, 93% (no semantic regression).

### API-REV-018 — PC-F1 (cd8421a), PC-F2 and merge 2 (426d1b06e8): Fail (F-PC-01)

- Trigger: `/code_reviewer` CRR-043, Large / High. Prior unresolved failures: none.
- Executed in fresh clones under the PM's safety rule (env -i allowlist, fresh HOME, no `DATABASE_URL` / `ENABLE_*` / `*_API_KEY`, data under `/private/tmp`); evidence `evidence/api-e2e-pc-r16/`.
- Pass: PC-F1 on this Mac (Go tests; mutation red), CI on three OSs; server 1,099 and web 949 tests; codegen; one-click pairing E2E (mutation red with the old connector); PN 8/8; pairing + ported suites 16/16; upgrade from v1.5.15-beta.4 with both migrations SUCCEEDED; message-sender probe; MN-01…08; the packaged desktop's row Pair over the test network with both records' machines and loopback-only program listeners.
- Fail: **F-PC-01**, This node's Private network line squeezed beside its button at an 800 px window (viewport `sm:` breakpoint in `PrivateNetworkCard.vue`), found in MN-P's screenshots; MN-P now asserts it (durable change in `remote-nodes-page-probe.mjs`).
- Observations: O-PC-01 (two Pair buttons on an unpaired controlled row). Follow-up added: FU-661-11 (`processLive` hides a missing `lsof`).
- Current result: **Fail**, 89%. Next: failure-origin review.

### API-REV-019 — F-PC-01, UI-001, CR-PC-02 on 35f360dedb: Pass

- Prior failure first: F-PC-01 resolved (MN-P green; the same check red on the pre-fix card, API-PC-08m). O-PC-01 resolved as UI-001 (an unpaired node's line is information only).
- Run: server delta 147, web delta 184, localization and web-boundary guards; MN 9/9 (MN-P 12 combinations: one Pair per unpaired row, nothing squeezed); the fixture layout probe 15 states; the packaged desktop's Needs-connecting row at 800 and 1440 px (only Connect; no row Pair; the line without a button).
- Reused (unchanged code): round 16's PC-F1, PC-F2, merge and real-product cases.
- Durable change: MN-P's squeeze rule counts wrapped text only (proven both ways).
- Environment incident: a fresh-HOME packaged desktop that stores a node credential reaches the macOS Keychain, which has no login keychain there; SecurityAgent prompts on the owner's screen and blocks the app. Seen in round 17's first API-PC-12 run (stopped at once), very likely also in round 16's API-PC-10. The probe no longer connects by default.
- Current result: **Pass**, 94% (the gap is the real tailnet: phase C round 2).

### API-REV-020 — merge 4 on 143bb50790: Pass

- Scoped from the diff: only `AddNodePanel.vue` was changed by both sides; CR-PC-03 followed the implementation's checks; the 685/688 cases that pair nodes ran on 661's pairing for the first time. Everything else reused (the implementation's Merge 4 checks; my round 16 for the unchanged RC file).
- Run: web typecheck and guards, Nodes specs 96/96; the nodes probe incl. MN-C2; message-sender built server 5/5; MSP-124, MSP-685-2, MSP-685-3.
- Current result: **Pass**, 94%.
