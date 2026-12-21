# Design Review Report: Key Vault (autobyteus-779, part 2)

**Decision: Pass (9.9 / 10, two Lows).** Round 8 reviews SR-036, the answer to code review CRR-007 (CR-007, API-F03). After every committed save of an MCP server, `McpConfigService` closes the MCP gateway's cached instance of it, and the gateway's next call starts the server with the new value. It is one owner at the one save, with no new folder pair. One Low (AR-015): C12 says "a run that is running keeps the instance it has", but that holds only for native runs. Runs that reach their MCP servers through the gateway share its one instance and take the new value at their next call. AR-014 (Low, round 7) is carried with the implementation.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md`
- Upstream Investigation Notes: `investigation-notes.md` (F-1 to F-43)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `data-contract.md` (C1 to C13), `handoff-sr032-design.md` (SR-032 `2f7c12a419`, SR-033 `e27e72af44`, SR-034 `f721b9bb5d`, SR-035 `6a38f536dd` and `d283521631`, SR-036 `73b7a9d293`), `code-review-report.md` (CRR-007), `implementation-handoff.md` (IR-003), `evidence/IMP-24-start-gap.log`, `code-review-report.md` (CRR-003), `follow-ups.md`, `probes/codex-resume-in-running-process-probe.mjs`, `probes/codex-pass-per-conversation-probe.mjs`, `probes/shared-vault-client.mjs`, `probes/antigravity-api-key-probe.mjs`, the Product Team's `ui-ux-spec.md` and `ui-copy.md` (revision 20)
- Not read: `product-design-request.md`, `product-design-review-1.md`, the visual references, the other probes' source (their results are taken from the notes)
- Relevant Solution Revision IDs: `SR-036` (after CRR-007; earlier deltas SR-032 to SR-035)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-008`
- Current Review Round: `8`
- Trigger: SR-036 for code review CRR-007 (CR-007, Design Impact; API-F03, reproduction API-03f)
- Prior Review Round Reviewed: round 7, `ARCH-REV-007` (Pass, 9.95)
- Latest Authoritative Round: 8
- Current-State Evidence Basis: branch `codex/autobyteus-779-vault-provider-discussion` at `73b7a9d293`. The product is implemented (source unchanged since `306d6d04e7`); for SR-032 to SR-036 I read the implemented code paths. No build and no test suite was run

