# Implementation Handoff — autobyteus-661 Stage 2, build slice T-2: the AutoByteus Network program

The T-3 handoff is `implementation-handoff.md`; T-4's is `implementation-handoff-t4.md`.

## Upstream Artifact Package

- Design: `design-spec.md`.
  - Ownership Map: "AutoByteus Network program".
  - DS-2: the tsnet listener on :8000, and the caller socket with its preamble.
  - DS-6/DS-7: the relay.
  - AR-005: platforms; the named pipe through go-winio.
  - Build table T-2.
  - Role actions: status, machines, relay, signIn, useAuthKey, leave.
- `pairing-contract.md` §1 (the address `<ip>:8000`) and §4.
- Accepted at CRR-004/005: port 8000, and relay user `autobyteus`.
- The Solution Designer's direction (2026-11-27):
  - T-2 now; keep tsnet's BSD notices;
  - no release without the founder's word;
  - a test build for the PoC (local, or a workflow artifact) is fine.
- Repository: `AutoByteus/autobyteus-network` (public; `main` had only the README).
  - Clone: `/Users/normy/autobyteus_org/autobyteus-network`.
  - Branch `codex/autobyteus-661-network-program`, commit **290a655**, pushed. Nothing merged to `main`; no tag, no release.

## Change after review: "shared by" and the log-upload guard (2026-11-30)

