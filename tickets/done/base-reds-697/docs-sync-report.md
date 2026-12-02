# Docs Sync Report — autobyteus-697 (base-reds-697)

## Scope

- Ticket: `base-reds-697` (Project Task `autobyteus-697`, requested by `/project_task_manager`: the founder's rule that a failure which appeared without a ticket is its own ticket the same day). Seven items, I-1 to I-7: probes and tests that were red on the base, traced to their causes, plus one TESTING.md sentence (I-6, from autobyteus-623's FU-623-06) approved by the PM inside this Task.
- Trigger: API/E2E's handoff, `API-REV-001` `Pass` (95 %), direct route (`task_size` Medium, `architectural_risk` Low; the architecture-review, source-review and test-code-review documents are `N/A — not applicable`). Design `5c84137438` (SR-001), I-6 `99ba1dd86f`, SR-002 `ae2df317cf`, implementation `6e53f9df7b` (`IR-001`), API/E2E's report `123e025d87`.
- Bootstrap base reference: `origin/personal` `9a77fba5bc` (my autobyteus-696 record).
- Integrated base reference used for docs sync: `origin/personal` `9a77fba5bc`; nothing newer had arrived.
- Post-integration verification reference: none needed (no base commit came in); delivery's audit is `evidence/delivery/DEL-K01-audit.txt`.

## Why Docs Were Updated

- Summary: the ticket's one documentation change is its own: TESTING.md's Docker bullet now says to give every container, volume and image a run creates a name of its own and to remove each by that name when the run ends. Delivery checked it and changed nothing. The other items change test code only.
- Why this should live in long-lived project docs: the old wording told a tester to name the resources *after* the run, which cannot be followed; the rule is what makes "remove each by its name" possible and keeps a launcher test from touching resources it did not create.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `TESTING.md` (the Docker bullet under "Docker", about lines 457-461) | The ticket's own edit (I-6; API/E2E, its owner, reviewed it) | `No change` by delivery (the ticket's own edit, kept) | `git diff origin/personal HEAD -- TESTING.md` is that one bullet (4 lines changed) with REQ-003's sentence, wrapped like its neighbours; no other TESTING.md change. The PM approved the change inside the Task (`requirements-doc.md`, Document Status), so the PM rule on project rule files is met |
| `TESTING.md` (rows "Docker launcher (offline)" and "Docker launcher on Windows", Rule 11) | The ticket adds an assertion to both launchers' tests | `No change` | The rows list what the layers run, not each assertion; REQ-003 allows no other TESTING.md change. Rule 11 and the build-input list are the subject of two proposals in `release-deployment-report.md` |
| `autobyteus-server-ts/docs/modules/deepseek_harness_runtime.md` | Names `DEEPSEEK_HARNESS_COMMAND`, which two probes now pin | `No change` | The doc already says the command is the setting or `dsh`; pinning it to a not-installed path is the documented way to say "not installed" |
| `RELEASE.md`, `DESIGN.md`, `AGENTS.md` | The skill's list of project documents | `No change` | The ticket changes none (`git diff --name-only origin/personal HEAD -- . ':!tickets'` lists none); delivery changed none |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None for delivery to add |
| Other long-lived docs | A search of the Markdown outside `tickets/` for the changed probes' case IDs, the upgrade gate's setting, the launcher's database variables and the new helper | `No change` | Nothing describes them besides the DeepSeek doc above |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| (the ticket's own edit, kept) `TESTING.md` | One bullet | the order and wording of how a run names and removes the containers, volumes and images it creates | I-6 |
| (delivery) none | | | |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Naming Docker resources a test run creates | Name each one for the run, then remove each by that name when the run ends (record `docker ps -a` and `docker volume ls` before and after; no `--all`, label filters or prune) | `requirements-doc.md` (REQ-003), `source-623-follow-ups.md` (FU-623-06) | `TESTING.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The upgrade E2E's own `realOrEmpty(process.env.MESSAGE_SENDER_UPGRADE_BASE_APP?.trim() \|\| "")` | `builtFileSetting` (`tests/e2e/helpers/released-build-gate.ts`), with a unit spec | the helper's comment and its spec |
| BTR-01's "open the refused root from the run list and read its reason" assertion | the connect's code, text and close 4004, and the root's absence from the listing and the page (461 O-10a) | the probe's header comment; `solution-revision-record.md` SR-002 |

## Follow-ups from docs sync

None. The ticket's three follow-ups (FU-001 to FU-003, `follow-ups.md`: whole-probe failures in `delegated-launch-defaults-probe.mjs`' DLP-006, SIR-002 and G5-001, which this ticket's diff does not touch) are marked **sent** to `/project_task_manager` (urgent, 2026-12-02), so they are not open for delivery.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the handoff summary, the release/deployment report and the delivery revision record, then finalization and the post-merge Windows run.
- Notes: test code and one TESTING.md sentence: no release notes (nothing a user of the product sees).
