# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (High risk); passed, ARCH-REV-002 on SR-003.
- Requirements doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network/tickets/in-progress/autobyteus-944-pair-over-local-network/requirements-doc.md`
- Investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network/tickets/in-progress/autobyteus-944-pair-over-local-network/investigation-notes.md`
- Solution revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network/tickets/in-progress/autobyteus-944-pair-over-local-network/solution-revision-record.md`
- Design spec (required on every route): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network/tickets/in-progress/autobyteus-944-pair-over-local-network/design-spec.md`
- Supplemental task artifacts: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network/tickets/in-progress/autobyteus-944-pair-over-local-network/solution-handoff.md`; `docs/design-cases.md` Case 64 (written by the Solution Designer, committed as found)
- Design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network/tickets/in-progress/autobyteus-944-pair-over-local-network/design-review-report.md`
- Architecture review revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network/tickets/in-progress/autobyteus-944-pair-over-local-network/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `N/A`

## Current Implementation Summary

A node reachable over both a private network and the local network is now listed in both Found lists, each row with that
network's address, and Pair and Control use the clicked row's address.

Server:
- Found lists: `foundNodes` is replaced by `foundOnPrivateNetwork` and `foundOnLocalNetwork`; the local list no longer
  leaves out nodes found on the private network.