| Check | Round | What was run | Result |
| --- | --- | --- | --- |
| X-1 | 1 | `scripts/module-cycles/check.mjs` on a throwaway clone with the imports SR-027 planned | exit 1, 9 new reciprocal folder pairs (base: exit 0, none) |
| X-2 | 1 | A made-up key against four providers' model lists | Gemini and xAI 400, Anthropic and OpenAI 401; the designer's F-41 confirms it on the model-call addresses |
| X-3 | 1 | The built native client with a key lookup that fails once and then works | the second call fails again; the resolver is asked once |
| X-4 | 2 | The cycle check with SR-028's planned imports, `autobyteus-ts` included | no new pair from `autobyteus-server-ts/src/key-vault/`. Exit 1 for `autobyteus-ts`: `secrets <-> secrets/shared-vault` at depth 2 and 3. With the same files directly in `secrets/`: exit 0 |
| X-5 | 2 | Codex 0.179.0, one app-server that keeps running, a local stand-in for the provider: `thread/resume` of a conversation it still has loaded | a new pass is **ignored**, the call carries the old one. Another provider name is **not refused**: the answer names the old provider and the call uses it. After `thread/unsubscribe` the new pass is used and another name is refused (`modelProviderNotConfigured`). `thread/unsubscribe` of a conversation that is not loaded answers `notLoaded` |
| X-6 | 3 | The designer's probe C-2, run again | the same result as in F-43: after the unsubscribe the same key gets its new pass; another key and sign-in to key are refused; key to sign-in is not refused, and the answer names the key's provider; the neighbour conversation works on |
| X-7 | 3 | The same stand-in, a conversation stopped **during a turn**, then unsubscribed and resumed with a new pass | interrupted first: the new pass is used. Not interrupted: the turn stays active and the old pass stays. Today's release interrupts and waits for the turn's end (`codex-thread-release-scope.ts`), so the design's path is the first one |
| X-8 | 3 | The cycle check with SR-029's planned imports of both packages, on `b2d014b1be` | exit 0, no new pair |
| X-9 | 4 | Read every place where an application reads a run's error, in the implemented code | three places. (1) the live stream: `application-agent-stream-event-projector.ts:43-46,67`, named by SR-032. (2) the conversation that an application reads back: `application-agent-conversation-mapper.ts:128-129` copies the stored `turn_failure` message, which is now `keyProblemText`. (3) the run's failure: `team-run-service.ts:374-375` passes every member `ERROR`'s message, and `agent-run-service.ts:295` (through `agent-run-canonical-failure-observer.ts`) the terminal `ERROR`'s message, to the binding's `lastErrorMessage` and the `RUN_FAILED` event (`application-run-observer-service.ts:294-301`; SDK field `lastErrorMessage`). For a missing key that `ERROR` message is already `keyProblemText` (`secret-management-provider-api-key-resolver.ts:45`), and an `ERROR` carries no `key_problem` |
| X-10 | 5 | Read how a native key error travels to a team's `RUN_FAILED` | `llm-phase.ts:396-414`: a missing or refused key gives an `ERROR` with `error_effect: "diagnostic"`; its message is `keyProblemText` for a missing key, the provider's text for a refused one. The turn fails later, on the error answer (`agent-turn-failures.ts`, `observeErrorAnswer`), so this `ERROR` is not "the `ERROR` that fails a turn". `team-run-service.ts:374-375` takes **every** member `ERROR`, diagnostics included, as the team's failure message. The team form of an `ERROR` is rebuilt field by field (`collaboration-agent-presentation-adapter.ts:398`, `team-agent-event.ts` `TeamAgentErrorDetails`) and has no `key_problem` |
| X-11 | 6 | Read the hops SR-034 names | the transformer sees every event of the run and already asks `keyProblemOf(runId)`. The team copy (`TeamAgentErrorDetails`, adapter case `ERROR`) and the strict `errorCommon` schema are the places that would drop the field; all three are named. The presentation projector that builds the `ERROR` payload is already listed in the live row from AR-003 |
| X-12 | 7 | Read the three IMP-24 paths and the places the implementer flagged | (1) a member's first input: `configured-agent-execution-support.ts` `describeActivationFailure` keeps only `message` and `code`, and the refusal comes back as a result; SR-035 adds `keyProblem` there and on the card. (2) `RUN_NOT_RESTORED`: `application-run-binding-continuation-service.ts:162` copies `error.message`; the rule applies there. (3) The rejected input is made in `application-platform/execution/application-execution-scope.ts:283-287` (`mapInputDisposition`), from `{ accepted, message }`. SR-035's rows name the host service but not this file (AR-014) |
| X-13 | 8 | Read the MCP instance cache, the gateway and the save | `McpServerInstanceManager.getServerInstance` keeps one instance per scope and server, and a new instance resolves its secret when it starts. Detach-then-close therefore gives the next call a new instance with the new value; a call holding the old instance fails, as SR-036 accepts. `mcp-gateway/` imports only `node-access` and `persistence`, so `mcp-server-management -> mcp-gateway/mcp-gateway-scope.ts` makes no reciprocal pair. The gateway's scope `mcp-gateway/default` is one instance shared by every run that uses the gateway |

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: yes; keys travel between computers, the gate gets an exception, every node migrates, four runtime launches change
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: labelled keys with one in use; a node may take them from another node; a run keeps its key; four runtimes can use a key; one page for all secrets
- Relevant existing behavior and evidence confirmed: one entry per provider, the proxy with passes, `routeFor` as the one route decision, the gate's order, session renewal, the failed-turn record
- Scope guardrail confirmed: yes, all four parts
- Approved change, preserved behavior, and outside scope understood: yes (UC-017 and UC-018 unchanged)
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code, opened at their lines: hold

| UC ID | UC Status | Alignment | Evidence | Spines / path | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | none |
| UC-002, 004 | New, Changed | Pass | Pass | Pass | Confirmed | none |
| UC-003 | New | Pass | Pass | Pass | Confirmed | none |
| UC-005, 006, 007, 010 | New | Pass | Pass | Pass | Confirmed | none |
| UC-008, 009 | New | Pass | Pass | Pass | Confirmed | none |
| UC-013 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-014, 015 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-016 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-017, 018 | Passing | Pass | Pass | Pass | Confirmed | none |
| UC-019, 020 | Changed | Pass | Pass | Pass | Confirmed | none |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose clear | Linked | Internally complete | Consistent | Status clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Pass | Pass | Pass | none |
| `ui-ux-spec.md`, `ui-copy.md` | Pass | Pass | Pass | Pass | Pass | none |
| `probes/` | Pass | Pass | Pass | Pass | Pass | none; C-2 covers the running app-server |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | four triggers named, each seen in the code | none |
| Root cause explicit | Pass | three services save one key; four places decide direct or relay | none |
| Refactor decision explicit | Pass | limited to those four | none |
| Decision supported | Pass | overlap check and file mapping follow it | none |

