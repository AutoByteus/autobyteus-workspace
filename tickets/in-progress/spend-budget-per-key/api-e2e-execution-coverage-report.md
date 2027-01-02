# Provider organizations · API/E2E execution coverage report · autobyteus-1097

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; code review passed (CRR-002). The run moved from Codex to Claude during this round (a runtime hand-over, no change of Task); the case then running, API-11, had no result and was run again.
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-11 was extended and API-12 added after the post-repository scores (two user surfaces were not yet seen); API-13 and API-14 were added while proving AC-114 and AC-116 clause by clause. All four are in the plan with their reality checks.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-937-spend-budgets/tickets/in-progress/spend-budget-per-key/evidence/api1`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

Product code is `7f7300e723` in every case. Commits on top of it change tests only; the branch's code is at `cb725caa70`. Target `origin/personal`, merge base `6db0e7a26c`. Servers and probes ran under `env -i` with a scratch HOME and TMPDIR, local SQLite, ephemeral loopback ports and invented keys. In evidence files `$SCRATCH` is the round's scratch folder and `$WORKTREE` the ticket worktree.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `7f7300e723` plus the test commits of the time | Darwin 25.6 arm64 | Node 22.23.1, pnpm 10.28.2; built server in a fresh scratch clone | Frozen install; no account, vault or provider gate except the scripted ones named |
| ENV-2 | as ENV-1 | as ENV-1 | Headless Google Chrome, Nuxt dev server, built server or servers | `en` and `zh-CN`, 1512×859 and 390 px, UTC |
| ENV-3 | released `v1.5.24-beta.7` (`751733192f`), then ENV-1 on the same data | as ENV-1 | Both built servers | One data root, old server stopped before the new one starts |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-022..033; AC-114, 115, 118, 119; QR-102 | Unit and component tests | `Reused`: IMP-02..11 and IMP-13 in the implementation handoff's Checks Run | — | Pass | See those rows | `IMP-02-vault.txt`: `provider-organizations-migration.test.ts (12 tests)`, `label-saved-keys-migration.test.ts (5 tests)`, `secret-vault-lifecycle.test.ts (18 tests)` | Still holds: since `1d1682aea1` server source changed only in comments and one error sentence; IR-003 and CRR-002 checked that delta |
| API-02 | Build | Fresh clone, release job's build | Frozen install, hygiene and licensing, unsigned macOS arm64 build, Prisma and terminal-helper checks | ENV-1 | Pass | `API-02.txt` | `…macos-arm64-1.5.24-beta.7.dmg.blockmap`, `[terminal-runtime] ok selected helper` | Signing, notarization and other platforms: `Not Tested` (need the release runners) |
| API-03 | AC-110, 122 | Integration | `test:integration:prepare`; the relay, usage store and atomicity suites; `pnpm test:conversation-order` | ENV-1 | Pass | `API-03a.txt`, `API-03b.txt`, `API-03c.txt` | `Integration test prerequisites are present.`, `Tests  15 passed (15)`, `Tests  85 passed (85)` | |
| API-04 | Gates | Typechecks, builds, `others` group, repository gates | Server typecheck; demo web build; the runnable `others` tests; module cycles, catalog, licensing, artifact hygiene | ENV-1 | Pass | `API-04a.txt` to `API-04i.txt` | `test-file errors: 711 in 242 files (baseline 711 in 242 files)`; `The demo answers all 285 compiled operations`; `# pass 116`; `Tests  162 passed`; `result: no new reciprocal folder pair (exit 0)` | Web typecheck reused from IMP-09: this round changed only `.mjs` probes (noted in `API-04i.txt`) |
| API-05 | UC-022, 033; AC-110, 114 | Built server upgrade and restart | `vitest run tests/e2e/app-data-migrations/provider-organizations-startup.e2e.test.ts` (2 tests then) | ENV-1 | Pass | `API-05.txt` | `Tests  2 passed (2)` | Released-form records and that release's migration ledger; a third test was added by API-13 |
| API-06 | UC-023..029; AC-110, 111, 116, 117, 120, 122 | Built vault owner over HTTPS and a built connected node | `vitest run …/secrets/shared-organization-lifetime.e2e.test.ts` | ENV-1 | Pass | `API-06.txt` | `Provider credential ordinals (0 is the unchosen default): 1,2,1,1,3`; `Tests  1 passed (1)` | |
| API-07 | UC-022..033; AC-116 | Changed server E2E paths, including Gemini refusal | `a`: the changed suites; `b`: scripted DeepSeek; `c`: remote delegation RC-01; `d`: evaluation EVI-1/4; `g`: `gemini-organization.e2e.test.ts` | ENV-1 | Pass | `API-07a.txt` to `API-07d.txt`, `API-07g.txt` | `Tests  75 passed (75)`; `1 passed / 5 skipped`, `1 passed / 69 skipped`, `2 passed / 5 skipped` (selected cases); `1 passed (1)` | Account-only and live cases not enabled |
| API-08 | UC-023..027; AC-111, 116, 117, 118, 119, 121 | Settings → Key Vault in Chrome on the owning node | `pnpm -C autobyteus-web test:e2e:provider-api-key-save --skip-server-build` | ENV-2 | Pass | `API-08.txt`, `API-08-organizations-{1,2}-{en,zh-CN}-{1512,390}.png` | `API-CASE-001` to `005` all `"result": "Pass"`; pictures against design VIS-001, 002, 012, 015 | Pencil beside a name shows only on touch screens (`VaultName.vue`, unchanged); the 390 px pictures have no touch emulation |
| API-09 | UC-030; AC-111, 122 | Token tab and Token Statistics probe | `pnpm -C autobyteus-web test:e2e:token-statistics-ui --skip-server-build` | ENV-2 | Pass | `API-09r.txt` (first run: `API-09.txt`) | `Pass: $SCRATCH/statsr/token-statistics-browser-result.json` | First run failed on a race in the probe itself (unchanged since base; shows on days 1–4 of a month); fixed in `4f256c3887` |
| API-10 | UC-028; AC-116; QR-101 | Agent Runtimes probe | `pnpm -C autobyteus-web test:e2e:agent-runtimes-now --skip-server-build` | ENV-2 | Pass | `API-10r.txt` (first run: `API-10.txt`) | `MRP-01` to `MRP-07` `"result": "Pass"` | First run: the probe's file scan opened a live socket (baseline fault); fixed in `c2834314ae` |
| API-11a | UC-022 | Build of the released server | Frozen offline install and server build of `751733192f` | ENV-3 | Pass | `API-11a.txt` | Commit `751733192fbb…`; API-11 ran on this build | |
| API-11 | UC-022, 023, 024, 030; AC-110, 111, 116, 117, 122 | Released server → this build on one data root; real runs; Chrome | Temporary journey: save a key and run on the old server; restart on the new; type a new key; run; add and use "Private"; run; remove its key and it; read Token Statistics, each run's Token tab and Run details | ENV-3, ENV-2 | Pass | `API-11.txt`, `API-11-journey.txt`, `API-11-statistics.png`, `API-11-run-details.png`, `API-11-meter-after.png`, `API-11-meter-removed.png`, `API-11-statistics-zh-390.png` | `Anthropic · Company Input: 20 … Output: 2` (old and new usage as one group); `Billed to “Company”` and `Billed to a removed organization` in both places; `browser errors 0` | Earlier tries are listed in `API-11.txt`; the dev server's `504 (Outdated Optimize Dep)` was reproduced with a cold web cache and is not the product |
| API-12 | UC-029; AC-120, 116; REQ-113; K-5, K-11, C-5 | Two built nodes, the connected node's real pages in Chrome | Temporary journey: upgraded choice; key removed at the owner; refusal card; key entered again, Continue; organization removed and replaced; Use; new run | ENV-2 | Pass | `API-12.txt`, `API-12-journey.txt`, `API-12-1-upgraded.png` … `API-12-6-chosen.png` | `Company No key In use`; card `The key of Anthropic “Company” was removed`; `Continue from the card completed with the re-entered key`; `The organization used here was removed from [computer name]. Choose another one.`; `browser errors 0` | The computer's name is replaced in pictures and lines after the assertions. The page keeps the owner's list for up to 60 s (unchanged behaviour) |
| API-13 | UC-022; AC-114 (DEC-114); QR-103 | Built start with a damaged vault entry | Same suite as API-05, third test | ENV-1 | Pass | `API-13.txt` | `✓ … the vault refuses and nothing is changed`; `Tests  3 passed (3)` | New durable test |
| API-14 | UC-023, 028; AC-116, 117 | Built owning node with real agent runs | `vitest run …/secrets/organization-key-removal.e2e.test.ts` | ENV-1 | Pass | `API-14.txt` | `✓ … keeps a running run on its removed key, refuses a new one by name, and takes a new key for the same organization` | New durable test |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | User-only or accepted-risk notes |
| --- | --- | --- | --- | --- |
| AC-110 update keeps keys, choices, addresses, usage; second start changes nothing; originals unchanged; connected choice kept | Yes | API-05, API-06, API-11, API-12 | Proven | |
| AC-114 failed conversion: no half conversion, page says so, app and other secrets work, next start converts; damaged entry as before | Yes | API-05, API-13, API-01 (write failure, invalid content; page state in `KeyVault.spec.ts`) | Proven | "Page says so" for the failed states is a component test and the built API's `state`; not looked at in a browser |
| AC-115 pre-label vault, labelling stopped halfway, new installation | Yes | API-01 (pre-label then conversion; labelling resume; prerequisite order), API-05 and API-14 (new installation, first key) | Proven | "Halfway, then converted" is shown by those tests together, not by one run |
| AC-116 remove the key in use: row stays; new run refused by name; running run goes on; re-entry same ID and past usage | Yes | API-14 (owning node), API-06, API-12 (connected), API-08 (row) | Proven | |
| AC-117 type a new key over the old one: one save; next run uses it | Yes | API-08, API-11, API-14, API-06 | Proven | |
| AC-111 remove "Private": asked first; gone; "removed organization" in statistics; same name again is new | Yes | API-08, API-11, API-06, API-01 | Proven | |
| AC-118 used name, no name, no key: refused in place, nothing saved | No | API-08, API-01 | Proven | |
| AC-119 which organization comes into use | No | API-01 (`secret-vault-lifecycle`, both clauses), API-14 (first key) | Proven | |
| AC-120 connected node: "No key" and refusal with the name; then works without a new choice | Yes | API-06, API-12 | Proven | |
| AC-121 API keys tab, en and zh-CN, wide and 390 px, one and two organizations; no budgets | No | API-08 | Proven | |
| AC-122 Token tab and Token Statistics name the organization; usage before and after is one group | Yes | API-11, API-09 | Proven | |
| QR-101 no key, access key or vault content in logs, records, errors, output, pictures, commits | Yes | API-05, API-06, API-12, API-14, API-10, API-01; secret gate over the evidence commit | Proven | |
| QR-102 the conversion reads no provider secret | No | API-01 (reads only the three records) | Proven | |
| QR-103 a failed conversion locks nobody out | Yes | API-05, API-13 | Proven | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 97% | All part A criteria above | AC-115's halfway case is composed; failed-vault page not seen in a browser | One start of a halfway-labelled vault; a browser view of the failed state |
| Changed-boundary execution directness | 94% | 97% | API-05, 06, 11, 12, 13, 14 | A few rules proven at unit level only (AC-119, QR-102) | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | Two built nodes over HTTPS; a released server's data; real pages | The model provider is a loopback stream; web served by the dev server | A live call with the test vault (excluded by approval) |
| Environment, configuration, identity, and fixture fidelity | 93% | 95% | Released build in API-11; release's ledger in API-05; fresh-clone build | One platform (macOS arm64); some released-form records are constructed | Release runners |
| Failure, edge-case, lifecycle, and recovery evidence | 96% | 97% | Failed and damaged conversion, retry, removal and re-entry on both node kinds | Nothing material | — |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | API-08, 09, 10, 11, 12 | No packaged-app UI run (no shell change); no touch-device pass | Packaged app on a phone and desktop |
| Durable regression coverage quality and relevance | 93% | 96% | Five new server test files, one extended probe, two probe faults fixed | Connected-page and cross-release journeys are temporary (old build; 60 s waits) | A connected-page browser probe |

