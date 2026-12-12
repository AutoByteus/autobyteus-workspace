# Docs Sync Report — autobyteus-770 T-1 (Computers without Docker, macOS Apple silicon)

## Scope

- Ticket: autobyteus-770 — Computers without Docker, slice T-1 (macOS, Apple silicon). T-2 (Linux, REQ-011 / AC-010) is still planned in this ticket and waits for P-2; this is delivery round `DR-001`.
- Trigger: `/code_reviewer` handoff after the test-code review CRR-006 (Pass; source review CRR-004 Pass, 10 in every category); API/E2E `API-REV-003` Pass at 95%.
- Route: `Code Review` (`task_size` Large, `architectural_risk` High; architecture review ARCH-REV-001…005).
- Bootstrap base reference: `origin/personal` `526161cb80`.
- Integrated base reference used for docs sync: `origin/personal` `7a2d6fab58` (137 commits: autobyteus-774, -781, -779, -790, -90, Application SDK 0.2.0 and the 1.5.16-beta.5 version bump), merged into the ticket branch at `c9837276d2` with no conflicts.
- Post-integration verification reference: the rerun plan in `release-deployment-report.md` (Initial Delivery Integration Refresh), logs in `evidence/delivery/`.

## Why Docs Were Updated

- Summary: the implementation stage already rewrote the docs for the behaviour it changed (`computers.md`, `extensions.md`, `GLOSSARY.md`, `docs/custom-application-development.md`, `applications/computer-desk/README.md`, the web card's strings). Delivery read each of them against the final code (after IR-003 and the merged base) and searched the repository for the retired terms. One gap was left: the web settings doc describes the Extensions page and said nothing about the Computer Engine card or the generalised container reason.
- Why this belongs in long-lived docs: the engine contract (role `computer-engine`, contract version 3, `ctx.shortDir`, the stop order of SR-008/SR-009), the single refusal code `COMPUTER_ENGINE_UNAVAILABLE`, the removal reason `computer_engine_stopped` and the one-time cleanup migration are what later computer, extension and application work builds on.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules | No change | The ticket applies rule 13 (contract first: P-3 validated 17 of 18 steps before the design). It names no computers component. No rule is wrong or missing. |
| `TESTING.md` | Project testing guideline; the ticket's reports recorded two discrepancies | Needs follow-up (held for the founder's yes) | § Environments › **Computers** (l.493-501) still says a test creates computers with Docker and checks `docker ps -a --filter label=autobyteus.computer` on the host; under DEC-009 computers run only in the Computer Engine. § Fresh-Start Build lacks `GITHUB_REPOSITORY` and `CSC_IDENTITY_AUTO_DISCOVERY=false` for a local clone. The rule files are the founder's: proposed wording is in `release-deployment-report.md` › Proposed guide fixes, and the Solution Designer carries it to him. The live suites' own headers hold the engine setup (`computer-engine-live.e2e.test.ts`, `helpers/test-engine-host.mjs`). |
| `RELEASE.md` | Project release guide | No change by delivery (held) | Read as the finalization and release authority. One proposed fix (the extension and catalog before an app that refuses computers without it): `release-deployment-report.md` › Proposed guide fixes. |
| `GLOSSARY.md` | New terms | No change | Written by implementation and read: **Computer** (in the Computer Engine), **Computer Engine** (role, contract version 3, `COMPUTER_ENGINE_UNAVAILABLE`), **Removal reason** (`computer_engine_stopped`). The base's own glossary edits (781) came with the merge. |
| `autobyteus-server-ts/docs/modules/computers.md` | The module the engine replaced Docker Desktop in | No change | Read against the code: `ComputerEngine.release()`, `ComputerManager.engineStopping()`, `ExtensionManager.onStopping` (awaited, 5 s), the refusal rule of `ComputerEngineRole.unavailable`, `engineHostFolders`, the migration `20261211_remove_docker_desktop_computers`. Matches IR-003. |
| `autobyteus-server-ts/docs/modules/extensions.md` | Contract version 3, role `computer-engine`, `ctx.shortDir` | No change | Read against `extension-manager.ts` (`onStopping`, `unload` result, `EXTENSION_STOP_FAILED`), `server-part-host.ts` and `extension-state-store.ts` (`shortDir`). Matches. |
| `docs/custom-application-development.md` | New removal reason for applications | No change | `reason` lists `computer_engine_stopped`; the Computers section's "its own container on the user's machine" stays true. The SDK compatibility table row is the SDK release step's (RELEASE.md, Application SDK packages), not this ticket's. |
| `applications/computer-desk/README.md` | States what computers need | No change | Reads "an Apple silicon Mac with the Computer Engine installed (Settings → Extensions)". |
| `autobyteus-web/docs/settings.md` | Describes the Extensions page and its cards | Updated | Added **Extensions → Computer Engine** next to the Network providers bullet: what the card states before Install, its state text, what Off, Update and Remove do, and the container reason that now takes the extension's name. |
| Every other `*.md` and source string (`git grep` of `docker desktop` next to `computer`, and of `COMPUTER_DOCKER_UNAVAILABLE`, outside `tickets/`) | Searched for statements that computers need Docker Desktop | No change | The hits are the engine docs above, the migration's own comments and messages (it removes what the released app left in Docker Desktop), and Docker-node lines in `remote_access.md`, `docker/README.md` and the READMEs, which are about Docker nodes. No statement that computers need Docker Desktop is left. |
| `.github/release-notes/release-notes.md` | The curated notes file of a release | No change | A release-time document, written by the release step from the tickets' `release-notes.md` (RELEASE.md, Cutting The Release and Beta notes with a user action); this ticket's `release-notes.md` carries the `## What you need to do` section for it. No release is cut here. |
| `autobyteus-skills` repository: `autobyteus-computers/SKILL.md` (branch `codex/autobyteus-770-computer-engine`, `6145f6a`) | The agents' refusal table | Updated by implementation; merged by delivery | The `COMPUTER_ENGINE_UNAVAILABLE` row, the platform row, the shared-folder roots, `COMPUTER_START_FAILED` and the removal sentence. A second repository: its pull request is in `release-deployment-report.md`. |
| `docs/design-cases.md` | The Solution Designer's record | Not touched | This ticket added no case; delivery neither writes nor edits cases. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` | Addition | One bullet, "Extensions → Computer Engine" (`ExtensionCard.vue`, autobyteus-770), after the Network providers bullet | The page's card for the engine, its states, the lifecycle effect of Off, Update and Remove, and the container text (`extensions.card.notAvailableContainer`, now `{{name}}`) were documented nowhere in the web docs |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One engine for computers: the role `computer-engine` and its two actions | Core never imports the package; `start {hostFolders}` answers `{dockerCommand, dockerHost, dockerConfig}`; one owner of engine calls | `design-spec.md` C-1…C-4, DS-001 | `computers.md` › The Computer Engine; `extensions.md` (role section) |
| Stop order (SR-008, SR-009) | Listeners before the stop, awaited and bounded; `release()` at once, outside the queue; the package's stop cancels a start; Remove and Update only after a finished stop | `solution-revision-record.md` SR-008/SR-009, `design-spec.md` DS-004 | `computers.md`, `extensions.md` |
| Lima's 104-byte socket path limit | The machine lives in `ctx.shortDir` (`<app data>/vm/<6 hex>`), which is why account names over 34 characters are refused at Install | SR-007 | `extensions.md` (`ctx.shortDir`) |
| The refusal rule | The first rule that applies, and which codes mean what | `design-spec.md` C-3 | `computers.md`; the skill's table |
| The one-time cleanup | What `20261211_remove_docker_desktop_computers` removes and what it leaves (folders, Docker nodes, other containers) | `design-spec.md` C-4 | `computers.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Docker Desktop as the computers' engine; `computer-platform.ts`'s Docker Desktop gate; `COMPUTER_DOCKER_UNAVAILABLE` | `ComputerEngine` / `ComputerEngineRole`; `COMPUTER_ENGINE_UNAVAILABLE` (and `COMPUTER_PLATFORM_NOT_SUPPORTED` with the reason) | `computers.md` › The Computer Engine; the skill's refusal table |
| The start sweep's removal of this node's computers through Docker Desktop at every start | The engine's own start removes the containers this node left in it; a sealed migration cleans Docker Desktop once | `computers.md` |
| "The host removes the container at start" (CMP-07, CFA-08 as written in 739/752) | "The engine's next start removes it" (DS-006) | `computers.md`; the live suites' headers |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, release notes (written), finalization after the PM lifts the merge hold, the extensions and skills repositories, cleanup.
- Notes: problems found outside this ticket are in `follow-ups.md` (FU-770-01…07); none was found by this docs sync. The two TESTING.md discrepancies above are recorded by API/E2E and held for the founder; they are not new follow-ups.
