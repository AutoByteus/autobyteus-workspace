# Data Contract: labelled keys, vault sharing, connected nodes, tests (autobyteus-779 part 2)

- Status: `Validated` with prototypes (34 of 34 checks of C1 to C8; `https` on the node's own port with H-1 and H-2; C9 with A-1 and C-1; see [Validation](#validation)). The fields added later (`baseUrl`, `servingConfig`, `nodeName`, `lastUse`, C10 to C13) were walked through the use cases in `design-spec.md`; their first run is in the build
- Solution revision: `SR-036` (C12: when an owner uses a new value; SR-035: C11: errors and refusals carry the key problem too; SR-034: C11: every `ERROR` of a run with a key problem; SR-033: what an application reads; SR-032: the failed turn's texts; SR-029: C1 and C2: who writes and reads; SR-028: C4, C6, C8, C11 and C13 after the architecture review; C9 and C13 new in SR-027; names on the screen only, DEC-021: "the Vault page" below is the Key Vault page)
- Approved requirements: `requirements-doc.md` (`Approved`, SR-005); the founder asked on 2026-12-19 for this
  contract first, then a prototype ("write down the data contract … then you validate whether this is possible").
- Design rule: `DESIGN.md` rule 13 (contract first, prototype against the real dependencies);
  design principles 3, 4, 9, 10.
- Evidence: `investigation-notes.md` F-1 to F-43.

This file holds every record that the change stores and every message that crosses a boundary. Each field lists
what writes it and what reads it. A field that nothing reads is left out.

## Words

| Word | Meaning | Where it is used |
| --- | --- | --- |
| **Keyring** | All keys of one purpose, for example "Anthropic API key" or "SerpApi key". It holds one or more labelled keys, and exactly one or none of them is *in use*. Its ID is the entry name the purpose has today (`provider.anthropic.api-key`), so every place that names the purpose keeps its name. | Code, wire, Vault page ("provider") |
| **Key** | One labelled value in a keyring. Its `id` is 12 random hex characters. Its label is free text that the owner can change and that is unique within the keyring. | Code, wire, UI |
| **Key in use** | The keyring's chosen key. A run takes it when it starts (REQ-003). | Code, wire, UI ("in use") |
| **Own vault** | The vault in a node's own database, as today. Every node has one and always opens it. | Code, UI ("this node's vault") |
| **Sharing node** | A node that has sharing turned on. It serves its keyrings to other nodes at its normal address. | Code, UI ("Share keys with other nodes") |
| **Connected node** | A node that takes its keyrings from a sharing node. Its other secrets stay in its own vault. | Code, UI ("another node's vault") |
| **Vault access key** | The credential that a connected node (or a test run) sends to a sharing node. Prefix `vak_`. The sharing node keeps only its hash. This is a new credential kind in the node access model, besides `own_`, `mra_` and `mhub_`. | Code, glossary, UI ("access key") |

Which entries are keyrings: the fixed provider entries (`FIXED_PROVIDER_SECRET_IDS`), the three search entries,
and the two test-only entries (`test.github.token`, `test.tavily.api-key`). Every other entry stays a single
entry of the node's own vault and is never shared: MCP `mcp.<uuid>`, application `app-config.<uuid>`,
`integration.github.token`, custom providers `provider.openai-compatible.<id>.api-key`, and
`provider.anthropic.login-token` (REQ-018). The real data has both kinds (F-17).

## C1. The keyring index: one encrypted entry in every own vault

- **Where:** the vault entry `vault.keyrings`, encrypted like every other entry. The format of `secret_entries` does
  not change, so the database schema does not change either.
- **Why an entry and not a table:** labels can be email addresses, and this way they are encrypted at rest.
  No Prisma migration is needed, an older build ignores the entry (F-16, checked in V-2), and the store keeps one
  shape.
- **Writer:** `OwnKeyrings`, and only it: add, change, remove and "Use", plus the one-time
  migration (C7).
- **Readers:** the same service, when it resolves a key in use, lists keys for the Vault page, or serves
  `GET /rest/vault/shared/keyrings`.

```json
{
  "keyrings": {
    "provider.anthropic.api-key": {
      "inUse": "3f9a1c0d2b4e",
      "keys": [
        { "id": "3f9a1c0d2b4e", "label": "Default", "entryId": "provider.anthropic.api-key", "addedAt": null },
        { "id": "77e01b5a94c3", "label": "Work", "entryId": "provider.anthropic.api-key.77e01b5a94c3", "addedAt": "2026-12-19T10:05:00.000Z" }
      ]
    },
    "search.serpapi.api-key": {
      "inUse": null,
      "keys": [
        { "id": "a0c4e1f2d3b5", "label": "Default", "entryId": "search.serpapi.api-key", "addedAt": null }
      ]
    }
  }
}
```

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `keyrings.<keyringId>` | One keyring. Only keyrings with at least one key appear. | add, remove, migration | every reader |
| `inUse` | The `id` of the key in use, or `null` (REQ-002) | "Use", removing the key in use (then `null`, UC-004), migration | resolve, Vault page, wire list |
| `keys[].id` | Stable key identity. Renaming a key or updating its value keeps the `id`. | add, migration | everything that names a key |
| `keys[].label` | The owner's free text, unique within the keyring (case and spaces ignored) | add, rename, migration ("Default", REQ-012) | Vault page, wire list, the run's error text (REQ-017) |
| `keys[].entryId` | Where the value is stored. A key added later gets `<keyringId>.<id>`. A key migrated from today keeps today's entry name (no re-encryption, and an older build still reads it). The entry name is a stored value, not a second name for something. | add, migration | resolve, remove |
| `keys[].addedAt` | When the present value was put in; `null` for a key from before this feature, because the vault stored no date. Updating the value sets it; renaming does not touch it | add, edit (new value, `baseUrl` or `servingConfig`), file import (it can put a new value under "Default"), migration (`null`) | Key Vault page ("Added {date}", no line when `null`, REQ-001); a connected node's cache, which refetches a value when this changes (REQ-009) |
| `keys[].baseUrl` | Only in the keyring `provider.qwen.api-key`: the address this key belongs to. Alibaba supplies address and key together, so "Use" must switch both (DEC-014). Not a secret. Today's node setting `QWEN_BASE_URL` moves here and goes away (C7) | add, edit, migration (from `QWEN_BASE_URL`) | resolve, Vault page, wire list |
| `keys[].servingConfig` | Only in the keyring `search.vertex-ai.api-key`: the serving config path (`projects/{project}/…`) this key belongs to, for the same reason as `baseUrl` (DEC-014). Today's `VERTEX_AI_SEARCH_SERVING_CONFIG` moves here and goes away (C7) | add, edit, migration (from `VERTEX_AI_SEARCH_SERVING_CONFIG`) | resolve, Vault page, wire list |

**Invariants:**
- Each `entryId` exists in `secret_entries`.
- `inUse` is `null` or names a key in the same keyring.
- Labels are unique within a keyring.
- Removing a key removes its entry and its row together.
- Every change writes the index and the value's entry in one database transaction, and changes of the index follow one another (SR-024). Today's store
  saves several entries in one transaction, but cannot save and remove in one; the design adds that to its one owner.
- The first key of a keyring is put in use when it is added. A key added while others exist is not, even when none is in use (SR-009): the owner chooses.
- A Qwen key is tested against its `baseUrl` before it is added, or updated with another key or `baseUrl`, as today. On failure nothing changes (SR-009).

**Not stored:**
- *who added it*: one owner per vault.
- *last used*: nothing shows it for a provider key; for an access key see `lastUse` (C3).
- *the value's length or prefix*: no reader, and it would leak.

## C2. A connected node's choice of vault: one encrypted entry in its own vault

- **Where:** the entry `vault.connection` in the node's own vault. If it is absent, the node uses its own vault,
  as every node does today. The own vault opens before anything else (F-14), so the choice is known at the moment
  it is needed.
- **Writer:** the Vault page, which connects, disconnects or sets "this node uses …", through
  `KeyVault` and its one writer `VaultConnectionStore`.
- **Readers:** `NodeKeyrings`, when keyrings are first needed, so a start never waits for another computer; the Vault page.

```json
{
  "address": "https://host.docker.internal:29695",
  "nodeName": "Mac Studio",
  "accessKey": "vak_Vq3…",
  "keyChoices": { "provider.anthropic.api-key": "77e01b5a94c3" }
}
```

| Field | Meaning | Read by |
| --- | --- | --- |
| `address` | The sharing node's normal address, as the user pasted it | the client (C6), Vault page |
| `nodeName` | The sharing node's name from the last good list answer (SR-008), so texts can name the vault while it is not reachable | Vault page, C11 |
| `accessKey` | The vault access key (secret; it is never shown again after saving) | the client, on every request |
| `keyChoices` | This node's own choice per keyring, which overrides the sharing node's key in use (REQ-003, AC-003). A keyring without an entry follows the sharing node. Choosing the key that the sharing node has in use now removes the entry, so the node follows again (SR-020). | resolve on this node, Vault page |

**Connecting and going back (SR-009):**
- A connect is saved only after a good list answer. On a first connect `keyChoices` is empty; on a change of address or
  access key, the choices stay whose keyring and key ID the new answer contains.
- The Gemini mode and the web search service stay settings of the node. If one of them is not set when the node connects and
  exactly one mode or service has a key in use in the answer, the node sets it. With several, the owner chooses.
- Going back to the own vault deletes the entry `vault.connection`, with its access key. The Vault page asks first, because the
  access key cannot be shown again.

## C3. The sharing node: sharing switch and vault access keys

- **Where:** `<app-data-dir>/vault-sharing/sharing.json` (the switch and the access keys; named `access-keys.json` until SR-024). It holds hashes only, like the memory hub's
  `hub-credentials.json` (F-18), so no value is on disk.
- **Writer:** the Vault page, which turns sharing on and off, creates access keys and revokes them.
- **Readers:** the node's request gate (credential check, through the node access model's credential resolver)
  and the `/rest/vault/shared` routes (sharing on); the Vault page.

```json
{
  "sharing": true,
  "accessKeys": [
    { "id": "vak-rec-5b1e9d0c7a2f4e61", "name": "Access key 1", "hash": "9f2c…(sha-256 hex)",
      "createdAt": "2026-12-19T10:10:00.000Z", "lastUse": { "node": "linux-box", "at": "2026-12-20T08:00:00.000Z" } },
    { "id": "vak-rec-0e44c2a9b1d37f58", "name": "Tests on this Mac", "hash": "1b7d…",
      "createdAt": "2026-12-19T10:12:00.000Z", "lastUse": null }
  ]
}
```

| Field | Meaning | Read by |
| --- | --- | --- |
| `sharing` | Whether other nodes may use this vault (REQ-006). Off by default. When it is off, the sharing node refuses every `/rest/vault/shared` request at once. A connected node may still start runs for up to 60 s with a value it read before; this is the limit REQ-009 sets. Nothing is deleted. | routes, Vault page |
| `accessKeys[].id` | Record ID, not a secret. Revoking an access key removes its record (NA-11: refused from the next request). | gate (client identity), Vault page |
| `accessKeys[].name` | "Access key <n>" with the next free number, in the language of the page, until the owner renames it; unique (case and spaces ignored) | Vault page |
| `accessKeys[].lastUse` | The last accepted request: the name the connected node sends for itself, and the time, written at most once per hour or when the name changes; `null` before the first use (SR-019) | Vault page |
| `accessKeys[].hash` | SHA-256 of the access key (`hashSecret`, NA-10) | gate |
| `accessKeys[].createdAt` | When the key was made | Vault page |

The access key itself is `vak_<secret>.<fingerprint>`: 32 random bytes, and the SHA-256 fingerprint of the node's certificate (C6, SR-016), both in
base64url. It is shown once. The owner copies one text, as before. `hash` covers `vak_<secret>`; only that part is sent.

## C4. Messages between a connected node and a sharing node

All messages go to the sharing node's normal address under `/rest/vault/shared`, with
`Authorization: Bearer vak_…`. The bodies are JSON. The node's existing request gate checks network admission and
the credential first. The new client kind `vault_client` may use only these routes.

**Read only (SR-019, REQ-007, DEC-032):** there are two requests, list and read. No request changes anything on the sharing node; only its
own Vault page does. Every access key sees every keyring.

**List**: `GET /rest/vault/shared/keyrings`, with the connecting node's own name in the header `x-autobyteus-node-name` (URI-encoded, for `lastUse` in C3),
answers `200`:

```json
{
  "node": { "name": "Mac Studio" },
  "keyrings": [
    { "id": "provider.anthropic.api-key", "inUse": "3f9a1c0d2b4e",
      "keys": [ { "id": "3f9a1c0d2b4e", "label": "Default", "addedAt": null },
                { "id": "77e01b5a94c3", "label": "Work", "addedAt": "2026-12-19T10:05:00.000Z" } ] }
  ]
}
```

A Qwen key also carries its `baseUrl` (SR-007) and a Vertex AI Search key its `servingConfig` (SR-008).
`node.name` is the sharing node's own name (`readComputerName`, as peers see it).
The list never contains `entryId` (internal) or a value. Readers: the
client's cache, the connected node's Vault page, and resolve (which key is in use).

**Read one value**: `POST /rest/vault/shared/read` with `{ "keyring": "provider.anthropic.api-key", "keyId": "77e01b5a94c3" }`,
answers `200` with `{ "keyId": "77e01b5a94c3", "label": "Work", "addedAt": "…", "value": "sk-ant-…" }`, and for a Qwen or Vertex AI Search
key also its `baseUrl` or `servingConfig`. One answer holds the whole key, so value and address always belong together (SR-028).
The client always names the key it wants: the sharing node's key in use, or this node's own choice. This makes
the request say what it means.

**Refusals.** Each refusal has a `code` and a `message`. The client shows the `message` and decides by the
`code` only.

| Status, code | When | What the connected node does |
| --- | --- | --- |
| `401 NODE_CREDENTIAL_REQUIRED` / `NODE_CREDENTIAL_INVALID` (existing gate) | missing, wrong or revoked access key. Not a node without this feature any more: that node speaks no `https`, so it does not answer (SR-016) | drops everything it holds from that vault (UC-010); says the access key was refused |
| `403 VAULT_SHARING_OFF` | sharing is off | drops what it holds; "Sharing is off on <node>" |
| `404 VAULT_KEY_NOT_FOUND` | the key was removed meanwhile | refreshes the list once, then reports it |

**Changes on a node's own vault** go through its Vault page (`KeyVault`), never through these routes. Their refusals: a label that
exists already in the keyring (UC-002), and a failed test of a Qwen key (no answer, or refused; nothing is saved, DEC-020). A change that
touches only the label is not tested. `addedAt` changes with the value, `baseUrl` or `servingConfig`, not with the label.

## C5. Removed (SR-024, DEC-037)

The use log. Nothing in the app read it; `lastUse` (C3) stays. V-4 tested it; that part no longer applies.

## C6. What a connected node holds (memory only, never on disk)

This is no stored record, but it is the rule that the client follows. One owner, the shared-vault client, keeps it:

| Held | How long | What ends it |
| --- | --- | --- |
| the last list | it is refreshed when it is older than 60 s and a run asks (REQ-009, QR-003) | a refusal from C4 drops it |
| a key as the read answer gave it (value, `baseUrl`, `servingConfig`), per `keyId` and `addedAt` | until the list shows another `addedAt`, the key is gone, or 24 h have passed since the sharing node last confirmed it (REQ-009, DEC-006) | revocation, sharing off, node restart |

**When the client asks and how long it waits (SR-028):**
- Connecting and answering together may take 5 s; after that it counts as "no answer". A sleeping computer refuses nothing, so there must be a limit.
- **No answer, key held:** the held key is used (24 h rule), and the next question comes after 30 s at the earliest. A run waits at most 5 s once, not at every call.
- **No answer, nothing held:** the run gets `VAULT_NOT_REACHABLE`. The next request asks again at once.
- **No usable key in the held list:** the client asks once more before it says so. So a key chosen there a moment ago is found.
- **The model provider refused a key:** the held list counts as old, so the next request asks again and finds a changed or other key.
- **"Check again" on the page** asks at once.

**Transport rule (REQ-008, AC-009, DEC-027, DEC-028; rewritten in SR-016, replaces the exceptions per network):**
- The client speaks only `https`. Any `http://` address is refused before anything is sent.
- It accepts the connection when the certificate's fingerprint equals the one in the access key (the node's own certificate), or
  when the certificate is valid for the address by the usual public rules (a public `https` address in front of the node).
