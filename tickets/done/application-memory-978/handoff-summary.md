# Handoff Summary: autobyteus-978

Each application keeps its agents' memory in its own folder.

- `task_size=Large`, `architectural_risk=High`, reviewed route (architecture review, source review `CRR-004`,
  API/E2E `API-REV-002`, test-code review `CRR-005`)
- Delivery revision: `DR-001`
- Integrated state: `origin/personal` `6711554fb0` (`v1.5.22-beta.1` plus its records), merge `5677f52cec`

## What changes for the user

- An application's runs, work journals, learned knowledge, global knowledge and past-work catalogs are in
  `<data>/applications/<folder>/memory/`.
- An application's agents search only their application's memory; other agents no longer find it.
- The first start after the update moves existing application memory there. Nothing is deleted.

## Verification

Verified from the evidence; no user check was needed. AC-001 to AC-013 are proven. Details are in
`release-deployment-report.md`, "Verification".

## Limits the user should know (approved, DEC-005 and "Accepted" in the requirements)

- A conversation begun before the update on Claude Code, Antigravity, Grok Build or DeepSeek Harness can go on
  writing knowledge to the platform's folders. Claude Code stops at its next compaction.
- An older version of AutoByteus does not show the moved application runs.
- A shared agent an application uses starts with an empty folder in that application.

## Not tested

- A Windows PC; linux/amd64; the runtime stage of the server image; the phone app's screens (its server routes are
  covered).

## Release

No release was made. One is available on the user's word; the notes are in `release-notes.md`.

The new upgrade suites (`application-memory-folders-files` and `-two-nodes`) run only with
`APPLICATION_MEMORY_UPGRADE_BASE_APP` set to a built `v1.5.21` server; they are skipped without it.

## Follow-ups (`follow-ups.md`)

- Not sent yet: FU-001 (view an application's global memory), FU-008 (a changed instruction does not reach a continued
  Claude Code conversation), FU-009 (after a force-stop the move waits 15 minutes). None is urgent.
- Already sent or handled: FU-002 to FU-007.

## Commit IDs

Before the first push, delivery rewrote the author and committer of nine commits that carried this computer's name.
Content is unchanged. The ticket's documents name the old IDs; `evidence/DEL-commit-id-map.txt` maps all 26.
