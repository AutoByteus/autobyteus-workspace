# Design Review Report

Provider organizations in the Key Vault (part A of autobyteus-937), Task autobyteus-1097.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved by the founder, 2027-01-02; part A)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`, with `data-contract.md`
- Supplemental Task Artifacts Reviewed: `data-contract.md`, the migration prototype test, `follow-ups.md`, the Product Team's `ui-ux-spec.md` and `ui-copy.md` (design commit `f510d2c0`)
- Relevant Solution Revision IDs: SR-016 to SR-019
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3, limited to SR-019
- Trigger: SR-019, the answer to IMP-F-001 of the implementation engineer (AC-114, a record that can't be read)
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, Pass)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: worktree commit `e1a1b05296` (full diff to `efce8d605c` read; documents and a probe, no app code), base `origin/personal` `6db0e7a26c` (no newer commits when checked)

Path prefixes: `S/` = `autobyteus-server-ts/src/`, `T/` = `autobyteus-ts/src/`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: conversion of the vault's record and of two usage tables, the contract between nodes, key resolution for every paid call
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: a keyring holds organizations, each with a lasting ID, a label and at most one key. Removing or exchanging a key leaves the organization, its usage and "in use" alone.
- Relevant existing behavior and evidence confirmed: A-01 to A-06 and A-08 opened in the code; all hold.
- Scope guardrail confirmed: part A only. Budgets are out. Running runs, sharing, connecting, Gemini's modes and the search services are preserved.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none. AC-114 now says which case it means: a healthy vault. Damaged storage is preserved behavior (DEC-114). The Solution Designer decided this within the direction and tells the founder. I agree that it needs no new approval: no protection or function of today is lost.
- Use cases missing from the design: none. The Gemini path of UC-028 and the refused read of UC-029 are walked since SR-018.
- Statements about existing code, opened at their cited lines: they hold. I also checked the new claim that nothing else refuses before the key's owner is asked: web search, DeepSeek Harness and the relays ask the owner. One more reader exists, `application-provider-credential-readiness-adapter.ts:172`, but it only answers the start of a standalone application host, which never gives an application the label (`T/secrets/key-problem.ts`, `keyProblemTextForApplication`). REQ-112 is not touched.

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-022, 033 | New, passing through | Pass | Pass | Pass | Confirmed | None |
| UC-023 to 027 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-028 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-029 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-030 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-031, 032 | Changed, passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Pass | Pass | Pass | None |
| Migration prototype test | Pass | Pass | Pass | Pass | Pass | None |
| Product page specification and word list | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | "Task Design Health Assessment" | None |
| Root cause explicit and backed | Pass | `StoredKey` carries payer and secret in one record | None |
| Refactor decision explicit | Pass | Needed now | None |
| Decision supported by the design | Pass | Record, port, frozen label migration | None |

## Data Contract Verdict

| Record / Message | Fields | Identity, Lifecycle | Flows With Examples | Checked Against Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `vault.provider-organizations` | Pass | Pass | Pass | Pass | Pass | Pass |
| `vault.connection` with `organizationChoices` | Pass | Pass | Pass | Pass | Pass | Pass |
| Shared list and read messages | Pass | Pass | Pass | Pass | Pass | Pass |
| `provider_organization_id` in two usage tables | Pass | Pass | Pass | Pass | Pass | Pass |

`key: null` is a state of the organization, and address and serving config go with the key. That removes the cause of the problem instead of adding a flag.

## Persisted-Data Transition Verdict

| Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety Complete? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Vault records | Migration; the originals are the backup | Pass | Pass | Pass | Pass | One transaction, read back, no secret read, safe to run again. All eleven earlier migrations are classified in a file, and a test compares it with the registry. I checked the eleven IDs against `released-migration-order.json`. Content in a wrong form (V9, C5) fails the migration alone; an entry that can't be decrypted (V10, C6) closes the vault in its owner, as today |
| Two usage tables | Add a column and fill it | Pass | Pass | Pass | Pass | I ran the real Prisma migrations plus the planned two statements on 300 invented rows per table: no other value changed and no payer differed |
| December label migration | Frozen with its own copy | Pass | Pass | Pass | Pass | Needed: today it writes through the live `OwnKeyrings.labelSavedKeys`, and a failed second step runs again |

Order confirmed: Prisma migrations, vault opens, app-data migrations. While the prerequisite has failed, the new migration waits. A start with no converted record answers `KEY_INDEX_MISSING` and leaves the MCP secrets working, because `open()` reads the own record first.

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner, Call Order | Off-Spine | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-1 conversion | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-2 change | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-3 key for a call | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass; the Gemini way and the refused read have their own narratives |
| DS-4 held values | Return-event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-5 usage | Return-event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `OwnKeyrings` | Pass | Pass | Pass | Pass | Only reader and writer of the new record |
| `NodeKeyrings` | Pass | Pass | Pass | Pass | `selected()` answers `resolve` and `describe` |
| `VaultRecords` port | Pass | Pass | Pass | Pass | Refuses an ID that doesn't begin with `vault.`, so the migration can't read a secret |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Transaction, missing-record state, reason for a missing key | Pass | Pass | N/A | Pass | All reused |
| Port for vault records | Pass | Pass | Pass | Pass | Replaces a port that depended on live code |
| Frozen released form | Pass | Pass | Pass | Pass | Guideline, sealed area |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Why there is no key | `NodeKeyrings.resolve`, `.describe` | One owner | Pass | None |
| The same before a Gemini call | `GeminiConfigurationService.toRuntimeSelection`, `NodeKeyrings` | One owner: `NodeKeyrings` | Pass | None. The service keeps only the choice of the way |
| The same on a connected node | `SharedVaultClient.selected` | Separate | Pass | None. It also weighs reachability and held values, and now answers after a refused read too |
| Which organization gets in use | add, enter, import | One owner | Pass | None |
| Form of the released record | Label migration, new migration | One frozen copy | Pass | None |

## Dependency Graph Verdict

Module graph of the current code: TypeScript's `preProcessFile` over all 2,309 files of `S/`, type-only imports included, commit `6651095148`, modules = top folders (carried from ARCH-REV-001: the base and the source did not change). 61 module pairs import each other. Three touch the area: `agent-collaboration <-> token-usage`, `agent-execution <-> token-usage`, `config <-> secret-management`. The design adds no edge to any of them, and SR-018 adds none at all.

The planned graph is explicit: `Pass`

| Common Dependency Break | Added Or Extended? | Evidence | Cause | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | `app-data-migrations -> secret-management` exists (registry only); the reverse has no import. `key-vault`, `token-usage` and `llm-management` import `secret-management`; it imports none of them | - | Pass |
| An edge pointing back against a spine | No | Migrations import only `M/domain`, `M/frozen` and node | - | Pass |
| A lower module depending on a higher one | No | `autobyteus-ts` keeps the messages and imports no server code | - | Pass |
| A boundary bypass | No | Only `OwnKeyrings` touches the record | - | Pass |
| A hidden dependency | No | Collaborators passed as today | - | Pass |
| An unused or missing edge | No | - | - | Pass |

Claims about imports: `Pass` (the boundary test lets the registry, and not a migration, import application code).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `POST`, `PATCH`, `DELETE .../organizations[/:id]` | Pass | Pass | Pass | Low | Pass |
| `DELETE .../organizations/:id/key` | Pass | Pass | Pass | Low | Pass |
| `PUT .../in-use`, `POST /vault/shared/read` | Pass | Pass | Pass | Low | Pass |
| `VaultRecords {has, read, write}` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. The port keeps a sealed area apart from live code and holds a rule.

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership | Reuse / Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Keyrings, sharing, routes, usage, migrations | Pass | Pass | Pass | Pass | Each stays where it is |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The rule for "in use" | Pass | Pass | Pass | Pass | One function in `keyring-index.ts` |
| Released form | Pass | Pass | Pass | Pass | `M/frozen/released-labelled-keys.ts` |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundancy Removed | Overlap Controlled | Composition | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `StoredOrganization` with `key` | Pass | Pass | Pass | Pass | Pass | Payer and secret apart |
| `OrganizationSummary` | Pass | Pass | Pass | N/A | Pass | One form for page and sharing |

Derived consumers listed with a decision: `Pass`. My own search found the same readers of the summary.

Domain words: `Pass`. "Organization" is used for the payer and "key" for the secret; GLOSSARY.md is in the file mapping.

## File Responsibility Mapping Verdict

| File | Singular | Right Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Keyring, sharing, usage and page files | Pass | Pass | Pass | Pass | Names follow the model |
| `gemini-configuration-service.ts` | Pass | Pass | N/A | Pass | Decides the chosen way only |
| New migration, its predecessors file, port, frozen form | Pass | Pass | Pass | Pass | As `application-memory-folders` |

## Subsystem / Folder / File Placement Verdict

| Path | Placement | Folder | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `M/domain`, `M/frozen`, `M/migrations/provider-organizations` | Pass | Pass | Low | Pass | As the guideline says |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `labelSavedKeys`, `firstKeyringIndex`, `SavedKeyFacts` | Pass | Pass | Pass | Pass | Only the December migration used them |
| `KeyringIndexWriter`, old routes, old texts | Pass | Pass | Pass | Pass | |
| Originals of the conversion | Pass | N/A | Pass | Pass | FU-001 |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists? | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Records, routes, messages between nodes | No | Pass | Pass | The unread originals are the approved backup |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1 to 6; 1 to 3 in one commit series | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present | Bad Shape Explained | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The record before and after | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`. I walked each use case through the code. The two that failed in round 1:

