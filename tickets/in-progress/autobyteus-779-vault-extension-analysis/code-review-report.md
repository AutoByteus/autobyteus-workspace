# Code Review Report — autobyteus-779

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (Approved, SR-008)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md) (via the design's evidence table, S-19…S-34, P-1)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (SR-009, Ready)
- Supplemental Task Artifacts Reviewed As Context: [analysis-report.md](analysis-report.md), [prototype/](prototype/) (P-1), [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: SR-008, SR-009
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md) (ARCH-REV-003, Pass)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-003
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review` (`f527ea0a18..9b0e37e1bd`, every changed source, test and doc file)
- Trigger: implementation engineer, IR-002 ready for code review (Medium / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes` (High)
- Classification evidence or correction required: confirmed. 13 production files across server, autobyteus-ts (two codes, one comment), test-support and web scripts/Electron; a write path into a store every worktree shares; a launch setting crossing three processes; a TESTING.md rule change.

## Review Scope

- Changed implementation and behavior reviewed: the editable test-vault store and opener; the launch intake (SR-009); source selection and its refusals; the runtime branch and announcement; the server-runtime call site and its fatal wrap; the standalone and live-harness call sites; the refusal hint (REQ-004); the launcher option, record, restart replay, contract-2 gate, launch environment, Electron forwarding and the marker; the four docs; all changed tests.
- Files / areas reviewed: every file in `git diff --stat f527ea0a18 9b0e37e1bd` outside `tickets/`, read at commit `9b0e37e1bd` (`git diff`, `git archive`), not the working tree.
- Explicit exclusions:
  - uncommitted `docs/design-cases.md` (not this ticket's commit) and the untracked `*/dist/` build folders;
  - the ticket's evidence logs (read as evidence only);
  - AC-003's isolated-instance journey and the server E2E suite, left to API/E2E by the handoff.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes. REQ-003 (editable isolated instance saves into the test vault; automated servers stay read-only), REQ-004 (refusal names the key and the replace step), REQ-005 (product vault unchanged). REQ-001/REQ-002 dropped (SR-003, SR-006); UC-002 narrowed (DEC-005).
- Design spec's use cases and production paths verified against the implementation: Yes, every DS-001/DS-002/DS-003 node traced to code (below).
- Design review report and round confirmed: ARCH-REV-003 Pass on SR-009.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered |
| --- | --- | --- | --- |
| UC-005 start | Confirmed | `cli.mjs` `--edit-test-vault` allowed on `start` only → `instanceLifecycle.mjs` `start`: `assertTestVaultSelectedForEdit` (before any port/app work) → `assertIsolatedLaunchSupported(…, {editTestVault})`, which uses the contract `readIsolatedLaunchContract` returns (`appExecutable.mjs` L94) and `assertTestVaultEditSupported` (≥ 2) → plan/record `editTestVault` → `buildIsolatedLaunchEnvironment` deletes any inherited/extra value and sets `'true'` only from `launch.editTestVault` (`launchEnvironment.mjs` L56–57) → Electron `pickBaselineEnv` forwards both names (`serverRuntimeEnv.ts` L52–55) → server `dist/app.js` (all three platform managers) → `app.ts` second import = intake, captures/trims/deletes before `AppConfig.initialize()` (`app.ts` L63–67, `app-config.ts` L223) → `server-runtime.ts` L126–138 passes `launchTestVaultEditSetting()` inside the fatal wrap → `selectSecretVaultSource` order 1–5 (`secret-vault-source.ts` L70–90) → `SecretVaultRuntime.initialize` branches on `access` → `openEditableTestVault` | — |
| UC-005 save / remove | Confirmed | Settings → `LlmProviderService.setProviderApiKey` / `createCustomProvider` / `deleteCustomProvider` / `saveQwenConfiguration`, `GeminiConfigurationService`, `SearchProvisioningService` → `saveForConsumer` (authorize, encrypt with the vault's root key and metadata) → `EditableTestVaultStore.saveEntry` (`isKnownSecretId` else `SECRET_VAULT_READ_ONLY`; 4-column upsert) / `removeEntry`; `saveBatch` refused. `node:sqlite` `.run()` binds and commits synchronously, before the service's `finally` zeroes the encrypted buffers. MCP (`mcp-server-secret-fields.ts`), application configuration (`application-configuration-secrets.ts`) and integration (`integration-connection-service.ts`) IDs are outside `isKnownSecretId` → refused | — |
| UC-005 restart | Confirmed | `restart` reads `record.editTestVault === true` (old records → read-only), runs the selector and contract checks before `endInstanceProcess`, replays `editTestVault` into the plan | — |
| UC-001, UC-002 | Confirmed | Through UC-005; file import unchanged; docs name the two secrets without a Settings screen | — |
| UC-003 | Confirmed | `standalone-data-dir.ts` L51 and `live-server-vault.ts` L59 pass `undefined`; name not an `AUTOBYTEUS_TEST_` knob (isolation tests); web E2E probes and harness launches never pass `editTestVault`, and the launch env deletes an inherited value; a data-folder `.env` line no longer counts (intake) | — |
| UC-004 | Confirmed | `liveUnavailableReason` appends the hint only for `invalid_or_missing_credentials` / `quota_or_billing_blocked`; IDs from `providerSecretId` over the three slots (Gemini → two), unmapped provider → `its test-vault key` | — |
| UC-006, UC-007 | Confirmed | Real app data is checked before either refusal, so an exported/invalid edit value never stops the desktop; the application source path is unchanged; `.env` lines are ignored | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-005, UC-001 | User | Founder (instance started by the Solution Designer) | Replace a provider key that ran out of credits | `pnpm isolated-app start --edit-test-vault`, then Settings → API keys → Save | Normal | DS-001 then DS-002 | Key in `test-vault.db`; every worktree reads it at next start | Founder 2026-12-11 (requirements UC-005) | Supported Normal Scenario | Use |
| SC-2 | UC-005 | User | Founder | Restart the editable instance | `pnpm isolated-app restart` | Normal | restart replays the record | Still editable | Design walk "UC-005 restart" | Supported Normal Scenario | Use |
| SC-3 | UC-003 | System | Live suite / built test server / harness | Read keys while an editable instance exists | test start | Normal | harness passes `undefined`, env stripped | Read-only | TESTING.md §Test vault | Supported Normal Scenario | Use |
| SC-4 | UC-004 | System | Live test | Provider refuses for credits / bad key | `liveProviderTest` catch | Normal | DS-003 | Reason names the key and both replace steps | REQ-004 | Supported Normal Scenario | Use |
| SC-5 | DI-001 / UC-003, UC-007 | Operational | Owner of an instance | Settings writes a custom setting into the data folder's `.env` | Settings → server settings | Explicit Edge | AppConfig copies `.env` into `process.env` after the intake ran | No effect on the vault source | DI-001 probe; SR-009 | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | `secret_management.md` §Editable test instance says "only `server-runtime.ts` reads it, from the process environment (never a data folder's `.env`)". Since SR-009 the intake reads and deletes it at module load and server-runtime receives the captured value; the doc also omits that the value is removed so the node's child programs never inherit it. The handoff's "none of these docs says how the server reads the setting" is not true for this line | Design data contract row "Launch environment" (SR-009) | doc read by agents changing this code | A reader would put a new read in server-runtime via `process.env`, which is now always empty there | `autobyteus-server-ts/docs/modules/secret_management.md` (bullet "Editable test instance", 2nd sentence) at `9b0e37e1bd`; `test-vault-edit-intake.ts` L12–13 | Promote | This ticket (a doc this ticket edits) | Low, category 10. Sync the sentence; delivery's doc sync (no implementation round needed) |
| C-2 | The app-data migration `custom-provider-readable-id` calls `removeForConsumer` on legacy custom-provider IDs at startup; in an editable instance that would delete shared-vault entries | UC-005 | an isolated data root holding a legacy V2 custom-provider file | Fresh isolated data roots have no legacy file; `--data-root` pointed at a pre-readable-ID data copy has no product goal | `custom-provider-readable-id-app-data-migration.ts` L219–237 | Reject (Technically Possible but Unsupported/Contrived) | — | No finding |
| C-3 | `restart` checks the selector in the current shell, not the one recorded at start, so a restart from a shell with another selector makes that vault editable | UC-005 restart | restart from a different shell | Same pre-existing rule for the read-only selector; selecting a vault is the person's explicit act | `instanceLifecycle.mjs` restart | Reject | — | Existing launcher behavior; no finding |
| C-4 | The only-reader test is a source regex; an alias read would pass | DI-001 contract | — | Verified independently: `git grep` finds the name read only in `test-vault-edit-intake.ts` (`secret-vault-source.ts` uses the constant in error details only) | grep output in review | Reject | — | Code is correct; the test is a reasonable guard, the handoff states its limit |
| C-5 | `EditableTestVault.close` doc says "Closes the writer, then zeroizes the root key"; the code calls `service.close()` (zeroizes) before closing the writer | — | — | Order is harmless (the writer never uses the key) | `editable-test-vault.ts` L33, L129–132 | Reject | — | Not a problem the code causes |
| C-6 | A busy writer error from `node:sqlite` is a plain `Error`, not a `SecretVaultError` | UC-005 save | save during another worktree's read | Surfaces through `withEvent` as a failed save, as the design's Risks state | design §Risks | Reject | — | Accepted design risk; no corruption path |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path, refusals included | 1 | Pass | Behavior table above; refusals `USAGE_ERROR`, `APP_TEST_VAULT_EDIT_UNSUPPORTED`, `TEST_VAULT_EDIT_SETTING_INVALID`, `TEST_VAULT_EDIT_WITHOUT_SELECTOR`, `SECRET_VAULT_READ_ONLY` each traced | — |
| Matches behavior-defining supplements | 1 | Pass | analysis-report's smaller step; P-1 writer premise reused as designed (`busy_timeout=5000`, writer opened after verification) | — |
| Data contract followed | 2 | Pass | Every contract row: flag → `parseArgs`; record `editTestVault` always written and read with `=== true`; env value only `'true'`; JSON name list the one web name; marker 2; `access` only on the `test` variant; `testVaultEditSetting` a required input; vault row 4 columns | — |
| Persisted-data decision (Directly Usable — No Migration) | 2 | Pass | No migration; old records restart read-only; `.env` lines from an IR-001 build are ignored without clean-up | — |
| Reusable owned structures | 2 | Pass | Name list in one JSON for web; server owns its constant in the intake | — |
| Shared-structure tightness | 2 | Pass | `access` not duplicating `kind` | — |
| Data-flow spine preserved | 3 | Pass | DS-001/DS-002 run through the designed owners in order; DS-003 attached at the `liveProviderTest` catch | — |
| Off-spine concern clarity | 3 | Pass | Known-ID policy from the catalog; harness stripping unchanged | — |
| Task design health assessment preserved | 4 | Pass | No refactor; DI-001 went upstream as designed | — |
| Ownership boundary (one owner per fact) | 4 | Pass | Decision only in `selectSecretVaultSource`; launch read only in the intake; launcher refusals are pre-launch feedback (design overlap pass 1, separate owners with reason) | — |
| Existing capability reuse | 4 | Pass | `openVerifiedTestVault`, `isKnownSecretId`, `providerSecretId`, the baseline JSON and contract gate reused | — |
| Repeated coordination | 4 | Pass | — | — |
| No unjustified duplication | 4 | Pass | `hasTestVaultSelector` replaces the inline selector check in `buildIsolatedLaunchEnvironment` and serves the lifecycle check | — |
| Empty indirection | 4 | Pass | `EditableTestVaultStore` adds writes and the ID policy (a second behavior); not exported | — |
| Authoritative Boundary Rule | 4 | Pass | `SecretVaultRuntime` is the only caller of `openEditableTestVault`; nothing else opens a writable test-vault connection (`application-database-opens` guard lists it with its reason) | — |
| Dependency graph (base vs branch, import parser, type-only included) | 5 | Pass | `ts.preProcessFile` over `git archive` of `f527ea0a18` and `9b0e37e1bd` (server src, autobyteus-ts src, test-support, web scripts/electron/build), collapsed to modules: one new edge, `test-support/test-vault/live-provider-test.ts -> autobyteus-ts secrets/vault` (planned: Dependency Rules, the naming leaves, enforced by `test-vault-module-graph.test.ts`); no removed edges; multi-module SCCs identical at base and head. All other new imports stay inside existing module pairs (`secret-management` internal; `app.ts`/`server-runtime.ts` already import `secret-management`) | — |
| Visible dependencies | 5 | Pass | Intake is a module-level value fixed at launch (Principle 13's read-only-value exception), evaluated before any reader by import order (`app.ts` L4); store gets reader and writer by constructor; `providerCredentialCatalog` is the existing singleton | — |
| Interface clarity | 6 | Pass | `openEditableTestVault(directory, policy?)` mirrors its sibling's shape; `access` explicit | — |
| Separation of concerns / file responsibility | 7 | Pass | Store + opener in one file (one concern, as designed); intake 16 lines, imports nothing | — |
| File placement | 7 | Pass | `secret-management/test-vault/` beside the read-only opener | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming / one vocabulary | 8 | Pass | `editTestVault`, `--edit-test-vault`, `AUTOBYTEUS_EDIT_TEST_VAULT`, `access: editable` used consistently | — |
| Patch-on-patch control | 9 | Pass | SR-009 replaced the IR-001 read in place; `secret-vault-source.ts` no longer exports the name | — |
| Test scenarios and assertions requirement-aligned | 11 | Pass | Editable store read back through a separate read-only open, byte-unchanged DB on refusals, file modes kept, no value in logs; intake order and DI-001 regression; negative controls IMP-06 (13/13) and IMP-13 (6/6) | — |
| Fixtures reusable, structure coherent | 11 | Pass | Synthetic vault helper reused | — |
| No stale or compatibility-only tests | 11 | Pass | e2e and marker expectations updated, not duplicated | — |
| API/E2E readiness | 11 | Pass | AC-003 journey and DI-001 end-to-end cases listed in the handoff | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-web/scripts/isolated-app/instanceLifecycle.mjs` | 390 | 420 | Pass | +30, cohesive (option, record, restart replay) | Pass | Pass | OK | — |
| `autobyteus-server-ts/src/server-runtime.ts` | 259 | 271 | Pass | +12 | Pass | Pass | OK | — |
| `autobyteus-web/scripts/electron-launch/appExecutable.mjs` | 189 | 210 | Pass | +21 | Pass | Pass | OK | — |
| `autobyteus-server-ts/src/secret-management/test-vault/editable-test-vault.ts` | 0 | 123 | Pass | new | Pass | Pass | OK | — |
| `cli.mjs` 134→141, `serverRuntimeEnv.ts` 97→104, `live-provider-test.ts` 86→113, `secret-vault-source.ts` 72→102, `secret-vault-runtime.ts` 83→90, `launchEnvironment.mjs` 41→53, intake 0→16 | — | — | Pass | small | Pass | Pass | OK | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | Contract-1 apps refused for editing, not adapted to |
| No legacy old-behavior retention | Pass | Old record without the field replays what was launched (read-only), as the persisted-data decision says |
| Dead code removed in touched files | Pass | New exports each have a reader (grep: `AppTestVaultEditUnsupportedError`, `TEST_VAULT_EDIT_LAUNCH_CONTRACT`, `hasTestVaultSelector`, `TEST_VAULT_SETTING_ENV`); test-read constants follow the files' existing pattern for the selector; stale "only writer" comments updated |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: CR-001, one stale sentence in a doc this ticket edits.
- For delivery's documentation sync:
  - `autobyteus-server-ts/docs/modules/secret_management.md`, bullet **Editable test instance**, sentence "only `server-runtime.ts` reads it, from the process environment (never a data folder's `.env`), and standalone hosts and live suites pass none." Replace with the SR-009 behavior: `test-vault-edit-intake.ts` takes the value from the launch environment when the server process loads (before `AppConfig` copies the data folder's `.env` into `process.env`) and deletes it, so a `.env` line never counts and no program the node starts inherits it; `server-runtime.ts` passes the captured value; standalone hosts and live suites pass none.
- The other docs (TESTING.md, `docs/isolated-app-instances.md`, `electron_packaging.md`) match the code. The `electron_packaging.md` edit outside the design's list is justified: its two statements had become false.

## Additional Material Premise Validation

None new or reclassified. ARCH-REV-003's premises (R-1 Docker reader, MP-4 child inheritance) stand; MP-4 is closed by the intake's delete, verified at `test-vault-edit-intake.ts` L13.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 9.5 | CR-001 |
| 11 | Tests And API/E2E Readiness | 10 | — |

- Overall: the average of the eleven categories is 9.95 (10.0 at one decimal). Every category is at or above 9.2.

## Findings

### CR-001 — stale "how the server reads the setting" sentence (Low, category 10)

- Protects: the design's data contract row "Launch environment" (SR-009, DI-001); candidate C-1.
- Problem: `autobyteus-server-ts/docs/modules/secret_management.md`, bullet "Editable test instance", says `server-runtime.ts` reads the setting from the process environment. Since SR-009, `test-vault-edit-intake.ts` (L12–13) captures and deletes it at module load, and `server-runtime.ts` (L129) only passes `launchTestVaultEditSetting()`. A developer following the doc would read `process.env` in server-runtime, where the value is always gone.
- Required action: replace the sentence as the Docs-Impact Verdict says. A one-sentence doc sync; no code change.
- Classification and owner: this ticket; delivery's documentation sync (no implementation round).

## Follow-ups

- Follow-ups this review added: None. FU-001 (base-red LM Studio test) is already recorded by implementation.

## Classification

Pass with one `Low` (CR-001), routed to delivery's doc sync.

## Recommended Recipient

API/E2E (primary pass rule); implementation informed.

## Residual Risks

- R-1 (design, accepted): a Docker test node reading through a read-only bind mount during a write is untested.
- AC-003 has only unit evidence so far: the isolated-instance journey, the DI-001 Settings case and the server E2E suite (`test-vault-selection.e2e.test.ts`, whose L192 expectation changed) are API/E2E's. The journey must use a throwaway vault, never `~/.autobyteus-test/vault`.
- Suggested extra API/E2E check: in an editable instance, Settings → web search provider key saves too (`search-provisioning-service.ts` L88 writes a known ID). The docs say "provider keys"; confirm that the search card behaves the same.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: Implementation Review
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.95/10`; category 10 Cleanup Completeness 9.5 (CR-001)
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Checks reused from the handoff (IMP-01…IMP-13 on the reviewed code; no code changed after them). Run in this review: the base-vs-branch module graph (import parser) and the reader/export greps cited above.