**Commits e3192a4 and 417ddfa** (a Windows-only test fix: the guard test's binary needs `.exe`), on top of API/E2E's 4d0d80b; pushed. The Solution Designer asked for it from PoC 2a (option a) and bundled it with FU-661-06. Code review and API/E2E re-check only this change.

- **"Shared by": the evidence.** I read the founder's tailnet as this Mac's own Tailscale reports it (`tailscale status --json`, read-only). The machine shared in from `normywq@` (`NormyMac`):
  - has **no** `ShareeNode` and **no** `AltSharerUserID`;
  - its `UserID` is its owner, `normywq@`;
  - its DNS name keeps its home tailnet: `normymac.tail8d40f7.ts.net`.

  The founder's own machines are all under his tailnet's `MagicDNSSuffix`, `tail0347f8.ts.net`. So the DNS suffix is the mark.
- **What the program does:** `machinesFrom` sets `sharedBy` to:
  - the sharer, when Tailscale names one (`AltSharerUserID`);
  - otherwise the owner's account, for a peer whose DNS name is outside this tailnet's suffix (`CurrentTailnet.MagicDNSSuffix`, else the legacy `MagicDNSSuffix`).

  The UI's "shared by <account>" (DC-098) holds; no contract or UI change. Tests: `machines_test` (a shared-in machine as Tailscale reports it) and `TestSharedInNeedsAnotherTailnetsName`.
- **FU-661-06:** a build without `-tags ts_omit_logtail` refuses to start, `--version` included: exit 1, "this build could upload logs to Tailscale; build with -tags ts_omit_logtail". It is a build-tag constant checked in `run()`, so the package's own test binary is unaffected. Test: `TestABuildWithLogUploadRefusesToStart`. README Privacy and `machines` updated. FU-661-06 is removed from follow-ups.md.
- **Checks:**
  - `go test ./...`: all six packages pass, API/E2E's process test included;
  - `-race`: clean;
  - an untagged build exits 1 with the reason; a tagged build runs;
  - Windows builds; gitleaks clean;
  - CI: run 46358687603 (e3192a4) failed on Windows in the new guard test only (the binary lacked `.exe`); run **46359491043** (417ddfa) passed on ubuntu-24.04, macos-15, windows-2022 and the build job.

## Current Implementation Summary

A Go program, `cmd/autobyteus-network`, on Tailscale `tsnet` v1.106.1, in userspace. It never touches the computer's own Tailscale app. The interface contract is in the repository's `README.md`.

| Package | Does |
| --- | --- |
| `internal/membership` | The tsnet member. Its state lives in `<state-dir>/tailscale`, plus `membership.json` (whether this machine was joined, and its key expiry). |
| `internal/handover` | Every connection on `<private ip>:8000`: WhoIs, then the caller socket, then `AUTOBYTEUS-CALLER {"machine","account"\|null,"ip"}\n`, then a two-way splice with half-close. An unknown caller is closed and never dialed through. |
| `internal/relay` | The HTTP proxy on 127.0.0.1:0 (details below). |
| `internal/callersocket` | A Unix socket, or a named pipe (`winio.DialPipeContext`) on Windows. |
| `internal/control` | JSON lines on stdin/stdout. |
| `internal/program` | The wiring. `main` only reads flags. |
| `tools/notices` | Reads the binary's module list, then writes every module's licence text and Go's own. |

**Membership** (`internal/membership`):
- Sign-in by link: `StartLoginInteractive`, then the AuthURL.
- Auth key: `Start` with the key, then `StartLoginInteractive`. That is the only way that logs in with a key (probed); a refusal is the network's error after a 1 s stale-error window.
- The states:

  | Backend | State |
  | --- | --- |
  | Running | `joined` |
  | NeedsMachineAuth | `waitingApproval` |
  | NeedsLogin, never joined | `notJoined` |
  | NeedsLogin, joined before | `signedOut` |
  | NeedsLogin, key expired | `expired` |
  | Starting for more than 20 s | `unreachable` |
- The machine list comes from `Status`:
  - `sharedBy` from `AltSharerUserID`;
  - `account` null for tagged machines;
  - `ShareeNode` peers left out.
- `leave` signs out and forgets.

**Relay** (`internal/relay`):
- Basic `autobyteus:<32 random bytes>`, compared in constant time.
- Without it: `407` with `Proxy-Authenticate: Basic realm="AutoByteus Network"`.
- **Both** proxy forms. The design only says CONNECT, but Chromium sends absolute-form `GET http://…` to a PAC proxy for `http://` targets, and uses CONNECT only for TLS and WebSocket. So the desktop (T-6) needs both.
- Only private-network IPs (100.64/10, fd7a:115c:a1e0::/48). No names; nothing else is dialed (403).

**Protocol** (`internal/control`):
- Requests answered at the same time.
- `ready`, `status` and `machines` events.
- Error codes: `BAD_REQUEST`, `UNKNOWN_ACTION`, `FAILED`, `INTERNAL`.
- A fault (panic) in one action is that action's failure, not the program's end.

**Privacy and safety:**
- Built with `ts_omit_logtail`: tsnet would otherwise upload its logs to `log.tailscale.com`.
- `UserLogf` is discarded, so the sign-in link reaches only the server part.
- `TS_AUTHKEY` / `TS_AUTH_KEY` are cleared at start: a key comes only through `useAuthKey`, and is never logged or echoed (asserted in the test).

**Release** (`.github/workflows/release.yml`, run by hand):
- one commit; tests; five platforms `darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`, `win32-x64`;
- CGO off, `-trimpath`, reproducible tar options;
- each archive holds the binary, `THIRD_PARTY_NOTICES.txt` and the README; `SHA256SUMS` beside them;
- the archives are always the run's artifacts; it tags and publishes only with `publish: true` (founder's word).

**CI** (`ci.yml`): vet, gofmt, tests on ubuntu-24.04, macos-15 and windows-2022, and a build of all five platforms.

## Routing Classification (Mandatory)

- `Large` / `High`, unchanged: a long-running network program, the caller identity the node trusts, and a local credential-guarded proxy.
- Next recipient: `/code_reviewer`.

## Behavior Trace