- Overall post-repository confidence: 84.4%
- Overall final confidence: **96.0%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - `origin/personal` is at `9fe59f0adf`, 75 commits past the merge base; only `autobyteus-web/generated/graphql.ts` changed on both sides, and theirs includes a Claude token-usage reader refactor. No merged result was validated.
  - No live provider call, no packaged-app UI run, macOS arm64 only.

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `Browser`, plus built servers (two nodes; released then new)
- Confidence gap or residual risk it addresses, and the expected gain: after the repository cases no real page had been seen, and no data written by a released build had been upgraded
- Browser validation needed, and why or why not: needed, because the change is a Settings page, a failure card and usage views
- If `Not Required`: N/A
- If `Blocked`: N/A

## Desktop Application Validation

- Approach executed: web-equivalent pages in Chrome against built servers; the packaged app was built (API-02), not launched
- Cases proving web-equivalent behavior: API-08 to API-12. No preload, IPC, window or lifecycle change in this ticket
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: packaged-app UI, counted in the user-surface score

## Persisted-Data Transition Checks

- Approved persisted-data decision: migration required (DEC-111, DEC-113): the new record and column are added beside the originals
- Representative existing data used: a released-form vault with that release's migration ledger (API-05, 06, 12, 13); a key and usage written by `v1.5.24-beta.7` itself (API-11)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the migration outcome: API-05 (completion, second start), API-05 and API-13 (failure, retry), API-11, API-01
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: other platforms