- **UC-028 with Gemini:** AI Studio chosen, key removed -> `aiStudio` -> `resolveGeminiKey` -> `RunKeys` -> `NodeKeyrings` -> `KEY_REMOVED` with the label. Text, image, audio and video use the same function, so one change covers them. `unconfigured` is left for no chosen mode and for a project without its two fields.
- **UC-029, key removed just after the last list:** 404 -> list read again -> `selected()`. Still listed without a key: with the label. Gone: without. Sharing node out of reach by then: `VAULT_NOT_REACHABLE`, which is right.

Walked in round 3 (UC-022, a record that can't be read):

- **Content not in its form:** `VaultEntries.read` succeeds -> the frozen reader refuses -> `FAILED`, nothing written, health `READY` -> MCP and application secrets work -> own list answers `KEY_INDEX_MISSING`. The next start tries again.
- **Entry can't be decrypted:** `VaultEntries.read` marks the vault `CORRUPT` and throws before any parser runs (`S/secret-management/entries/vault-entries.ts:35-44`) -> `FAILED`, nothing written. The server starts with a vault that isn't `READY`, as it already can; the page says that it can't be read.
- I ran the engineer's probe again: same result for both records and both kinds of damage.

## Material Premise Validation

### P-1 — The key of the chosen Gemini organization is gone and a Gemini run asks for it

- Related approved requirement: REQ-112; page specification K-10 ("Gemini's two ways … work by the same rules")
- Relevant use case(s): UC-023, UC-028
- Initiating basis kind: `User`
- Trigger: API keys, Gemini, "Remove key" of the organization in use; then a new run with a Gemini model
- Support evidence: the action is new in this ticket (REQ-108) and offered in Gemini's rows
- Forward path: `createAvailableLlm` -> `GeminiLLM` client (`T/llm/api/gemini-llm.ts:132-134`) -> `runtimeResolver()` -> `GeminiConfigurationService.toRuntimeSelection` -> status `MISSING` -> `{ kind: 'unconfigured' }` -> `resolveGeminiKey` throws `GEMINI_RUNTIME_UNCONFIGURED` (`T/utils/gemini-helper.ts:37`)
- Lifecycle preconditions and consequence: `GEMINI_SETUP_MODE` is still set. `RunKeys.keyFor` is never called, so the run has no key problem and the card gets the bare code
- Reachability: `Reachable`
- Review consequence: AR-001, resolved in SR-018

### P-2 — The key is removed on the sharing node within 60 s of the connected node's last list

- Related approved requirement: REQ-112, AC-120
- Relevant use case(s): UC-029
- Initiating basis kind: `User`
- Trigger: the owner looks at the connected node's API keys page (this lists), removes the key on the sharing node, and starts a run on the connected node
- Support evidence: this is AC-120 done without a pause
- Forward path: `resolve` -> `describe` uses the fresh list, which still shows the key -> no value held -> read -> 404 -> `T/secrets/shared-vault-client.ts:183-186`
- Lifecycle preconditions and consequence: no value of this key is held yet. The refusal has `label: null`
- Reachability: `Reachable`
- Review consequence: AR-002, resolved in SR-018

### P-3 — The December migration's cleanup fails at every start and so blocks the conversion

- Related approved requirement: REQ-109, AC-114
- Relevant use case(s): UC-022, UC-033
- Initiating basis kind: `System`
- Trigger: the settings file can't be replaced
- Support evidence: none for a lasting failure
- Forward path: the cleanup writes a temporary file and renames it. It fails lastingly only where the data folder can't be written, and there the database fails too
- Lifecycle preconditions and consequence: a passing failure is cured at the next start, which AC-114 approves
- Reachability: `Not Reachable` as a separate case
- Review consequence: none

### P-4 — A stored vault record can't be decrypted

- Related approved requirement: REQ-109, AC-114
- Relevant use case(s): UC-022
- Initiating basis kind: `Contract`
- Trigger: the vault's existing rule: an entry that fails authentication closes the vault
- Support evidence: `vault-entries.ts:35-44`, tests of `read-secret-entry`; no everyday cause is known
- Forward path: start -> migration -> `VaultEntries.read` -> `CORRUPT`
- Lifecycle preconditions and consequence: today the first use of a key or the first look at the page closes the vault; after this change it is the start
- Reachability: `Unclear` for the damage itself; the contract applies if it happens
- Review consequence: the design adds no machinery for it and keeps the existing rule, which is the proportionate answer

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. SR-019 settles IMP-F-001 without a new or changed production part, and brings no new finding. The four findings of round 1 stay resolved. The design is ready for implementation.

## Findings

None open. AR-001 to AR-004 are resolved; the evidence is in `architecture-review-revision-record.md`, ARCH-REV-002.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 (carried from ARCH-REV-001) | |
| 7 | `Interface Boundaries` | 10 (carried from ARCH-REV-001) | |
| 8 | `Shared Structures` | 10 (carried from ARCH-REV-001) | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 (carried from ARCH-REV-001) | |
| 11 | `Design Walk` | 10 | |

Overall: 10 / 10.

## Classification

None; the review passed. Size `Large`, risk `High`.

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- Live suites need a test node that runs this version. Updating it is the founder's decision; until then they skip with a reason. The checks of this ticket use two built nodes with invented keys.
- If another migration is merged first, both new ones move to the end with a later date. The new registry test then asks for the class of the other one.
- The first conversion on real data can't be tried here with the founder's vault. The originals stay as the backup, and the released form is tested with the release's own ledger.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; no category below 10
- Notes: ARCH-REV-003, SR-016 to SR-019. Large / High. Categories 1, 2 and 11 were judged again in round 3; the others are carried from ARCH-REV-002.
