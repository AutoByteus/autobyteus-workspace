# Provider organizations · API/E2E investigation · autobyteus-1097

## Independent Group Pick

Before the implementation plan, from SR-021, the diff against 6db0e7a26c and TEST-CATALOG.md:

- secrets (record, CRUD, import, sharing and test vault), migrations and server-lifecycle (ledger and readiness), integrations (relay), llm-providers (Gemini, Qwen), evaluation-instances, computers (key choice), node-access (owner and phone), token-usage (both tables, summary and statistics), stream-contracts and streaming (usage message), conversation-view (failure line), runtime-availability and agent-runtimes-page (key status), settings and web-shell (copy), build-release (generated documents/demo), others (always).
- Rules 3,5,7: app-pages, remote-collaboration, autobyteus-runtime, deepseek-runtime, compaction, teams, orgs and collaboration (vault helpers, summary or refusal); check other importers by search. Rules 6,9: migrations, server-lifecycle, nodes, projects, remote-collaboration and app-runtime startup; inspect run-history, user-files, context-files and phone for a read of the payer (no move of conversations). Rule 10: inspect codex-runtime, claude-runtime, grok-runtime, acp-runtime, antigravity-runtime, app-config, runtime-accounts for changed readiness; no new launch contract.
- Other groups: no vault, payer read, selected key, migration or shared-test change known; expand from search and plan.

## Basis, boundaries and execution discovery

Round 1, Large / High, reviewed. requirements-doc part A SR-016, design-spec SR-021 (DS-1..5), data-contract §§1/2/5/7, investigation A-01..15, solution/architecture/implementation and code-review records through IR-003/CRR-002. Branch codex/autobyteus-937-spend-budgets, target origin/personal. Not part B. DS-1 migration required: not a background read fallback. UTF-8 content rejected by the parser is distinct from a failed decrypt (DEC-114). Preserve the released vault, IDs, choices, SQL amounts and backup columns. DS-2 separates a payer from its replaceable secret; DS-3/4 retain a running binding, not a forever-cached shared value. DS-5 attribution and display cross the wire.

Root AGENTS.md, TESTING.md (only guideline), TEST-CATALOG.md, server/web AGENTS.md and package scripts, server scripts/integration-test-prerequisites.mjs, tests/e2e helpers faithful-upgrade-ledger, key-vault, test-support/live-e2e, web probe headers and .github/workflows/release-desktop.yml. Node 22, pnpm 10.28.2, Darwin arm64. One heavy process, cap workers, private HOME/TMPDIR and env -i for server and probes, local SQLite and ephemeral ports, owned synthetic grants, invented values only, no real vault, CLI login, provider, desktop profile or rollout. Install frozen on clone; macOS build before development prep (Prisma, generated GraphQL and tracked contracts match fresh-build inputs). Check launch, readiness, stop and remove only owned roots. Web-equivalent Settings, not an IPC or shell change.

## Existing durable coverage / union

Implementation adds mcp-and-tool-lists (independent secrets), agent-runs (event), ts-llm/media-tools (Gemini selection), skills, ts-multimedia, ts-public-surface, ts-utils (former ts-other split); keep. Extra rule 10 / rule 7 groups from independent pick plus indirect groups listed under IR-003 Decisions: Still Valid, no change to unrelated launch, account or tool paths. Old route, keyChoices, key_id, keyId, heldKeyIdOf, labelSavedKeys, KeyringIndexWriter and usage translation search in tests/test-support leaves migration fixtures and unrelated mobile application ID. No current reader should use those backups. All changed files in git diff 6db0e7a26c...7f7300e723: keep IR-003 updates including new migration cases and replacement of live-label setup. No stale suite for removal. Keep streaming reconnect and renderer contention tests but do not select (neither reads usage; use event and conversation-order instead). No computer-live: requires real test vault and Docker engine; selection guard covered separately. Keep account-only tests without enabling them. No mixed versions, downgrade or pre-start import. Add durable built conversion and two-node cases; extend existing journeys where missing. Use temporary comparisons for visual references, not goldens.

## Planned Cases

