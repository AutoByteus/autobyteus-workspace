# API/E2E coverage investigation — autobyteus-870

## Investigation meta and authority

Round 1, 2026-12-16, triggered by implementation-handoff.md and implementation-revision-record.md IR-001. No prior round, delivery revision or supplemental requirements. Current plan here; result history api-e2e-revision-record.md (API-REV-001 on completion). Basis: requirements-doc.md approved SR-003, investigation-notes.md, solution-revision-record.md SR-001–004, design-spec.md including the later change scope and risk sections, handoff-architecture-design-complete.md. Independent design and code review reports and revision records: N/A — direct Small / Low. No unresolved upstream failures; IMP-07 caused SR-004, IMP-11 was a preview setup issue.

## Supported scenarios, changed behavior and boundaries

| Use case / status | Requirement and design | What to prove |
| --- | --- | --- |
| UC-001 Changed | REQ-001; fallback HTML → translatePage before and after en | English Auto and closing parenthesis fit at 240px; native provider labels also clear arrow after shared padding change. |
| UC-002 Changed | REQ-001; frame receives zh-CN | Correct localized option, all options and both selects fit. No old copy. |
| UC-003 Passing through | REQ-002; select change → setLanguage → transcribe | Save en, zh, auto, redisplay on open, check all multipart values including omission, refusal and no provider change. Additional scenario: reopening settings after part restart. |
| UC-004 Passing through | REQ-003; install over configured folder | Byte-identical saved provider, language and installation, no download. Also exercise Other server as a configured owner, not just Built-in. |
| UC-005 Passing through | REQ-003; existing carry-over | Preserve language/model through failed overlay and retry. |
| Package and tests Changed | REQ-003/005 | Pack 2.0.1 and derive expectations; test a future bump in isolation. |
| Release gate Passing through | REQ-004 | No release action; verify local state, carry approval gates to delivery. |

No unmapped scenario. Exclude unsupported other locales, new German selector, benchmarks. Frontend component, browser integration and web-equivalent desktop renderer affected: three texts and a native select rule. String assertions cannot prove visual fit; use packaged frames in Chromium and WebKit. Package metadata and fixture assumptions affected. Domain logic/API, wire contract, auth, shell, lifecycle, persistence, workers, external integrations unchanged. Exercise language and update through the part, not a live inference stack. Persisted-data decision Not Affected (design and IR-001); no schema change, migration, dual reader or legacy exception. Test old data as an ordinary install input.

## Project execution discovery

- E: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-870-auto-label-extensions; W: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-870-auto-label. E 3eddab2...aa98cc6 changed build inputs: voice-input/{extension.json,ui/index.html,ui/settings.js}, tests/{voice-input,pack-and-catalog}.test.mjs → API-02. Also TESTING.md. W f504b20997...50a0b7b06d ticket only; no workspace code/build, type or catalog changes.
- E/TESTING.md (only guideline, no AGENTS.md or closer rules), README.md §§Voice Input/Tests/Releasing, DESIGN.md, RELEASE.md, package.json, scripts/pack.mjs and .github/workflows/release-extension.yml: Node 22, no install; focus then fresh clone npm test → pack --expect-version → checksum/layout. No publication. No conflict or missing secrets.
- W/AGENTS.md, TESTING.md (isolation, rule 15, browser evidence), autobyteus-web/AGENTS.md, autobyteus-server-ts/docs/modules/extensions.md §5, src/api/rest/extensions.ts, autobyteus-web/components/settings/extensions/ExtensionPageFrame.vue and services/extensions/extensionPageBridge.ts define host boundary. W is the ticket repository only; testing E's package, not building or validating a workspace release.

## Independent group pick

N/A — no test catalog in E. Both picks: Voice Input and pack/catalog. W catalog's extensions feature checked for external consumers; no old-copy assertion. No W source/test changes. FU-002 in follow-ups.md tracks a separate probe's historical input constraint; its U1 is still valid for a supplied 2.0.0 checkout, not a way to exercise this candidate as the starting package. FU-001 unrelated.

## Durable coverage inventory and decisions

| Test | Boundary / evidence | Decision |
| --- | --- | --- |
| E/tests/voice-input.test.mjs | 16 existing tests incl. invalid language, multipart Auto/zh, update carry-over; IR-001 adds exact strings/fallback (fails against old UI, IMP-01) and no-op install, listener observes manifest and archive | Still Valid; retain all. No layout assertions possible in Node's built-ins. |
| E/tests/pack-and-catalog.test.mjs | Mismatch, layout, deterministic bytes, catalog URL, description/checksum refusal and signature. SR-002 removed old pin without deleting assertions. | Still Valid; retain; verify version independence by isolated perturbation. |
| Other E suites | Different packages | Out Of Scope except required fresh build. |
| W/autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs | Host install, real launcher/model, update from historical baseline, no new copy checks | Out Of Scope; no app/launcher change, not the package-level criterion. |

Search by removed wording, voice-input and setLanguage in E/tests; only above two suites. No stale extension assertion left. Durable tests to add/update/remove by API/E2E: none; IR-001 already provides the approved regressions. Temporary probes only for version movement and joining the browser with the part: no browser/testing dependencies in E and the production host belongs to another project.

## Planned cases

| Case | UC / AC (requirements as mapped above) | Kind | Steps and reason |
| --- | --- | --- | --- |
| API-01 | 001–005 / 001–005,008 | Reused | IMP-09 focused final suites; verify assertions and log on aa98cc6. |
| API-02 | 003–005 / 004–006,008 | Reused | IMP-10 clean workflow build on same commit; exact archive. |
| API-03 | 001–004 / 003,006–008 | Reused | IMP-08 (only HTML since ebc440f), IMP-14 final diff, literal and escaped search, release scope. |
| API-04 | 004 / 008 | Temporary Probe | E git archive, increment manifest patch only; run package tests unchanged, compare tests. Check a next release, not merely current text. |
| API-05 | 001–003 / 001,002,004 | Reused | IMP-12/13 packaged frames on aa98cc6. Inspect screenshots and widened reference, action/fit logs and other provider. |
| API-06 | 001–004 / 001–006 | Journey | Fresh sandboxed Chromium, real bridge and packed actions, synthetic loopback endpoint. Join previously separate UI and server checks, particularly explicit English, persistence and wire data. |

Progress log: yes.

## Environment, fixture and cleanup plan

Use private resolved temp HOME/TMPDIR and env -i, Node 22. API-04 disposable archive, no dependencies. API-06 extract verified archive; configure a test-only loopback endpoint via prior part actions, stop, update and start the packed part, wait for ready-server. Serve actual files to a fresh headless Chrome with sandbox and connect-src none. Use worktree bridge (Node strips types), not a whole Nuxt/desktop stack; fixture dispatch replaces store/host transport. Observe DOM, screenshots, saved files, multipart fields from synthetic WAV only; no keys, real audio, transcript, credentials or user data. Close browser and owned ephemeral listeners, stop part, remove temp files. Reuse shared native-control previews rather than running a second visual matrix.

Not tested: inference, sharing/key rotation, live node update/rollback, installed desktop, Linux-only unrelated programs, publication. No changed behavior there; no user-only proof needed. Delivery owns approval and rollout. No ambiguities or reroute triggers. Proceed: yes.
