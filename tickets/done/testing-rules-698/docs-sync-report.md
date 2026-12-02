# Docs Sync Report — autobyteus-698 (testing-rules-698)

## Scope

- Ticket: `testing-rules-698` (Project Task `autobyteus-698`, requested by `/project_task_manager`). The ticket **is** a change to two project rule files, `TESTING.md` (T1–T8) and `RELEASE.md` (R1), applying text the Package Creator wrote in autobyteus-691. The founder delegated the decision ("I think you will understand the project the best, so you decide yes or no") and the PM decided yes (`requirements-doc.md`, Document Status).
- Trigger: API/E2E's handoff, `API-REV-001` `Pass` (96 %), direct route (`task_size` Small, `architectural_risk` Low; the architecture-review, source-review and test-code-review documents are `N/A — not applicable`). Implementation `IR-001` (`4bbf6386c6` TESTING.md, `c99c12e510` RELEASE.md, handoff `2dac396944`); API/E2E's report `3a94899606`.
- Bootstrap base reference: `origin/personal` `45d6be03be` (my autobyteus-685 Round E3 record).
- Integrated base reference used for docs sync: `origin/personal` `45d6be03be` (unmoved; the branch already contains it).
- Post-integration verification reference: none needed (no base commit came in); delivery's own checks are in `release-deployment-report.md` ("Verification") and `evidence/delivery/README.md`.

## Why Docs Were Updated

- Summary: the two rule files are the deliverable. Delivery changed neither: it checked both against the code, the repository and the team's `reusing-test-results.md`, and kept them exactly as decided.
- Why this should live in long-lived project docs: they are the project's standing rules for how later rounds and base refreshes are planned and rerun, how whole suites and the machine load are handled, and how test servers are started.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `TESTING.md` | The ticket's own change (T1–T8; API/E2E is its owner and checked the text) | `No change` by delivery (the ticket's own edit, kept) | Equals the base `45d6be03be` plus `source/TESTING.proposed.diff` (delivery re-applied the diff with `patch` and compared with `cmp`: identical). Every `pnpm` command (11), path (10) and anchor (5) in the added lines exists; the rules are numbered 1–12, unique and in order. Two facts checked in the code: vitest's default is one worker per core minus one in both packages (web `vitest` 3.2.7: `Math.max(numCpus - 1, 1)` outside watch mode, in `createForksPool` and `getDefaultThreadsCount`; server 4.1.12: API/E2E's `API-002-claims.txt`), and `--maxWorkers` is read by 3.2.7 (`vitest.config.maxWorkers`) |
| `RELEASE.md` | The ticket's own change (R1; delivery is its owner and checks R1) | `No change` by delivery (the ticket's own edit, kept) | Equals the base plus `source/RELEASE.proposed.diff`. R1 replaces "one relevant check on the merged state, and both typechecks … step 5" with "the merge's rerun plan, as TESTING.md's 'Rerun by impact' says for a base refresh: the cheap gates and the cases where the two changes meet, recorded in the delivery report". That agrees with TESTING.md's base-refresh step 1 (cheap gates) and steps 2–4 (where the two changes meet), with my skill's `reusing-test-results.md` (four groups, record the plan once) and with the skill's updated report template (field "Rerun plan for the integrated base commits"). The rest of the audit rule is unchanged (`git diff` shows one hunk, 4 added and 3 removed lines). TESTING.md's "Rerun by impact" and its base-refresh step exist where R1 points |
| `DESIGN.md`, `AGENTS.md` | The skill's list of project documents | `No change` | Not touched by the ticket (`git diff --name-only origin/personal HEAD -- . ':!tickets'` lists only `RELEASE.md` and `TESTING.md`); neither mentions the changed procedures (searched for "Rerun by impact", "step 5", "one heavy run", "both typechecks", "Rule 11", "Rule 12") |
| Other repository text that points into TESTING.md | The change removes the old step list and renumbers a rule | `No change` | No file outside the ticket cites the old steps or "Rule 11" (`git grep`); the anchors other files link to (`#test-vault`, `#environments-credentials-and-data`, `#fresh-start-build`) still match one heading each; `autobyteus-web/tests/e2e/run-history-read-budget-probe.mjs:28`, "One heavy run at a time (TESTING.md)", still holds under the new Machine load bullet |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None for delivery to add |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| (the ticket's own edits, kept) `TESTING.md` | Rules | Rerun by impact (own changes versus a base refresh, with the sets and six steps); Cheap gates and whole suites (a once-per-ticket table); Fresh-start build (what is not a build input); Machine load without waiting loops; `env -i` with an allowlist; a contract change runs its package's suite; Rule 9 (a whole-suite failure no ticket caused is reported the same day as an urgent item); Rules 11 and 12 numbered, with the receiver sentence in 12 (+116 −32 lines) | T1–T8 |
| (the ticket's own edit, kept) `RELEASE.md` | Rule | The audit rule's "new base commits" item points to the merge's rerun plan (+4 −3 lines) | R1 |
| (delivery) none | | | |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Where a base refresh's checks come from | Plan from where the base's changes and the ticket's meet (the sets own, incoming and both), not from the whole diff or `vitest --changed`, which selects nearly every test after a refresh | `source/testing-md-proposal.md` (T1), `investigation-notes.md` | `TESTING.md` "Rerun by impact" |
| Rule numbering | The base had two rules numbered 11 (the PowerShell launcher rule and the assert-what-the-product-defines rule, which delivery added in autobyteus-685 Round A, `9f39fa40e3`); the second is now Rule 12, with the receiver sentence | `investigation-notes.md` ("Numbering"), `source/testing-md-proposal.md` (T8) | `TESTING.md` Rules 11 and 12 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "Rerun by impact" as one list of six steps with "record every case … in the ticket's validation ledger" and "after a merge … also rerun both typechecks" as step 5 | Two modes: after the ticket's own changes, and after a base refresh (the sets and steps 1–6), with each stage recording its own results | `TESTING.md` "Rerun by impact" |
| RELEASE.md's "one relevant check on the merged state, and both typechecks" | The merge's rerun plan | `RELEASE.md` audit rule |
| "One heavy run at a time" | "Machine load": bounded by how runs start, never by waiting | `TESTING.md` "Environments, credentials and data" |
| A second rule numbered 11 | Rule 12 | `TESTING.md` |

## Observations (no change made, none needed)

- The Machine load bullet carries a clause about an incident ("a load of about 320 on 10 cores once stalled the keychain during an app update"). It traces to the PM's machine-load rule of 2026-12-01 (the founder's Mac at about load 320; his keychain stalled). Delivery could not check the "during an app update" detail itself. `project-documents.md` says a rule file keeps the rule rather than the incident, "with its reason when the reason helps a reader apply it"; here the incident is the reason, in one clause, in text the founder delegated and the PM approved. Delivery left it as decided and records no follow-up.
- API/E2E's minor note (step 5 names `tests/e2e/helpers/` without its package, after `autobyteus-server-ts/tests/setup/`; it exists there) stands as it is: not a finding.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the handoff summary, the release/deployment report and the delivery revision record, then finalization.
- Notes: documents only; nothing to rerun; no release notes (nothing a user of the product sees).
