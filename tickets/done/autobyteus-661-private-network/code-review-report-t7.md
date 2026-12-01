# Code Review Report — autobyteus-661 build slice T-7 (the access code)

Slice T-7's canonical report; the other slices keep their own (`code-review-report.md` T-3, `-t4.md`, `-t2.md`). All share `code-review-revision-record.md`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements: `requirements-doc.md` (UC-013, REQ-021; corrected 2026-11-30)
- Contract: `pairing-contract.md` §6 (access code). Solution Designer's T-7 decisions (2026-11-30):
  - "reachable" means an address the node really listens on;
  - `setup-code` is removed from the socket (clean cut);
  - T-7 is built before T-6, then T-5.
- Implementation handoff: `implementation-handoff-t7.md` (IR-007); plan `t7-plan.md`
- Current Code Review Revision ID: `CRR-016` (round 4, the autobyteus-680 additions; round 3 was CRR-015, round 2 CRR-014). Round 2, `Targeted Delta Review` of 025024419c (IR-007a); round 1 (CRR-013) was a `Full Review` of 63fd1213e1.
- Round 2 scope: `build-studio-server.ts`, `extensions-composition.ts`, `docker/README.md`, `node_access_model.md` and `android_mobile_access.md` only. No other code changed; round 1's checks carry forward.
- Commit reviewed: **63fd1213e1** (local, not pushed), only. The commits before it (c7b7087fde, dbdbab8bcd, 30c3a30b01) are T-6 parts a, b1 and b2 and are reviewed with T-6.

## Routing Classification Review

- `Large` / `High`. Confirmed: a new form of the credential bootstrap (NA-5), an owner route, a local control socket protocol cut, and the cross-version launcher behaviour.

## Upstream Behavior And Production-Path Basis Confirmation

- Behavior-basis status: `Confirmed`.

| Behavior | Status | Evidence |
| --- | --- | --- |
| Code format (§6) | Confirmed | `abps_` + base64url JSON `{nodeId, address: host:port, setupCode, expiresAt}`, read strictly. The server, the desktop and the launcher's in-container client all use the same shape. |
| NA-5/NA-10 unchanged | Confirmed | `AccessCodeService` wraps `SetupCodeService.create()` (30 minutes, one use, a hash in memory). The code is printed only where it was asked for. |
| Create access code only for a really reachable address (decision 1) | Confirmed | `reachableAddressFor`:<br>1. the private-network address while joined;<br>2. `null` in a container;<br>3. otherwise a candidate address the server **listens on**: `listensOn(--host, address)`, where `0.0.0.0` means every IPv4 address, `::` means every address, a specific IP means only itself, and loopback or a host name means none.<br>Tailscale comes first, then the LAN only while it is allowed (NA-3). The listen host and port are exactly what `app.listen` receives (`server-runtime.ts:200,238`, default `0.0.0.0`). |
| Owner routes (NAS-55) | Confirmed | `GET /rest/node-access/access-codes/address` and `POST /rest/node-access/access-codes` (201, or 409 `NODE_NO_REACHABLE_ADDRESS`) under `/rest/node-access/*`, which is owner-only (NA-7). |
| Socket clean cut (decision 2) | Confirmed | It answers `access-code` with its parts; anything else, `setup-code` included, gets `UNKNOWN_REQUEST`; a failure in building the reply gets `FAILED`. |
| CLI | Confirmed | `access-code [--address]`; a malformed `--address` exits 2 (validated by reading the built code back); no address exits 1 with "Pass --address"; `setup-code` exits 2 with the pointer. `dist/node-access-cli.js` keeps its path. |
| Launcher (bash, PowerShell) | Confirmed | The in-container client builds the code from the socket's parts. The node's own address wins over the published one (Tailscale, else the LAN with `--allow-local-network`, else 127.0.0.1 with a note). An older node exits 3, and the launcher fails at once with "update it". Stdout holds only the code lines. |
| Desktop Needs-connecting | Confirmed | Malformed, expired, or another node's code (when the row's `nodeId` is known) is refused before connecting; the setup code inside is exchanged; a bare setup code is exchanged as is (decision B2). |
| Sandboxes | Confirmed | The in-sandbox script asks for `access-code` and keeps only the setup code. Sandboxes start from the host's own release image by default (`sandbox-settings.ts:19-24`), which answers `access-code`. |