## Data Contract Verdict

| Record / Message | Fields | Identity, lifecycle | Walked | Checked | Layers follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C1 index | Pass | Pass | Pass | Pass (V-1, V-3) | Pass | Pass |
| C2 connection | Pass | Pass | Pass | Pass | Pass | Pass |
| C3 sharing | Pass | Pass | Pass | Pass | Pass | Pass |
| C4 list and read | Pass | Pass | Pass | Pass | Pass | Pass: one read answer holds the whole key |
| C6 held values, transport | Pass | Pass | Pass | Pass (H-1, H-2) | Pass | Pass: 5 s, then 30 s |
| C8 tests | Pass | Pass | Pass | Pass | Pass | Pass |
| C9 to C10, C12 | Pass | Pass | Pass | Pass | Pass | Pass (C-1, C-2) |
| C11 key problem | Pass | Pass | Pass | Pass (F-41) | Pass | Pass |
| C13 page answers | Pass | Pass | Pass | N/A | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Approved Decision | Evidence | Proportionate | Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `vault.keyrings` and three settings | Migration Required | Pass | Pass | Pass | Pass | Additive; values untouched; a failed run leaves a named error and is tried again. A tolerant reader would be a permanent second path, so its rejection holds. The Claude setting moves first, so a failed index step cannot lose it |

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade / owner | Naming | One owner per node | Off-spine | Attached At | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 to DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-008 to DS-010 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| BL-1 to BL-3 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry point | Internals stay internal | Bypass controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `SecretManagementService` | Pass | Pass | Pass | Pass | refuses keyring saves by a consumer |
| `RunKeys` | Pass | Pass | Pass | Pass | one way to a run's key |
| `KeyVault` | Pass | Pass | Pass | Pass | one owner for both roles of a node |
| `SharedVaultClient` / `VaultSharing` | Pass | Pass | Pass | Pass | one speaks, one answers |
| `NodeAccessGate` | Pass | Pass | Pass | Pass | see "The five points" |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Proxy and passes for the four runtimes | Pass | Pass | N/A | Pass | `routeFor` stays the one decision |
| Session renewal for a changed Codex account | Pass | Pass | N/A | Pass | autobyteus-599 covers it; it starts on Codex's refusal or on a wrong provider in the answer |
| Hashed, revocable credential | Pass | Pass | N/A | Pass | one more verifier and revocation source |
| `node-https`, `RunKeys`, shared-vault client | Pass | Pass | Pass | Pass | nothing in the code does these |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Which key is in use | `OwnKeyrings`, `NodeKeyrings`, `RunKeys` | Separate | Pass | three facts: the vault's, the node's, the run's |
| Held values | `SharedVaultClient`, `RunKeys` | Separate | Pass | different ends: refusal or 24 h against the run's end |
| Saving a provider key | three services | One owner | Pass | none |
| Direct or proxy | `routeFor` and three others | One owner | Pass | none |
| Vault health | `VaultEntries`, client | Separate | Pass | none |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs` at `160544bea6`, type-only imports included; no new pair against its base. Planned imports simulated in X-8.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Added? | Evidence | Cause and move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | X-8 | – | Pass |
| A back edge against a spine | No | `key-vault/` is imported only by its routes and the compositions | – | Pass |
| A lower module depending on a feature | No | X-8 | – | Pass |
| A boundary bypass | No | – | – | Pass |
| A hidden dependency | No | two existing process-wide bindings, set before listening, loud when missing | – | Pass |
| An unused or missing edge | No | the proxy route's Qwen change is gone | – | Pass |

Each claim about imports: `Pass` (X-8). The check's review notes list `key-vault` as a new member of the existing large group; they need a recorded disposition at delivery and do not change the exit status.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `resolveForUse`, `resolveKey`, `describeKey` | Pass | Pass | Pass | Low | Pass |
| `RunKeys` | Pass | Pass | Pass | Low | Pass |
| `NodeKeyrings`, `VaultSharing` | Pass | Pass | Pass | Low | Pass |
| `PUT …/in-use` | Pass | Pass | Pass | Medium | Pass: one meaning for the page, two stores; C13 says so |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `secret-management`, `key-vault` | Pass | Pass | Pass | Pass | the page's owners are above the owners they use |
| the shared-vault client in `ts/secrets` | Pass | Pass | Pass | Pass | both test kinds need it |
| `node-https` | Pass | Pass | Pass | Pass | |
| `credential-proxy`, gate, migrations, web | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| messages of C4, `ResolvedKey`, access key form | Pass | Pass | Pass | Pass | |
| `KeyProblem` | Pass | Pass | Pass | Pass | the wire form has its named package |

## Shared Structure Tightness Verdict

| Structure | Meaning | Redundancy | Overlap | Core / variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Index, `ResolvedKey`, `KeyProblem` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers of a changed structure listed with a decision for each: `Pass` (table "Where `key_problem` Travels").
Each domain word keeps one meaning: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| new files of `secret-management`, `node-https`, `ts/secrets` | Pass | Pass | Pass | Pass | one owner each |
| `key-vault.ts`, `other-secrets.ts` | Pass | Pass | Pass | Pass | one responsibility each |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `secret-management/{entries,keyrings,sharing}`, `run-keys.ts` | Pass | Pass | Low | Pass | |
| `autobyteus-server-ts/src/key-vault/` | Pass | Pass | Low | Pass | X-8 |
| `ts/secrets/` (five more files) | Pass | Pass | Low | Pass | X-8; the reason for no own folder is written down |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| test vault folder and commands | Pass | Pass | Pass | Pass | its protections have an owner (C8) |
| three settings, GraphQL saves, `whenRelayed`, `RELAYED_RUNTIME_KINDS`, Codex process part | Pass | Pass | Pass | Pass | about 30 test files set the old Claude setting |

## Legacy / Backward-Compatibility Verdict

| Area | Retention | Clean cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| whole change | No | Pass | Pass | each rejected candidate has its reason |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Step 1, Keys | Pass | Pass | Pass | Pass: the opener builds the index in memory |
| Step 2, Sharing | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Avoided shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Codex, Antigravity, client request, gate | Yes | Pass | Pass | Pass | |

## The Five Points Of The Handoff

| Point | Verdict | Reason |
| --- | --- | --- |
| 1. Gate exception for `/rest/vault/shared` | Sound | It needs the node's own TLS socket **and** that route. Credential and permission are still checked, and without sharing there is no certificate, so no TLS. The Host rule stays in front |
| 2. Three holders around one key | Sound | Each ends for a different reason; see the overlap verdict |
| 3. Another key gives a fresh Codex session | Sound | C-2 and X-6: unsubscribe, then the refusal or the provider in the answer decides, before any turn |
| 4. Migration and its failure | Sound | additive, restart-safe, a named error instead of a second reader |
| 5. Proxy in the standalone host | Sound | The code asks for `runPasses` with a provider access (`process-run-supervisor-input.ts:127`), and the plan gives both |

## Design Walk Verdict

`Pass`. Walked in this round with the code: a Codex run stopped, or ended after a refused key, and continued while another run keeps the app-server, with the same key, another key, the sign-in, and from the sign-in to a key; stopped during a turn (X-7); new tools during a run (`reopenThread` keeps the provider). The other walks are carried from rounds 1 and 2.

Checked for Codex's "ends its runtime" after a refused key: `CodexAgentRunBackend.isActive()` compares the manager's thread with its own, so releasing the thread makes the run inactive, and Continue restores it through `ensureReady`. That part of AR-001's resolution works.

## Material Premise Validation

### `MP-5` — a Codex conversation is continued while its app-server keeps running

- Related contract: REQ-003 ("also when a stopped conversation is continued"), REQ-015, DEC-039, DEC-040
- Use cases: UC-003, UC-014
- Initiating basis kind: `User`
- Trigger and support evidence: the owner stops a run and continues it, or clicks Continue after a refused key. Codex runs of one folder share one app-server (`codex-app-server-client-manager.ts:21`, one lease per run), and members of a team normally work in one folder
- Forward path: run ends → `releasePreparation` gives back its lease and sends Codex nothing → its pass is revoked (`agent-run-resource-manager.ts:137`) → another run's lease keeps the app-server → Continue → new pass → `thread/resume` → Codex keeps the loaded conversation with the old provider and the old pass
- Consequence: the proxy answers `RUN_PASS_INVALID` to every call of the continued run
- Reachability: `Reachable`
- Response: AR-010, resolved by SR-029

Premises of round 1, all `Reachable` and now answered by SR-028: `MP-1` the owner fixes a key and clicks Continue on a live run (AR-001); `MP-2` the provider refuses the key in use (AR-002); `MP-3` the sharing computer sleeps (AR-007); `MP-4` the Qwen key and address change on the sharing node while another node holds an older list (AR-006).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`: ready for implementation.

