# Implementation Handoff — autobyteus-737, round 2 (SR-003/SR-004): one private network, one extension per provider

## Upstream Artifact Package

- **Route:** Large / High (design-spec "Classification (SR-003)"). Architecture review ARCH-REV-002 passed. The founder approved the architecture and the prefixed ids, and delegated the contract check (2026-12-06).
- **Basis:** in this folder, `requirements-doc.md` (REQ-010…017, AC-011…018), `design-spec.md` (SR-003, SR-004, Rename Completeness), `investigation-notes.md`, `solution-revision-record.md`, `design-review-report.md`, `follow-ups.md`, `handoff.md`.
- **Round 1:** IR-001 (SR-001, names and role lookup) is unchanged. It is described in `implementation-revision-record.md`.

## Current Implementation Summary

| Repository | Where | Commit (not pushed) |
| --- | --- | --- |
| This one | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names`, branch `codex/autobyteus-737-extension-names` | `462d4d0698` (IR-002), after `8f0de7ddeb` (merge of `origin/personal`) and `f457d1cb95` (the Solution Designer's SR-003 documents) |
| Extensions | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extensions` (a fresh clone of `AutoByteus/autobyteus-extensions`), same branch name | `390eb8d` (after round 1's `52f1cd2`) |
| Program | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-network` (a fresh clone of `AutoByteus/autobyteus-network`), same branch name | `c0ab487` |

- None of these were made: a repository rename, tag, program or package release, catalog run, app release, or RELEASE.md change. All of them belong to delivery and need the founder's word. The founder's checkouts and nodes were not touched.
- **Cycle:** a new solution revision (SR-003/SR-004). Revision `IR-002`; related SR-003, SR-004 and ARCH-REV-002. CRR, API-REV and DR: N/A.

## Routing Classification

- `Large` / `High`: **Confirmed.** Three repositories, two persisted-data migrations, a stored contract (`peers.json` `provider`), the admission rule (NAS-47) and the release order across repositories.
- Selected route: **Code review** (`/code_reviewer`).

## Reviewed Behavior Implementation Trace

| Behavior | Change | Path (server under `autobyteus-server-ts/src/`, web under `autobyteus-web/`) | Evidence |
| --- | --- | --- | --- |
| REQ-010 / AC-011: the id is `private-network-tailscale` | The folder, `extension.json` id, version 1.1.0, catalog entry (prepared, `sha256` placeholder), README and test file | Extensions repo `390eb8d`: `private-network-tailscale/`, `catalog.json` (the `private-network` entry is removed), `tests/private-network-tailscale.test.mjs` | IMP-17 (24/24) |
| REQ-011 / AC-012, DS-003: migration 1 | `20261206_extension_private_network_tailscale_id`: rename the folder, then rewrite only the package `id` (atomic, mode kept), then move the `state.json` key (atomic, order kept). Each step is recognized on a retry. "Both present" leaves both, with a warning (`SUCCEEDED_WITH_WARNINGS`) | `app-data-migrations/migrations/extension-private-network-tailscale-id/` (+ `frozen/released-extension-states-file.ts`); registry appended | `tests/app-data-migrations/extension-private-network-tailscale-id/` (12 tests): the released 1.0.0 manifest verbatim; bytes and modes kept; the current manager lists it `installed`, on, its server part runs from the new folder; retry from each partial state; idempotent; startup runner failure → retry → success → not rerun |
| REQ-012 / AC-013, DS-004: migration 2 and the store | `20261206_peer_private_network_provider`: every row with a `machine` and no `provider` gets `provider: "private-network-tailscale"` after `account`; other rows are byte-for-byte kept; one atomic write, mode kept. The store reads and writes `provider`. A row with a machine and no provider is left out with one warning (`PEERS_WITHOUT_PROVIDER`), and kept as it is on write until the migration converts it or the node is paired again | `migrations/peer-private-network-provider/` (+ `frozen/released-peer-machine-row.ts`); `remote-collaboration/settings/peer-store.ts`, `peer-directory.ts` (`savePairedPeer` refuses a machine without its provider, and the reverse), `domain/peer-node.ts` | Migration tests (every shape: before keys, sandbox, plain, network, network sandbox; bad JSON; no list; no file; startup runner; a source scan proving no other migration writes these files); `peer-store.test.ts` AC-013 test; `peer-directory.test.ts` |
| REQ-013 / AC-014, DS-005: admission by provider and machine | The listener stamps the caller with the provider that is on (`providerId()`); a provider the program claims is ignored; with none on, the connection is closed. The gate, the remote route and the verifier carry `provider`; the verifier refuses a caller whose provider or machine differs from the record (NAS-47) | `private-network/private-network-listener.ts`, `private-network-role.ts` (`providerId`, `providerName`), `compositions/private-network-composition.ts` (role before listener; `processNetworkProvider`), `api/security/node-access-gate.ts`, `api/rest/remote.ts`, `node-access/domain/credential-verification.ts`, `remote-collaboration/channel/node-key-peer-verifier.ts` | `private-network-listener.test.ts` (stamp, claimed provider ignored, closed when none on), `private-network-gate.test.ts` (cross-provider refused), `node-key-peer-verifier.test.ts` NAS-47 |
| DS-004: pairing writes the provider | Pairing reads the provider with the network (no provider means `NOT_JOINED`); every save carries it; routes go through `routeOf({provider, machine})`. The public `PendingPairRequest` stays without it | `remote-collaboration/pairing/peer-pairing.ts`, `private-network/found-nodes.ts` (no provider: no machines asked) | `peer-pairing.test.ts` (accept result carries `provider`), `found-nodes.test.ts` |
| REQ-016 / AC-017: a paired node names its provider; unavailable while it is off | The connector routes a machine peer only when its provider is the one on; otherwise `unavailable` with "{name} is not on" (the name from `providerName`, else the id). GraphQL `PeerNodeGql.provider`; the web row shows "Paired over {{name}}", and "{{name}} is not on" when that provider is installed and off | `channel/peer-connector.ts` (`PeerRoute`, `NetworkMachine`, `routeOf`, `NetworkProviderLookup`), `channel/peer-client.ts`, `remote-collaboration-services.ts`, `compositions/remote-collaboration-composition.ts`, `api/graphql/types/remote-collaboration-settings.ts`; web `NodeRow.vue`, `extensionsStore.peerNetworkProvider`, query, store type, `generated/graphql.ts` | `peer-connector.test.ts` AC-017; `NodeRow.spec.ts` REQ-016 |
| REQ-014 / AC-015, DS-006: the card shows installed providers only | `networkProviders` = installed items with the role; `networkExtension` = the one on, else the first installed. The card shows "Provider: {{name}}" with its state, or "No network provider is installed on this node." with "Install one in Extensions" (to `/settings?section=extensions#network-providers`). The Extensions page groups "Network providers". `setup.action/actionNone/lead/leadNone` are removed (dead) | `stores/extensionsStore.ts`, `components/settings/nodes/PrivateNetworkCard.vue`, `NodeJoinFirstNotice.vue`, `components/settings/ExtensionsManager.vue`, `localization/messages/{en,zh-CN}/{privateNetworkNodes,extensions}.ts` | `PrivateNetworkCard.spec.ts` AC-015, `ExtensionsManager.spec.ts` group, `extensionsStore.spec.ts`; IMP-16 rendered |
| REQ-015 / AC-016: the program is AutoByteus Tailscale | Module `github.com/AutoByteus/autobyteus-tailscale`, `cmd/autobyteus-tailscale/`, binary and archives `autobyteus-tailscale-<version>-<platform>`, workflows, README, 0.2.0. The extension pins 0.2.0 (`PROGRAM_SHA256` placeholders refuse an install until the release fills them), reads `AUTOBYTEUS_TAILSCALE_PROGRAM_URL`, and the 1.1.0 update replaces `autobyteus-network` and keeps `state/` | Program `c0ab487`; extensions `390eb8d` `server/index.mjs` | IMP-18, IMP-19; extensions test "AC-016: the update from 1.0.0 …" |
| REQ-017 / AC-018: rename complete | See "Rename Completeness" below | all three repositories | the search commands below |
| Docs | Extensions module (row, env var, the Tailscale section with the migration note), private-network module (scope, stamp, NAS-47, role, connector), NAS-47 in the node-access model, the remote-collaboration row fields and exclusion, GLOSSARY (*Private network*, new *Network provider*, *Tailscale extension*, *Network relay*), web `settings.md` | `autobyteus-server-ts/docs/…`, `GLOSSARY.md`, `autobyteus-web/docs/settings.md` | Read |

- **Scope Guardrail: Yes.** The role, `PRIVATE_NETWORK_VISIBLE`, the `/rest/private-network/*` routes, the caller folder and the slot's code names are unchanged. No provider switching (DEC-737-11).

## Key Decisions While Building (deviations from the design's letter)

1. **Migration ids use underscores**: `20261206_extension_private_network_tailscale_id`, `20261206_peer_private_network_provider`. The design wrote hyphens; every registered id uses the `YYYYMMDD_snake` form (`20261204_application_short_folders`).
2. **`requiredOnStartup: true`**, with no `holdsBackCapabilities`. Design §2 said `false`, but `AppDataMigrationRunner.runPending` runs only required-on-startup migrations, so `false` would never run. With `true` and nothing held back, a failure is logged (`RESTART_TO_RETRY`), gates nothing, and is retried at the next start. That is the design's intent, tested with the real runner.
3. **Tests in `tests/app-data-migrations/<name>/`**, where every existing migration's tests live, not `tests/unit/app-data-migrations/`.
4. **The store keeps a left-out row on write.** Without this, any write before migration 2 succeeds (a rename, a pairing) would drop the unconverted rows for good. A row re-paired under the same node ID replaces it. The current reader still never uses the row.
5. **`PeerDirectory.savePairedPeer` refuses a machine without a provider, and the reverse.** This keeps the contract "written together, null together" at its one writer.
6. **`networkExtension` falls back to the first installed** when two are installed and neither is on. The design said "the only installed one". With one provider, that is the same thing.
7. **The listener closes a connection when no provider is on.** One provider is on at a time, and a caller line must have a provider to be checked.
8. **The connector's reason is server English** ("Tailscale is not on"), as the other connector reasons are. The web row shows the localized `rowNotOn` from the extensions list, so the zh-CN user sees "Tailscale 未开启".
9. **Five earlier migration tests list the two appended entries**, as each migration's order test classifies the later ones (CR-461-074):
   - `collaborators-to-delegated-runs-v1`, `delegated-copy-own-file-complete-v1` and `delegated-run-own-attachment-links` list them after `20261204_application_short_folders`;
   - `application-short-folders` asserted "last" and now lists the two that follow it;
   - `peers-to-node-keys` finds its place by index, and its verifier key now has `provider: null`.
10. **The atomic writes `chmod` the temporary file**, so the mode survives a umask.

## Rename Completeness (REQ-017 / AC-018)

Searches (`git grep -n -I [-i] --untracked --exclude-standard`). In this repository they exclude `tickets/done/**`, this ticket's folder, `tickets/in-progress/autobyteus-721-release-procedure-follow-ups/**` (another ticket's run records) and `**/generated/**`. The scripts are `rename-main.sh`, `rename-main2.sh` and `rename-other.sh` in `evidence/implementation/r2/`.

