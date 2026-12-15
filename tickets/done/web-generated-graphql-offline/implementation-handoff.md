# Implementation handoff · autobyteus-112 (Task 98 Round 17)

## Upstream artifact package

Worktree `/home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline`, branch `codex/web-generated-graphql-offline`, base `a4048795bb`. All records here are in `tickets/in-progress/web-generated-graphql-offline`.

- Package `894617ab3f`: [approved requirements](requirements-doc.md) SR-001, [investigation](investigation-notes.md) E1–5, [design](design-spec.md) SR-002, [history](solution-revision-record.md), [handoff](solution-handoff.md) and [trial](evidence/SD-01-cause-and-feasibility.log).
- [Review](design-review-report.md) and [revision record](architecture-review-revision-record.md) at `60361fd645`: ARCH-REV-001 Pass 10/10, no findings or rework trigger.

## Current implementation summary

Initial [IR-001](implementation-revision-record.md), SR-001/002, ARCH-REV-001. CRR, API-REV, DR and triggering findings: N/A. [Pre-check coverage map](implementation-coverage-investigation.md) at `a73a79e238`. Code at `1f9b6e0392`.

This was a test isolation defect. The base child ran with a fresh HOME, so Corepack could not see the caller's cached web pin (IMP-01). The test now gives the child that cache location explicitly and forwards the Corepack network flag only if set. The test still isolates HOME and TMPDIR. No skip. The comparison and its changed-schema rejection run unchanged.

## Routing classification

**task_size: Small; architectural_risk: Low (confirmed)** against design § Task Size And Architectural Risk. Only **F** = `autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts` (+17/−2). No API, production, workflow, gate, pin, lock or generated output change. No escalation. No supplemental UI artifacts apply. Lightweight self-review: cache precedence matches installed Corepack; no general environment forwarding, new dependency, skip or changed assertion; scope and module graph checked. DEC-004 requires **Code Review** even though Small/Low ordinarily goes directly to API/E2E.

## Reviewed behavior implementation trace

| UC ID | Result | Path | Evidence |
| --- | --- | --- | --- |
| UC-001 | Offline cached check fixed | F → corepackEnv reads caller settings before spawn → codegen-local.mjs --check --schema-file → web pnpm → byte comparison | IMP-01–03, 05a–c, 09 |
| UC-002 | Online preserved | Same path, empty explicit cache gains pnpm 10.28.1 | IMP-04 |
| UC-003 | Stale guard preserved | Every pass checks both the real schema and the added-type refusal. Offline drift of generated/graphql.ts also fails the first assertion. | IMP-02–05, 06a |
| UC-004 | Missing pin remains a failure | Empty explicit cache wins over populated HOME. The failed child output identifies the download or network policy. | IMP-06b/c |

Scope Guardrail: **Yes**. IMP-10 compares the entire describe block byte for byte and confirms both pins unchanged.

## Key files, assumptions and risks

F alone adds `homedir` and the file-local helper. Precedence: COREPACK_HOME, otherwise node/corepack under XDG_CACHE_HOME, LOCALAPPDATA, or the user's platform cache directory. Nullish selection preserves explicit settings. Architecture tests keep the caller's tool settings in tests/setup/test-environment-isolation.ts.

An offline runner must have the web's 10.28.1; the root's 10.28.2 alone does not suffice ([FU-001](follow-ups.md)). Corepack default-location drift would break offline lookup rather than bypass comparison. LOCALAPPDATA was exercised on Linux, not a native Windows host. No expanded proxy, registry or credential forwarding.

## Task design health assessment implementation check

Matches the reviewed local correction where the test constructs the child environment. **No Refactor Needed**. The production schema and codegen script have no environment fix to make. No design challenge.

## Legacy / compatibility removal check

None introduced or retained. No dead code or new follow-ups found. Shared guidance reapplied; no general helper, new shared shape, design exception or source-size pressure (test only).

## Persisted data transition check

Application data not affected (design § Persisted Data / State Transition Decision). An online download can now persist in the caller's Corepack cache, as for ordinary pnpm use. No migration or compatibility path. All validation used disposable tool caches. No deviation from the design.

## Environment or dependency notes

Linux aarch64, Node 22.23.5, Corepack 0.36.0, installed workspace with Prisma and shared packages. Never stage untracked SDK dist folders. Checks use clean environments, temporary homes and tool caches; no live nodes, provider credentials or real data. Heavy checks serialized.