## Findings

AR-001 to AR-013 are resolved. AR-014 (Low, round 7) is with the implementation.

### AR-015 — "A running run keeps its instance" holds only for native runs

- Severity and category: `Low`, 2 Data Contract (wording of C12; nothing built changes)
- Classification: `Design Impact`
- Problem: C12 says a run that is running keeps the MCP instance it has, and a run started after the save gets the new value. Runs that reach their MCP servers through the gateway (the other runtimes) share its one instance. SR-036 closes that instance, so those runs take the new value at their next call, and a call in progress at that moment fails. The mechanism is right and meets AC-019's "next use". Only the sentence is wider than the design. The test line is already precise ("a running in-process run keeps its instance")
- Evidence: X-13; data-contract C12, design-spec DS-008
- Required update: none before implementation. Say in C12 that runs using the gateway take the new value at their next call, and test it that way in API/E2E

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 (carried from ARCH-REV-001) | – |
| 2 | Data Contract And Persisted Data | 9.5 | AR-015 (Low) |
| 3 | Data-Flow Spines | 10 (carried from ARCH-REV-002) | – |
| 4 | Boundary Encapsulation | 10 (carried from ARCH-REV-001) | – |
| 5 | Ownership Overlap And Reuse | 10 (carried from ARCH-REV-001) | – |
| 6 | Dependency Graph | 10 | – |
| 7 | Interface Boundaries | 10 (carried from ARCH-REV-002) | – |
| 8 | Shared Structures | 10 | – (rechecked in round 7) |
| 9 | Owner-To-File Mapping | 9.5 | AR-014 (Low) |
| 10 | Removal And Legacy | 10 (carried from ARCH-REV-001) | – |
| 11 | Design Walk | 10 | – |