- The check comes after the TLS handshake and before the first request byte. A computer that fails it gets no access key.
- The user handles no certificate.
- **Connecting** to a computer whose certificate fits neither way fails as `WRONG_NODE`; nothing was sent to it.
- **Already connected** (SR-016): that computer is treated as "not reachable", with the same rule for values already read. A router can
  give a local address to another computer; the sharing node itself has refused nothing. So there is no new state and no new C11 problem.
- A node without `https` (an older version) is also "not reachable"; the text names an update as a possible cause.
- **Changing only the address** keeps the saved access key: it is sent only to the node with the saved fingerprint. If the new address is
  valid only by the public rules, the owner enters the access key again.
- The form refuses an access key that is not in the whole form of C3 (`KEY_INCOMPLETE`) before anything is sent.

**The node's side (SR-016):**
- The node's normal port answers both `http` and `https`: the first byte of a connection tells them apart. No second port, so
  Docker's published port and the private network stay as they are.
- The routes under `/rest/vault/shared` answer only over the node's own `https`, or for a request that passed the node's normal checks and
  that a gateway marks as `https` (`x-forwarded-proto: https`).
- **No network permission for sharing (SR-017, DEC-029):** a request to `/rest/vault/shared` over the node's own `https` is accepted
  from any network, and then needs a valid access key. Before sharing was ever turned on the node has no certificate, so there is no `https`. With
  sharing off, a valid access key gets `VAULT_SHARING_OFF` and everything else the refusal of C4, also from a local network (SR-027). The existing network check protects credentials that travel over plain `http`
  and keeps strangers from probing the node; here the connection is encrypted, "Enable sharing" is the owner's permission, and a stranger
  gets only a refusal. Every other address of the node, and these routes over plain `http`, keep the network check. The
  owner's "allowed local network" setting is neither read nor changed. This changes rule NA-3 of the node access model; the
  architecture review checks it.