- **R**: root under unshare --net (no interface up). Copied pnpm 10.28.1 and 10.28.2 under the caller's scratch HOME/.cache/node/corepack/v1/pnpm. IMP-05c instead uses an empty HOME and LOCALAPPDATA pointing at the copied cache root.
- **U**: same offline network, setpriv uid/gid 65534, no groups or capabilities, own test DB folder (original restored), own 10.28.1 only under HOME or XDG. Corepack network flag 0. XDG run also supplied an empty LOCALAPPDATA.
- **O**: network available, explicit initially empty cache. **I**: isolated runner, private loopback-only network and COREPACK_ENABLE_NETWORK=0, explicit scratch COREPACK_HOME holding both pins. **L**: local static check.

## Checks run

V F = from autobyteus-server-ts, `node ./node_modules/vitest/vitest.mjs run F --no-watch --reporter=verbose`; F is package-relative for commands. PATH uses the pnpm Corepack shim. R and U used `env -i` and `unshare --net`; U switched to uid/gid 65534 with `setpriv --clear-groups --inh-caps=-all --bounding-set=-all` before Vitest. Evidence through IMP-12 committed in `497579e756`. Headers identify the scratch wrappers. Full logs are local in `/tmp/graphql-112-NZw1tK`; excerpts preserve the conditions and verdicts. Fail = actual command failure. IMP-01 reproduces the defect. **IMP-06a–c are required failures**: a stale file, missing pin, or denied download must never pass. IMP-06a appends one comment to a scratch copy of generated/graphql.ts and bind-mounts it only in the private namespace; no worktree bytes changed.

| ID | Command / steps | Commit | Env | Exercises | Criteria | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | V F before | `a73a79e238` | R | Base current schema | AC-001 | Fail | [IMP-01-base.excerpt.log](evidence/IMP-01-base.excerpt.log) | 10.28.1 cached but Corepack tries download, EAI_AGAIN |
| IMP-02a | V F #1 | `1f9b6e0392` | R | Cached HOME | AC-001 | Pass | [IMP-02a-offline.excerpt.log](evidence/IMP-02a-offline.excerpt.log) | 1 passed |
| IMP-02b | V F #2 | `1f9b6e0392` | R | Cached HOME | AC-001 | Pass | [IMP-02b-offline.excerpt.log](evidence/IMP-02b-offline.excerpt.log) | 1 passed |
| IMP-02c | V F #3 | `1f9b6e0392` | R | Cached HOME | AC-001 | Pass | [IMP-02c-offline.excerpt.log](evidence/IMP-02c-offline.excerpt.log) | 1 passed |
| IMP-03 | pnpm -C autobyteus-server-ts exec vitest run F --no-watch --reporter=verbose | `1f9b6e0392` | I | Primed explicit cache | AC-001 | Pass | [IMP-03-runner.excerpt.log](evidence/IMP-03-runner.excerpt.log) | network flag=0, 1 passed |
| IMP-04 | V F, initially empty explicit cache | `1f9b6e0392` | O | Online download and compare | AC-002 | Pass | [IMP-04-online.excerpt.log](evidence/IMP-04-online.excerpt.log) | cache after run: 10.28.1 |
| IMP-05a | V F --cache=false | `1f9b6e0392` | U | HOME fallback | AC-001 | Pass | [IMP-05a-nobody-home.excerpt.log](evidence/IMP-05a-nobody-home.excerpt.log) | CapEff and CapBnd zero, 1 passed |
| IMP-05b | V F --cache=false | `1f9b6e0392` | U | XDG over LOCALAPPDATA, uncached HOME | AC-001 | Pass | [IMP-05b-nobody-xdg.excerpt.log](evidence/IMP-05b-nobody-xdg.excerpt.log) | no HOME cache, 1 passed |
| IMP-05c | V F | `1f9b6e0392` | R | LOCALAPPDATA only | REQ-001 | Pass | [IMP-05c-localappdata.excerpt.log](evidence/IMP-05c-localappdata.excerpt.log) | 1 passed |
| IMP-06a | Append drift in private bind mount and rerun IMP-03 | `1f9b6e0392` | I | Stale generated file | AC-003 | Fail | [IMP-06a-stale.excerpt.log](evidence/IMP-06a-stale.excerpt.log) | is out of date, outside hashes equal |
| IMP-06b | V F, empty explicit cache | `1f9b6e0392` | R | Missing pnpm | AC-003 | Fail | [IMP-06b-empty.excerpt.log](evidence/IMP-06b-empty.excerpt.log) | pnpm-10.28.1.tgz and EAI_AGAIN |
| IMP-06c | V F, empty explicit cache with network flag 0 | `1f9b6e0392` | R | Enforced network prohibition | AC-003 | Fail | [IMP-06c-disabled.excerpt.log](evidence/IMP-06c-disabled.excerpt.log) | Network access disabled by the environment |
| IMP-07 | pnpm -C autobyteus-server-ts typecheck | `1f9b6e0392` | I | Server | AC-004 | Pass | [IMP-07-server.log](evidence/IMP-07-server.log) | 848 in 275 files |
| IMP-08 | pnpm -C autobyteus-web typecheck | `1f9b6e0392` | I | Web and shared tests | AC-004 | Pass | [IMP-08-web.log](evidence/IMP-08-web.log) | 85 in 35 files |
| IMP-09 | pnpm -C autobyteus-server-ts test:unit | `1f9b6e0392` | I | Full server suite | AC-004 | Pass | [IMP-09-unit.excerpt.log](evidence/IMP-09-unit.excerpt.log) | F 1 test passed |
| IMP-09b | Compare case failures and totals with Round 16 IMP-07a–c | `1f9b6e0392` | L | Suite baseline | AC-004 | Pass | [IMP-09b-compare.log](evidence/IMP-09b-compare.log) | Exact failure sets outside target |
| IMP-10 | Compare paths, test body, scratch env and pins to base | `1f9b6e0392` | L | Scope | AC-004 | Pass | [IMP-10-scope.log](evidence/IMP-10-scope.log) | identical describe block, 3 expectations |
| IMP-11 | pnpm check:module-cycles --ticket | `1f9b6e0392` | I | Graph | AC-004 | Pass | [IMP-11-cycles.log](evidence/IMP-11-cycles.log) | new reciprocal folder pairs: 0 |
| IMP-12a | pnpm check:test-catalog | `1f9b6e0392` | I | Catalog | AC-004 | Pass | [IMP-12a-catalog.log](evidence/IMP-12a-catalog.log) | 3618 test files |
| IMP-12b | python3 scripts/check_licensing.py | `1f9b6e0392` | I | Licenses | AC-004 | Pass | [IMP-12b-license.log](evidence/IMP-12b-license.log) | Licensing is consistent |
| IMP-12c | python3 scripts/check_repository_artifact_hygiene.py | `1f9b6e0392` | I | Tracked files | AC-004 | Pass | [IMP-12c-hygiene.log](evidence/IMP-12c-hygiene.log) | hygiene check passed |
| IMP-13 | bash scripts/check_secrets.sh a4048795bb..HEAD | `497579e756` | I | Commit range | Hygiene | Pass | [IMP-13-secret.log](evidence/IMP-13-secret.log) | no secrets found |

