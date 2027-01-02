# Docs Sync Report: autobyteus-1097 (part A of autobyteus-937)

**Part A is delivered. Part B (budgets) is not built.**

## Scope

- Ticket: `spend-budget-per-key`, Task autobyteus-1097
- Trigger: test-code review passed (CRR-003)
- Bootstrap base reference: `6db0e7a26c`
- Integrated base reference used for docs sync: `origin/personal` `924cd714fc`, merged in `99be40c599`
- Post-integration verification reference: `evidence/delivery/integrated-reruns.txt`

## Why Docs Were Updated

- Summary: the implementation had already brought the vault, settings, token and runtime documents up to the change. Three other passages still said that usage records the key that paid.
- Why this should live in long-lived project docs: who paid is what part B builds budgets on.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/secret_management.md`, `autobyteus-web/docs/settings.md` | Main documents of the change | No change | Read the implementation's diff; agrees with the evidence |
| `agent_runtimes.md`, `deepseek_harness_runtime.md`, `evaluation_instances.md`, `llm_management.md`, `node_access_model.md`, `docs/design-cases.md` | Changed by the ticket | No change | Searched for old wording and for the removed file's name |
| `autobyteus-server-ts/docs/modules/token_usage.md` | Token usage | Updated | Two sentences |
| `autobyteus-server-ts/docs/ARCHITECTURE.md`, `GLOSSARY.md` | Describe a usage row | Updated | |
| `autobyteus-web/docs/token_meter.md` | Token tab | No change | Says "with who paid" |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `TEST-CATALOG.md` | Project documents | No change | The target did not change the first three; `check:test-catalog` passes |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `token_usage.md` | Correction | The provider organization paid; an earlier-usage row names none | It said "the key that paid" |
| `ARCHITECTURE.md` | Correction | A row is per run, runtime, model, billing and paying organization | It said "key" |
| `GLOSSARY.md` | Correction | "Runtime model" names the organization | Same |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Organization, label, key | A key can go while its organization stays | `requirements-doc.md`, `data-contract.md` | `GLOSSARY.md`, `secret_management.md` (implementation) |
| Conversion | It only adds; the old record is a backup, never read | `data-contract.md`, section 7 | `secret_management.md`, `token_usage.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `vault.keyrings`, labelled keys | `vault.provider-organizations` | `secret_management.md` |
| `key_id` in usage tables (kept, unread) | `provider_organization_id` | `token_usage.md` |
| `keyring-index-writer.ts` | `vault-records.ts`; the released form is frozen in `released-labelled-keys.ts` | No document named it |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization into `origin/personal`, no release
