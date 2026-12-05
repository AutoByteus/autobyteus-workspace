# Requirements Document — autobyteus-737

## Document Status

- **Status:** Approved (SR-001). The requirements were approved by the Solution Designer within the direction. The founder approved the design, its wording and the RELEASE.md wording (DEC-737-06) on 2026-12-05 with "yesss", his answer to the message that asked both questions.
- **Current solution revision ID:** SR-001
- **Package identifier:** `autobyteus-737-extension-names`
- **Request / ticket:** Task autobyteus-737, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- **Requested by:** `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), from the founder's words in the Solution Designer's conversation.
- **Requirements owner:** Solution Designer.
- **Date:** 2026-12-05.
- **Approved by and reference:** Solution Designer within the direction (user informed). Reference: the Solution Designer's message to the founder presenting the 737 design (2026-12-05).
- **Exact approved requirements baseline:** this document at SR-001.
- **Behavior-defining supplements:** none.

## Problem And Desired Outcome

- **Problem:** the words "private network" name three things: the role slot every network extension fills, the Tailscale extension itself (its name "Private Network"), and the Nodes card "Private network". The app also treats the Tailscale extension's id as if it were the network itself:
  - the Nodes card, the join notice and the blocked notice look the extension up by id `private-network`;
  - the network's label is hard-coded "Tailscale".

  A user cannot see that "Private Network" is Tailscale. A second network extension (autobyteus-736, plain WireGuard) could be neither told apart nor found.
- **Desired outcome:**
  - Each network extension is named after its network. The current one becomes **Tailscale**.
  - "Private network" means only the slot: the Nodes card, which names the network in use ("Private network — On Tailscale · …").
  - The app finds the network extension by its role, not by id. A second one then fits without new words or lookups.
- **Observable definition of success:**
  - Nowhere in the app, the extension or the docs is the Tailscale extension called "Private Network".
  - Every place that needs "the network extension" finds it by role.
  - Nothing installed breaks, and no stored data changes.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Current | Desired | Preserved | Evidence |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | User | The Extensions card reads "Private Network" (zh-CN "私有网络"), with a description naming Tailscale | Reads "Tailscale" (zh-CN "Tailscale") with a description that also says no Tailscale app is needed | Card states, Install/Update/On-Off/Remove; id `private-network` | investigation BEH-001 |
| BEH-002 | User | The This node line says "…Needs the Private Network extension…", "Set up Private Network", "Private Network is installed but turned off…", "Open Private Network" | Names the network extension by its own name: "Set up Tailscale", "Tailscale is installed but turned off…", "Open Tailscale"; the lead says a network extension is needed | Modes setup / notReady / found and their triggers; the link to Settings → Extensions | BEH-002 |
| BEH-003 | User | "On Tailscale · <account>." with "Tailscale" hard-coded | The same line, with the network's name taken from the extension that fills the slot | "Visible on my private network", Found, Asking to pair, Pair/Control | BEH-003 |
| BEH-004 | User | The extension's page is titled "Private Network" and says "Join/Leave … private network" | Titled "Tailscale"; its texts say "your Tailscale network" (Tailscale admin wording kept: tailnet, admin console) | All page behavior: sign-in, auth key, waiting, expired, machine list, Leave | BEH-004 |
| BEH-005 | System | The web finds the network extension by id; the server finds it by role | Both find it by role (`provides: private-network`) | One extension on per role per node (`EXTENSION_ROLE_TAKEN`) | BEH-005 |
| BEH-006 | System | Server messages say "Private Network is not set up on this node.", "The Private Network extension answered…", "…this node's Private Network is not on" | They name the slot ("No private network is set up on this node.", "The network extension answered…", "…this node's private network is not on") | Error codes (`PRIVATE_NETWORK_NOT_SET_UP`, `PRIVATE_NETWORK_BAD_ANSWER`), statuses, when each is raised | BEH-006 |
| BEH-007 | Contract | An installed package shows its own name; an update keeps the program (same version) and the membership | Unchanged; the renamed package arrives as an update | Joined nodes stay joined through the update | BEH-007 |
| BEH-008 | Operational | Docs, GLOSSARY and RELEASE.md say "Private Network extension" | They say "Tailscale extension (id `private-network`)"; GLOSSARY defines "private network" as the slot. RELEASE.md only with the founder's yes | — | BEH-008 |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Outcome | Constraint |
| --- | --- | --- | --- |
| Node owner | Understand which network an extension connects to | Sees "Tailscale" everywhere the extension is meant | Nothing installed breaks |
| Founder | One extension per network type, each named after its network | The structure takes a second network extension without renaming again | No release or catalog change without his word |
| Future extension (autobyteus-736) | Be found as the node's network | Found by role, labelled by its own name | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Owner sees and manages the Tailscale extension under its own name (Extensions page, its page) | SCN-001, SCN-004 |
| UC-002 | Owner sets up, opens or uses the node's private network from Nodes (This node line, Found, notices) | SCN-002, SCN-003 |
| UC-003 | The app finds the node's network extension by role | SCN-002, SCN-005 |
| UC-004 | A node with the extension installed updates the package and the app without losing its network | SCN-006 |
| UC-005 | Docs and the glossary use one word per meaning | — |

### Out Of Scope

- Changing the id `private-network`, the role name, the setting names (`PRIVATE_NETWORK_VISIBLE`) or any stored data (DEC-737-01).
- The program's name and repository (`AutoByteus/autobyteus-network`, "AutoByteus Network program") (FU-737-01).
- Phone Setup's "Tailscale" way (the computer's own Tailscale app) and its texts.
- A second network extension; provider-neutral wording of the Tailscale-specific advice texts in core (autobyteus-736).
- Releasing the package, the catalog or the app (the founder's word, at delivery).

### Non-Goals

- No new network behavior. Joining, pairing, visibility and admission are unchanged.

### Preserved Behavior Boundary

- The "Preserved" column of BEH-001…007.
- Error codes, extension states, the role rule (one on per node), the extension contract (`extension.json`, catalog, server part, page bridge: DESIGN.md rule 9, second exception).

### Prerequisites

None.

### Review Authority

As the template states: blocking findings cite a REQ/AC/BEH ID here; scope changes are Requirement Gaps for the founder.

## Requirements

| ID | Requirement | Behavior | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The extension with id `private-network` is named "Tailscale" in every locale. Its description says what it connects (your Tailscale account), that this computer needs no Tailscale app, that AutoByteus is never opened to the internet, and its install facts. | BEH-001 | Must | Founder: named after its network | N/A | Founder 2026-12-05; DEC-737-02 |
| REQ-002 | The extension's own page and status messages name Tailscale, never "Private Network"; "private network" does not appear on them as a name for the extension or its network. | BEH-004 | Must | One word, one meaning | N/A | DEC-737-02 |
| REQ-003 | The app (web and desktop) finds the node's network extension by its role `private-network`, never by an extension id. An extension without the role never acts as the network. | BEH-005 | Must | A second network extension must fit | N/A | DEC-737-03 |
| REQ-004 | Wherever the app names the network extension or the network (setup, off, open, the network line, the join notice, the Docker guide), it uses the name of the extension that fills the role. Where no network extension is offered, it says "a network extension". | BEH-002, BEH-003 | Must | No hard-coded "Tailscale" or "Private Network" in core | N/A | DEC-737-03 |
| REQ-005 | "Private network" names only the slot: the Nodes card title, "Visible on my private network", "Found on your private network", the row tag and the server's slot messages. | BEH-002, BEH-003, BEH-006 | Must | Founder's goal | N/A | Task GOAL |
| REQ-006 | The server's messages about the slot name the slot, not an extension ("No private network is set up on this node."). Codes and conditions are unchanged. | BEH-006 | Must | They reach the UI | N/A | DEC-737-03 |
| REQ-007 | Nothing installed breaks, in either order of updating. An installed, joined Tailscale extension stays installed, on and joined: through the app update; through the package update (which does not download the program again); with the old app and the new package; with the new app and the old package (which shows its own installed name until updated). No stored data changes. | BEH-007 | Must | Task constraint | Code: `index.mjs` install keeps the same program version and `state/`; validated in design | Task CONSTRAINTS |
| REQ-008 | Docs and GLOSSARY: "private network" is the slot; "Tailscale extension (id `private-network`)" is the extension; the program keeps its name. RELEASE.md's two sentences change only with the founder's own yes. | BEH-008 | Must | DESIGN.md: GLOSSARY is the authority for words | N/A | DEC-737-06 |
| REQ-009 | The renamed package and its catalog entry are prepared and checked (the catalog entry equals the package's `extension.json`; the catalog check passes) but not released. Releasing waits for the founder's word. | BEH-001, BEH-007 | Must | Task constraint | N/A | Task CONSTRAINTS |

## Acceptance Criteria

| ID | REQ | Trigger | Expected outcome | Alternate / failure | Verification intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | Settings → Extensions with the new package or catalog entry | The card reads "Tailscale" and the new description (en); zh-CN shows "Tailscale" and the translated description | — | Server unit (catalog entry read), web component test, the extensions repo's catalog check |
| AC-002 | REQ-003, REQ-004 | Nodes → This node; the network extension not installed / installed but off / starting | "Private network" line: the lead says a network extension is needed, naming it ("…: Tailscale"); "Set up Tailscale" / "Tailscale is installed but turned off on this node." + "Open Tailscale" / its own starting message | No network extension offered (catalog not loaded): the lead and action say "a network extension" / "Set up a private network" | Web component tests per mode |
| AC-003 | REQ-004 | Joined | "On Tailscale · <account>." with "Tailscale" from the extension's name | No account: "On Tailscale." | Web store/component test with a provider named otherwise (e.g. "Example Net") shows that name |
| AC-004 | REQ-003 | An extension with `provides: private-network` under another id (fixture) | It drives the This node line, the join-first notice and the blocked notice above its page; an extension without the role never does | — | Web tests with a fixture id ≠ `private-network`; a repository search shows no id literal `'private-network'` left in app code |
| AC-005 | REQ-002 | The extension's page and status in each state | Title "Tailscale"; texts name Tailscale; no "Private Network"; zh-CN equivalents | — | Extensions repo tests (status messages); a search of the page |
| AC-006 | REQ-006 | Role calls without a network extension; a malformed answer; a peer that needs the relay | "No private network is set up on this node." (`PRIVATE_NETWORK_NOT_SET_UP`); "The network extension answered …"; "…this node's private network is not on" | Codes unchanged | Server unit tests updated to the new texts |
| AC-007 | REQ-007 | A node with package 1.0.0 installed, on and joined (stand-in program); update to the renamed package | It stays installed, on, joined, as the same machine; the program is not downloaded again; the card shows "Tailscale". With the old package and the new app it still works and shows "Private Network" | — | The extensions repo's test against its scripted program (update keeps `state/` and the program); the server e2e with the stand-in program; old app + new package proven by the unchanged id and contract (search) |
| AC-008 | REQ-007 | Before and after the change | No stored file, key or setting is renamed; no migration exists | — | Diff review (no migration, no stored-name change) |
| AC-009 | REQ-005, REQ-008 | Read GLOSSARY, `docs/modules/extensions.md`, `private_network.md`, `autobyteus-web/docs/settings.md`, the extensions README | One meaning per word as REQ-008 says. RELEASE.md changed only if the founder said yes, else unchanged and recorded | — | Doc review; search for "Private Network" (capitalized, as the extension's name) returns only history (tickets) |
| AC-010 | REQ-009 | The extensions repo with the renamed package | `npm test` and the catalog check pass; catalog entry = package fields; nothing released | — | The repo's own tests; no tag, no release |

## Relevant Scenarios And Journeys

| ID | Kind | Actor | Goal | Trigger | Start | Steps | Outcome | Alternate | Validity | Evidence | REQ/AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Owner | Find the extension that connects nodes | Settings → Extensions | Catalog loaded | Reads the cards | Sees "Tailscale", knows what it does | Old installed package: its own name until updated | Supported Normal | Extensions UI | REQ-001; AC-001 |
| SCN-002 | User | Owner | Put the node on a private network | Nodes → This node | Not installed / off | Reads the line, clicks the action | Goes to Extensions, finds Tailscale | Catalog unavailable: generic wording | Supported Normal | `PrivateNetworkCard.vue` | REQ-003/004; AC-002, AC-004 |
| SCN-003 | User | Owner | See which network the node is on | Nodes, joined | Joined | Reads the line | "On Tailscale · account" | — | Supported Normal | store `:105` | REQ-004; AC-003 |
| SCN-004 | User | Owner | Join / leave Tailscale | The extension's page | Installed | Signs in, leaves | Texts name Tailscale | — | Supported Normal | `ui/index.html` | REQ-002; AC-005 |
| SCN-005 | System | Node | Resolve its network | Any role call | — | Finds the provider by role | Same as today for the Tailscale one | No provider: slot message | Supported Normal | `private-network-role.ts` | REQ-003/006; AC-004, AC-006 |
| SCN-006 | Operational | Owner | Update the extension / the app | "Update to 1.0.1" / app update | Joined | Updates | Still joined; new name | Either order | Supported Normal | `index.mjs:288-296`, extension contract | REQ-007; AC-007/008 |

## UI, Interaction, And Experience Requirements

- **Applicable:** yes, wording only, with no layout change. Product Design was not requested; the founder approves the wording with the design.
- **Normative wording:** the design spec's "Text Changes" table, once the founder approves it.
- **Product decisions for the user:** the wording, presented with the design.

## Quality And Non-Functional Requirements

| ID | REQ/AC | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-007; AC-007/008 | Compatibility | Installed nodes keep working; no stored-data change | AC-007/008 |
| QR-002 | REQ-001/002 | Accessibility | Changed texts keep their roles and labels (e.g. the setup link's text names the action) | Component tests |

## Data Continuity And Acceptable Loss

- **Persisted data affected:** no. The id, `state.json`, `installation.json`, the membership `state/` and the settings are unchanged.
- **Acceptable loss:** none.

## External Contracts And Dependencies

| Contract | Constraint |
| --- | --- |
| Extension contract v1 | Unchanged. The name and description are values; `provides` already exists. |
| Signed catalog | The new entry is prepared; signing and release wait for the founder's word. |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Validation |
| --- | --- | --- |
| ASM-001 | The founder's running nodes keep package 1.0.0 until someone updates them on his word | Constraint; nothing is released or updated by this ticket |

## Decisions

| ID | Question | Why it matters | Options / evidence | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-737-01 | Rename the id `private-network`? | Stored on every installed node | Keep; or rename with a sealed migration | DESIGN.md rule 10: an ID is a stored *value* and stays. After REQ-003, no app code depends on the id, so it is invisible to users. Renaming would cost a migration on every node, a catalog id change and a second package lineage, for no visible gain. **Keep.** | Solution Designer (the Task's default) | Decided |
| DEC-737-02 | The visible name and description | What users read | "Tailscale"; "Tailscale network"; "Tailscale (private network)" | The founder: "named for its network". Plain "Tailscale" fits next to "Voice Input". The description carries the rest: "Connect your AutoByteus nodes through your Tailscale account. This computer needs no Tailscale app: AutoByteus joins as a machine of its own. AutoByteus is never opened to the internet. Needs no administrator password; downloads about 30 MB on install." Inside the page, "your Tailscale network" rather than "tailnet", except where Tailscale's admin console uses its own words. | Solution Designer; shown to the founder with the design | Decided |
| DEC-737-03 | How the app finds the network extension | The structural half of the confusion | Keep the id lookups; or by role | By role: the server already does it (`enabledProvider`). The web needs the role on the extension item: an additive field in the node's own API, a clean cut by DESIGN.md rule 9. The network's display name comes from that extension's (localized) name. | Solution Designer | Decided |
| DEC-737-04 | Two "Tailscale"s: the extension and Phone Setup's Tailscale way (the computer's app) | Possible confusion | Rename one; or explain | They are both Tailscale, so the same name is true. The extension's description says it needs no Tailscale app, and GLOSSARY keeps "Not the computer's own Tailscale app". Phone Setup stays out of scope. | Solution Designer | Decided |
| DEC-737-05 | The Tailscale-specific advice texts in core (`possiblyBlocked`, `blockedAdvice`) | They are accurate only for Tailscale | Make them provider-neutral now; or in 736 | Today only Tailscale fills the role, and those notices come from its reachability check, so they are accurate. Where such advice belongs once a second network exists is 736's design. **Keep, and record as input for 736.** | Solution Designer | Decided |
| DEC-737-06 | RELEASE.md's two sentences naming "the Private Network extension" / "the app's Private Network card" | A project rule file: only the founder's own yes | Change as the design spec proposes; or leave | Without the change, RELEASE.md keeps the old name (wrong, but harmless for the procedure). Recommend the change, in its own commit. | Founder | Decided: yes, the exact wording in design-spec "Text Changes" (founder, 2026-12-05, "yesss") |
| DEC-737-07 | Package version | Update offer on nodes | 1.0.1 / 1.1.0 | Only texts change; the contract and the program are unchanged. **1.0.1.** | Solution Designer | Decided |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001 | SCN-001 |
| REQ-002 | UC-001 | BEH-004 | AC-005 | SCN-004 |
| REQ-003 | UC-003 | BEH-005 | AC-002, AC-004 | SCN-002, SCN-005 |
| REQ-004 | UC-002 | BEH-002, BEH-003 | AC-002, AC-003 | SCN-002, SCN-003 |
| REQ-005 | UC-002, UC-005 | BEH-002/003/006 | AC-009 | — |
| REQ-006 | UC-003 | BEH-006 | AC-006 | SCN-005 |
| REQ-007 | UC-004 | BEH-007 | AC-007, AC-008 | SCN-006 |
| REQ-008 | UC-005 | BEH-008 | AC-009 | — |
| REQ-009 | UC-001, UC-004 | BEH-001, BEH-007 | AC-010 | SCN-001, SCN-006 |

## Architecture Phase Input

- **Scenarios:** SCN-001…006.
- **Constraints:**
  - the extension contract is frozen (DESIGN.md rule 9, second exception);
  - the node API is a clean cut;
  - no stored-name change (rule 10);
  - two repositories, and the second one's release waits for the founder.
- **Deferred to design:**
  - the exact texts (en, zh-CN);
  - the shape of the role field;
  - where the web's "network extension" lookup lives.

## Readiness Check

### Content Ready For Approval

- Current behavior evidence-backed: Yes.
- Desired/preserved explicit: Yes.
- Scope/non-goals: Yes.
- Testable and traceable: Yes.
- Scenarios: Yes.
- Product design: N/A.
- UI approval basis: the wording goes with the design to the founder.
- Decisions visible: Yes.
- Content ready: Yes.

### Approved Basis Ready For Design

- Approval recorded: Yes (within the direction; DEC-737-06 the founder's yes, 2026-12-05).
- Approved package ready for design: Yes.
