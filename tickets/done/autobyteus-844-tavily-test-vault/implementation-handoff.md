# Implementation Handoff — autobyteus-844 / PRQ-001: Tavily through the test vault

## Upstream Artifact Package

- Solution Designer's initial package 0a00e0afa2: `requirements-doc.md` (Approved), `investigation-notes.md`, `solution-revision-record.md` (SR-T1), `design-spec.md` (Ready). Prior research: `847-handover.md`, `847-vault-read-probe.ts.txt`.
- Independent architecture review not selected. Design review report / architecture-review record / rework evidence: N/A. PRQ-001 belongs to 844; 847 is not a second deliverable.

## Current Implementation Summary

Initial, IR-001 in `implementation-revision-record.md`; SR-T1. ARCH-REV, CRR, API-REV, DR and triggering findings: N/A within this package. The parent 844 release is held for its real search; this round supplies the test tooling, not the release check.

- AutoByteus: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-847-tavily-test-vault, branch `codex/autobyteus-847-tavily-test-vault`, base origin/personal fffc6a9fa7, implementation f90118258a.
- Lead Radar: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-vault-tavily-key, branch `codex/autobyteus-844-vault-tavily-key`, origin/main 8296d1d → e395d8e. Tests, script and documentation only. No app, manifest, dependency or lockfile change.

## Routing Classification

**Small / Low** confirmed per design-spec Approval Basis: one fixed test-only ID and alias, a read-only operation over the existing store, and test tooling. No new product authority, key destination, deployment or schema. Direct API/E2E. Lightweight self-review: completed. No new design impact or escalation.

## Reviewed Behavior Implementation Trace

| Use case | Implementation and evidence |
| --- | --- |
| UC-T1, REQ-T1 | Server `provider-credential-catalog.ts` → `TEST_ONLY_SECRET_IDS` → existing fixed IDs; `local-import-credential-alias-registry.ts` maps the setup-only alias. Synthetic setup/status list test.tavily.api-key; no search binding. IMP-01/04. |
| UC-T2, REQ-T2/T3 | Lead Radar `tests/e2e/live/live-full-run.ts` real → `support/test-vault-key.ts` → selected build's `autobyteus-ts/secrets/vault/open-test-vault.js` → readTestVaultSecret. Reader returns a SecretValue after close. Script unwraps in SET_SECRET to its own Studio node; the child environment excludes the selector. No environment key path. Real service not run. |
| UC-T3, REQ-T2/T3 | vault-stub follows the same selection and configuration as real but starts the local Tavily stand-in, as stub does. Only stub creates its own synthetic key. IMP-03/04 verify selection, wrapped value and pre-start errors. The search and Bearer comparison are downstream. |
| UC-T4, REQ-T1 | Existing application import scope rejects the alias, including dry run; consumer checks deny Tavily search, MCP and application configuration. IMP-01/04. |
| All, REQ-T4 | AutoByteus `GLOSSARY.md` and `autobyteus-server-ts/docs/modules/secret_management.md`; Lead Radar script usage, TESTING, RELEASE and catalog updated. |

## Direct-route self-review, design health and persistence

- Within scope: yes. The blocker was a test tooling gap, not a product credential or storage defect. Consolidated open/read/close at the existing library owner; `readLiveTestSecret` retains skip/strict policy and propagates entry corruption. Awaiting the read inside try/finally ensures closure and root key clearing even on a failed read. Existing provider-reader path unaffected.
- Verified resolution from the selected build rather than introducing a package dependency. No LEAD_RADAR_TAVILY_KEY references in Lead Radar. No fallback for the two vault modes, compatibility layer, unused path, new shared base or unrelated follow-up. Reviewed changed source files against size guardrails (all well below 500 nonblank lines and 220 changed lines). No deviations.
- The script refuses bad input before creating the node or extracting the release. It retains the authorization comparison and unredacted in-memory presence check, redacts the key in console output and the optional saved node log, and does not print reader causes. Never use a real entry in vault-stub.
- Persisted data: Not Affected (design Approval Basis). No migration, change to production credentials, or change to the application's package contents.

## Environment Or Dependency Notes

Node 22.23.1, pnpm 10.28.2, npm 10.9.8 on macOS. Installed frozen dependencies in the new worktrees. Offline npm cache lacked SDK 0.5.0; normal npm ci --include=dev succeeded. AutoByteus server-only install lacked web parsers for cycles; resolved with workspace pnpm install --offline --frozen-lockfile. Used clean process environments for implementation tests and the CLI, disposable HOME/TMPDIR and synthetic private sources. Ran one step at a time at nice 19 with CPU/memory, uptime and active process checks; elevated load, single-worker tests and serialized package builds. The worktree server is built; leave generated SDK dist out of commits. No push, merge, tag or release.

## Test Impact Plan

Before edits: AutoByteus 0a00e0afa2 on fffc6a9fa7, Lead Radar 8296d1d (origin/main). Read both test catalogs. Searched with git grep across tests and test-support for TEST_ONLY_SECRET_IDS, testVaultOnlyCredentialAliases, test.github.token, AUTOBYTEUS_TEST_GITHUB_TOKEN, listFixedSecretIds/isKnownSecretId, openVerifiedTestVault/openTestVaultReader, readLiveTestSecret, live-test-secret and readTestVaultSecret. Lead Radar tests: LEAD_RADAR_TAVILY_KEY, live-full-run, vault-stub, startTavilyStub and authorizationIsKey. Only the script and its documentation depend on the old key source.

