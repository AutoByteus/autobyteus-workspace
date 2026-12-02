# Code Review Report — autobyteus-661 build slice T-2 (the AutoByteus Network program)

Slice T-2's canonical report. T-3's is `code-review-report.md`, T-4's `code-review-report-t4.md`; all share `code-review-revision-record.md`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Design: `design-spec.md` (Ownership Map "AutoByteus Network program"; DS-2, DS-6, DS-7; AR-005; Data Contract role actions; build table T-2). Contract: `pairing-contract.md` §1 (address `<ip>:8000`), §4.
- Accepted earlier (CRR-004/005): port 8000; relay user `autobyteus`; the caller line `AUTOBYTEUS-CALLER {"machine","account","ip"}`.
- Implementation handoff: `implementation-handoff-t2.md` (IR-005)
- Current Code Review Revision ID: `CRR-010`. Round 2, `Targeted Delta Review` of the change after review (round 1, CRR-008, was a `Full Review` of 290a655).
- Round 2 scope: `git diff 4d0d80b 417ddfa` (e3192a4, 417ddfa; IR-006). It touches only `machinesFrom` (`sharedBy` for a shared-in machine), the log-upload build guard (`cmd/autobyteus-network/logupload_{guard,omitted}.go`, `main.go`), their tests and the README. No other path changed; round 1's checks carry forward.
- Code reviewed: repository `AutoByteus/autobyteus-network`, branch `codex/autobyteus-661-network-program`, commit **290a655** (clone `/Users/normy/autobyteus_org/autobyteus-network`). Not on `main`; no tag or release.
- All source read:
  - `cmd/autobyteus-network/main.go`;
  - `internal/{program,membership,handover,relay,control,callersocket}`;
  - the tests;
  - `tools/notices`;
  - `.github/workflows/{ci,release}.yml`;
  - `README.md`, the interface contract for T-5.
- I reran no checks. T2-01…08 ran on 290a655 (CI run 46012466184 on three operating systems).

## Routing Classification Review

- `Large` / `High`. Confirmed: the caller identity the node trusts, a local credential-guarded proxy, and a long-running network program.

## Upstream Behavior And Production-Path Basis Confirmation

- Behavior-basis status: `Confirmed`.

| Behavior | Status | Evidence |
| --- | --- | --- |
| DS-2: every connection on `<private ip>:8000` reaches the node with the caller the network proved | Confirmed | `tsnet.Listen(":8000")` is a tailnet-only, userspace listener. `handOver`: WhoIs on the connection's remote address (5 s) → `Preamble` (needs machine and ip) → dial the caller socket (5 s) → write the line → two-way splice with half-close. An unknown caller, or no node, closes the connection; the node is never dialed for an unknown caller. |
| Machine identity matches the node's records | Confirmed | WhoIs `Node.StableID`, `machines` `PeerStatus.ID` and `status` `Self.ID` are all the stable node ID. `program_test` asserts the caller line's machine equals the status ID, and the machine list's ID equals the peer's status ID (`program_test.go:305-325`). |
| DS-6/DS-7: relay on 127.0.0.1, per-start credential, private addresses only | Confirmed | Basic `autobyteus:<32 random bytes>`, `ConstantTimeCompare`; 407 with `Proxy-Authenticate`. `target()` accepts only IP literals in 100.64/10 and fd7a:115c:a1e0::/48 (no names, nothing looked up), for both CONNECT and the absolute form. `Proxy-Authorization` and `Proxy-Connection` are stripped before forwarding. The `Rewrite` form of `ReverseProxy` adds no `X-Forwarded-*`. Close ends tunnels (race fixed: no tunnel added after Close). |
| Role actions: status, machines, relay, signIn, useAuthKey, leave | Confirmed | `program.Run` handle; state table as in the handoff; `machines` leaves out sharee nodes; account is null for tagged machines; `sharedBy` from `AltSharerUserID` |
| Secrets never logged | Confirmed | `UserLogf` discarded (the sign-in link reaches only the server part); `TS_AUTHKEY` and `TS_AUTH_KEY` cleared; the key is taken only by `useAuthKey`, and a test asserts it never appears in output; the state folder is 0700 and `membership.json` 0600 |
| AR-005: Windows named pipe | Confirmed | `winio.DialPipeContext`; CI windows-2022 runs the program test through pipes |
| Release only on the founder's word | Confirmed | `release.yml` is `workflow_dispatch`. The version is regex-checked before use and passed by env. It tags and publishes only with `publish: true`, and refuses an existing tag or release. Archives are reproducible (`--sort`, `--mtime`, `zip -X`) with `THIRD_PARTY_NOTICES.txt` and `SHA256SUMS`. |

