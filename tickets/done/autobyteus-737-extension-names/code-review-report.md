# Code Review Report — autobyteus-737, round 2 (one private network, one extension per provider)

## Review Round Meta

- Entry point: Implementation Review (IR-002). Full review. Large / High, confirmed.
- This repository, branch `codex/autobyteus-737-extension-names`:
  - `462d4d0698`: the change;
  - `c674576c49`: the handoff names its commit;
  - both after the merge `8f0de7ddeb` (origin/personal) and `f457d1cb95` (SR-003/SR-004, ARCH-REV-002).
- Extensions repository `390eb8d` (worktree `autobyteus-737-extensions`). Program repository `c0ab487` (worktree `autobyteus-737-network`).
- Nothing is pushed in any of the three.
- Authority: requirements REQ-010…017 / AC-011…018 (`Approved`), design spec SR-003/SR-004, ARCH-REV-002 Pass.
- Round 1 (IR-001) had no source review: it took the direct route. This is the first code review of the ticket, so it is CRR-001.

## Production paths traced

| Path | Result |
| --- | --- |
| Migration 1, `20261206_extension_private_network_tailscale_id` (REQ-011) | **Correct, in the design's order.** Step 1 renames the folder, step 2 rewrites only the manifest `id` (atomically, mode kept), step 3 moves the `state.json` key in place (frozen reader and writer). Each step is recognized on a retry: target only → steps 2 and 3 finish a cut-short run. Both folders → `SUCCEEDED_WITH_WARNINGS`, both left. Neither → SKIPPED. A manifest that is unreadable or carries another id → FAILED, and step 3 does not run. `STARTUP_ONLY`. The runner starts it before `extensions.startEnabled()` (`server-runtime.ts` L172–190, L256–259). |
| Migration 2, `20261206_peer_private_network_provider` (REQ-012/013) | **Correct.** Only rows with a non-empty `machine` and an absent or null `provider` gain `provider: "private-network-tailscale"`, placed after `account`. The write is one atomic write that keeps the mode (else 0600). A file that is not JSON or has no list → FAILED, left byte-identical. No file → SKIPPED. A file with nothing to convert is not rewritten. |
| Registry and runner | Both migrations are appended last, with the classification comment. `requiredOnStartup: true` with no `holdsBackCapabilities`: `runPending` runs it, a failure is logged and gates nothing, and the next start retries it (deviation 2, below). |
| Peer store and directory (REQ-012) | **Correct.** `provider` is read and written. A row with a machine and no provider is left out of every read, with one `PEERS_WITHOUT_PROVIDER` warning per change in count. `write()` keeps those raw rows unless the same nodeId is written (deviation 4). `savePairedPeer` refuses a machine without a provider and the reverse (deviation 5). |
| Listener stamp → gate → verifier (REQ-015, NAS-47) | **Correct.** After the preamble, the listener asks `providerId()`. With none on, or a socket already closed, it destroys the connection. Otherwise it stamps `provider`, unshifts the rest, emits, and resumes. `ProvedCaller` omits `provider`, so the network program cannot claim one. The gate and `callerOf` carry it. The verifier refuses unless both `machine` and `provider` equal the record's (a caller without a network needs `record.machine === null`). A plain-address peer is unaffected. |
| Connector (REQ-016) | **Correct.** A route with a machine needs the relay, the lookup and a provider on the route. `providerId()` must equal the route's provider, or the result is unavailable with "`<name>` is not on" (installed or catalog name, else the id). Plain routes go direct, unchanged. |
| Pairing | **Correct.** `privateNetworkFor` needs a provider and its own address. `NetworkMachine {provider, machine}` flows through the probe and `answeringAddress`. Every `savePairedPeer` and `Pending` carries the provider from the stamp (incoming) or from the provider on (outgoing). Accept, reject, confirm and unpair route with `routeOf`/`routeOfRequest`/the peer record itself. |
| Found nodes, role, compositions, GraphQL | **Correct.** With no provider on, found-nodes asks no machine. The role's `providerId()` is `enabledProvider("private-network")`. The composition builds the role before the listener and wires `providerId`/`providerName` into the connector, the listener and pairing. `PeerNodeGql.provider` is added, and the web query and generated types follow (codegen:check clean, handoff). |
| Web (REQ-014, REQ-016) | **Correct.** `networkProviders` lists the installed items with the role (installing, updating and failed count). `networkExtension` = the one on, else the first installed (deviation 6). The card shows "Provider: {{name}}", or "No network provider is installed on this node." with "Install one in Extensions". It offers nothing to install. Extensions groups the role's items under "Network providers" (`#network-providers`), and the blocked notice moves with them. The paired row shows "Paired over {{name}}", plus "{{name}} is not on" only when the list is read and that provider is not the one on. `setup.lead/leadNone/action/actionNone` are removed with their last uses; en and zh-CN match the design's text table. |
| Extension 1.1.0 (`390eb8d`) | **Correct.** Folder and id are `private-network-tailscale`, `provides: "private-network"` unchanged, the version is 1.1.0, and the program is `autobyteus-tailscale` 0.2.0. Every pin is a `not-released-yet` placeholder, so installs refuse until release (never unchecked). The env var is renamed. `catalog.json` replaces the old entry (sha256 placeholder). The README states DEC-737-13 (app first, then catalog). The update test from 1.0.0 replaces `autobyteus-network` and keeps `state/` (AC-016). |
| Program rename (`c0ab487`) | **Pure rename.** `cmd/autobyteus-tailscale` files are 100% similar except the usage/logger strings. Also renamed: the module path, CI and release workflows, archive and SHA256SUMS names, the release title and the relay realm (the node sends only Basic credentials and never reads the realm). `--state-dir` keeps the membership. |