## Classification

None (pass).

## Recommended Recipient

`/implementation_engineer`; an informational notice to `/solution_designer`

## Residual Risks

- The error carrier works only while every wrapper keeps `cause`. A wrapper that copies `error.message` into a new error without `cause` would pass the owner's text on and hide the problem. Two wrappers on these paths do that today: `ApplicationAgentTargetError("RUN_NOT_RESTORED", error.message)` and `describeActivationFailure`. SR-035 names both, and the test line covers both. `AggregateError` keeps its errors in `errors`, not in `cause`.

- While a run has a key problem, any `ERROR` of that run gets the key text, also one with another cause. A key problem lasts only until the next good model call, and during it the run can make none, so this is the right text in practice. The provider's own text stays in the node's log.

- The provider's own text now goes to the node's log. Some providers repeat a masked part of the key in it ("Incorrect API key provided: sk-…1234"). Today the same text is shown and stored in the run's record, so the log is no wider. Implementation can write only status and code if it wants less.

- `BaseLLM` has no resolver today; each provider class holds its own. How the base class reaches `noteRefused` is left to the implementation, which is fine as long as it is one way for all providers.
- The way back to the sign-in was tried with a made-up API key login of Codex's own provider, not with a ChatGPT account.
- `thread/unsubscribe` changes nothing while a turn is still active (X-7). The release must keep interrupting the turn and waiting for its end before the run can be continued, as today.
- A provider that had no key at the migration and gets one from an older build stays invisible after the next update. C7 now records it.
- Open by the design's own list: Antigravity with a tool call, a Docker node's published port, the certificate on Windows.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.9/10`; below 10: 2 (AR-015, Low), 9 (AR-014, Low)
- Notes: implementation adds `closeServerInstance` and `mcp-gateway-scope.ts` and calls it after each committed `saveDraft`; API-03f is the reproduction. The release hold and "no release without the founder's word" stay
