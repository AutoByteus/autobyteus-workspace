# Docs Sync Report

## Scope

- Ticket: `lead-radar-application` (Task autobyteus-36); task_size Large, architectural_risk High, route Reviewed (architecture review, code review, API/E2E, test-code review)
- Trigger: CRR-007 Pass (test-code review of API/E2E round 3, API-REV-003)
- Bootstrap base reference: `origin/personal` as merged earlier into the ticket branch (merge base before this refresh `1fd5d41883`)
- Integrated base reference used for docs sync: `origin/personal` `9ffd975a3b` (v1.5.15-beta.10 version bump), merged by `f28158d1f0` (clean, no conflicts)
- Post-integration verification reference: the rerun plan in `release-deployment-report.md` (all pass except one root-only environment failure)

## Why Docs Were Updated

- Summary: this ticket changes no file outside `tickets/in-progress/lead-radar-application/` in the AutoByteus repository (`git diff --name-only origin/personal...HEAD` lists nothing else). The application lives in its own repository, `AutoByteus/autobyteus-lead-radar`, so the long-lived docs that matter are that repository's. Two were missing or short of a rule: the application repository had no release guide, and the AutoByteus release guide lacked the standing pre-merge checks the project manager set after v1.5.15-beta.9.
- Why this should live in long-lived project docs: both are rules every later release or merge follows.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| AutoByteus `DESIGN.md` | architecture of the platform | No change | No platform code changed; findings about the framework are follow-ups FU-001..FU-004, FU-005, FU-006, FU-007 in `follow-ups.md` |
| AutoByteus `TESTING.md` | testing guideline | No change | No test or layer changed. The standing rule's workspace-dependency check is a release check and is written in `RELEASE.md` |
| AutoByteus `RELEASE.md` | release guide | Proposed, not applied (the project manager asked that the finalizing commit change only the ticket folder; the release team owns this file on `personal`). Proposed text is recorded below | New bullet under Finalization Target: the whole `scripts/tests` Python family and the whole `autobyteus-server-ts/tests/architecture` folder run on the merged state before any merge into `personal`; a workspace-dependency ticket fixes the Dockerfile copy list in the same ticket and runs the two named files first; root-run chmod cases are environment failures |
| App repo `DESIGN.md` (`autobyteus-lead-radar`) | the application's rules | No change | Matches the final design (SR-009); the busy-database rule, release-file rule and listing rule are current |
| App repo `TESTING.md` | the application's testing guideline | No change | Updated by API/E2E in round 3 (seven tools, real mode, stand-in); matches the commands I read |
| App repo `README.md` | user-facing install, setup and limits (AC-012) | Updated (`49ace5c`, after API-40) | Checked against DEC-017, DEC-018 and DEC-021: it states no lead count, does not say Claude or Nebius was tested (the runtime table lists what each runtime needs; Nebius is named only as an example of a custom provider), and says no licence is chosen |
| App repo `RELEASE.md` | release guide | Created | Did not exist; written from what the repository does (`package:release`, `check.yml`, `scripts/check_secrets.sh`, DESIGN.md's release-file and listing rules) |
| `framework-evaluation.md` (AC-011) | the evaluation deliverable | No change | Present in the ticket folder (12 KB); every finding that needs platform work is in `follow-ups.md` or a proposed Task file |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| AutoByteus `RELEASE.md` | New rule | Pre-merge checks bullet (see above) | Standing rule from the project manager (relayed 2026-12-04) after FU-014 broke the beta.9 server Docker stage |
| App repo `README.md` (`49ace5c`) | Fix | Install section: Applications is off on a new node (switch it on in Server Settings); a Docker or remote node's owner installs from the desktop app connected to that node | API-40 on beta.10; the Solution Designer's request |
| App repo `LICENSE`, `package.json`, `README.md` "Licence", `RELEASE.md` (`2f1ab2f`) | Decision applied | Apache-2.0 (DEC-016, Ryan) | The user's decision |
| App repo `RELEASE.md` (commit `2775fb2`) | Created | Finalization target `origin/main`, secret gate, file-name checks, release decision (Ryan; licence and real-Tavily gate first), checks before tagging, cutting the release with `gh release create`, rollout, recovery, rollback, workflow reference | The repository had no release guide |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Application design | Created by the Solution Designer in the application repository | `design-spec.md` | App repo `DESIGN.md` (exists) |
| Application testing | Created by API/E2E | `api-e2e-coverage-investigation.md` | App repo `TESTING.md` (exists) |
| Framework findings | What the application framework lacks | `framework-evaluation.md` | Follow-ups FU-001..FU-007 (proposed Tasks), not project docs |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Runtime search mode (`search_mode`, `no_web_search`, the runtime's own web search) | Tavily required; seven app tools; no fallback | App repo `DESIGN.md`, README ("No other web search"); design SR-008 |
| App tool `read_page` | `read_web_page` (the platform refuses an app tool named like its browser tool) | design SR-009; app repo README/DESIGN.md |
| `applications/lead-radar/` inside the AutoByteus repository (in this branch's earlier history only) | The application's own repository | `handoff.md`; DEC-019 (the branch's net tree contains none of it) |

## Delivery Continuation

- Result: `Pass` for the docs sync itself
- Next delivery action: finalization is `Blocked` (see `release-deployment-report.md`)

## Proposed AutoByteus `RELEASE.md` text (not applied, per the project manager's instruction for the finalizing commit)

Add under Finalization Target, after the "Before the merge, delivery audits" bullet:

- **Checks delivery always runs on the merged state before any merge into `personal`** (source-only, no Docker; read the skipped count). The server Docker stage copies each workspace package by an explicit list in `autobyteus-server-ts/docker/Dockerfile.monorepo`, so a workspace dependency the list lacks fails the release's Docker build while other tests pass: `python3 -m unittest discover -s scripts/tests` (includes `test_install_from_lockfile.py` and `test_docker_build_context_sources.py`) and the whole `autobyteus-server-ts/tests/architecture` folder. A ticket that adds or changes a workspace dependency fixes the Dockerfile copy list in the same ticket and runs the two named files first. A process running as root fails chmod-based cases for that reason alone (for example `test_targeted_destroy_reports_partial_cleanup_when_state_delete_fails`): record them as environment failures. (A ticket that changes nothing outside its own ticket folder needs only the secret gate, as the project manager ruled for this ticket.)
