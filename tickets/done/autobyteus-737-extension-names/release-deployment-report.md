# Delivery / Release / Deployment Report — autobyteus-737

## Release / Publication / Deployment Scope

- Ticket `autobyteus-737-extension-names` (Task `project_task_70edc789-f2bf-449e-b17e-3187f1ecd7ad`), three repositories: this one (target `origin/personal`), `AutoByteus/autobyteus-extensions` (target `origin/main`), `AutoByteus/autobyteus-network` (target `origin/main`; to be renamed `autobyteus-tailscale`).
- **Finalization only.** The founder asked for no release. Every release step (the repository rename, the program 0.2.0, the `PROGRAM_SHA256` pins, the package 1.1.0, the app, the catalog) waits for his word, each as its own step. Nothing was tagged, renamed, released or run in the extensions catalog workflows.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root of the merged ticket branch (`e94b60c383`; sections read: "Finalization Target", "Secret Gate", "Release Decision", "Rollback", "AutoByteus Extensions", "AutoByteus Network program"). The ticket changed the file once, earlier, in its own commit `abc9c6d195` (the approved round 1 wording); the guide is otherwise unchanged by delivery.
- Deviations from the guide and why:
  1. The extensions repository and the program repository have no `personal` branch and no `finalize/<ticket>` procedure: the guide's finalization steps are for this repository. Both keep a linear history on `main`, so each ticket branch is pushed as a branch and then fast-forwarded onto `origin/main` (`git push origin HEAD:main`), the way their earlier tickets landed.
  2. The Secret Gate (`scripts/check_secrets.sh`) belongs to this repository; for the two other public repositories I ran `gitleaks git` with this repository's `.gitleaks.toml` over `origin/main..HEAD` (exit 0 each).