## Supported Product Scenario And Reachability Gate

| ID | Scenario | Validity | Use |
| --- | --- | --- | --- |
| S-1 | A tailnet machine connects to this node's :8000 | Supported Normal (DS-2) | Use |
| S-2 | The node and the desktop reach private addresses through the relay (CONNECT; absolute form for the desktop's `http://`) | Supported Normal (DS-6, DS-7) | Use |
| S-3 | A local process without the relay credential tries the relay | Supported Explicit Edge (the credential is the guard) | Use: 407 (tested) |
| S-4 | A binary built without `-tags ts_omit_logtail` runs on a real tailnet | Not a shipping path: release and CI builds and the README command all set the tag | Reject as finding; recommendation C-02 |

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-01 | The relay also serves absolute-form `GET http://…`, beyond the design's CONNECT | Reject. Deviation recorded; the reason holds. | Chromium sends absolute-form requests to a PAC proxy for `http://` and uses CONNECT only for TLS and WebSocket, so T-6 needs it. It has the same credential and target rule. The Solution Designer should note it in DS-7. |
| C-02 | "No log upload" (README) depends on the build tag. A plain `go build` binary would upload tsnet's logs (hostnames, tailnet addresses) to `log.tailscale.com` without saying so. | Reject as finding (no shipping binary lacks the tag). **Recommendation.** | Cheap guard: a `cmd/autobyteus-network` file with `//go:build !ts_omit_logtail` that refuses to start, with the reason (tests call `program.Run`, so they are unaffected). The README's promise would then hold for every binary, including local PoC builds. |
| C-03 | No licence for AutoByteus's own code | Reject (founder's decision) | Third-party notices are complete (`tools/notices`); the sibling repositories have none |
| C-04 | State judgments: a 20 s grace before `unreachable`; a 1 s stale-login-error window | Reject | Recorded judgments; PoC checks 2 and 8 test them. A wrong judgment only mislabels a transient state. |
| C-05 | `status` reports `joined` with no `machine` while reconnecting after a join | Reject | The node's role then answers "not joined" for pairing (`ownAddress` null) and FoundNodes skips nothing wrongly; transient |
| C-06 | Concurrent `signIn` and `useAuthKey` | Reject | No product goal for both at once (Principle 6) |

## Structural / Design Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Design health / ownership | Pass | One package per concern (membership, hand-over, relay, control, caller socket); `program` wires them; `main` reads flags only |
| Matches design and contract | Pass — one deviation recorded, reason holds (C-01) | DS-2 line format, port, relay user, states, machine fields |
| Spine clarity | Pass | Inbound: tsnet :8000 → WhoIs → caller socket → node. Outbound: node or desktop → relay → tsnet dial. |
| Boundaries | Pass | The core talks to the program only through stdin/stdout JSON, the caller socket and the relay |
| Interfaces | Pass | Typed replies; error codes (`BAD_REQUEST`, `UNKNOWN_ACTION`, `FAILED`, `INTERNAL`, `AUTH_KEY_*`, `ALREADY_JOINED`, `NO_SIGN_IN_LINK`); requests handled concurrently; a panic in one action fails only that action |
| Naming | Pass | — |
| Dependencies | Pass | tsnet v1.106.1 pinned; go-winio on Windows only; no other runtime dependency |
| Dead code | Pass | — |
| Tests | Pass | Unit: preamble, unknown caller never dialed, relay credential and targets (127.0.0.1, LAN, public, names refused), both forms, per-start credential, close. Program: the whole program against testcontrol (sign-in, approval, auth key, expiry, relay, hand-over). `-race` clean. |
| Release readiness | Pass | CI on three operating systems; five-platform builds; notices complete; gitleaks clean |