| ID | Trace | Reality | Boundary and decision |
|---|---|---|---|
| API-01 | UC-022..033 | No user sequence | Reused IMP-02..11,13 and CRR-001 streaming. No base merge; since 1d1682aea1 only comments, single-secret error description, docs, catalog and computer leak guard; IR-003 checks that delta. Unit migration fixtures V1..10 C1..6 U1..3, import, independent secrets, key lifetime, Gemini, strict contracts, refusal UI, gates, render. |
| API-02 | build | No user sequence | Fresh clone frozen install, licensing/hygiene, unsigned macOS ARM64 workflow build and Prisma/terminal verification. |
| API-03 | AC-110/122 | No user sequence | integration:prepare then three changed integration suites (relay, store, atomicity); conversation-order for runtime imports. |
| API-04 | gates | No user sequence | others gaps, typechecks on final test changes, ticket cycles, demo build, secret and catalog gates. |
| API-05 | UC-022/033 AC-110/114/115 | Passed | Add built upgrade/restart, released ledger and encrypted records, usage columns, healthy malformed content and retry. |
| API-06 | UC-023..029 AC-111/116/117/120 | Passed | Built sharing + connected node: select, read, exchange/remove/replace at source, check fresh and held bindings; use test-owned client. |
| API-07 | UC-022..033 | No user sequence | Changed E2E paths: vault, node access, evaluation, migration, app, native, Qwen, availability, token ledger, remote delegation and scripted DeepSeek. Select impacted cases, not account-only ones. |
| API-08 | AC-116..119/111/121 | No user sequence | provider-api-key-save probe, full settings, compare en/zh-CN wide/390 with design eaa23a5e and SR-020/021. |
| API-09 | AC-122/111 | No user sequence | token-statistics-ui probe, meter and statistics payer including historical usage. |
| API-10 | UC-028 AC-116 | No user sequence | agent-runtimes-now probe with scripted status. |

## Reality checks

| ID | Trigger | State, timing and controls | Verdict |
|---|---|---|---|
| API-05 | User updates a labelled installation | Earlier migrations completed; version-shaped records only while stopped, malformed content per AC-114, repair between starts; no live tampering | Passed |
| API-06 | User replaces an expiring key or removes it before adding a replacement | A second node already chose that organization and resolved its key. Allow normal list refresh; distinguish a running run from a new request. No artificial clock or concurrent writes | Passed |

## Deferred / escalation

No independent live-provider assertion; approval excludes these. No claim for signing/notarization or foreign runner steps. A failed critical check goes to failure review; unsafe required proof needs a designer decision. No open reality check.

API-08 extension (UC-023/024 as written): after two saved rows, confirm key-only removal, re-enter and compare the same in-use row, then remove the spare organization. Real Settings opened in both languages on each list; inspect heading visibility, stacking, Add, absence of budget tabs. API-06 includes the connected install's pre-update choice: normal update of a node with a saved override; use the built owner's current, same-version address and grant. Loopback provider answers immediately, no held response or changed clock.

API-07g | UC-028, as written (AC-116, SR-018) | add in-process real REST deletion on Gemini AI Studio with Express configured; run resolver must refuse before transport, no live key or provider.

## Additional planned case
| ID | Trace | Reality | Boundary |
|---|---|---|---|
| API-11 | UC-022/023/024/030 AC-110/111/116/122 | Passed | Temporary journey: compare actual older and newer usage of the same organization after an upgrade, then remove an organization. Existing statistics probe proves unattributed rows but does not make usage through a key. |

| ID | Trigger | State, timing and controls | Verdict |
|---|---|---|---|
| API-11 | An owner updates, exchanges an expired key, makes another run, compares costs and removes a retired payer | Real released build, stopped before changing binaries, otherwise same owned node; local Messages answers; first run closed before exchange, two runs in the same reporting period. No clock changes or delayed network. | Passed |

API-08 required field subcases | UC-025, as written (AC-118) | Before the existing competing-write case, prove blank name and blank value with both the actual Add form and direct REST on the same empty provider; inspect the field refusal, lack of POST from the form and lack of persistence. Neither older duplicate-name test proves these.

## Selection details during execution

