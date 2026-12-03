# API/E2E Execution Coverage Report — autobyteus-710

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision: `API-REV-001`. Progress log: `api-e2e-test-progress.md`.
- Round and trigger: Round 1, IR-001 (code `aaf76b73d1`, documents `15036e3b0e`), direct. Deviations: the load (below).
- **Validated tree:** my own checkout of `15036e3b0e` (`/tmp/api710/clone`): frozen install (`CI=true`),
  `prepare:source`, the server build, `test:integration:prepare`.
- Evidence folder: `tickets/in-progress/mcps-json-preserve-710/evidence/api-e2e/`.
- Load: `uptime` first, one heavy run of mine at a time, no wait loops. The machine's load stayed at 42–110 all afternoon
  (system daemons; another agent's narrow `test:nuxt` files during my unit run). I ran the narrow checks first and the
  whole suites as single runs, and record that they started above 20: unit at 110, the E2E at 42.

## Routing Classification

- Small / Low, `Direct Low-Risk`, output `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | gates | typecheck, web guards | `pnpm -C autobyteus-server-ts typecheck`; the three web guards | own checkout | Pass | `API-001-gates.txt` | `production errors: 0`, `965 (baseline 965)`, `PASS`; three "Passed" | — |
| API-002 | AC-001…003 red first | server unit | the preserve spec on the fix; then with the base's `file-provider.ts` and `store-utils.ts` | own checkout | Pass (red on base, green on fix) | `API-002-spec-red-first.txt` | fix `10 passed (10)`; base `10 failed (10)` | checkout restored |
| API-003 | AC-004 | built server, GraphQL | the implementer's harness `IMP-AC004-built-server.mjs` | own build | Pass | `API-003-ac004-harness.txt` | every check `true`, `crlfKept: true`; the server list matches each step | base run Reused (IMP-01); my probe below adds a base run |
| API-004 | regression | server unit, integration, whole E2E | `pnpm test:unit`; `pnpm test:integration`; `pnpm test:e2e` (AGY failure gate on) | own checkout | Pass (one unit failure red on the base, FU-003) | `API-004-server-unit-integration.txt`, `API-004b-work-journal-base-red.txt`, `API-004c-server-e2e.txt` | unit `1 failed \| 1154 passed`; integration `96 passed \| 21 skipped`, `553 passed`; E2E `223 passed \| 101 skipped (324)`, `1036 passed`, no failure | the unit failure is `work-journal-run-updater.test.ts` N1, red on the base `c91d5ce471` and from 695's `4ee91427f6` (bisected); every MCP E2E file passes, `mcp-bulk-import` and `mcp-secrets-in-vault` included |
| API-005 | REQ-001…004 through the API: the vault move, the Settings import, concurrency, no-op, refusal | built server, GraphQL | my probe `API-005-probe710.mjs` on a CRLF, 4-space file with an extra top-level key before and after `mcpServers`, unknown fields, a compact entry, `1.0`, `1.50` and `é`; on the fix, and on a base build (the two base files swapped in, rebuilt, then restored and rebuilt) | own build; base build | Pass (fix); base reproduces the defect | `API-005-probe-fix.txt`, `API-005-probe-base.txt` | fix: every check `true` in P1…P5; base: P1…P5 each have false byte checks (other entries, `myNotes`, `zTrailer`, CRLF, `beta`'s `x-note` on import), the no-op rewrites the file, the duplicate is rewritten | details below |
| API-006 | AC-005 | docs | the module doc diff; the handoff's release-note line and audit table | — | Pass | the doc diff in the branch | "What the app changes in `mcps.json`" | the release-note line is for delivery; the audit is FU-001 |

### API-005 in detail (fix)

- **P1, the vault move** (`mcpSecretMoveCandidates` → `moveMcpSecretsToVault` for `alpha` / `env:API_TOKEN`):
  - every byte outside `alpha`'s entry is unchanged;
  - `alpha` keeps `x-note`, `enabled: false` and its other env value;
  - the value became `{ vaultSecretId }`, and the plain value is gone from the file;
  - the backup equals the file before the move.
- **P2, the Settings import** (`importMcpServerConfigs` with an existing `beta` and a new `epsilon`):
  - `Imported: 2, Failed: 0`;
  - `beta` is updated, keeps its `x-note`, and stays on one line;
  - `epsilon` is added;
  - `alpha`'s entry from P1, `gamma`, `myNotes`, `zTrailer` and CRLF are unchanged.
- **P3, eight concurrent `configureMcpServer` creates:** all eight are in the file and in the API, with no error, and
  every byte before the new entries is kept.
- **P4, a no-op update of `gamma`:** the bytes and the mtime are unchanged.
- **P5, a file with `beta` twice:** the update is refused, `MCP server 'beta' in mcps.json appears 2 times`, and the file
  is unchanged.
- **P6, observation:** a `0600` file is `0644` after a save, on the fix and on the base alike. That is the temp-and-rename
  write, so this change didn't cause it, but the file can hold plain secrets: **FU-002**, urgent, sent.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-002, API-005 (P1, P2) | Proven | — |
| AC-002 | Yes | API-002 | Proven | — |
| AC-003 | Yes | API-002, API-005 (P4, P5) | Proven | — |
| AC-004 | Yes | API-003, API-005 | Proven | — |
| AC-005 | Yes | API-006 | Proven | the release-note line is applied by delivery |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 96% | 96% | AC-001…005 proven; red first reproduced; the base probe reproduces every loss | — | — |
| Changed-boundary execution directness | 96% | 96% | all four writes through GraphQL on a built server, the import and the vault move included | — | — |
| Cross-boundary integration realism and mock gap | 95% | 95% | real server, real file lock under eight concurrent saves, the app's own vault | — | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | `env -i`, synthetic data dirs under `/tmp/api710`, own checkout and builds | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 94% | 94% | duplicate refusal, no-op, missing file and `mcpServers` (spec), the move's backup | a symlinked `mcps.json` was read, not run (FU-002) | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | the Settings page's server calls are the GraphQL mutations exercised; no UI change | — | — |
| Durable regression coverage quality and relevance | 95% | 95% | the preserve spec (10 cases, red on the base); the whole suites green apart from FU-003 | — | — |

- Overall: 95%. Every critical criterion proven: `Yes`. Any category below 90%: `No`.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`. The built-server probe on the fix and the base, and the whole suites, are the realistic layer.

## Follow-ups (`follow-ups.md`)

- **FU-002** (urgent, security): a save resets a restricted `mcps.json` mode to `0644`, on the base too. Sent to
  `/solution_designer` at once.
- **FU-003** (urgent, a test red on the base): `work-journal-run-updater.test.ts` N1, red from 695's `4ee91427f6`. Sent
  to `/solution_designer` at once.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| the base files swapped in for API-002 and API-005; the checkout moved for the bisect | Yes | `git checkout 15036e3b0e` (and of the two files); the server rebuilt from the fix | restored; `git status` shows no tracked change; the E2E ran on the rebuilt fix |
| `/tmp/api710` (checkout, data dirs, homes, logs, the probe) | Yes | kept until the ticket is Terminal; removed by that exact path | — |
| background runs | Yes | each ended by itself | `pgrep -f api710`: none |

## Latest Authoritative Result

- Result: **`Pass`**, 95%. New follow-ups: FU-002, FU-003 (both urgent, sent).
- Next recipient: `/delivery_engineer`.
