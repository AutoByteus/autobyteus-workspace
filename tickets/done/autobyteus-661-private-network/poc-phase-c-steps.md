# Proposed phase C — real product, not yet run

Basis: `poc-plan.md`, `poc-report.md`; checks 4, 5 and 6. This is a proposed sequence for Solution Designer and founder, not permission to start. Check 10 (tailnet access rules) is excluded unless the founder explicitly agrees; no policy edits otherwise.

1. Confirm with founder the test window, permission for temporary test machines on his tailnet and exact isolated resources. Verify prior phase B cleanup and identify unused ports and names; do not touch the running real nodes, system Tailscale, existing containers, or `~/.autobyteus`. Build the desktop and server from the reviewed ticket branch; build the real Private Network extension and network program from their ticket branches, load them through a test catalog into isolated data directories. Use loopback/private-only bindings, no public exposure. Verify artifact identities and record versions. On Linux use an isolated test node and only explicitly selected nonconflicting ports/containers; coordinate remote setup through the authorized operator. Do not start before the step list is accepted.
2. Start the isolated Mac desktop/embedded node and Linux test node; install/enable the real extension through the test catalog. Verify the app is using test data and the actual program, not the PoC driver. **Founder:** complete the Tailscale sign-in/approval on each test node when prompted. Keep links, keys, node codes, credentials, and provider secrets out of chat, logs and screenshots; use the approved test vault if a provider is required.
3. Check 4: from each test node contact the other through its private address and record the actual caller identity as seen by the receiving product node. Exercise a local forged caller-header attempt against the isolated receiver; confirm it cannot impersonate another machine. Capture only sanitized status and identities needed for the evidence.
4. Check 5: in the built desktop use the isolated Linux node private address and verify actual window/node requests traverse the private-network PAC/relay and succeed. Separately test `ryan-ai-linux`'s existing system-Tailscale address remains DIRECT, without changing its system Tailscale; record route evidence, successful responses, and failures without credentials.
5. Check 6: pair the two test nodes through the product UI over the private network, accept on the other side, and verify signed requests, streamed provider relay and run view on a test run. **Founder:** perform any pairing acceptance and provider choice/authentication that requires his account. Use an existing permitted test provider; no live provider call until the required live gate and vault setup are checked. Record whether each subcheck passed; do not count a skipped provider call as a pass.
6. Optional check 10 only after separate founder agreement and a specific reversible rule and rollback plan are accepted: founder applies the temporary scoped test-only rule, verify blocked-node diagnosis, and founder restores the exact prior policy; verify restoration. Stop if that cannot be done safely.
7. Stop test app, node and program processes; remove only test containers, volumes, data and catalog artifacts. **Founder:** remove the phase C test machines from the tailnet and confirm removal. Verify real nodes and system Tailscale remain unchanged. Preserve only sanitized evidence and report pass/fail/untested separately; on failures return to the owning specialist rather than masking them.

# Phase C round 2 — a delta to round 1, not yet run

Basis: round 1's steps above and its report (`poc-report.md` → Phase C): check 4 passed except the receiver's record of the caller, check 5 passed, check 6 failed as PC-F2, PC-F1 found. Round 2 runs on the **merge-3 head** (481e728729 or later, after its code review passes) with **fresh test machines**. Check 10 stays excluded. **Nothing runs until the Solution Designer says go; the founder signs in only after merge 3's code review has passed.** The provider and the OK for live calls come from the Solution Designer before C2-5d.

Everything round 1 did stays, with these changes:

**Safety (PM rule, as in round 1's second half):**
- Every process on this Mac runs under `env -i` with an allowlist: PATH (node, pnpm, `/usr/bin:/bin:/usr/sbin:/sbin`), HOME (a scratch folder), TMPDIR, and `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` for the test desktop only. That includes the test desktop itself (`pnpm isolated-app start`), so its Electron main no longer inherits the shell's live variables. If the desktop cannot start under `env -i`, I stop and report; I don't widen the allowlist silently.
- Every server's database and data root are outside `~/.autobyteus`; the suites from 685 now refuse otherwise.
- On ryan-ai-linux every host command runs under `env -i PATH=/usr/bin:/bin HOME=/tmp` (as round 1's cleanup did).
- The Mac data root is short (`/Users/normy/abx661c2/`), so the node's local control socket stays under the 103-byte limit (round 1's environment note).

**C2-1 Build (allowed while code review checks merge 3).**
- Desktop from the merge-3 head (`pnpm build:electron:mac`).
- Linux image `abx661-test/autobyteus-server:<merge-3 head>`, built on ryan-ai-linux from that commit's source (round 1's kept build cache speeds it up).
- Network program from autobyteus-network **cd8421a** with `-tags ts_omit_logtail,ts_omit_peerapiserver`. Verify `go version -m` lists both tags; a build without them refuses to start.
- Extension 1.0.0 from autobyteus-extensions 5c6380a. A test catalog signed with a fresh key, as in round 1.
- Record every artifact's commit and sha256.

