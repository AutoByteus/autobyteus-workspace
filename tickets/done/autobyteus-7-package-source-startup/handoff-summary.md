# Handoff Summary — autobyteus-7

## What Changed

- Removing an agent package also removes the unused skill links AutoByteus made to it in saved workspaces and the temporary one.
- A start refused by an old link shows the old and the new location, the skills and **Use new location**.
- A start refused because another agent still uses the old copy names that agent.

## Classification And Route

- `task_size`: Medium. `architectural_risk`: High.
- Route: reviewed (architecture review, source review, API/E2E, test-code review).

## Integrated State

- Branch `fix/autobyteus-7-package-source-startup`; product code `2a91edf235`, later commits are tests and ticket documents.
- Base `origin/personal` `6db0e7a26c`, checked at delivery start: no new commits, so nothing was rerun.

## Verification (from the evidence)

- Judgement: sufficient. AC-001 to AC-009 are each proven; final confidence 96%.
- No user check needed. No accepted unverified risk (`DEC-*`).
- Opened: `api-e2e-execution-coverage-report.md`; the step logs of API-21 to API-26; the E2E, unit and live-CLI logs; the removal tests for AC-003; all 28 screenshots (also checked for private paths).

## Not Tested

- macOS and Windows builds (a fresh-container Linux x64 release build passed).
- A real start on the DeepSeek harness (not installed here).
- The `ALL_INSTALLED` variant of the in-use refusal is proven by unit test only.

## For The User (the second computer)

- Agents left open when AutoByteus was forced to quit come back after the restart and keep their old links. Removing the package keeps those links, and the next start of that skill is refused, naming the agent. Stop the agents shown as running before removing the package, or follow the message.
- If the package was moved before updating, the chat shows nothing until a message is sent; then the card with the button appears.
- A refused start in a new or continued single-agent chat loses the typed message; type it again (FU-002).

## Open, Not Blocking

- CR-002 (Low): a return value nobody reads in `old-workspace-skill-links.ts`.
- `follow-ups.md`: FU-001 to FU-006, none urgent, not yet sent.

## Release

- Decided: beta after the merge (user, 2027-01-02, `requirements-doc.md` "Delivery Required By The Task"). No stable release.
- `/project_task_manager` was told before the merge and the tag.
- Released: `v1.5.24-beta.8` (commit `48733a5f14`). All four pipelines passed; 30 files published; details in `release-deployment-report.md`.
- The desktop app offers it where **Settings > Updates > Receive beta updates** is on.