## Deviations (handoff "Key Decisions While Building")

| # | Deviation | Verdict |
| --- | --- | --- |
| 1 | Underscore migration ids | **Accepted.** It matches every registered id (`YYYYMMDD_snake`). |
| 2 | `requiredOnStartup: true`, nothing held back | **Accepted.** I read `runPending`: with `false` the migration would never run. A failure is logged and gates nothing, which is the design's intent. The design's §2 checklist still says `false`; that wording is the design's to update, and no code is involved. |
| 3 | Tests under `tests/app-data-migrations/<name>/` | **Accepted.** That is where every migration's tests live. |
| 4 | Store keeps left-out rows on write | **Accepted, and needed.** Without it, any write before migration 2 succeeded would drop the unconverted rows for good. That would break REQ-012's "the row is never changed". The reader still never uses them. |
| 5 | Directory refuses a machine/provider mismatch | **Accepted.** It enforces "together, or null together" at the one writer. |
| 6 | `networkExtension` falls back to the first installed | **Accepted.** It is the same as "the only one" for one provider, and only display picks among several. |
| 7 | Listener closes the connection when no provider is on | **Accepted.** It fails closed. Only a race with turning the extension off reaches it, and a caller without a provider could not be checked anyway. |
| 8 | Connector reason in server English | **Accepted.** That matches the other connector reasons. The row's localized `rowNotOn` is what the user reads. |
| 9 | Five earlier order tests list the two new entries | **Accepted.** Each order test classifies the migrations after it (CR-461-074). The edits only append the two ids, and `peers-to-node-keys`'s verifier key gains `provider: null`. |
| 10 | `chmod` on the temporary file | **Accepted.** It keeps the mode under any umask, and the tests assert it. |

## REQ-017 rename completeness

I reran the implementer's three scripts (`evidence/implementation/r2/rename-*.sh`) and my own case-insensitive searches for `autobyteus-network`, `AutoByteus Network`, `AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL` and `Private Network` across the three repositories. These are the only hits that remain:

- RELEASE.md 869/871/873/885, which wait for the founder's yes (DEC-737-12);
- "formerly `autobyteus-network`" history lines (GLOSSARY, module docs, both READMEs);
- the migrations' own released-id constant and their tests' released-shape fixtures;
- the role value `provides: "private-network"` and the slot's own name "private network", both correct by the design.

