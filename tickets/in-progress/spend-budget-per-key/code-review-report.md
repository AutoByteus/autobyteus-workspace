# Code Review Report

Provider organizations in the Key Vault (part A of autobyteus-937), Task autobyteus-1097.
Path prefixes: `S/` = `autobyteus-server-ts/src/`, `K/` = `S/secret-management/keyrings/`, `M/` = `S/app-data-migrations/`, `L/` = `autobyteus-ts/src/secrets/`, `W/` = `autobyteus-web/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`, part A (UC-022 to UC-033, REQ-108, 109, 111 to 114, AC-110, 111, 114 to 122, QR-101 to 103)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, the entries the design and the handoff cite
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, SR-016 to SR-021
- Design Spec Reviewed As Context: `design-spec.md`, `data-contract.md` §§1, 2, 5A, 7
- Supplemental Task Artifacts Reviewed As Context: Product `ui-copy.md` and `ui-ux-spec.md`, commit `eaa23a5e`, part A rows
- Relevant Solution Revision IDs: SR-016, SR-018, SR-019, SR-020, SR-021
- Design Review Report Reviewed As Context: `design-review-report.md` (round 3)
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Relevant Implementation Revision IDs: IR-001 to IR-003
- Code Review Revision Record: `code-review-revision-record.md`; current entry `CRR-002`
- Current Review Round: 2. Trigger: IR-003, the fixes for CRR-001. Prior round: 1. Latest authoritative round: 2
- Review Scope: `Targeted Delta Review`. The fixes touch only what CR-001 to CR-003 named: comments, one error text, one live test, two docs, the test plan. Round 1 was the `Full Review`; its evidence for everything else is carried forward.
- Revision reviewed: round 2 `git diff 668bfa58af..ca1e7fc447`; round 1 `git diff fd728c9b47..36521b8348`; base and target `origin/personal` `6db0e7a26c`

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Selected route: `Implementation Review`. Independent source review required: `Yes`
- Classification evidence or correction required: none. Stored data, the contract between nodes and every paid call's key change together.

## Review Scope

- Changed implementation and behavior reviewed: the vault's record and its conversion, the usage column, key resolution on an own and a connected node, sharing, Gemini selection, REST routes, GraphQL and the strict live event, the Key Vault page, usage pages, failure card and runtime row, texts in both languages.
- Files / areas reviewed: every changed source file, compared with the base; all changed tests and probes, gated ones included; docs, GLOSSARY, TEST-CATALOG; evidence IMP-02, 07, 09, 10, 11.
- Explicit exclusions: part B; generated files beyond the dist check. Not run here: built server upgrade, two nodes, browser probes, live suites. They belong to API/E2E.

## Use Cases And Behavior Basis

