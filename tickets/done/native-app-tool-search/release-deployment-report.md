# Delivery / Release / Deployment Report

Ticket `native-app-tool-search` (Project Task `autobyteus-54`), delivery round `DR-001`. `task_size` `Medium`, `architectural_risk` `Low`, route `Direct Low-Risk` (no architecture review, no source review, no test-code review: all `Not Applicable`).

## Release / Publication / Deployment Scope

Repository finalization only: merge into `origin/personal`. **No release, publication or deployment** (see Release Decision). Nothing is deployed: the change is library and server source on the native AutoByteus runtime, shipped by the next release.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, read from `origin/personal` `c0f7cfe7b0` (the guide in the ticket worktree after the base merge `6c0036cffc`). Sections used: Finalization Target, Secret Gate, Release Decision, Checks Before Tagging (artifact hygiene, licensing).
- Deviations from the guide and why:
  1. The guide's finalization example names the ticket branch `codex/<ticket-name>` and the user's main checkout `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`. This ticket's branch is `autobyteus-54-native-app-tool-search` (named by the bootstrap) and the user's checkout on this node is `/home/autobyteus/workspace/autobyteus-workspace`. The steps are the guide's, with those names.
  2. The ticket branch was **not pushed** to `origin`: the bootstrap set `branch.autobyteus-54-native-app-tool-search.pushRemote = no_push`. The guide's order (push the ticket branch, then merge) only matters for the Secret Gate "before the first push"; the gate ran on the ticket range and again on the merged state before the one push (`personal`). No remote ticket branch exists, so no remote branch cleanup.
  3. The guide's "delivery audits; it does not redo" holds: no suite was rerun beyond the base-refresh plan below; the ticket's own results stand.
- Proposed guide fixes, and whether the user agreed: (a) `Finalization Target` could say that the ticket branch name and the user's checkout path are the ones the bootstrap recorded, not fixed names (`codex/<ticket-name>`, a macOS path) — not changed, the guide is the project's; the user has not been asked. (b) none else.

## Handoff Summary

