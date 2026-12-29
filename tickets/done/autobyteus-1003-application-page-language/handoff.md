# Handoff — An application's page can learn the user's language

- Package: `autobyteus-1003-application-page-language`; Project Task autobyteus-1003
- Classification: `Architecture Design Complete`, `Medium` / `High` (a new message in the public contract between AutoByteus and application pages)
- Current solution revision: `SR-001`; requirements Approved, design Ready
- Handoff rule applied: Architecture Design Complete with High risk → `/architecture_reviewer`
- Next action: independent architecture review; on Pass, implementation

## The Request

Delegated by the Project Task Manager (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). The user, 2026-12-29: "the second thing is I want to support multi-language for different applications." Languages, the user's choice: "English and Chinese".

Outcome: an application's page can learn the user's language (English or zh-CN today, more possible later), so it can show its own pages in it.

Constraints:

- Applications built on an earlier SDK keep working.
- This repository is public: name no private application in code, documents, tickets or tests. Tests use invented data only.
- No release without the user's word.

Done when: merged into `personal`, verified and cleaned up, follow-ups recorded, and the Project Task Manager told what an application has to do to use it (the Solution Designer does the last).

## The Solution

AutoByteus sends the page one new message, `autobyteus.application.host.language` with `{ applicationId, iframeLaunchId, language }`, right before the start message and at each switch. The SDK gives the application `language.current()` and `language.onChange(…)` in `onBootstrapped`. A page of an earlier SDK ignores the message. Standalone, the value is the browser's language.

## Approval Basis

Approved by the Solution Designer within the direction, 2026-12-29; the user is informed in the conversation. No decision was left for the user. DEC-001 to DEC-005 are in the requirements.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1003-application-page-language`
- Branch: `codex/autobyteus-1003-application-page-language`, from `origin/personal` at `ae0a702392`
- Finalization target: `origin/personal`

## Evidence

- Chromium and WebKit probes with the published SDK 0.9.1 and with a prototype: 5 of 5 each (`evidence/`). A new key in the start message stops a page built with 0.9.1; the separate message does not.
- Prototype against the current suites: `components/applications/__tests__` 177 pass, 2 fail; frontend SDK 109 pass, 7 fail. The two failures are a `useLocalization` double without `resolvedLocale`; the seven are provider doubles without `createLanguage`. Both are in the file mapping.
- The prototype is reverted; `probes/page-language-prototype.diff.txt` keeps it.

## Known Limits

- Not run: a built node, desktop or phone app, and the web typecheck.
- The web typecheck is at its memory limit (autobyteus-1018, not started). If this change runs into it, tell the Solution Designer, who tells the Project Task Manager.
- Another team is releasing application SDK 0.10.0 (autobyteus-1020): take in `origin/personal` before touching the SDK packages.
- FU-001: the SDK's ready-made parts keep English texts. Not urgent, not sent yet.

## Documents

In `tickets/in-progress/autobyteus-1003-application-page-language/`: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `probes/`, `evidence/`.

## Evidence Decision DEC-006 (SR-002)

- Requested by API/E2E for API-01: the ticket branch's GitHub `verify` run (`.github/workflows/release-application-sdk.yml`), which it cannot start or read without GitHub access.
- Decision: delivery performs this gate before the merge. API/E2E needs no GitHub access and pushes nothing.
- API/E2E: run the `verify` job's steps in order from a fresh clone, prove AC-005 and AC-008 locally, record the GitHub runner as not tested, and name the open gate in its handoff.
- Delivery: after the Secret Gate push the ticket branch only, no tag; the push starts `verify`. Confirm it passed on the final branch commit, and record the run ID and commit. No passed run, no merge.
- Decided by the Solution Designer, 2026-12-29; the user informed in the conversation. Requirements and design unchanged.
- Handoff rule applied: Evidence Decision → `/api_e2e_engineer`

## The User's Decision DEC-007 (SR-003)

- The user asked whether an application's language should depend on AutoByteus at all, and then kept the design (words in the requirements' Document Status). The hold on API/E2E is lifted.
- Code and tests: unchanged.
- Delivery, in the docs sync: add to `docs/custom-application-development.md`, "Your page in the user's language", after its first paragraph, in these or equal words: "Your application owns its language. What AutoByteus sends is a suggestion: you decide which languages you have and which one you show, and a language setting of your own can take precedence."
- Each application's own translations are later, separate work.

## Evidence Decision DEC-009 (SR-005)

- Requested by API/E2E for API-04, 05, 07, 08 and 09 (AC-001, AC-002, AC-003, AC-005, AC-007): the Mac's load is above 20.
- Decision: run them on this Mac now; do not wait for a lower load. One heavy run at a time, capped workers, one browser probe at a time, no wait loops, no process of the user touched. Record `uptime` beside each result.
- The user's standing word, 2026-12-12 and 2026-12-15, overrides TESTING.md's threshold when the heavy run is the remaining work.
- A timing failure under load is examined as any failure (TESTING.md Rule 9); the load alone is not its cause.
- Requirements and design unchanged; no risk accepted. Rule applied: Evidence Decision → `/api_e2e_engineer`
