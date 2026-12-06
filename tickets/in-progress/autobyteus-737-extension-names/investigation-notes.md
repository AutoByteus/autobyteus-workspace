# Investigation Notes — autobyteus-737

## Investigation Meta

- Package identifier: `autobyteus-737-extension-names`
- Request / ticket: Task autobyteus-737 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), "Name extensions by their network: the 'Private Network' extension is the Tailscale extension". From `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), 2026-12-05. Prerequisite of autobyteus-736.
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names`
- Repository mode: Git (two repositories)
  - **This repository:** branch `codex/autobyteus-737-extension-names`, base `origin/personal` @ `b441ecbb5c` (fetched 2026-12-05). Finalization target: `origin/personal`.
  - **Second repository:** `AutoByteus/autobyteus-extensions` (local checkout `/Users/normy/autobyteus_org/autobyteus-extensions`, `main` @ `0f3077a`, read only so far). Its changes need a ticket worktree of their own, created by implementation from `origin/main`. Finalization target: `origin/main`. The package release and the catalog release wait for the founder's word.
- Bootstrap result: worktree created; ticket folder `tickets/in-progress/autobyteus-737-extension-names/`.
- Bootstrap blocker: none.
- Current solution revision ID: SR-001
- Authorities read: `references/requirements-engineering.md` (2026-12-05); `references/ticket-scope.md` (2026-12-05). The design phase's reading gate is recorded in `design-spec.md`.
- Investigation status: complete for requirements; the architecture findings are below.

## Initial Request And Clarifications

