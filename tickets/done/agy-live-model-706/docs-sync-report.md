# Docs Sync Report — agy-live-model-706 (autobyteus-706)

## Scope

- Ticket: `agy-live-model-706` (Project Task `autobyteus-706`, urgent FU-002 of autobyteus-701; it carries autobyteus-716 and autobyteus-717, which the PM closes when 706 merges). `task_size` `Medium`, `architectural_risk` `Low`, direct route; the review gates are `Not Applicable` (the code reviewer ran once as the failure-origin exception, CRR-001).
- Trigger: API/E2E `Pass` (API-REV-002, 94.3%), sent to delivery on 2026-12-03.
- Bootstrap base reference: `origin/personal` @ `ca6f2adb64`.
- Integrated base reference used for docs sync: `origin/personal` @ `ca6f2adb64` when the docs were synced (it had not moved). On resume after the beta.8 freeze, `origin/personal` @ `251999bb7f` was merged as `6928e52580` (a version field and ticket documents): no docs impact, and nothing in this report changes.
- Post-integration verification reference: `evidence/delivery/dr001-typecheck-*.log` (on `6928e52580`); the validated code is `5d93e52c86`.

## Why Docs Were Updated

- Summary: the ticket moves every test path that runs the real `agy` to one shared model with a preflight and a launch check, repairs four opt-in live AGY unit tests, and records what a person sees when a model is not offered. The one long-lived module document that names a live AGY check (`antigravity_cli_runtime.md`, the image-input check) gained a sentence on the shared model and the preflight.
- Why this should live in long-lived project docs: a person who runs the opt-in check today needs to know which model it uses and how to change it, because the model it used to name is retired.

## Long-Lived Docs Reviewed

Include the project's `DESIGN.md`, testing guideline and release guide.

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document; the ticket changes no component, owner or convention | No change | |
| `TESTING.md` | Project document; the ticket sets a convention for every live AGY test | Needs follow-up (FU-010) | It explains how live AGY suites sign in (`:389-397`) but has no rule for their model, so the next live AGY test can again hard-code or pick one. A new rule in the testing guideline is written by its owner (API/E2E); the ticket planned no change, so delivery proposes the rule in FU-010 and does not write it. The start-load wording of 701's FU-004 does not apply here: these live runs follow 701's DEC-005 and the headers of this ticket's files do not attribute it to TESTING.md (the shared helper has no load statement) |
| `RELEASE.md` | Project document; no release in this ticket | No change | |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` (the opt-in live check, about line 192) | It names the live image-input check, one of the four `AGY_LIVE=1` tests this ticket moves to the shared model | Updated | One sentence added: it runs on the shared live AGY model (`gemini-4-hydrogen-medium`, override `AGY_E2E_MODEL` only) and fails before any run when the installed `agy` does not offer it. The command was already correct. Checked against `tests/e2e/helpers/agy-live-model.ts` and the test's `beforeAll` |
| `autobyteus-server-ts/docs/modules/llm_management.md`, `multimedia_management.md`, `token_usage.md`, `autobyteus-ts/docs/*`, `provider-error-and-pricing-contract.md` | They name `gemini-3.8-flash` | No change | They describe the Gemini API (and, in `token_usage.md`, a price-less example id), not Antigravity. Whether the Gemini API still offers that model is FU-001, a different provider |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` | One added sentence | The opt-in live image-input check runs on the shared live AGY model and fails before any run when `agy` does not offer it | The check used to name a retired model; a reader must know the model and the override |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The live AGY model and its two checks | `AGY_LIVE_MODEL` (default `gemini-4-hydrogen-medium`, override `AGY_E2E_MODEL` only); `requireOfferedAgyModel` fails, never skips; `expectAgyLaunch` fails when a run, member or delegated copy is not on `antigravity_cli` with that model (a copy whose default is not offered otherwise falls back to another runtime and passes there unseen) | `requirements-doc.md` REQ-001..REQ-003, `agy-live-model.ts` header | The helper's header (code), the sentence above, and FU-010 for the rule in TESTING.md |
| What a person sees when a model is not offered | Never silent: a new run is refused with `AGY_MODEL_UNAVAILABLE`; a stopped run whose saved model is retired turns `error` with a message naming the model; a delegated copy falls back and says so in `launch_notes` and in its Settings row (no conversation notice) | `implementation-handoff.md` "Answer: What A Person Sees…", `agy-unoffered-model-user-view.e2e.test.ts` | Stays in the ticket: it answers one question and changes no product behavior |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Live AGY tests naming `gemini-3.8-flash-*`, picking "first offered", or reading `AGY_LIVE_MODEL`/`AGY_E2E_TOOL_MODEL` themselves | One constant and one override in `tests/e2e/helpers/agy-live-model.ts`; the four `AGY_LIVE=1` unit tests preflight it | The helper's header; `antigravity_cli_runtime.md` |
| The three web probes that pick their own AGY model | Not replaced here (out of scope) | FU-003 |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: one module document was updated.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize on `origin/personal`, bring the user's checkout up to date, save the record copy, clean up.
- Notes: no release (see `release-deployment-report.md`).
