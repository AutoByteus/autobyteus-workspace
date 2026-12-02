# Docs Sync Report — autobyteus-623 (no test, probe or isolated launch reaches the founder's live data)

## Scope

- Ticket: `autobyteus-623-test-data-isolation`; `task_size: Large`, `architectural_risk: High`; reviewed route; urgent data safety.
- Trigger: the code reviewer's handoff after CRR-007 Pass (head `6a5935ecfb`, API-REV-001 and API-REV-002 Pass at 95%). Delivery's base refresh then found one stale expectation in the ticket's own test; implementation fixed it (IR-006), and the code reviewer passed it (CRR-008). Delivery round `DR-001`.
- Bootstrap base reference: `origin/personal` `fb5ee68322`.
- Integrated base reference used for docs sync: `origin/personal` `b624aea78f` (0 commits behind at the last fetch), integrated by two clean merges: `08b4e5c6c4` (39 commits to `45d6be03be`: autobyteus-685 Rounds E, E2, E3) and `b09ef071e7` (8 commits to `b624aea78f`: autobyteus-698, TESTING.md and RELEASE.md only).
- Post-integration verification reference: head `b3f40a1447` (fix `2874c86f79`). The rerun plan and its results are in `release-deployment-report.md` (Initial Delivery Integration Refresh).

## Why Docs Were Updated

- Summary: a server's data folder is now the one source of its database, memory and logs, and the public Docker launcher manages only its own state directory's nodes. The module and design documents that the implementation engineer updated with the code (server README, `startup_initialization_and_lazy_services.md`, `electron_packaging.md`, TESTING.md's launcher rule) were checked against the code; three documents still described the retired inputs or the old launcher behavior, and delivery fixed them.
- Why this should live in long-lived project docs: the next change to a launcher, a test helper or the server's configuration starts from these documents, not from the ticket.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | design rules (rule 11: no production branch only for tests; principle 7) | No change | The ticket follows rule 11 (no option exists only for tests) and does not alter a rule or an example. A grep for `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_DATA_DIR` finds none. |
| `TESTING.md` | the testing guideline; the ticket added the launcher rule (REQ-013) and the base added autobyteus-698's rules | No change | Both sets of rules are present after the second merge (no conflict marks). One wording point belongs to its owner: FU-623-06 (not urgent). |
| `RELEASE.md` | the release guide | No change | The ticket releases nothing and changes no release step. The base's new line (run the merge's rerun plan after new base commits) is what delivery followed. |
| `autobyteus-server-ts/docs/ARCHITECTURE.md` | line 100 said "`DB_TYPE=sqlite` with optional `DATABASE_URL` override" | Updated | Now: the database location is derived from the data folder (`<data folder>/db/<name>.db`, `<name>` by `APP_ENV`); no `DATABASE_URL` or `DB_TYPE` is read; a retired `.env` line is removed at startup. |
| `autobyteus-server-ts/docs/modules/secret_management.md` | said a running application uses `DATABASE_URL` as its only database selector (lines 14, 20, 48 to 51, 62) | Updated | The data folder is the selector; the startup step says "derive the database location from the data folder and canonicalize it". The standalone importer's passages (lines 24 to 31 and 344: its explicit `--database-url`, never a parent `DATABASE_URL`) stay: they describe the importer, which is unchanged. |
| `autobyteus-server-ts/docker/README.md` | the launcher's state section (line 266 onward) | Updated | New paragraph: a state directory manages only its own nodes (state label, names by state id, the default directory from the OS account record, one recreate on the first upgrade). |
| `autobyteus-server-ts/README.md`, `docs/design/startup_initialization_and_lazy_services.md`, `autobyteus-web/docs/electron_packaging.md` | updated by implementation with the code | No change | Checked against `app-config.ts`, `serverRuntimeEnv.ts` and the launch environment builder: accurate (the data folder as the one source; `--data-dir` only; the isolated Electron main's baseline). |
| `autobyteus-server-ts/docs/modules/codex_integration.md` (line 741) | "run it from a sanitized environment that does not inherit a real `DATABASE_URL` or `AUTOBYTEUS_MEMORY_DIR`" | No change | Still good advice for a person; the test setup now also strips them in every folder (REQ-001). |
| `autobyteus-ts/docs/llm_module_design_nodejs.md` (line 506) | "the way an ORM reads `DATABASE_URL`" | No change | A comparison about a library's vault lookup, not about the server's settings. |
| `docs/windows-prisma-sqlite-url-repair.md` | a repair note for old Windows installs whose generated `.env` held an invalid `DATABASE_URL` | No change | It describes installs of the affected earlier versions; current versions write no such line. |
| `GLOSSARY.md` | vocabulary | No change | No term of this ticket is new vocabulary for the user. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/ARCHITECTURE.md` | Correct | Database location derived from the data folder; no `DATABASE_URL`/`DB_TYPE` input | CRR-003 listed it |
| `autobyteus-server-ts/docs/modules/secret_management.md` | Correct | "One Database And One Derived Key": the data folder selects the database; test-vault sentence; startup step 1 | CRR-003 listed it |
| `autobyteus-server-ts/docker/README.md` | Add | Launcher state ownership | Implementation's IR-005 note for delivery |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The settings contract of a server's state locations | Which names are inputs, outputs or removed, and their writers and readers | `design-spec.md` (Data Contract) | `ARCHITECTURE.md`, `secret_management.md`, the server README, `startup_initialization_and_lazy_services.md` |
| Isolated test and launch rules | What a test file may see; the Electron main's baseline; no OS secret store in an isolated app; protected paths from the OS account record | `design-spec.md`, REQ-001 to 009 | `TESTING.md`, `electron_packaging.md` (written with the code; checked) |
| Launcher ownership | A state directory manages only its own nodes | `design-spec.md` (SR-005 to SR-007) | `docker/README.md` (this sync), `TESTING.md` rule on the launcher |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_MEMORY_DIR` as server inputs | The data folder (`--data-dir`) | `ARCHITECTURE.md`, `secret_management.md`, the server README |
| The launcher's union of state files and every labelled container | Ownership by state label and node files | `docker/README.md` |

## No-Impact Decision

Not used: docs impact exists (above).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification from the evidence is complete; archive the ticket, commit, Secret Gate, push the ticket branch, merge into `personal`.
- Notes: follow-ups recorded by delivery: FU-623-06 (TESTING.md wording; API/E2E's document) and FU-623-07 (no test asserts that the public launchers pass no `DB_TYPE`). Neither is urgent.