| Group(s) / reason | Decision and check | Criteria |
| --- | --- | --- |
| AutoByteus node-access: secret IDs, access, import | Needs Update: provider-credential-catalog and local-environment-source-reader unit cases for setup-only alias, listing and denied consumers. Still Valid: vault policy, CLI, edit, graph and read tests. Add throwaway setup/status and rejected dry-run application import against built CLIs. | T1, T2 |
| ts-other: library vault entry | Add synthetic success, closure on success/failure, absent entry and absent vault. Still Valid: read-secret-entry, resolver, vault graph tests. | T1, T3, T4 |
| node-access, extensions, mcp-and-tool-lists, antigravity-runtime (catalog #7 shared live-test-secret) | Still Valid: github-credential-proxy live/runtime-shells, three github-private-repository suites, mcp-github-remote-live and agy-skill-definition-changes-transport use the same GitHub helper. Gated, real credentials outside scope. Add direct synthetic skip/strict coverage; search found live callers but no dedicated helper unit tests. | T1 |
| computers, node-access (other search hits) | Still Valid: computer-live and codex-login-token-relay-docker use an independent multi-entry read; no change to openVerifiedTestVault. No new Tavily consumer. | T1 |
| AutoByteus others (always) | Still Valid: secret-management harness tests and catalog, repository, type and cycle checks. | T1–4 |
| Lead Radar tavily (test key), others (always) | Add tests/tavily fake reader cases (success, missing vault selection or entry, unusable vault, older build), run all units including catalog/secret gate, typecheck. Still Valid: app client tests. | T1, T3, T4 |
| Lead Radar real-node, page, deletion, database (#3 tests/e2e/support; #7 removed behavior) | Needs Update: live-full-run script only. Add vault-stub and script refusal checks. Still Valid: gated real-node, upgrade, browser and deletion tests do not import the new live-only module; gated suites and built-node proof to API/E2E. No paid runs. | T3, T4 |

Other groups unaffected: no changes to app, runtime, browser, release tooling, schema, provider or integration behavior. Lead Radar start/results/agent/chat/lifecycle tests also run with npm test. AC-T5 is post-merge only (Solution Designer, Delivery). No private file, real vault, key, installed node or Tavily spend.

## Checks Run

macOS / Node 22.23.1. Exact commands and excerpts in `evidence/implementation/`, committed 7517d8a280. No base merge.

| ID | Check / commit | Criteria | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | Single-worker Vitest, autobyteus-ts and server secrets, f90118258a | AC-T1, T4 | New reader cases failed before implementation on 0a00e0afa2; 29 core + 60 server passed including closure, missing vault/entry, denied consumers, import policy and GitHub skip/strict. IMP-01-units.log |
| IMP-02 | Core build, Prisma, prepare:shared and server build:full, f90118258a | AC-T2–4 prerequisites | Pass, sanitized bootstrap smoke passed. IMP-02-build.log |
| IMP-03 | Lead Radar npm run typecheck, npm test single worker, scripts/check_secrets.sh, e395d8e | AC-T1, T4 | Pass, 279 unit tests (6 new), 42 skipped in gated suites. No secret-like value in 108 tracked files. IMP-03-lead.log |
| IMP-04 | Built CLI setup/status, dry-run import; Vite Node reader and preflight probes, f90118258a + e395d8e | AC-T2, T4; T3 read only | Pass. CONFIGURED test.tavily.api-key; IMPORT_MAPPING_INVALID. Correct wrapped placeholder; no value in output. Script stops before extraction on missing selection, old build, absent vault or missing entry. Both private temp folders removed. IMP-04-local-cli.log |
| IMP-05 | Typechecks, ticket cycles, catalog, licensing, artifact hygiene, web guards and literals, f90118258a | Project gates | Pass. No production errors; test baselines unchanged (848 server, 85 web). 3625 files / 65 groups. IMP-05-gates.log |
| IMP-06 | Remaining secret-management server unit files, single worker, f90118258a | AC-T1 regressions | Pass, 15 files / 143 tests. IMP-06-vault-regression.log |

`pnpm check:module-cycles --ticket`: ticket mode, target origin/personal and merge base fffc6a9fa7556992155839cc812ec3eea22d8a63, HEAD f90118258a3a1c6b27720137c9b5fb569bc3d762. Exit 0, no new pairs and no findings to disposition. No changed contract package, generated web files, GraphQL operations or added build dependencies. No release workflow runs.

## Frontend Rendered-Result Check

Not Applicable: test-vault tooling only; no rendered surfaces or interactions changed.

## Downstream Coverage Hints / API and E2E Still Required

- API/E2E owns independent validation. AC-T3 is **not run by implementation**: the positive probe stops at the returned wrapper. For the built-node search, use a throwaway vault with a unique placeholder only, a clean environment including its explicit selector and a test-owned node, the built worktree server, and Lead Radar e395d8e with a test package. The script's final argument must be `vault-stub`. Check actual completion, nonzero stub calls with authorizationIsKey true and no placeholder in output, responses or optional node log. Do not rely on exit status alone. Check load before heavy jobs, one at a time. Reuse unchanged results; assess the picked gated groups under Lead Radar TESTING.md. Do not access any real key or user data for these checks.
- No real search ran, no credits spent. AC-T5 is not a pre-merge test: follow design order (AutoByteus personal, then Lead Radar main; Solution Designer handles the founder's vault setup, Delivery runs real once after setup). Do not use the private file or the founder's vault during validation. No AutoByteus release for this tooling. Delivery determines whether the held 1.3.0 archive can be reused or must be rebuilt and verified.
