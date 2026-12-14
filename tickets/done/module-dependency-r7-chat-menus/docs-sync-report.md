# Round 7 · Docs sync · autobyteus-98 (autobyteus-100)

## DR-002 · 2026-12-14 UTC · Docs synchronized, unchanged by finalization

DEC-005 authorizes finalization only. No product or document change and no base movement since DR-001: `origin/personal` was `86b9de4161` at every fetch up to the push. The merge `10e3bea470` carries the same tree as the ticket commit `183958b435`, which holds the one path added in `chat.md`. The only text changed after the docs were written is a reworded line in the release report (a Secret Gate false positive, recorded there).

---

## DR-001 · 2026-12-14 UTC · Docs synchronized

## Scope

- Ticket: autobyteus-100, Task 98 Round 7, `module-dependency-r7-chat-menus` (the chat composer menu helpers move from `components/chat` to a `utils/chat` leaf). Small / Low, direct route plus the user's standing review rule (DEC-004): architecture review [ARCH-REV-001](design-review-report.md) Pass 10.0, code review [CRR-001](code-review-report.md) Pass 10/10 with no findings, validation [API-REV-001](api-e2e-execution-coverage-report.md) Pass 95.0%.
- Trigger: API/E2E result for validated commit `2edae06279` (product tree identical to the implementer's `f1c24425b7`), reports in `f3ddd442e9` and `f5ac7bffe6`, plus the docs-only `df50ca3e3a` (the `follow-ups.md` "Sent" cell of FU-002): the ticket head `df50ca3e3afb4ae45cc2d18a4bfcb21f39e43587`.
- Bootstrap base: `4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b`.
- Integrated base used for docs sync: `origin/personal` `86b9de4161942a96b6085bc472e8c4d4271ec715` (45 commits since bootstrap), merged in two steps without conflict: `a48c0e19cc` (base `eb703e6295`) and `584b3906e4` (base `86b9de4161`, a version bump).
- Post-integration verification: [DR-001 integration evidence](evidence/DR-001-integration.log), planned in [delivery-coverage-investigation.md](delivery-coverage-investigation.md).

## Why Docs Were Updated

The four helpers (`ChatTargetOption`, `initialsFor`, `filterTargets`, `filterWorkspaceOptions`) now live in `autobyteus-web/utils/chat/chatComposerMenus.ts`, a leaf with no import, beside the web app's other chat helpers. The file name, the exports and the behavior are unchanged. One long-lived document names the file and described it only by its bare name; the design (E7) said that is still true and that delivery's doc sync may add the path. The neighboring sentence in the same document already gives paths for sibling helpers (`components/chat/chatThinkingMenu.ts`), so the one-line edit tells a reader where to find the moved helper.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/chat.md` line 196 (the workspace menu search) | Names `filterWorkspaceOptions` and its file | **Updated by delivery** | See below. |
| `autobyteus-web/docs/chat.md` line 635 (test list) | Names the spec `chatComposerMenus.spec.ts` under `components/chat/__tests__/composer/` | No change | The spec stays where it is (DEC-003); only its import specifier changed. The path is still true. |
| `TEST-CATALOG.md` (line 258 lists the spec's folder `autobyteus-web/components/chat/__tests__/composer/` under `composer`; line 286 lists `autobyteus-web/utils/chat/` under `run-settings`) | The ticket moves a source file and changes one spec | No change | No test file is added, moved or removed; both folder entries stay valid. `pnpm check:test-catalog` passes on both merges (3,595 files, 65 groups). Blob `431a9df552da`, unchanged by the base. |
| `DESIGN.md` | The change applies "Use the smallest coherent owner and interface" (section 3: start with the existing owner, here an existing import-free chat leaf) | No change | The design applied it; no new rule, exception or owner. The guide holds no rule on folder layering, and the ticket does not add one: the direction is guarded by `pnpm check:module-cycles` (TESTING.md). Blob `ad4249ff0d27`, unchanged by the base. |
| `TESTING.md` | Rerun by impact, both typechecks, browser-probe Rule 9 | No change | Followed as written; the ticket reports record no command that stopped working. The stale probes found (FU-001, FU-002) are follow-ups, not guide errors. Blob `5e894fedd494`, unchanged. |
| `RELEASE.md`, `GLOSSARY.md` | Finalization and release rules; terms | No change | Followed as is; blobs `5c1795228add` and `f662a6390a09`, unchanged. No new term. |
| Other `autobyteus-web/docs/*.md` and the package `AGENTS.md` files | `git grep chatComposerMenus` over every Markdown file outside `tickets/` | No change | Only `chat.md` names the module (lines 196 and 635). The documents that name `components/chat/` do so for other files (`ChatNewSurface.vue`, `ChatDraftRows.vue`, `chatThinkingMenu.ts`), which did not move. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/chat.md` | One path in an existing sentence | `` `chatComposerMenus.ts` `` became `` `utils/chat/chatComposerMenus.ts` `` where the sentence says `filterWorkspaceOptions` filters the temp workspace and user workspaces by case-insensitive name or path | Says where the helper now lives; the behavior the sentence describes is unchanged |

Facts checked before the edit: `autobyteus-web/utils/chat/chatComposerMenus.ts` exists and exports `filterWorkspaceOptions`, which keeps the items whose lower-cased name or path contains the lower-cased trimmed query (and all items for a blank query), as the sentence says; `git diff --check` on the document is clean. No other long-lived document was edited by delivery.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Where pure composer-menu helpers live | Logic that both a component and a composable need, with no Vue and no import, belongs in a `utils/` leaf below both, not in the component folder: a composable that imports from `components/` makes the two folders depend on each other. The move removed `components/chat` <-> `composables/agentInput` and `components/chat` <-> `composables/chat` at depths 2 and 3 (231 to 229 and 265 to 263 reciprocal pairs, none added) | [design-spec.md](design-spec.md) (DEC-002), [investigation-notes.md](investigation-notes.md) (E1 to E4) | No guide rule is added (layering is guarded by `pnpm check:module-cycles`, TESTING.md); `chat.md` line 196 now shows the location |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `autobyteus-web/components/chat/chatComposerMenus.ts` (the helpers inside the component folder) | `autobyteus-web/utils/chat/chatComposerMenus.ts`, a 100 % rename with identical content (sha256 `8166d046...95ea` on both sides); no copy and no shim at the old path | `chat.md` line 196 and the source; API/E2E's inventory found no file outside `tickets/` that names the old path (API-03) |

## No-Impact Decision

Not used for the whole ticket: one document changed. For every other long-lived document in the table, the current text stays accurate for the reasons given.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize under DEC-005 (archive, `--no-ff` merge, push to `personal`, checkout update, cleanup). No release.
- Notes: four follow-ups in [follow-ups.md](follow-ups.md), none a docs matter: FU-001 and FU-002 (stale browser probes that fail on the base too; urgent, already sent to the Project Task Manager through the Solution Designer), FU-003 (the `filterTargets` id-only match and query trim are pinned by no spec; not urgent, the Solution Designer sends it when the ticket leaves the team), FU-004 (`pnpm test:native-input-history` red at load, Task autobyteus-827, already sent in Round 6).