- **Proposed guide fixes (not made: a rule file changes only with the founder's yes, DEC-737-12):**
  1. In "AutoByteus Network program": the section title "AutoByteus Tailscale program"; "(id `private-network-tailscale`)"; the repository `AutoByteus/autobyteus-tailscale`; the package tag `private-network-tailscale-v<version>`; "until the catalog lists `private-network-tailscale`". These are the design's five replacements (design-spec SR-003, "Text changes"), at `RELEASE.md` lines 869, 871, 873 and 885. They stay accurate until the repository is renamed and the package released, which is why they are held.
  2. **New, found by delivery:** the guide's "Order" ends "… → its catalog entry and the catalog → the AutoByteus app that uses it" (the app last). For this release the order is reversed (DEC-737-13): **the app, then the catalog immediately after in the same session**, because an app older than the migration must not meet a catalog that lists only the renamed extension. Proposed sentence for that bullet: "When a package changes its id and the app carries the migration for it (autobyteus-737), the app is released before the catalog, and the catalog follows in the same session; the app's release notes tell users on an older app not to install the second entry." The founder's yes covers both items; until then, the order below is the one to follow for this release.
- The founder's answer is asked with the result (the Solution Designer carries the question), as DEC-737-12 says.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md` in the archived ticket folder.
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: the handoff summary was written after the ticket branch reflected the integrated base and the rerun below.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `b441ecbb5c` (this repository); `origin/main` @ `0f3077a` (extensions); `origin/main` @ `25f22aa` (program).
- Latest tracked remote base reference checked: `origin/personal` @ `032c3423eca2f083c83049145a350a693c824177` (autobyteus-741, record commit `docs(delivery): record tool-list-vanished-tools finalization and cleanup`); extensions `origin/main` @ `0f3077a`, program `origin/main` @ `25f22aa` (neither moved).
- Base advanced since bootstrap or previous refresh: `Yes` (this repository); `No` (the two others)
- New base commits integrated into the ticket branch: `Yes` (this repository only)
- Local checkpoint commit result: `Completed`: `7e85566cc2` ("docs(ticket): autobyteus-737 code review CRR-001 and API/E2E test-code review CRR-002 (Pass), as received"), the three reviewers' documents that had not been committed.
- Integration method: `Merge` (`git merge origin/personal`), merge commit `e94b60c383`, no conflict. Both sides changed one file, `GLOSSARY.md`; it merged cleanly and I read it: the 737 entries (*Private network*, *Network provider*, *Tailscale extension*, *Network relay*) and the 741 entries (*Configured MCP tool*, *Settled*) both survive. The base's 34 server files (configured MCP tools across restarts) overlap none of the ticket's changed files.
- Integration result: `Completed`
- **Rerun plan for the integrated base commits** (merged commit `e94b60c383`; the commit validated before it was `d9a1e01bc4`, with `c674576c49` as API/E2E's tested code). Each command ran under `env -i` with `PATH HOME USER LOGNAME LANG TMPDIR` (a scratch `HOME`), `--maxWorkers=2` for the broad runs, one heavy run at a time, in the ticket worktree after `pnpm build` and `pnpm test:integration:prepare`. Scripts and logs: `evidence/delivery/`.

  | Group | What | Command | Result |
  | --- | --- | --- | --- |
  | 1. Cheap whole-tree gates | server typecheck | `pnpm typecheck` (server) | PASS: production errors 0; test-file errors 924 in 291 files (baseline 924 in 291): the base's new tests added none |
  | | web typecheck | `pnpm typecheck` (web) | PASS: production 0; test files 85 in 35 (baseline 85 in 35) |
  | | generated code | `pnpm codegen:check` (web) | exit 0 |
  | | architecture suite (the base added `studio-start-declares-mcp-startup-load.test.ts`) | `vitest run tests/architecture` (server) | 16 files, 77 tests passed |
  | | repository hygiene, licensing | `python3 scripts/check_repository_artifact_hygiene.py`; `python3 scripts/check_licensing.py` | licensing consistent. Hygiene **failed once** on the ticket's own evidence: four tracked files named with a colon (`web-guard:web-boundary.log` and three like it), which a Windows checkout cannot create. Renamed with `git mv` (hyphen) and the one reference in `implementation-handoff.md` corrected; rerun: exit 0 |
  | | Secret Gate | `scripts/check_secrets.sh origin/personal..HEAD`; `gitleaks git` on the two other repositories | see "Repository Finalization" |
  | 2. Files resolved by hand | `GLOSSARY.md` (auto-merged) | read the merged file | both sides' entries present, no markers |
  | 3. This ticket's tests whose code the base changed (the base's `server-runtime.ts` +4 lines, `compositions/*`, tool-list-updates) | the changed-area suites | `vitest run tests/app-data-migrations tests/unit/app-data-migrations tests/unit/private-network tests/unit/extensions tests/unit/remote-collaboration tests/unit/node-access tests/unit/api tests/release` | 188 files passed, 1 skipped (the release-only recorder); 1403 tests passed, 1 skipped. IMP-12 ran 190 files / 1417 tests: the difference is `tests/unit/sandboxes` (2 files, 14 tests), which neither side's change reaches |
  | | two real servers over the stand-in network (fixtures changed) | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<server>/tests/fixtures/agy-failure-cli.mjs vitest run tests/e2e/private-network/private-network-two-server.e2e.test.ts` | 9 passed, **1 failed: PN-08** ("Cannot query field \"getRunProjection\" on type \"Query\""), the base red `FU-737-02`: `origin/personal` has the same call at line 275 of the same file and `autobyteus-server-ts/src` has no such query. PN-01…07, PN-09 (NAS-47 by provider) and PN-10 ("Network Stand-in is not on") pass |
  | | node-access model | `vitest run tests/e2e/node-access/node-access-model.e2e.test.ts` | 23 passed |
  | | provider relay with a paired peer | `vitest run tests/integration/credential-proxy/provider-relay-peer.integration.test.ts` | 13 passed |
  | | the real start on a node folder in the released shape (API/E2E's probe, copied in, run, removed) | `API737_EXT_REPO=<extensions worktree> vitest run tests/e2e/private-network/zz-api737-released-shape.probe.e2e.test.ts` | 1 passed: both migrations `SUCCEEDED`; the old folder gone; package id rewritten (version 1.0.0 kept); `state.json` `{"private-network-tailscale":{"enabled":true}}`; `state/` byte-identical; listed installed, on, update to 1.1.0 offered; the network `joined` before and after the update; program 0.2.0 `autobyteus-tailscale` after it; a second start changes nothing |
  | 4. Incoming tests that exercise code this ticket changed | the base's restart test starts the built server with the real startup order (our migrations and compositions run in it) | same `RUN_AGY_FAILURE_E2E=1` gate, `vitest run tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts` | CMR-01…05 passed; 2 skipped (the Claude and Codex runtime cases, which need a vault key and the host's Codex login) |
  | Catalog check (AC-010, DEC-737-08), final package | the repository's own `checkCatalog`, a scratch copy at `390eb8d` with the real SHA-256 of the packed 1.1.0 and an injected fetch | `node run-check-final.mjs <scratch>` | `checkCatalog: PASS ["voice-input 1.0.0","private-network-tailscale 1.1.0"]`; the repository's catalog as prepared is refused (`sha256 must be 64 hex characters`) |
  | Rename completeness (AC-018) | API/E2E's `rename-search.sh` on the merged state | `bash rename-search.sh` | only the allowed residue (history notes, the migrations' released-id constants and fixtures, the role value, `RELEASE.md` 869/871/873/885) |
  | **What stands** | the web unit suites and the Nodes layout probe (no web file in the base's commits); the browser probe; the extensions repository's 24 tests and the program's `go test`/`go vet` (neither repository moved); API/E2E's whole-suite runs (server unit + integration 9520 tests, web nuxt 6641, electron 580, server e2e 658 passed, phone probe); the code reviews | | not rerun |
  | Not run | the `scripts/tests` Python family | | the ticket changed no script, Dockerfile, release workflow or dependency; the one workflow edit is the display name of `private-network-windows.yml`, which nothing refers to |

- Post-integration verification result: `Passed`, apart from PN-08 (a failure the change did not cause, `FU-737-02`)
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` (re-checked before each push, below)
- Blocker (if applicable): `None`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the API/E2E execution report (Round 2, `c674576c49`, Pass, 95%: R2-01…R2-06, the acceptance proof table), its evidence files (`released-shape-probe.json`, `r2-released-shape.log`, `r2-two-server.log`, `ui-probe/result.json` and screenshots, `r2-rename-search.log`), the implementation handoff's Checks Run IMP-11…19, the code review (CRR-001, CRR-002, both Pass with no findings), the architecture review (ARCH-REV-002, Pass 10/10), and the rerun plan above.
- Judgement notes:
  - `ui-probe/result.json` says `"result": "Fail"` at its top: all six cases pass, but four page errors ("Cannot read properties of undefined (reading 'snapshot')") fail its overall rule. I traced them: they come from `nodeStore.ts:203` (`applyRegistrySnapshot(result.snapshot)`), where the probe's stand-in desktop shell answers `upsertNodeRegistry` with `undefined`; 737 does not touch `nodeStore.ts` or the registry, and the test-code reviewer reached the same reading. The Nodes card and the Extensions group cases are unaffected.
  - `released-shape-probe.json` holds both the "first start on the released shape" and the "after the 1.1.0 update" states, so AC-012, AC-013 (the migration unit tests carry every released row shape), AC-016 and design checklist item 9 are proven on the real start and the real update path, with the released 1.0.0 package's own data. I reran the probe on the merged state: the same result.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-005 (names, texts; round 1, under the new id) | API-737-R2-05 `ui-probe/result.json` (E1, E2, N1…N4), `extensions-page` component specs, extensions repo tests (24/24) | "Tailscale" card and texts in en and zh-CN; the group holds Tailscale only | Proven |
| AC-002, AC-003, AC-004 (card states, joined name, role not id; superseded in part by AC-015) | R2-05 N1, N3, N4; `PrivateNetworkCard.spec.ts`; the rename search (no id literal in app code) | "On Tailscale · alex@example.com." en and zh-CN; a provider under another id drives the card | Proven |
| AC-006 (server texts) | server unit tests (IMP-12 and my rerun: 1403 passed) | the new texts | Proven |
| AC-007 (update keeps `state/` and the program), AC-016 | `released-shape-probe.json` "after update"; extensions test "AC-016: the update from 1.0.0 …" (IMP-17) | program 0.2.0 `autobyteus-tailscale` installed, `state/` byte-identical, network `joined` | Proven (stand-in program); the real tailnet is the founder's check, below |
| AC-008 (superseded by AC-012: the migration now exists by the founder's direction) | design SR-003 | — | Superseded |
| AC-009 (docs) | docs-sync report; GLOSSARY and module docs read on the merged tree | one meaning per word; RELEASE.md unchanged in this stage and recorded | Proven; RELEASE.md held (DEC-737-12) |
| AC-010 (extensions repo, catalog check) | my `dec-737-08-final-check.log`, `catalog-prepared-refused.log`; extensions tests 24/24 | PASS for `["voice-input 1.0.0","private-network-tailscale 1.1.0"]` with the injected fetch; the prepared catalog is refused until the hash is filled | Proven under DEC-737-08. **Accepted Risk (DEC-737-08):** that the release URL answers; the catalog release's own check proves it |
| AC-011 (ids and the search) | R2-06, my rerun of the search | catalog, package, tag all `private-network-tailscale`; `private-network` only as role, slot routes/folders, migration code and tests | Proven |
| AC-012 (id migration) | `released-shape-probe.json` (`migrations`, `after start`, `second start`); migration tests (retry from each partial state; both-present warning) | both migrations `SUCCEEDED`, attempts 1; renamed folder; `state/` byte-identical; second start changes nothing | Proven |
| AC-013 (peer rows) | `peer-private-network-provider` migration and store tests; PN-09 (records keep `provider`) | only rows with a machine gain `provider`; idempotent; an unmigrated row excluded with `PEERS_WITHOUT_PROVIDER` | Proven |
| AC-014 (NAS-47 by provider) | `r2-two-server.log` and my rerun: PN-05, PN-09 | the same key and machine through another provider: `401 NODE_CREDENTIAL_INVALID`; back on the right provider: `200` | Proven |
| AC-015 (card and group) | R2-05 N1, N2, E1, E2, N4 and screenshots; `PrivateNetworkCard.spec.ts`, `ExtensionsManager.spec.ts` | "No network provider is installed on this node." and "Install one in Extensions"; "Provider: Tailscale"; the group `NETWORK PROVIDERS` holds only `extension-card-private-network-tailscale` | Proven (the link lands on the page; its hash does not scroll: `FU-737-03`) |
| AC-017 ("Tailscale is not on") | PN-10 (`Network Stand-in is not on`, relay not asked, `PEER_UNREACHABLE`); `peer-connector` unit test | unavailable with the provider's name; reached again once it is on | Proven |
| AC-018 (rename completeness) | R2-06; my rerun on the merged tree; the reviewers' reruns | only the classified residue | Proven; `RELEASE.md` 869/871/873/885 held (DEC-737-12) |
| Design checklist item 9: the real tailnet across the update | none possible here | — | **User Check, after the release** (the founder's own nodes; not a gate of this ticket): see below |

- More evidence requested (from whom, what, result): `None`
- User check needed: `Yes, after the release, not a gate of finalization` — the update on a real Tailscale network can be proven only on the founder's own nodes with his account, and only after the app (and the catalog) are released, which waits for his word. The Task forbids testing on his real nodes before then ("synthesized data, never his real nodes"). The design lists it as `Unverified` (R-2); API/E2E exhausted what can be arranged here (the released 1.0.0 package's own data and a scripted program that keeps its membership in `state/`).
- User check reference: design-spec §2 checklist item 9; release step 7 below.
- Re-verification after later re-integration: `Not needed` so far (the targets did not move; checked again before each push, below)

## Release Decision

- Decision: `No release`
- Decided by: the founder's Task text ("EVERY release is on the founder's word, each as its own step"); he has not asked for one. A release is available; its order and notes are in the handoff summary and `release-notes.md`.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated` (by implementation; delivery read each against the integrated tree and made no further edit); `RELEASE.md` held for the founder's yes
- Docs updated: `GLOSSARY.md`, the extensions, private network and remote collaboration module docs and the modules index, the node-access model, the web settings and remote access docs, and the two other repositories' READMEs
- No-impact rationale (if applicable): not used

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-737-extension-names`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-737-extension-names/`

## Version / Tag / Release Commit

- None. No version was bumped by delivery: the extension is prepared at 1.1.0 and the program at 0.2.0 by the ticket's own commits, neither released. No tag was made in any repository.

## Repository Finalization

- Bootstrap context source: the Task's handoff and the design (this repository's worktree and branch; the other two repositories as ticket-owned clones); finalization target from `RELEASE.md`, "Finalization Target": remote `origin`, branch `personal`.
- Ticket branch: `codex/autobyteus-737-extension-names` (this repository). The two other repositories' ticket branches have the same name.
- Ticket branch commit result: `Completed`: `7e85566cc2` (checkpoint of the reviewers' documents), `e94b60c383` (merge of `origin/personal`), `6fce0c9e37` (the ticket archived in `tickets/done/`, with docs sync and delivery records), `483e1516ed` (the recorded runs).
- Ticket branch push result: `Completed`: this repository `6fce0c9e37`, then `483e1516ed`; the program repository `c0ab487`; the extensions repository `390eb8d`.
- Finalization target remote: `origin`
- Finalization target branch: `personal` (this repository); `main` (the two others)
- Target advanced after verification / acceptance: `No`: re-fetched right before each push; `origin/personal` stayed `032c3423ec`, the extensions and program `origin/main` stayed `0f3077a` and `25f22aa`.
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed`: `finalize/autobyteus-737-extension-names` created from `origin/personal`.
- Merge into target result: `Completed`: `git merge --no-ff codex/autobyteus-737-extension-names`, merge commit `64ba10aa8e3ed4332c158ba2ee53e7b31312fd47`. The Secret Gate on `origin/personal..HEAD` (14 commits) passed on the merged state; the hygiene and licensing checks passed before the archive commit.
- Push target branch result: `Completed`: `git push origin HEAD:personal`, `032c3423ec..64ba10aa8e`, read back as `64ba10aa8e`. GitHub printed its standing Dependabot notice for the default branch, unrelated to this change. No workflow started for this push.
- The two other repositories, `Completed`, by fast-forward to `main` (their linear history; deviation 1 above): program `25f22aa..c0ab487` (read back); its `ci.yml` on `main`, run `47685706405`, all four jobs **success**; extensions `0f3077a..390eb8d` (read back); no workflow started (its workflows run by hand or on a tag). The secret scan (`gitleaks`, this repository's config) of the two repositories' new commits exited 0 before the push.
- User's checkout of the target branch (path):
  - `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo` (on `personal`, 0 local commits, 14 behind): `git merge --ff-only origin/personal` took it from `032c3423ec` to `64ba10aa8e`. Its uncommitted work is untouched: `git status --porcelain | shasum` was `e185285d6a896926` (48 entries) before and after.
  - `/Users/normy/autobyteus_org/autobyteus-extensions` (on `main`, clean, 0 local commits): `0f3077a` to `390eb8d`, still clean.
  - `/Users/normy/autobyteus_org/autobyteus-network` (on `main`, clean, 0 local commits): `25f22aa` to `c0ab487`, still clean.
  - Nothing was stashed, reset, checked out or committed in any of them. (The founder's main checkout showed 47 entries when I first looked and 48 later, before I touched anything: his own work, which I did not write.)
- Repository finalization status: `Completed`
- Blocker (if applicable): `None`
- After the merge, a record commit (this documents' finalization, cleanup and final status) goes to `personal` on top of `64ba10aa8e`; the terminal message names it.

## Release / Publication / Deployment

- Applicable: `No` (no release was requested)
- Method: none for now. When the founder asks: `Project Release Guide` ("AutoByteus Network program" and "AutoByteus Extensions": the extension and the catalog by their workflows, the program by its `release.yml`, the app by `scripts/desktop-release.sh`), in the order of the next section.
- Pipelines triggered and their results: none by a release.
- The Windows hand-over workflow (`private-network-windows.yml`, "Private network hand-over (Windows)"), run by hand on the pushed ticket branch because this ticket changed the code it tests (`private-network-listener.ts` stamps the provider): run `47685188629` at `6fce0c9e37`, job "Caller hand-over over a named pipe" **success** (4 min). A duplicate dispatch (`47685198984`, my mistake: the first command printed nothing) was cancelled while queued.
- The program repository's `ci.yml`, run by the push of its ticket branch (commit `c0ab487`): run `47685230097`, `Test (macos-15)`, `Test (ubuntu-24.04)`, `Test (windows-2022)` and `Build every platform` all **success**. This is the "CI green on all three operating systems" the guide asks before a program release.
- The *Application SDK Release* workflow started on the branch push (it is path filtered and runs verify-only on a branch): run `47685184731`, "Verify the four packages" **success**, "Publish to npm" skipped, as designed. The ticket's diff against `origin/personal` touches none of the workflow's paths (checked); a new branch's push is probably compared with the repository's default branch, which is why it ran. It has no credential and publishes nothing.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| none | | | | |

- Published artifacts checked against what the release should produce: `Not applicable`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (the notes are ready in `release-notes.md` for the app release)
- Blocker (if applicable): `None`

### The release steps that wait for the founder's word (DEC-737-13)

| Step | What | State |
| --- | --- | --- |
| 1 | Rename the GitHub repository `AutoByteus/autobyteus-network` → `autobyteus-tailscale` (public; GitHub redirects the old URLs, so older programs and links keep working; the old name must never be reused) | Not done, waits for the founder's word (ask at that moment) |
| 2 | Release the program `v0.2.0` (`release.yml`, by hand, after its CI is green on the release commit on three operating systems) | Not done, waits for the founder's word |
| 3 | Fill each platform's archive SHA-256 into the package's `PROGRAM_SHA256` from that release's `SHA256SUMS` (the package refuses an install while the placeholders stand) and commit it | Not done |
| 4 | Release the package `private-network-tailscale-v1.1.0` (tag; the workflow *Release an extension*). It is not listed in any catalog yet | Not done |
| 5 | **Release the app** with `release-notes.md`: its migration notes say there is no rollback and carry the DEC-737-13 line | Not done |
| 6 | **Release the catalog immediately after, in the same session** (*Release the catalog*; its check must pass: the package asset exists and the hash matches). The catalog release's description carries the same DEC-737-13 line as the app's notes | Not done |
| 7 | Update the founder's own nodes (three Docker nodes) promptly, on his word, right after the app release; the first real-tailnet proof of the update (design item 9) | Not done |

- **Why app before catalog:** an app older than the migration, meeting a catalog that lists only `private-network-tailscale`, shows a second entry, "Tailscale", beside its installed "Private Network". Releasing the app first means the founder's apps are migrated before the catalog changes. Users on older apps stay exposed until they update, so the release notes carry: "If your AutoByteus is older than this version, Settings → Extensions may show a second entry, Tailscale. Don't install it: update AutoByteus, and your Private Network extension becomes Tailscale by itself, staying connected."
- **Window B** (a new app with the old catalog, between steps 5 and 6): Settings → Extensions → Network providers shows the migrated, installed "Private Network" and a not-installed "Private Network" (the old entry) with Install; installing it is harmless (it stays Off) but turning it on would join the node as a new machine. It exists only for nodes that updated before the catalog switch, for the minutes between the two releases. **Window A** (an older app with the new catalog) lasts for every node that lags; that is why the app goes first.
- **Do not run *Release the catalog* before step 4**: the repository's `check-catalog` refuses the prepared entry (`sha256 must be 64 hex characters`) and would fail the run, which is the intended guard.

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names` (this repository); the program and extensions repositories' ticket-owned clones `autobyteus-737-network` and `autobyteus-737-extensions` in the same folder.
- Worktree cleanup result: the two clones: `Completed` (each was clean, had no stash and held no commit that `origin/main` lacked; removed by exact path). This repository's worktree: removed right after this record commit is pushed; the terminal message gives the result (`git worktree list`).
- Worktree prune result: `Completed` for the two clones (they were not worktrees of the founder's checkouts, so nothing was registered there); this repository's after its removal.
- Local ticket branch cleanup result: the two clones went with their folders; this repository: `codex/autobyteus-737-extension-names` and `finalize/autobyteus-737-extension-names` are deleted after the record commit (both merged into `personal`).
- Remote branch cleanup result: `Completed` for the program and extensions repositories (`git push origin --delete codex/autobyteus-737-extension-names`); this repository's remote ticket branch is deleted after the record commit.
- Not mine, left in place: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-scratch` (`dl`, `poc-run`, `poc-scripts`: the Solution Designer's proof-of-concept scratch from the design, `probes/poc-737-contract.mjs`) and API/E2E's clone `/tmp/737-api`.
- Delivery's scratch (`/tmp/737-delivery`, the base-merge file lists and message files) is removed after the terminal message; delivery's evidence is kept in `evidence/delivery/`.
- Blocker (if applicable): `None`

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

- Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/in-progress/autobyteus-737-extension-names/release-notes.md` (archived at `tickets/done/autobyteus-737-extension-names/release-notes.md`)
- Archived release notes artifact used for release/publication: `Not used` (no release)
- Release notes status: `Updated`: user-facing and functional; carries the "no rollback" statement (`RELEASE.md`, "Rollback") and the `## What you need to do` section for the DEC-737-13 line.

## Deployment Steps

- None. Nothing is deployed.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: the founder's direction (2026-12-06) renames the extension id and the program; the requirements REQ-011 and REQ-012 approve the two migrations (DEC-737-01 superseded; DESIGN.md rule 10).
- Delivery action required: `Migration Required` (at the app's first start after its release; nothing runs until then)
- Result and evidence: both migrations are tested on synthesized released-shape fixtures (never the founder's data) and on the real start of the built server over a node folder written by the released 1.0.0 package itself (`released-shape-probe.json`: `SUCCEEDED`, attempts 1, `state/` byte-identical, a second start changes nothing; retry from each partial state is unit-proven).
- Migration completion, validation, recovery, and rollout evidence:
  - Completion: recorded in the app's migration records (`SUCCEEDED`, one row per migration id); a failure is logged and retried at the next start (`requiredOnStartup: true`, no capability held back).
  - Validation after the release: Settings → Extensions lists Tailscale as installed (id `private-network-tailscale`), the Nodes card shows "Provider: Tailscale" or the joined state, and the paired nodes still read "Paired over Tailscale".
  - Recovery: a start with both folders present leaves both untouched with a warning (`SUCCEEDED_WITH_WARNINGS`); nothing is deleted.
  - **Rollback: not supported** after the migration (`RELEASE.md` "Rollback"; `data_migration_guideline.md` §4). The release notes say so and tell users who need to go back to contact support. A problem is fixed forward with a newer release.

## Verification Checks

- After the app release: the migration records show both ids `SUCCEEDED`; Settings → Extensions shows one Tailscale entry; the node is still joined as the same machine; a node paired over the private network is reachable.
- After the catalog release: the old app (if any is at hand) shows the second "Tailscale" entry only in the case the release note describes.

## Rollback Criteria

- Before any release: a problem found in the merged code is fixed by reverting the merge commit on `personal` (a new commit) and the two fast-forward commits on the other repositories' `main` (a revert), since an unreleased change has no installed copies. The extension and program changes are unreleased, so a revert loses nothing.
- After the app release: no rollback (the data is converted). Fix forward.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes` (the real-tailnet update is the founder's check after the release, not a gate of finalization)
- Repository finalization complete: `Yes` (this repository `64ba10aa8e`; program `c0ab487`; extensions `390eb8d`)
- Applicable release/deployment/rollout complete or not required: `Not required` (no release requested; the seven steps wait for the founder's word)
- Applicable safe cleanup complete or not required: `Yes`, apart from this repository's own worktree and branches, which are removed right after the record commit (see "Post-Finalization Cleanup")
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes`, sent right after the record commit is pushed
- Terminal message/reference: the `Delivery Completed` message to `/solution_designer` that names the record commit
- Open for the founder, carried by the Solution Designer: DEC-737-12 (the `RELEASE.md` wording and the app-before-catalog sentence); each release step in order; the real-tailnet update.
