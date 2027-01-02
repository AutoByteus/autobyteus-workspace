# Handoff Summary: autobyteus-1097, provider organizations in the Key Vault

**Part A (autobyteus-1097) is delivered. Part B of autobyteus-937 (budgets, spending) is not built.** The ticket folder stays in `tickets/in-progress/spend-budget-per-key` for part B.

## What was delivered

- The Key Vault holds **organizations** for each provider: the account that pays, with a name and at most one key.
- A key can be replaced or removed. The organization, its past usage and "in use" stay. Removing the organization is its own step.
- Token tab and Token Statistics name the organization that paid.
- At the first start the saved keys, a connected node's choices and past usage are converted. The conversion only adds.

## Classification and route

`task_size=Large`, `architectural_risk=High`, reviewed route: architecture review ARCH-REV-003, source review CRR-002, API/E2E API-REV-001 (96.0%), test-code review CRR-003.

## Integrated state

`origin/personal` `924cd714fc` (77 commits: autobyteus-163, autobyteus-7, 1.5.24-beta.8) is merged in `99be40c599`, cleanly. It adds no migration. The rerun plan and its results are in the release/deployment report; all pass.

## Verification

Every criterion of part A is proven from the evidence. No user check is needed.

## What to know

- **Nothing is released or deployed.** His nodes and his test node are not updated.
- **Open:** the live suites that use his test node need this version there first (`DESIGN.md` rule 9). Nodes that share a vault need the same version.
- Going back to an older version after the update is not supported; `release-notes.md` says so.
- Not run: a live provider, the packaged app's interface, platforms other than macOS arm64.
- The commit addresses were made neutral before the first push; `evidence/delivery/commit-ids.txt` has the old and new ids. Documents written by other roles name the old ones.

## Open items

- Follow-ups FU-001 and FU-002 (`follow-ups.md`), neither urgent; the Solution Designer sends them.
