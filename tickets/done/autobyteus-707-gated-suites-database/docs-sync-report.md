# Docs Sync Report — autobyteus-707 (gated suites read the database the server really opens)

## Scope

- Ticket: `autobyteus-707-gated-suites-database`; `task_size: Small`, `architectural_risk: Low`; direct route (no independent review; test-code review Not Required). A regression of autobyteus-623 found by autobyteus-688 (FU-005).
- Trigger: API/E2E's handoff after API-REV-001 Pass (code `2bfc876973`, docs `26a0871202`, API/E2E commit `2d509456c9`).
- Bootstrap base reference: `origin/personal` `f63dbee98d`.
- Integrated base reference used for docs sync: `origin/personal` `f50a80e57e` (0 commits behind at the last fetch), merged by delivery as `dda6791137` (38 commits: autobyteus-45, 696, 697, 701; clean).
- Post-integration verification reference: head `dda6791137`. The rerun plan and its results are in `release-deployment-report.md`.

## Why Docs Were Updated

- Summary: the change extracts the database naming rule into one exported function (`serverDatabasePath`) and moves gated suites onto it. It changes no behavior of a server, so no module document describes anything differently. The ticket's lesson is a design lesson (already written as Case 37 of `docs/design-cases.md` by the Solution Designer) and a testing rule (below, a follow-up for its owner).
- Why this should live in long-lived project docs: the next change to where a server stores something, and the next test that places a database file, start from the rule and the case.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` and `docs/design-cases.md` | the design rules; the ticket's design lesson | No change | Case 37 ("Moving A Stored Location's Owner Without Listing Every Reader") is already in `docs/design-cases.md`; it matches the code (`serverDatabasePath`, the vault identity check, the gated suites' literal names). |
| `TESTING.md` | the testing guideline | Needs follow-up | No rule says that a test takes a server's database path from `serverDatabasePath`, or that a changed stored location runs the gated suites that touch it first. TESTING.md is API/E2E's; recorded as FU-707-04 (not urgent). |
| `RELEASE.md` | the release guide | No change | No release; nothing about the release changes. |
| `autobyteus-server-ts/README.md`, `docs/ARCHITECTURE.md`, `docs/modules/secret_management.md` | where the database location is described (623's sync) | No change | Still accurate: `<data folder>/db/<name>.db`, named by `APP_ENV`; the refactor keeps the same path (`path.resolve(dataDir, "db", <env>.db)`; the unit test pins five `APP_ENV` cases). |
| `docs/isolated-app-instances.md`, `autobyteus-web/docs/electron_packaging.md` | mention `production.db` | No change | They describe a production data folder (a packaged app, an isolated instance with `APP_ENV` production), where the name is right. |

## Docs Updated

None. No document describes behavior this ticket changes.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One owner for a stored location | List every reader of a moved location, including identity checks and tests that compute the path themselves | `design-spec.md`, `implementation-handoff.md` | `docs/design-cases.md`, Case 37 (written by the Solution Designer; checked) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Literal `db/production.db` in gated suites; `getSqlitePath`'s inline name rule | `serverDatabasePath(dataDir, appEnv)` | `server-database-location.ts` (its comment), Case 37 |

## No-Impact Decision

- Docs impact: `No impact` on module and release documents, with the TESTING.md rule left to its owner (FU-707-04).
- Rationale: the production path of every database is unchanged; the refactor is covered by unit tests.
- Release notes: not written. Nothing is user-facing (API/E2E: "nothing user-facing; production database paths are unchanged"); the ticket only moves tests and extracts a function.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, commit, Secret Gate, push the ticket branch, merge into `personal`. No release, no Windows run (no launcher change).
- Notes: follow-ups: FU-707-01 (urgent, sent), FU-707-02, FU-707-03, and FU-707-04 (delivery).