| Behavior | Where | Proof |
| --- | --- | --- |
| Sign-in by link; `ALREADY_JOINED`; leave, then sign-in again | membership, program | program_test `TestSignInMachinesRelayAndHandOver` (testcontrol `RequireAuth` + `CompleteAuth`) |
| Auth key (invalid, refused at once, accepted), approval, expiry | membership | program_test `TestAuthKeyApprovalAndExpiry` (`RequireAuthKey`, `RequireMachineAuth`, `CompleteDeviceApproval`, `SetExpireAllNodes`); no key in the output |
| The states and their memory | `state.go`, `memory.go` | state_test (12 cases) |
| Machines: shared, tagged, offline, sharee, no IPv4 | `machinesFrom` | machines_test. testcontrol reports no `Online`; the program test checks name, ip, id, account |
| Hand-over with the proven caller | handover, program | handover_test (preamble, half-close, unknown caller never dialed); program_test (A's relay → B :8000 → B's caller socket names A's machine, account and ip; both proxy forms) |
| Relay credential and targets | relay | relay_test (407 without, wrong or other user; 403 for 127.0.0.1, LAN, public, names, outside 100.64/10; CONNECT both ways incl. IPv6; absolute-form without the proxy credential; a credential per start; Close ends tunnels) |
| Windows named pipe | callersocket, program | CI windows-2022: the program test through `winio` pipes (18.8 s, pass) |

## Checks Run

| ID | Check | Result |
| --- | --- | --- |
| T2-01 | `go vet ./...`, `gofmt -l .` | clean |
| T2-02 | `go test ./... -count=1`, 3 runs | all pass (program suite about 21 s) |
| T2-03 | `go test ./... -race` | clean. It found a WaitGroup Add/Wait race in the relay's Close, now fixed: tunnels register under a lock and none after Close. Then six more runs of the unit packages, clean |
| T2-04 | Builds: darwin arm64/amd64, linux amd64/arm64, windows amd64 | all build. Release flags: CGO off, `-tags ts_omit_logtail`; confirmed in `go version -m` |
| T2-05 | `tools/notices` on the release binary | 2395 lines; every module has a licence (tailscale.com's BSD included); none missing |
| T2-06 | Binary smoke | `--version` prints it; no flags exits 2 with the reason |
| T2-07 | gitleaks (dir and git history) before the first push | no leaks |
| T2-08 | CI run 46012466184 | success on ubuntu-24.04, macos-15, windows-2022 and the build job |

Fixed during the build, found by the tests:
- a nil `*views.Slice` passed into an interface (crashed `machines` for untagged peers);
- the expiry read as `signedOut`: the expiry now comes from `Self.KeyExpiry` in every state and from `SelfChange`;
- an auth-key refusal waited 30 s.

## Important Assumptions (please check in review)

- **No log upload** to Tailscale (`ts_omit_logtail`). Tailscale's support asks for those logs; AutoByteus doesn't send them. A product and privacy choice, flagged to the Solution Designer.
- **Licence of AutoByteus's own code**: none set. The sibling program repositories (voice runtime, extensions) have none either; the founder decides. Third-party notices are complete.
- **Reading the states**: `signedOut` versus `notJoined` rests on the program's own `membership.json`. `leave` forgets it, so a machine that leaves reads `notJoined`. `unreachable` comes after 20 s of connecting.
- **`sharedBy` and `account`** for a machine shared into the tailnet come from `UserID` / `AltSharerUserID` as Tailscale reports them. PoC check 3 shows the real values.
- **The release workflow** dispatches only once it is on `main`. Until then a PoC build is local (allowed by the designer).

## Known Risks

- **Status grace.** The 20 s before `unreachable` and the 1 s stale-error window are judgments. PoC checks 2 and 8 test them on real networks.
- **Stale caller sockets.** A path that exists but whose node is gone: the hand-over closes the connection and logs it.
- **Tailscale version pin.** tsnet v1.106.1: an update needs these tests and the PoC again.

## Downstream

- **T-1 PoC** with local test builds of this commit (darwin-arm64 for this Mac, linux-x64 for ryan-ai-linux).
- **T-5** (the extension's server part) builds on the README's contract.
- **T-6** (Electron) relies on the absolute-form proxy and the 407 challenge.

## CRR-021 round (CR-T2-001, Local Fix), autobyteus-network 36ff2d7

- **Defect** (API/E2E's F-T2 reproduction during T-6): after a restart with a slow control, `status` said joined ("Connecting…"). But `signIn` and `useAuthKey` refused only for backend `Running`, so a sign-in made a new login, rotated the node key and signed the machine out.
- **Fix:**
  - `membership.isMember(backend, remembered)` is the one rule: `Running`, or `NoState`/`Starting` with a remembered membership. That includes the `unreachable` reading after the 20 s grace.
  - `status` reads joined from the same inputs.
  - `SignIn` and `UseAuthKey` now refuse with `ALREADY_JOINED` while it holds (shared `alreadyJoined` error). `NeedsLogin`/`Stopped` and `NeedsMachineAuth` stay joinable.
- **README:** "`ALREADY_JOINED` while joined, also while it reconnects after a restart" for both actions.
- **Tests:**
  - `TestIsMember`: every backend state, and the rule agrees with `stateOf`.
  - `TestJoinActionsRefusedWhileReconnecting`: testcontrol behind an in-process TCP forwarder that delays new connections 8 s. Restart on the same state: `status` joined, both actions `ALREADY_JOINED`. With no delay again: joined as the same machine ID and IP, no new node at the control, and the peer reached through the relay.
  - The program test fails with the old Running-only rule (checked by putting it back temporarily: `signIn` returned a new link).
- **Checks:** `go test ./...`, all packages ok; gitleaks: no leaks. CI run **46413983779** (macOS, Linux, Windows) started on push.

## CRR-028 round: CR-T2-002, autobyteus-network 4d9d0f7 (pushed; CI run 46423839594 success)

- **The fix (the reviewer's preferred rule):** `SignIn` reuses a link that is still open. Otherwise it first starts a new control client without a key (`Start` with no `AuthKey`), then the interactive login. A key that was refused, timed out or abandoned never outlives its `useAuthKey`. The `isMember` gate on both actions is unchanged.
- **Found with it: the coordination server after `leave`.** `Start(ipn.Options{AuthKey})` gave no prefs. After `leave` (Logout), the new login profile used Tailscale's own coordination server, not the one the program was started with.
  - The first version of the fix showed it: the test's link came from login.tailscale.com.
  - In API/E2E's probe the made-up key, and the old `useAuthKey` after `leave`, went there too.
  - Both join `Start`s now give `joinPrefs()`, the prefs tsnet's own `Start` gives: hostname, `WantRunning`, and the control URL (the program's, else `TS_CONTROL_URL`, as tsnet chooses).
  - Production uses Tailscale's server anyway; this matters for any other coordination server and for the tests.
- **Tests (testcontrol, `internal/program`):**
  - `TestSignInByLinkAfterARefusedKey`: join, `leave`, a key the network does not take, then `signIn` gives the test network's link and completing it joins. The key is not in the output.
  - `TestAuthKeyAfterLeave`: key, `leave`, a refused key, then the valid key joins.
  - Both fail on the old code: `NO_SIGN_IN_LINK`, and the valid key `AUTH_KEY_REFUSED`.
  - The sign-in helper now requires the link to start with the test network's URL, so a test can no longer quietly reach Tailscale's service.
  - **Note:** the two runs on the old code, made to show the tests fail there, sent made-up `tskey-auth-kREFUSED…`/`kWRONG2…`/`kTEST2CNTRL…` test keys and a key-free registration to login.tailscale.com. They used no account, no real key and no real node; nothing else did.
- **Checks:** `go vet ./...`; `go test ./... -count=1` all pass (program 96 s); the release build with `ts_omit_logtail`; gitleaks no leaks; CI success.
- **Kept:** `useAuthKey` after `signIn`: its path changed only by the prefs (and `TestAuthKeyApprovalAndExpiry` still passes). The key is never logged or echoed.
- **README:** the `signIn` and `useAuthKey` rows.
- **For the Private Network extension (T-5):** no change. Its pin waits for program `v0.1.0`, which will include this.

