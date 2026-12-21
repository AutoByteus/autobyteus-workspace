# Requirements Document: Key Vault page, vault sharing between nodes, several keys per provider, Antigravity by API key (autobyteus-779, part 2)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-031` (part 2; part 1 ended at its own SR-009)
- Package identifier: `autobyteus-779-vault-server`
- Request / ticket: autobyteus-779 (Project Task Manager), reopened 2026-12-16; scope set by the founder in the Solution Designer's chat on 2026-12-18 and 2026-12-19
- Requested by: the founder, directly; Task delegated by `/project_task_manager`
- Requirements owner: Solution Designer
- Date: 2026-12-19
- Approved by and reference: `User`, 2026-12-19, in the Solution Designer's chat, answering the four questions DEC-001, DEC-002, DEC-004 and DEC-011: "we can put the vault in the application itself … you understand the product better. I agree with your solution design."
- Exact approved requirements baseline / solution revision: the content of `SR-004`, recorded as approved in `SR-005`; plus the test-vault change of `SR-006` (UC-013, REQ-013, AC-013, DEC-012), from the founder's own words on 2026-12-19: "testing can also use vault address … Then we don't need this test vault anymore"
- Behavior-defining supplements: the Product Team's design, revision 20 (see UI requirements), accepted by the founder on 2026-12-20. `data-contract.md` is the design's data contract, not a requirement
- Part 1 (the editable test vault): `tickets/done/autobyteus-779-vault-extension-analysis/`. Its conclusion "no vault service" is replaced by the founder's decision of 2026-12-19: a node can serve its vault to other nodes; still no extension.

## Problem And Desired Outcome