## Source File Size And Structure Audit

All new. Largest: `internal/membership/network.go` 412 lines (one owner: the tsnet member). The rest are ≤ 274. Pass.

## Legacy / Backward-Compatibility Verdict

- Not applicable (new program). Pass.

## Docs-Impact Verdict

- `README.md` is the interface contract for T-5 and the release notes. Consistent with the code.
- For the Solution Designer: record C-01 (absolute form) in the design's DS-7, and the no-log-upload choice (flagged by implementation).

## Review Scorecard

- Overall: 9.42 / 10 (average; not the decision rule)

| # | Category | Score | Why | Weak |
| --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.5 | Inbound and outbound paths are clear | — |
| 2 | Ownership & Boundaries | 9.5 | One package per concern | — |
| 3 | API / Interface | 9.4 | Strict JSON lines; codes | — |
| 4 | SoC & Placement | 9.4 | — | — |
| 5 | Structure Tightness | 9.4 | — | — |
| 6 | Naming | 9.4 | — | — |
| 7 | API/E2E Readiness | 9.3 | Whole program against testcontrol; CI on three operating systems | Real Tailscale is the PoC |
| 8 | Runtime Correctness | 9.4 | Identity and relay rules are correct; race fixed | Judgment constants (C-04) |
| 9 | No Legacy | 9.5 | — | — |
| 10 | Cleanup | 9.4 | — | — |

## Findings

None.

### Round 2 (CRR-010): the change after review

- **`sharedBy` for a machine shared into the tailnet** (Solution Designer's option (a), from the PoC 2a reading of the founder's tailnet).
  - Rule: `sharedBy` is the sharer when `AltSharerUserID` is set. Otherwise it is the owner's account when the peer's DNS name lies outside this tailnet's suffix (`CurrentTailnet.MagicDNSSuffix`, else the legacy field).
  - The comparison is lower case, ignores the trailing dot, and requires `"." + suffix`, so `nottail0347f8.ts.net` does not match.
  - With no suffix, or a peer without a DNS name, nothing is marked shared (a safe default).
  - A tagged shared-in machine keeps account and `sharedBy` null.
  - On the node, `FoundNodes.mine` requires `sharedBy === null`, so a shared-in machine is shown as someone else's, which is DC-098's "shared by <account>". No contract field changed.
  - Tested by `machines_test` (the shared-in peer exactly as Tailscale reported it) and `TestSharedInNeedsAnotherTailnetsName`. PoC check 3 still covers the hand-over's `account` agreeing for such a machine.
- **C-02 → FU-661-06: done.**
  - A build-tag constant makes an untagged build refuse at the top of `run()`, `--version` included, with exit 1 and the reason.
  - Tagged builds are unaffected, and API/E2E's process tests build with the tag.
  - Tested by `TestABuildWithLogUploadRefusesToStart` (`.exe` on Windows; CI 46359491043 green).
  - README "Privacy" now says an untagged build refuses to start.
- Remaining wording (not in this change): the README says the caller line carries the caller's IPv4, but a connection to an `fd7a:…` address carries IPv6 (API/E2E O-1). For delivery's doc sync.

## Follow-ups

- None added. C-02 is a recommendation for this ticket; implementation may take it now. C-03 is the founder's decision.

## Classification

