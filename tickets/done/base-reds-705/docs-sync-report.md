# Docs Sync Report — autobyteus-705 (base-reds-705)

## Scope

- Ticket: `base-reds-705` (Project Task `autobyteus-705`, requested by `/project_task_manager`): the three whole-probe failures autobyteus-697 found and sent as urgent (FU-001 DLP-006, FU-002 SIR-002, FU-003 G5-001 of `delegated-launch-defaults-probe.mjs`), each traced to its commit and decided: one **product defect** (the server's `.env` writer, SIR-002) and two **probe defects** (DLP-006, G5-001).
- Trigger: API/E2E's handoff, `API-REV-001` `Pass` (96 %), direct route (`task_size` Medium, `architectural_risk` Low; the architecture-review, source-review and test-code-review documents are `N/A — not applicable`). Implementation `IR-001` (`5f7b4203a9`); designs SR-001 and SR-002 (the product fix, accepted, reported to the PM at once); API/E2E's `75856940be` and `e4350c47b1`.
- Bootstrap base reference: `origin/personal` `f63dbee98d` (my autobyteus-697 record).
- Integrated base reference used for docs sync: `origin/personal` `f50a80e57e` (autobyteus-701 and the application SDK publishing), merged into the delivery branch as `7cb870756e`.
- Post-integration verification reference: `evidence/delivery/` (`DEL-L01` to `DEL-L04`) and the rerun plan in `release-deployment-report.md`.

## Why Docs Were Updated

- Summary: the fix changes what the server does to a user's `.env` file, and no long-lived doc said what the writer guarantees. `autobyteus-server-ts/docs/PROJECT_OVERVIEW.md`'s "Configuration Model" now says it: one shared helper writes the `.env`, a write changes only the lines of the key it sets or removes, and an appended setting follows the file's own convention so that removing it gives the original bytes back.
- Why this should live in long-lived project docs: a later change to `AppConfig`, the retired-settings cleanup or a migration must keep the writer's contract, and the sealed migration `peers-to-node-keys` shows what happens when a second writer does not.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/PROJECT_OVERVIEW.md` ("Configuration Model") | Describes what `AppConfig` owns and its important behavior | `Updated` | Added one bullet: the writer (`src/config/environment-assignment-lines.ts`), its users (`AppConfig`'s set and delete, the cleanup of retired location settings, the speech-model migration; checked in `environment-assignment-file.ts`, `app-config.ts:508` and `:538`, `retired-speech-model-selection.ts`), the "only the key's own line changes" rule, the in-place replacement of a key the user wrote, and the append convention that makes add-then-remove exact |
| `autobyteus-server-ts/docs/modules/llm_management.md` (the Qwen paragraph) | Says the strict write path "reuses the latest-base shared assignment-line parser" | `No change` | Still true: the parser (`assignmentName`, `linesWithEndings`) is unchanged; only the append and the removal changed |
| `autobyteus-server-ts/docs/ARCHITECTURE.md` (database location bullet) | Mentions the data folder's `.env` for 623 | `No change` | Not about line endings |
| `TESTING.md`, `RELEASE.md`, `DESIGN.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` | The ticket changes none (`git diff --name-only origin/personal HEAD -- . ':!tickets'` lists none); delivery changed none |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None for delivery to add |
| Other long-lived docs | A search of the Markdown outside `tickets/` for the helper, `.env` line endings, `deleteServerSetting` and `updateServerSetting` | `No change` | Nothing else describes the writer's output; the web's `settings.md` describes the toggles that save through `updateServerSetting`, not the file's bytes |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/PROJECT_OVERVIEW.md` | Added a bullet (+9 lines) | the `.env` writer's contract | the ticket's changed behavior had no doc |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The `.env` writer | Append and removal are exact inverses; only the key's own line changes; every other byte stays; a removed unterminated last line also takes back the ending before it (the one its append added). A user's own unterminated last line removed the same way takes that separator with it: the one reading that the design accepted (`implementation-handoff.md`, AC-004 note) | `solution-revision-record.md` (SR-002 and addenda), `implementation-handoff.md`, `evidence/api-e2e/API-002-env-roundtrip/` | `PROJECT_OVERVIEW.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| An append without a final ending, and a removal that left the ending before a removed last line | An append in the file's own convention, and a removal that takes back the ending its append added | `PROJECT_OVERVIEW.md`; the helper's own comments and spec |
| The probe's `stripToPreChangeShape` deleting each member's `launchConfiguration` (DLP-006) | The member keeps its Team's launch, as the upgrade gives it (`own-file-completion.ts`) | the probe's comment |
| The probe's `openTeamRun` expanding only the first definition row (G5-001) | It expands every collapsed row of the Team | the probe's comment |

## Follow-ups from docs sync

None added. The ticket's own rows (`follow-ups.md`): **FU-001** (not urgent, open: `mcps.json`'s writes drop a user's other top-level keys and normalize the file; the sealed `peers-to-node-keys` migration's one-time trailing-ending effect, which stays as released and has its line in the release notes) and **FU-002** (urgent: the two MCP vault E2E files fail on the base with `SECRET_VAULT_UNAVAILABLE`; marked **sent** to the PM, placed in autobyteus-707, so not open for delivery).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the handoff summary, the release/deployment report and the delivery revision record, then finalization.
- Notes: the fix is user-visible (the user's `.env` bytes), so delivery wrote `release-notes.md`, including the line the PM asked for about the released migration.