- **Problem:** every node keeps its own provider keys, so the same key is typed into every node, and changed in every node when it changes ("currently the huge pain"). A provider holds one key, so a second account's key overwrites the first. The user cannot see in one place what is stored.  Antigravity cannot run on a node that has no Google sign-in of its own.
- **Affected actors:** node owners with several nodes, agents' runs, tests.
- **Desired outcome:** one node shares its vault and so is the vault server; any other node gets its address and an access key, as with the transcription server, and then works. Each provider may have several labelled keys and the owner clicks "Use". The Vault page in Settings is the one place to see and manage them. Antigravity runs with a Gemini API key, also through another node.
- **Observable definition of success:** the founder saves two labelled Anthropic keys on one computer, turns on sharing, connects a second node with address and access key only, runs an agent there without typing a provider key, clicks "Use" on the other key, and the next agent run uses it.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Node owner | Keep keys once, use them on every node | Address + access key per node | No key typed twice |
| Vault owner (shares a node's vault) | Decide which node may use the keys | One access key per node, each can be removed alone | Values are never shown again |
| New user | Enter a first API key | Works with nothing extra to install | Offline too |
| Agents and tests | Work without handling keys | The right key is used | A secret is never printed, logged or given to an agent's context |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner opens Settings → Key Vault | Sees which vault the node uses, its state, and every stored secret: what it is for, label, when it was added, whether in use. Never a value | Vault not readable: the reason | New | Keys appear only on each provider's card; MCP, application and GitHub secrets only where they are used (notes F-1, F-4) | As in the steps | Supported Normal; founder: "what we definitely need right now is the vault page" |
| UC-002 | User | Owner adds a second key for a provider | Enters label and key → both are kept; the first stays in use | Same label for the same provider: refused with the reason | New | A new key overwrites the old one: one fixed ID per provider (F-2) | As in the steps | Supported Normal; founder: "multiple anthropic API key … give it a label" |
| UC-003 | User | Owner clicks "Use" on a key | Runs started from now on use that key, running ones keep theirs; every node of the vault follows, unless it chose its own. Example: the company's key for work, the own key for private work | Key removed meanwhile: says so, nothing changes | New | No current supported behavior | As in the steps | Supported Normal; founder: "click use"; 2026-12-19: "if I do my work … my company provide … if I'm doing my own work, I switch to my personal" |
| UC-004 | User | Owner renames, updates or removes a key | Done. Removing the key in use asks first; the provider then has no key in use until one is chosen | — | Changed | Save and remove exist for the one key (F-2) | Per labelled key | Supported Normal |
| UC-005 | User | Owner turns on "Enable sharing" (Settings → Key Vault → Sharing) | This node now serves its shared keys; the page shows its address and its access keys. Off stops it at once | The node has no address others can reach: the reason is shown | New | No current supported behavior | As in the steps | Supported Normal; founder 2026-12-19: "put the vault server inside the application itself" |
| UC-006 | User | Vault owner clicks "Create access key" | One click creates it; it is shown once with Copy. It gets a name by itself ("Access key 1"), which he can change by clicking it. The list shows which node used it last | — | New | No current supported behavior | As in the steps | Supported Normal; founder: "You just click once, then it is a key or copy, and then that's it" |
| UC-007 | User | Owner connects a node: Settings → Key Vault → Sharing → Connect, address and access key | Node checks it and shows the keys it may use. Nothing is installed | Wrong address, access key refused, the other node's version too old, connection not safe: each with its own text; the node stays on its present vault | New | No current supported behavior | As in the steps | Supported Normal; founder: "any other nodes I can just configure the vault server URL" |
| UC-008 | System | A run on a connected node needs a provider key | The node takes the key in use from the vault server and the call works | Refused, missing: the run's message names the vault, provider and label. No silent use of another vault | New | Key read from the node's own vault (F-1) | As in the steps | Supported Normal |
| UC-009 | System | The vault server cannot be reached | The node still starts. Secrets already read since its start keep working; others fail with "vault server not reachable"; it recovers by itself | — | New | No current supported behavior | As in the steps | Supported Explicit Edge: a computer sleeps or AutoByteus is closed |
| UC-010 | User | Vault owner revokes a node's access key | The node's next request is refused, and it drops what it holds | — | New | Same rule exists for nodes' credentials: NA-11 | As in the steps | Supported Normal |
| UC-011 | — | Removed on 2026-12-20 (copying keys from a connected node into the shared vault, DEC-032). Keys are added on the sharing node | — | — | — | — | — | — |
| UC-012 | — | Removed on 2026-12-19 (company vault, DEC-003) | — | — | — | — | — | — |
| UC-013 | Operational | A test run or test instance is pointed at a sharing node | Its address, and an access key from the machine's owner-only test file → live checks use that node's keys, read-only. Test keys are managed on that node's Vault page | Node not reachable or key refused: live checks fail or skip, naming it; never another vault | Changed | `AUTOBYTEUS_TEST_VAULT` is a folder; `pnpm test-vault` and an editable test instance manage it (F-8) | A vault address only; the test vault folder and its commands are removed | Supported Normal; founder: "testing can also use vault address … we don't need this test vault anymore" |
| UC-014 | User | Owner sets Claude, Codex, Grok or Antigravity to "API key" on a node | The runtime runs with the provider's key in use, without a sign-in | No key: signed out with that reason. Never switches by itself between sign-in and key | Changed | Claude: sign-in unless `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`; Codex, Grok, Antigravity: only their own sign-in or environment (F-5, F-13) | As in the steps | Supported Normal; founder 2026-12-19 for Antigravity; DEC-011 |
| UC-015 | System | An Antigravity run on a relayed node | The call goes to the relay node, which adds its Gemini key | Relay node has no Gemini key: signed out with the reason, as other runtimes | Changed | "Antigravity cannot be relayed", 581 DEC-101 (F-5) | As in the steps | Supported Normal; probe F-6 |
| UC-016 | System | A node with saved keys updates | Every key is still there, labelled "Default" and in use; nothing to do | Upgrade fails: node keeps the old data and says so | Changed | One unlabelled entry per provider | As in the steps | Supported Normal |
| UC-017 | System | MCP servers, applications, GitHub connection, custom providers use their secrets | Works as today, from the node's own vault | As today | Passing through | F-4 | Same as current | Supported Normal |
| UC-018 | System | Other runtimes on relayed nodes and computers | Works as today; the relay node's keys may now come from its vault server | As today | Passing through | F-3 | Same as current | Supported Normal |
| UC-019 | User | Owner opens Key Vault → Others, finds Proofline and types a new "Nebius Token Factory API key" | The new value is saved for that application, and the dots come back. Every secret an owner has is listed under it by name, also one that is not set yet | Not accepted (GitHub token, custom provider's key): the reason; the old value stays | Changed | Each can be set only where it is used; a custom provider's key cannot be changed at all, only deleted with the provider | As in the steps | Supported Normal; founder: "a application itself might have multiple configurations for keys" |
| UC-020 | User | Owner opens Settings on a phone or in a narrow window, goes to Key Vault, opens a provider, changes its key, goes back to the list and on to another settings page | The page he is on has the whole screen; a menu is on the screen only when he opens it or when it is the page itself; Back goes one step up | A link to one provider opens that provider directly; Back then leads to the list | Changed | Two menus above each other, each with its own scrolling, leave a small strip for the page (F-28) | As in the steps; every settings page is reachable, also the four pages of Server Settings | Supported Normal; the founder on his phone, 2026-11-25 and 2026-12-20 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| Pasting a Claude login token into the vault and using it on other nodes | Conflicts with a governing contract | Anthropic: developers "may not collect, store, or intermediate Claude.ai credentials or session tokens" (DEC-002) | F-9; a written permission from Anthropic |
| Copying a Codex or Grok login into the vault | Technically Possible but Unsupported | Both logins renew themselves in the CLI's own file; a stored copy goes stale and two users of one login can sign each other out. The relay already reads the live login | F-3 |
| Sharing one node's Antigravity Google sign-in | Conflicts with a governing contract | Google forbids its sign-in tokens in other software | F-5 |
| Company or external vaults (HashiCorp Vault, 1Password, cloud vaults) | Unclear | No user has asked; the founder: "maybe it's one illusion" (DEC-003) | A real customer's request |
| A vault extension, or a separate vault server program | Unclear | Every node needs a vault at once and already has one; nothing large to download (DEC-004) | A need to run the vault without AutoByteus, or to sell it separately |
| Switching to another account's key by itself when one reaches its limit | Unclear | Not asked; spends another account's money silently | The founder's word |

## Scope Guardrail (Mandatory)

### In Scope

The `New` and `Changed` use cases. "Shared keys" are the provider API keys and web-search keys AutoByteus knows by name.

### Out Of Scope

- Secrets that belong to one node's own configuration (MCP servers, applications, custom providers, the GitHub connection) stay in the node's own vault; they are shown on the Key Vault page (UC-001) but not shared.
- The existing login-token relay (581, 19): unchanged.
- Protecting a vault's root key from a program of the same user (autobyteus-310).
- External vaults of any kind, a vault extension and a separate vault server project (DEC-003, DEC-004).
- Selling or licensing extensions.

### Non-Goals

- Cost center and token statistics per key, and a log of who read which key (SR-024). Sharing shows each access key's last use.
- People accounts, roles or approval flows for a shared vault; access is per node.
- Copies of the vault server for high availability.

### Preserved Behavior Boundary

UC-017, UC-018. A node that neither shares nor connects works fully, offline too. The file import stays. Part 1's test vault is replaced (DEC-012).

### Prerequisites

| ID | What blocks | Evidence | Blocks | Status |
| --- | --- | --- | --- | --- |
| PRE-001 | Grok Build runs with agent tools can't start on Grok 2.0.x: the adapter takes only `_x.ai/mcp/server_status` as MCP readiness (`grok-build-mcp-readiness.ts`, `grok-build-session-profile.ts:52-63`, unchanged since autobyteus-387). Grok 2.0.25 sends only an empty `_x.ai/mcp_initialized`, for a working and an unreachable server alike, so every run fails with `ACP_MCP_SERVER_NOT_READY` | Code review CRR-005 (e19eb426a0), probe `evidence/code-review/CRR-005-grok-mcp-probe.{mjs,log}` without code from this branch; API-08h to API-08h4 | AC-015 for Grok | **Satisfied by autobyteus-882** (merge `7d95038b99` on `personal`, in v1.5.20-beta.4: readiness seen by our own tool server, Grok 2.0.25 and 1.0.116 verified). This branch (base `b2d014b1be`) does not contain it yet: merging current `personal` (`02ef7b30b0`) brings it; conflicts in `credential-proxy-local-server.ts`, `grok-build-launch-profile.ts` and two tests (git merge-tree, 2026-12-20). Not a new Task (`/project_task_manager`, 2026-12-20) |

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Settings has a **Key Vault** page, the one place to see and manage keys; it takes the place of today's API Keys area. It shows the node's vault (this node's own / another node's), its state, and the stored secrets with purpose, label, when it was added and use. Values are never shown or returned. | 001 | Must | See and manage in one place | N/A | Founder; DEC-009 |
| REQ-002 | A provider or web-search service may have several keys, each with a label the user writes freely ("Work", "Personal", an email address) and can change; it only has to differ from the service's other labels. Exactly one, or none, is in use. | 002, 004 | Must | Several accounts | N/A | Founder |
| REQ-003 | "Use" sets the vault's key in use for that provider. A node follows it unless its owner chose another key for that node. It applies, without a restart, for every run that starts afterwards, also when a stopped conversation is continued. A run that is already running keeps the key it started with until it stops, or until the provider refuses that key (DEC-040). This is the same for every runtime. The choice never changes by itself. | 003 | Must | One click for all nodes, with an exception where needed | N/A | Founder; DEC-005 |
| REQ-004 | Any AutoByteus node (desktop, Docker, remote) can share its vault with other nodes. It is part of the app: no extension, no separate program, no download. It serves only while that node runs. | 005 | Must | The vault server inside the application | Every node already has a vault, a server and access control (F-1, F-12) | Founder; DEC-004 |
| REQ-005 | Connecting a node needs only the sharing node's address and an access key. | 007 | Must | "just how we provide the transcription server" | F-12 | Founder; DEC-004 |
| REQ-006 | Sharing is off by default and turned on by the node's owner. Every request from another node needs an access key. Turning sharing off stops it at once. | 005, 007 | Must | Keys are worth more than recordings | N/A | Voice Input DEC-002 |
| REQ-007 | An access key is created with one click, without any question. It lets a node use all keys of the sharing node, and change none. It is shown once, stored only as a hash, and can be removed alone; the server refuses it from the next request. Its name is given by the node and can be changed. | 006, 010 | Must | Lose one node, not the vault | N/A | NA-10, NA-11; founder; DEC-032 |
| REQ-008 | A node receives a key's value only when it needs it, over an encrypted connection, keeps it only in memory, and never writes it to disk, a log, an event or an agent's context. Keys and access keys always travel over `https`, also within one computer. The sharing node can be reached on the same computer, on the local network, over the private network or at a public `https` address. The user does not have to manage certificates. | 007, 008 | Must | Keys travel | Probe H-1: the node's own certificate, recognised through the access key | DEC-001, DEC-027, DEC-028 |
| REQ-009 | While the server is reachable, connected nodes start no new run with a changed, removed or revoked key after at most 1 minute. While it is not reachable, a value already read stays usable in memory for at most 24 hours or until the node restarts. | 003, 009, 010 | Must | Short server outages must not stop runs | N/A | DEC-006 |
| REQ-010 | A node never falls back silently: if its chosen vault has no key or cannot be reached, it says so and does not use a key from another vault. | 008, 009 | Must | No surprise account or cost | N/A | Relay rule |
| REQ-011 | Removed on 2026-12-19 (company vault, DEC-003). | — | — | — | — | — |
| REQ-012 | Keys saved before the update are kept, labelled "Default" and in use, without user action. No key is moved or deleted automatically. | 016 | Must | No loss | N/A | — |
| REQ-013 | Tests and test instances select a sharing node by its address. The access key comes from an owner-only file on that machine, never from the environment or a `.env` file. Automated tests can only read. The test vault folder, `pnpm test-vault` and the editable test instance are removed; test-only secrets become keys on the sharing node. | 013 | Must | One place for test keys | F-21, F-22 | Founder; DEC-012 |
| REQ-015 | Claude, Codex, Grok and Antigravity each have a setting per node: sign-in (default) or API key. With the API key, calls use the key in use of that provider (Antigravity: Gemini) and are billed to it; the setting says so. Nothing switches by itself. | 014 | Must | A connected node works without a sign-in | Antigravity probe passed with a fake key and a fake server (F-6); real key and tool use to prove in design; the others run on API keys on relayed nodes today (F-3) | Founder for Antigravity; DEC-011 for the others |
| REQ-016 | On a relayed node Antigravity runs through the `gemini` relay; the relayed node never receives the key. | 015 | Must | Replaces 581 DEC-101 | F-6 | Founder |
| REQ-017 | A run's failure because of a key names the provider, the label and the vault, and what to do. | 008, 009 | Must | Find the wrong key fast | N/A | Part 1 REQ |
| REQ-018 | Claude login tokens are not offered on the Key Vault page and are never given to another node. | 001, 005 | Must | Anthropic's terms | F-9 | DEC-002 |
| REQ-019 | The tab Others lists, for each application, MCP server and integration of this node, every secret it has by the name its owner gives it, says whether a value is saved, and lets the owner save a new value. The value is never shown. Adding and removing stay where the owner is set up. A custom provider's key can be changed the same way in the tab API keys, where the provider is. | 019 | Must | See and change every secret in one place | Proofline declares two secret fields (F-27) | Founder; DEC-031 |
| REQ-020 | On a narrow screen Settings shows one thing at a time. The settings menu is closed behind one slim bar that names the current page and opens the menu. In Key Vault, API keys and Others first show their list over the full width; choosing an entry opens it as its own page with Back to the list, also by the browser's or phone's own Back. Nothing scrolls inside something that scrolls. Wide windows stay as they are. | 020 | Must | Usable on a phone | At 390 × 760 the settings menu takes 288 px and the provider list another 288 px, each with its own scrolling, so the chosen provider starts at the lower edge (F-28) | Founder; DEC-033 |
| REQ-021 | All settings pages except Local Tools, MCP Servers and Server Settings share one layout: the same start beside the menu and at the top, a white background, no frame around the whole page, one kind of title, the same buttons. Their content and functions stay. Local Tools, MCP Servers (with MCP Gateway and their forms) and the four pages of Server Settings keep the look they have in the app today; only a server opened from Key Vault → Others is scrolled to and marked, and the Web Search card moves from Basics to Key Vault. | 020 | Must | Settings looks like one product | Text starts between 0 and 261 px from the menu; pages differ in frame, width and background | Founder; DEC-035, DEC-036 |
| REQ-022 | When the whole ticket is merged into `personal`, a beta is released that contains it, by `RELEASE.md`. Its notes say under "What you need to do" what users must do, for example update every node that shares keys or takes them from another node. No stable release. | All | Must | The founder wants to use it in a real build | N/A | Founder, 2026-12-20: "This ticket needs a beta release please write in the requirement" |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Observable Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | 001 | Open Vault on a node with a provider, MCP and application secret | All three listed with purpose; no value in the page or in any response | Vault unreadable: reason shown | UI + API check with a marker value |
| AC-002 | 002, 003 | 002, 003 | Two labelled Anthropic keys; "Use" the second | A new run and a stopped run continued afterwards carry the second key, without a node restart; a run still running keeps the first | Duplicate label refused | Fake provider records which key came |
| AC-003 | 003 | 003 | Node B chose its own key, then the vault's choice changes | Node A follows, node B keeps its own | — | Two nodes |
| AC-004 | 002, 017 | 004 | Remove the key in use | Asked first; then "no key in use", and a run says so | — | UI + run |
| AC-005 | 004, 006 | 005 | Turn sharing on, then off | Off by default; while on, another node with an access key gets its keys and one without is refused; after off, every request is refused | No reachable address: reason | macOS and a Linux container here |
| AC-006 | 005, 008 | 007, 008 | A fresh node gets address + access key | An agent run succeeds; the node's disk and logs do not contain the key | Each refusal has its own text | Two isolated nodes, search of files for a marker value |
| AC-007 | 007, 009 | 006, 010 | Create an access key with one click, connect a node with it, then remove the access key | The node can use every key and cannot change one; after removing, the next request is refused and no new run uses a key after 1 minute | — | API + run |
| AC-008 | 009, 010 | 009 | Stop the sharing node; restart the connected node | Before the restart runs continue; after it the node starts and runs say "vault server not reachable"; works again when the sharing node returns | No key of another vault is used | Two isolated nodes |
| AC-009 | 008 | 007 | Connect a second computer at the sharing node's local network address, without Tailscale | It works without a certificate step | A plain `http` address is refused before anything is sent; another computer answering at that address is refused and never receives the access key; without a valid access key nothing is given out | Network capture shows neither a key nor the access key |
| AC-010 | — | — | Removed on 2026-12-19 (company vault, DEC-003) | — | — | — |
| AC-011 | 012 | 016 | Update a node with keys from today's release | All keys work, labelled "Default" | Failed upgrade leaves the old data usable | Copy of a vault with fake values |
| AC-012 | — | — | Removed on 2026-12-20 with UC-011 (DEC-032) | — | — | — |
| AC-013 | 013 | 013 | A live server test, an `autobyteus-ts` live test and a test instance pointed at a sharing node | They use its keys; a save from an automated test is refused; no test vault folder or command remains | Node off: fails or skips naming it | Real run on test keys |
| AC-015 | 015 | 014 | Each of the four runtimes set to API key on a node without its sign-in | A run with a tool call finishes | No key: signed out with the reason | Real test keys (small cost), macOS and Linux |
| AC-016 | 016 | 015 | Antigravity on a relayed node | Run finishes; only the relay node held the key | Relay node without key: reason | Two nodes |
| AC-017 | 018 | 001, 005 | Look for a Claude login token entry field | There is none; the existing relay setting behaves as before | — | UI + existing relay tests |
| AC-018 | — | 017, 018 | Existing MCP, application, GitHub, relay tests | Pass unchanged | — | Existing suites |
| AC-019 | 019 | 019 | An application with two secret fields, one of them not set; an MCP server with two; GitHub; a custom provider. Save a new value for each | Each secret has its own named row; the owner uses the new value from its next use; the other values stay | A GitHub token or custom provider key that its service refuses is not saved | UI + check of the value each owner reads, with marker values; no value in any answer |
| AC-020 | 020 | 020 | 390 × 844 and 360 × 640: open every settings page from the menu; in Key Vault open a provider and an entry of Others, change a value, go back by the bar and by the browser's Back; open a link to one provider | Each page starts right below the bar; one vertical scroll area per screen; Back leads to the list at the place it was left; nothing is wider than the screen | With the keyboard open the field being typed in stays visible; 768 px and wider: as before | UI, both languages |
| AC-021 | 021 | 020 | Click through all settings pages from the menu, at 1512 × 859 and 390 px | Each starts at the same place on white, without a frame around the page; Local Tools, MCP Servers and Server Settings look as in today's app | Every function of each page works as before | UI, both languages; the existing tests of each page |
| AC-022 | 022 | All | The ticket is merged and the release guide's checks pass | A published beta contains the merge, with its desktop files, Docker image and notes complete; an update from the beta before it keeps all saved keys | A check fails: no beta until it is solved; no stable in any case | Release report; the published beta |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX supplement: the Product Team's design, revision 20 (`915ede80`), integrated as `44d4652f` on `personal` of `autobyteus-web-design`: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/vault-settings-779/ui-ux-spec.md`, `ui-copy.md`, `visual-references/` (125 captures); passed the Solution Designer's check; accepted by the founder, 2026-12-20: "wonderful i tested pass. now you can continue your job".
- Required screens: Settings → **Key Vault**: (1) keys per provider with label (click it to rename) and value (a field with dots, type to update), Use, add, remove; (2) Others: a menu of owners grouped by kind (MCP servers, applications, integrations), and for the chosen one a row per secret with its name and value (a field with dots, type to update); (3) Sharing: "Enable sharing" with its addresses (same computer, Docker, local network, private network, public `https`) and access keys, or "Use another node's key vault" with its address and access key, and Disconnect. On a narrow screen: the bar, the menu and the two lists of REQ-020. The Antigravity choice is on its runtime card. Today's provider settings that are not keys stay reachable from this page.
- Product decisions that need the user: none open; the design (revision 20) is accepted

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-008 | Security | A marker value used as a key appears in no log, event, API answer, page or node file | All flows | AC-001, 006 |
| QR-002 | REQ-009 | Reliability | A server outage never stops a node from starting | Any vault choice | AC-008 |
| QR-003 | REQ-003 | Performance | Reading a key adds no noticeable delay; repeated calls within a minute do not ask the server again | Private network | Measured in design |

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`, the node's stored keys gain a label and "in use".
- Must be preserved: every stored secret. Acceptable loss: none.
- A shared vault is the node's own vault: encrypted at rest as today; turning sharing off deletes nothing.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Node access model (NA rules) | Sharing follows it: own credential, hashed, revocable, logged without values | F-12 | A new kind of client; the model's document changes with it |
| Anthropic terms | API keys may be kept in a secrets manager for the owner's own users; login tokens may not be stored | F-9 | Breaking them can cost the account |
| Antigravity CLI | API key mode and base address | F-6 | New feature of 1.6.0; older versions refuse with a text |
| AutoByteus versions | Sharing and connecting nodes may have different versions | Nodes update at different times | Refuse with a text, never guess |

## Supplemental Artifacts

The Product Team's design, revision 20 (see UI requirements).

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Withdrawn (OpenBao, with REQ-011) | — | — | Closed |
| ASM-002 | Antigravity with a real Gemini key handles tools as with sign-in; which models it offers | REQ-015 | Probe A-1: the model list and the calls work; a tool call is not proved, the test key is over Google's limit (429) | Partly validated; the rest in API/E2E |
| ASM-003 | A connecting node can trust the sharing node on a private network through what the owner copies, without a public certificate | REQ-008 | Contract C6: `https` with the sharing node's own certificate, whose fingerprint is in the access key. Probes H-1 and H-2 passed, over the local network address and in a real Fastify; a Docker node and Windows not tried yet | Partly validated |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Does the sharing node give the key to the connected node, or make the model call itself? | Security: where a key can leak | (a) give it, in memory only; (b) make every call itself, as today's relay does | **(a).** Works for model and search keys alike, and a connected node keeps working through a short outage. Today's relay stays for places that must never hold a key (agents' computers). The cost: an agent with a shell on a connected node can get at a key there, as it can today | Founder | Decided 2026-12-19 as recommended |
| DEC-002 | Claude login tokens in the vault? | Contract, risk to accounts | (a) leave out; (b) build anyway; (c) ask Anthropic first | **(a).** The terms forbid developers to collect, store or pass on Claude login tokens; signing in must go through Anthropic's own flow, which each node can do. API keys are explicitly allowed | Founder | Decided 2026-12-19 as recommended |
| DEC-003 | Support company or external vaults? | Scope | Now; later; never | **Not now.** No user has asked. It can be added when a customer needs it | Founder | Decided 2026-12-19: "maybe we're overthinking … I completely agree with you" |
| DEC-004 | Where does the vault server live? | Start, offline, simplicity | (a) an installable extension; (b) inside the app; (c) a built-in extension shipped with the app, as in VS Code | **(b), as a separate part of the code with one clear entrance.** (c) looks the same to the user, but our extension system has no built-in kind, starts extensions only after the node is up, while the vault is opened earlier for updates and restored runs, and forbids extensions to serve addresses or reach keys (F-14). All of that would have to be built first for no visible gain. (b) does not block (c) later | Founder | Decided 2026-12-19, after he had weighed a built-in extension "just like VS Code": "we can put the vault in the application itself instead" |
| DEC-012 | Keep the test vault beside test access to a sharing node? | Two places for test keys | Keep both; replace the test vault | **Replace it.** Tests are a connected node like any other: one client, one place to manage keys. No GitHub workflow uses the test vault (F-22). Consequence: the gated Codex login-token relay test has no source for a Claude login token, since login tokens are never shared (DEC-002); the test vault holds none today either (F-17). It waits for FU-001 | Founder | Decided 2026-12-19: "we don't need this test vault anymore" |
| DEC-005 | Is "Use" per node or for all? | Meaning of the click | Either; both | For all nodes of the vault, with an exception per node | Solution Designer | Decided |
| DEC-010 | Does "Use" change a run that is already running? | Work and private accounts must not mix | At once; from the next message; only runs started afterwards | **Only runs started afterwards.** The founder: "it just continues to run with the key it started". It is also how the native and Claude runtimes work today (F-13); DeepSeek Harness, which reads the key for every call, is brought in line. To move a running conversation to another key, stop it and continue it | Founder | Decided 2026-12-19 |
| DEC-011 | Which runtimes may use an API key from the vault? | Without this, a connected node still needs a sign-in for most runtimes (F-13) | (a) only those that do today, plus Antigravity; (b) a choice "Sign-in or API key" for Claude, Codex, Grok and Antigravity | **(b).** Sign-in stays the default and nothing switches by itself. Each of them already runs on an API key on a relayed node, except Antigravity (F-3, F-6) | Founder | Decided 2026-12-19 as recommended |
| DEC-013 | Can a node that uses another node's vault share too? | Passing on someone else's keys would bypass the vault owner's access keys and log | Pass on; share only its own vault; not both at once | **Not both at once.** A node shares only its own vault, so while it is connected to another node's vault, sharing is not available there, and a sharing node turns sharing off before it connects. One vault per node at a time stays easy to understand | Solution Designer | Decided 2026-12-19, user informed |
| DEC-014 | Where does Qwen's address belong when there are several Qwen keys? | Alibaba supplies address and key together (today's Qwen form saves both); switching only the key would break the calls | One address per node, as today; address per key | **Per key.** Adding a Qwen key asks for both, "Use" switches both, and a connected node receives both. The same holds for a Vertex AI Search key and its serving config path, which names the Google Cloud project. Found while preparing the UI request | Solution Designer | Decided 2026-12-19, user informed |
| DEC-015 | Which Gemini key does Antigravity use? | Gemini has AI Studio and Vertex keys | The mode's key; always AI Studio | **Always the AI Studio key in use.** The CLI accepts only a Gemini API key (F-26). With none, it is signed out and says that an AI Studio key is needed | Solution Designer | Decided 2026-12-19, user informed |
| DEC-016 | A node chose its own key, and that key is removed from the shared vault | Which account pays | Go back to the vault's choice; no key in use | **No key in use on this node** until its owner chooses (REQ-010) | Solution Designer | Decided 2026-12-19 |
| DEC-017 | Where do the two test-only keys appear? | Ordinary users should not see them | Always; behind a server setting | **Only when the server setting `AUTOBYTEUS_VAULT_TEST_KEYS` is on, or such a key exists** | Solution Designer, proposed by the Product Team | Decided 2026-12-19 |
| DEC-018 | Which Gemini mode and web search service does a newly connected node use? | Both are node settings. Without one, Gemini and web search do not work although the vault has the keys | Nothing until chosen; take the only one with a key in use; take any | **Take it when there is exactly one; with several, the page asks the owner to choose.** A use-only node can save no key, so "the first one you save is used" never happens there | Solution Designer | Decided 2026-12-19 |
| DEC-019 | Does Disconnect (going back to the node's own vault) ask first? | It forgets the access key, which is shown only once | One click; ask first | **Ask first**, and say that connecting again needs the access key | Solution Designer | Decided 2026-12-19 |
| DEC-020 | Is a Qwen key still tested before it is saved? | Today's form tests address and key and keeps the old ones on failure | Keep; drop | **Keep**, when a key is added or edited. `http://` and `https://` addresses stay allowed, as today | Solution Designer | Decided 2026-12-19 |
| DEC-021 | What is it called on the screen? | One name for one thing | Vault; Key Vault | **Key Vault** in English: "Key Vault" for the page, "key vault" in sentences, 密钥库 in Chinese as before. Texts of other pages that say "vault", "secret vault" or "platform vault" for it follow. Names in code, addresses, files and messages keep `vault` | Founder, "let's call it key vault", reported by the Product Team, which looks at the design with him | Decided 2026-12-19 |
| DEC-022 | How is a key renamed? | People expect to click the name | Menu "Rename"; click the name | **Click the name**, as on the Nodes page: Enter or clicking away saves, Esc cancels | Founder: "you just click the name … like in our nodes area" | Decided 2026-12-19 |
| DEC-023 | How does the owner put a new value into a key he already has? | When a provider issues a new key for the same account; today one puts it in the field and saves | "Replace key" in a menu; only add and remove; an "Edit" button; a field in the row | **A field in the row.** Each key is one row: its name, its value as a field that shows dots, Use, Remove. Typing into the field shows Save. The dots never tell the length, and the saved key is never shown. The key keeps its label, its place and "In use", and nodes that chose it follow | Founder: "the label is like a key and the value is a field … you can freely put it there and you can save … you just don't see it … the same row" | Decided 2026-12-19 |
| DEC-024 | What does the Sharing tab say and show? | It has to be understood at once | "Use keys from: This node / Another node" and "Share keys with other nodes"; "Enable sharing" and "Connect" | **"Enable sharing" (a switch) and "Connect to another node".** Connected, it shows "Connected to <node>" with Change and Disconnect. Short ordinary words on the whole page; a sentence stays only when the user needs it | Founder: "just enable sharing, that's it"; "use keys from … really strange". The form of Connect and Disconnect: Solution Designer | Decided 2026-12-19 |
| DEC-025 | Does the page show its own title? | The user is already on the page | Title and tabs; tabs only | **Tabs only**; a heading for screen readers stays | Founder: "can be completely removed" | Decided 2026-12-19 |
| DEC-026 | Are access keys shown while sharing is off? | The simple screen against removing one without turning sharing on | Always; only while sharing is on | **Only while sharing is on.** While it is off, no access key works. They are kept and work again when sharing is turned on; turning it off says so | Solution Designer, proposed by the Product Team | Decided 2026-12-19 |
| DEC-027 | Can a node connect over the local network (`192.168.…`) without Tailscale? | In an office nobody turns on Tailscale to reach the computer beside him | No, only Tailscale, VPN or `https`; yes | **Yes, in this ticket** | Founder: "when I'm working in my office, why would I turn on the tail scale? … in this ticket, you should already support it" | Decided 2026-12-20 |
| DEC-028 | How is the connection between two nodes protected? | Plain `http` on a local network shows keys to others on it | Plain `http` with a warning; an encryption of our own; `https` with the node's own certificate | **`https` for every sharing connection**, also on the same computer, with the node's own certificate and nothing to set up. One rule instead of one per network. All other connections to a node (app window, phone, tools, applications) stay as they are in this ticket | Founder: "if we are able to use the HTTPS, why don't we use HTTPS … even locally"; the method and the limit to sharing: Solution Designer | Decided 2026-12-20 |
| DEC-029 | Must the owner allow the local network before its address appears? | Phone Setup asks this, because a phone connects over plain `http` | Ask with "Allow"; show all addresses at once | **Show all addresses at once.** "Enable sharing" is the permission. Sharing is encrypted and needs an access key, so the second question protects nothing more. It opens only sharing, not the rest of the node | Founder: "Why do I have to click allow? Why don't we just automatically show the three?" | Decided 2026-12-20 |
| DEC-030 | What is the second tab called? | Short words | Other secrets; Others | **Others** (其他) | Founder to the Product Team: "For other secrets, why don't we just write others?" | Decided 2026-12-20 |
| DEC-031 | Is Others only a list, or can values be changed there? | A row "Signal Desk, API key" without a value was hard to understand, and an application can have several keys | List with links; named rows with a value field | **Named rows with a value field, grouped under their owner.** The same field as in API keys. No "Use", no own label: the owner gives the name and has one value for it. No Add or Remove: what exists is decided where the application or server is set up | Founder: "it was really hard to understand … you always have like a name and then you have a value"; no Add and Remove: Solution Designer | Decided 2026-12-20 |
| DEC-032 | What does the owner choose when he creates an access key? | The form asked for a name, "Use" or "Use and manage", and all or some providers; nobody knew what to enter | Keep the form; hide the choices behind "Advanced"; no choice | **No choice: one click, the key, Copy.** Every access key can use all keys and change none. Consequences: keys are added, changed and removed only on the sharing node (also from another computer, by opening that node's window), and a node cannot be limited to some providers. Both can come later without changing the access keys that exist | Founder: "Why creating the access key is so complicated? … You just click once, then it is a key or copy, and then that's it"; "the node which is sharing the vault is the only one who can edit it … then it will be chaotic"; the rights and ranges had been the Solution Designer's addition | Decided 2026-12-20 |
| DEC-033 | How is Settings used on a phone? | The founder could not move around in it: two menus, each scrolling by itself, left half the screen | Keep the stacked menus; a drop-down; a slim bar with a menu button and one page per step | **Slim bar "Settings › <page>" with a menu button; lists open entries as pages.** The bar is what the founder asked for on 2026-11-25 ("a breadcrumbs or those menu") and the Product Team drew then (`settings-narrow-navigation`, never confirmed and never built). List, then page, then Back is how phone settings usually work. It serves every settings page, because Key Vault cannot be usable below a menu that takes 38 % of the screen; the content of the other pages is not changed | Founder: "it was terrible. I cannot even navigate … think about how typically people design in these cases" | Decided 2026-12-20 |
| DEC-034 | What is connecting called? | "Connect to another node" does not say what for, and nodes are connected in other ways too | "Connect to vault server"; "Use a vault server"; "Use another node's key vault" | **"Use another node's key vault"** (使用其他节点的密钥库), button Connect; then "Connected to <node>'s key vault". It says what the user gets and uses the name of the page; "vault server" would be a new thing the user has to look for. Replaces the words of DEC-024 | Founder: "because you're basically trying to use the VaultServer from another node … use another or something like that" | Decided 2026-12-20 |
| DEC-035 | How do Agent Runtimes and Agent Packages sit on the page? | Agent Runtimes is a framed card with a framed table inside, Agent Packages' text starts at the menu's line | Leave; make these two like Key Vault | **Like Key Vault**: no frame around the page, the same space to the menu. Content unchanged apart from the sign-in choice | Founder: "Why does our agent runtime suddenly become a card? So strange" | Decided 2026-12-20 |
| DEC-036 | Do all settings pages look alike? | Each was built with its own frame, width, start and background | All pages; only Key Vault and Agent Runtimes; all but Local Tools, MCP Servers and Server Settings | **All but Local Tools, MCP Servers and Server Settings** (SR-026) | Founder, after seeing revision 19: "For local tools and the mcp servers, please return to the previous one. The other ones keep."; "Please make the server setting also go back"; "you did good suggestions" | Decided 2026-12-20 |
| DEC-037 | Does the sharing node log every read of a key? | Nothing in the app would show or use the log; it was meant for a later cost center (`DESIGN.md` rule 13: no data that nothing reads) | Keep; leave out | **Leave out** (removes REQ-014 and AC-014). "Last used by" for each access key stays. Consequence: nobody can look up which keys a node has read | Solution Designer's recommendation; the founder on the data: "if you think that the relationship is clean, then that's fine" | Decided 2026-12-20 |
| DEC-038 | Which key do a relayed node's runs and an agent's tools use? | REQ-003 fixes the key for a run | Fix it there too; take the key in use at each call | **A relayed node's calls take the relay node's key in use at each call, as today** (UC-018): the relay node does not know the runs of the other node, and nodes of different versions must work together. **Image, audio, video and web search tools take the key in use at each call:** each call stands alone, so accounts do not mix inside a conversation's model calls | Solution Designer | Decided 2026-12-20 |
| DEC-039 | A stopped Codex conversation continues with another key or back with the sign-in | Codex refuses another provider for an existing conversation, and OpenAI refuses saved reasoning of another organization (F-32, F-33) | Refuse; let it fail; renew the Codex session | **Renew the session as for a lost one** (autobyteus-599): same run, the agent continues in a fresh Codex session and is told where its earlier conversation is. The other runtimes keep their session | Solution Designer | Decided 2026-12-20 |
| DEC-040 | What does a run do after the provider refused its key? | The failed-turn card says "Update the key or choose another one … then continue" (accepted UI); a run that kept its key would fail again | Keep the refused key until the run stops; take the key in use at the next call | **Take the key in use now at the next call.** A refused key is of no use to keep, and "Continue" then does what the card says | Solution Designer | Decided 2026-12-20 |
| DEC-041 | Is this ticket released? | Until now: no release without the founder's word | No release; beta; stable | **One beta after the whole ticket is merged** (both build steps). A stable still needs his word | Founder: "This ticket needs a beta release" | Decided 2026-12-20 |
| DEC-042 | Where do live tests get real keys between the removal of the test vault folder and the day the founder's own node shares its keys? | The folder's reader goes away (REQ-013). His desktop can share only after it has this ticket's beta, and the beta's checks need real keys | Copy the test keys once into a separate test instance on this Mac, which shares them; the founder types them into it himself | **The one-time copy**: the keys of the present test vault only, on this Mac only, no value shown or logged, that vault unchanged, the instance removed when his own node has taken over. Not the implementer's step: the Solution Designer does it from step 1's commit, when API/E2E asks for it | Founder, asked "May we copy your test keys once into a separate test instance on this Mac?": "Of course, you can copy the test keys into the testing instance. No worries." | Decided 2026-12-20 |
| DEC-043 | Evidence for AC-015 with Claude: the Anthropic test key reached its account's own spending limit (HTTP 400 "You have reached your specified API usage limits", API-08f) before a tool call finished | The limit is the account owner's money; it comes back with the next billing period | Raise the limit (the founder's money); wait for the reset; accept the gap now | **Accept the gap for the beta, rerun after the reset (FU-006).** API-08f shows the real Claude CLI, in API-key mode, started through the credential proxy and Anthropic took the key (a quota answer, not 401), with streamed output; a tool turn only sends more of the same `/v1/messages` requests through the same proxy, and IMP-16 and API-04m cover the relay and error paths. Untested: a finished real Claude tool round trip, Mac and Linux. Not taken: raising the limit, which spends the founder's money. A stable release needs his word anyway (REQ-022) | Solution Designer, 2026-12-20, within the direction (the founder informed) |
| DEC-044 | Evidence for AC-015 with Antigravity (a tool turn, Mac and Linux) and AC-016 (a real run on a relayed node): Google answers 429 RESOURCE_EXHAUSTED to the Gemini test key (API-08i; also probe A-1, three models) | Antigravity's key mode is new in this ticket and no real tool turn with a key has ever finished, so the gap is not low | Give the test a Gemini key with quota (billing: the founder's money); accept the gap for the beta and check on the founder's own node with the beta before a stable release | **Accept the gap for the beta** (the recommendation); the check on his own node and key becomes FU-008, before a stable release. Proven meanwhile: the model list, the run's calls reach Google through our local address with the pass, the relay and error paths with synthetic providers | Founder, 2026-12-21, in the Solution Designer's chat: "I accept your recommendations" |
| DEC-045 | Evidence for AC-018 (GitHub connection with a real token, as today): GitHub answers 401 on `/user` to `test.github.token` (API-08o), so `connectIntegration` gives `TOKEN_REJECTED` before a run starts | The token served is the same value as in the test vault (DEC-042 check, 11 of 11 equal), so the token itself is expired or revoked; GitHub's connection code is unchanged here (UC-017, passing through), only where it reads its secret, which IMP-31 (69 proxy and MCP checks) and API-04o cover with synthetic secrets | A new token (only the founder can make one); accept the gap | **Accept the gap; rerun with a new token (FU-007).** Untested: a real GitHub connection, git and API calls through the proxy, removal and stop after a real connection. Not taken: asking now for a new token; the founder can make one and type it into the test sharing node whenever he likes | Solution Designer, 2026-12-21, within the direction (the founder informed) |
| DEC-006 | What happens during an outage? | Runs stop or not | Stop at once; memory copy; disk copy | Memory copy up to 24 hours, never disk | Solution Designer | Decided |
| DEC-007 | In what order is it built? | Reviewable size | One block; two steps | (1) Vault page, labelled keys, Antigravity; (2) sharing, connecting nodes, tests. One repository | Solution Designer | Decided |
| DEC-008 | New repository | — | — | Not needed any more (DEC-004) | — | Closed |
| DEC-009 | Vault page beside the API Keys area, or instead of it? | Two places for one thing confuse | Both; one | **One: the Vault page takes the place of the API Keys area.** The founder described managing the keys there | Solution Designer | Decided, user informed |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| 001 | 001 | 001 |
| 002 | 002, 004 | 002, 004 |
| 003 | 003 | 002, 003 |
| 004 | 005 | 005 |
| 005 | 007 | 006 |
| 006 | 005, 007 | 005 |
| 007 | 006, 010 | 007 |
| 008 | 007, 008 | 006, 009 |
| 009 | 003, 009, 010 | 007, 008 |
| 010 | 008, 009 | 008 |
| 012 | 016 | 011 |
| 013 | 013 | 013 |
| 015 | 014 | 015 |
| 016 | 015 | 016 |
| 017 | 008, 009 | 004, 008 |
| 018 | 001, 005 | 017 |
| 019 | 019 | 019 |
| 020 | 020 | 020 |
| 021 | 020 | 021 |
| 022 | All | 022 |

## Architecture Phase Input

- Product and system constraints to preserve: UC-017, UC-018; a vault opens before app-data migrations; consumers ask one service for a secret.
- Deferred to design: record shapes for labelled keys and "in use", the sharing interface, encryption and trust on a private network, how tests and `autobyteus-ts` scripts read a remote vault.
- To verify: ASM-002, ASM-003.
- Known risks: changing the one-key-per-provider rule touches every reader of provider keys.

## Readiness Check

### Content Ready For Approval

- Use cases complete: `Yes`
- Scope and non-goals clear: `Yes`
- Requirements testable and traceable: `Yes`
- Scenario basis and rejected scenarios recorded: `Yes`
- Product design integrated: `Yes`, `44d4652f`, 2026-12-20
- UI/UX approval recorded: `Yes`, the founder, 2026-12-20: "wonderful i tested pass. now you can continue your job"
- Assumptions and decisions visible: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
