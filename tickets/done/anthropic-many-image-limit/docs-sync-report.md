# Documentation sync — autobyteus-127

**Updated / pass.** Medium / High, independent architecture and code review. DR-002 follows CRR-005 and the SR-008 base resolution. Bootstrap 5063272bc2 → personal d14d61cc60, integrated d66de3a87d, release decision through fd8355eb7e. See [rerun evidence](evidence/DEL-01.log) and [verification](release-deployment-report.md).

| Long-lived document | Result and rationale |
|---|---|
| autobyteus-ts/docs/llm_module_design.md §4.1.1 | Updated. Replace the old diagnostics-in-request description with outbound fitting and assembler logging. Document what happens to previously refused histories, cache/kept thinking, and the difference between recognition and decoding (API-07/08/10K/10R). |
| autobyteus-ts/docs/llm_module_design_nodejs.md §6.1 | Updated. Model facts drive normal and cached-summary request copies. Describe reduction cost, orientation, GIF handling, bounded in-memory cache and no persisted copy (IR-003, IMP-33). |
| autobyteus-ts/docs/provider_model_catalogs.md and agent_runtime_loop_and_interrupt.md | Updated in implementation. Limits belong to model rows and apply only on send. Removed capability-only description and obsolete returned diagnostic type. No new compaction trigger. |
| GLOSSARY.md and docs/design-cases.md | Updated: send limits, prepared image and reduced copy; Case 60 records why the applied type belongs at the lower-level image-fit boundary. Kept Model Routing terms and Cases 57–59 intact. |
| DESIGN.md | No change: dependency direction and ownership rules already cover this case. |
| TESTING.md | Updated by API/E2E after CR-002. The built conversation-order importer catches Vite Worker transformation errors missed by plain Node and typechecking. Confirmed incoming icons rule retained. |
| RELEASE.md | No change. Standard dependency and release process still applies. No packaging workflow change or new native binary; no release per SR-010. |

The old sender's original-size behavior remains for models without declared limits. No display, settings, schema, persisted-data migration, or user action required. No additional documentation blockers. Continue to finalization only.