- Approved requirements basis understood: an organization has a lasting ID, a label and at most one key. Removing or exchanging the key leaves the organization, its usage and "in use" alone.
- Design spec's use cases and production paths verified against the implementation: yes, DS-1 to DS-5
- Design review report and round confirmed: round 3, `Pass`
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none. Remaining material ambiguity: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-022, 033 | Confirmed | SQL column added and filled in one transaction -> vault opens -> label migration -> `M/migrations/provider-organizations/provider-organizations-migration.ts:87-104`: strict frozen read, both records in one write, read back and compared. Existing target: checked, `SKIPPED`. Failure texts hold no value. Source stays | |
| UC-023 | Confirmed | Page `PATCH` / `DELETE …/key` -> `KeyVault.edit` / `removeKey` -> `K/own-keyrings.ts` `update` / `removeKey`: index and entry in one transaction, entry ID and `inUse` stay, `addedAt` always grows. Entering a key on a keyless one is validated as at adding (Qwen test, Vertex path) | |
| UC-024 | Confirmed | `DELETE …/organizations/:id` -> `removeOrganization`; a matching selection is cleared, nothing takes its place | |
| UC-025, 027 | Confirmed | `add`, label-only `PATCH`; `checkedLabel` ignores case and spaces; one rule `withOrganization` for add, enter and import | |
| UC-026 | Confirmed | `useOrganization`; keyless refused on own and connected node; page shows no Use there | |
| UC-028 | Confirmed | `K/node-keyrings.ts` `selected()` serves `resolve` and `describe`; `KEY_REMOVED` with label. Gemini selection follows the mode alone, so the key's owner refuses. A held key stays with the run | |
| UC-029 | Confirmed | `L/shared-vault-client.ts:73-187`: list drops held values of removed or exchanged keys; a 404 reads the list again and answers through `selected()` | |
| UC-030 | Confirmed | `RunKeys.heldOrganizationIdOf` -> billing resolver -> codecs, projections -> GraphQL and strict event -> web mapper -> meter, statistics. Digest input unchanged, so old and new rows of one organization are one group | |
| UC-031 | Confirmed | `importSavedKeys` finds the organization by its fixed entry, renamed or keyless | |
| UC-032 | Confirmed | Route changed; a keyless organization in use is named in `keysNotCopied` | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-022 to 033 | As in the requirements | Owner, server start, run | As in the requirements | Key Vault page, start, model call | `Normal` | Table above | Table above | Requirements, design walk | `Supported Normal Scenario` | `Use` |
| S-2 | TESTING.md "Using the test catalog" | `Contract` | Implementation and API/E2E engineers | The plan names every group the change touches and judges its tests | Test Impact Plan | `Normal` | Plan -> reviewer and API/E2E work from it | No touched test stays unjudged | TESTING.md, TEST-CATALOG.md | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Reality Check | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Group `streaming` is changed but was not picked | S-2 | Every ticket; no coincidence | 62 files of a touched group have no decision | Handoff, "Selected groups"; `tokenUsageRunSummaryMapper.spec.ts` changed | `Promote` | This ticket | CR-001 |
| C-2 | A live test still takes `inUse` as "has a key" | UC-023 | The owner removes an expired key from the vault that shares with the tests and keeps the organization: the reason for this ticket | `computer-live` stops in its setup because of an unrelated provider | `computer-live.e2e.test.ts:130-132` | `Promote` | This ticket | CR-002 |
| C-3 | Comments and two docs still say "key" for the payer or miss the new state | REQ-113, Principle 17 | Reader of the code | Wrong statement about what is returned | Lines in CR-003 | `Promote` | This ticket | CR-003 |
| C-4 | `KeyVault.edit` does not choose the Gemini mode or search service when a key is entered; `add` does (`S/key-vault/key-vault.ts:177`) | UC-023 | Needs a key that came in by `secrets:import`, no mode ever chosen, then removed and entered again. Before the removal the service was not usable either | The page says "Choose a mode" with a button, as before | Design spec, "Left alone"; REQ-111 speaks only of the organization in use | `Reject` | | No approved rule, unusual sequence |
| C-5 | `secrets:import` of this version into a vault not yet converted | | | | Requirements, Rejected Scenarios | `Reject` | | Already decided upstream |
| C-6 | `NodeKeyrings.view` and `organizationNames` read the own record first, also when connected | UC-022, 029 | | Needed by the order of the conversion; the two methods did so on the base | `git diff` of `K/node-keyrings.ts` | `Reject` | | As designed |

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table | None |
| Behavior-defining supplements | 1 | Pass | All part A texts of `ui-copy.md` match in both languages; SR-020 row behavior kept (`VaultKeyList.vue:39-43, 72-87`); no word of budgets | None |
| Data contract | 2 | Pass | `K/keyring-index.ts`, `L/shared-vault-messages.ts`, usage column; internal `entryId` is in no answer | None |
| Persisted-data transition | 2 | Pass | `Migration Required`, followed; no dual read, no runtime fallback. Predecessor list compared with the real registry by a test | None |
| Reusable owned structures | 2 | Pass | One frozen form for both migrations; `keyringSummary` for page and sharing | None |
| Shared-structure tightness | 2 | Pass | `key: null` is the one sign of "no key"; facts live inside it | None |
| Spines preserved | 3 | Pass | DS-1 to DS-5 as designed | None |
| Off-spine concerns | 3 | Pass | Selection of a service stays with its owner | None |
| Design health assessment | 4 | Pass | Payer and secret separated in the owner | None |
| Ownership boundaries | 4 | Pass | `OwnKeyrings` is the only live writer of the record | None |
| Existing capability reuse | 4 | Pass | Transaction and missing-index state reused | None |
| Repeated coordination | 4 | Pass | "In use" rule once | None |
| Duplication | 4 | Pass | Frozen copy is required by the sealed area | None |
| Empty indirection | 4 | Pass | `VaultRecords` holds a rule: no text of an entry outside `vault.` can be read | None |
| Authoritative Boundary Rule | 4 | Pass | Callers use `KeyVault` / `NodeKeyrings`, not both levels | None |
| Dependency graph | 5 | Pass | `check:module-cycles --ticket`, run here: 0 new reciprocal pairs, no finding. Migration files import only `M/domain`, `M/frozen`, own folder and node | None |
| Visible dependencies | 5 | Pass | Port and setting mover passed in by the registry | None |
| Interface clarity | 6 | Pass | One route per action; `/key` removes the key, the parent the organization | None |
| Separation of concerns | 7 | Pass | | None |
| File placement | 7 | Pass | | None |
| Layout | 7 | Pass | | None |
| Naming | 8 | Pass | Old payer names are only in migrations, fixtures and the backup comments | None |
| Patch-on-patch | 9 | Pass | | None |
| Test scenarios and assertions | 11 | Pass | New migration, lifecycle, client and page cases prove their AC; gated tests and probes use the new routes and shapes | None |
| Fixtures and helpers | 11 | Pass | CR-002 fixed | None |
| No stale tests | 11 | Pass | Search of all tests, gated ones included | None |
| Plan: tests changed outside the picked groups | 11 | Pass | `streaming` and `computers` added with decisions for all 63 and 60 files; counts checked with `test-catalog:files` | None |
| Plan: added or moved tests, folder and name | 11 | Pass | Two new files in `migrations` folders, names right | None |
| Plan: catalog entries and check | 11 | Pass | `check:test-catalog`, run here: 3,843 files, 86 groups, OK. `ts-other` was a real mix; its seven folders now sit with their features | None |
| Plan: Group Evaluation | 11 | Pass | An answer for each of the 18 groups with changed tests and the new ones from the split; the files bear them out | None |
| API/E2E readiness | 11 | Pass | | None |