- API-02 actual fresh inputs: shared library, backend, stream package imports/build outputs, schema + generated web. API-03a re-prepares SDKs, watcher runtime and Brief Studio as the integration script requires. API-03b relay, both SQL tests, and prompt-removal; 03c conversation-order (includes transitive runtime imports). API-04a server gate after tests, 04b demo, 04c..g the remaining executable others group (catalog/scripts, TS, server, web, native-input-history). Reused the five unaffected architecture scans, repeated e2e-node-credential-paths because the test source set grew. native-video-node.mjs supplies a running backend to phone recordings and is not an assertion suite. No device recording or pairing for the Settings page.
- API-07a changed server E2E paths without specialized gates (includes simulated AGY usage and non-live native provider); 07b scripted DeepSeek selection; 07c RC-01 reaches the changed canary setup; 07d EVI-1/4 carry local/remote keys and failure. 07g specific Gemini refusal. No account data or test-vault gate in any command. The new server suites and helper are commit 62bce3f63c. Coverage files copied into the clean build tree, no product changes. origin/personal advanced independently to 48733a5f14; merge base remains 6db0e7a26c. No assertion here about a merged result.
- API-11 runtime plan detail: older binary from tag v1.5.24-beta.7 (751733192f), current test-server bootstrap, change only app entry and working directory for older server. On a single database, use current built server after the update. Keep test agent definitions, perform real run termination. Use /chat and /settings, not an Electron main-process assertion.

API-09r | No user sequence (existing probe) | Needs Update: TS-E2E-002 on days 1–4 uses applyCustomRange, which waits for a sent request, then reads cards during outstanding fetch. On Jan 2 API-09 saw 6 analytics requests, 5 responses and no billed card at line 447. That path is unchanged since base; ORGANIZATION is first exercised later. TESTING rules 9,12: local baseline probe fix in separate commit; wait for response and actual cards; re-enter same probe from cold launch, same real day, no mock or timeout change.

API-10r | No user sequence (existing probe) | Needs Update: MRP-01..06 pass. MRP-07 assumes everything but directories is a data file; Darwin returns -102 on open of the server's local-control.sock. Socket created in all built nodes independent of this diff. TESTING rule 9 baseline fix: exclude sockets by dirent type only, preserve scan of files, never write marker values on hits. Rerun same probe; the final scan depends on the earlier flows.

## Group Evaluation

Reviewed the group file lists via the test catalog and the exercised boundaries above (including all former ts-other files via IMP-05). Agree with IR-003 on each. Counts below include this round's first three additional suites, not helper files; API-13 later added a third test to the startup suite and API-14 one file to `secrets`. Judged again with both: `migrations` still holds one persisted-data mechanism (the damaged entry is the same start-up conversion meeting unreadable data), and `secrets` still holds the vault's organization and key lifecycle (the new file is that lifecycle on the owning node). The implementation handoff puts both areas in these groups; no difference to settle, nothing moved. `check:test-catalog` passes. No tests moved by API/E2E, no mixed group newly identified.

| Group | One feature? Why |
|---|---|
| migrations | Yes (40): released record fixtures, runner ledger, SQL and built restart test one persisted-data transition mechanism. |
| server-lifecycle | Yes: schema readiness guards the start, not a way of translating usage. |
| secrets | Yes (34): owner storage, client grants, form and resolution lifecycle; even the Gemini test stops at resolution. |
| ts-other | No, retired. Client trust, credentials, skill discovery and unrelated library functions had no single reason to run together. |
| ts-multimedia | Yes: media clients and the factory selecting one. |
| ts-prompt | Yes: template and builder compose prompts. |
| ts-public-surface | Yes: import/export and boundary tests pin the public package contract. |
| ts-utils | Yes: tests of the library utility layer, not a consumer feature. |
| skills | Yes: loader and registry form the skill lifecycle. |
| node-access | Yes: fingerprint and node/phone admission establish trust. |
| stream-contracts | Yes: strict schema composition determines wire compatibility. |
| streaming | Yes: reconnect, event conversion and rendering track the live stream, not the accounting ledger. |
| computers | Yes: control and tool delivery, including credential separation on a computer. |
| token-usage | Yes: recorded usage through analytics, run detail and meter, including the range probe. |
| conversation-view | Yes: refusal is rendered in the same conversation as the turn. |
| agent-runtimes-page | Yes: runtime page interactions and account display. |
| runtime-availability | Yes: discovery and diagnostic readouts including runtime probe and its privacy check. |
| llm-providers | Yes: model selection and provider setup, including the key form from Settings. |
| autobyteus-runtime | Yes: native provider runs and their resume contract. |
| deepseek-runtime | Yes: dsh agent lifetime through the native relay. |
| evaluation-instances | Yes: provision and dispose an instance with model access. |
| integrations | Yes: outbound integration credentials, including the relay. |
| app-pages | Yes: Studio application surfaces; the key-problem test checks only what an application sees. |
| remote-collaboration | Yes: peer delegation; vault setup serves the peer checks. |
API-11 | UC-030, as written | Include zh-CN 390 statistics group and en wide, supplementing API-09r language matrix and IMP-11 narrow meter.