**C2-2 Start, install, sign in.**
- **Mac:** the isolated test desktop starts under `env -i` (with `AUTOBYTEUS_TEST_VAULT`, read-only, for C2-5) on free ports, data root `/Users/normy/abx661c2/mac`. Private Network is installed through Settings → Extensions.
- **Linux (operator):** the container `abx661-test-node-2`, hostname **`abx-test-linux-2`**, volume `abx661-test-data-2`, no published port. Its `.env` (see C2-5d) is written before the first start: the Mac test node's ID is read first.
- **★ Founder:** signs in to both tabs. Tab 1 adds **`macbookpro`** (the product names it after this computer's hostname again; his real Mac stays "normy's MacBook Pro"). Tab 2 adds **`abx-test-linux-2`**. Links never go into chat or a file.

**C2-3 PC-F1, the socket listing (new).**
- Mac: `lsof -nP -a -p <program pid> -iTCP -sTCP:LISTEN` shows only `127.0.0.1` (the relay). A LAN connect to any other program port is refused.
- Linux: `ss -ltnup` in the container shows only `127.0.0.1` TCP listeners for the program. There is no `%lo` peer API listener any more either.
- WireGuard's UDP sockets are listed and noted as the tunnel's transport (scope note in the T-2 handoff).

**C2-4 Check 5, short smoke.**
- The test desktop controls `abx-test-linux-2` with an access code served once. Its window opens.
- `resolveProxy` gives PROXY for its 100.x and DIRECT for `100.64.0.1` and a public address.
- The test app's network helper holds relay connections and none direct.
- Off → DIRECT is not repeated.

**C2-5 Check 6 in full, with check 4's receiver side.**
- **a. Pair.** In the test desktop, `abx-test-linux-2`'s row → Pair (one click). The records:
  - The Mac test node has `machine` = `abx-test-linux-2`'s ID and its account, at address `http://100.x:8000`.
  - The Linux node has `machine` = `macbookpro`'s ID (**not** "normy's MacBook Pro") and its account, at the Mac test node's private address. **This is check 4's receiver side.**
  - The Mac test node's own process has no direct connection to the Linux 100.x: only its relay.
- **b. Signed requests.** `peerNodeAvailability` both ways is `available`. Each node's relay carries its requests (lsof on the Mac; the program on Linux).
- **c. ★ Founder's provider choice and live-call OK**, relayed by the Solution Designer. The test vault has these keys: openai, anthropic (API key only), google AI Studio, deepseek, grok, glm, kimi. No live call before this.
- **d. Relayed node.**
  - The Linux node's `.env` gets `AUTOBYTEUS_PROVIDER_RELAY_PEER=<Mac test node ID>` and `AUTOBYTEUS_PROVIDER_RELAYS=<chosen relay>`. Its server restarts in the container, rejoins by itself and keeps the pairing.
  - The Mac test node holds the key only through the read-only test vault. No key is ever typed or shown, and none exists on Linux: its env and vault are checked by name only.
- **e. Streamed provider relay and run view, one short scenario** (about 2–3 small live calls):
  - In the Mac test desktop, a native AutoByteus agent on the Mac test node (the chosen provider's model) delegates one short task to an agent on `abx-test-linux-2` (`delegate_task` with `node`).
  - The Linux run's model calls go through the provider relay to the Mac node: the streamed reply arrives, and the Mac node's relay records them.
  - The Mac window shows the delegated run live (the peer run view over `/ws/peer-run`), and its reply comes back to the delegator.
  - Record pass, fail or untested for each part. A skipped provider call is not a pass.

**C2-6 Cleanup (as round 1's step 7).**
- Stop everything.
- Delete `/Users/normy/abx661c2`, the Linux container, volume, image and folder, and the received files.
- **★ Founder:** removes `macbookpro` and `abx-test-linux-2` from his tailnet.
- Verify his real nodes, both system Tailscales and `~/.autobyteus` are unchanged.
- Then propose a **targeted prune of only these builds' Docker cache** on ryan-ai-linux, for the founder's OK (the Solution Designer's earlier decision).

Report: `poc-report.md` → "Phase C round 2", with pass, fail and untested kept separate. A failure goes to its owning slice.