Agreed: **complete**, apart from the held RELEASE.md.

## Structural / Design Checks

- **Ownership.** One owner per fact:
  - the role answers which provider is on;
  - the connector alone decides routes;
  - the verifier alone decides admission;
  - the directory alone writes peers.
- **Placement.** `NetworkMachine` and `routeOf` sit beside `PeerRoute`, and every route is built through them. No caller assembles `{address, machine}` by hand any more.
- **Dead code.** `tsc --noUnusedLocals --noUnusedParameters` (with `--rootDir .`, so that semantic checks run) reports nothing in any changed source file. Two unused-local hits in changed test files are already present on the base (`node-info.test.ts` `os`, `standalone-remote-delegation.test.ts` `definitions`). The removed web texts have no remaining use.
- **Size.** No changed source file crosses 500 lines because of this change. `peer-client.ts` is 525 lines, as on the base (net 0 lines here).
- **Merge `8f0de7ddeb`.** A clean merge: `--remerge-diff` is empty. The implementer's full server and web unit runs are on the merged head, so the meeting points are covered. The e2e suites whose fixtures changed are API/E2E's.

## Checks I ran

- Under `env -i`, with HOME and TMPDIR in a scratch folder, I ran vitest on `tests/app-data-migrations`, `tests/unit/private-network`, the verifier, connector, store, directory and pairing tests: **92 files, 782 tests, all pass**.
- The unused-code `tsc` above, and the size count.
- The three rename scripts and my own searches.
- I reused the recorded results: server unit 1417/1418, web unit 1844, both typechecks at baseline, extensions repository 24/24, program `go test` and `go vet`.
- I read no keys, no `~/.autobyteus` and no `.env`. I made no network call, no tag and no push.

## Candidate findings not promoted

- **Migration 1, failure after step 1 (Hold, residual risk).** If step 2 or step 3 fails after the rename, the folder sits at the new id with the old package id or the old key. The manager then reads it as invalid until the next start, which finishes the run. That differs from the docstring's (and design §2's) "a failure leaves it working under its old id", which is true only for a step-1 failure. The realistic causes are:
  - a corrupt or foreign manifest, or a `state.json` that is not an object: these were already broken before the migration;
  - a transient I/O error on a small atomic write right after a successful rename, which heals at the next start.

  No change is required. The docstring could say "a failure after the rename is finished by the next start".
- **"Install one in Extensions" → `#network-providers` (Hold, for API/E2E to observe).** The Extensions page has no hash handling of its own, unlike `pages/integrations.vue`'s `focusLinkedCard`. Whether the link lands on the group or just at the top of the Extensions section depends on the router's default scroll and the settings scroll container. With the few extensions offered today the group is visible either way. Please note what the browser does.
- **Name uniqueness ignores left-out rows (Rejected).** It is contrived: the rows are only present until migration 2 succeeds, and a re-pair replaces them.

## Nits (no action required)

- Design §2's checklist still says `requiredOnStartup: false` and "a failure leaves the source as it is". The Solution Designer can align it with deviation 2 and the rename-first order whenever the design is next touched.

## Findings

None.

## Latest Authoritative Result

- **Pass** (CRR-001). Large / High. Next: `/api_e2e_engineer`:
  - the e2e suites whose fixtures changed (`private-network-two-server`, `node-access-model`, `provider-relay-peer` credential-proxy integration);
  - the released-shape data folder → new server → `private-network-tailscale` listed, on, and the update offered (design checklist 9);
  - AC-016 with the stand-in program;
  - the Nodes card and Extensions group in the browser, including the `#network-providers` landing;
  - NAS-47 (same machine through another provider refused).
- RELEASE.md stays unchanged until the founder's yes (DEC-737-12). The repository rename, the program and extension releases and the catalog run wait for his word, in the order app → catalog (DEC-737-13).
