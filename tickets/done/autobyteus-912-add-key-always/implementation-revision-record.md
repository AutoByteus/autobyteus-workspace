# Implementation Revision Record — autobyteus-912

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `solution-handoff.md` | N/A | `Initial Baseline` | `SR-001` to `SR-004` | "Add key" implemented; ready for API/E2E |

## Revision Entries

### IR-001 — "Add key" is always there

- Triggering role, report path, and round: Solution Designer, `solution-handoff.md`, initial.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented, `Small` / `Low`, direct to API/E2E.
- Related solution revision IDs: `SR-001` (the change); `SR-002`, `SR-003` (scope of base failures, both replaced); `SR-004` (current: the ticket holds only "Add key")
- Related architecture-review, code-review, API/E2E, delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff.
- Approved behavior or requirement IDs affected: UC-001 to UC-006, REQ-001, REQ-002, AC-001 to AC-006.
- Implementation delta: the one-row flag and the "no key" branch became one list of saved keys and open rows keyed by ID. Commit `d59a3a0e22`. Five base-failure fixes were committed under SR-002 before this handoff and reverted under SR-004 (`e10562a646`); they are in `evidence/baseline-fixes-not-in-912.patch` and are not part of the result.
- Changed files or areas: `autobyteus-web/components/settings/vault/VaultKeyList.vue`, `VaultKeyNewRow.vue` (comment), `components/settings/__tests__/settings/KeyVault.spec.ts`, `tests/e2e/llm-providers/provider-api-key-save-probe.mjs`.
- Local validation and result: `KeyVault.spec.ts` 20 of 20; browser probe Pass; typechecks, guards, catalog, licensing, hygiene and module cycles pass. The failures left in the picked groups are on the base (`implementation-handoff.md`, Checks Run).
- Next recipient or routing: `/api_e2e_engineer`; urgent follow-up rows to `/solution_designer`.
- Remaining limitations or risks: after the first key of a Gemini mode or web-search service is saved, the saved key and the just-saved row show together until the node's choice is re-read.