- **Original request (the founder, 2026-12-05, in the Solution Designer's conversation):**
  - "i even think the extension module currently is very confusing. its actually for tailscale right?"
  - "first we should refactor obviously, its so confusing currently."
  - About the next extension: "not the tailscale extension, because we could build more and more extensions".
- **Task constraints:**
  - The catalog change is a signed release, so it needs his word.
  - Keep the id `private-network` by default. Changing it needs a sealed migration and his approval.
  - Scope and design are approved by him before anything is built.
  - Nothing already installed may break, and nothing changes on his running nodes.
- **Context:** autobyteus-736 (plain WireGuard; later a "Use my own VPN / Host a network" extension) waits for this Task.

## Product And Domain Understanding

- **Product area:** Settings → Extensions; Nodes → Manage Nodes (This node's private-network line, Found on your private network, Asking to pair); the extension's own page; the signed extension catalog.
- **Terms:**
  - **Role `private-network`:** the slot a network extension fills. At most one extension that is on may fill it per node.
  - **The Tailscale extension:** id `private-network`, today named "Private Network". It runs the AutoByteus Network program (repository `AutoByteus/autobyteus-network`, Tailscale's `tsnet`), so the node joins the owner's tailnet as a machine of its own.
  - **The computer's own Tailscale app:** a different thing. Phone Setup's "Tailscale" way and the Tailscale admission range use it.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-05 | Command | `gh release download catalog -R AutoByteus/autobyteus-extensions -p extensions-catalog.json` | Two entries: `voice-input` "Voice Input"; `private-network` "Private Network", "Connect your AutoByteus nodes through your Tailscale account…", `provides: private-network`, 1.0.0. |
| 2026-12-05 | Code | `autobyteus-extensions/private-network/extension.json` | name "Private Network", zh-CN "私有网络"; description names Tailscale. |
| 2026-12-05 | Code | `autobyteus-extensions/private-network/ui/index.html` (254 lines) | Page `<title>Private Network</title>`. Generic texts: "Join your private network", "Leave this private network(?)", "Every machine on your private network…", "…it is not on your private network", pairings "over the private network". Everything else names Tailscale. zh-CN map in the same file. |
| 2026-12-05 | Code | `autobyteus-extensions/private-network/server/index.mjs` (387 lines) | Status texts: "Private Network is installed but turned off on this node.", "…Remove Private Network and install it again.", "Not on your private network yet. Sign in with Tailscale below.", "Connected to your private network as X.", "This AutoByteus does not give Private Network its connection socket…", "…so Private Network cannot be installed…". `install()` keeps the program when the pinned program version is already installed ("already here; kept"). `state/` (Tailscale membership) is kept across updates. |
| 2026-12-05 | Doc | `autobyteus-extensions/README.md` | Table row `private-network`; section "Private Network: the program pin…"; release order "Private Network's order"; env `AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL`. |
| 2026-12-05 | Code | `autobyteus-server-ts/src/extensions/domain/extension-description.ts:16-20`, `services/extension-manager.ts:148,192-208,383` | Role `private-network`; one extension on per role (`EXTENSION_ROLE_TAKEN`); the server resolves the provider **by role** (`enabledProvider`). |
| 2026-12-05 | Code | `autobyteus-server-ts/src/extensions/domain/extension-item.ts`, `services/extension-manager.ts:259-310`, `api/graphql/types/extensions.ts` | The item sent to the web has id, name, description, translations… but **no `provides`**, although the description it is built from has it (installed package, else catalog entry). |
| 2026-12-05 | Code | `autobyteus-web/components/settings/nodes/PrivateNetworkCard.vue:189`, `NodeJoinFirstNotice.vue:29`, `components/settings/ExtensionsManager.vue:44` | The web finds the network extension **by the fixed id** `'private-network'` in three places. |
| 2026-12-05 | Code | `autobyteus-web/stores/privateNetworkNodesStore.ts:105` | `networkLabel` is hard-coded: `Tailscale · <account>` or `Tailscale`. |
| 2026-12-05 | Code | `autobyteus-web/localization/messages/en/privateNetworkNodes.ts` (+ zh-CN) | Texts naming the extension "Private Network": `setup.lead` ("Needs the Private Network extension"), `setup.action` ("Set up Private Network"), `setup.off` ("Private Network is installed but turned off…"), `setup.open` ("Open Private Network"), `dockerGuide.connectStep3` ("… → Settings → Extensions → Private Network"). Generic, correct uses of "private network" (the card): `title`, `found.title`, `findable.*`, `found.empty`, `rowTag`, `foundLead`, `needsJoin`. Tailscale-specific advice in core: `possiblyBlocked` ("Your tailnet's access rules…"), `blockedAdvice` ("In the Tailscale admin console…"). |
| 2026-12-05 | Code | `autobyteus-server-ts/src/private-network/private-network-role.ts:120,125`, `compositions/private-network-composition.ts:52`, `remote-collaboration/channel/peer-connector.ts:74` | Server messages naming the extension: "Private Network is not set up on this node.", "The Private Network extension answered … in a form…", "…this node's Private Network is not on". Unit tests assert these strings. |
| 2026-12-05 | Doc | `GLOSSARY.md:58`; `autobyteus-server-ts/docs/modules/extensions.md:107,137,155,174`; `docs/modules/private_network.md:1-26`; `autobyteus-web/docs/settings.md:306-514`; `RELEASE.md:853-867` | The docs call the extension "Private Network" or "the Private Network extension". RELEASE.md is a project rule file. |
| 2026-12-05 | Code | `autobyteus-web/localization/messages/en/settings.ts:255-344`, `phoneSetupRemoteNode.ts` | Phone Setup's "Tailscale" means the computer's own Tailscale app. Not the extension; out of scope. |
| 2026-12-05 | Code | iOS/Android, docker launcher scripts, `docs/ios_mobile_access.md` | Only generic "private network" wording; they never name the extension. Out of scope. |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Trigger | Current Path / Outcome | Evidence |
| --- | --- | --- | --- | --- |
| BEH-001 | User | Owner opens Settings → Extensions | The card for id `private-network` reads "Private Network — Connect your AutoByteus nodes through your Tailscale account…" (zh-CN "私有网络"). The name comes from the installed package, else the catalog. | catalog, `extension-manager.ts:261-266` |
| BEH-002 | User | Owner opens Nodes → This node without the extension (or with it off) | The line "Private network" says "…Needs the Private Network extension on this node" and offers "Set up Private Network" (or "Private Network is installed but turned off…" and "Open Private Network"). | `PrivateNetworkCard.vue:5-19,205-209`, texts |
| BEH-003 | User | Joined | "Private network — On Tailscale · <account>." with "Visible on my private network"; Found on your private network; Asking to pair. | `PrivateNetworkCard.vue:20-33`, store `:105` |
| BEH-004 | User | Owner opens the extension's page | Title "Private Network". Sign in with Tailscale; "Join your private network"; "Leave this private network"; machine list. | `ui/index.html` |
| BEH-005 | System | The node resolves its network | The server finds the provider by role; the web finds it by id `private-network`. | above |
| BEH-006 | System | Server errors about the slot | "Private Network is not set up on this node." etc. These reach the UI as messages. | above |
| BEH-007 | Contract | Package update | An installed package shows its own name until it is updated. An update with the same program version keeps the program and the membership. | `extension-manager.ts:261`, `index.mjs:288-296`, `:11` |
| BEH-008 | Operational | Docs/glossary/RELEASE.md | All of them call the extension "Private Network". | above |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- **Extensions repository:**
  - `private-network/extension.json` (name, description, zh-CN translations);
  - `private-network/ui/index.html` (the page and its zh-CN map);
  - `private-network/server/index.mjs` (status texts);
  - `catalog.json`;
  - `README.md`.
- **This repository:**
  - `autobyteus-web/localization/messages/{en,zh-CN}/privateNetworkNodes.ts`;
  - the server messages listed above, with the unit tests that assert them;
  - the e2e fixture `autobyteus-web/tests/e2e/fixtures/nodes-sections-layout.page.vue`;
  - the docs and the GLOSSARY.

### Structural Surfaces

- **The extension item contract** (`ExtensionItem` / `ExtensionItemGql` / web `extensionsQueries.ts`): it lacks the role.
- **The web's three lookups by id.**
- **The hard-coded network label.**

### Potential Structural Impacts

- **API:** an additive GraphQL field `provides` on the extension item.
- **Cross-version (Unknown, to be checked in design):** the desktop's web UI also opens windows of other nodes, which may run an older server. A query asking for a field that an older server does not know fails as a whole.
- **Persistence:** none. The id, the role, `state.json` and the membership state stay unchanged.
- **Security:** none. No admission, credential or role rule changes.

## Runtime, Probe, Or Reproduction Findings

None needed for requirements. The behavior is read from code and from the published catalog.
- Temporary diagnostics: none.
- Reproduction: none (a naming and lookup change).

## Stakeholder And User Evidence

| Source | Need | Implication |
| --- | --- | --- |
| Founder 2026-12-05 | The extension module is confusing; it is really the Tailscale one; more network extensions will come | Name the extension after its network. Find network extensions by role, not id, so the next one (WireGuard) fits without new confusion. |
| Task 737 | Keep the id; no release without his word; nothing installed breaks | No migration. Old app with the new package, and new app with the old package, both keep working. |

## External Contracts, Standards, And Dependencies

| Contract | Constraint |
| --- | --- |
| Extension contract v1 (`autobyteus-server-ts/docs/modules/extensions.md`) | `name`, `description`, `translations` and `provides` live in `extension.json`; the catalog entry repeats them plus `packageUrl`/`sha256`. Catalog changes are signed (Release the catalog workflow). |
| Extensions README "Releasing" | Package tag `<id>-v<version>`, then the catalog. Each step needs the founder's word. |

## Persisted Data And State Facts

- **Affected stored data:** none. The extension's id, `state.json` (enabled), `installation.json`, the membership `state/` and the visibility settings stay as they are.
- **Preserved:** an installed Tailscale extension stays joined and on through the app update and through the package update.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-001 | Unknown | Whether the web's extension query can ask an older server for a new field without failing (cross-version windows) | Design (architecture investigation) |
| R-001 | Risk | The name "Tailscale" for the extension sits next to Phone Setup's "Tailscale" way (the computer's own app) | The extension's description and GLOSSARY say it needs no Tailscale app. Recorded as DEC-737-04. |

## Requirement Implications

- The confusion has two layers:
  1. **The wording:** the extension is named like the slot.
  2. **The structure:** the app finds "the private network" by the Tailscale extension's id and hard-codes "Tailscale" as the network's label.

  Fixing only (1) would leave (2): a second network extension would be invisible to the Nodes card. The founder's "refactor" covers both.

## Architecture Investigation Findings

See `design-spec.md` (Current State) for the full trace. Added during design:

- **AF-1 (U-001 resolved by a project rule):**
  - The web queries extensions with one GraphQL document (`autobyteus-web/graphql/queries/extensionsQueries.ts`, fragment `ExtensionItemFields`) against the window's node.
  - DESIGN.md rule 9 settles it: the node's own extension API (GraphQL) is one release with the app and stays a clean cut. A new field needs no fallback for an older server.
  - What is frozen across versions is the extension contract: `extension.json`, the catalog, the server part, the page bridge. It is not changed here: the name is a value, and `provides` already exists in it.
  - An old app with the renamed package therefore works unchanged (it still finds the id `private-network`). A new app with the old 1.0.0 package shows the installed package's name "Private Network" until the package is updated. That is truthful, and it is not a compatibility mechanism.
- **AF-2 (stored names, DESIGN.md rule 10):**
  - The id `private-network` is a stored *value*: the key in `state.json`, the extension's folder, the catalog id. The rule says such values "are not names and stay as they are".
  - Keeping the id is therefore within the rule, and no migration is needed.
  - The role name `private-network` and the settings `PRIVATE_NETWORK_VISIBLE` name the slot, and that meaning stays correct.

## 2026-12-06 — Founder: rename "correct once for all"; several providers

- **His words:**
  - "please create good naming for the extension … private network is actually tailscale. please do renaming in this ticket as well. We make it correct once for all";
  - "we make the private network able to contain multiple provider, each provider itself is one … tail scale private network is free currently it's public available and for the one we're creating … not public available, we will charge … I want to make things like a correct instead of having a lot of misnaming."
- **Effect:** a requirements change (Recovery: user change to intended behavior). The id `private-network`, the program's name and the structure for several providers come into scope. Requirements go back to Ready for Approval and the design to Needs Revision. API/E2E was told to hold (2026-12-06).
- **Facts for the id change:**
  - installed extensions live in `<data>/extensions/<id>/` (`package/`, `data/`, `extension.log`), plus a `state.json` key per id (`storage/extension-state-store.ts:20-27`);
  - `readInstalled` refuses a package whose `extension.json` id differs from its folder (`extension-manager.ts:338`);
  - the app-data migrations live in `src/app-data-migrations/` (registry, runner, `released-migration-order.json`).
- **Name clash:** the program repository `AutoByteus/autobyteus-network` ("AutoByteus Network program") would collide with a future AutoByteus-hosted paid provider, the natural owner of the name "AutoByteus Network". FU-737-01 moves into this ticket if the founder agrees.

- 2026-12-06, the founder on pricing: Tailscale provider free; WireGuard provider free (for now, maybe later too); a future AutoByteus-hosted provider will be paid. Input for the UI (provider list shows cost and needs).
- 2026-12-06, the founder on the UI: the Private network area lists only providers already installed (installing happens in Settings → Extensions); choosing among them = which one is on.

## 2026-12-06 — SR-003 data contract: investigation and proof

- **The architecture holds:**
  - The 661 shape already separates the private network (core: `src/private-network/`, pairing, admission, Found, visibility) from its provider (the extension behind role `private-network`, resolved by role).
  - The role actions (`status`, `machines`, `relay`; the caller line `AUTOBYTEUS-CALLER {"machine","account","ip"}`) are provider-neutral enough for a WireGuard provider: states `notJoined`/`joined`/`unreachable`; `account` null. They grow by optional fields later.
- **Gap for several providers: `peers.json`.** Each row stores `machine` and `account` (`remote-collaboration/settings/peer-store.ts:17-27`) but not *which* provider's machine it is. Once a second provider exists, a Tailscale machine id in a row would be read as a machine of whatever provider is on now.
  - The runtime caller comes from the one provider that is on, so it can be stamped with that provider's id.
  - The stored row needs the fact, and only old data can supply it: every released `machine` row comes from the one released provider. That justifies a migration (Data Migration Guideline §2.1).
- **Desktop:** it stores no machine ids (electron: runtime proxy only). The browser and phone apps store no extension ids.
- **Extension id layout:**
  - `<data>/extensions/state.json` `{ "<id>": { "enabled": bool } }`;
  - `<data>/extensions/<id>/{package/, package.new/ (staged update), data/, extension.log}` (`storage/extension-state-store.ts:20-27,41-60`);
  - `readInstalled` requires the `package/extension.json` id to equal the folder (`extension-manager.ts:338`).
- **Proof:**
  - Probe: `probes/poc-737-contract.mjs`; result: `evidence/solution-design/poc-737-contract-result.txt`. Throwaway files only, built from the released `private-network-1.0.0.tar.gz` (SHA-256 `4d30c2b6…dd2b`, equal to the catalog's).
  - Moving the folder to `tailscale/`, rewriting only the package's `id`, and moving the `state.json` key: the released (beta.10) reader and state store read `tailscale`, and the membership bytes are kept.
  - The released 1.0.0 server part, loaded from `tailscale/`, finds its program and data ("installed but turned off").
  - A second run changes nothing.
  - `peers.json`: only the row with a `machine` gains `provider: "tailscale"`; the old-shape and plain-address rows are untouched; a second run changes nothing.
  - The extensions repository's description check accepts the ids `tailscale`, `autobyteus-network` and `wireguard`.
- **Program repository rename** (`autobyteus-network` → `autobyteus-tailscale`): GitHub redirects the old URLs, including release downloads, indefinitely, unless a new repository takes the old name ([docs](https://docs.github.com/en/repositories/creating-and-managing-repositories/renaming-a-repository); [community](https://github.com/orgs/community/discussions/22669)). Constraint: never create a new repository named `autobyteus-network`. The paid provider's program gets another repository name; its product name "AutoByteus Network" is free either way.
- 2026-12-06: the founder proposed ids `private-network-tailscale`, `private-network-wireguard`, … and asked the Solution Designer to decide. Adopted (DEC-737-09, design-spec SR-003 contract).