- The node makes its certificate (P-256) once and keeps it with its private key in `<app-data-dir>/node-certificate/`, mode `0600`, when sharing is turned on for the first time. It does not
  expire for a connected node, because the fingerprint decides. A new certificate makes every access key useless.

With the last list the client keeps the time of the last good answer (`lastReachedAt`, memory only, SR-008). The Vault page
uses it to say until when keys already read keep working (that time plus 24 h). After a restart there is none, and no value either.

## C7. Existing data: the persisted-data decision

- **Decision:** `Migration Required`, small and additive. One app-data migration writes `vault.keyrings` once per
  node, from the keyring entries that are present. Each becomes the key labelled "Default" and is in use
  (REQ-012, UC-016). No entry is rewritten, renamed or deleted.
- **Why not a tolerant reader:** the reader would have to treat "no row, but the fixed entry exists" as a key named
  "Default". That is behavior decided by absence, and it would stay as a second path forever (principles 4, 8, 16).
- **Rollback:**
  - an older build ignores `vault.keyrings`, `vault.connection` and the added entries, and reads every
    "Default" key as before (V-2);
  - keys added later and the choice of "Use" are not seen by the older build;
  - a first key that an older build saves after the index exists stays unseen after the next update. The owner adds it again on the page.
- **The own vault of a node with no keys:** the migration writes `{ "keyrings": {} }`.
- **Settings that belong to a key move with it (SR-027):** `QWEN_BASE_URL` to `baseUrl`, `VERTEX_AI_SEARCH_SERVING_CONFIG` to `servingConfig`,
  and `CLAUDE_AGENT_SDK_AUTH_MODE=api-key` to `AUTOBYTEUS_CLAUDE_AUTH=api-key` (C9). The old settings are removed and nothing reads them any more.
  An older build then uses the default Qwen address and asks for the serving config again.
