# Docs Sync Report: Computers for applications (autobyteus-752)

## Scope

- Ticket: autobyteus-752, `task_size` Large, `architectural_risk` High, reviewed route
- Trigger: round 1, `/code_reviewer` CRR-003 Pass; round 2, `/api_e2e_engineer` API-REV-003 Pass (`c203a92f5a`)
- Bootstrap base reference: `origin/personal` `7d7e6b621d`
- Integrated base reference used for docs sync: round 1 `origin/personal` `dc9113da0e` (merge `1f20f02568`); round 2
  `098398976e` (merge `45a8905c9a`) and `5aa4842d0e` (merge `f25b27bd0e`, tickets only)
- Post-integration verification reference: `release-deployment-report.md`, rerun plan

## Why Docs Were Updated

- Summary: the implementation's docs pass covered the developer docs, `computers.md`, the iframe contract, the
  orchestration and gateway module docs, the node access scenarios, the SDK READMEs and the GLOSSARY. Delivery added the
  reviewers' lines and closed four server docs that still listed the page's routes, the engine's capabilities and the
  communication paths without computers.
- Why this should live in long-lived project docs: an application author must know that a removal event can be missing,
  and which versions have computers; a server maintainer must find the new page routes and the `computers` capability
  where the other routes and capabilities are listed.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | Application authors' contract | Updated | C-03 note; "Versions" bullet |
| `autobyteus-server-ts/docs/modules/computers.md` | Module owner doc | Updated | The same C-03 limit under "Accepted limits" |
| `autobyteus-server-ts/docs/modules/application_communication_model.md` | "Single source of truth" for communication paths | Updated | Three rows |
| `autobyteus-server-ts/docs/modules/application_engine.md` | Lists the worker's context capabilities | Updated | `context.computers` |
| `autobyteus-server-ts/docs/design/node_access_model.md` | "Application pages" listed three WebSockets and no computer list | Updated | NAS-70/71 were already there |
| `autobyteus-server-ts/docs/features/remote_access.md` | Lists owner actions refused to a phone | Updated | This ticket's route only; older gaps are FU-752-06 |
| `autobyteus-server-ts/docs/modules/application_orchestration.md`, `application_backend_api_gateway.md` | Changed by the implementation | No change | Accurate |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | Page base URLs | No change | Accurate |
| `autobyteus-web/docs/applications.md` | Studio's application UI | No change | No Studio renderer source changed |
| `GLOSSARY.md`, both SDK READMEs, `applications/computer-desk/README.md` | Changed by the implementation | No change | Accurate |
| `LICENSING.md` | The licensing gate failed on the new sample in round 1 | No change | Resolved by DEC-009: the sample is AGPL-3.0-only, the repository's default |
| `DESIGN.md` | Project rules | No change | PRL-1 is a proposal |
| `TESTING.md` | Project rules; § Computers | No change | Its Computers rule still holds; PRL-2 to PRL-6 are proposals |
| `RELEASE.md` | Project rules; SDK packages | No change | The SDK table row belongs to the SDK release (its step 2) |
| Public skill `autobyteus-computers` (repository `AutoByteus/autobyteus-skills`) | Refusal table (CRR-001 C-06) | Updated, not pushed | Local commit `1e8ccfc` on `codex/autobyteus-computers-752` (round 2 added `COMPUTER_REMOVED_WHILE_STARTING` and `COMPUTER_RUN_ENDED`); a pull request follows the merge here |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | Contract note | A removal in progress when AutoByteus stops gives no `COMPUTER_REMOVED`; compare with `context.computers.list()` | Residual risk C-03, read in `computer-manager.ts` |
| same | Correction | "Versions": an SDK later than 0.1.2 and an AutoByteus later than 1.5.16-beta.1; the SDK release adds the table row | The bullet pointed at a row that does not exist |
| `computers.md` | Limit | The same lost-event window | Same |
| `application_communication_model.md` | Rows | Computers (page), Computers (backend), Computer Events | Missing paths |
| `application_engine.md` | Capability | `context.computers`, its owner and error type | Missing capability |
| `node_access_model.md` | Correction | The page's computer list and fourth WebSocket, owner only | "three WebSockets" was no longer true |
| `remote_access.md` | Correction | The page computer list is an owner action | "application page routes" are no longer all open to a phone |

Round 2 (commit `dda891f69a`), after DEC-009, DEC-010 and SDK 0.1.3:

| Doc Path | What Changed | Why |
| --- | --- | --- |
| `docs/custom-application-development.md` § Computers | The sample is AGPL-3.0-only, unlike the other two; "Stop and removal" adds the deletion of a run; "Versions" says a release later than SDK 0.1.3 and AutoByteus 1.5.16-beta.2 | The licence; AC-012; 0.1.3 and v1.5.16-beta.2 were released without computers (API-R06) |
| both SDK READMEs | The sample's link says AGPL-3.0-only | The READMEs are Apache and point at the sample (CRR-007) |

The "Versions" bullet gets the concrete versions in the SDK 0.1.4 release commit, with the table row.

Also corrected, test code (CRR-003 TR-001): the live suite's header cites AC-006 instead of `TESTING.md`; the idle
loader's default and its hook's comment say 3, as the suite does.

Not done, on purpose: the unused options of `tests/fixtures/application-computers/build-package.mjs` (optional per
CRR-003). Removing them would change reviewed test code for no behavior.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Lost removal event | Events are not the list of computers; reconcile with `list()` | `code-review-report.md` C-03 | `custom-application-development.md`, `computers.md` |
| Computer paths | Page, backend and event paths, with their durability | `design-spec.md` | `application_communication_model.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| None removed | — | — |

## Delivery Continuation

- Result: `Updated`
- Next delivery action: finalize, release
- Notes: release notes are in `release-notes.md`.

## Blocked Or Escalated Follow-Up

None. The round 1 block (the sample's licence) was resolved by DEC-009.
