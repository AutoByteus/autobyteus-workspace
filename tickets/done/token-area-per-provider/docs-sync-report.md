# Docs Sync Report: token-area-per-provider (autobyteus-687)

## Scope

- Ticket: `token-area-per-provider`, Project Task autobyteus-687
- Trigger: test-code review passed (CRR-005)
- Bootstrap base reference: `13324d3376` (last base merged before delivery)
- Integrated base reference used for docs sync: `origin/personal` `480382a1bb`, merged in `40308ace20` (now `de68201ebe`)
- Post-integration verification reference: `evidence/delivery/integrated-reruns.txt`

## Why Docs Were Updated

- Summary: the implementation had already rewritten the two main token documents. Eight passages elsewhere still described the state before this ticket.
- Why this should live in long-lived project docs: which table is the authority for usage, and which runtime reports what, decide later work on limits (autobyteus-937).

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/token_usage.md` | Main server document | No change | Rewritten by the implementation; agrees with the code read |
| `autobyteus-web/docs/token_meter.md` | Main page document | No change | Same |
| `autobyteus-server-ts/docs/modules/agent_orgs.md`, `standalone_agent_run_root.md`, `autobyteus-web/docs/agent_execution_architecture.md`, `GLOSSARY.md` | Changed by the ticket | No change | Correct after the merge |
| `docs/design-cases.md` | Conflict in the merge | Updated | This ticket's case is 68; autobyteus-834 holds 65 to 67 |
| `autobyteus-server-ts/docs/ARCHITECTURE.md`, `docs/modules/README.md` | Name the authority for usage | Updated | |
| `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md` | Names the usage messages | Updated | |
| `autobyteus-ts/docs/llm_module_design.md`, `llm_module_design_nodejs.md`, `provider_model_catalogs.md` | Say what Codex reports | Updated | |
| `autobyteus-web/README.md` | Describes the Token tab | Updated | |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `TEST-CATALOG.md` | Project documents | No change | No rule in them is touched by this ticket; `check:test-catalog` passes |

No name that this ticket removed from the code is left in a long-lived document (65 names searched).

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `ARCHITECTURE.md`, `modules/README.md` | Correction | The authority is one row per run and runtime model, `token_usage_run_runtime_models` | They named the run record |
| `agent_websocket_streaming_protocol.md` | Correction, addition | A member's `TOKEN_USAGE_UPDATED` is its own summary; `RUN_USAGE_CHANGED` on `/ws/run-status` and what a client does with it | The notice was not in the protocol document |
| The three `autobyteus-ts` documents | Correction | Newer Codex versions report `cacheWriteInputTokens`, and the server maps it | They said that Codex reports no cache writes |
| `autobyteus-server-ts/docs/modules/grok_build_runtime.md` | Correction (second round) | The calls that Grok 2.x names in its turn report are counted, and the average call chooses the price tier | It still said "no call count" and that a long turn can get a higher tier |
| `autobyteus-web/README.md` | Addition | What the Token tab shows besides TPS | Only TPS was described |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Runtime model, billing, earlier usage | The unit in which usage is recorded and who paid | `data-contract.md` | `token_usage.md`, `GLOSSARY.md` |
| One seen-set for two readers | A page adds up nothing; a value with a revision instead | `design-spec.md` | `docs/design-cases.md`, Case 68 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Usage columns of `token_usage_run_records` (kept, unread) | `token_usage_run_runtime_models` | `token_usage.md`, Scope |
| Sums made in the page | The server's sums, `RUN_USAGE_CHANGED` | `token_usage.md`, `token_meter.md` |
| `mixed` cost status | Separate amounts per kind of billing | `token_usage.md`, `token_meter.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the founder's check (AC-013), then finalization