## Compatibility / Legacy Scope Check

- Requirements or design introduce or tolerate backward compatibility: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility: `No`
- Reroute classification used: none
- Upstream recipient notified: none

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path | Change | Case IDs | Removal rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/app-data-migrations/provider-organizations-startup.e2e.test.ts` | Added | API-05, API-13 | — |
| `autobyteus-server-ts/tests/e2e/app-data-migrations/helpers/labelled-vault-install.ts` | Added | API-05, 06, 13 | — |
| `autobyteus-server-ts/tests/e2e/secret-management/secrets/shared-organization-lifetime.e2e.test.ts` | Added | API-06 | — |
| `autobyteus-server-ts/tests/e2e/secret-management/secrets/organization-key-removal.e2e.test.ts` | Added | API-14 | — |
| `autobyteus-server-ts/tests/e2e/secret-management/secrets/gemini-organization.e2e.test.ts` | Added | API-07 | — |
| `autobyteus-web/tests/e2e/llm-providers/provider-api-key-save-probe.mjs` | Updated | API-08 | — |
| `autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs` | Updated (probe race) | API-09 | — |
| `autobyteus-web/tests/e2e/runtime-availability/agent-runtimes-now-probe.mjs` | Updated (socket in file scan) | API-10 | — |

- Added, updated or moved paths attached for proportional test-code review: `Yes`
- Diff or repository evidence for removed paths: none removed. Review the diff `7f7300e723..cb725caa70`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider (Anthropic) | Loopback Messages stream that records which invented key called | Approval excludes live providers here | Proves which key is used, not the provider's acceptance |
| DeepSeek, AGY CLIs | The project's scripted gates | Accounts | Only the selected cases |
| Released connected-node and vault records | Constructed in the released form with the release's ledger | One old build cannot produce every shape | API-11 covers a key and usage truly written by the old build |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Temporary journeys (API-11, API-12) and an old-server bootstrap, in the scratch clone only | Yes | Removed after each run; sources kept in evidence | Done; never in the ticket worktree |
| Scratch folder (two clones, builds, scratch HOMEs, browser output; 25 GB) | Yes | Deleted | Only the full run logs remain (3.6 MB, `/private/tmp/a1097`) |
| Nodes, web servers and browsers started by the cases | Yes | Stopped by each case | No process of this run is left |
| A headless Chrome from another agent's `mobile-demo-crawl-probe.mjs` | No | Left alone | — |
| `autobyteus-application-*/dist` and `autobyteus-server-ts/tests/.tmp/server-data` in the worktree (dated before this round) | No | Left in place, not committed | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: the rule for a passed API/E2E round on the reviewed route (proportional test-code review)
- Notes:
  - Observed, unchanged from `6db0e7a26c`, not counted as failures: a connected node's Key Vault page shows the owner's list up to 60 s old and has no button to ask again while connected; the key field's errors are `role="alert"` without `aria-invalid`/`aria-describedby`, which the design's accessibility paragraph names while keeping "the app's present key field".
  - Follow-up `FU-002` (Chinese heading "LLM models") added to `follow-ups.md`; not part of this ticket.
