# Handoff — autobyteus-839: Architecture Design Complete

- Package: `autobyteus-839-testing-everywhere`. Task autobyteus-839, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the founder.
- Classification: `Architecture Design Complete`, `task_size` **Medium**, `architectural_risk` **Low** (design-spec.md, Task Size And Architectural Risk). The route is direct implementation (handoff rule: Small/Medium with Low → `/implementation_engineer`).
- Solution revision: SR-002. Requirements approved by the founder on 2026-12-14 (SR-001, "…I trust your solution go ahead"). The design is within that approval.

## Original request

The founder (2026-12-14): unify how testing is done. Lead Radar, Proofline and the website get the main product's testing approach (autobyteus-823): a test catalog, the same steps and words, slow suites chosen by group. Done when the three repositories' testing guides follow it, merged on each `main`. No release without his word.

## Documents (absolute paths)

- Requirements: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere/requirements-doc.md`
- Investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere/investigation-notes.md`
- Design spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere/design-spec.md`
- Solution revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere/solution-revision-record.md`
- Approved proposal: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere/testing-approach-proposal.md`
- Follow-ups: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere/follow-ups.md` (FU-001, FU-002; not this ticket's)
- Investigation evidence (layer timings): `…/autobyteus-839-testing-everywhere/evidence/investigation/`
- Reference to port: the main product's `scripts/test-catalog/catalog.mjs` and `catalog.test.mjs`, `TEST-CATALOG.md` and `TESTING.md` lines 111–186 and 309–314 in the superrepo worktree above.

## Workspaces (each branch `codex/autobyteus-839-testing` from `origin/main`)

| Repository | Worktree | Base | Visibility |
| --- | --- | --- | --- |
| Lead Radar (`AutoByteus/autobyteus-lead-radar`) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-lead-radar` | `93fdd25` | public |
| Proofline (`AutoByteus/autobyteus-proofline`) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-proofline` | `bed662f` | public |
| Website (`AutoByteus/autobyteus-com-workspace`, its own AutoByteus Website Project) | `/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/autobyteus-839-testing` | `5827380` | private |

The ticket documents live on `codex/autobyteus-839-testing-everywhere` (superrepo, from `origin/personal` `90f0c0c3df`). Dependencies are installed in all three worktrees. The website has `.nuxt` and `.output` from the investigation; rebuild before using them.

## What to build

The design spec has the details: the change inventory per repository, the groups, "Changes that reach other features", the TESTING.md texts (Appendices A and B), and the change sequence with its before/after evidence. In short, per repository:
- a `TEST-CATALOG.md` in the main product's format;
- every test file moved into `<layer folder>/<group>/` (moves and relative paths only);
- a reader and the check in `<test root>/others/`, run by the normal test command;
- the runner selection (Proofline `package.json` `test`/`test:live`; website `vitest.config.ts` `include`);
- TESTING.md sections in the main product's words, the "What Runs" rule and the replaced slow-suite rules;
- the moved paths in `DESIGN.md`, `RELEASE.md` and `README.md`;
- the website `RELEASE.md` line for the whole browser run before a tag.

## Constraints

- No test deleted and no assertion changed (REQ-006). If a moved test needs more than a path fix, stop and return a Design Impact.
- Lead Radar and Proofline are public: add nothing private (no private repository path, account, key, internal ticket path or ID) (REQ-007).
- No tag, release or deployment (REQ-008). The website's `RELEASE.md` says "Commit only when the user says so" for its finalization. The founder approved the change, but delivery confirms before the final merge.
- **Proofline on macOS:** never run `npm test` with a scratch `HOME` while a browser is reachable. `test/helpers/browser.js` lacks `--use-mock-keychain --password-store=basic`, so a keychain dialog opens on the founder's screen and the run hangs (autobyteus-830 FU-006; out of scope here). Use the normal `HOME`, Chrome through `CHROME_BIN` and a short `TMPDIR`. Run fresh-start runs without a browser (design-spec, Change Sequence step 7).
- Real provider keys only through `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`, never from `.env` files or the environment (none is needed here). Never test against the founder's running AutoByteus or `~/.autobyteus`. Run one heavy run at a time on this Mac (the website browser layer, about 26 min, is heavy; this ticket needs only `vitest list` for it). Stop what you start. Delete only files you created, by exact name.
- Out of scope: product source, the role skills, the main product, Proofline's keychain flags, FU-001 and FU-002.

## Open risks

- Node 24 support for `test/!(live)/**/*.test.js` is not probed (Node 22 is probed; CI and the engines use 22).
- A self-relative path in a slow suite that `vitest list` does not execute. Grep every moved file (design-spec, Risks).

## Expected output

The implementation handoff with Checks Run: before/after counts and names for every layer, the refusal mutations (AC-002), and the public-diff search (AC-006). Its Test Impact Plan may be `N/A` for this ticket (it creates the catalogs), or follow the new catalogs. Then the team's normal route.

## Route

`get_handoff_rules` (2026-12-14): Medium/Low → `/implementation_engineer`. Sent there.