- **The index is missing after the start:** the migration failed. That is an error the Key Vault page and the runs name (it is tried again at the
  next start), never a silent "no keys". `pnpm secrets:import` on a vault without an index writes the fixed entries only; the next start labels them.
  With an index, the import updates the key whose `entryId` is the fixed entry name, also when the owner has renamed it.

## C8. Tests: a vault address instead of a test vault folder

- **Selection:** `AUTOBYTEUS_TEST_VAULT=<address>` (for example `https://127.0.0.1:29695`, this Mac's desktop node).
  It is captured and taken out of the environment as today.
- **The access key:** read from the owner-only file `~/.autobyteus-test/vault-access-key` (mode `0600`), never from
  the environment (REQ-013).
- **Read only:** like every connected node, a test can read keys and change none (C4).
- **Where the setting counts:** as today, a node on the real app data folder ignores it, with the same notice in its log. Elsewhere a value that is not an
  `https://` address (`TEST_VAULT_ADDRESS_INVALID`) or a missing, readable-by-others or incomplete access key file (`TEST_VAULT_ACCESS_KEY_INVALID`) stops the start (SR-028).
- **Such a node's own choice is fixed:** Connect, Disconnect, "Use" and "Enable sharing" are refused with `409 VAULT_SET_BY_TEST_ADDRESS` and one English
  text: "This test instance uses the key vault at {address}, set by AUTOBYTEUS_TEST_VAULT." The page shows that text as it is; only developers see it.
- **What agents may not read:** the file tools of every node refuse `~/.autobyteus-test/vault-access-key` and the node's own `node-certificate/`, as
  they refuse the test vault today.
- **Which keys:** a test uses the key in use of each keyring. Test-only secrets are keyrings like the others
  (`test.github.token`, `test.tavily.api-key`).
- **Readers:**
  - the server test setup (`initializeLiveServerVault`, test instances), which runs as a connected node;
  - `autobyteus-ts` live tests, through the same client (C6), which lives in `autobyteus-ts`;
  - `requireLiveCapability`, which skips a test whose keyring is empty.
- **Removed (the founder, 2026-12-19: "then we don't need this test vault anymore"):**
  - the test vault folder and its files;
  - `pnpm test-vault` (setup, status, remove);
  - the editable test instance (`--edit-test-vault`);
  - the `autobyteus-ts` file reader of the test vault.

  Test keys are managed on the sharing node's Vault page.

## C9. The runtime setting "Sign-in or API key" (REQ-015; rewritten in SR-027)

One server setting per runtime: `AUTOBYTEUS_CLAUDE_AUTH`, `AUTOBYTEUS_CODEX_AUTH`, `AUTOBYTEUS_GROK_AUTH` and
`AUTOBYTEUS_ANTIGRAVITY_AUTH`, each `sign-in` (the default) or `api-key`. Written by the runtime's row, read when a run starts.
They replace `CLAUDE_AGENT_SDK_AUTH_MODE` (`auto`, `cli`, `api-key`), as a clean cut.

**What a runtime gets with `api-key`:** never the key. It gets the address of the node's own credential proxy and the run's pass, as DeepSeek Harness
and the runtimes of relayed nodes do today (F-36). The proxy adds the key. An agent that prints its environment shows a pass that ends with the run.

**What the Agent Runtimes page reads, per runtime (derived, nothing stored):**

```json
{ "auth": { "setting": "AUTOBYTEUS_CODEX_AUTH", "choice": "api-key", "providerName": "OpenAI", "keyLabel": "Work", "keyProblem": null } }
```

| Field | Meaning |
| --- | --- |
| `auth` | `null` when there is nothing to choose: a relayed node, DeepSeek Harness, AutoByteus itself |
| `choice` | `sign-in` or `api-key` |
| `keyLabel`, `keyProblem` | the key in use of that provider, or why there is none (C11); read for both choices, because the row names it before the choice is made |

## C10. The addresses a sharing node shows (UC-005, added in SR-008)

An answer to the Vault page, nothing stored: `{ "addresses": [ { "address", "reach" } ], "noOtherComputersReason" }`.

| `reach` | Address | Built from |
| --- | --- | --- |
| `docker-same-computer` | `https://host.docker.internal:<port>` | the port of the address this window uses for the node, otherwise of `AUTOBYTEUS_SERVER_HOST`, when that host is this computer (F-24) |
| `same-computer` | `https://localhost:<port>` | the same; shown for a node in Docker, so that the desktop's own node can connect to it |
| `local-network` | `https://<local address>:<port>`, one row per address of `NodeNetwork.localNetwork` (SR-016) | the node's network facts; not for a node in Docker, which cannot see its host's networks |
| `private-network` | the node's Tailscale or in-use VPN address | the node's network facts; for a node in Docker only when the window itself uses such an address |
| `https` | `AUTOBYTEUS_SERVER_HOST`, or the address this window uses, when it is `https://` | configuration |

`noOtherComputersReason` is set when no `local-network`, `private-network` or `https` address exists:
`NO_NETWORK`, or `CONTAINER_CANNOT_TELL` for a node in Docker, which cannot see its host's networks.

## C11. A run's key problem (REQ-017, added in SR-008)

An optional field beside the failed turn's `code` and `message`, on the wire and in the run's `turn_failure` record:

```json
{ "keyProblem": { "problem": "VAULT_NOT_REACHABLE", "keyring": "provider.anthropic.api-key", "label": null,
                  "vault": { "name": "Mac Studio", "address": "https://host.docker.internal:29695" } } }
```

- `problem`: `NO_KEY_IN_USE`, `VAULT_NOT_REACHABLE`, `ACCESS_KEY_REFUSED`, `SHARING_OFF`, `KEY_REMOVED`, or
  `KEY_REJECTED_BY_PROVIDER`. The provider's answer says it: status 401 from any provider, or 400 with `API_KEY_INVALID` (Gemini) or with
  "Incorrect API key provided" (xAI) in its text (F-41). One function knows this rule; the credential proxy (every runtime with a pass) and the native runtime use it.
- Not set on a relayed node: the key is the relay node's, and its answer is passed on as today (DEC-038).
- `label` is `null` when the node does not know it. `vault` is `null` for the node's own vault.
- It is its own field and not a new `errorKind`: today's reader drops a failure record whose `error_kind` it does not know (F-25),
  so an older build would lose the failed turn.
- `label` is also `null` for `KEY_REMOVED`: nothing keeps the label of a removed key, and the page has an unnamed text for it.
- **`message` is always the complete English text of the key problem** (`keyProblemText`) when `key_problem` is present, for readers without this field:
  what is wrong, which vault, what to do. The provider's own error text is not passed on; the node's log keeps it (SR-032).
- **An application gets another text** (rule 13: no label, no node name, no address): "The {provider} key can't be used. The owner of this AutoByteus
  can fix it in Settings → Key Vault." Same for all six problems. This holds everywhere an application reads a run's error (SR-033): the live stream's
  `ERROR`, a conversation read back (`TURN_FAILURE`), `RUN_FAILED` and the binding's `lastErrorMessage`, and a refused start.
- **Every `ERROR` event of a run that has a key problem at that moment carries `key_problem` too**, with `message` = `keyProblemText`; diagnostic
  ones as well, because the native runtime reports a missing key as a diagnostic `ERROR` and fails the turn later (SR-034). So every reader of an
  `ERROR`, a team's too, can tell a key problem without parsing text. On the wire to team and Org windows it is the same optional field as on `TURN_FAILED`.
- **Errors and refusals carry it as well (SR-035)**, so no reader has to parse text: an error thrown for a key problem has `keyProblem` on itself or on
  an error in its `cause` chain (`keyProblemOfError` finds it); a refused input or start result (`AgentOperationResult`, the start result of a team
  member, the `REJECTED` input disposition) has an optional `keyProblem`; a member's `readiness_failure` card has it and its `ERROR` passes it on.
- Both texts have one owner, `autobyteus-ts/src/secrets/key-problem.ts` (`keyProblemText`, `keyProblemTextForApplication`, `keyProblemOfError`, and
  `applicationErrorText(message, keyProblem)`: the application's text when there is a key problem, otherwise the message unchanged).
- On the wire and in the record the field is named `key_problem`, is optional, and is present only when there is one. So every other failed turn looks as today.
- **A start that is refused before there is a run** (no key when Codex or Grok starts) makes no failed turn and no record. The error's `message` is the same
  English text, with provider, label, vault and what to do, where the app shows start errors today.

## C12. The node's other secrets (the Vault page's tab "Others", added in SR-009)

Rewritten in SR-018 (REQ-019, DEC-031). An answer to the Vault page, derived at each read, nothing stored, never a value:

```json
{ "owners": [
  { "kind": "application", "ownerId": "proofline", "name": "Proofline",
    "secrets": [ { "field": "nebiusApiKey", "label": "Nebius Token Factory API key", "required": true, "state": "set" },
                 { "field": "ncbiApiKey", "label": "NCBI API key (optional)", "required": false, "state": "not-set" } ] },
  { "kind": "mcp-server", "ownerId": "harbor-notes", "name": "harbor-notes",
    "secrets": [ { "field": "env:HARBOR_NOTES_TOKEN", "label": "HARBOR_NOTES_TOKEN", "required": false, "state": "set" } ] } ] }
```

| `kind` | Owner | Its secrets, with `label` | A new value is saved by |
| --- | --- | --- | --- |
| `application` | each application that declares a secret field | every declared field of kind `secret`, its declared label | `ApplicationConfigurationService.saveChanges` (`SET_SECRET`) |
| `mcp-server` | each server with a value that refers to the vault | the environment variable or header name; `null` for the server's token | `McpServerSecretFields`, under the service's write lock; all other values are kept |
| `integration` | each connected integration | `null` (its one token) | `IntegrationConnectionService.connect`, which checks the token with the service first |
| `claude-sign-in` | only when `provider.anthropic.login-token` exists | `null` | not changeable here (REQ-018) |

- `label: null` means that the owner has one unnamed secret; the page shows its own word for that kind ("Token").
- `required` comes from the application's declaration; it is `false` for every other kind (SR-020).
- **A custom provider is not here** (SR-020): it is a provider, so its key has its row in the tab API keys, only there. It stays one unlabelled key of this
  node and is never shared. Saving a new one is new in `LlmProviderService`: it checks address and key as for a new provider, then replaces the key.
- `state` is `set` or `not-set`. A vault that cannot be read is the state of the whole page, never of one row: all entries are in one database with one key.
- **Save:** `{ "kind", "ownerId", "field", "value" }`. The page never writes the vault itself: each owner's own service does, so its rules stay in
  one place. A refusal carries that owner's reason and changes nothing.
- An entry that no configuration names is left out. The internal entries (`vault.*`) are never listed.

**When the owner uses a new value (SR-036; AC-019 "from its next use"):**
- *Application:* its backend reads the value at every use (`resolveSecretForBackend`), so its next read has the new value. Nothing to restart.
- *MCP server:* "next use" is the next start of that server's instance. A native run (AutoByteus runtime) that is running keeps its own instance, as it keeps its key (REQ-003); a run started after the save gets the new value. Runs of the other runtimes share the gateway's instance, so they take the new value at their next call (AR-015). The MCP gateway (scope `mcp-gateway/default`, used by every run of the other runtimes) never ends, so after every committed save of a server (Others or the MCP page: the one save, `saveDraft`), `McpConfigService` closes the gateway's instance of that server; the gateway's next call starts it with the new value. A gateway call running at that moment ends with an error: accepted, the owner chose to change the server.
- *Integration:* checked and saved by its own service, as today; each use reads the saved token.

Not validated yet: each of the saves, the custom provider's too (API/E2E API-03f is the MCP reproduction).

## C13. What the Key Vault page asks its node (added in SR-027)

REST under `/rest/vault`, for the node's owner only, not for a phone (F-39). Every answer is a record of C1 to C12 without `entryId`, value or hash.
A refusal has `code` and `message`.

| Request | Does | Answer |
| --- | --- | --- |
| `GET /rest/vault` | | `{ vault, keyrings, showTestKeys }` (below) |
| `POST /rest/vault/keyrings/:keyring/keys` | adds a key: `label`, `value`, `baseUrl` or `servingConfig` | the keyring |
| `PATCH /rest/vault/keyrings/:keyring/keys/:keyId` | changes `label`, `value`, `baseUrl` or `servingConfig` | the keyring |
| `DELETE /rest/vault/keyrings/:keyring/keys/:keyId` | removes a key | the keyring |
| `PUT /rest/vault/keyrings/:keyring/in-use` | "Use": `{ keyId }`. On a connected node it writes `keyChoices` (C2) | the keyring |
| `GET`, `PUT /rest/vault/others` | C12 | C12 |
| `GET`, `PUT /rest/vault/sharing` | the switch; the first time, the certificate too | C3 without hashes, and C10 |
| `POST /rest/vault/sharing/access-keys` | creates one: `{ name }`, the page's word with the next number | `{ accessKey, record }`, the only answer that shows it |
| `PATCH`, `DELETE /rest/vault/sharing/access-keys/:id` | renames, removes | the list |
| `PUT /rest/vault/connection` | connects or changes: `{ address, accessKey? }` | as `GET /rest/vault` |
| `DELETE /rest/vault/connection` | Disconnect | as `GET /rest/vault` |
| `POST /rest/vault/connection/check` | "Check again": asks the other node at once (C6) | as `GET /rest/vault` |

`vault` is `{ "kind": "own", "state": "READY" }` (today's health states, plus `KEY_INDEX_MISSING`), or
`{ "kind": "connected", "name", "address", "state", "lastReachedAt", "ownKeysUnused": ["provider.openai.api-key"] }` with `state` `READY`, `NOT_REACHABLE`,
`ACCESS_KEY_REFUSED` or `SHARING_OFF`. `ownKeysUnused` names providers for which this node has its own key but the other vault has none.

`keyrings` is the list of C4, each with one field more (SR-028):

| Field | Meaning | The page |
| --- | --- | --- |
| `inUse` | the key in use in the vault itself | own vault: "In use"; connected: "In use", or "In use on {node}" when `choice` names another key |
| `choice` | only on a connected node: the key ID of this node's own choice (C2), or `null` when it follows | the named key is "In use"; when `keys` does not contain it, "The key used here was removed from {node}. Choose another key." |

`showTestKeys` is true when the server setting `AUTOBYTEUS_VAULT_TEST_KEYS` is `true` or one of the two test keyrings has a key (DEC-017). The server setting is new and
gets its line in the description of the server's settings.

**The first one is active:** when a key is added to a keyring of a Gemini mode or a web search service and none is chosen on this node, this one is chosen,
by the same owner as at a connect (C2).

**Refusals.** The page has its text per code; a code without one shows "Couldn't save. Try again.".

| Status, code | When |
| --- | --- |
| `400 VAULT_INPUT_INVALID` with `field` | label, value, address or serving config missing or not in its form (the page checks this first) |
| `409 VAULT_LABEL_TAKEN` | the label exists in this keyring, or the access key's name exists |
| `404 VAULT_KEY_NOT_FOUND` | the key or access key is gone meanwhile |
| `422 QWEN_ADDRESS_NO_ANSWER`, `422 QWEN_KEY_REFUSED` | the Qwen test (DEC-020) |
| `422 VAULT_CONNECT_FAILED` with `reason` | `INVALID`, `UNENCRYPTED`, `KEY_INCOMPLETE`, `UNREACHABLE`, `WRONG_NODE`, `REFUSED` or `SHARING_OFF`: the seven texts of the page |
| `409 VAULT_IS_ANOTHER_NODES` | add, change or remove a key on a connected node |
| `409 VAULT_SHARING_AND_CONNECTION` | a sharing node connects, or a connected one shares |
| `409 VAULT_SET_BY_TEST_ADDRESS` | C8 |
| `503` with the health state | the own vault cannot be read, or `KEY_INDEX_MISSING` |

## Validation

The prototype is in `probes/contract-prototype.mjs`. Its results are in the table below. It uses the real vault
encryption and store code (`autobyteus-ts` build output), a vault with the same entry names as the real ones
(fake values), real HTTP, and the real Docker node and desktop node on this Mac.

| ID | What it checks | Use cases | Result |
| --- | --- | --- | --- |
| V-1 | Migration: the index is built from a vault with today's entry names; every key is "Default" and in use; the values are unchanged | UC-016 | **Pass.** 11 keyrings from 15 entries. MCP, application, GitHub connection and custom provider are left alone. It runs once. |
| V-2 | Rollback: today's reader (`ReadOnlySecretVaultStore` + `readSecretEntry`) still reads every "Default" key after keys and the index were added | UC-016 | **Pass.** 11 of 11. |
| V-3 | Add, use, rename, replace and remove, with the label rule; a key added later gets entry name `<keyringId>.<id>`, which `secretId` accepts | UC-002, 003, 004 | **Pass.** An email address works as a label. A duplicate label is refused even with other case or spaces. A non-keyring (MCP) is refused. |
| V-4 | Sharing over HTTP: list, read, range, right, sharing off, revoke, use log without a value | UC-005, 006, 007, 008, 010, 011 | **Pass.** Sharing is off by default. The list has no value and no `entryId`. A limited access key sees 2 keyrings and is refused outside them. `use` cannot add; `manage` copies a key in. (Ranges and `manage` were removed in SR-019.) |
| V-5 | Client: own choice versus the sharing node's key in use, 60 s refresh, 24 h outage, drop on revoke, transport rule | UC-003, 008, 009, 010 | **Pass**, 17 checks. A mutation run with the 60 s refresh, the `changedAt` refresh and the drop on refusal broken fails 6 of them, so the checks can fail. |
| V-6 | Real dependencies: from the Docker node to the desktop host through `host.docker.internal`; the real desktop node's answer for `/rest/vault/shared/keyrings` (a node without the feature) | UC-007, 013 | **Pass.** See below. |

**V-6 in detail:**
- The client ran inside `autobyteus-server-0` (Node 22.23.5). It reached the prototype sharing node on this Mac
  through `http://host.docker.internal:<port>` and read the Anthropic key in use: label "Default", value equal to the
  marker, 2 requests.
- Through the Mac's Wi-Fi address it refused before sending anything (`VAULT_TRANSPORT_REFUSED`).
- On the sharing side the use log has 2 lines and no value.
- Today's desktop node (`127.0.0.1:29695`, from the Mac and from the Docker node) and Docker node (`:8001`) answer
  `401 NODE_CREDENTIAL_INVALID` for `/rest/vault/shared/keyrings` with a `vak_` key. A node without the feature
  therefore cannot be told apart from a wrong access key, so C4 gives both the same text. The real gate's body
  carries `code` and `message`, as C4 expects.

**What the validation changed:**
- The refusal text for 401 now names both causes (V-6).
- C3 now says the 60 s limit after sharing is turned off, as REQ-009 already allows.

**Not proved here:**
- The Tailscale path, because Tailscale is stopped on this Mac. Tailscale encrypts its traffic itself; the rule
  only accepts its addresses.
- Prisma's own store. The prototype writes the same two tables through `node:sqlite`; the design keeps the Prisma
  store and adds no table.
- The runtimes' use of a key (REQ-015); that is a design probe of its own (ASM-002).

**Probe H-1 (SR-016, 2026-12-20, `probes/local-network-https-probe.mjs`), over this Mac's real local network address:** 5 of 5.
- With plain `http`, a recorder between the two ends reads the key and the access key; with `https` it reads neither.
- One port answers `http` and `https`. Another certificate at the address is refused, and that computer sees no request.
- An ordinary program refuses the node's own certificate; this is why the other connections to a node cannot simply be switched.
- A new connection takes 2.2 ms instead of 0.7 ms.
- **Trap found:** with `agent: false`, Node ignores the checked connection and opens a plain one that sends the access key
  unprotected. The client's test must record the bytes on the wire, not only the answer.

**Probe H-2 (2026-12-20, `probes/shared-port-in-fastify-probe.mjs`), in a real Fastify:** 12 of 12, five runs (F-29).
**Probe C-1 (2026-12-20, `probes/codex-pass-per-conversation-probe.mjs`):** one Codex process, one pass per conversation (F-31, F-32).
**Probe C-2 (2026-12-20, `probes/codex-resume-in-running-process-probe.mjs`):** a conversation continued while its app-server keeps running (F-43); three runs, same result.
**Probe A-1 (2026-12-20, `probes/antigravity-api-key-probe.mjs`):** Antigravity's model list and calls through the proxy; a tool call is not proved, Google
answered 429 for the test key (F-30).

Still to try in the real node: a Docker node's published port, the certificate on Windows, Antigravity with a tool call, and C12's saves.

**How to repeat it:** `node --no-warnings probes/contract-prototype.mjs all`, and for V-6
`probes/contract-prototype.mjs serve <dir>` with `probes/shared-vault-client.mjs` run inside the Docker node.

The prototype still calls `addedAt` `changedAt`, as the contract did before SR-011.