## Supported Product Scenario And Reachability Gate

| ID | Scenario | Validity | Use |
| --- | --- | --- | --- |
| S-1 | An owner creates a code on the node's computer (CLI or launcher) and pastes it in AutoByteus | Supported Normal (UC-013) | Use |
| S-2 | An owner creates a code from the desktop for a node it controls (Create access code) | Supported Normal | Use |
| S-3 | A newer desktop connects a node still on an older server (prints bare setup codes) to update it | Supported Normal (node-update contracts C1–C4 exist so a desktop manages older nodes) | Use: decision B2's reason |
| S-4 | An older launcher with a newer node, or a newer launcher with an older node | Explicit Edge (decision 2; rule 9) | Use |
| S-5 | An owner pins `SANDBOX_IMAGE` to an image older than access codes | Unsupported (one release, rule 9) | Reject |

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-01 | `build-studio-server.ts`: 502 effective lines before this commit, 504 after (+2: the `listen` input and its pass-through) | **Promote → CR-T7-001** | The rule: a change that adds to a file already over 500 is this ticket's. The file went over 500 on this branch: base 486 → T-4 491 → the personal merge c28efc3e4e 502 (personal 497 plus 661's wiring). The two added lines are composition-root wiring and can't move, so the file needs a small split. |
| C-02 | Stale user instructions in docs this commit edits:<br>• `docker/README.md:310` "Get a setup code with `docker exec … node-access-cli.js setup-code --data-dir …`" (that command now exits 2);<br>• `node_access_model.md` NAS-34 (line 130) and the NA-4 status row (line 165) name `autobyteus-docker setup-code`;<br>• line 26 says the UI says "setup code". | **Promote → CR-T7-002** | This ticket's (stale lines in edited docs, removed command). Since there is a fix round, they go in it rather than to delivery's doc sync. |
| C-03 | Decision B2: the bare setup code is still accepted in Needs-connecting | Reject. Deviation recorded; the reason holds. | It is not a compatibility path in the protocol: the exchange route is unchanged, and the node-update contracts exist precisely so a newer desktop can connect, then update, an older node. T-6's Add a node takes access codes only. |
| C-04 | Decision 1 order: Tailscale, then LAN, then 127.0.0.1 | Reject | Follows the Solution Designer's rule (where another computer reaches the node). A same-computer desktop connecting over Tailscale works (NA-4 publishes there). |
| C-05 | Decisions 3–5 (exit 3; the CLI module split; the "Nodes > Add a node" text that arrives with T-6 in the same release) | Reject | Sound; the text refers to the same release |
| C-06 | The code's format exists in three places (server domain, desktop util, the launcher's in-container JS) | Reject | Three runtimes (Node service and CLI, browser, `node -e` inside an arbitrary container image) under one written contract (§6); the launcher must be self-contained. Tests on each side read the others' output (the launcher test decodes the code). |
| C-07 | S-5 (a pinned older sandbox image) | Reject | Unsupported (rule 9) |