## Additions 2027-01-02 (after the runtime hand-over; round API-REV-001 continues)

Two gaps remained at the post-repository scores: no real browser view of a connected node's Key Vault page, and the payer lines of Token Statistics' Run details not seen after an upgrade. API-11 was interrupted during start-up by the hand-over (no result); it runs again with the second item added. Both are temporary browser journeys, not durable coverage: API-11 needs the previous release's built server, and API-12 repeats in a browser the server behaviour API-06 already holds durably, while the page's own states are held by `KeyVault.spec.ts`.

| ID | Trace | Reality | Boundary |
|---|---|---|---|
| API-11 (extended) | UC-030 AC-110/111/122, T-1 | UC-030, as written | Token tab shows the exact sentences "Billed to “Company”" and "Billed to a removed organization"; Token Statistics → Run details, each of the three runs opened, shows the same sentence. |
| API-12 | UC-029 AC-120 REQ-112/113, K-5/K-11/C-5, VIS-011 | Passed | Two built nodes and the real web page of the connected one: upgraded choice, key removed at the source, refusal card, key entered again, organization removed and replaced, Use; Chinese at 390 px. |

| ID | Trigger | State, timing and controls | Verdict |
|---|---|---|---|
| API-12 | The owner of a second computer that uses the first computer's vault opens Settings → Key Vault and a conversation, before and after the first computer's owner removes, re-enters and replaces a key | Connected node chose "Company" before the update (the released choice record). Changes at the source are made one at a time between page visits, through the same REST calls its page makes (API-08 covers those buttons). The page's own opening asks the source again; no clock change, delayed or concurrent request. | Passed |

### API-13 (found while proving AC-114 clause by clause)

AC-114 has a second case (DEC-114): a stored entry that cannot be decrypted closes the whole vault, now already at the start; the app must still open (QR-103) and nothing may change. The migration unit test asserts the closed vault and the unchanged rows, but no built server has been started in that state, so "the app opens" was unproven. Decision: Add Durable Coverage, a third test in `provider-organizations-startup.e2e.test.ts`.

| ID | Trace | Reality | Boundary |
|---|---|---|---|
| API-13 | UC-022 AC-114 (DEC-114) QR-103 | Passed | Built server started on a released-form install whose `vault.keyrings` entry has one damaged byte: it serves, the conversion reads FAILED, the vault refuses, every stored row is unchanged. |

| ID | Trigger | State, timing and controls | Verdict |
|---|---|---|---|
| API-13 | The first start after the update on an installation whose database holds a damaged vault entry | The damage is made while the node is stopped, one byte of the stored ciphertext, as a failing disk would leave it; no live tampering, no delay. The requirement names this case and its outcome. | Passed |

### API-14 (found while proving AC-116 clause by clause)

On the node that owns the vault, "a running run finishes its turn and goes on" after its key is removed was asserted only by the `secret-vault-lifecycle` unit test; the built proof (API-06) is on a connected node, and AC-116 asks for a server E2E. Decision: Add Durable Coverage in the secrets group.

| ID | Trace | Reality | Boundary |
|---|---|---|---|
| API-14 | UC-023/028 AC-116 REQ-108/112 | Passed | Built node with its own vault and real agent runs: remove the key in use, running run goes on, new run refused naming provider and organization, enter a new key, same organization and payer. |

| ID | Trigger | State, timing and controls | Verdict |
|---|---|---|---|
| API-14 | The owner removes an expired key while one of his agents is running, and enters a new one later | The running agent had taken the key in an earlier turn; the removal and re-entry are the Key Vault page's own requests, made between turns; loopback provider answers at once | Passed |
