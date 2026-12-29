# Handoff: autobyteus-1001, An application's name in the user's language

- Result: `Architecture Design Complete`, SR-003 (answers ARCH-REV-002: AR-005). `task_size=Medium`, `architectural_risk=High` (new key in the public package contract, changed GraphQL shape).
- Route: `/architecture_reviewer` (rule: Architecture Design Complete with architectural_risk=High).
- Requested by: Project Task Manager, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`; Task autobyteus-1001 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- The user's words, 2026-12-29: "each application, the name of the application only supports English… if I switch to Chinese… the application name can also be Chinese"; "we should first work on enable the multi-language for the application name itself."
- Requirements: approved by the Solution Designer within the direction; the user is informed in the conversation.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language`, branch `codex/autobyteus-1001-application-name-language`, base and finalization target `origin/personal` (created at `1b88350f44`). Dependencies are installed. The SDK packages' `dist` is not built and is not ignored by git: build it, never commit it.

## What it does

`"translations": { "zh-CN": { "name": "…", "description": "…" } }` in `application.json`. AutoByteus shows the texts of its own language wherever its screens name the application, and changes them at once when the language is switched. Without translations nothing changes.

## Changed since SR-001

- AR-005 (SR-003) and AR-001: when the window reads the application list: one watch on the applications the list does not hold (design-spec.md, DS-003), tried in `probes/list-load-rule.diff.txt`; AC-012.
- AR-002: Key Vault → Others and the Agents page's groups sort by the shown name in AutoByteus's locale.
- AR-003: the store does not return its records.
- AR-004: `GLOSSARY.md` is in the mapping; design case 92 is in `docs/design-cases.md`.

## Please look at first

1. The contract (design-spec.md, Data Contract): one shape with the signed listing, strict language tags, older AutoByteus refuses the key.
2. `name` in the web's application store becomes the shown name; the page's start data keeps the manifest name (`manifestName`).
3. Names copied into other records are resolved in the web by application id (`nameOf`), so the window loads the application list at its start.
4. The description is included (DEC-001), which the Task left open.

## Constraints

- The repository is public: name no private application in code, documents, tickets or tests. Invented data only.
- Never the user's own AutoByteus, accounts or data.
- An application without translations behaves as today; applications built with an earlier SDK keep working.
- No release without the user's word.
- Done when: merged into `origin/personal`, verified and cleaned up, follow-ups recorded. The Project Task Manager is then told what an application must do (manifest field, SDK and AutoByteus versions).

## Evidence and open points

- Run: contract probe 21 of 21, store probe 1 of 1, list-load probes 3 of 3 and 4 of 4 with the host's 10 tests. Read only, not run: a switch does not reload an open page (AC-004 checks it).
- RISK-001: a missed place that names an application stays English (AC-005 opens each).
- Follow-ups: none.

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `design-review-report.md`, `architecture-review-revision-record.md`, `probes/`, `evidence/`, all in this folder.

Expected next: architecture re-review of SR-003.

## Receipt (2026-12-29)

`Terminal`. Checked by the Solution Designer: the merge `5cb1e0a5ed` and the records `54869095f4` are in `origin/personal`; the shared parser is used by the server and the devkit there; every evidence file the reports name exists; the 15 desktop cases pass and the Chinese Applications page was looked at. The developer document says what an application does and what older versions refuse. Worktree and branches are gone. Not released: neither `v1.5.22-beta.5` nor Application SDK `0.9.1` has it. Accepted unverified risks: none; not tested: the Electron window, a physical phone, the real computer engine, Windows, Linux. FU-001 and FU-004 go to the Project Task Manager with the result; FU-002 and FU-003 were sent before.
