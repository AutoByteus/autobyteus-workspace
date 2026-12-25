# Handoff Summary: autobyteus-687, usage and cost per runtime and model

## What was delivered

A run's usage is recorded for each agent runtime and model with who paid it, and the key that paid when it is known.

- **Token tab:** one row per runtime and model. API cost, the API-equivalent cost of a subscription and cost with unknown billing stand apart and are never added. Tokens without a price are counted. A Team or an Org has a table of members and a total, live.
- **Token Statistics:** by the days of use, with billing and key; Run details lists every run used in the period.
- **Prices:** missing models, Antigravity's `-low`/`-medium`/`-high` names, Codex cache writes, and a price that rises with the prompt's size chosen per call.
- **Update:** earlier usage becomes one row of its run. Nothing is changed or deleted.

## Classification and route

`task_size=Large`, `architectural_risk=High`, reviewed route: architecture review ARCH-REV-004, source review CRR-004, API/E2E API-REV-002 (95%), test-code reviews CRR-005 and CRR-006 (after the test fix API-REV-003).

## Integrated state

`origin/personal` `674938a23c` is merged, in two steps: `480382a1bb` (autobyteus-834, autobyteus-59, 1.5.21-beta.5), then the application SDK 0.6.1 and records. One conflict, `docs/design-cases.md`: a number both sides had used. The rerun plan and its results are in the release/deployment report; all pass.

## Verification

From the evidence every criterion is proven except AC-013, which was the founder's to confirm. He closed it on 2026-12-24 by asking for the beta release (requirements doc, Document Status and DEC-031). He did not say that he looked at the test copy himself.

## What the user should know

- Usage from before the update says "Billing unknown", because it was not recorded who paid. Antigravity and Grok cannot say who pays, so they stay unknown afterwards too.
- He can go back to an earlier version: 1.5.21-beta.3 was started on updated data. It shows the usage from before the update only.
- Real programs and paid models were not run. What they report is proven from recordings.
- **His screenshot is not in the repository.** `evidence/founder-1.png` showed his own workspaces and a conversation, and the repository is public. It was taken out of the ticket's unpushed commits before anything was pushed. The commit ids in the ticket's documents are therefore the old ones; `evidence/delivery/commit-ids.txt` has the pairs.

## Finalization

Merged into `origin/personal`; commits are in `release-deployment-report.md`.

## Release

One beta, on the founder's word (DEC-031). No stable release. It is out as `1.5.21-beta.6`: desktop, Android, TestFlight and server. A check before the tag first stopped it on outdated Grok 2.x tests; they were corrected and reviewed (`release-deployment-report.md`).

## Open items

- Three wording proposals for `RELEASE.md` and `TESTING.md` need the founder's agreement (`release-deployment-report.md`, Project Release Guide).
- Follow-ups FU-001 to FU-006 (`follow-ups.md`). FU-005 is in autobyteus-725; the others are not sent yet and not urgent.
- The web test `server-setting-descriptions-catalog` is red on the base too (FU-912-01).
- Spend limits are autobyteus-937. Nothing of them is built here.
