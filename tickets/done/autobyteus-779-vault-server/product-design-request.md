# Product Design Request: the Vault page, several keys per provider, and sharing keys between nodes (autobyteus-779)

- **Purpose:** New Request
- **From:** the Software Engineering Team's Solution Designer, for the founder.
- **The founder's words:**
  - 2026-12-19: "since you created the data contract … now send a dedicated task … create a task for the product team so that the product team can work on the UI."
  - On the page: "we can have separate Vault page on the settings area … just provide a vault server URL … multiple API key for example from the same company … click use this … manage it there."
  - On connecting: "any other nodes I can just configure the vault server URL … just give it a label right then click use."
  - On switching: "if I do my work … my company provide … if I'm doing my own work, I switch to my personal."
- **Engineering status:** the requirements are approved and the data contract is validated with a prototype, except one field (Qwen's address, see below). The architecture design is not written and nothing is implemented. Architecture review waits for your result.
- **What we need back:** an approved UI/UX specification with a runnable reference, covering every state below, with the copy in English and Simplified Chinese.
- **Who approves:** the Solution Designer, under the founder's standing rule: he checks the design's logic against the requirements, and it is then approved. Send your questions and your result to him, not to the founder.

## The change, in one paragraph

Today every AutoByteus node keeps its own provider keys, one per provider. The same key is typed into every node, and a second account's key overwrites the first. With this change, a provider can have **several keys, each with a label** the owner writes freely ("Work", "Personal", an email address), and the owner clicks **Use** on one of them. One node can **share its keys**. Any other node gets that node's **address and an access key**, and then works without a provider key being typed there. The new **Settings → Vault** page is the one place for all of this and takes the place of today's **API Keys** page.

## What to design

### 1. Keys per provider and web-search service (UC-001 to UC-004)

- Each provider or service shows its keys: label, last change, and which one is in use. A value is never shown again after saving.
- **Add a key:** label and key. The first key is in use at once; a later one is not until the owner clicks Use. The same label twice for one provider is refused with the reason.
- **Use:** applies to runs started from now on, also to a stopped conversation that is continued. A running run keeps its key until it stops. The owner must be able to understand this from the page.
- **Rename, replace the value, remove.** Removing the key in use asks first; afterwards the provider has no key in use until one is chosen.
- After the update, each key saved before is there, labelled "Default" and in use.
- **Special cases that exist today:**
  - **Gemini** has three modes: AI Studio key, Vertex Express key, and Vertex project (project and location, no key). The two key kinds each have their own keys. The mode stays this node's own setting.
  - **Qwen** needs an address and a key that belong together, so each Qwen key has its own address and Use switches both.
  - **Custom providers** (address and one key) work as today. Their key is not labelled and not shared.
  - **Web search** (Serper, SerpApi, Vertex AI Search) is set today in Settings → Server Settings → Basics: the service choice, its key, and a serving config path for Vertex. The keys move to the Vault page. Say where the service choice and the path live.
- Today's API Keys page also shows each provider's **models**, reloads them, and adds or removes custom providers. This must stay reachable from the Vault page.

### 2. Other secrets of this node (UC-001)

A read-only list of what else is stored, saying what each is for: MCP servers, applications, the GitHub connection, custom providers. They are managed where they are today and never shared.

Two keys exist only for AutoByteus's own tests (a GitHub token and a Tavily key). An owner who runs tests must be able to add them to the node's keys; ordinary users should not stumble over them. Propose how.

### 3. Which vault this node uses (UC-007, UC-009 to UC-011)

- Two options: **this node's own vault** (default) or **another node's vault**, with address and access key. The node checks them before it switches. If the check fails, it stays on its present vault.
- When connected, the page shows the other node's keys that this access key includes, and the connection's state:
  - connected;
  - not reachable: keys already read keep working for up to 24 hours or until this node restarts; others fail; it recovers by itself;
  - access key refused or revoked;
  - sharing turned off on the other node.
- **Use on a connected node needs care,** because it can mean two things:
  - *for this node only:* always possible. This node then no longer follows the vault's choice, and the owner can go back to following it;
  - *for every node of that vault:* only with an access key that may manage.
- An access key that can only **use** cannot add, change or remove keys. The page says so and where to do it instead.
- An access key that can **manage** can also add, change and remove, and **copy keys from this node's own vault** to the shared one: the owner chooses which. If the label exists there, the page asks for another. The node's own copies stay until the owner removes them, so they must stay reachable while the node is connected.
- The owner can go back to the node's own vault. Nothing is deleted.

### 4. Share keys with other nodes (UC-005, UC-006, UC-010)

- A switch, **off by default**. Turning it off stops sharing at once and deletes nothing.
- When on: the address or addresses to give to another node, and the access keys. If no address can be reached by others, the page says why.
- **Create an access key:** a name (for example the node's name), **use** or **use and manage**, and all keys or chosen providers. The access key is shown **once**, to copy.
- The list of access keys: name, right, range, date created, **Revoke**.
- A node is either connected to another vault or sharing its own, never both (DEC-013). While connected, sharing is not available, with the reason; a sharing node turns sharing off before it connects.

### 5. Sign-in or API key, per agent runtime (UC-014)

For Claude, Codex, Grok and Antigravity, each on its row or card in Settings → Agent Runtimes:

- **Sign-in** (default) or **API key**. With the API key, the runtime uses the key in use of its provider (Anthropic, OpenAI, Grok, Gemini) and usage is billed to that key. The setting says so.
- With no key in use, the runtime shows as signed out, with that reason and a way to the Vault page.
- Nothing ever switches by itself between the two.

### 6. Messages elsewhere (UC-008, UC-009)

When a run fails because of a key, its message names the provider, the label and the vault, and what to do. Provide this copy for: no key in use, vault node not reachable, access key refused, sharing off, provider not included in the access key, key removed.

## The data the screens have

`data-contract.md` is the authority. In short:

| Screen | Available | Not available |
| --- | --- | --- |
| Keys (C1) | per provider: which key is in use; per key: label, last change (Qwen: also its address) | value, any part of the value, who added it, when it was last used |
| Connection (C2, C4) | address, this node's own choices, the right, the providers in range, the refusal codes and their meaning | the saved access key |
| Sharing (C3) | on or off; per access key: name, right, range, date created | the access key after its creation |

The sharing node also writes a use log (C5: which access key read which key, and the outcome). No requirement shows it on the page.

If your design needs data that is not there, tell the Solution Designer. That is a contract change, and it is cheap now.

## What is proven and what is not

- **Proven with a prototype:** several labelled keys, Use, sharing, access keys with right and range, revoking, the behavior during an outage, and a real Docker node reading a key from a prototype on the Mac.
- **Known from the prototype, and it shapes the texts:** a node without this feature cannot be told apart from a wrong access key. Both need one text: check the access key, and that the other node's AutoByteus is up to date. Name no version number.
- **Addresses:** plain `http://` is accepted only on the same computer (including `host.docker.internal` from a Docker node) or through the private network (Tailscale or the VPN in use). Any other address needs `https://` and is otherwise refused, because the keys would travel unencrypted. The user never handles certificates.
- **Not proven yet:**
  - Antigravity with a real Gemini key, including its tools and which models it offers. Show no model list or promise for it.
  - The Tailscale path, not measured because Tailscale was stopped.
  - Qwen's address per key, added to the contract today.

## Constraints

- The founder wants settings pages **very simple**: offer choices as options with plain names, not as explanations or questions. The common case, one node with one key per provider, must stay as easy as it is today.
- The contract's words "keyring" and "entry" are internal and do not appear in the UI. Use "key", "access key", "in use", and "vault".
- A key or access key value appears nowhere in the UI after saving, except the access key once at its creation.
- A node with no other nodes works fully, also offline.
- Screenshots and references use invented data only: never the founder's real nodes, addresses, labels, email or keys.
- Every page state is for the node of that window; the owner can have several nodes open.

## Not part of this

- Claude login tokens: there is no field for them (Anthropic's terms, DEC-002).
- Company or external vaults (HashiCorp Vault, 1Password), people accounts and roles, costs per key, and switching to another key by itself at a limit.
- The phone apps.
- Commands and files for tests (UC-013): tests use an ordinary access key.

## Requirement IDs this covers

- **Use cases:** UC-001 to UC-007, UC-009 to UC-011, UC-014, and the messages of UC-008.
- **Requirements:** REQ-001 to REQ-007, REQ-010, REQ-012, REQ-015, REQ-017, REQ-018; from REQ-008 the refusal of unencrypted addresses.
- **Acceptance criteria:** AC-001 to AC-005, AC-007 to AC-009, AC-012, AC-015, AC-017.

## Files

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/`

- `requirements-doc.md`: approved requirements.
- `data-contract.md`: the records, messages and refusals.
- `investigation-notes.md`: the evidence (F-23 lists today's key screens).

Today's screens, in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/autobyteus-web/` (read-only for you):

- `pages/settings.vue`: the settings navigation.
- `components/settings/ProviderAPIKeyManager.vue` and `components/settings/providerApiKey/`: today's API Keys page.
- `components/settings/WebSearchConfigurationCard.vue`: web search.
- `components/settings/agent-runtimes/`: Agent Runtimes.
- `localization/messages/en/` and `zh-CN/`: today's texts.

Return your result to the Solution Designer, the run that delegated this, with the absolute paths to your specification and reference.