- Handoff summary artifact: `tickets/done/native-app-tool-search/handoff-summary.md` (written in `tickets/in-progress/`, archived with the final commit)
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/done/native-app-tool-search/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: this is the ticket's only delivery round; nothing remains open in it.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `8340b9069a`
- Latest tracked remote base reference checked: `origin/personal` `c0f7cfe7b0` (fetched at the start of delivery, 2026-12-04; fetched again before the push, below)
- Base advanced since bootstrap or previous refresh: `Yes` (48 commits; no earlier refresh)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (nothing uncommitted besides git-ignored-by-intent build output: the untracked `*/dist/` folders, never staged; no reviewer documents on this route)
- Integration method: `Merge` (`git merge --no-ff origin/personal`, one merge commit `6c0036cffc`)
- Integration result: `Completed`, no conflict. Overlap computed before the merge: this ticket changed 16 files outside `tickets/` (2 docs, 8 source, 6 test files), the base changed 64; `comm -12` of the two lists is empty.
- Rerun plan for the integrated base commits (TESTING.md "Rerun by impact"): merge commit `6c0036cffc`; validated before it `955b808a05` (API/E2E `API-REV-001`). All commands ran from the worktree root, serially, one log per step (`evidence/DEL-01` … `DEL-10`).
  - **Sets.** Own (`8340b9069a`..`955b808a05`, outside `tickets/`): the 16 files above. Incoming (`955b808a05`..`6c0036cffc`, outside `tickets/`): 64 files, of which: the application devkit (new `config` command and engine boundary), `autobyteus-server-ts/src/application-orchestration`, `application-storage` (new `open-application-database.ts`), `application-platform/configuration`, `application-engine`, `standalone-application-host` (two new files, `start-standalone-application-host.ts` reduced), `startup/migrations.ts` (an `output` option), `index.ts`; web: application setup components and localization; docs: `DESIGN.md`, `GLOSSARY.md`, `TESTING.md` (one line), `docs/design-cases.md`, `docs/custom-application-development.md`, `applications.md`, web `applications.md`; `pnpm-lock.yaml` (one added workspace link in the web importer; no external dependency version). No `autobyteus-ts` source, no contract package, no GraphQL operation or generated type, no `tests/setup`, `tests/e2e/helpers` or `test-support`, no Prisma schema or migration file changed on the base. Both: none; conflicts resolved by hand: none.
  - **Step 1, cheap gates.** `pnpm install --frozen-lockfile --offline` (the lockfile moved): exit 0, `DEL-01`. `pnpm -C autobyteus-server-ts typecheck`: `production errors: 0; test-file errors: 925 in 291 files (baseline 925 in 291 files)`, `PASS`, `DEL-02`. `pnpm -C autobyteus-web typecheck`: `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS`, `DEL-03`. Not run, by the rule: `codegen:check` (no GraphQL operation or generated file on either side), `check:contract-dist` (no contract package on either side).
  - **Step 2, tests of both sets, and files resolved by hand:** none exist.
  - **Step 3, this ticket's own tests that exercise an incoming file.** The server was rebuilt first (`pnpm -C autobyteus-server-ts build`, exit 0, `DEL-04`): the gated E2E starts the built standalone application host, whose files the base changed (`start-standalone-application-host.ts`, the new standalone configuration and data-dir files, `application-storage`, `application-orchestration`). `native-application-tool-search.e2e.test.ts` under `env -i` with its gate: `NAT-1` … `NAT-4` pass, `Tests  4 passed (4)` (`DEL-08`). The ticket's own unit files are cheap, so all ran: library `tests/unit/agent/tool-search`, `tests/unit/agent/loop`, `base-tool.test.ts`, `tests/unit/agent/context`: `Test Files  21 passed (21)`, `Tests  168 passed (168)` (`DEL-05`); server `tests/unit/agent-execution/backends/autobyteus` and `tests/unit/application-agent-tools`: `13 passed`, `Tests  118 passed (118)` (`DEL-06`).
  - **Step 4, incoming tests that exercise a file this ticket changed.** The incoming tests that read or drive source in the changed areas: `tests/architecture/application-database-opens.test.ts` (reads source text across `src`): the whole `tests/architecture` folder ran, `Test Files  15 passed (15)`, `Tests  75 passed (75)` (`DEL-07`, at `--testTimeout=60000`, as the folder is slow under load). The other incoming tests (orchestration, storage, `open-application-database`, the standalone host lifecycle unit, the configuration integration and E2E files, the web specs) drive code the ticket does not touch and do not reach `AgentToolSearch`, the loop phases, `BaseTool` or `application-agent-tool.ts`: they stand with their own ticket's results.
  - **Step 5, a layer's way of running changed.** The one lockfile line is a workspace link in the web importer, not a dependency version, and no helper, setup, `tsconfig`, `vitest` or Prisma file changed; the rule's "all of the ticket's own tests in the layer" is covered anyway: every own test of the library and of the server's unit and gated-E2E layers ran (above), plus the existing real-node file `autobyteus-native-tool-search.e2e.test.ts` (`NTS-E2E-001…005`, `Tests  1 passed (1)`, `DEL-09`), which exercises the same request bytes and search path (cheap, run for the real-node view of AC-006).
  - **Step 6, lists both sides add to.** Phone-probe case IDs, the released-migration order file: neither side added to them. The numbered rules of `TESTING.md` and `DESIGN.md` (`grep -nE '^[0-9]+\. \*\*'` for duplicates): none; this ticket edited neither file.
  - **Stands, not rerun:** API/E2E's live runs `API-11`/`API-12` (qwen, gemma), the mutation controls `API-10-NEG`, the whole unit, integration and E2E suite runs (`API-05`, `API-06`, `API-08`) with their out-of-scope failures (`FU-005`…`FU-011`), the web guards (`API-16`; the base changed web source that its own ticket checked), the integration suite, the implementation's checks (`IMP-*`). Nothing the base brought in reaches what these exercise: no `autobyteus-ts` source, none of the shared gateway, validator or runtime backends changed on the base.
  - **Comment-only edit by delivery** (`tool-phase.ts`, the comment above `withArgumentsHelp`; docs-sync report): `tsc --noEmit -p tsconfig.build.json` exit 0 and the library set above again, `Tests  168 passed (168)` (`DEL-10`). No code, signature or text changed.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes` (the merge `6c0036cffc` came first; docs, notes and records after)
- Handoff state current with latest tracked remote base: `Yes` at the integration; see Repository Finalization for the check before the push.
- Blocker (if applicable): `None`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (`API-REV-001`, `Pass`, final confidence 95%, post-repository 90%; every category 94% or above; no category below 90%; the one critical criterion AC-005 proven on two real models), its Cases table and the files it names, the implementation handoff's Checks Run (`Reused` cases), and the integrated-state rerun plan above. Delivery opened the files below itself.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement (`Proven`/`Not Proven`/`User Check`/`Accepted Risk (DEC-*)`) |
| --- | --- | --- | --- |
| AC-001 (a per-run application tool is found by `search_tools`) | `API-10` NAT-1/NAT-2 (`evidence/API-10-native-app-tool-search-e2e.log`), `API-10-NEG` M-E (`API-10-negative-controls.log`), `API-11`, `API-12`; rerun on the merged tree `DEL-08` | NAT-1…NAT-4 pass (`Tests  4 passed (4)`); the control that makes the search fall back to the registry (M-E) fails 3 tests (`Tests  3 failed | 1 passed (4)`, `M-E: CAUGHT`, `restored identical`, `after restore … 4 passed`); `DEL-08` passes again after the base merge; in `API-11` REQUEST 3 `search_tools` answers `Found 1 tool` with `{"name":"submit_profile", … "required":[…]}` | Proven |
| AC-002 (a per-run tool shadows a registered one; unit) | `API-01`, `DEL-05` | `Tests  168 passed (168)` (the requirement names a unit test) | Proven |
| AC-003 (a `call_tool` argument mismatch is answered with the problems and the tool's schema) | `API-10` NAT-1, mutations M-A..M-D, `API-12` (live), `API-02`; `DEL-08`, `DEL-06` | `API-12` REQUEST 2: `Invalid arguments for tool 'submit_profile': data must have required property 'idealCustomer'; … ` followed by `The argument schema of 'submit_profile': {"name":"submit_profile", …}`, REQUEST 3 `Profile saved.`; the same for `report_search_failure` (REQUEST 8, 9). Mutations M-A (line on every error), M-B (line on a direct call), M-C, M-D each caught | Proven |
| AC-004 (listed-all mode carries per-run tools; unit) | `API-01`, `DEL-05` | pass | Proven |
| AC-005 (**critical**: a real tool-capable model finds an application tool and calls it) | `API-11` (qwen/qwen3.6-35b-a3b), `API-12` (google/gemma-4-26b-a4b), compared with the base run `API-27-model-exchange-qwen.log`/`-gemma.log` | `API-11` REQUEST 3: the definition of `submit_profile`; REQUEST 4: `{"content":[{"type":"text","text":"Profile saved. Next, find the posts and call submit_leads."}]}`; the node log has no `has no definition` warning (the one text hit is the file header's own look-for line). Base: `No searchable tool matches "submit_profile". Searchable tools: search_web, read_url, search_memory.` (qwen) and a loop on `Application tool arguments do not satisfy the declared input schema.` (gemma). The runs end at the search step by design (no search provider here, outside the ticket) | Proven (the Nebius model's own quality is `DEC-004`, below) |
| AC-006 (registered tools unchanged, request bytes identical) | `API-07`, `API-10` NAT-3, `API-15`/`IMP-15`, `DEL-09`, `DEL-08` | `IMP-15`: `ALL IDENTICAL` (13 `identical=True` lines: the tool names, and six formatters in both list modes); every live request lists the same six tools (`run_bash`, `read_file`, `edit_file`, `write_file`, `search_tools`, `call_tool`); NAT-3 and NTS-E2E-001…005 pass on the merged tree | Proven |
| AC-007 (shared gateway and other runtimes unchanged) | `API-02`, `API-09`, `git diff --stat 8340b9069a 955b808a05 -- autobyteus-server-ts/src autobyteus-ts/src`; `DEL-06` | the diff lists 8 files: seven in `autobyteus-ts` (search, `search-tools-tool`, `llm-phase`, `tool-phase`, `base-tool`, `tools/index`, the new error class) and one in the server (`application-agent-tool.ts`); no gateway, validator or Codex/Claude/Antigravity file; `API-02` 248 server files pass, `API-09` `Tests  6 passed (6)` | Proven |

- Out-of-scope failures, read and judged not this ticket's: whole server unit 10 failed tests in 5 files, whole server E2E 4 in 3 files (`API-05`, `API-08`). Each has a proven cause and an urgent follow-up (`FU-005`…`FU-011`, sent by the Solution Designer). Delivery spot-checked the causes on this machine: uid `0` (a root user ignores `chmod` modes), `/.dockerenv` exists (the node admits every network in a container), `sqlite3` is not installed. None of the failing files is among the files the ticket or the base changed in those areas (`git diff --name-only` finds none of `app-data-migrations`, `node-access`, `user-file`, `agent-package`, `app-config`, `application-agent-streaming` paths in the ticket's change). Library whole-suite failures `FU-002`…`FU-004` are the implementation's, also on the base.
- Accepted unverified risk: `DEC-004` (a Nebius model's own tool-use quality was not run: no key may be used; the run goes through the same OpenAI-compatible path as LM Studio, `ASM-001`). `DEC-003`'s wording excludes listed tools from the schema line "because they have it in every request"; the implemented rule is the route (`calledThrough === 'call_tool'`), so a listed tool called through `call_tool` also gets the line. The implementation handoff recorded this choice and API/E2E confirmed it; the long-lived docs now say it. Delivery treats it as consistent with DEC-003's purpose (one rule, the model that calls through `call_tool` gets the schema) and tells the Solution Designer.
- More evidence requested (from whom, what, result): `None`
- User check needed: `No` (everything was reachable by API/E2E: real models on the LM Studio host, a real application host, no account of the user's needed; the user did not ask to check)
- User check reference, when needed: `N/A`
- Re-verification after later re-integration: `Not needed`: `origin/personal` did not advance after verification (fetched after the delivery commit and again right before the push: `c0f7cfe7b0` both times), so the merged tree is the verified tree.

## Release Decision

- Decision: `No release`
- Decided by: the release guide's default (`RELEASE.md`, Release Decision: no release when the user does not ask for one); the Task and its requests ask for a merge on `origin/personal`, not a release. A release is available: the change is a fix for native application agents; `release-notes.md` is ready for the next beta or stable.

## Docs Sync Result

- Docs sync artifact: `tickets/done/native-app-tool-search/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-ts/docs/tool_schema_and_configuration.md` (§4.4, §4.8; implementation's text, corrected by delivery), `autobyteus-server-ts/docs/modules/agent_tools.md` (same), `docs/custom-application-development.md` (delivery), and the comment above `withArgumentsHelp` in `autobyteus-ts/src/agent/loop/tool-phase.ts`
- No-impact rationale (if applicable): `N/A` (`DESIGN.md`, `TESTING.md`, `RELEASE.md`, `GLOSSARY.md` reviewed: no change, reasons in the report)

## Ticket State Transition

- Ticket moved to `tickets/done/native-app-tool-search`: `Yes` (`git mv` before the final commit)
- Archived ticket path: `tickets/done/native-app-tool-search/` (in the repository after the merge; the worktree copy goes with the worktree cleanup)

## Version / Tag / Release Commit

`Not applicable`: no release, no version bump, no tag.

## Repository Finalization

- Bootstrap context source: `handoff-solution-design.md` (worktree `/home/autobyteus/workspace/autobyteus-54`, branch `autobyteus-54-native-app-tool-search`, base `origin/personal` `8340b9069a`, finalization target `origin/personal`)
- Ticket branch: `autobyteus-54-native-app-tool-search`
- Ticket branch commit result: `Completed`: delivery commit `cb31e36bc6` on the ticket branch (docs, notes, records, evidence `DEL-01…DEL-10`, the ticket moved to `tickets/done/`), after the base merge `6c0036cffc`. Staged by path; the untracked `*/dist/` build output was not staged.
- Ticket branch push result: `Not pushed` on purpose (`pushRemote = no_push`; deviation 2 above)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No`
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed`: `finalize/native-app-tool-search` created from `origin/personal` `c0f7cfe7b0`.
- Merge into target result: `Completed`: `git merge --no-ff autobyteus-54-native-app-tool-search` gave merge commit `02f76dacb0`, no conflict. `git diff autobyteus-54-native-app-tool-search finalize/native-app-tool-search` is empty: the merged tree is the verified tree.
- Push target branch result: `Completed`: `git push origin HEAD:personal`, `c0f7cfe7b0..02f76dacb0  HEAD -> personal`, after a fetch showed `origin/personal` still `c0f7cfe7b0` and `git merge-base --is-ancestor origin/personal HEAD` held. A record commit with the finalization facts follows on `personal` (its id is in the terminal message).
- User's checkout of the target branch (`/home/autobyteus/workspace/autobyteus-workspace`): `Updated to 02f76dacb0` (`git merge --ff-only origin/personal` from `c0f7cfe7b0`: on `personal`, 0 commits the remote lacks, no `.git/index.lock`; the one tracked difference, a stat-only ` M autobyteus-web/docker-compose.yml`, was kept). A second fast-forward to the record commit follows its push; the result is in the terminal message.
- Repository finalization status: `Completed`
- Blocker (if applicable): `None`

Secret Gate (`scripts/check_secrets.sh`, gitleaks): `scripts/check_secrets.sh origin/personal..HEAD` on the ticket branch (14 commits): `secret gate: PASS (no secrets found)`; on the merged state before the push (15 commits): `PASS`. `python3 scripts/check_licensing.py` and `python3 scripts/check_repository_artifact_hygiene.py`: `Licensing is consistent.` (9,278 tracked files); `Repository artifact hygiene check passed.` (112,187 tracked files after staging; the longest path in the new ticket folder is 102 characters; no name with `< > : " | ? * \` or a trailing dot or space).

