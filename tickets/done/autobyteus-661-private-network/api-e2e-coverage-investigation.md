# API/E2E Coverage Investigation — autobyteus-661, build slice T-3 (node keys, one pairing model, migration)

## Investigation Meta

- Requirements: `requirements-doc.md` (SR-001); Investigation notes: `investigation-notes.md`; Solution revision record: `solution-revision-record.md` (incl. T-3 decision (b), CR-001/CR-002 decisions).
- Design spec: `design-spec.md` (Ready; AR-001…AR-006); supplements: `pairing-contract.md` (current 2026-11-27, APP 32/32), `use-case-spines.md`.
- Design review: `design-review-report.md` (ARCH-REV-004), `architecture-review-revision-record.md`.
- Implementation: `implementation-handoff.md` (IR-002), `implementation-revision-record.md`.
- Code review: `code-review-report.md` (CRR-002, Pass), `code-review-revision-record.md`.
- API/E2E revision record: `api-e2e-revision-record.md`; current revision: becomes `API-REV-001` (first API/E2E round of this ticket; T-3).
- Round 1; trigger: `/code_reviewer` CRR-002 Pass, 2026-11-27.

Paths are in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/`.

**Commit under test: b59628b4bf.** It includes 7f723d717b (T-4 part 1: caller socket and the private-network gate path), which is **not code-reviewed** (its review comes with T-4); every check here runs that code too. The shared worktree holds another agent's uncommitted T-4 work, so every check runs in API/E2E's own clone of b59628b4bf (`/tmp/661-api/clone`, `git clone --no-local`, frozen install, `prepare:source`, `build`), never in the shared worktree, and nothing there was changed except new ticket files and the new test file (committed by path).

## Current Requirement And Design Basis

One pairing model with node keys (REQ-006…REQ-009, AC-004…AC-008): own nodes pair in one click with a grant bound to the asking node (`forNodeId`); other nodes pair by Pair → Accept / Reject / Cancel; every peer request is node-key signed (contract §5); a node held with a key refuses another key for that node ID, with or without a grant (contract §1 key rule, CR-001, NAS-53); in one click the asking node pairs at the first of the window's address and the other node's own `addresses` that answers as it (CR-002); the receiving node keeps the first of the asking node's addresses that answers as it (decision (b)). After the update, existing pairings show "Pair again" and the switch is deleted (REQ-012, AC-011, D-3, D-4) by the sealed migration `20261127_peers_to_node_keys`.

## Supported Scenarios And Real Usage

- Designer scenarios: S-1 (own nodes, one click), S-2 (Pair → Accept), S-3 (any admitted caller claims a paired node's ID: refused), S-4 (Pair again with the same key), SCN-004 (pair on a LAN by address), SCN-006 (update with existing pairings), SCN-007 (stranger / stolen key).
- Added from the implemented behavior, each with its real trigger:
  - SCN-A1: the desktop window pairs this computer's node with a local Docker node (window's Pair; decision (b)).
  - SCN-A2 (CR-002 a): a window bound to a Docker node pairs it with this computer's node, which the window reaches at 127.0.0.1.
  - SCN-A3 (CR-002 b): two Docker nodes published on 127.0.0.1, paired from one's window.
  - SCN-A4: an upgrade from a released version whose nodes were paired with invite texts and the switch on; then Pair again from a window (one click), as a user does after the update.
- Rejected as contrived: S-X1 (`pair-accepted` reply lost after A stored B; code review).

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `PeerPairing`, `NodeKey`, `PeerDirectory`, verifier | unit (IMP-03/07) | Accept/Reject/Cancel across processes | e2e over HTTP (new durable file) |
| API / transport / contract | Yes | `/rest/remote/pair*`, GraphQL pairing | unit, two-server e2e (grant, signing, Unpair) | pending/outstanding over HTTP; NAS-53 over HTTP | new durable e2e |
| Authentication / permissions | Yes | route table (exempt pair routes), gate peer verifier | node-access-model e2e (IMP-05) | every other route through the changed gate | whole server E2E (TESTING) |
| Persisted-data transition | Yes | `peers.json`, `.env` | migration tests on synthesized fixtures | data a released build wrote, its ledger, a real upgrade | released image → this package on the same volumes |
| Worker / distributed coordination | Yes | address choice between nodes | two-server e2e (all on 127.0.0.1) | Docker networking (container loopback, host alias) | Docker nodes of this commit |
| Frontend | Yes (API plumbing, removals) | connector `pair` step | web specs (IMP-04, IMP-07) | — (T-6 UI) | the connector's calls replayed exactly |
| Desktop shell | No | — | — | — | — |

## Project Execution Discovery

- Testing guideline: `TESTING.md` (root). Applicable rules: the node's request gate / node credentials / shared e2e helpers changed → **whole server E2E** (`pnpm test:e2e`); a required input of server owners → whole unit and `test:integration`; GraphQL operations changed → demo coverage spec + `autobyteus-ios/scripts/prepare-demo-web.sh --build`; `autobyteus-web/generated/graphql.ts` is a build input → **fresh-start build**; no build step or gate changed → no build-only release run. Docker server nodes: test-owned containers, this worktree's server package mounted read-only, fresh volumes. Migrations: data a released build wrote, faithful ledger.
- Environment: macOS arm64, Node 22.23.1, Docker 29.0.1; released image `autobyteus/autobyteus-server:beta` = 1.5.14-beta.7 (local; not pulled or retagged: other containers on this machine may use the tag).

## Persisted Data Transition Coverage Basis

- Decision: `Migration Required` (sealed `20261127_peers_to_node_keys`).
- Representative existing data: produced by the released build itself (three released nodes paired by invite text, switch on), not hand-written; `.env` as the release wrote it (switch line last, no final newline).
- Evidence planned: file shapes before/after (secrets redacted), `.env` bytes, file modes, the ledger row, `peerNodes` ("Pair again"), Pair again in one click, signed requests after, a second start changing nothing.
- Other released shapes (`role: "sandbox"`, `role: null`, rows without `peerSecret`) stay with the migration tests' synthesized fixtures (1.5.14-beta.7 predates sandboxes).

## Existing Durable Coverage Inventory

| Path / Test | Intent | Validity | Action |
| --- | --- | --- | --- |
| `tests/unit/remote-collaboration/peer-pairing.test.ts`, `peer-directory.test.ts`, verifier, migration tests | NAS-47…53, AC-005, migration | Still Valid | Reuse (IMP-03, IMP-07) |
| `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` | grant pairing, signing, Unpair | Still Valid | Reuse (IMP-07, 61/61 at b59628b4bf) |
| `tests/e2e/node-access/node-access-model.e2e.test.ts` and the rest of `tests/e2e` | the gate for every route | Still Valid | Whole suite (API-05) |
| `autobyteus-web/tests/e2e/nodes-docker-address-probe.mjs`, `remote-nodes-page-probe.mjs` | Manage Nodes | Stale (drive the removed switch) | Out of scope here: FU-661-02, rewritten in T-6 |

## Planned Cases

| Case ID | Criteria | Boundary | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R1 | all T-3 | typechecks, unit, web specs, selected e2e, two-server e2e | Reused | IMP-01…IMP-07 | ran on the reviewed commits; whole unit and integration rerun below where inputs changed after IMP-03 |
| API-01 | AC-005, AC-007, NAS-49…51 | Pair → Accept / Reject / Cancel across real servers over HTTP | Durable (new) | `tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts` PRQ-01…03 | only in-process before |
| API-02 | NAS-53, CR-001 | key conflict with/without a grant; grant from another node | Durable (new) | same file PRQ-04, PRQ-05 | over HTTP was open |
| API-03 | AC-011, REQ-012, D-3, D-4 | migration on data a released build wrote; Pair again | Temporary Probe | `probes/api-e2e/released-upgrade/*` | needs a released image and Docker volumes |
| API-04 | AC-004, CR-002, decision (b) | one click with Docker nodes | Temporary Probe | `probes/api-e2e/docker-one-click-probe.mjs` | needs containers |
| API-05 | gate, credentials | every e2e route | Existing Test | `env -i … pnpm test:e2e` | TESTING: gate change |
| API-06 | owner inputs | server unit + integration | Existing Test | `pnpm -C autobyteus-server-ts test:unit`; `test:integration:prepare`, `test:integration` | TESTING: required inputs of owners changed after IMP-03 |
| API-07 | GraphQL ops | demo coverage + iOS demo build | Existing Test | `mobileBuildChecks.spec.ts`; `prepare-demo-web.sh --build`; `build:mobile-web` | TESTING |
| API-08 | build input | fresh-start build | Journey | fresh clone at b59628b4bf, frozen install, `build:electron:mac -- --arm64`, verify steps | `generated/graphql.ts` changed |

- Test progress log: `Yes` (`api-e2e-test-progress.md`).

## Durable Coverage To Add

| Case ID | Path | Why |
| --- | --- | --- |
| API-01, API-02 | `autobyteus-server-ts/tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts` | Pair by request and the key rule were proven only in-process; three real servers over HTTP keep them proven |

## Not Tested / Infeasible / Deferred

| Behavior | Reason | Risk | User-only? | Follow-up |
| --- | --- | --- | --- | --- |
| The Manage Nodes UI and its probes | T-6 (FU-661-02) | none for T-3's server behavior | No | T-6 |
| Private-network caller, machine check producer | T-4 | verifier's machine rule has no producer yet | No | T-4 |
| Sandbox pairing under node keys against Docker sandboxes | the host's sandbox spine needs the sandbox feature end to end; unit `sandbox-pairing.test.ts` covers it | Low | No | — |

## Investigation Decision

- Proceed: `Yes`. Durable coverage: `Yes` (one new file). Reroute: `No`.

---

# Round 2 — slice T-4 (private-network identity, discovery, relay route)

- Trigger: `/code_reviewer`, `code-review-report-t4.md` (CRR-005, Pass); handoff `implementation-handoff-t4.md` (IR-003, IR-004); module doc `autobyteus-server-ts/docs/modules/private_network.md`.
- **Commit under test: 1bd18104ff** (reviewed T-4 head, pushed by implementation). Runs in API/E2E's own clone `/tmp/661-api/clone4`.
- Basis: REQ-003…REQ-005, REQ-010 (relay route), REQ-018; AC-002, AC-003, AC-013 (two-computer parts: PoC 2a); contract §1 (`visible`, `visibleOnLocalNetwork`, `provides`), §2 `info`, §4, §4b, §5 machine rule; NAS-47, NAS-54; design DS-2, DS-3, DS-6 (relay half), DS-8, AR-003, AR-005.
- The real AutoByteus Network program does not exist (T-1, T-2, T-5). Its two faces are played by stand-ins: the role through an installed `provides: private-network` extension (its actions answer from a test-written file), and the program's relay and listener hand-over through `tests/helpers/fake-network-relay.ts` (CONNECT relay that writes the caller line into the other node's real caller socket). Everything else is the product.

## Changed Surface (T-4)

| Surface | Changed boundary | Repository evidence before this round | Gap closed here |
| --- | --- | --- | --- |
| Admission / gate | marked private-network connections; caller to the verifier | listener, gate and NAS-47 unit tests; Windows runner 7/7 | two running nodes, real caller sockets, a foreign machine with the right key (PN-05) |
| Extensions | `provides`, `ctx.privateNetwork`, one provider per role | extension unit tests | install through a real node's catalog and manager; second provider (PN-01) |
| Routes | `POST /rest/remote/info` (exempt), `GET /rest/private-network/relay` (owner) | node-info unit tests (inject) | over a real caller socket vs the TCP port; phone/unknown/502/409 on a running node (PN-02, PN-03) |
| Outbound | connector relay dispatcher for every sender | peer-connector unit (CONNECT stand-in) | pairing, availability, offers, delegation, messages and the run-view upgrade between two processes (PN-04, PN-07, PN-08) |
| Discovery | FoundNodes, local DNS-SD | found-nodes unit, gated mDNS on this Mac | Found through real servers (PN-03); gated mDNS rerun |
| Build | `undici`, `bonjour-service` in the lockfile; new workflow | — | fresh-start build; build-only release run (all five desktop targets bundle the new dependencies) |

## Planned Cases (T-4)

| Case ID | Criteria | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- |
| API-T4-R1 | T-4 behavior | Reused | IMP-T4-01…10 (typechecks, whole unit at 168b42bb24, integration, Windows run 45976524880, gated mDNS, two-server 61/61) | ran on the reviewed code; whole unit carries FU-661-04 (pre-existing) |
| API-T4-01 | NAS-47, NAS-54, AC-003, REQ-003/004/005, contract §1/§2/§3/§4, DS-3, DS-6 | Durable (new) | `tests/e2e/private-network/private-network-two-server.e2e.test.ts` PN-01…PN-08 (PN-08 gated on the scripted AGY runtime) | no two-server private-network e2e existed |
| API-T4-02 | REQ-018, AC-013 (this computer) | Existing Test (gated) | `RUN_LOCAL_NETWORK_MDNS=1 … local-network-mdns.integration.test.ts` | real multicast here; two computers are PoC 2a |
| API-T4-03 | gate, admission (TESTING) | Existing Test | whole `pnpm test:e2e` | the node's request gate and admission changed |
| API-T4-04 | owners' inputs | Existing Test | `test:integration` | the extension host and manager changed in 168b42bb24 after IMP-T4-04 |
| API-T4-05 | build inputs | Journey | fresh clone at 1bd18104ff, frozen install, `build:electron:mac -- --arm64`, verify steps | lockfile, `package.json`, `.github/workflows/**`, `generated/graphql.ts` changed |
| API-T4-09 | build inputs, packaging | Journey | `pnpm release:test --ref codex/autobyteus-661-private-network` (run 45990822513 at 1bd18104ff) | new runtime dependencies bundled for every desktop target |

## Durable Coverage (T-4)

- Add: `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts`.
- Update: `autobyteus-server-ts/tests/helpers/fake-network-relay.ts` gains `closeTunnels()` (a caller keeps and reuses tunnels; the e2e closes them before each measured step so a step must open its own).

## Not Tested (T-4)

| Behavior | Reason | User-only? |
| --- | --- | --- |
| The real program: Tailscale sign-in, listener, relay credential, machines and who-is, shared machines | T-1/T-2/T-5 (PoC 2a) | No |
| mDNS across two computers, Electron PAC through the relay route | PoC 2a; T-6 | No |
| Windows named pipe | reused: run 45976524880 (windows-2022) | No |

---

# Round 3 — slice T-2 (the AutoByteus Network program)

- Trigger: `/code_reviewer`, `code-review-report-t2.md` (CRR-008, Pass, no findings); handoff `implementation-handoff-t2.md` (IR-005).
- **Commit under test: autobyteus-network 290a655** (branch `codex/autobyteus-661-network-program`). Runs in API/E2E's own clone `/tmp/661-api/t2/net`. The node side is a built server at 0fffb7cabf (its product code is the reviewed T-4 head 1bd18104ff) in a separate clone `/tmp/661-api/clone5`.
- Basis:
  - the program's README (the interface contract for T-5);
  - design DS-2 (listener and hand-over), DS-6/DS-7 (relay), AR-005, and the role actions;
  - `pairing-contract.md` §1 (`<ip>:8000`) and §4;
  - accepted at CRR-004/005: port 8000 and the relay user `autobyteus`.
- Real Tailscale is PoC 2a (T-1); everything here runs against Tailscale's testcontrol, DERP and STUN on 127.0.0.1.
- What is new in this round: the testcontrol now runs in **a separate process** (probe `serve_test.go`), so the **built binary** (README build command, `-tags ts_omit_logtail`) can be driven as the server part will drive it, including by two real nodes.

## Changed Surface (T-2)

| Surface | Boundary | Repository evidence before this round | Gap closed here |
| --- | --- | --- | --- |
| Process: flags, exit codes, signals, stdin/stdout | the server part ↔ the binary | none (`cmd/` had no tests; `program.Run` was tested in-process) | the built binary as a process (B-01, B-09…B-14, K-01…K-06); durable `cmd/autobyteus-network/main_test.go` |
| Hand-over on `<ip>:8000` | tailnet peer → caller socket → node | handover_test (unit), program_test (in-process) | a separate process; the exact caller line; agreement with `machines` (B-05); no node behind the socket (B-08); real nodes (R-*) |
| Relay | node/desktop → 127.0.0.1 proxy → tailnet | relay_test (unit), program_test | the only TCP listener of the process; 407/403 matrix on the binary; nothing reaches loopback; IPv6; a closed port (B-02e, B-07) |
| Membership states and memory | the binary ↔ control | state_test, program_test | restart rejoins, leave forgets, expiry, `TS_AUTHKEY` ignored in a real process environment (B-10, B-12, B-13, K-01) |
| Privacy | the build | handoff T2-04 (`go version -m`) | which symbols are linked: `logtail.(*Logger).upload` absent from tagged builds on all five targets; `--verbose` log carries no key (K-06) |
| Whole system | node A → A's program relay → B's program :8000 → B's caller socket → B's gate | T-4 PN-* with stand-ins | R-01…R-07 with the real program, started by an extension from `ctx.privateNetwork` |

## Planned Cases (T-2)

| Case ID | Criteria | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- |
| API-T2-R1 | T-2 behavior | Reused | T2-01…T2-08 (vet, tests ×3, race, five builds, notices, gitleaks, CI 46012466184) | ran on 290a655 |
| API-T2-01 | repository checks | Existing Test | `go vet`, `gofmt -l`, `go test ./... -count=1`, `-race` in API/E2E's clone | rerun independently |
| API-T2-02 | DS-2, DS-6/7, role actions, README process contract | Probe | `binary-cases.mjs` against a separate testcontrol process (B-01…B-14) | the binary as a process |
| API-T2-03 | `useAuthKey`, secrets, env keys ignored | Probe | `authkey-cases.mjs` on a network that requires a key, binary started with `TS_AUTHKEY`, `TS_AUTH_KEY` and `--verbose` | the process environment |
| API-T2-04 | five platforms, privacy, notices | Journey | five release builds, `go version -m`, `go tool nm`, `tools/notices` | the build tag is the privacy guarantee |
| API-T2-05 | the whole system (reviewer's "most useful next") | Probe | `pn-real-program.probe.e2e.test.ts`: two built servers, each with an extension that starts the real program; program X | the node's gate and records fed by the real program |
| API-T2-06 | durable process tests | Durable (new) | `cmd/autobyteus-network/main_test.go`; program_test `AllOnline` | no process-level test existed |

## Durable Coverage (T-2)

- Add `cmd/autobyteus-network/main_test.go` to the program's repository. It builds the program with the release flags and covers:
  - flags and exit codes;
  - auth keys in the environment ignored;
  - the key absent from stdout and from the `--verbose` log;
  - stdout carrying only JSON lines;
  - exit 0 on stdin closed and on SIGTERM;
  - a restart rejoining by itself;
  - the release build tagged, with no logtail uploader linked.
- Update `internal/program/program_test.go`: the test control runs with `AllOnline`, and the peer must be reported `online`. The old comment said testcontrol has no Online; v1.106.1 has `AllOnline`.
- Not durable, on purpose: the two-node + real-program probe. It spans two repositories and a testcontrol process. Its durable home is T-5 (the extension's server part starts the program), where the same harness applies.

## Not Tested (T-2)

| Behavior | Reason | User-only? |
| --- | --- | --- |
| Real Tailscale: sign-in page, approval, ACLs, real `Online`, DERP across the internet, shared-in machines (`sharedBy`, account agreement) | PoC 2a (T-1); testcontrol cannot share machines | No |
| An unknown caller on :8000 | a real network names every peer; covered by `handover_test` (never dialed) | No |
| The new cmd test on Windows | not runnable on this Mac; vetted for windows; runs in CI at the next push | No |
| The `unreachable` state (20 s grace) | needs the control to vanish for 20 s; judgment constant (C-04), PoC checks 2 and 8 | No |

---

# Round 4 — slice T-2, change after review (IR-006)

- Trigger: `/code_reviewer`, CRR-010 (Targeted Delta, Pass); handoff `implementation-handoff-t2.md` § "Change after review".
- **Commit under test: autobyteus-network 417ddfa** (e3192a4, 417ddfa on top of 4d0d80b).
- Changed:
  - `internal/membership/network.go`: `sharedBy` from `AltSharerUserID`, else the owner's account when the peer's DNS name is outside `CurrentTailnet.MagicDNSSuffix` (or the legacy field); no suffix, nothing shared;
  - `cmd/autobyteus-network`: a build-tag constant, so an untagged build exits 1 before anything else;
  - the README (`machines`, Privacy).
- Node code is unchanged. It already had `mine = sharedBy === null && account === own`, now fed by the new `sharedBy`.

## Planned Cases (IR-006)

| Case ID | Criteria | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- |
| API-T2-11 | repository checks | Existing Test | vet, gofmt, `go test ./...`, `-race` (cmd, membership) at 417ddfa | the guard must not break the tagged process tests (4d0d80b) |
| API-T2-12 | three OSs | Existing (CI) | run 46359491043 | Windows run of the guard test and of 4d0d80b's process test |
| API-T2-13 | FU-661-06 | Probe | `guard-checks.sh`: untagged `--version` / no flags / every flag; tagged `--version` / no flags | the guard comes first and does nothing else |
| API-T2-14 | `sharedBy` | Probe | `shared-cases.mjs`: testcontrol `UpdateNode` gives B another tailnet's DNS name (the mark PoC 2a found); label boundary, letter case, back | testcontrol cannot share machines; the DNS name is exactly what the code reads |
| API-T2-15 | DC-098 `mine` on the node | Probe | probe R-08 on two real servers | the node's Found with the real program's new output |

## Not Tested (IR-006)

| Behavior | Reason | User-only? |
| --- | --- | --- |
| A machine really shared from another tailnet | testcontrol has no sharing; PoC 2a read it on the founder's tailnet | No |
| A tailnet without a MagicDNS suffix | testcontrol always sets one here; unit `TestSharedInNeedsAnotherTailnetsName` | No |

---

# Round 5 — slice T-7 (the access code)

- Trigger: `/code_reviewer`.
  - CRR-014: Pass after round 1's Local Fixes, commits 63fd1213e1 and 025024419c.
  - CRR-015: round 3, DEC-661-03 and the Windows fix; commits 8cab6e504b, 3f9f7d1940 and 17cb3dc5b8.
  - Handoff `implementation-handoff-t7.md`; plan `t7-plan.md`; DEC-661-03 (the Solution Designer's evidence decision on PowerShell on Windows: (b) on top of (a)).
- **Commits under test:**
  - Node, CLI and desktop: **025024419c**, the reviewed T-7 head, in API/E2E's clone `/tmp/661-api/t7/clone`.
  - Launcher: **17cb3dc5b8**, the reviewed round-3 head (wording and the PowerShell `Get-UsedPorts` fix), extracted with `git archive`.
  - Out of scope: the unreviewed T-6 commits. Parts a, b1 and b2 sit before T-7 on the branch and are in the clone. Parts c (3d623e3f54) and d are not in it.
- Basis:
  - UC-013, REQ-021;
  - `pairing-contract.md` §6;
  - NA-5/NA-10 (unchanged inside), NA-3, NA-7, NAS-55;
  - the Solution Designer's T-7 decisions 1 (a reachable address = one the node really listens on) and 2 (`setup-code` cut from the socket).

## Changed Surface (T-7)

| Surface | Boundary | Repository evidence | Gap closed here |
| --- | --- | --- | --- |
| Reachable address (`listensOn`, candidates, NA-3) | `--host/--port` through `server-runtime` → node-access | `listen-address.test.ts` (unit); test servers have no `listen` | the built server started with real `--host`: 127.0.0.1, 0.0.0.0, a LAN IP; this Mac's real Tailscale and LAN interfaces |
| NAS-55 routes | owner / phone / none | `access-code.test.ts` (in-process REST) | a built server with real credentials, including a phone made through Phone Access |
| Local control socket | an older launcher's `setup-code` | `local-control-socket.test.ts` | the built server's real socket |
| CLI | exit codes, own address, `--address` | unit (`node-access-cli-command`) | `dist/node-access-cli.js` against a running node and a stopped one |
| Docker launcher (bash) | launcher → real Docker → the node's socket | Python suites against a fake Docker | a real container from this branch's server: 127.0.0.1 with the note, the LAN with `--allow-local-network`, this Mac's Tailscale; a code used twice; an older node (the released image) |
| Docker launcher (PowerShell) | Windows | text contract; parse test skipped on the Mac | the pwsh parse in Linux; the PowerShell client JS run inside the real node; the Windows job run 46385497999 (DEC-661-03) |
| Docker e2e that pair through `access-code` | CLI inside a node container, sandbox pairing | gated suites | running-runs, github-private and sandbox-live with this branch's package |
| Desktop Needs-connecting | the app's checks before any request; the exchange | `accessCode.spec.ts`, `NodeAccessNotice.spec.ts` | the packaged app (isolated instance) against real Docker nodes |

## Planned Cases (T-7)

| Case ID | Criteria | Kind | Command Or Steps |
| --- | --- | --- | --- |
| API-T7-R1 | T-7 behaviour | Reused | the implementation's checks (server and web typechecks, units, guards, launcher suites) |
| API-T7-01 | NAS-55, socket, CLI, reachable address | Probe | `nas55-built-server.mjs` (N-01…N-19), built server at 025024419c |
| API-T7-02 | launcher suites | Existing Test | `python3 -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'` at 17cb3dc5b8 |
| API-T7-03 | PowerShell parse; PowerShell client | Probe (DEC-661-03 a) | pwsh 7 in `mcr.microsoft.com/powershell`; the `.ps1` client JS run inside the real node (L-04, L-07) |
| API-T7-04 | PowerShell on Windows | CI (DEC-661-03 b) | run 46385497999 (`docker-launcher-windows.yml`) |
| API-T7-05 | launcher against a real container | Probe | `launcher-real.sh` (L-01…L-08) with the guard shim |
| API-T7-06 | Docker e2e using `access-code` | Existing Test (gated) | running-runs, github-private, sandbox-live (this branch's package / image) |
| API-T7-07 | desktop Needs-connecting | Probe | isolated packaged app from the clone, over CDP, against two test-owned Docker nodes (current and released) |

---

# Round 6 — slice T-6 (Manage Nodes)

- Trigger: `/code_reviewer` CRR-019. Handoff `implementation-handoff-t6.md`. **Commit under test: 46c1160a6d.**
- Basis:
  - REQ-020 (the sections), REQ-021 (the app side of access codes), REQ-022 (Controlled by), UC-013/014;
  - 661's REQ-008/010/012/016/018/019 on the page;
  - DS-7 / AR-004 (the desktop's proxy);
  - the UI specs `extensions-ui-516` and `private-network-661`.

## Gaps and how they are closed (T-6)

| Behaviour | Repository evidence | Executed here |
| --- | --- | --- |
| Electron `PrivateNetworkProxy` in a packaged app | `privateNetworkProxy.spec.ts` (PAC text, login, apply) | a packaged instance whose embedded node joins through the real program on testcontrol: listed → relay (B's node ID through `/rest/remote/info`), unlisted → DIRECT, Off / program dead → DIRECT, in-app browser no PAC, another server's 401 gets no credential |
| Controlling a node at a private address | unit specs with a fake fetch | Add node with a code at 100.64.0.1:8000, and Found → Control, in the packaged app |
| Controlled by across two desktops; Revoke | server part c units, NAS-04 e2e | two packaged instances, three nodes |
| Create access code: shown, used, expiry | `NodeCodePanel` and `thisNodeAccessStore` specs | real nodes: loopback-only (hidden), 0.0.0.0, private address; "used" through another desktop's real exchange; expiry at 30 min (server and panel) |
| CR-T6-001 local address and Pair by address | store spec | a node on 0.0.0.0:<port>, real LAN IP, a colleague's Pair by address and Accept |
| "Paired before the update" / Pair again | `NodeRow` spec | real migrated data: the released image paired by invite, then this package |
| Sections, rows, Remove, Docker Guide | browser probes MN-01…08, ND-01…05 | rerun and judged |

## Not tested (T-6)

| Behaviour | Reason |
| --- | --- |
| Found on your private network → Pair with someone else's node, Asking to pair over the private network, with real accounts | testcontrol `AllNodesSameUser`; T-5 and the PoC (real tailnet) |
| zh-CN screens | the localization specs and audits cover the catalogs |
| `openUrl` opening a real https page | T-5 |

---

# Round 7 — slice T-5 (the Private Network extension)

- Trigger: CRR-020/023/025/026. Commits: workspace 5b4d6fda4a, `autobyteus-extensions` 56b006b, program 36ff2d7.
- Plan, in order:
  1. Install: placeholders, mismatch, the developer folder, binary only.
  2. The packaged desktop's page: sign-in through `openUrl`, auth key, Leave, log hygiene.
  3. The program lifecycle: crash and backoff, redaction, stop during start.
  4. Name escaping.
  5. REQ-017 `possiblyBlocked`, node and window side.
  6. Two nodes with the real extension.
- Method: a test-owned signed catalog; the developer program folder with a test wrapper that passes testcontrol's `--control-url` (the extension passes none); testcontrol with an `/online` switch (offline vs online peers).
- Not possible here: a real Tailscale sign-in and access rules (PoC phase C); opening a real https link (it would open the owner's own browser), so the bridge and Electron specs cover that.
- Stopped at F-T5-01 after step 2.

## T-6, Round 13 (API-REV-015, CRR-037)

- Gap found in Round 12 (F-T6-05): the overview resolver's `possiblyBlocked` (REQ-017) had no repository coverage, and NAS-08's owner case still expected the shape from before it.
- Durable coverage added in `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` (7c51154e41):
  - not joined → `possiblyBlocked: []`;
  - joined → the peers the reachability list holds, filtered to the peers still paired, under their current names. Mutation-checked.
- The expiry panel (REQ-021), which was not finished in Round 12, is covered by a packaged run (`probes/api-e2e-t6/expiry-start3.mjs`, `expiry-check2.mjs`).

## CR-661-01, Round 14 (API-REV-016, CRR-039)

- Moved code: REQ-017's words now live in `PrivateNetworkReachability.explain`. Durable coverage came with the fix (the `explain` case pins the reasons and both texts); no API/E2E test change was needed.
- Executable: the T-6 stack with the packaged desktop; the notice needs the real `private-network` extension and was not rerun (its input is verified, its web code unchanged).

## Post-merge semantic check — IR-010 (2ef65ec167)

- Delta d604252271..2ef65ec167 includes collaboration composition/GraphQL run handling and generated GraphQL, plus demo coverage inventory and equivalent NodeCodePanel font units. Private-network and node-access source are unchanged. Reuse earlier full-system product journeys only for unchanged boundaries; do not infer integrated relay/delegation from them.
- Existing `private-network-two-server.e2e.test.ts` remains valid: real built nodes, signed stand-in extensions and relay; scripted AGY PN-08 exercises merged collaboration through the private-network boundary. `pairing-requests-real-servers.e2e.test.ts` remains valid for real pairing. Run both against the merged build in a clean HOME; separately check restore evidence and demo/font checks. Full live provider and real Tailscale sign-in remain gated/not covered by these deterministic tests.
- Follow root TESTING.md and server/web AGENTS.md; isolate test HOME and process/data. Implementation's full-server run timed out and is not a pass; its isolated rerun alone does not establish cause. Its other checks may be reused only with inspectable evidence.
- CRR-041 requests restore and peer-run specifically. Also run scripted `own-stream-turns-read-once.e2e.test.ts` (stopped delegated run restore/reconnect) and `work-journal-restore-transport.e2e.test.ts` (journal regeneration), alongside gated PN-08. These deterministic cases do not prove a live-provider restore or performance timing.
- Executed independently at `2ef65ec167`: gated `remote-delegation-two-server.e2e.test.ts` (61/61, covering `/ws/peer-run` snapshot and peer-run restore), `os-file-event-probe.test.ts` (4/4; confirmed timeouts in implementation's full run were OS `fs.watch` contention, unrelated to 661) plus private-network/node-access/remote-collaboration server suites (50 files / 360 passed | 1 skipped), and web `codegen:check` + demo inventory / font-size audit / Nodes specs (12 files / 99 passed). No durable test changes needed.

---

# Round 16 — PoC phase C findings PC-F1, PC-F2 and merge 2 (IR-011, IR-012; CRR-043)

- Trigger: `/code_reviewer` CRR-043 (`code-review-report-pc.md`, Pass, no findings). Revision `API-REV-018`. Large / High.
- Commits under test: workspace **426d1b06e8** (merge of origin/personal to b835c56f5c, v1.5.15-beta.5, on top of PC-F2 7e06a756f2); `AutoByteus/autobyteus-network` **cd8421a** (PC-F1).
- Basis: `poc-report.md` Phase C (PC-F1, PC-F2); `implementation-handoff-pc.md`; `merge-semantic-check.md` → Merge 2; REQ-014; `pairing-contract.md` §3 case 1, §4; DS-3, DS-6/DS-7.
- Guidelines: root `TESTING.md` (server test isolation, "Clean environment elsewhere", gates, node credentials), `autobyteus-server-ts/AGENTS.md`, `autobyteus-web/AGENTS.md`; network program `.github/workflows/ci.yml` (`go vet`, `go test ./... -count=1`).
- **Safety rule (PM, 2026-12-01, until autobyteus-623):** every server of this round starts under `env -i` with an explicit allowlist (PATH incl. `/usr/sbin:/sbin`, HOME = a fresh temp folder, TMPDIR, USER, LANG and the run's own gates); no inherited `DATABASE_URL`, `ENABLE_*` or `*_API_KEY`; no database or data root under `~/.autobyteus`. Probes are launched under `env -i` too, so what they spawn inherits nothing. Build steps run under `env -i` with this agent's HOME (tool caches), start no server.

## What changed and the boundaries

| Change | Boundary | Existing durable coverage | Decision |
| --- | --- | --- | --- |
| PC-F1: program built with `ts_omit_peerapiserver`; guard refuses a build with the peer API server; listener step in `TestTheProcessAgainstTheTestNetwork` | network program process / OS sockets | `listeners_test.go`, `TestABuildWithThePeerAPIServerRefusesToStart` (new); CI 46578636079 | Still Valid; run on this Mac and mutation-check that the listener step sees the peer API listener |
| PC-F2 web: connector `pair` step reads both machines fresh and passes `forMachine` / `machine` | window → this node's GraphQL, window → other node's GraphQL, grant | `nodeCollaborationConnector.spec.ts`, `nodeCollaborationApi.spec.ts` (mocks) | Still Valid (unit); the gated integration test is the boundary proof |
| PC-F2 server: `PeerPairing.pair` asks first at the other's private address (`machineAddress`) through the relay | node ↔ node pairing over the relay | `peer-pairing.test.ts` PC-F2 case | Still Valid |
| PC-F2 end to end | window connector + two built servers + stand-in relays | `private-network-one-click-pair.integration.test.ts` (new, gated) | Still Valid; run, and mutation-check with the old connector |
| PC-F2 in the real product | packaged desktop's row Pair → embedded node → real program cd8421a on Tailscale's test network → B | none (phase C found it on real hardware) | Temporary probe (packaged app + test network; durable automation of a packaged app on testcontrol is not in this codebase's scope) |
| Test-network helper moved to `tests/e2e/helpers/private-network-test-network.ts` | PN two-server suite | PN suite (8 cases) | Still Valid; run gated |
| Merge: migration re-dated `20261201_peers_to_node_keys`, appended after 677's | released data at startup | `tests/app-data-migrations`, registry-order unit tests; `message-sender-upgrade.e2e.test.ts` (gated, 677) | Still Valid; run the upgrade suite on a **v1.5.15-beta.4** base (the last release before both 677 and 661), keep the data roots and check 661's ledger row and the converted peers too |
| Merge: `NodeRow.vue` 654 grid with 661's paired line | rendered Manage Nodes | `remote-nodes-page-probe.mjs` MN-01…08, **MN-P** | Still Valid; run all (MN-P never run) |
| Merge: ported suites pairing by grant | built servers | `message-sender-probe.mjs` (web), `message-sender-built-server`, `peer-runtime-switch-two-server`, `usage-limit-switch-peer-run`, `remote-delegation-two-server`, `pairing-requests-real-servers` | Still Valid; run |
| Merge: demo coverage (`GetPrivateNetworkMachines` listed), codegen | web build checks | `mobileBuildChecks.spec.ts`, `codegen:check` | Still Valid; run |

## Planned cases

| Case ID | What | Kind | Command / steps |
| --- | --- | --- | --- |
| API-PC-01 | PC-F1 on this Mac: vet, gofmt, `go test ./...` at cd8421a; mutation (release tags without `ts_omit_peerapiserver`, guard off) → the listener step fails | Existing + mutation | `env -i … go test ./... -count=1` in a clone of cd8421a |
| API-PC-02 | PC-F1 CI on three OSs | Reused (CI) | `gh run view 46578636079` |
| API-PC-03 | Server targeted suites: peer-pairing, private-network, node-access, remote-collaboration (unit + integration), app-data-migrations, architecture | Existing | `env -i … vitest run …` |
| API-PC-04 | Web targeted: nodeCollaboration, utils, settings/nodes specs, `mobileBuildChecks`, `codegen:check` | Existing | `vitest run …` |
| API-PC-05 | One-click Pair E2E (gated) + mutation with the old connector | Existing + mutation | `RUN_PRIVATE_NETWORK_E2E=1 … vitest run tests/integration/private-network-one-click-pair.integration.test.ts` |
| API-PC-06 | Built-server E2E: PN two-server (gated, 8), pairing requests, peer-host-refused, peer-runtime-switch, message-sender built server, usage-limit peer run, remote delegation (61) | Existing | `RUN_AGY_FAILURE_E2E=1 RUN_USAGE_LIMIT_PEER_E2E=1 …` |
| API-PC-07 | Upgrade of released data with both migrations: base v1.5.15-beta.4 | Existing (gated) + ledger read | `MESSAGE_SENDER_UPGRADE_BASE_APP=<beta.4 dist/app.js> MESSAGE_SENDER_UPGRADE_KEEP=1 …` |
| API-PC-08 | `remote-nodes-page-probe.mjs` MN-01…08 and MN-P | Existing probe | `node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs --output-dir=…` |
| API-PC-09 | `message-sender-probe.mjs` (ported to grant pairing) | Existing probe | `node autobyteus-web/tests/e2e/message-sender-probe.mjs --output-dir …` |
| API-PC-10 | The real product: packaged desktop (426d1b06e8) whose embedded node runs the real program cd8421a (release tags) on Tailscale's test network; it controls B (joined at a private address); the row's **Pair**; both records keep the other's machine (never null, never another machine), the pair and signed requests go through the relays; the program's TCP listeners are loopback only (`lsof`) | Temporary probe | T-6 stack (`probes/api-e2e-t6/t6-stack.probe.e2e.test.ts`) + `isolated-app` under `env -i` |

Not tested here (phase C round 2 on real hardware, next): a real Tailscale sign-in and tailnet; the receiver-side caller between two real machines; the streamed provider relay and the run view between them.

## Round 16 — what the run changed in the plan

- MN-P's screenshots showed a defect its assertions did not cover: This node's Private network sentence squeezed into a narrow column beside **Set up Private Network** at 800 px (F-PC-01). Decision: **Add Durable Coverage**. MN-P now also fails on any text of 40+ characters that uses under 40% of its card's width, at every size it visits; it flags only that element today. The fix is proven by MN-P going green.
- API-PC-10 needed no new mechanism: the T-6 stack probe and `isolated-app` ran unchanged under `env -i`; the row Pair probe is `probes/api-e2e-pc/pc10-pair.mjs`.
- Remote delegation's first run had 2 failures (RC-10, RC-57) during another agent's load test (load average up to 300); rerun of the whole file decides them.

---

# Round 17 — F-PC-01 fixed, UI-001 revised, CR-PC-02 (CRR-045, CRR-046)

- Trigger: `/code_reviewer` CRR-046 (Pass). Revision `API-REV-019`. Code commit **35f360dedb** (F-PC-01 fix 5922c13e52; UI-001 + CR-PC-01/02 35f360dedb). Large / High.
- Delta `426d1b06e8..35f360dedb` (outside tickets): web layout of 661's Manage Nodes parts (`PrivateNetworkCard`, `LocalNetworkFoundCard`, `PairByAddressPanel`, `AddNodePanel`, `NodeCodePanel`, `NodeList`, `ThisNodeCard`, `NodeRow`) switching by their card's width (container queries, 36rem / 56rem) instead of the viewport; `nodeRowStatus.ts`: an unpaired node's line has `fix: null` (information only; the `turnOn` fix and its label removed); server: three members only tests read removed (`local-network-announcer.ts`, `peers-to-node-keys-migration.ts`), their tests adjusted; new fixture probe `nodes-sections-layout-probe.mjs` + `fixtures/nodes-sections-layout.page.vue`; MN-P gained "one Pair per unpaired controlled row".
- Nothing in pairing, the connector, the network program, the relay or the migration's behavior changed: round 16's API-PC-01/02/05/06/07/09/10 still hold (Reused; `git diff --name-only 426d1b06e8 35f360dedb` touches none of the code they exercise, except the row's line, which API-PC-12 renders).

| Case ID | What | Kind | Command / steps |
| --- | --- | --- | --- |
| API-PC-03r | Server delta: private-network units (local network), app-data migrations incl. peers-to-node-keys, architecture | Existing | `vitest run tests/unit/private-network tests/unit/app-data-migrations tests/app-data-migrations/peers-to-node-keys tests/architecture` |
| API-PC-04r | Web delta: Nodes components, row status, list, access and network stores, localization; the localization and web-boundary guards (a message key was removed) | Existing | `vitest run components/settings/nodes stores/… localization`; `pnpm guard:localization-boundary`, `audit:localization-literals`, `guard:web-boundary` |
| API-PC-08 | MN-01…08 and MN-P (squeeze rule; one Pair per unpaired controlled row) | Existing probe (API/E2E-owned check from round 16 + UI-001's) | `node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` |
| API-PC-11 | The states MN-P cannot reach (This node not set up / not ready / joined, access-code panel, Asking to pair by address and over the network, Pair by address with two outgoing requests, both Found lists) at 800 px (Default, Extra large, en, zh-CN) and 1440 px | New probe (implementation's), judged here incl. screenshots | `node tests/e2e/nodes-sections-layout-probe.mjs` |
| API-PC-12 | The packaged desktop: a node added by address without a code is Needs connecting: only the notice's Connect, no row Pair, its line without a button; at 800 and 1440 px; then Connect with its code → exactly one Pair (the row's) and the line without a button | Temporary probe (desktop-only state) | `probes/api-e2e-pc/pc12-up.sh`, `pc12-needs-connecting.mjs` |
- Executed (round 17): all planned cases Pass. Plan changes: MN-P's squeeze rule counts wrapped text only (the fixture probe's 1440 px states showed single-line texts under 40% beside buttons, not squeezed); API-PC-12 does not press Connect by default (a fresh-HOME desktop that stores a credential reaches the macOS Keychain and prompts on the owner's screen).

---

# Round 18 — merge 4, delivery's base refresh (IR-016, IR-017; CRR-049, CRR-050)

- Trigger: `/code_reviewer` CRR-049 + CRR-050 (Pass), from delivery's `delivery-base-refresh-request.md`. Revision `API-REV-020`. Head **143bb50790**: merge 532a917b52 (origin/personal fb362a7e57: 685 Rounds C, D1, D2; 688 Part A), docs 3e8e1f30ba, CR-PC-03 (22 unused message keys removed, en and zh-CN).
- Rules for this round: the PM's corrected load rule (one heavy run at a time, `--maxWorkers=2`, `uptime` before each, no wait loops; narrower tests when the load is high); the safety rule (env -i allowlist, nothing under `~/.autobyteus`; a desktop only with `--use-mock-keychain` and a scratch HOME, FU-661-12; none is needed this round); the Solution Designer: don't repeat checks the implementation recorded for its own resolution.
- **Reused from the implementation's Merge 4 checks (`merge-semantic-check.md` → Merge 4, at 532a917b52):** frozen install, web and server typechecks, `codegen:check`, Nodes specs 96/96, the incoming web specs 263/263, the remote-nodes-page probe with MN-C2 270/270. The only commit after them, CR-PC-03, deletes message keys: it can break only text lookups, i.e. the web typecheck, the localization guards and rendered text. Those are rerun here; the rest is reused.

| Case ID | What | Kind | Command |
| --- | --- | --- | --- |
| API-M4-01 | CR-PC-03: web typecheck, localization and web-boundary guards, Nodes specs | Existing | `pnpm typecheck` (web), `guard:localization-boundary`, `audit:localization-literals`, `guard:web-boundary`, `vitest run components/settings/nodes --maxWorkers=2` |
| API-M4-02 | The add form in the real page: the whole remote-nodes-page probe (MN-01…08, MN-P, MN-C2), screenshots judged | Existing probe (delivery's request; also renders CR-PC-03's text) | `node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` |
| API-M4-03 | Overlap 1 (685 D2 "Owner of node <name>" on 661's pairing): two built servers paired by grant | Existing | `message-sender-built-server.e2e.test.ts` |
| API-M4-04 | Overlap 1: RC-35 family (a peer that did not start the run is refused; RC-34, RC-43 with it) on 661's signed peers | Existing | `remote-delegation-two-server.e2e.test.ts -t "RC-34|RC-35|RC-43"`; the whole file only if the filtered run cannot stand alone |
| API-M4-05 | Overlap 1 + 2 rendered on real paired nodes (phone + desktop): MSP-124, MSP-685-2, MSP-685-3 (a peer Team member run of beta: the paired-remote Team open path), MSP-105 (the Team-open race Round C fixed, 654 FU-007), MSP-688-1 (overlap 3) | Existing probe | `mobile-shell-probe.mjs --cases=MSP-105,MSP-124,MSP-685-2,MSP-685-3,MSP-688-1` |
| API-M4-06 | Overlap 3 (688 Part A): the conversation-order harness | Existing | `pnpm test:conversation-order` |
- Executed and re-scoped (round 18): after the owner's question, the needed set was decided from the diff (`481e728729..532a917b52` crossed with 661's own commits): only `AddNodePanel.vue` overlaps; CR-PC-03 came after the implementation's checks; the 685/688 cases that pair nodes had never run on 661's pairing. The RC-35 family, MSP-105, MSP-688-1 and the conversation-order harness were not needed (unchanged or not touching 661's code); the whole-file RC run was stopped.