- Announcement: TXT `addresses` (the node's local-network IPv4 addresses, no bridges or tunnels); a row takes its address
  from that list only. A look waits 1 s.
- Access code: optional `otherAddresses` (at most 8: the accepted local-network addresses). `create()` takes no address.
- New `GET /rest/node-access/local-network?address=` (`none` / `accepted` / `notAccepted`), answered by network admission.
- A node offers the addresses on the asked node's network first.

Web:
- Two Found queries; row keys per list; the local list is asked 5 times; one request per node across the lists.
- Add node and Control use a typed or row address only when the code names it; "join first" goes by the address used.
- One-click Pair follows the node's address: on a local network of this node it pairs there, asking to allow it first.
- Pair buttons wait for this node's answer, with a busy state and the failure shown where a pair failure shows.

- Implementation cycle: `Initial`
- Implementation revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-pair-over-local-network/tickets/in-progress/autobyteus-944-pair-over-local-network/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001` to `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A` (AR-007, Low, done in passing)

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 18 server and 21 web source files (design estimate 15 and 14), all
  in the planned owners; the access code (owner access) and the peer pairing route changed as the design said. No new
  subsystem, stored shape or migration.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. Pairing messages, admission's decisions, peer record fields and the
  Docker launcher are unchanged (`localNetworkOf` asks admission a question and changes no decision).

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | A node on both networks is in both lists, each with that network's address, also after its address changes | `private-network/found-nodes.ts` (`onPrivateNetwork`, `onLocalNetwork`), `local-network-{mdns,announcer,browser}.ts`, web `privateNetworkNodesStore.ts`, `LocalNetworkFoundCard.vue` | Done |
| UC-002 | Pair from a local row pairs over the local network | `peer-pairing.ts` `ownAddresses(toward)`, `server-address-candidate-service.ts` | Done; two built servers (PN-11) |
| UC-003 | Control from a local row uses that address | `node-access-composition.ts` `reachableAddressesFor`, `access-code.ts`, web `useAddWithAccessCode.ts` | Done; refused when the code does not name it |
| UC-004 | One-click Pair follows the node's address | `network-admission.ts` `localNetworkOf`, `GET /rest/node-access/local-network`, `nodeCollaborationConnector.ts`, `nodeChangeDialogStore.ts`, `NodeRow.vue` | Done; own-address and accepted routes against two built servers |
| UC-005 | The local list is looked for repeatedly | `lookOnLocalNetwork` (5 asks, stops with the card), `LOCAL_BROWSE_WAIT_MS` | Done |
| UC-006 | Pair over a network this node does not accept asks first | `needsLocalAllow` asks the node | Done |
| UC-007 | The last click decides while a request waits | `requestPair` cancels the node's request under the other key; the other row's Pair is disabled while one is reaching | Done |
| UC-008 | Add node accepts any address the code names; a typed address is kept | `AddNodePanel.vue`, `utils/accessCode.ts` `accessCodeAddressFor` | Done |
| UC-009 to UC-011 | Preserved: private-network pairing, pair by address, "Needs connecting" rows (their own address, DEC-007) | `NodeAccessNotice.vue` ("join first" by the row's address) | Preserved |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Server: `src/node-access/`, `src/private-network/`, `src/compositions/node-access-composition.ts`,
  `src/server-addressing/server-address-candidate-service.ts`, `src/remote-collaboration/`
- Web: `stores/privateNetworkNodesStore.ts`, `stores/nodeChangeDialogStore.ts`, `services/nodeCollaboration/`,
  `components/settings/nodes/`, `utils/accessCode.ts`, `composables/useAddWithAccessCode.ts`
- Docs: web `docs/settings.md`; server `docs/modules/{private_network,remote_collaboration}.md`,
  `docs/design/node_access_model.md` (NA-5, NAS-55); `GLOSSARY.md`

## Important Assumptions

- A node's local-network addresses are what `NodeNetworkService` classifies as local network. A computer whose local
  interface is not classified so announces nothing and is not listed.
- Judgment calls inside the design, for the reviewer:
  - `NodeNetworkService.localAddresses()` is a small addition not in the file mapping (one place reads the addresses for
    both the announcer and the access code).
  - The Add form shows "code read" only for an address the code names. The design's wording would also show it for a
    typed address the code does not name, which Add refuses (seen in the rendered check: a green "will control it"
    beside the refusal). `accessCodeAddressFor` is the one matching rule for the form and the composable.
  - The local row's Pair is also disabled while the private row is asking (the design's walk says "the other row").

## Known Risks

- A node on an older release does not announce `addresses`, so it is not in "Found on your local network" until it is
  updated (design: rejected compatibility, rule 9). Pair by address still works. Worth saying in the release notes.
- When a node is asked by a host name, its offered addresses keep today's order (design), so it may record the other
  network's address.
- R-3 (accepted in investigation): two sites with the same private numbering can make one-click Pair try the local
  address and fail; nothing is saved.
- R-2: Wi-Fi that blocks multicast shows no local rows.
- Not exercised on two computers, on Windows, on WSL NAT or in a packaged desktop app. Two nodes on one computer are
  never on each other's network, so the accepted-local-network route (AC-010) supplies that one answer.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `Duplicated Policy Or Coordination`, with a chosen address that later steps ignored
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (small)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the once rule is gone from server and page; the accepted-network fact is asked of its owner.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (`otherAddresses` is left out when there are none; that is the
  format, not a second path)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (`foundNodes`, `FoundNodesGql`,
  `create(address)`, `listedNodeIds`/`alreadyListed`, `localShown`)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (largest
  `peer-pairing.ts`, 494 non-empty lines, +3 net; no source file with a delta over 220)
- Notes:

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: no stored shape changed
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No new dependency. No lock file or `package.json` change.
- `autobyteus-web/generated/graphql.ts` is regenerated, which makes this a build-input change (TESTING.md, fresh-start
  build): check IMP-21.
- The server build and the integration preparation leave untracked `dist/` folders (Brief Studio and application SDK
  packages) in the worktree; they are not committed.

## Test Impact Plan

Written before the source change (base `3060fe3960`).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `remote-collaboration` | Found lists, local browser and announcer, pairing's offered addresses, Nodes page parts, one-click route | — |
| `node-access` | Access code, reachable addresses, address order, admission's new answer, one new route, CLI and control socket | — |
| `computers` | Only `computer-kept.test.ts`: it formats access codes (search hit) | 3 (shape of a record) |
| `phone` | Only `phone-list-surface.e2e.test.ts`: it names `foundNodes` (search hit) | 3 |
| `build-release` | Only `mobileBuildChecks.spec.ts`: GraphQL operations change (demo coverage) | 5 |
| `web-shell` | Localization checks for the changed texts | — |
| `others` | Always | — |

Unaffected areas:

- No agent execution, run, history, tool or prompt code changes: every `*-runtime` group, `agent-runs`, `streaming`,
  `conversation-view`, `composer`, `run-settings`, `teams`, `orgs`, `collaboration`, `run-history`, `restart-resume`,
  memory, projects, files, terminal, application and `ts-*` groups.
- No startup order, migration or persisted shape changes (compositions only pass two more dependencies):
  `server-lifecycle`, `migrations`.
- The Docker launcher is unchanged and reads only the socket fields it knew: its tests under `scripts/tests/`.
- `remote-access` (phone pairing codes): no test there names a changed name or owner.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `foundNodes`, `FoundNodes*`, `localShown`, `typedAddress`, `needsLocalAllow`, `LOCAL_BROWSE_*`, `listedNodeIds`, `alreadyListed`, `reachableAddress` | `git grep -n -E "<names>" -- ':!tickets' ':!*.md'` | `found-nodes`, `local-network`, `private-network-resolver`, `access-code`, `private-network-test-network.ts`, `private-network-two-server.e2e`, `phone-list-surface.e2e`, web `privateNetworkNodesStore`, `useAddWithAccessCode`, `AddNodePanel`, `NodeSections`, `accessCode` specs |
| `formatAccessCode`, `readAccessCode`, `AccessCodeService`, `abps_`, `ownAddresses`, `listCandidates`, `NetworkAdmission`, `privateNetworkPairRoute` | same, over server tests, web tests, `test-support`, `scripts/tests` | adds `computer-kept`, `network-admission`, `peer-pairing`, `server-address-candidate-service`, three Docker e2e readers of a code. The `listCandidates` hits under `agent-collaboration/` are another service |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| server `unit/private-network/found-nodes.test.ts` | remote-collaboration | Needs Update | AC-001, AC-002 | Stated the once rule (the reproduction); two methods |
| server `unit/private-network/local-network.test.ts` | remote-collaboration | Needs Update | AC-013, AC-014 | One wait; address from TXT; announcer follows addresses |
| server `unit/private-network/private-network-resolver.test.ts` | remote-collaboration | Needs Update | AC-001 | Two queries |
| server `unit/server-addressing/server-address-candidate-service.test.ts` | node-access | Add | AC-005 | `toward` order |
| server `unit/remote-collaboration/…/peer-pairing.test.ts` | remote-collaboration | Add | AC-005 | Offered addresses toward the asked one |
| server `unit/node-access/access-code.test.ts` | node-access | Needs Update, Add | AC-008 | Two address fields; no `create(address)` |
| server `unit/node-access/network-admission.test.ts` | node-access | Add | AC-010, AC-011 | `localNetworkOf` |
| server `unit/node-access/` reachable addresses | node-access | Add | AC-008 | No test of the composition's choice exists |
| server `unit/computers/computer-kept.test.ts` | computers | Still Valid | AC-008 | Kept computer's code has one address |
| server `integration/private-network/local-network-mdns.integration.test.ts` | remote-collaboration | Needs Update | AC-014 | TXT addresses; gated, test-only type |
| server `e2e/helpers/private-network-test-network.ts`, `e2e/private-network/private-network-two-server.e2e.test.ts` | remote-collaboration | Needs Update, Add | AC-004 | New query; a local-address case with `--host 0.0.0.0` |
| server `e2e/node-access/phone-list-surface.e2e.test.ts` | phone | Needs Update | — | Operation names |
| server `e2e/node-access/node-access-model.e2e.test.ts` | node-access | Still Valid | — | No rule it drives changes |
| Docker e2e readers of a code (`codex-login-token-relay-docker`, `github-private-repository-docker-node`, computer live suites) | — | Still Valid | AC-008 | Read `address` and `setupCode`, both unchanged |
| web `stores/__tests__/remote-collaboration/privateNetworkNodesStore.spec.ts` | remote-collaboration | Needs Update, Add | AC-001, AC-012, AC-013 | Lists, row keys, repeated looks |
| web `stores/__tests__/remote-collaboration/nodeChangeDialogStore.spec.ts` | remote-collaboration | Add | AC-011 | The held prompt |
| web `services/nodeCollaboration/__tests__/nodeCollaborationConnector.spec.ts` | remote-collaboration | Add | AC-010, AC-011 | Route by this node's answer |
| web `composables/__tests__/node-access/useAddWithAccessCode.spec.ts` | node-access | Needs Update, Add | AC-006, AC-007, AC-009 | Option `address` |
| web `utils/__tests__/node-access/accessCode.spec.ts` | node-access | Needs Update, Add | AC-009 | `otherAddresses`; `alreadyListed` removed |
| web `AddNodePanel.spec.ts` | remote-collaboration | Needs Update, Add | AC-009 | Typed address kept; cleared field |
| web `NodeAccessNotice.spec.ts` | node-access | Add | AC-009 | "Join first" by the row's address |
| web `NodeRow.spec.ts`, `NodeSections.spec.ts`, `PrivateNetworkCard.spec.ts`, `OwnVpn.spec.ts`, `NodeChangeDialog.spec.ts`, `ThisNodeCard.spec.ts` | remote-collaboration | Needs Update, Add where the card changes | AC-003, AC-006, AC-011, AC-012 | New query, row keys, prompt |
| web `tests/integration/remote-collaboration/private-network-one-click-pair.integration.test.ts` | remote-collaboration | Add | AC-010 | Local route against two built servers |
| web `scripts/__tests__/build-release/mobileBuildChecks.spec.ts` | build-release | Still Valid (rerun) | — | Demo list updated with the new names |
| server `unit/node-access/local-control-socket.test.ts` (added while building) | node-access | Needs Update | AC-008 | Its fake service lacked `otherAddresses`; the run showed it |
| web `tests/e2e/fixtures/nodes-sections-layout.page.vue` (its probe) | remote-collaboration | Needs Update | AC-001 | New look methods and row key; one node in both lists |
| web `tests/e2e/remote-collaboration/remote-nodes-page-probe.mjs` | remote-collaboration | Still Valid (rerun) | — | Drives Pair, pair by address and the local card against built servers |
| server `test:conversation-order` | — | Still Valid (rerun) | — | TESTING.md: 6 changed files are among its imports |

- Selected to run: the checks below.
- Electron tests not run: no Electron file changed and none imports a changed module.

## Checks Run

Environment unless a row says otherwise: macOS 25.6.0 arm64, Node 22.23.1, pnpm 10.28, `env -i` with PATH, HOME (a
temporary folder), TMPDIR. Evidence files are in `evidence/`; each has its command, commit and date. IMP-02 to IMP-05
were runs before the commit, replaced by IMP-12/14, IMP-16, IMP-18 and IMP-17. "Committed tree" below is `fb94197a58`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `vitest run tests/unit/private-network/found-nodes.test.ts` with the once-rule test turned round, on base source | `3060fe3960` + test | default | `private-network/found-nodes.ts` | AC-001 | `Fail` (expected: the reproduction) | `IMP-01-reproduction.log` | `Tests  1 failed \| 5 passed (6)` |
| IMP-05g | `check:test-catalog`, `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `icons:check` | `3060fe3960` + the change, then committed unchanged as `fb94197a58` | default | tests' folders, web | — | `Pass` | `IMP-05g-gates.log` | `check:test-catalog: 3719 test files in 65 groups, 717 folder lines; OK`; `exit 0` five times |
| IMP-06 | `pnpm -C autobyteus-web typecheck` | `fb94197a58` | default | web app, tests | — | `Pass` | `IMP-06-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-07 | `pnpm -C autobyteus-web test:nuxt <picked folders> --run --maxWorkers=2` | `fb94197a58` | default | Nodes page, stores, services, utils, localization, demo coverage | AC-001, 003, 006, 007, 009 to 013 | `Pass` | `IMP-07-web-specs.log` | `Test Files  121 passed (121)`, `Tests  803 passed (803)` |
| IMP-08 | `pnpm -C autobyteus-web codegen:check` | `fb94197a58` | default | GraphQL schema and operations | — | `Pass` | `IMP-08-09-codegen-build.log` | `autobyteus-web/generated/graphql.ts is current.` |
| IMP-09 | `pnpm -C autobyteus-server-ts build` | `fb94197a58` | default | server | — | `Pass` | `IMP-08-09-codegen-build.log` | `exit 0` |
| IMP-10 | `pnpm -C autobyteus-server-ts typecheck` | `fb94197a58` | default | server src, tests | — | `Pass` | `IMP-10-11-server.log` | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)` |
| IMP-11 | `vitest run` on the server unit folders of the picked groups and `others` (and `computer-kept`) | `fb94197a58` | default | node access, addressing, private network, collaboration | AC-001, 002, 005, 008, 010, 011, 013, 014 | `Pass` | `IMP-10-11-server.log` | `Test Files  124 passed (124)`, `Tests  970 passed (970)` |
| IMP-12 | `vitest run tests/e2e/{node-access,remote-collaboration,private-network,node-files,credential-proxy,secret-management/node-access}` with the scripted AGY gate | `fb94197a58` | default + `RUN_AGY_FAILURE_E2E=1` | built server | AC-004 (PN-11), route permissions, phone list | `Fail` (one suite: Brief Studio package not built; rerun in IMP-14) | `IMP-12-14-server-e2e.log` | `Test Files  1 failed \| 18 passed \| 6 skipped (25)`; `Tests  88 passed \| 97 skipped (185)`; `private-network-two-server.e2e.test.ts (11 tests)` |
| IMP-13 | `pnpm -C autobyteus-server-ts test:integration:prepare` | `fb94197a58` | default | test packages | — | `Pass` | `IMP-12-14-server-e2e.log` | `exit 0` |
| IMP-14 | `vitest run …/remote-delegation-two-server.e2e.test.ts` with the scripted AGY gate | `fb94197a58` | default + `RUN_AGY_FAILURE_E2E=1` | two built servers, pairing | preserved pairing and delegation | `Pass` | `IMP-12-14-server-e2e.log` | `Tests  68 passed \| 2 skipped (70)` |
| IMP-15 | `pnpm test:conversation-order` | `fb94197a58` | default | suite importing 6 changed files | — | `Pass` | `IMP-15-conversation-order.log` | `Tests  85 passed (85)` |
| IMP-16 | `vitest run …/private-network-one-click-pair.integration.test.ts` | `fb94197a58` | default + `RUN_PRIVATE_NETWORK_E2E=1` | web connector and stores against two built servers | AC-010 | `Pass` | `IMP-16-one-click.log` | `Tests  3 passed (3)` |
| IMP-17 | `remote-nodes-page-probe.mjs` (headless Chrome, six built servers) | `fb94197a58` | default | Nodes page: Pair, Unpair, Accept, Pair by address, Remove, layout | preserved UCs | `Pass` | `IMP-17-18-nodes-page-probes.log` | `[probe] MN-01 Pass` to `MN-C2 Pass` (11 cases) |
| IMP-18 | `nodes-sections-layout-probe.mjs` (headless Chrome, invented data) | `fb94197a58` | default | Found lists and Nodes page layout | AC-001, AC-003 | `Pass` | `IMP-17-18-nodes-page-probes.log` | `"result": "Pass"` (60 cases) |
| IMP-19 | `vitest run tests/integration/private-network` | `fb94197a58` | default + `RUN_LOCAL_NETWORK_MDNS=1`, test-only service type | real multicast: announcer, browser, this computer's addresses | AC-014 (address from TXT) | `Pass` | `IMP-19-mdns.log` | `Tests  1 passed (1)` |
| IMP-20 | `check:module-cycles --ticket`; `check_licensing.py`; `check_repository_artifact_hygiene.py` | `fb94197a58` | default | whole tree | — | `Pass` | `IMP-20-repository-gates.log` | `new reciprocal folder pairs: 0`; `review: no finding`; `Licensing is consistent.` |
| IMP-21 | Fresh clone: metadata checks, `pnpm install --frozen-lockfile`, unsigned `build:electron:mac -- --arm64`, the job's Prisma and terminal-runtime steps | `fb94197a58` | fresh clone, pnpm 10.28.2 | the desktop release build (`generated/**` changed) | — | `Pass` | `IMP-21-fresh-start.log` | `FRESH_START_OK`; `[typecheck] PASS`; `Licensing is consistent.` |
| IMP-22 | A temporary page with the Nodes components and invented data, driven in headless Chrome (en 1440 px, zh-CN 800 px); page and script not committed | `fb94197a58` | default | Add form, local card, Pair by address: the new states | AC-003, 006, 009, 011 (rendered) | `Pass` | `IMP-22-new-states.log`, `IMP-22-*.png` | `en address not in code: "This access code is for the node at …"`; `requests during control refusal: []`; `page errors: []` |
| IMP-23 | A temporary built server (own data folder, `--host 0.0.0.0`, nothing announced); its command-line and app-route access codes read with the web reader, before and after allowing the local network; the script is not committed | `fb94197a58` | default | this computer's real network facts, `reachableAddressesFor`, `localNetworkOf`, both access code sides | AC-008, AC-010 | `Pass` | `IMP-23-code-join.log` | `result: all passed`; `default local; others []` (this computer has one reachable address) |

- Base merged this round: `No`
- Not run, and why (left to API/E2E, gated, needs a live system): live-provider and Docker suites (gated, their code is
  unchanged); Electron tests (no Electron file or imported module changed); Windows and Linux desktop builds (need their
  runners); signing and notarization; anything on two computers.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Nodes → Manage Nodes: both Found lists, Add a node, Pair by address, node rows.
- Approved UI/UX, interaction, requirement, or design references: requirements UC-001 to UC-008, design-spec.
- Existing design system, shared components, and adjacent product surfaces reviewed: the Found cards' row and notice
  shapes, `LocalAllowPrompt.vue`, `NodeJoinFirstNotice.vue`.
- Testing guideline or development / preview instructions and rendered surface used: the two Nodes page browser probes
  (IMP-17, IMP-18) and a temporary fixture page for the new states (IMP-22). Screenshots of the lists: `IMP-18-*.png`.
- States, layouts, viewports, and interactions inspected: one node in both lists; a waiting local row; 800 and 1440 px,
  Default and Extra large, en and zh-CN; "looking"; Pair disabled while the other row asks; the allow prompt on a local
  row; Pair failures when this node does not answer; Control with a code lacking the row's address; Add with a named, an
  unnamed and a cleared address. Nothing is sent on either refusal; no sideways scroll.
- Visual or interaction issues found and corrected: the Add form showed a green "will control it" line for an address
  the code does not name, beside the refusal; it now shows only for a named address.
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-17, IMP-18, IMP-22. A
  node row's held allow prompt and its "Pairing…" during a teammate's Pair again are covered by component tests only. No
  packaged desktop window was opened.

## Downstream Coverage Hints / Suggested Scenarios

- Two computers on one network, both also on Tailscale: each is in both lists; Pair from the local row records local
  addresses both ways, from the private row the machine. This is the user's own setup and request.
- A computer moves to another network or gets a new address: within about a minute its local row shows the new one
  (laptops move; REQ-011).
- In the packaged desktop app, Control from a local row, and Add node with the code and a typed local address: the
  app's main process takes its own request route.
- One-click Pair on a node added by its local address while this node does not accept that network: the prompt, Allow,
  then the pair (a first use on a new network).
- A node on the previous release on the same network is not in the local list; Pair by address still works (mixed
  versions during a rollout).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E's own group pick and coverage of AC-001 to AC-014, with the built system.
- Real behaviour between two computers, on Windows and in the packaged desktop app, as its environment allows.