## Release / Publication / Deployment

- Applicable: `No`
- Method: `N/A`
- Method reference / command: `N/A`
- Pipelines triggered and their results: none expected. The workflows that run on a push to `personal` are path-filtered (`docker-launcher-windows.yml`: `scripts/public/docker/**`, `scripts/tests/windows/**`; `release-application-sdk.yml`: the SDK and devkit packages, `scripts/application-sdk/**`, `pnpm-lock.yaml`) or run on `v*` tags; this merge changes none of those paths (checked in `.github/workflows/*.yml`). After the push, `gh run list --branch personal` shows no run for `02f76dacb0` (the latest run is `Application SDK Release` of 2026-12-04T01:14Z on another commit).

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| none | — | — | — | — |

- Published artifacts checked against what the release should produce: `N/A`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (no release; `release-notes.md` is archived with the ticket for the next release; it has no `## What you need to do` section because no user action is needed)
- Blocker (if applicable): `None`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/home/autobyteus/workspace/autobyteus-54`
- Worktree cleanup result: performed after this record was pushed (`git worktree remove --force`, needed only for the untracked `*/dist/` build output); the result is in the terminal message
- Worktree prune result: performed with the worktree removal; the result is in the terminal message
- Local ticket branch cleanup result: performed after the record push (`git branch -d autobyteus-54-native-app-tool-search` after `merge-base --is-ancestor` against `origin/personal`, and `finalize/native-app-tool-search`); the result is in the terminal message
- Remote branch cleanup result: `Not required` (the ticket branch was never pushed)
- Blocker (if applicable): `None` known when this record was written

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/in-progress/native-app-tool-search/release-notes.md` (a `## Fixes` section; no user action)
- Archived release notes artifact used for release/publication: `Not required` (`tickets/done/native-app-tool-search/release-notes.md` is ready for a later release)
- Release notes status: `Updated`

## Deployment Steps

`None`: no deployment.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (design spec, "Persisted Data / State Transition Decision": no stored shape changed; a mismatch answer is only longer text)
- Delivery action required: `None`
- Result and evidence: nothing to migrate or discard; the built output of this worktree (`dist/`) is untracked and was not committed.
- Migration completion, validation, recovery, and rollout evidence, only when `Migration Required`: `N/A`

## Verification Checks

After the merge on `personal`: the merged tree is byte-identical to the verified ticket-branch tree (`git diff` empty), so the rerun plan's results (`DEL-01…DEL-10`) are the post-merge results; the push was accepted; no workflow started; the user's checkout reads `02f76dacb0`.

## Rollback Criteria

Nothing is deployed. If the change must be undone, revert the merge commit on `personal` (`git revert -m 1 <merge commit>`): it holds only the library and server source, tests and documents of this ticket, with no stored data, wire shape or migration. The next release then ships without it; an application agent on the native runtime goes back to not finding its application's tools (the defect this ticket fixes).

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Yes` (performed after this record; result in the terminal message)
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes` (sent after this record, through `get_handoff_rules`' terminal rule)
- Terminal message/reference: the terminal message to `/solution_designer` that follows this record (it carries the record commit id and the cleanup result)
