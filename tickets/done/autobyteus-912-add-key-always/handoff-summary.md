# Handoff Summary — autobyteus-912: "Add key" is always there

Small / Low, direct route. SR-004, IR-001, API-REV-001 (Pass, 97%), DR-001. Architecture, source and test review: Not Applicable on this route. Paths in earlier roles' documents that say `tickets/in-progress/` were true when written; the folder is now `tickets/done/autobyteus-912-add-key-always/`.

## What Changed

On Settings → Key Vault → API keys:

- **Add key** is there wherever keys can be added, also for a provider, Gemini key mode or web-search service without a key.
- Each click opens one more row. Rows are saved and cancelled on their own; saving one keeps what is typed in the others.
- Removing a saved key leaves open rows alone.
- Unchanged: no button for a connected node's vault, Ollama, Gemini's Vertex project or a custom provider.

Product files: `autobyteus-web/components/settings/vault/VaultKeyList.vue` (and a comment in `VaultKeyNewRow.vue`). Tests: `KeyVault.spec.ts`, `provider-api-key-save-probe.mjs`. Doc: `autobyteus-web/docs/settings.md`.

## Verification

Proven from evidence, no user check needed: AC-001 to AC-006, including a desktop build in an isolated instance. Details in `release-deployment-report.md`.

## Known Limits

- Right after the first key of a Gemini mode or web-search service is saved, the saved key and the row just saved show together until the node's choice has been read again. A second key behaved so before. Removing it means changing how a key is saved, which the design set as its escalation point.
- A window narrowed across 1024 px from the side-by-side layout drops text typed in unsaved rows. The base does the same (FU-912-08).
- Windows and Linux desktop builds were not run (renderer-only change).

## Release

None: not requested. The change ships with the next release; see `release-notes.md`.

## Follow-ups (`follow-ups.md`)

- Sent: FU-912-01, -03, -04, -05, -06 (tests that fail on the base).
- Not sent, not urgent: FU-912-02 (English table headings on Server Settings), FU-912-07 (Chinese text for "LLM models" reads "Master of Laws"), FU-912-08 (resize drops typed rows).
- Proposed `TESTING.md` rule 9 change: see `docs-sync-report.md`.

## Delivered

Merged into `personal` as `c69b1efd64` and pushed. This is a source change; no installed app changed.