## Source File Size And Structure Audit

No changed file is near 500 lines and none has more than 220 changed lines. The five largest changes:

| Source File | Lines Before | After | `>500` | `>220` Delta | SoC / Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `K/own-keyrings.ts` | 221 | 202 | Pass | 181, Pass | Pass | None | None |
| `K/node-keyrings.ts` | 133 | 146 | Pass | 106, Pass | Pass | None | None |
| `W/components/settings/vault/VaultKeyList.vue` | 110 | 134 | Pass | 104, Pass | Pass | None | None |
| `S/key-vault/key-vault.ts` | 228 | 245 | Pass | 73, Pass | Pass | None | None |
| `W/stores/keyVaultStore.ts` | 264 | 269 | Pass | 27, Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | Old routes, messages and record readers are gone |
| No legacy old-behavior retention | Pass | `vault.keyrings`, `keyChoices` and `key_id` stay unread as the approved backup (FU-001) |
| Dead code removed | Pass | `labelSavedKeys`, `firstKeyringIndex`, `KeyringIndexWriter`, old texts removed |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`. The docs named in the design are updated and right, and so are the two named in CR-003.

## Additional Material Premise Validation

None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | |
| 2 | Data Contract And Data-Model Tightness | 10 | |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | |
| 5 | Dependency Graph And Direction | 10 | |
| 6 | API / Interface / Query / Command Clarity | 10 | |
| 7 | Separation Of Concerns And File Placement | 10 | |
| 8 | Naming Quality And Local Readability | 10 | |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | |
| 10 | Cleanup Completeness | 10 | |
| 11 | Tests And API/E2E Readiness | 10 | |

Overall: 10 / 10. Round 1 was 9.8, with category 10 at 9.5 and category 11 at 8.

## Findings

No open finding. Resolved in this round:

| Finding | Severity, category | Resolution checked |
| --- | --- | --- |
| CR-001: the test plan left out the group `streaming` | Medium, 11 | The plan picks it for UC-030. One file needs the update it got in IR-002; the other 62 stay. Searched: none of them reads the payer or key fields, the server E2E and the probe contain no usage row at all. My unit run of round 1 (61 files, 577 tests) still holds, since no file of the group changed. |
| CR-002: a live test read "in use" as "has a key" | Low, 11 | `autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts:130-131` takes a keyring only when its organization in use has a key. An expected key that cannot be resolved still fails the suite. The only file of `computers` that reads the vault's list. |
| CR-003: comments and docs on the old payer | Low, 10 | All named lines corrected. The new doc sentence "keeps its held key until the run ends or the provider refuses it" matches `RunKeys.noteRefusedByProvider` and `release`. The error code `RUN_KEY_WITHOUT_KEYRING` is unchanged, and nothing reads the text after it. |

## Follow-ups

- Follow-ups this review added: None

## Classification

`Pass`. No failure classification.

## Recommended Recipient

`/api_e2e_engineer`; `/implementation_engineer` is informed.

## Residual Risks

- Not proven yet, for API/E2E: the upgrade of a built server with the released ledger (AC-110, AC-114), two built nodes (AC-120), the full pages in a browser (AC-116, AC-117, AC-121, AC-122).
- The changed line in `computer-live.e2e.test.ts` was proven with six made-up lists (IMP-13) and by reading. The suite itself was not run.
- Checks I ran at `ca1e7fc447`: test catalog, 3,843 files, OK; secret gate, pass. At `10513a2753`: secret gate over 14 commits, pass; test catalog, pass; module cycles, no finding; tracked `dist` of the three contract packages matches its source. The engineer's recorded checks were read, not rerun.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10 / 10, no category below 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the built server upgrade, two built nodes and the full pages are the main things left to prove.
