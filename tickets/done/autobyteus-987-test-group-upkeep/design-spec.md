# Design Spec: keep the test groups organized in every ticket (autobyteus-987)

## Solution And Approval Basis

- Solution revision: SR-011. Requirements: `requirements-doc.md`, approved by Ryan 2026-12-28. Separate design approval: `Not required`.
- Design status: `Ready`. Evidence: `investigation-notes.md`.
- Authorities read (2026-12-28): `references/design-principles.md`, `references/project-documents.md`, `references/ticket-scope.md`, project `DESIGN.md`. No conflict found.

## Task Size And Architectural Risk

- Size: `Medium`. Two repositories: instruction texts in 10 files, about 170 test and helper files moved, catalog lines. No product code.
- Risk: `Low`. No runtime owner, contract, stored data, security or deployment behavior changes. The check script reads the new catalog as it is, proved in a throwaway clone.
- Escalation: a moved test that needs a changed assertion, or a needed change to `scripts/test-catalog/`, returns as `Design Impact`.

## Change Scope

- **Superrepo:** `TESTING.md`, `TEST-CATALOG.md`, the moves below, and the files that name a moved path.
- **`autobyteus-agents`:** three role skills, three of their templates, the testing guideline template, `shared/ticket-scope.md`.
- **Left alone:** (first split only; all groups are covered by "All Groups" below) `tests/unit/restart-resume/runtime-account-restart.test.ts` (it tests the restart owner in `src/restart-resume`, with that folder's other tests); `tests/unit/agent-tools/agent-runtimes/` (the agent tool); the phone's account cases (phone screens).
- **Follow-ups:** FU-002 to FU-004, FU-006, FU-007. FU-005 is closed in this ticket.

## Current State

- `TESTING.md` "Keeping the catalog true" gives placement rules and "correct the description". Nothing asks whether a group is still one feature.
- The rule "a new feature gets a new group" exists and was missed for accounts (498, 959, 979) and installs (344). A rule nobody has to answer is easily passed over, so each role records an answer.
- `runtime-management` has 86 test files on three features and six runtimes.

## Use Cases And Paths

| UC | Path |
| --- | --- |
| UC-001 | Engineer plans tests → `TESTING.md` rule → group listed with `pnpm test-catalog:files <group>` → answer in the handoff's Test Impact Plan → tests, folders and catalog changed together → `pnpm check:test-catalog` |
| UC-002 | API/E2E writes its Independent Group Pick → validates → answers for the same groups in its investigation → compares with the handoff's answers → corrects the structure |
| UC-003 | Reviewer reads both tables → lists the groups' files → pass, or `Local Fix` |
| UC-004 | Engineer reads the catalog → picks the one group of the feature, and kind 10's groups |
| UC-005 | No catalog → `N/A — no test catalog`, as today |

On the direct route (Small or Medium with Low risk) there is no source review. API/E2E's own answer (UC-002) is then the second check.

## Design Health

- Posture: `Behavior Change` of the team's process, with a `Refactor` of one test group. Root cause: `Missing Invariant` (nobody must keep a group to one feature) and `File Placement Or Responsibility Drift` in `runtime-management`.
- Refactor needed now: `Yes`, that group only.
- Triggers: *Responsibility overload* (the group), answered by the split. *Ownership overlap*: the full rule lives in `TESTING.md` only; the catalog and the skills point to it.
- Deviations: none.

## Data Contract And Persisted Data

`Not Affected`. The catalog's format does not change.

## Ownership

| Owner | Decides | Does not own |
| --- | --- | --- |
| `TESTING.md` "Keeping the catalog true" | The rule: when to evaluate, the signs, what to do | Which role records what (skills) |
| `TEST-CATALOG.md` | The groups and their folders | The rule; it points to it |
| Role skills | That the role answers, and where | The project's rule |
| Templates | The table each role fills in | - |
| `shared/ticket-scope.md` | That reorganizing a group the ticket adds to belongs to the ticket | - |

Overlap check, one pass: the rule's text would otherwise stand in five places; one owner, `TESTING.md`. The skills serve every project, so they state the duty in general words and send the reader to the project's guideline.

## Texts

The final wording is in the files. It differs from the drafts below where the package team's evaluation corrected it (SR-009).

### 1. `TESTING.md`, "Keeping the catalog true"

Keep the intro sentence and the first three bullets. Replace the fourth bullet ("When a group's description no longer matches ...") with the text below. Put it before the table that follows, and give that table its own heading, `### Which layer proves the change`, because today it hangs under this section by accident.

> - A description says what the group holds. When it is wrong, first ask whether the group is wrong.
>
> **Evaluate the group every time.** Treat the test groups like code, or like the folders on your computer: they are reorganized all the time, so that each one holds exactly what its name says. For every group where your ticket adds, changes or moves tests:
>
> 1. **Existing or new group?** Put the test in an existing group only when it proves that group's feature. Otherwise make a new group.
> 2. **Look at the whole group,** not only at your test: `pnpm test-catalog:files <group>`. Is it still one feature?
> 3. **If not, reorganize it in the same ticket.** Split it, merge it with another group, rename it, move files to the group they belong to, or make or rename folders. Change `TEST-CATALOG.md` with the files.
>
> Signs that a group needs work:
>
> - Its description needs an "and" to name a second feature.
> - A change to one part of it would not need the tests of the other part.
> - It has a cluster of files about something its name does not say.
> - It grew a lot, or a ticket that picks it can run only a small part of it. Size is a reason to look, not a reason to split: a large group of one feature is right.
> - Two groups are always needed together because they are one feature.
>
> Never stretch a description to fit a second feature. Move tests without changing what they assert, and run the moved ones once. Stay with the groups your ticket touches and the groups that receive their files; another group that needs work is a follow-up. `others` is no feature: its rule is that its tests read the whole code base.
>
> Write one answer per group: "still one feature", or what you changed, with the reason. The implementation engineer writes it in the Test Impact Plan. The API/E2E engineer judges the same groups on its own, after using them, and corrects what was missed. The code reviewer checks the answers against the groups' files.

### 2. `TEST-CATALOG.md`, "How to use", "Keep it true"

Append: "Each time you add, change or move a test, evaluate its group: does it still hold exactly one feature? If not, split, merge, rename or move in the same ticket (TESTING.md, \"Keeping the catalog true\")."

### 3 to 6. The role texts in `autobyteus-agents`

The exact texts are in section 7 of [`evidence/role-texts-analysis.md`](evidence/role-texts-analysis.md). They replace the staged first draft, in the same 8 files. What they add to that draft:

- **A missing answer cannot pass.** An answer that is missing, or that the group's files contradict, is `Medium`. A `Low` finding does not fail a review.
- **A correct split is not a finding.** Moves recorded in the Group Evaluation do not count as tests changed outside the picked groups.
- **A split is complete.** The implementation engineer also moves the group's API and E2E test files; the API/E2E engineer runs them.
- **API/E2E answers at a fixed step,** before a `Pass`, also when it changed no test itself, and the reviewer checks it.
- **One form for the answer** in both records: a `### Group Evaluation` table with "Still one feature", or what was changed, and the reason.

## The Split

`evidence/scripts/try-split.py` applies these moves; `evidence/try-split.txt` lists all 38. S = `autobyteus-server-ts/tests/`, W = `autobyteus-web/`.

| Group | Test files | Holds |
| --- | --- | --- |
| `runtime-availability` (was `runtime-management`) | 28 | Which runtimes and models are offered, usage limits, sign-in checks, the Agent Runtimes page, launch checks |
| `runtime-accounts` (new) | 14 | The accounts of a runtime, their sign-ins, Switch and what running agents do at one |
| `runtime-installs` (new) | 10 | Installing and updating the runtimes, versions, a node's own installs |
| `claude-runtime`, `codex-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `antigravity-runtime` | 32 of the 86 | Each runtime's own client, launch profile and settings card |
| `llm-providers` | 1 of the 86 | Native model capacity |
| `updates` | 1 of the 86 | The per-node switch for update checks (`W/stores/capabilities/`, DEC-007) |

- **Folders that only change their catalog line:** `S/unit/runtime-management/{claude,codex,acp,grok,deepseek-harness,agent-runtime-installs,agent-runtimes}/` and `S/integration/runtime-management/{claude,codex}/`. They keep mirroring `src/runtime-management/`.
- **Shared helper that stays:** `S/unit/runtime-management/agent-runtimes/agent-runtime-status-fixtures.ts`. Files that move import it from there.
- **One rename:** `model-context-capacity.test.ts` becomes `S/unit/llm-management/services/native-model-capacity.test.ts`, after the source file it tests.

**Catalog entries:**

- `runtime-availability`: Runtimes: availability, sign-in and models. *Proves:* which runtimes are available and signed in, the models and usage limits they report, launch checks, and the Agent Runtimes page. *Needed when:* adding a runtime, or changing availability, sign-in checks, model lists, usage limits or that page. *Code:* `src/available-agent-runtimes`, `src/launch-preferences`, `src/runtime-management` (its own files and `agent-runtimes`), web files named runtimeCapabilities.
- `runtime-accounts`: Runtime accounts. *Proves:* several accounts per runtime, their sign-ins, Switch, and what running agents, teams and applications do at a Switch. *Needed when:* changes to accounts, signing in to one, or switching; pick `restart-resume` too when the stops or continuations change. *Code:* `src/runtime-management/runtime-accounts`.
- `runtime-installs`: Runtime installs and updates. *Proves:* installing and updating the agent runtimes, version order, the update offer, and a node's own installs (store, shims, rollback, the automatic switch; on a real image node in the gated container test). *Needed when:* changes to how runtimes are installed or updated, or to the image's agent runtimes. *Code:* `src/runtime-management/agent-runtime-installs`.
- `updates`: gains the folder line `autobyteus-web/stores/capabilities/`, and that folder on its *Code* line.
- Each runtime group's *Code* line gains its `src/runtime-management/<runtime>` folder.
- "Changes that reach other features", kind 10: "`runtime-availability`, every runtime group (`*-runtime`), `app-config` (launch readiness), and `runtime-accounts` when it changes how a sign-in is read or an account is chosen".

**Files that name a moved path:** `autobyteus-web/package.json` (`test:e2e:agent-runtimes-settings`), `autobyteus-server-ts/typecheck-baseline.json` (one key), `autobyteus-server-ts/docs/modules/agent_runtimes.md`, `autobyteus-server-ts/docs/modules/grok_build_runtime.md`, `autobyteus-web/docs/settings.md`, the run commands in the moved tests' headers, and the imports in the moved files, `agent-runtimes-settings-probe.mjs`, `agent-runtime-rollback-notifications.test.ts` and `agent-runtimes-resolver.test.ts`. Repeat the search before finishing.

## Removal

The group id `runtime-management` and its emptied folders. Nothing keeps the old name.

## Sequence

1. Record the results of the affected tests on the base commit.
2. Move the files, fix paths, write the catalog entries, run the check.
3. Run the same tests and compare.
4. Write the texts in both repositories.
5. The first use of the new table: this ticket's own Test Impact Plan evaluates the groups it touches.

## Tradeoffs And Risks

- **Every ticket gets a little more work:** one table row per group with changed tests, about 6 groups in a typical ticket. Accepted: Ryan asked for it every time.
- **Merge conflicts** when two tickets reorganize one group. The catalog check refuses a test left in an old folder, as it does today.
- **Needless splitting.** The rule says size alone is no reason; AC-003 tests it.
- **The two repositories merge separately.** The superrepo goes first, or both together: the skills send the reader to the project's guideline.

## Design Walk

| Walk | Result | What changed |
| --- | --- | --- |
| UC-001, replay of autobyteus-498: account tests go to a group whose name says "availability" | Fixed | Step 1 alone was the old rule that was missed; step 2 and the recorded answer were added |
| UC-002 on the direct route | Pass | API/E2E is the second check |
| UC-003 with a missing answer | Pass | `Local Fix` |
| UC-004, a change to Claude's client | Pass | `claude-runtime` holds its client tests; kind 10 still brings every runtime group for an availability change |
| UC-005 | Pass | The skill bullets keep their `N/A` sentence |
| UC-006 | Pass | Trial clone: 3749 test files before and after, 68 groups, check OK |
| Conflict with ticket scope ("old design debt is a follow-up") | Fixed | Text 6 added |

## Guidance For Implementation

- Worktrees: superrepo `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-987-test-group-upkeep`; agents `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-agents-987-test-group-upkeep`. Both on branch `codex/autobyteus-987-test-group-upkeep`.
- **The role texts (Texts 3 to 6):** the implementation engineer applies section 7 of the analysis on the agents branch and commits there (DEC-009). The commit check already points to the analysis. No package reviewer checked it, and the result says so. Merge order: the superrepo first, or both together, so that the skills never point to a rule that is not there yet.
- Never edit the main checkout of `autobyteus-agents`: the running teams read their skills from it.
- Use `git mv`. The trial script writes placeholder descriptions; use the entries above.
- Keep the texts plain and short. Small wording changes are fine when the meaning stays.

## All Groups (SR-006)

This section replaces "The Split" where the two differ: `runtime-availability` ends with 19 files, not 28. Result: 80 groups, 3749 test files; 328 change group, 143 of them move (`evidence/regroup-moves.txt`).

**How each group was judged** (`evidence/`):
1. Which product code each of the 3749 test files imports, against the code each group owns (`fit-outliers.txt`). 410 files mainly import another group's code; nearly all of them only build on it.
2. The file names of all 69 groups, read in full, for a cluster its name does not say.
3. For each candidate, 603 merges since 2026-10-01: how often the two parts change together (`cochange.txt`). Bar: DEC-012.
4. 300 browser probes and built-server tests import no product code, so step 1 says nothing about them. Their stated purpose was read instead (`stated-purpose.txt`). 19 of them state none; the code reviewer read those by case names and found one misplaced.
5. The code reviewer measured every part named in the catalog's *Code* lines (`code-review/crr-002-all-parts.txt`). My own list (`all-folders.txt`) uses a product folder only when all its tests are one group, so it leaves out 52 folders and 50 groups. Parts with fewer than four merges can't be judged this way.
6. Every part under the bar was then decided by what it is (DEC-012):
   - **Moved:** updating a node, to `nodes` (8 of 11 merges together, 1 of 11 with `updates`).
   - **Own group:** `skill-update-notices` (2 of 11 with `skills`) and `tool-list-updates` (2 of 6 with `mcp-and-tool-lists`). They change together in 5 of the 6 merges of the second, and both tell a running agent that its definition changed: `running-agent-updates`.
   - **Kept:** `agent-package-definitions` in `agent-packages` (2 of 6): it reads what a package brings, and half of its merges are sweeps over all definitions. `server-addressing` in `node-access` (2 of 6): shared address code of four features; no group changes with it in more than 4 of 6 merges, and none owns it.
   - **Kept:** the runtimes, which change together, and shared or central code that nearly every merge touches.

**New groups**

| Group | From | Share of its changes that also touch the old group |
| --- | --- | --- |
| `agent-runtimes-page` (11) | `runtime-availability` | 8 of 44 merges touch both |
| `team-org-definitions` (44) | `teams`, `orgs`, `collaboration` | 5%, 4%, 0%. Team and org definitions change together (85%), so they are one group |
| `secrets` (26) | `node-access`, `settings` | 10% |
| `integrations` (18), with the credential proxy | `node-access`, `extensions` | 17% |
| `github-connection` (11) | `extensions` | 33%; 22% with the credential proxy |
| `model-routing` (21) | `llm-providers` | 40% |
| `embeddings` (11) | `llm-providers` | 25% |
| `running-agent-updates` (15) | `skills`, `mcp-and-tool-lists` | 18%, 33% |
| `nodes` (57): node pages, updating a node, private network, own VPN | `remote-collaboration` | 38%. Node pages and private network change together (62%) |
| `run-list` (57): the web's run list and tree | `run-history` | 41% |
| `media-tools` (9) | `agent-tools`, `user-files`, `settings` | 0% |
| `person-profile` (7) | `settings`, `agent-definitions` | 33% (3 merges) |

**Tests that move to an existing group**

- `agent-tools` was grouped by layer. Its project-task tools go to `projects` (85% change together), its delegation, message and discovery tools to `collaboration` (all), and single tools to `memory`, `user-files`, `runtime-availability` and `runtime-accounts`. It keeps the tool host, the browser tools and shared results.
- Three Work Journal tests go from `antigravity-runtime` to `work-journal`, and `agy-skill-update-notice-roots` to `skills`. The blind agents found them.
- The server start and stop screens go from `settings` to `desktop-shell`, the Memory Sync card to `memory-sync`, the Notification Center to `updates`.
- Nine tests found by step 4: `model-routing-settings-probe` to `runtime-availability` (it tests only "Agent runtimes now"), `nodes-docker-address-probe` to `nodes`, the three run-settings case files and `stopped-run-model-config-graphql` to `run-settings`, `chat-draft-rows-live-probe` to `composer`, `team-reload-member-freshness-probe` to `team-org-definitions`, `message-references-every-view` to `collaboration`.

**Looked at and kept:** turn failures (91% change with `agent-runs`), memory search (55%), messages in `collaboration` (60%), application orchestration (85%), the embedded browser and Windows WSL (66%, 3 merges each). `phone` is large and one feature.

**Ids:** `teams` and `orgs` keep their ids and now say "runs" in their titles. Renaming them would move about 100 more files for no better pick.

**Moves:** files keep their folder depth, so imports of product code stay as they are. Only specifiers of moved helpers and written-out paths change.

- Ten files from the code review (CR-001): personal settings to `agent-definitions` (6 of 6 merges together, 0 of 6 with `settings`), the reading of a node's own files to `user-files` (5 of 6; 1 of 6 with `nodes`), the About page to `updates` (4 of 6; 2 of 6 with `settings`), `agent-org-role-labels-probe` to `team-org-definitions`.
- `model-routing-settings-probe` is now `agent-runtimes-now-probe`, after what it tests (CR-002).

**One principle for the runtimes:** a runtime's own CLI, sign-in and client tests are in that runtime's group; `runtime-availability` holds what is asked the same way of every runtime. Both descriptions say so.

**Rule text added:** "A test that fits two groups equally well stays where it is." One blind agent moved the Antigravity CLI test to `runtime-availability`, where the first split had just taken it from.
