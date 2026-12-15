# Requirements: a test-vault Tavily key for Lead Radar's real release check (autobyteus-844, PRQ-001)

## Document Status

- Status: `Approved`.
- Package: `autobyteus-844-tavily-test-vault`, part of Project Task `autobyteus-844`. Task autobyteus-847 was merged into 844 and cancelled as a separate Task by `/project_task_manager` on 2026-12-15.
- Requested by: the founder, 2026-12-15, in the Solution Designer's conversation: "why can't you do the 847 by yourself", then "merge that into your current ticket … you do it the most efficient".
- Approved by: the founder's direction above, plus 844's SR-007 (the release is part of 844) and PRQ-001 (844 requirements-doc). The Solution Designer approves within that direction.
- Basis: the other team's stopped handover (`847-handover.md`) and its probe (`847-vault-read-probe.ts.txt`).

## Problem

Before any release, Lead Radar's release rule (its `RELEASE.md`, Release Decision) needs one real search with a real Tavily key. Its live script (`tests/e2e/live/live-full-run.ts:37-38`) takes that key only from the environment variable `LEAD_RADAR_TAVILY_KEY`. This workspace allows real keys only through the test vault. The test vault has no Tavily ID. So Lead Radar 1.3.0, already built, merged and held, cannot pass its release gate.

## Use Cases

| ID | Actor | Flow | Outcome |
| --- | --- | --- | --- |
| UC-T1 | The founder, or the Solution Designer on his instruction | `pnpm test-vault setup --source <his private file>`, the file holding `AUTOBYTEUS_TEST_TAVILY_API_KEY=<key>` | The test vault holds `test.tavily.api-key`; `pnpm test-vault status` lists it; no value is printed |
| UC-T2 | Delivery | `live-full-run.ts … real` with `AUTOBYTEUS_TEST_VAULT` set | The script reads the key from the test vault and hands it only to the throwaway node's own vault; the search reaches Tavily |
| UC-T3 | Delivery or a developer | `live-full-run.ts … vault-stub` with a throwaway test vault holding a placeholder | The same read and hand-over, with Tavily stubbed: proves the path without a real key or credits |
| UC-T4 | Anyone | `secrets:import` with the alias | Refused (`IMPORT_MAPPING_INVALID`): the ID is test-only |

## Requirements

| ID | Requirement | UC |
| --- | --- | --- |
| REQ-T1 | The test vault knows a test-only secret ID `test.tavily.api-key`, with the source alias `AUTOBYTEUS_TEST_TAVILY_API_KEY`, exactly like `test.github.token` / `AUTOBYTEUS_TEST_GITHUB_TOKEN`. Only `test-vault setup` accepts the alias; no product consumer resolves the ID. | UC-T1, UC-T4 |
| REQ-T2 | Lead Radar's live script takes the Tavily key for `real` (and the new `vault-stub`) only from the test vault that `AUTOBYTEUS_TEST_VAULT` selects. `LEAD_RADAR_TAVILY_KEY` is removed, with no fallback. The key is never printed or written anywhere except the throwaway node's vault. | UC-T2, UC-T3 |
| REQ-T3 | Clear refusals, each naming what to do: no test vault selected; the vault has no Tavily entry (name the setup command and the alias line); the AutoByteus build is too old to have the reader. | UC-T2, UC-T3 |
| REQ-T4 | Lead Radar's docs (script header, `TESTING.md`, `RELEASE.md`) and AutoByteus's docs (`secret_management.md`, `GLOSSARY.md`) name the new ID, alias and mode. | all |

## Acceptance Criteria

| ID | REQ | Check | Expected |
| --- | --- | --- | --- |
| AC-T1 | REQ-T1 | Unit tests mirroring the `test.github.token` cases (catalog, alias reader) | Known and listed ID; alias accepted only by test-vault setup |
| AC-T2 | REQ-T1 | Throwaway vault in a temp folder: `test-vault setup` from a temp file with `AUTOBYTEUS_TEST_TAVILY_API_KEY=placeholder…`, then `status`; `secrets:import` of the same alias | `SECRET test.tavily.api-key`, status lists it; import refused |
| AC-T3 | REQ-T2, REQ-T3 | Lead Radar `vault-stub` live run against a server built from this branch and the throwaway vault | The stub receives `Bearer <placeholder>` (`authorizationIsKey`); the placeholder appears in no output; the search completes |
| AC-T4 | REQ-T3 | The script with no vault, with a vault without the entry, and (by test) with a reader that cannot be resolved | Each stops with its own message; nothing is sent |
| AC-T5 | REQ-T2 | After merge: the Solution Designer runs the founder's setup on his file, then `status`; delivery runs `real` once | The ID is listed; the one approved real check passes (then 844 AC-016 steps 3-4) |

## Scope

- In: the two AutoByteus additions (ID and alias, one reader entry), Lead Radar's live script and docs, the proofs above.
- Out: any product use of a Tavily key by AutoByteus; any change to Lead Radar's application code or package contents; a release of AutoByteus for this (the Lead Radar run uses a server built from `personal`).
- Constraints:
  - No real key is read or spent before AC-T5.
  - The founder's private file (`~/tavily-test-key.txt`) is never opened or printed.
  - The file is not deleted without his separate consent.
  - The approval covers one real check; a repeat needs his fresh approval.
  - Machine-load rule.