## Structural / Design Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Design health / ownership | Pass | `AccessCodeService` owns the code over `SetupCodeService`. The reachable-address rule has one owner (the composition's `reachableAddressFor` with `listensOn`). The socket, the routes and the CLI only transport it. |
| Matches supplements | Pass | §6 fields; NAS-55; the Solution Designer's decisions 1 and 2 |
| Boundaries / dependencies | Pass | Routes are owner-only via the route table; the CLI goes through the socket only |
| Visible dependencies | Pass | `listen` passed in from `server-runtime` → `buildStudioServer` → `startNodeAccess`. `processPairingPrivateNetwork` is the read-at-use lookup accepted in CRR-004 (C-02). |
| Interfaces / naming | Pass | access code / setup code kept distinct (GLOSSARY) |
| Dead code | Pass | `requestSetupCode`, `SETUP_CODE_REQUEST` and the old CLI body are removed |
| File size | Pass (round 2) | 498 effective lines (CR-T7-001 resolved) |
| Docs | Pass (round 2) | CR-T7-002 resolved |
| Tests | Pass | `access-code.test.ts` (format, service, socket, CLI exit codes, REST NAS-55); `listen-address.test.ts`; the socket test (an older launcher's `setup-code` gets UNKNOWN_REQUEST); launcher Python (the real client JS against a real Unix socket, with the code decoded; older node exits 3); web `accessCode.spec.ts`, `NodeAccessNotice.spec.ts` |
| API/E2E readiness | Pass after the fixes | The Docker e2e with a real image and PowerShell on Windows are named for API/E2E |

## Source File Size And Structure Audit

| File | Before | After | >500 | Classification |
| --- | --- | --- | --- | --- |
| `src/compositions/build-studio-server.ts` | 502 | 498 (round 2) | Pass (round 1: 504, Fail) | CR-T7-001 resolved |
| `scripts/public/docker/autobyteus-docker.d/bash/commands.sh` | 333 | 370 | Pass | — |
| `scripts/public/docker/autobyteus-docker.d/powershell/Commands.ps1` | 273 | 310 | Pass | — |
| New server files (`access-code.ts` 38, `access-code-service.ts` 49, `listen-address.ts` 28, `node-access-cli-command.ts` 53) | 0 | small | Pass | — |

## Legacy / Backward-Compatibility Verdict

- Pass. The socket makes a clean cut (decision 2). The app's bare-setup-code input is a recorded deviation whose reason holds (C-03), not a protocol compatibility path.

## Docs-Impact Verdict

- `Yes`: NA-5, NAS-03/32/55, GLOSSARY, both READMEs and `android_mobile_access.md` are updated. CR-T7-002 lists the lines still stale.
- Release-notes material for delivery is in the handoff (the `setup-code` removal; updating launcher and nodes together).

## Review Scorecard

- Overall: 9.37 / 10 (average; not the decision rule)

| # | Category | Score | Weak |
| --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.4 | — |
| 2 | Ownership & Boundaries | 9.4 | — |
| 3 | API / Interface | 9.4 | — |
| 4 | SoC & Placement | 9.4 | The root is under 500; the extension inputs are owned by the extensions composition |
| 5 | Structure Tightness | 9.3 | — |
| 6 | Naming | 9.3 | — |
| 7 | API/E2E Readiness | 9.3 | — |
| 8 | Runtime Correctness | 9.4 | — |
| 9 | No Legacy | 9.4 | — |
| 10 | Cleanup | 9.4 | — |

## Findings

No open findings. Both are resolved in 025024419c (IR-007a).

- **CR-T7-001: resolved.**
  - The node's extension inputs (platform, desktop node, catalog source, `fetch`, `ctx.privateNetwork`) moved into `extensions-composition.ts` as `composeNodeExtensions(dataDir)`, a cohesive owner.
  - `build-studio-server.ts` goes from 504 to 498 effective lines: three imports and the wiring lines fewer, no line compressed.
  - Same call order and values; `composeExtensions` is unchanged for tests.
  - No import cycle: `private-network-composition.ts` does not import the extensions composition.
- **CR-T7-002: resolved.**
  - `docker/README.md:310` names `access-code --data-dir … --address <host>:<port>`, with the reason.
  - `node_access_model.md`: line 26 ("access code"), NAS-34 and the NA-4 status row (`access-code`), and also NAS-04 and NAS-33.
  - `android_mobile_access.md` updated.
  - The only remaining `setup-code` mentions in docs are the two intentional "replaces / formerly" lines (`docker/README.md:63,434`).

## Follow-ups

- None added.

## Classification

- None: the review passes.

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` gets an informational notice.

## Residual Risks

- Cross-version behaviour: an older launcher with a newer node gets "unknown command" (decision 2, rule 9). The release notes must say so (handoff material).
- An owner-pinned older `SANDBOX_IMAGE` cannot pair (S-5, unsupported).
- Not run here: the Docker e2e with a real image, and PowerShell on Windows (API/E2E).

## Round 3 (CRR-015): DEC-661-03 and the Windows `new-container` fix (IR-007b)

- Scope: `Targeted Delta Review` of 8cab6e504b, 3f9f7d1940 and 17cb3dc5b8 (pushed). 3d623e3f54 (T-6 part c) is not reviewed here.
- **17cb3dc5b8, the fix:**
  - `Get-UsedPorts` now does `return ,$ports`. PowerShell unrolled the returned `HashSet[int]`, so an empty set arrived as `$null` and one port as an `int`, and `Pick-Port`'s `.Contains`/`.Add` threw (`new-container` failed on Windows).
  - Its only caller (`Select-Ports`: `$used = Get-UsedPorts` → `Pick-Port`) needs the set itself, so the fix is complete and the right idiom.
  - The defect has been on `origin/personal` since autobyteus-402. Fixing it here at the Solution Designer's direction is in scope; FU-661-09 records it for the base.
  - Evidence: CI run 46385095852 failed before the fix (stack Pick-Port ← Select-Ports ← Start-Node ← New-Container); 46385497999 succeeded after.
- **8cab6e504b, the workflow, smoke and wording:**
  - `.github/workflows/docker-launcher-windows.yml`: `windows-latest`, `contents: read`, triggers narrowed to the launcher, its tests and the workflow. The parse step fails when the pwsh parse test is skipped.
  - The smoke runs the real `autobyteus-docker.ps1` in a child pwsh against a fake Docker. It first checks that `docker` resolves to the fake, so no real Docker, node or network is touched.
  - It covers `new-container` (127.0.0.1 with the note), `access-code`, `setup-code` → pointer, an older node (no wait, under 30 s), and `--allow-local-network` with the real `Get-NetIPConfiguration` address. Every check passes on the green run.
  - Wording: the launcher, CLI and docs now say "Manage Nodes > Add node > Access code" (the catalog's wording; `>` in launchers, `→` in CLI and docs).
  - ASCII: all six launcher `.ps1` files are pure ASCII now (checked), which Windows PowerShell 5.1 needs for BOM-less files.
- **3f9f7d1940:** the smoke prints the launcher's `ScriptStackTrace` on failure (diagnostics only).
- Findings: none. Follow-ups: FU-661-09 (the base defect), recorded by implementation.

## Round 4 (CRR-016): the autobyteus-680 additions (IR-007c)

- Scope: `Targeted Delta Review` of 28bd56dae2 and 4e1be003bc (pushed; from autobyteus-680's FU-001 and FU-002 by the Solution Designer). The T-6 commits 3d623e3f54 and 32125ac85c are not reviewed here.
- **28bd56dae2:**
  - The Windows workflow also runs on pushes to `personal`, with the same path filters.
  - The smoke adds `new-container` with one and two nodes already in the state, after the first with none. These are the three unrolled shapes of the port set (`$null`, an int, an array). Each new node must print its own code, and the three backend ports must all be present and differ.
  - Run 46390392083 passed (ports 58026, 58027, 58028; `--allow-local-network` 10.1.0.218).
- **4e1be003bc (TESTING.md):**
  - the "Docker launcher (offline)" row now says the PowerShell launcher is only parsed and text-checked there;
  - new row "Docker launcher on Windows" (the workflow and the local command);
  - new Rule 11: a PowerShell launcher change is proven by a passing Windows run, named in the report. It is numbered after rule 10, with no clash.
- The cherry-picked launcher line from 17cb3dc5b8 is unchanged; no change is asked.
- Findings: none.

## Latest Authoritative Result

- Review Decision: `Pass` (T-7 round 4, Targeted Delta Review; rounds: 1 Fail → 2 Pass → 3 Pass → 4 Pass)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.37 average, unchanged.
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - T-7 reviewed commits: 63fd1213e1, 025024419c, 8cab6e504b, 3f9f7d1940, 17cb3dc5b8, 4e1be003bc, 28bd56dae2.
  - The T-6 commits (c7b7087fde, dbdbab8bcd, 30c3a30b01, 3d623e3f54, 32125ac85c) are reviewed with T-6.