**Renamed this round, beyond the planned files:**
- "AutoByteus Network program" in the NA-3 text of `node_access_model.md`, the `peer-connector.ts` comment, the e2e stand-in helper and test headers, and `tests/helpers/fake-network-relay.ts`;
- the old extension id used as test data in `externalLinkIpc.spec.ts`, `extensionPageBridge.spec.ts` and `private-network-role.test.ts`;
- the workflow title "Private Network hand-over (Windows)", now "Private network hand-over (Windows)": it is the slot's check;
- the "Private Network's notice" wording in `demo/graphql/unreachable-operations.json`.

**Every remaining hit and its class:**

| Search | Repository | Remaining hits | Class |
| --- | --- | --- | --- |
| `AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL` | all three | none | — |
| `AutoByteus Network` | this | `RELEASE.md:869` (section title) | **Pending DEC-737-12** (the founder's yes on the exact wording) |
| `AutoByteus Network` | extensions, program | none | — |
| `autobyteus-network` | this | `GLOSSARY.md:71`, `extensions.md:183`, `private_network.md:8,96` | History notes naming the old repository (allowed) |
| `autobyteus-network` | this | `RELEASE.md:873` | **Pending DEC-737-12** |
| `autobyteus-network` | this | the migration test's released 1.0.0 fixture (lines 94, 96, 164) | Migration fixture (allowed) |
| `autobyteus-network` | extensions | `README.md:37`, `server/index.mjs:4,10` | The 1.0.0 → 1.1.0 update note, "formerly" (allowed) |
| `autobyteus-network` | extensions | `tests/private-network-tailscale.test.mjs:341-347` | The 1.0.0 data folder fixture for the AC-016 update test (allowed) |
| `autobyteus-network` | program | `README.md:21` "Formerly `AutoByteus/autobyteus-network`" | History (allowed) |
| `Private Network` (case-sensitive) | this | migration test lines 30, 92, 163 | The released 1.0.0 package name in the migration fixtures (allowed) |
| `Private Network` (case-sensitive) | this | `PrivateNetworkCard.spec.ts:69` | `not.toContain('Private Network')`, a guard that the old name is gone (allowed) |
| `Private Network` (case-sensitive) | extensions, program | none | — |
| `私有网络` | this | `privateNetworkNodes.ts` (card title, "在我的私有网络中可见", found and help texts, `PRIVATE_NETWORK_VISIBLE` description), `nodesPage.ts:47`, `phoneSetupRemoteNode.ts:25`, `settings.ts:317,352,420`, `NfsGuideCard.spec.ts:45` | The slot, or a generic "trusted private network" (allowed). None names the extension |
| `private-network` quoted as a value | this | `provides: "private-network"`, `ExtensionRole`, `enabledProvider("private-network")`, `PRIVATE_NETWORK_ROLE`, and tests of the role (`extension-manager.test.ts`, `extension-parts.test.ts`, web specs `provides: 'private-network'`) | The role (allowed) |
| `private-network` quoted as a value | this | `RELEASED_TAILSCALE_EXTENSION_ID`, `FOLDER_ITEM_ID` and docs in migration 1, plus its test | Migration source id (allowed) |
| `private-network` quoted as a value | this | `RELEASE.md:871,885` | **Pending DEC-737-12** |
| `private-network` quoted as a value | this | `GLOSSARY.md:68`, `extensions.md:180` "released up to 1.0.0 as `private-network`" | History (allowed) |
| `private-network` / `private network`, everything else | this | `src/private-network/**`, `/rest/private-network/*`, `api/rest/private-network.ts`, `api/graphql/types/private-network.ts`, `<data>/private-network/caller.sock`, the Windows pipe `autobyteus-private-network-…`, `private-network-composition.ts`, `.github/workflows/private-network-windows.yml`, `privateNetwork*` web names, `nodes.privateNetwork.*`, `PRIVATE_NETWORK_VISIBLE`, the integration test file name, `.gitleaks.toml` allowlist comments for the 661 ticket's evidence, and generic prose ("a private network path", VPN, Tailscale Serve) in READMEs, mobile docs and iOS diagnostics | Slot code and names, or generic prose (allowed) |
| `private-network` | extensions | `private-network-tailscale/**`, `tests/private-network-tailscale.test.mjs`, `provides: "private-network"`, "answers the private-network role", the log line "left the private network" | Provider id prefix, role, slot wording (allowed) |
| `private-network` | program | "the private network" in membership and relay texts and comments, `IsPrivateNetworkAddress`, the caller pipe name `autobyteus-private-network-…`, README references to `private-network-tailscale` | Slot wording, the node's caller pipe (named by the server), provider id (allowed) |
| Program names | program | `go.mod` `github.com/AutoByteus/autobyteus-tailscale`; `cmd/autobyteus-tailscale/`; release workflow archives `autobyteus-tailscale-$VERSION-$platform`, artifact `autobyteus-tailscale-<version>`; CI and Release workflow names generic | All `autobyteus-tailscale` |

- File and folder names: none carry the old name. The extensions repo has `private-network-tailscale/` and `tests/private-network-tailscale.test.mjs`; the program has `cmd/autobyteus-tailscale/`.
- **The GitHub repository name** is still `AutoByteus/autobyteus-network`. The rename happens in delivery, on the founder's word.

## Checks Run

The code is `462d4d0698`'s content. The working tree was checked before the commit: base `8f0de7ddeb`, the changes uncommitted (`base-commit.txt`). Evidence is in `evidence/implementation/r2/`.

| Check ID | Command | Commit Tested | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-11 | `pnpm -C autobyteus-server-ts typecheck` | `462d4d0698` content | Pass | `server-typecheck.log` | `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)` |
| IMP-12 | `env -i PATH HOME=<temp> … pnpm exec vitest run tests/unit/extensions tests/unit/private-network tests/unit/remote-collaboration tests/unit/api tests/unit/node-access tests/unit/app-data-migrations tests/unit/sandboxes tests/app-data-migrations tests/release` (server) | same | Pass | `server-unit.log` | `Test Files  190 passed | 1 skipped (191)`, `Tests  1417 passed | 1 skipped (1418)` (the skip is the release-only recorder in `tests/release`) |
| IMP-13 | `pnpm -C autobyteus-web typecheck` | same | Pass | `web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-14 | `env -i … pnpm exec vitest run components/settings services/extensions services/nodeCollaboration stores/__tests__ electron/extensions components/app components/agentTeams` (web) | same | Pass | `web-unit.log` | `Test Files  215 passed (215)`, `Tests  1844 passed (1844)` |
| IMP-15 | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `codegen:check` | same | Pass | `web-guard-*.log`, `web-audit-*.log`, `web-codegen-check.log` (renamed by delivery from `web-guard:*.log` etc.: a colon cannot be checked out on Windows) | exit 0 each |
| IMP-16 | `node tests/e2e/nodes-sections-layout-probe.mjs` (the Nodes fixture, headless Chrome; modes setup, off, notReady, joined; 800 px Default/Extra large en+zh-CN; 1440 px en), under `env -i` | before the rename-search edits (no web component changed since) | Pass | `nodes-sections-layout-probe.log`, `nodes-sections-layout/result.json`, `*this-node-card.png`, `*paired-list-card.png` | 20 cases `Pass` |
| IMP-17 | extensions repo: `node --test tests/*.test.mjs` | `390eb8d` (clean tree) | Pass | `extensions-repo-tests.log` | `# tests 24`, `# pass 24` |
| IMP-18 | program repo: `go test ./...` | `c0ab487` (clean tree) | Pass | `program-go-test.log` | every package `ok` |
| IMP-19 | program repo: `go vet ./...` | `c0ab487` | Pass | `program-go-vet.log` (empty) | no output |

- **Base merged this round:** yes: `origin/personal` was merged into the branch at the start of this round (`8f0de7ddeb`). The checks above ran after it.
- **Not run:**
  - the server e2e suites whose fixtures changed (`tests/e2e/private-network/private-network-two-server.e2e.test.ts`, `tests/e2e/node-access/node-access-model.e2e.test.ts`) and `tests/integration/credential-proxy/provider-relay-peer.integration.test.ts`: covered by IMP-11's typecheck, owned by API/E2E;
  - the full server and web suites (only the touched areas);
  - a released-shape node data folder through a real server start (API/E2E, design §2 item 9);
  - any release, build signing or real tailnet (delivery, on the founder's word).

## Frontend Rendered-Result Check

- **Surfaces:** Settings → Nodes (the Private network card, the paired list), the Extensions page group.
- **Rendered with** the repository's layout probe and fixture (invented data, server calls stubbed). The fixture now uses the id `private-network-tailscale` and has a new `off` mode.
- **Inspected:**
  - setup: "No network provider is installed on this node." · "Install one in Extensions";
  - off (zh-CN): "提供方：Tailscale / 已安装 Tailscale，但在此节点上已关闭。 / 打开 Tailscale";
  - not ready;
  - joined: "On Tailscale · owner@example.com.";
  - the paired list.
  - zh-CN wraps cleanly, with no sideways scroll; the layout rules pass.
- **Not exercised visually:**
  - the row's "{{name}} is not on" tag (covered by `NodeRow.spec.ts`);
  - the Extensions page's "Network providers" group (covered by `ExtensionsManager.spec.ts`; the page has no probe fixture).

## Legacy / Persisted Data

- **`Migration Required`**: two sealed startup migrations, as designed.
  - Historical shapes are confined to their folders and `frozen/` readers.
  - No current service reads an old shape, with one exception: the store excludes an unconverted row, as designed, and keeps it on write (decision 4).
- Rollback after the migration is not supported. The release notes must say so (delivery).

## Downstream Coverage Hints (API/E2E)

- **Design §2 item 9:** a released-shape node data folder (1.0.0 `private-network` installed, on; `peers.json` with machine rows) → the new server starts → the extension is listed as `private-network-tailscale`, on, with the update offered → peers are read with `provider`.
- **Cross-provider refusal end to end:** a caller stamped with provider A, against a record with provider B, gets `401`. The two-server e2e uses stand-in extensions (`pn-standin` and a second one), so the stored provider is the stand-in id; a second stand-in gives provider B.
- **AC-017 end to end:** a paired machine peer while its provider is off is unavailable with "Tailscale is not on".

## Follow-ups and base reds

- No new base red was found.
- FU-737-01 is taken into this ticket (REQ-015); nothing new was added.
