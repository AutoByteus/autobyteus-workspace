# Design Spec — autobyteus-737

## Solution And Approval Basis

- **Current solution revision ID:** SR-001
- **Approved requirements baseline:** `requirements-doc.md` SR-001, approved by the Solution Designer within the direction (user informed).
- **Behavior-defining supplements:** none.
- **User approval of the design:** Obtained. The founder answered "yesss" on 2026-12-05, in the Solution Designer's conversation, to the message asking (1) approval of this design and its wording and (2) yes or no for the RELEASE.md wording. Both are approved, including the RELEASE.md change in its own commit.
- **Design status:** Ready (SR-003). The founder approved the architecture and the prefixed ids, and delegated the contract check: "validate whether the data contract is consistent … then you can continue to do the ticket" (2026-12-06). Round 1 (SR-001) is built (`78b92a7e09`, `abc9c6d195`, `8ccff13255`) and on hold in API/E2E (`7ae69a2495`).
- **Canonical investigation notes:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names/tickets/in-progress/autobyteus-737-extension-names/investigation-notes.md`
- **Authorities read (2026-12-05):**
  - `references/architecture-design.md`;
  - `references/design-principles.md`;
  - `DESIGN.md` (repository root; rules 9 and 10 decide AF-1 and AF-2);
  - `GLOSSARY.md` (lines 50–70).
  - Design examples were not needed.
- **Conflicts or discrepancies:** none.

## SR-003 Data Contract (2026-12-06; validated, approved to proceed by the founder)

The founder widened the scope (requirements Recovery): one private network built into the app, each provider its own extension, names right everywhere. The contract, its consistency check and the SR-003 design follow. The SR-001 sections further below stay valid for round 1's part (names, role lookup, texts) except where SR-003 changes them.

| Record / Message | Where | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| Extension identity | catalog entry, `package/extension.json`, `<data>/extensions/<id>/`, `state.json` key | `id` | `private-network` → **`private-network-tailscale`** (later `private-network-wireguard`, `private-network-autobyteus`; DEC-737-09); `provides: "private-network"` unchanged | catalog / package; the migration for installed nodes | extension manager, catalog check |
| `ExtensionItem` (GraphQL) | node → web | `provides` | the slot it fills (round 1, unchanged) | `ExtensionManager.itemOf` | Private network card (lists the **installed** providers), Extensions page (groups "Network providers") |
| Peer row `peers.json` | `<data>/remote-collaboration/peers.json` | **`provider`** (new; required when `machine` is set, `null`/absent otherwise) | the provider extension's id whose network `machine` and `account` belong to (e.g. `private-network-tailscale`) | pairing over the private network (the provider that is on) | admission (a peer is taken only from `provider` + `machine`), PeerConnector, the Paired list ("paired over Tailscale") |
| Caller (runtime) | caller socket line → request | `provider` (stamped by the node, not by the program) | the provider that is on when the connection arrives | `PrivateNetworkListener` | admission, pairing |
| Program | `AutoByteus/autobyteus-network` → `AutoByteus/autobyteus-tailscale`; binary `autobyteus-tailscale`; env `AUTOBYTEUS_TAILSCALE_PROGRAM_URL` | names | "AutoByteus Tailscale" | program release (founder's word) | the Tailscale extension's `install()` |

- **Unchanged:** role `private-network`; settings `PRIVATE_NETWORK_VISIBLE`; routes `/rest/private-network/*`; caller socket `<data>/private-network/`; the role actions (`status`, `machines`, `relay`); the extension contract v1.
- **Migrations (app start, sealed, appended to the registry):**
  1. **Extension id:**
     - move `<data>/extensions/private-network/` to `private-network-tailscale/` (same-filesystem rename);
     - rewrite only `package/extension.json`'s `id`;
     - move the `state.json` key.
     - Dispositions: both folders present → leave both (warning); `private-network` absent → nothing.
  2. **Peer provider:** every row with a `machine` and no `provider` gets `provider: "private-network-tailscale"`; all other rows are untouched.
- **Validation:** `probes/poc-737-contract.mjs` → `evidence/solution-design/poc-737-contract-result.txt`, on throwaway files built from the released 1.0.0 package.
  - The released reader and state store read `private-network-tailscale` (the probe was rerun with the prefixed id, 2026-12-06), and the membership is kept.
  - The released 1.0.0 server part runs from the new folder.
  - The peer rows convert as above.
  - Both migrations are idempotent.
  - The extensions repository's description check accepts the new ids.

- **DEC-737-09, the id naming (founder's proposal, decided by the Solution Designer at his request, 2026-12-06):** `private-network-<provider>`.
  - The id then says exactly what the extension is: the Tailscale provider of the private network, not any Tailscale integration (a later Tailscale Serve extension would otherwise collide with `tailscale`).
  - It groups the providers in the catalog, the folders and the logs, and it follows the usual plugin convention (`<host>-<kind>-<name>`).
  - `provides: "private-network"` stays the machine-readable role; the prefix is part of the identity, not a second source of the role.
  - Display names stay short ("Tailscale", "WireGuard", "AutoByteus Network"), because the Private network card and the Extensions page's "Network providers" group give the context.
  - The program keeps a provider name: `AutoByteus/autobyteus-tailscale`, binary `autobyteus-tailscale`.

### SR-003 Contract Consistency (the founder's condition, 2026-12-06)

Each fact has one owner, and every reader finds what it needs:

| Fact | Owner | Readers | Consistent? |
| --- | --- | --- | --- |
| Extension identity `private-network-tailscale` | catalog entry = package `extension.json` (the catalog check enforces equality) → the folder and `state.json` key (`readInstalled` enforces folder = id, `extension-manager.ts:338`) | manager, catalog check, peer `provider` value | Yes. The migration keeps folder, key and package id equal |
| The role | `provides` | manager (`enabledProvider`), web (`networkExtension`, round 1) | Yes. Never inferred from the id prefix (REQ-010) |
| The provider of a stored machine | peer row `provider` (written at pairing from `enabledProvider`) | `NodeKeyPeerVerifier` (`node-key-peer-verifier.ts:90`, today `machine` only), `PeerConnector`, the Paired list | Yes. `provider` and `machine` are always written together; null together for plain-address pairs |
| The provider of an incoming caller | the node (the listener stamps `enabledProvider` on the connection); the program only writes `machine/account/ip` | admission, pairing (`peer-pairing.ts:227-321`) | Yes. One provider is on at a time; turning it off stops its program and closes its connections |
| The program's name | the program repository and build | the package's `install()` pin, docs | Yes. The state directory comes from a flag (`--state-dir`), not from the name, so the renamed program keeps the membership (`cmd/autobyteus-network/main.go:9`) |

Reasonableness and edges checked:
- **Earlier migrations:** `peers-to-node-keys` is the only earlier writer of `peers.json`, and it writes rows without a `machine` (`peers-to-node-keys-migration.ts:17,76`). If it runs late, its rows need no `provider`, so it is classified "none" and needs no follow-up. No earlier migration touches `<data>/extensions/` ("none").
- **An interrupted install or update:** `package.new/` moves with the folder, and the manager discards a staged package that failed (`extension-manager.ts:376-410`).
- **Order across versions:** an app with the migration before the catalog lists the new id shows the extension installed, with no update offered, and still working. An old app keeps its `private-network` running (DESIGN.md rule 9: no compatibility design). Rollback is not supported after the migration; the release notes say so (guideline §4).
- **No stored name keeps an old meaning:**
  - the slot's settings `PRIVATE_NETWORK_VISIBLE`, routes and the caller folder `<data>/private-network/` name the slot, which is correct;
  - `last-machine.json` and `installation.json` are the extension's own files;
  - `installation.json` `binary` is rewritten by the 1.1.0 install (program 0.2.0).

**Verdict:** consistent and reasonable. Proceeding (the founder's instruction).

## SR-003 Design

### Data Migration Guideline checklist (§2)

1. **Need:** both are renames that remove a wrong or second meaning (rule 10), plus a required fact only old data can supply (`provider`). A tolerant reader cannot absorb them: the folder must equal the id, and a missing `provider` is ambiguous.
2. **Availability:** neither migration gates startup. A failure leaves the source as it is: the extension under its old id stays installed and working as `private-network` until a later start retries; peers stay as they are. No capability is held back (`requiredOnStartup: false`, no `holdsBackCapabilities`), because the current app reads an un-migrated folder as an ordinary installed extension. The web finds it by role.
   - **Exception:** a `peers.json` row with a machine but no `provider` is excluded by the current reader (REQ-012). While migration 2 has not succeeded, private-network peers are therefore unavailable, a narrow, per-row exclusion (rule 7). Alternatively the reader could accept a missing provider as "unknown" and refuse it at admission. Chosen: exclusion with a warning, because the row is unusable either way and exclusion keeps the reader current-only.
3. **Source and target, shape inventory:** the released shapes come from code and the released 1.0.0 package; no real user data was read.
   - `extensions/`: `state.json` with entries `{enabled}`; `<id>/package/` (1.0.0); `<id>/package.new/` (staged); `<id>/data/{program/, state/, installation.json, last-machine.json}`; `<id>/extension.log`; a `state.json` key without a folder; a folder without a key.
   - `peers.json` rows:
     - (a) from before node keys: no `publicKey`, `machine`, `account`, `relation`;
     - (b) by plain address: `machine: null`;
     - (c) over the private network: `machine` + `account`;
     - (d) `sandbox: true` variants.
   - Each shape gets a fixture in the migrations' tests.
4. **Dispositions:**
   - extension: moved / nothing to move / both present → warning, both left;
   - peers: converted / already current / no machine → unchanged.
   - Status: `SUCCEEDED`, or `SUCCEEDED_WITH_WARNINGS` for "both present".
5. **Commit and retry:**
   - one same-filesystem `rename` of the folder; the atomic rewrite of `package/extension.json` (temp + rename); the atomic rewrite of `state.json`.
   - **Order:** rename the folder → rewrite the id → move the key.
   - **Retry:** recognizes the folder at its target. If the id is not rewritten yet, it rewrites it; if the key is not moved yet, it moves it.
   - `peers.json`: one atomic write.
   - No backups (the rename keeps the originals' bytes).
6. **Current-only boundary:** both live in `src/app-data-migrations/migrations/<name>/`, importing only `domain/` and node APIs, with frozen readers for `state.json` and `peers.json` rows. They are appended to the registry with dates after the last released entry; the order test stays green.
   - Names: `20261206_extension-private-network-tailscale-id`, `20261206_peer-private-network-provider`.
7. **Cost:** one directory rename and two small JSON rewrites per node; `peers.json` is a few rows. No scan of history.
8. **References:**
   - `state.json` key ↔ folder ↔ package id: all three are moved together, and the manager validates them on read;
   - `peers.json` `provider` → extension id: validated when used (an unknown or uninstalled provider means the peer is unavailable, with the reason).
9. **Evidence:**
   - migration tests on synthesized released-shape fixtures (the 1.0.0 package's real `extension.json`), retry from each partial state, and the real startup entrypoint (TESTING.md);
   - API/E2E: a released-shape node data folder → the new server starts → the extension is listed as `private-network-tailscale`, on, update offered; with the stand-in program, still joined after the 1.1.0 update.
   - **Unverified:** a real tailnet across the update (the founder's nodes, on his word).
10. **Lessons:** the closest example is `team-agent-memory-layout-app-data-migration.ts` (rename the directory, no copying), with explicit dispositions; CR-461-048 (append at the end) and CR-461-074 (classify earlier migrations: done above). Independent review: architecture review.

### Spines (added)

- **DS-003 (migration):** `server start → AppDataMigrationRunner → extension-id migration (folder → package id → state key) → ExtensionManager reads <data>/extensions → item private-network-tailscale (installed, on) → start → program rejoins from data/state`
- **DS-004 (pairing over a private network):** `pairWithNode / inbound pair → PeerPairing (provider = enabledProvider) → PeerDirectory → peers.json {machine, account, provider}`
- **DS-005 (inbound request):** `program → caller socket line {machine, account, ip} → PrivateNetworkListener (+ provider = enabledProvider) → NodeAccessGate → NodeKeyPeerVerifier (provider + machine match)`
- **DS-006 (UI):** `Nodes → PrivateNetworkCard → extensionsStore.networkProviders (installed, by role) → "Provider: <name>" / "No network provider is installed" + link`; `Extensions page → group by provides`

### Ownership and dependency rules (added)

- The listener owns the caller's provider stamp. It receives the provider with a narrowed `Pick<PrivateNetworkRole, "providerId">`-style question from the composition (passed in, not looked up), so the program never claims a provider.
- `PeerPairing` writes `provider` from the same question.
- `NodeKeyPeerVerifier` compares the pair; `PeerConnector` refuses with the reason when the row's provider is not the one that is on.
- The web groups by `provides` (round 1's field). No component reads an id prefix.

### Target file mapping (SR-003 additions; round 1's mapping stands)

**This repository:**

| Path | Change |
| --- | --- |
| `autobyteus-server-ts/src/app-data-migrations/migrations/extension-private-network-tailscale-id/` (new) | Migration 1 (+ frozen `state.json` reader) |
| `autobyteus-server-ts/src/app-data-migrations/migrations/peer-private-network-provider/` (new) | Migration 2 (+ frozen peer-row classifier) |
| `autobyteus-server-ts/src/app-data-migrations/app-data-migration-registry.ts` | append both |
| `tests/unit/app-data-migrations/<each>/` | fixtures per shape inventory; retry; idempotence; the order test |
| `src/remote-collaboration/settings/peer-store.ts`, `peer-directory.ts` | `provider: string \| null` read/written; a row with a machine and no provider → excluded with a warning |
| `src/private-network/private-network-listener.ts`, `src/private-network/private-network-role.ts` (a `providerId()` question = `enabledProvider("private-network")`), `src/compositions/private-network-composition.ts` | stamp the caller with the provider |
| `src/api/security/node-access-gate.ts:68`, `src/remote-collaboration/channel/node-key-peer-verifier.ts:90`, `src/remote-collaboration/pairing/peer-pairing.ts`, `src/remote-collaboration/channel/peer-connector.ts` | carry and compare `provider`; the reason names the provider ("Tailscale is not on": the name from the installed or catalog item, else the id) |
| GraphQL peer/paired types and the web Paired list | the provider's name on a private-network peer |
| `autobyteus-web/stores/extensionsStore.ts` | `networkProviders` (installed items with the role); `networkExtension` = the one on, else the only installed one |
| `autobyteus-web/components/settings/nodes/PrivateNetworkCard.vue`, `NodeJoinFirstNotice.vue`, texts en+zh-CN | installed-only view: "Provider: {{name}}", "No network provider is installed on this node.", "Install one in Extensions" (links to the Extensions page's group); remove `setup.action/actionNone` ("Set up …"), which become dead |
| `autobyteus-web/components/settings/ExtensionsManager.vue` | "Network providers" heading over the items with the role |
| docs: `extensions.md`, `private_network.md`, `node_access_model.md` (NAS-47 wording: provider + machine), `remote_collaboration.md` (row fields), GLOSSARY (*network provider*, *Tailscale extension* id), `autobyteus-web/docs/settings.md` | wording and contracts |
| `RELEASE.md` | only with the founder's yes on the exact wording (DEC-737-12) |

**Extensions repository** (ticket worktree from `origin/main`):
- rename the folder `private-network/` → `private-network-tailscale/`;
- `extension.json`: id `private-network-tailscale`, version 1.1.0;
- `server/index.mjs`:
  - `RELEASE_URL` → `https://github.com/AutoByteus/autobyteus-tailscale/releases/download/v0.2.0`;
  - binary `autobyteus-tailscale`;
  - `PROGRAM_VERSION` 0.2.0;
  - `PROGRAM_SHA256` placeholders until the program release, so installs refuse until filled, as the README's release order describes;
  - env `AUTOBYTEUS_TAILSCALE_PROGRAM_URL`;
- `catalog.json`: the `private-network-tailscale` entry prepared (no `sha256` until release) and the `private-network` entry removed;
- `README.md` and `tests/` updated.

**Program repository** (`AutoByteus/autobyteus-network`, ticket worktree from `origin/main`):
- `cmd/autobyteus-network/` → `cmd/autobyteus-tailscale/`;
- Go module path `github.com/AutoByteus/autobyteus-tailscale`;
- workflows' binary and archive names `autobyteus-tailscale-<version>-<platform>`;
- README;
- version 0.2.0. Merge only. The GitHub repository rename and the v0.2.0 release are on the founder's word, in delivery, **before** the package release.

### Text changes (SR-003)

- **Card, none installed:** "No network provider is installed on this node." · link "Install one in Extensions" (zh-CN: "此节点未安装网络提供方。" · "在扩展中安装").
- **Card, installed:** "Provider: {{name}}" (zh-CN "提供方：{{name}}") with the state line, as in round 1 (`setup.off`, the starting message, "On {{name}} · account") and "Open {{name}}".
- **Extensions page group heading:** "Network providers" (zh-CN "网络提供方").
- **Paired peer:**
  - "Paired over {{name}}" (zh-CN "通过 {{name}} 配对");
  - unavailable reason: "{{name}} is not on" (zh-CN "{{name}} 未开启").
- **RELEASE.md (DEC-737-12, proposed; his yes needed):**
  - section title "AutoByteus Network program" → "AutoByteus Tailscale program";
  - "The program the Tailscale extension (id `private-network`) runs …" → "The program the Tailscale extension (id `private-network-tailscale`) runs …";
  - the repository `AutoByteus/autobyteus-network` → `AutoByteus/autobyteus-tailscale`;
  - the package tag `private-network-v<version>` → `private-network-tailscale-v<version>`;
  - "until the catalog lists `private-network`" → "until the catalog lists `private-network-tailscale`".

### Change sequence (SR-003)

1. **Program repository:** rename in code, CI green, merge.
2. **Extensions repository:** folder and id, pin to program 0.2.0 (placeholders), tests, prepared catalog, merge.
3. **This repository:**
   1. the two migrations with fixtures and tests;
   2. `provider` through store, listener, verifier, pairing, connector;
   3. the UI (installed providers, group, paired label);
   4. docs;
   5. RELEASE.md only on his yes.
4. **Delivery** (each step on the founder's word):
   1. rename the GitHub repository;
   2. program v0.2.0 release;
   3. fill `PROGRAM_SHA256`;
   4. package `private-network-tailscale-v1.1.0` (not yet listed);
   5. **app release** (with migration notes: no rollback; the release-note line of DEC-737-13);
   6. **catalog, immediately after, in the same session**;
   7. update the founder's nodes promptly (SR-004, DEC-737-13).

### SR-004 Release Order Across Versions (ARCH-REV-001 AR-001)

Every app version fetches the same signed catalog, and each node updates its app on its own time. So there are two windows, depending on which side of the rename a node and the catalog are on. Traced on the code:
- `extension-manager.ts:254-310`: an item is built from the installed package, else the catalog entry; a catalog entry with no installed package of that id is offered "Not installed" with Install.
- `:384-388`: an install of a second provider of a role is left Off (`EXTENSION_ROLE_TAKEN`).
- `:148`: turning it on is refused while the other is on.

| Window | Who | What they see | What can go wrong |
| --- | --- | --- | --- |
| **A: older app, new catalog** (lists only `private-network-tailscale`) | Every node not yet updated, from the catalog switch until it updates | Extensions: the installed "Private Network" (1.0.0, no update offered: its id is no longer listed) **and** a not-installed "Tailscale" with Install. The Nodes card of an older app finds `private-network` by id and is unchanged | Only by user action: installing "Tailscale" leaves it Off (harmless). Turning "Private Network" off and "Tailscale" on joins the node as a **new machine**, so its private-network pairings must be paired again. Recovery: update AutoByteus; the migration finds both folders ("both present", a warning) and the user removes one |
| **B: new app, old catalog** (lists only `private-network`) | Nodes updated before the catalog switch | Extensions → Network providers: the migrated installed "Private Network" (package 1.0.0 still carries its old name, no update offered) **and** a not-installed "Private Network" (the old entry) with Install | The same footgun in reverse, by user action only |

**Decision (DEC-737-13): app first, catalog immediately after, in the same delivery session; nodes updated promptly; one release-note line.**
- **Why this order:** window B exists only between the two releases (minutes, controlled by delivery), and only for nodes that already updated. Window A exists for every node that lags, from the catalog switch on, whatever the order. Releasing the catalog first would expose all nodes to A during the gap; releasing the app first exposes only early updaters to B for minutes.
- **What users see after both releases:**
  - **Updated nodes:** the installed extension (still named "Private Network", 1.0.0) with "Update to 1.1.0". After the update it is "Tailscale", still joined, same machine.
  - **Not-yet-updated nodes:** window A until they update.
- **The release-note line**, in the app's release notes and in the catalog release's description: "If your AutoByteus is older than this version, Settings → Extensions may show a second entry, Tailscale. Don't install it: update AutoByteus, and your Private Network extension becomes Tailscale by itself, staying connected."
- **The founder's nodes** (three Docker nodes) are updated right after the app release, on his word, before or right after the catalog switch. That is in the delivery plan.
- **Considered and rejected:**
  - **Keep the old `private-network` entry in the catalog for older apps.** It does not remove window A (the new entry is still listed beside it), and it keeps window B open for updated nodes indefinitely.
  - **Mark `private-network-tailscale` with `contractVersion: 2`**, so that older apps show "Needs a newer AutoByteus" instead of Install (DESIGN.md rule 9, second exception). This would close window A, but at a cost:
    - it makes the app accept a range of contract versions, a change to the frozen contract's rules;
    - it stretches the version's meaning ("a change an older AutoByteus cannot handle") to one extension's rename, when the package format is identical;
    - every later bump would need the same range logic.

    The harm it prevents needs two deliberate user actions, is bounded (re-pairing), and is recoverable by updating. **Rejected.** The founder can choose it instead if he prefers no window at all.

### Rename Completeness (REQ-017, the founder 2026-12-06: "the renaming should be complete … so our codebase could remain consistent")

The rename is complete only when a search of **all three repositories** (this one, `autobyteus-extensions`, `autobyteus-network` → `autobyteus-tailscale`) finds no old name outside the allowed residue below. That covers code, identifiers, file and folder names, comments, texts (en and zh-CN), tests, fixtures, docs, workflows and scripts. Implementation runs the search and lists every remaining hit with its class in the implementation handoff; code review and API/E2E check it.

| Search (case-insensitive unless noted) | Allowed residue (anything else is renamed) |
| --- | --- |
| `autobyteus-network` | The migration and release-history notes that name the old repository, including the "never reuse this name" rule in RELEASE.md and the docs. Released history: `tickets/done/**`, past release notes and delivery records. |
| `AutoByteus Network` | Only where it names the future paid provider, if anywhere. Released history. |
| `private-network` | The role value (`provides: "private-network"`, `ExtensionRole`); the slot's routes `/rest/private-network/*`, the caller folder `<data>/private-network/` and the slot's code folders and names (`src/private-network/`, `PrivateNetworkCard`, `privateNetworkNodesStore`, `nodes.privateNetwork.*` keys, `PRIVATE_NETWORK_VISIBLE`); the prefix of provider ids (`private-network-tailscale`, …); the source id inside the two sealed migrations and their fixtures; released history. |
| `Private Network` (case-sensitive, the extension's old name) | The released 1.0.0 package's name inside the migration fixtures; released history. |
| `AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL` | None. |
| `私有网络` | Only as the slot (the card title, "Visible on my private network" and similar), never as the extension's name. |
| Program repository: module path, `cmd/` folder, binary, archive and workflow names | All `autobyteus-tailscale`. |

Names inside the extensions repository also follow the id:
- the folder and test file: `tests/private-network-tailscale.test.mjs`;
- comments: "the Tailscale extension's server part";
- the README.

### Classification (SR-003)

- **task_size:** Large. Three repositories; two migrations; server, web, extension and program.
- **architectural_risk:** High. Persisted-data migrations, a stored contract (`peers.json`), the admission rule (NAS-47), and the release order across repositories.
- **Escalation:** any finding that the migration can lose the membership or lock startup; any need to change the extension contract v1.

## Current-State Read

The node has one slot for its network, the role `private-network`. The server always resolves it by role: `ExtensionManager.enabledProvider("private-network")` (`private-network-role.ts:119`), with at most one such extension on per node (`extension-manager.ts:148`).

The web never sees the role, because the extension item lacks it (`extension-item.ts`; GraphQL `ExtensionItemGql`). It finds "the network" by the Tailscale extension's id in three places:
- `PrivateNetworkCard.vue:189`;
- `NodeJoinFirstNotice.vue:29`;
- `ExtensionsManager.vue:44`.

It also hard-codes the network's label "Tailscale" (`privateNetworkNodesStore.ts:105`).

The extension itself is named "Private Network" in its package, catalog and page. Core texts, server messages and docs repeat that name. The structure is otherwise healthy: role, contract and server resolution need no change.

## Task Size And Architectural Risk (Mandatory)

> **Superseded by SR-003:** Large / High (see "Classification (SR-003)"). The text below is round 1's.

- **Task size:** Medium.
- **Size rationale:** about 25 files across two repositories:
  - **Code:** server (item field and GraphQL, 3 messages), web (one getter, 3 components, 1 store getter removed, texts en+zh-CN), the extension (manifest, page, server-part messages, version).
  - **Tests and docs:** the tests that assert the changed texts, and the docs.

  Mostly wording. The only structural change is the role-based lookup.
- **Architectural risk:** Low.
- **Risk rationale:**
  - One additive field in the node's own API (a clean cut by DESIGN.md rule 9).
  - No persistence, security, admission, concurrency or deployment change.
  - The frozen extension contract is unchanged: the name is a value, and `provides` already exists.
  - No stored name changes (rule 10; AF-2).
- **Escalation trigger:** any need to change the id, the role, a stored file or key, or the extension contract. Also a finding that the update path loses membership (AC-007). Either returns as a Design Impact.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| Code | `autobyteus-server-ts/src/extensions/domain/extension-description.ts:16-37` | `ExtensionDescription` and `ExtensionCatalogEntry` carry `provides: ExtensionRole \| null`, from the installed package or the catalog entry | The item can expose it without a new source (DEC-737-03) |
| Code | `services/extension-manager.ts:259-310` | `itemOf` builds the item from `shown = installed description ?? catalog entry` | Write `provides: shown?.provides ?? null` there |
| Code | `api/graphql/types/extensions.ts:15-38` | `ExtensionItemGql` mirrors the item "field for field" | Add the field |
| Code | web `types/extensions.ts`, `graphql/queries/extensionsQueries.ts`, `stores/extensionsStore.ts:68-74` | Item type, fragment, getters (`itemOf`) | Add `provides`; add the `networkExtension` getter |
| Code | web `PrivateNetworkCard.vue:189-209`, `NodeJoinFirstNotice.vue:26-31`, `ExtensionsManager.vue:44`, `privateNetworkNodesStore.ts:105` | The id lookups and the hard-coded label | Replace with role lookups and the provider's name |
| Code | web `types/extensions.ts` `extensionTextOf` | The localized name of an item | Reuse for the provider's name |
| Code | extension `server/index.mjs:288-296`, `:11` | Same program version: install keeps the program; `state/` is kept across updates | AC-007 holds by construction; proven by test |
| Rule | `DESIGN.md` rules 9, 10 | The node API is a clean cut; extension contract frozen; IDs are values | No fallback; keep the id |
| Grep | `[\"']private-network[\"']` in app code | Server uses only the role (and the slot's socket folder); web uses the id in 3 places | Exactly those 3 change |

## Intended Change

Name the extension **Tailscale**. Make the app find "the node's network extension" by its role and label the network with that extension's own name. Reword "Private Network" (the name) to the slot's words in core, and to Tailscale's words in the extension. Change no stored data.

## Change Scope (Mandatory)

- **In scope:** UC-001…UC-005.
  - **Server:** the item field, the GraphQL field, three slot messages.
  - **Web:** the item type and fragment, the store getter, `PrivateNetworkCard.vue`, `NodeJoinFirstNotice.vue`, `ExtensionsManager.vue`, `privateNetworkNodesStore.ts` (label removed), texts en+zh-CN.
  - **Extensions repo:** `private-network/` manifest, page, server-part messages, version 1.0.1, `catalog.json` entry (prepared, not released), README.
  - **Docs:** GLOSSARY, server module docs, web settings doc. RELEASE.md only on the founder's yes.
  - The tests asserting changed texts.
- **Derived consumers of the changed item (Principle 11):**
  - the Extensions page cards: unchanged, the field is ignored;
  - the voice-input lookups: unchanged;
  - the e2e fixture `nodes-sections-layout.page.vue`: gains `provides`.
  - Nothing else reads `ExtensionItem`.
- **Deliberately left alone:**
  - the id, the role name, `PRIVATE_NETWORK_VISIBLE`, the REST routes `/rest/private-network/*`, the server folder `src/private-network/` and the web store and component names, which all name the slot correctly;
  - Phone Setup's Tailscale way;
  - the Tailscale-specific advice texts `possiblyBlocked` and `blockedAdvice` (DEC-737-05);
  - the program and its repository (FU-737-01).
- **Follow-ups:** FU-737-01 (`follow-ups.md`).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Kind | REQ / AC | Trigger | Change / preserved | Target path |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001; AC-001 | Extensions page | Name/description from the package/catalog (values change) | unchanged path; DS-001 carries `provides` |
| BEH-002/003 | User | REQ-003/004; AC-002/003/004 | Nodes → This node | Found by role; texts take the provider's name | DS-001 → DS-002 |
| BEH-004 | User | REQ-002; AC-005 | The extension's page | Texts only | extension package |
| BEH-005 | System | REQ-003; AC-004 | Any lookup | By role, both sides | DS-001/DS-002 |
| BEH-006 | System | REQ-006; AC-006 | Role calls | Messages only | unchanged path |
| BEH-007 | Contract | REQ-007; AC-007/008 | Update | Preserved | the extension's `install()` (unchanged) |
| BEH-008 | Operational | REQ-008; AC-009 | Docs | Wording | — |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- **Change posture:** Refactor, together with a wording change.
- **Current design issue found:** yes.
- **Structural triggers that fire:**
  1. **Vocabulary drift (15):** "Private Network" names the slot and the Tailscale extension. Response: rename the extension's visible name and its texts; the slot keeps the word.
  2. **Several kinds (1):** "the network" is one kind today, but the web encodes it as one id. Response: look it up by role.
  3. **Data contract (17):** one field is added to the item. Contract and validation below.
- **Triggers ruled out:**
  - **Persisted-data transition (5):** no stored shape changes (AF-2).
  - **Legacy cleanup (8):** no compatibility path is kept. The new app with an old package simply shows the package's own name.
  - **Empty indirection (13):** no new layer. The getter is a selection rule on the store that owns the list.
  - **Derived data (11):** see the deviation below.
- **Deliberate deviation (Principle 11, "each fact has one owner"):** the server owns "which extension serves the role" (`enabledProvider`), and the web selects among items too.
  - The web's rule only chooses which item to *show*: the one installed and on, else installed, else the only one offered.
  - The case that matters (on) cannot differ from the server's, because the server enforces at most one on per role.
  - Making the server name a provider in every state would add a second field for a presentation choice.
  - The reason holds while at most one may be on.
- **Root cause classification:** Boundary or ownership issue: the web encodes a provider's identity where it means the role. Also vocabulary drift.
- **Refactor needed now:** yes (Task direction).
- **Evidence:** the investigation's Source Log; the grep for id literals.
- **Design response:** role lookup plus renaming, below.
- **Intentional deferrals:**
  - The provider-neutral advice texts are for 736 (DEC-737-05). Residual risk: none while Tailscale is the only network extension.
  - The program's name: FU-737-01.

## Terminology

- **Private network:** the node's network slot (role `private-network`) and the Nodes card that shows it. It never names an extension.
- **Network extension:** an extension whose `provides` is `private-network`.
- **Tailscale extension:** the network extension with id `private-network`, named "Tailscale".
- **GLOSSARY.md** is updated to these words in this change (Principle 15).

## Legacy Removal Policy (Mandatory)

> **Superseded in part by SR-003:** the id `private-network` is renamed (`private-network-tailscale`) by a sealed migration, not kept. Round 1's removals below still apply.

- **Obsolete paths:**
  - the three id lookups;
  - the hard-coded label `networkLabel` in `privateNetworkNodesStore.ts`;
  - every use of "Private Network" as the extension's name (code, texts, tests, docs).
- **Compatibility kept:** none.

## Data Contract

> **Superseded by SR-003 ("SR-003 Data Contract"):** the ids below (`"id": "private-network"`) and "Identities: unchanged" are round 1's. After SR-003 the id is `private-network-tailscale`, and `peers.json` rows gain `provider`. The `provides` field is unchanged.

- **Contract location:** this section. The node's extension API is described in `autobyteus-server-ts/docs/modules/extensions.md` §6, which this change updates.
- **Shown to the user:** in the approval request for this design (2026-12-05).

| Record / Message | Boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `ExtensionItem` (server) / `ExtensionItemGql` / web `ExtensionItem` | Node GraphQL `extensions` → web | `provides` (`"private-network"` or `null`) | The role this extension fills on a node, from its installed package, else its catalog entry; `null` for none or an unknown value | `ExtensionManager.itemOf`: `provides: shown?.provides ?? null` | web `extensionsStore.networkExtension`; `ExtensionsManager.vue` (blocked notice slot) |

- **Identities:** unchanged. An item is identified by `id`; `provides` is a property.
- **Invariants:**
  - At most one item with `provides: "private-network"` has `state: "installed"` and `enabled: true` (server rule, unchanged).
  - `provides` is the same in every state of an item, because it comes from the same description as `name`.
- **Examples:**
  - **Offered, not installed:** `{ "id": "private-network", "name": "Tailscale", "translations": { "zh-CN": { "name": "Tailscale", … } }, "state": "notInstalled", "provides": "private-network", … }`
  - **Installed, old package:** `{ "id": "private-network", "name": "Private Network", "state": "installed", "enabled": true, "installedVersion": "1.0.0", "update": "available", "provides": "private-network", … }`
  - **Voice Input:** `{ "id": "voice-input", "name": "Voice Input", "provides": null, … }`

### Data Contract Validation

| Scenario | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-002 | Not installed: the card offers setup | `networkExtension` = the one offered with the role; its localized name | — | Yes |
| SCN-002 | Installed, off | `networkExtension` = installed one; `enabled: false` → "{{name}} is installed but turned off" | — | Yes |
| SCN-002 | No catalog, nothing installed | no item with the role → generic texts | — | Yes |
| SCN-003 | Joined | `networkExtension` (installed, on) name + the overview's account | — | Yes |
| SCN-005 | Blocked notice on the Extensions page | `item.provides === "private-network"` | — | Yes |
| SCN-006 | Old package installed, new app | installed description's `provides` (1.0.0 has it) and name "Private Network" | — | Yes (truthful old name until updated) |

- **Checks run:**
  - The published catalog entry and the 1.0.0 package's `extension.json` both carry `"provides": "private-network"` (read-only: `gh release download catalog …`; `autobyteus-extensions/private-network/extension.json`).
  - `ExtensionCatalogEntry` extends `ExtensionDescription`, which has `provides` (`extension-description.ts:24-37`).
- **Contract changes the validation caused:** none.

## Persisted Data / State Transition Decision

> **Superseded by SR-003:** Migration Required, two sealed migrations (see the SR-003 Design checklist). The text below is round 1's.

**Not Affected.** No stored file, key, folder or setting changes:
- the id `private-network` (a value: `state.json` key, data folder, catalog id), the role and `PRIVATE_NETWORK_VISIBLE` are kept;
- the extension's `state/`, `installation.json` and `last-machine.json` are untouched by a same-program-version update (`index.mjs:288-296`).

## Data-Flow Spine Inventory

| Spine | Scope | Behavior | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-001/005 | Catalog entry / installed `extension.json` | Web `ExtensionItem.provides` | `ExtensionManager` | The role reaches the web |
| DS-002 | Primary | BEH-002/003 | Nodes → This node opens | Card text with the provider's name, link to Extensions | `PrivateNetworkCard.vue` with `extensionsStore.networkExtension` | The visible fix |

## Primary Execution Spine(s)

- **DS-001:** `extension.json / catalog entry -> ExtensionDescription reader -> ExtensionManager.itemOf -> GraphQL extensions -> extensionsStore.list`
- **DS-002:** `Nodes page -> PrivateNetworkCard (mode) -> extensionsStore.networkExtension -> extensionTextOf(name, locale) -> text / link`

## Spine Narratives (Mandatory)

| Spine | Narrative | Nodes | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The description a node reads for every extension already has its role. The manager copies it onto the item it reports, as it does with `name`. | description, item, GraphQL, store | `ExtensionManager` | none |
| DS-002 | The card asks the store for the network extension. Its state picks the mode as today; its localized name fills the texts and the joined label. Without one, the texts are generic. | card, store getter, `extensionTextOf` | `PrivateNetworkCard.vue` | localization |

## Spine Actors / Main-Line Nodes

`ExtensionManager`, the GraphQL resolver, `extensionsStore`, `PrivateNetworkCard.vue`, `NodeJoinFirstNotice.vue`, `ExtensionsManager.vue`.

## Ownership Map

- **`ExtensionManager`:** owns the item (unchanged), now with `provides`.
- **`extensionsStore`:** owns the list and its selections (`itemOf`, `canInstall`, `networkExtension`).
- **The components:** own their presentation and modes (unchanged rules).
- **The extension package:** owns its own texts.

## Thin Entry Facades / Public Wrappers

The GraphQL type is a thin mirror of the item (it exists for the transport) and owns nothing.

## Removal / Decommission Plan (Mandatory)

| Item | Why unnecessary | Replaced by | Notes |
| --- | --- | --- | --- |
| `itemOf('private-network')` (card), `items.find(id === 'private-network')` (join notice), `item.id === 'private-network'` (manager) | The id stands where the role is meant | `extensionsStore.networkExtension`; `item.provides === 'private-network'` | — |
| `privateNetworkNodesStore.networkLabel` and its test | Hard-codes "Tailscale" | the card computes `name` + ` · account` | Dead after the move; its only readers are the card's two lines |
| Texts naming "Private Network" as the extension (`setup.lead/action/off/open`, `dockerGuide.connectStep3`, en+zh-CN) | Wrong name | parameterized texts (Text Changes) | — |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| Localization (`extensionTextOf`, i18n catalogs) | DS-002 | the card, the notice | the provider's name in the app's language; the texts |

## Ownership Boundaries

- The server is authoritative for the role and for which extension is on.
- The web reads `provides` only through the store (`networkExtension`) or from the item itself (`ExtensionsManager`). No component searches the list on its own.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden |
| --- | --- | --- | --- |
| `extensionsStore.networkExtension` | the selection among items with the role | `PrivateNetworkCard.vue`, `NodeJoinFirstNotice.vue` | `items.find(…id…)` or a provider id literal in a component |

## Dependency Rules

- **Allowed:** components → `extensionsStore`; `extensionsStore` → `types/extensions.ts`.
- **Forbidden:** app code naming a provider id or a provider name ("Tailscale") to identify or label the network. Exceptions: DEC-737-05's advice texts and the Docker guide's example.
- **Collaborators:** no new process-wide lookup; components keep using the Pinia stores as today (None new).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `ExtensionItem.provides` | one extension | its role | — | additive field |
| `extensionsStore.networkExtension: ExtensionItem \| null` | the node's network extension | returns the item with `provides === 'private-network'`: installed and on, else installed, else the only one offered, else `null` | role constant | a selection rule, not a forwarder |

## Interface Boundary Check

| Interface | Singular | Explicit | Risk | Action |
| --- | --- | --- | --- | --- |
| `networkExtension` | Yes | Yes (role) | Low | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same meaning everywhere | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| the slot | private network | Yes | Yes after this change | Low | GLOSSARY entry rewritten |
| the extension | Tailscale (extension), id `private-network` | Yes | Yes | Low: the id equals the role name | GLOSSARY says the id is historical and is a value, not a name |
| store getter | `networkExtension` | Yes | Yes | Low | — |
| program | AutoByteus Network program | Partly (generic) | — | Medium once a second network exists | FU-737-01 |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision | Why |
| --- | --- | --- | --- |
| the role on the item | `ExtensionDescription.provides` | Reuse | already read |
| localized name | `extensionTextOf` | Reuse | the card already uses it |
| the selection | `extensionsStore` getters | Extend | owner of the list |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Decision |
| --- | --- | --- |
| Server extensions (`src/extensions`) | item field, GraphQL | Extend |
| Server private network (`src/private-network`, `remote-collaboration/channel`, `compositions`) | 3 messages | Modify |
| Web extensions (`types`, `graphql`, `stores/extensionsStore.ts`, `components/settings/ExtensionsManager.vue`) | field, getter, slot check | Extend |
| Web nodes (`components/settings/nodes`, `stores/privateNetworkNodesStore.ts`, i18n) | lookups, label, texts | Modify |
| Extensions repo (`private-network/`, `catalog.json`, README, tests) | name, texts, version | Modify |
| Docs | wording | Modify |

## Draft File Responsibility Mapping / Final File Responsibility Mapping

The responsibilities are unchanged per file; no file is added. The final mapping equals the target mapping below.

## Reusable Owned Structures Check / Shared Structure Tightness Check

`ExtensionItem` gains one field with one meaning, the same as `ExtensionDescription.provides`. There is no new shared structure, and the role constant is one value in `types/extensions.ts`.

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

**This repository (`codex/autobyteus-737-extension-names`):**

| Path | Change |
| --- | --- |
| `autobyteus-server-ts/src/extensions/domain/extension-item.ts` | add `provides: ExtensionRole \| null` (doc: "From the installed package, else the catalog entry") |
| `autobyteus-server-ts/src/extensions/services/extension-manager.ts` | `itemOf` base: `provides: shown?.provides ?? null` |
| `autobyteus-server-ts/src/api/graphql/types/extensions.ts` | `@Field(() => String, { nullable: true }) provides` |
| `autobyteus-server-ts/src/private-network/private-network-role.ts` (`:120`, `:125`, `:56`/`:104` comments), `src/compositions/private-network-composition.ts:48-52`, `src/remote-collaboration/channel/peer-connector.ts:74,80` | messages → slot words (Text Changes); comments that say "Private Network" as the extension → "the network extension" |
| `autobyteus-server-ts/tests/unit/private-network/*.test.ts`, `tests/unit/remote-collaboration/peer-{connector,client}.test.ts`, extension-manager tests | expected texts; one item test asserts `provides` for an installed and a catalog-only item |
| `autobyteus-web/types/extensions.ts` | `provides: 'private-network' \| null` on `ExtensionItem`; `export const PRIVATE_NETWORK_ROLE = 'private-network'` |
| `autobyteus-web/graphql/queries/extensionsQueries.ts` | fragment adds `provides` |
| `autobyteus-web/stores/extensionsStore.ts` | getter `networkExtension` (rule in Interface Boundary Mapping) |
| `autobyteus-web/components/settings/nodes/PrivateNetworkCard.vue` | `item` = `extensions.networkExtension`; `networkName` = its localized name; texts with `{{name}}`; generic variants when `null`; the network line and the found lead use `networkName` + ` · account` |
| `autobyteus-web/components/settings/nodes/NodeJoinFirstNotice.vue` | the same role lookup and name |
| `autobyteus-web/components/settings/ExtensionsManager.vue` | `v-if="item.provides === PRIVATE_NETWORK_ROLE"` |
| `autobyteus-web/stores/privateNetworkNodesStore.ts` | remove `networkLabel` (keep `ownerAccount`) |
| `autobyteus-web/localization/messages/{en,zh-CN}/privateNetworkNodes.ts` | Text Changes |
| web tests: `PrivateNetworkCard.spec.ts`, `PrivateNetworkBlockedNotice.spec.ts`, `privateNetworkNodesStore.spec.ts`, `extensionsStore` spec, `NodeJoinFirstNotice` spec if present, `tests/e2e/fixtures/nodes-sections-layout.page.vue` | role-based fixtures, including one provider with another id and name (AC-004); new texts |
| `GLOSSARY.md` | rewrite **Private Network** entry (Text Changes) |
| `autobyteus-server-ts/docs/modules/extensions.md` (§6 item fields, `:107,137,155,174`), `docs/modules/private_network.md`, `autobyteus-web/docs/settings.md` | wording; `provides` in the item |
| `RELEASE.md:853-867` | the approved wording, in its own commit (DEC-737-06, the founder's yes 2026-12-05) |

**Extensions repository (`AutoByteus/autobyteus-extensions`, a ticket worktree from `origin/main`, branch `codex/autobyteus-737-extension-names`):**

| Path | Change |
| --- | --- |
| `private-network/extension.json` | `version` 1.0.1; `name` "Tailscale"; `description` (DEC-737-02); zh-CN name "Tailscale", description translated |
| `private-network/ui/index.html` | `<title>`, the generic texts and their zh-CN map entries (Text Changes); header comment |
| `private-network/server/index.mjs` | status messages (Text Changes); header comment |
| `tests/private-network.test.mjs` | expected messages; a test that an update with the same program version keeps `state/` and does not download (if not already covered) |
| `catalog.json` | the `private-network` entry prepared for 1.0.1 (name, description, translations, version, `packageUrl` …`private-network-v1.0.1/private-network-1.0.1.tar.gz`; `sha256` filled only when the package is released, on the founder's word) |
| `README.md` | the table row and the section titles say "Tailscale (`private-network`)" |

## Text Changes (normative after the founder's approval)

**Core (web, `privateNetworkNodes.ts`):**

| Key | en now | en new | zh-CN new |
| --- | --- | --- | --- |
| `setup.lead` | …Needs the Private Network extension on this node. | Find your other AutoByteus nodes and pair with other people’s nodes without typing addresses. Needs a network extension on this node: {{name}}. | 无需输入地址即可找到你的其他 AutoByteus 节点并与他人的节点配对。需要在本节点上安装网络扩展：{{name}}。 |
| `setup.leadNone` (new) | — | …without typing addresses. Needs a network extension on this node. | …需要在本节点上安装网络扩展。 |
| `setup.action` | Set up Private Network | Set up {{name}} | 设置 {{name}} |
| `setup.actionNone` (new) | — | Set up a private network | 设置私有网络 |
| `setup.off` | Private Network is installed but turned off on this node. | {{name}} is installed but turned off on this node. | 已安装 {{name}}，但在此节点上已关闭。 |
| `setup.open` | Open Private Network | Open {{name}} | 打开 {{name}} |
| `dockerGuide.connectStep3` | …→ Settings → Extensions → Private Network. | To put it on your private network: open the node’s window → Settings → Extensions, and set up a network extension such as Tailscale. | 要把它加入你的私有网络：打开该节点的窗口 → 设置 → 扩展，并设置一个网络扩展，例如 Tailscale。 |
| network line (`nodes.sections.networkLine`, unchanged key) | On Tailscale · alex@… (hard-coded) | On {{name}} · alex@… (the provider's name) | same |

Unchanged (they name the slot): `title` "Private network", `findable.*`, `found.title`, `found.empty`, `rowTag`, `foundLead`, `nodeCode.needsJoin`.

**Server (slot messages):**
- "Private Network is not set up on this node." → "No private network is set up on this node."
- "The Private Network extension answered {action} in a form this node does not read…" → "The network extension answered {action} in a form this node does not read…"
- "it is on the private network, and this node's Private Network is not on" → "it is on the private network, and this node's private network is not on"

**The extension (en; zh-CN "私有网络" → "Tailscale 网络" in the same phrases):**
- **Name:** "Tailscale".
- **Description:** "Connect your AutoByteus nodes through your Tailscale account. This computer needs no Tailscale app: AutoByteus joins as a machine of its own. AutoByteus is never opened to the internet. Needs no administrator password; downloads about 30 MB on install."
- **Page:**
  - `<title>`: Tailscale.
  - "Join your private network" → "Join your Tailscale network".
  - "Every machine on your private network, AutoByteus or not…" → "Every machine on your Tailscale network, AutoByteus or not…".
  - "Leave this private network(?)" → "Leave your Tailscale network(?)".
  - "Its pairings over the private network stop working…" → "Its pairings over Tailscale stop working…".
  - "…so it is not on your private network." → "…so it is not on your Tailscale network."
- **Status messages:**
  - off: "Tailscale is installed but turned off on this node.";
  - missing: "…Remove Tailscale and install it again.";
  - notJoined: "Not on your Tailscale network yet. Sign in with Tailscale below.";
  - joined: "Connected to your Tailscale network as {name}.";
  - noSocket: "This AutoByteus does not give Tailscale its connection socket. Update AutoByteus.";
  - not released: "…so Tailscale cannot be installed. Nothing was downloaded.".

**GLOSSARY (replaces "Private Network:"):**
- **Private network:** the node's network slot (the extension role `private-network`) and the Nodes card that shows it. A network extension fills it; at most one is on per node. Being on it, or in its machine list, grants nothing: nodes on it still pair.
- **Tailscale extension:** the network extension with id `private-network` (the id is older than its name and stays). It runs the **AutoByteus Network program** (Tailscale's `tsnet`) so the node joins the owner's tailnet as a machine of its own. Not the computer's own Tailscale app.

**RELEASE.md (DEC-737-06: the founder said yes on 2026-12-05; its own commit, exactly this wording):**
- "The program the Private Network extension runs (a Tailscale `tsnet` build that joins the owner's private network in userspace)" → "The program the Tailscale extension (id `private-network`) runs (a Tailscale `tsnet` build that joins the owner's tailnet in userspace)".
- "until the catalog lists `private-network` the app's Private Network card has nothing to install." → "until the catalog lists `private-network` the Tailscale extension is not offered, and the app's Private network card has nothing to install."

## Folder Boundary Check

No folders change.

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided |
| --- | --- | --- |
| Lookup | `const item = computed(() => extensions.networkExtension)` | `extensions.itemOf('private-network')` |
| Label | `` `${networkName} · ${account}` `` from the item's localized name | `` `Tailscale · ${account}` `` |
| Manager slot | `v-if="item.provides === PRIVATE_NETWORK_ROLE"` | `v-if="item.id === 'private-network'"` |

## Backward-Compatibility Rejection Log (Mandatory)

> **Superseded in part by SR-003:** "keep the id" no longer holds. The id is renamed by a migration, which is not a compatibility mechanism. The other rejections stand. Release-order windows: see "SR-004 Release Order Across Versions".

| Candidate | Why considered | Decision | Replacement |
| --- | --- | --- | --- |
| Web fallback to the id when `provides` is missing (older server) | Desktop windows of older nodes | Rejected (DESIGN.md rule 9: the node API is a clean cut) | — |
| Rename the id with an alias from the old id | Name purity | Rejected (rule 10: the id is a value; an alias would be a second name) | keep the id |
| Keep `networkLabel` beside the new label | Fewer test edits | Rejected | removed |

## Change / Refactor Sequence

1. **This repository:**
   1. the server field and GraphQL;
   2. the web type, fragment and getter;
   3. the components, the store (label removed) and the texts;
   4. the server messages;
   5. tests;
   6. docs and GLOSSARY.
   7. RELEASE.md as a separate commit with the approved wording (the founder's yes, 2026-12-05).
2. **Extensions repository:**
   1. version 1.0.1, manifest, page, messages, tests, README;
   2. the prepared `catalog.json` entry (without `sha256` until release).
   3. Merge to `main` with the founder's merge approval, as for the app. No tag, no release, no catalog run.
3. **Delivery:** the app part merges to `personal` per RELEASE.md. The package release (tag `private-network-v1.0.1`), the catalog release and any app release wait for the founder's word.

## Key Tradeoffs

- **Plain "Tailscale" instead of a descriptive name:** clear next to "Voice Input" and future "WireGuard". The description carries the "no app needed" fact.
- **Where several networks are supported (the founder asked, 2026-12-05):** he had first thought of "Private Network" as one extension with several providers inside (Tailscale now, our own later). This design puts the provider choice one level up instead: the app's private-network slot takes one network extension per provider (Tailscale, later WireGuard), and the Nodes card shows whichever is on. Reasons:
  - each provider brings its own program, sign-in and page;
  - each can be released and updated on its own;
  - a user downloads only the network they use;
  - the slot already enforces one on per node.

  The multi-provider idea is kept; the "provider" is an extension.
- **The web selection rule** (a deviation from Principle 11, explained above) instead of a server-side "current provider" field. It is a presentation choice; the invariant stays the server's.

## Risks

- **R-1:** zh-CN wording quality. Mitigation: reviewed like the 661 texts.
- **R-2:** the update path. Proven by the extension's own test (same program version, `state/` kept). A real-tailnet run on the founder's own nodes happens only when he updates (no change to his nodes here).

## Guidance For Implementation

- **Reproduction:** none. Start from the grep for `'private-network'` and "Private Network". At the end, both return only the role constant, the slot's routes and folders, the id in the extensions repository and test fixtures, and ticket history.
- **Extensions repository:** create its ticket worktree from `origin/main` and never write in `/Users/normy/autobyteus_org/autobyteus-extensions` itself (the founder's checkout).
- **What not to do:** no tag, no release, no catalog workflow run, no change to any running node.