Both typecheck commands passed with zero production errors and unchanged test-file baselines: server 848 in 275 files, web 85 in 35. Nuxt prepare also warned about duplicated store imports outside this change. IMP-09: 10,886 passed, 15 skipped, 0 failed across 1,259 files (5 skipped). The GraphQL case passed in the full suite.

Baseline: [Round 16 IMP-07a](../../done/user-file-routes-etag-tests/evidence/IMP-07a-suite.excerpt.log), [b](../../done/user-file-routes-etag-tests/evidence/IMP-07b-suite.excerpt.log), [c](../../done/user-file-routes-etag-tests/evidence/IMP-07c-suite.excerpt.log). IMP-10 confirms identical non-ticket paths and content at `db7ec490f2` and `a4048795bb`. All three baseline runs failed F. Run a had no other failure. Runs b and c also had a 5 s timeout in `application-framework-boundaries.test.ts`: “keeps the complete current TS/JS/Vue tree inside AFB-001 through AFB-005” in b, “guards the exact SR-011 host definition and public/general run authority” in c ([known FU-002](../../done/user-file-routes-etag-tests/follow-ups.md)). Both passed here (3,571 ms and 3,038 ms). IMP-09b matches run a exactly outside F, with no new failures or increase in skips.

Base merged this round: **No**. At IMP-11 origin/personal had advanced to 8016b7327c; the merge base remained a4048795bb. No incoming changes to F, the codegen script, generated file, web pin or test setup. Ticket cycle check: no warning. Re-fetch and verify integration before merge.

Not run: broader integration, E2E, renderer, desktop, packaging or live-provider suites (none runs this test). No separate production codegen build; F supplies the real schema from source to the same check. No release, publish, version or tag.

## Frontend rendered-result check

Not Applicable: server architecture test only. No UI change.

## Downstream coverage hints and API/E2E work remaining

Review the narrow env and missing-cache failure; reuse the recorded results. For an isolated runner prime COREPACK_HOME with the web pin as well as the root pin. API/E2E owns independent coverage assessment and remaining ticket-wide guards. DEC-004 requires independent code review before merge. DEC-005: re-fetch before integration and communicate the merge SHA to the Project Task Manager via Solution Designer for autobyteus-16.
