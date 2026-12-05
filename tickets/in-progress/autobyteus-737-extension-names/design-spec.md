# Design Spec — autobyteus-737

## Solution And Approval Basis

- **Current solution revision ID:** SR-001
- **Approved requirements baseline:** `requirements-doc.md` SR-001, approved by the Solution Designer within the direction (user informed).
- **Behavior-defining supplements:** none.
- **User approval of the design:** Obtained. The founder answered "yesss" on 2026-12-05, in the Solution Designer's conversation, to the message asking (1) approval of this design and its wording and (2) yes or no for the RELEASE.md wording. Both are approved, including the RELEASE.md change in its own commit.
- **Design status:** Ready (approved by the founder).
- **Canonical investigation notes:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names/tickets/in-progress/autobyteus-737-extension-names/investigation-notes.md`
- **Authorities read (2026-12-05):**
  - `references/architecture-design.md`;
  - `references/design-principles.md`;
  - `DESIGN.md` (repository root; rules 9 and 10 decide AF-1 and AF-2);
  - `GLOSSARY.md` (lines 50–70).
  - Design examples were not needed.
- **Conflicts or discrepancies:** none.

## Current-State Read

The node has one slot for its network, the role `private-network`. The server always resolves it by role: `ExtensionManager.enabledProvider("private-network")` (`private-network-role.ts:119`), with at most one such extension on per node (`extension-manager.ts:148`).

The web never sees the role, because the extension item lacks it (`extension-item.ts`; GraphQL `ExtensionItemGql`). It finds "the network" by the Tailscale extension's id in three places:
- `PrivateNetworkCard.vue:189`;
- `NodeJoinFirstNotice.vue:29`;
- `ExtensionsManager.vue:44`.

It also hard-codes the network's label "Tailscale" (`privateNetworkNodesStore.ts:105`).

The extension itself is named "Private Network" in its package, catalog and page. Core texts, server messages and docs repeat that name. The structure is otherwise healthy: role, contract and server resolution need no change.

## Task Size And Architectural Risk (Mandatory)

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

- **Obsolete paths:**
  - the three id lookups;
  - the hard-coded label `networkLabel` in `privateNetworkNodesStore.ts`;
  - every use of "Private Network" as the extension's name (code, texts, tests, docs).
- **Compatibility kept:** none.

## Data Contract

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