- None: the review passes.

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` gets an informational notice.

## Residual Risks

- Real Tailscale behaviour (sign-in, approval, expiry, shared machines, `Online`, ACLs, relays) is PoC 2a (T-1). The tsnet pin v1.106.1 needs these tests and the PoC again on update.
- The log-upload guarantee depends on the build tag (C-02).
- For a shared-in machine, the hand-over's `account` (WhoIs `UserProfile`) and the machine list's `account` (`UserID`) must agree for the node's records (handoff; PoC check 3).
- No licence for AutoByteus's own code (founder).

## Latest Authoritative Result

- Review Decision: `Pass` (T-2 round 2, Targeted Delta Review of e3192a4 and 417ddfa)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.42 average, unchanged; every category 9.3–9.5.
- Recommended Recipient: `/api_e2e_engineer`, to rerun what the change touches: `machines` with a shared-in machine, and the untagged-build refusal.

## Failure-Origin Review (CRR-021): `signIn` during a restart's reconnect drops a valid membership

- Entry point: `API/E2E Failure-Origin Review`, from T-6 API/E2E.
  - Evidence (not yet committed): `evidence/api-e2e-t6/t2-signin-after-restart/` (`-slow.log`, `-slow-nosignin.log`, `-run1`, `-gap*`, `desktop-embedded-program-stdout-excerpt.log`).
  - Reproduction: `probes/api-e2e-t6/signin-after-restart.mjs` (the bare release-flag binary, testcontrol in its own process, a TCP forwarder delaying the control by 8 s).
- Failing scenario:
  1. A joined machine's program restarts, and the control is slow to answer.
  2. `status` = `joined` ("Connecting…").
  3. `signIn` right after `ready` returns a **new `loginUrl`** instead of `ALREADY_JOINED`.
  4. The state becomes `signedOut`, the relay to peers gives 0/502, and this lasts until the new link is completed.
- Control runs: without `signIn` the machine stays joined and reaches B. A clean restart, and gaps of 0, 3 and 45 s, give `ALREADY_JOINED`.
- Scenario basis: Supported Explicit Edge. The README contract says `signIn` gives `ALREADY_JOINED` while joined. Normal actions reach it: Off → On (or a node restart), with a sign-in on a view that is stale or still loading, or an automatic retry. It showed up in the packaged desktop after Off → On.
- **Origin: implementation defect (T-2, autobyteus-network 417ddfa).**
  - `membership.Status` reads `NoState`/`Starting` with a remembered membership as `joined` (`state.go:58-59`).
  - `SignIn` refuses only for backend `Running` (`network.go:310`). Otherwise it calls `StartLoginInteractive`, which starts a new login and rotates the node key: testcontrol shows a second, staged entry with the same StableID.
  - `UseAuthKey` has the same `Running`-only gate (`network.go:356`), so it can replace the membership the same way.
  - Two owners decide "joined": the state reading, and each join action's own check.
- **Earlier review gap:** yes. CRR-008 (C-05) saw `joined` with no machine while reconnecting, but did not cross-check that `signIn`/`useAuthKey` use the same rule as `status` against the README's `ALREADY_JOINED` guarantee. That was detectable in source.
- Classification: `Local Fix` (implementation, T-2 program).
- Required:
  - one rule for "this machine is a member": the one `status` uses, applied in `SignIn` and `UseAuthKey`. Refuse `ALREADY_JOINED` while the backend is `Running`, **and** while it is `NoState`/`Starting` with a remembered membership. That includes the `unreachable` reading after the 20 s grace, which is still a member that is only reconnecting.
  - Join actions stay allowed for `NeedsLogin`/`Stopped` (`notJoined`, `signedOut`, `expired`) and `NeedsMachineAuth`, as today.
  - A program test with the control delayed (as in the probe), for both `signIn` and `useAuthKey`: `ALREADY_JOINED`, and afterwards the machine is still joined and reaches its peer.
  - README: unchanged guarantee; it may say "also while reconnecting".
- T-5 note: the Private Network server part passes `signIn`/`useAuthKey` through, so the program fix covers it. The page offers Sign in only out of the network. T-5's round 2 should just confirm that it keeps no join logic of its own.
- Score note: Runtime Correctness for T-2 is lowered to 9.0 until the fix (CR-T2-001).

## Targeted Review of the CR-T2-001 Fix (CRR-024)

- Scope: autobyteus-network 36ff2d7 only (`internal/membership/{network,state,state_test}.go`, `internal/program/program_test.go`, README). Handoff: `implementation-handoff-t2.md` § CRR-021 round (IR-006a).
- Reran: `go test -tags ts_omit_logtail ./internal/membership/` ok; `TestJoinActionsRefusedWhileReconnecting` ok (25.5 s). CI 46413983779: Linux and macOS success; Windows and the build were still running at review time (no Windows-specific code changed).

| Check | Result | Evidence |
| --- | --- | --- |
| One "is a member" rule for both join actions | Pass | `isMember(backend, remembered)`: `Running`; `NoState`/`Starting` with a remembered membership (also past the grace, when the state reads `unreachable`); not for `NeedsLogin`, `Stopped` or `NeedsMachineAuth`. `SignIn` and `UseAuthKey` both gate on it, with a shared `alreadyJoined`. SignIn's later poll still refuses on `Running`. |
| Joining still allowed | Pass | notJoined, signedOut and expired (`NeedsLogin`/`Stopped`) and waitingApproval (`NeedsMachineAuth`) return false. Starting with no remembered membership returns false. |
| Test with the control delayed, for both actions | Pass | testcontrol behind an 8 s forwarder: after the restart, status is joined and both actions return `ALREADY_JOINED`; then the same machine ID and IP, no new node at the control, and the peer is reached through the relay. Implementation reports it fails with the old rule. |
| README guarantee | Pass | both rows say "also while it reconnects after a restart" |

### Observations (not findings)

- `stateOf` keeps its own switch and does not call `isMember`. The comment "the one rule … that `status` reads joined from" overstates it, but `TestIsMember` pins the two together for the reconnecting states.
- The only divergence is `Running` with an expired key: status reads `expired` while `isMember` is true. tsnet moves an expired key to `NeedsLogin` on its next state step (`ipnlocal/local.go:7311`, v1.106.1), so that window is transient. The behavior also predates this fix (the old check was `Running` too).
- Optional cleanup if this file is touched again: derive both from one function.

### Result

- Review Decision: `Pass`. CR-T2-001 is resolved.
- Recommended Recipient: `/api_e2e_engineer` (rerun `probes/api-e2e-t6/signin-after-restart.mjs` against 36ff2d7, and the packaged Off/On case); `/implementation_engineer` gets an informational notice.

## Failure-Origin Review (CRR-028): F-T5-01, a refused auth key blocks sign-in by link until restart

- Trigger: API/E2E T-5 round (API-REV-009, 6ad535dccf), on workspace 5b4d6fda4a, extensions 56b006b and program 36ff2d7. Evidence: `evidence/api-e2e-t5/key-then-signin.log`, `probes/api-e2e-t5/key-then-signin.mjs`, `evidence/api-e2e-t5/extension.log`.
- Observed:
  - page: Use an auth key (refused) → Sign in → "The network gave no sign-in link in time." on every try until Off/On;
  - bare program: join → leave → `useAuthKey` (made up) → `AUTH_KEY_REFUSED` → `signIn` → `NO_SIGN_IN_LINK` after 30.3 s;
  - after a restart, `signIn` gives a link.

### Origin: implementation defect in the T-2 program (Local Fix; earlier review gap)

- `internal/membership/network.go` `UseAuthKey` calls `n.client.Start(ctx, ipn.Options{AuthKey: key})`.
- In tsnet v1.106.1, `LocalBackend.Start` builds a **new control client with that key** (`ipn/ipnlocal/local.go:3455`, `controlclient.Options{AuthKey: opts.AuthKey}`). The client sends it with every registration (`control/controlclient/direct.go:650, 782`) until the next `Start`.
- On refusal nothing replaces that client. `SignIn` only calls `StartLoginInteractive` on the same client (`network.go`, SignIn), so every later sign-in registers with the refused key again. The control server refuses it and no auth URL ever comes: `NO_SIGN_IN_LINK`.
- On Tailscale's real service, a registration with a used, expired or foreign key is refused with an error, not an auth URL, so the same dead end is expected there (testcontrol only reproduces it more quickly).
- T-5's server part only passes the actions through, so the fix is in the program.
- Earlier review gap: CRR-008 and CRR-010 accepted "Start keeps the key for the next login" without tracing the key's lifetime across actions (a refused key stays in the control client).

### CR-T2-002 (Local Fix, implementation)

- Required: a refused (or abandoned) auth key never outlives its own `useAuthKey`.
  - `SignIn` must log in without a key: start a key-free control client, e.g. `Start(ctx, ipn.Options{})`, when the last start carried a key or always before an interactive login while not a member.
  - Or `UseAuthKey` restores a key-free client on every refusal and timeout path.
  - Implementation chooses; the first covers every path (refusal, timeout, error) with one rule.
- Keep:
  - `isMember` gates both actions (CR-T2-001);
  - `useAuthKey` after a `signIn` still works (its own `Start` replaces the client);
  - the key is never logged or echoed.
- Test (program, testcontrol): join → leave → `useAuthKey` (refused) → `signIn` gives a link, and completing it joins. Also refused key → a valid key → joined. A program test with the old code must fail.
- Then: my targeted review; API/E2E reruns `key-then-signin.mjs` and the page flow, then continues the T-5 round where it stopped.

## Targeted Review of the CR-T2-002 Fix (CRR-030)

- Scope: autobyteus-network 4d9d0f7 only (`internal/membership/network.go`, `internal/program/program_test.go`, README). Handoff: `implementation-handoff-t2.md` § CRR-028 round (IR-006b).
- Reran: `TestSignInByLinkAfterARefusedKey`, `TestAuthKeyAfterLeave`, `TestAuthKeyApprovalAndExpiry`, `TestJoinActionsRefusedWhileReconnecting`: ok (82 s). CI 46423839594: success.

| Check | Result | Evidence |
| --- | --- | --- |
| A refused, timed-out or abandoned key never outlives its `useAuthKey` | Pass, resolved | `SignIn` gives a still-open link again; otherwise `Start(UpdatePrefs: joinPrefs())` (a new control client without a key), then `StartLoginInteractive`. One rule for every failure path. |
| Second defect: after `leave`, a join used Tailscale's coordination server | Pass, fixed | Both join `Start`s give `joinPrefs()`, which matches tsnet's own start prefs (`tsnet.go:1027-1032`: Hostname, WantRunning, ControlURL; the program sets no RunWebClient or AdvertiseTags). ControlURL falls back to `TS_CONTROL_URL` as tsnet does. Production behavior is unchanged (Tailscale's server). |
| Kept | Pass | `isMember` gate; `useAuthKey` after `signIn` (`TestAuthKeyApprovalAndExpiry`); the key never logged or echoed (the new test checks the output) |
| Test guard | Pass | The sign-in helper requires the link to start with `control.BaseURL()+"/auth/"`, so no test can reach the real service unnoticed |

### Disclosure (recorded, not a finding of this change)

- Before this fix, any test that ran `leave` and then a join action talked to **login.tailscale.com**, not testcontrol:
  - implementation's runs of the new tests on the old code;
  - API/E2E's `key-then-signin.mjs` and the T-5 page's key-after-Leave step.
- The traffic was made-up test keys and a key-free registration. No account, no real key and no node were involved.
- API/E2E's F-T5-01 conclusion still holds: the key lived on in the control client. But its refusal there came from Tailscale's server.
- API/E2E should note this in its report and guard its probes the same way (check the link's or the error's host).

### Result

- Review Decision: `Pass`. CR-T2-002 is resolved.
- Recommended Recipient: `/api_e2e_engineer` (rerun `key-then-signin.mjs` and the page flow on 4d9d0f7, then continue T-5); `/implementation_engineer` gets an informational notice.
