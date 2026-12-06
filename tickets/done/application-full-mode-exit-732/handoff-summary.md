# Handoff Summary — autobyteus-732 (application full-mode exit)

Paths in the other documents of this ticket were true when written, under `tickets/in-progress/application-full-mode-exit-732/`; after delivery the folder is `tickets/done/application-full-mode-exit-732/`.

## What Was Delivered

An entered application opens beside the AutoByteus navigation under a slim bar; Full screen (per visit) shows it alone with one floating AutoByteus button. Leaving never stops it, and its page stays alive while hidden, so entering again shows it as left. Running applications show in the navigation, on the collapsed strip and on their card and page. **Stop application** is the only way one ends: it ends the app's agent and team runs and its backend, and holds it stopped (also after a restart) until the user enters it again. The application page is simplified (no developer terms; agents by name; Default or Custom folder; settings). The agent and team runs an application starts are out of the user's run list and Workspaces (a Settings switch lists them), appear under the app as Agent activity and open read-only. Each application's folder is now short (`applications/<name>/`), moved once by the startup migration `20261204_application_short_folders`, and its agents work in a `workspace/` subfolder.

- `task_size`: `Large`; `architectural_risk`: `High`; route: `Code Review` (architecture review ARCH-REV-001…009; source review CRR-001…006; API/E2E test-code review CRR-007 Fail, CRR-008 Pass)
- Size: 288 files outside the ticket folder (server 173, web 111, and one each in the application contracts package, the devkit tests, `docs/` and `GLOSSARY.md`), +10 741 / −4 072 lines against the base `b441ecbb5c`, before delivery's three docs edits.
- Requirements: `requirements-doc.md` SR-002 (REQ-001…013, AC-001…011); design `design-spec.md` through SR-011.

## Integration And Final State

- Base: `origin/personal` @ `aabfedf64a` merged (`5cbbabf281`, clean). The base brought the beta v1.5.15-beta.11 version line and `RELEASE.md` text only. Earlier merge `890ce40213` (`b441ecbb5c`).
- API/E2E rounds 3 and 4 (`codex/autobyteus-732-api-e2e-r3` @ `8c3ff0bfca`, `-r4` @ `f4863b4852`) were brought in by fast-forward. The reviewers' uncommitted documents were committed with the ticket (`e60ee1caf5`).
- Product code: last change `aef781e599` (IR-004, SR-011). Nothing changed after the API/E2E validation except documents and the base's version line.
- Rerun plan for the integrated commits: nothing that runs code was reached; see the release/deployment report.

## Verification (from the evidence)

I opened the evidence for every critical criterion; the report's table lists what I saw. API/E2E: `Pass`, final confidence 95%, no category below 90%, every critical acceptance criterion directly proven, including AC-008 and ASM-001 in an isolated Electron instance of the fresh-start macOS build, the upgrade on data the base build wrote (UP-01, UP-02), AF-002 resolved with a durable test, and the whole phone probe. No criterion is accepted as unverified risk (no `DEC-*` evidence decision); nothing needed the user's own check.

## What Was Not Tested, And Why

- The migration has never run on the founder's real data (constraint of the ticket and TESTING.md; tests used synthesized data written by the base build). The founder's nodes, Lead Radar and Proofline were not touched or opened.
- Windows and Linux desktop builds and macOS signing and notarization: runners only (RELEASE.md). The Electron journey ran on macOS arm64, unsigned.
- A real model: a scripted Antigravity CLI stands in for it.
- The whole phone probe lost 7 of 119 cases to wait timeouts late in a 60-minute run at load 10 to 12; all 7 pass alone.
- Not exercised: an application folder holding only `runtime/` (a never-entered app) is left in place with a warning (C-08, by design; nothing is lost).

## Follow-Ups (for the Solution Designer to send when the ticket leaves the team)

`follow-ups.md`:

- FU-732-01 (auto-start after a restart) — not sent.
- FU-732-03 (devkit pty test `a bare Escape key before Enter`, `OSError: [Errno 5]`) — not urgent, not sent.
- FU-732-04 and FU-732-05 (base reds) — already sent to the Project Task Manager on 2026-12-06 (autobyteus-725 D10, D11).
- FU-732-06 (new, delivery) — the devkit's `dev --host studio` still prints "Reload application", an action this ticket renamed "Reload page"; two console lines. I judged it a follow-up (the ticket's criteria pass without it, and the line ships only with an SDK release); the Solution Designer may rule that it belongs to this ticket.
- C-14 (design text, the Solution Designer's): an app run from before this build shows "Untitled task" in the run history (visible only with "Show application runs" on) while the design says it shows none. Not blocking.

## Docs

`docs-sync-report.md`: updated `docs/custom-application-development.md` (the renamed action; a new section for application authors), `autobyteus-web/docs/application-bundle-iframe-contract.md` (`iframeLaunchId` per started page) and `autobyteus-server-ts/docs/modules/workspaces.md` (application folders left out of Workspaces); the rest of the docs were already updated by implementation and were checked against the code. No rule file changed.

## Release

No release was requested, and the Solution Designer's handoff says none: RELEASE.md's default is to finalize only; the change ships with the next release. A beta is available whenever the founder asks. Things a release of this ticket must carry: the migration is recorded in `released-migration-order.json` by the release script; the notes in `release-notes.md` say that going back to an older version is not supported; an Application SDK release's minimum AutoByteus version will be the first release that contains this ticket (the contracts package source changed).

## Final State

- `origin/personal`: merge `a53309f6f6` (`--no-ff` of ticket tip `afae291651` onto `aabfedf64a`; the merge tree equals the ticket tree), then a documents-only record commit on top (the hash is in the terminal message). Remote ticket branch `codex/autobyteus-732-application-full-mode-exit` @ `afae291651` stays.
- Both `Application SDK Release` verify runs passed (ticket branch, `personal`); publish is tag-only and was skipped.
- The user's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`) was fast-forwarded to the delivered `personal`; its own uncommitted files were not touched.
- No release was made.

