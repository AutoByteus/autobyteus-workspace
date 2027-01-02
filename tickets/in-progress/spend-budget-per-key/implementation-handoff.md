# Implementation handoff — autobyteus-1097, part A

**IR-001 · Design Impact · stopped before product edits.** AC-114 needs a decision at the vault health boundary. Not ready for source review or API/E2E.

## Upstream Artifact Package

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-937-spend-budgets`, branch `codex/autobyteus-937-spend-budgets`, source efce8d605c, target origin/personal (6db0e7a26c).
- In this folder: `requirements-doc.md` (approved SR-016, part A only), `investigation-notes.md` A-03, `data-contract.md` §§2, 7, `design-spec.md` DS-1, `solution-revision-record.md` SR-016..018, `solution-handoff.md`. Supplemental UI in the design worktree at f510d2c0.
- Independent architecture review: `design-review-report.md`, `architecture-review-revision-record.md` ARCH-REV-002, Pass on SR-018.

## Current Implementation Summary

Initial, `implementation-revision-record.md` IR-001. No earlier implementation, CRR, API-REV, DR or rework. Only a source-level probe and ticket records. No app, test suite, release, migration or user data changes.

## Routing Classification

Large / High confirmed: vault data, usage storage and contracts between nodes. Return to Solution Designer for **IMP-F-001**; no direct-route self-review applies.

## Reviewed Behavior Implementation Trace

| Use case | Inspected production path | Outcome |
| --- | --- | --- |
| UC-022, UC-033, AC-114 | The planned registry port calls VaultEntries.read on the original records before it can create the new one. The December retry reads the old index too. | Invalid content can be contained. Damage to the encrypted entry closes the whole vault, including other secrets. |
| UC-023–031 (except conversion) and UC-032 | Depend on the current record and conversion boundary. | Not implemented or verified. |

### IMP-F-001 — which failures must leave other secrets usable?

AC-114 says that when conversion finds a record it cannot read, the app **and other secrets work**. The design names V9 and C5 as damaged records. It specifies the live `VaultEntries` as the only way to read them. That owner has two different failure boundaries:

1. A record decrypts but has invalid JSON or a wrong schema. A frozen parser can reject it without marking the vault corrupt. The new record stays absent and the proposed own-record-first check protects the connection path.
2. An encrypted record is itself unreadable. On the very first migration read, **before parsing or writing**, `readSecretEntry` rejects it. `VaultEntries.read` changes the shared health to CORRUPT. Catching the error in the migration does not undo that. The next valid MCP or application read is refused. No connection lookup is needed to reproduce this.

**Decision needed:** distinguish malformed data inside an otherwise healthy vault from a vault integrity failure in AC-114, V9/C5 and the verification plan. If existing fail-closed behavior governs the second case, make that explicit and obtain any needed approval. If other secrets must remain available even then, specify the authorized health boundary and tests. Do not silently relax the vault's existing security policy, bypass its owner or reset health after a failed read.

## Key Files Or Areas

- `autobyteus-server-ts/src/secret-management/bootstrap/secret-vault-bootstrap.ts`: on an established vault, verifies the domain, not every entry. A single damaged entry can therefore reach migration with READY health.
- `autobyteus-ts/src/secrets/vault/read-secret-entry.ts`: invalid encrypted record → CORRUPT_VAULT.
- `autobyteus-server-ts/src/secret-management/entries/vault-entries.ts:35–44,61–65,85–93`: catches that error, marks CORRUPT and refuses further access.
- `autobyteus-server-ts/src/secret-management/vault-owners.ts`, `services/secret-management-service.ts`: the same entries object serves ordinary MCP and application secrets. See also `autobyteus-server-ts/docs/modules/secret_management.md`, vault health, and `autobyteus-ts/tests/unit/secrets/vault/read-secret-entry.test.ts`.

## Important Assumptions and Known Risks

Only the named V9/C5 failure was investigated. An authentication failure is not an ordinary parse failure. The probe does not establish a defect in encryption or a reason to weaken it. The original security rule predates this ticket; the issue is the migration's promised availability.

## Task Design Health Assessment Implementation Check

Behavior change and data refactor, Structural Looseness of the shared payer/secret structure (design: Shared Structure Looseness). The refactor and freezing the label migration are still needed now. The failure behavior of DS-1 is not settled by the port as drawn. Routed as Design Impact before dependent work.

## Legacy / Compatibility Removal Check

Scope respected. No compatibility branch, production structure, source delta or dead code introduced. Planned removals have not started.

## Persisted Data Transition Check

Migration Required, per design “Persisted Data Decision”. No migration implemented or applied; no provider secret read or rewritten. Preserve the originals and the one transaction. IMP-F-001 is about the read before that transaction.

## Environment Or Dependency Notes

Node 22.23.1, clean environment, in-memory store only. Worktree initially without installed packages. The probe loads worktree sources directly by mapping their import paths, without changing their behavior. No live node, user data or test server.

## Test Impact Plan

**IR-001, before app edits.** Compared efce8d605c with 6db0e7a26c (ticket/design only). Consulted TESTING.md, TEST-CATALOG.md and the server and web agent rules. Looked for the released writer, record, field, route, command, summary, problem, usage, Gemini and shared client names across tests and helpers, gated suites included. Listed the following groups with `pnpm -s test-catalog:files`. This round investigates the DS-1 precondition before changing code.

| Selected groups | Evidence or decision |
| --- | --- |
| secrets, ts-other, migrations | AC-114, V9/C5: keep read-secret-entry.test.ts (encrypted damage must be refused), mcp-secret-resolver and label migration recovery. No case combines those. Check the actual live port dependency VaultEntries.read with an in-memory store before implementing. Distinguish invalid record contents and damaged encrypted storage. Add the migration boundary case once decided. AC-110/115: update label migration tests and add predecessor, fixture and start/retry checks. AC-116 to 120, 111: update key lifecycle, held keys, shared client, problem text and KeyVault page assertions. |
| mcp-and-tool-lists, app-config, app-runtime | Preserve independent MCP and application resolution; compare before/after conversion failure. Keep existing consumers' tests. |
| server-lifecycle, projects, nodes, remote-collaboration, run-history, user-files, collaboration, context-files, phone | Startup and storage propagation per catalog rules 6 and 9: retain unrelated readers and startup cases, update schema readiness and impacted operations only. |
| token-usage, stream-contracts, agent-runs, conversation-view, app-pages | AC-122 and failure text: update usage identities, fixtures, GraphQL and displayed labels, retain amounts and saved conversations. |
| llm-providers, ts-llm, media-tools, autobyteus-runtime, deepseek-runtime, runtime-availability, agent-runtimes-page | Preserve choice and status. Update Gemini selection and provider fixtures, key refusal and runtime label cases for AC-116/120. |
| evaluation-instances, node-access, integrations | Update route and message fixtures, preserve copy omissions, grants and relays. |
| settings, web-shell, build-release, others | Keep localization, app shell and iOS demo guards, migration architecture, generated types and whole-code checks. |

No test group or tracked test change in this round. Other groups have no part in this vault-health check. Revisit the picks, including indirect consumers of changed test helpers, before product edits.

### Reality check for IMP-01

On the first start after update, the automatic conversion encounters one already damaged record, as named in V9/C5 and AC-114. A user continues using an MCP server or an application that needs its **own** secret. No timing assumption or second failure is required. Compare a record that decrypts but is not valid JSON with one that cannot be authenticated. Check only error codes, vault health and ability to resolve the two other entries. No provider, real database, real credential, user process or live server is needed.

## Checks Run

| Check | Source and command | Observed result |
| --- | --- | --- |
| IMP-01 | efce8d605c; `env -i PATH="$PATH" node --experimental-transform-types tickets/in-progress/spend-budget-per-key/evidence/IMP-01-vault-health.mjs` | `evidence/IMP-01-vault-health.txt`: both content cases show “health: READY MCP/app after: OK/OK”; both storage cases show “health: CORRUPT MCP/app after: VAULT_UNAVAILABLE/VAULT_UNAVAILABLE”. Real entry owner and consumer service; not a built-server test. |

No app implementation to typecheck, build or validate. No API/E2E, migration suite or live provider runs.

## Frontend Rendered-Result Check

Not applicable to this stop: no UI changed. Part A still requires implementation and rendered inspection.

## Downstream Coverage Hints / Suggested Scenarios

After the decision, prove AC-114 on a released-shape fixture including a working independent secret, not just a failed migration result. Include the difference between invalid content and failed storage authentication. Verify no partial write, status, retry and the December cleanup path. Preserve the separate test-target rule.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All part A coverage remains pending implementation and independent review. No budgets or spending.
