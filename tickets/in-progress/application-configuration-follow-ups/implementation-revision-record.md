# Implementation Revision Record — application-configuration-follow-ups (autobyteus-39)

The current code and `implementation-handoff.md` remain authoritative. This record locates the baseline and each later delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md` ARCH-REV-001 (Pass), Round A initial implementation | N/A (notes N-1, N-2, N-3 applied) | `Initial Baseline` | SR-001, SR-002; ARCH-REV-001; CRR `N/A`; API-REV `N/A`; DR `N/A` | Round A (REQ-001…REQ-007) implemented; checks IMP-01…IMP-11; routed to Code Review (Medium / High) |
| IR-002 | Code reviewer, `code-review-report.md` CRR-001 (Fail, Local Fix) | CR-001, CR-002 | `Local Fix` | CRR-001; SR/ARCH-REV unchanged | Desktop log redacts the page token; descriptor type defined once; checks IMP-12…IMP-14; back to Code Review |
| IR-003 | Architecture reviewer, `design-review-report.md` ARCH-REV-003 (Pass), Round B initial implementation | N/A (notes N-B1, N-B2, N-B3 and the host-order, clean-up-position and no-secret notes applied) | `Initial Baseline` (Round B) | SR-004, SR-005; ARCH-REV-002, ARCH-REV-003; CRR `N/A`; API-REV `N/A`; DR `N/A` | Round B (REQ-008…REQ-010, AC-009…AC-013) implemented; REQ-011/AC-014 closed by decision (FU-006), nothing built; checks IMP-15…IMP-20; routed to Code Review (Medium / High) |
| IR-004 | Code reviewer, `code-review-report.md` CRR-004 (Fail, Local Fix) | CR-003, CR-004 | `Local Fix` | CRR-004; SR-005 / ARCH-REV-003 unchanged | Unused exports removed; project state read once per action; checks IMP-21, IMP-22; back to Code Review |

## Revision Entries

### IR-001 — Round A: application pages isolated from the node

- Triggering role, report path, and round: Architecture reviewer, `design-review-report.md`, ARCH-REV-001 (Pass on SR-002).
- Triggering finding IDs: N/A. Review notes applied: N-1 (the token owner goes to the REST and WebSocket page plugins only), N-2 (docs synced), N-3 (admission table tests through the origin hook and the CORS grant; bad-token upgrade; gated page WebSockets), the handshake note (a second ready after bootstrap is ignored) and the `OPTIONS` note (admission reads the path for every `OPTIONS`).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: the design spec's Change Sequence 1-4 is implemented on `codex/application-configuration-follow-ups`; `task_size` `Medium`, `architectural_risk` `High` confirmed.
- Related solution revision IDs: SR-001, SR-002. Architecture review: ARCH-REV-001. Code review, API/E2E, delivery: N/A.
- Why recorded: first implementation round of Round A.
- Approved behavior or requirement IDs affected: BEH-001…BEH-004; REQ-001…REQ-007; AC-001…AC-008 (implementation-scoped checks; the Electron and maintained-app proof is API/E2E's).
- Implementation delta:
  1. Server: `ApplicationPageTokens` (HMAC per application, per process); `application-page-origin.ts` (`admitsApplicationPageOrigin`: route pattern, path for `OPTIONS`) used by one `isOriginAllowed` decision in `node-access-plugin.ts` for the origin hook and the CORS delegator; page REST plugin (descriptor route `GET /rest/applications/:id/page`, token hook, assets with the sandbox policy, backend routes moved under the page base); page WebSocket plugin (the three WebSockets under the page base, same hook); redaction of the token segment; the sandbox CSP on page assets, icon assets and `routes/*` responses (set last); `entryHtmlAssetPath` removed from the bundle model, service, provider and GraphQL type; `getEntryHtmlRelativePath` added to the runtime's asset REST contract; `build-studio-server.ts` creates the token owner (file stays at 503 lines).
  2. Web: `ApplicationSurface` fetches the page descriptor before committing a launch (loading and failure states, retry refetches), builds the transport from `pagePath`, no origin compare; `ApplicationIframeHost` sandboxes the iframe, accepts ready only from its window with origin `"null"`, posts the bootstrap to `*`, and logs no src; the descriptor carries `pagePath` and loses `expectedIframeOrigin`; `entryHtmlAssetPath` removed from the query, store and generated types; the unused `iframeLoad` emit, `resolveApplicationAssetOrigin` and `doesApplicationHostOriginMatch` re-export removed.
  3. Tests: new `application-pages.test.ts` (NAS-18, NAS-47…NAS-50), `application-page-origin.test.ts`, redaction case; existing integration, E2E and web specs moved to the page paths (via the page plugins and the descriptor route); web e2e probe updated.
  4. Docs: node access model (gate row, Application pages section, NAS-18 rewritten, NAS-47…NAS-50, NA-8 status, state table), `remote_access.md`, `application_backend_api_gateway.md`, server `applications.md`, web `applications.md`, `application-bundle-iframe-contract.md`, `custom-application-development.md`, `GLOSSARY.md` (Applications).
- Changed files or areas: see "Key Files Or Areas" in `implementation-handoff.md`.
- Local validation and result: Checks Run IMP-01…IMP-11 in the handoff.
- Next recipient or routing: `/code_reviewer` (architectural risk High), per `get_handoff_rules`.
- Remaining limitations or risks: see "Known Risks" in the handoff.

### IR-002 — Local Fix for CRR-001 (CR-001, CR-002)

- Triggering role, report path, and round: Code reviewer, `code-review-report.md`, CRR-001 (commit `abe0369414`).
- Triggering finding IDs: CR-001, CR-002.
- Classification: `Local Fix`.
- Prior authoritative result: IR-001.
- Current authoritative result: IR-001 plus the fixes below, commit `8bc8a19c1f`; `task_size` Medium and `architectural_risk` High rechecked and unchanged.
- Related revision IDs: SR-002, ARCH-REV-001 (unchanged); CRR-001. API/E2E, delivery: N/A.
- Why recorded: two cleanup and log-safety gaps found in review; no design or behavior change.
- Approved behavior or requirement IDs affected: BEH-001 (the "Token in desktop logs" risk of the design), NA-8 as this change updated it.
- Implementation delta:
  - CR-001: `autobyteus-web/electron/rendererConsoleDiagnostics.ts` gains `redactApplicationPageToken` (the server's rule: `/application-pages/<id>/[REDACTED]`), applied to every persisted console line (message and `source`), and `attachRendererLoadFailureDiagnostics`, which now owns the `did-fail-load` log (moved from `electronApplication.ts`) and redacts `validatedURL` and `startUrl`. The two Electron application specs that mock the module mock the new function too. `node_access_model.md` NA-8 status mentions the desktop log.
  - CR-002: `ApplicationPageDescriptor` is defined once, in `autobyteus-application-sdk-contracts/src/application-page.ts` (exported from the index). The server route `satisfies` it and `ApplicationSurface.vue` imports it; both local definitions are gone.
- Changed files or areas: `autobyteus-web/electron/{rendererConsoleDiagnostics.ts, application/electronApplication.ts, __tests__/rendererConsoleDiagnostics.spec.ts, application/__tests__/ElectronAutomaticUpdateWiring.spec.ts, application/__tests__/ElectronInstallPreparation.spec.ts}`, `autobyteus-application-sdk-contracts/src/{application-page.ts,index.ts}`, `autobyteus-server-ts/src/api/rest/application-pages.ts`, `autobyteus-web/components/applications/ApplicationSurface.vue`, `autobyteus-server-ts/docs/design/node_access_model.md`.
- Local validation and result: IMP-12 (Electron tests: 63 files pass; 2 real-Electron suites cannot start as root, `Running as root without --no-sandbox is not supported`), IMP-13 (both typechecks at baseline; contracts tests 11/11), IMP-14 (desktop log redaction: 6/6, incl. an application-page `sourceId` and the load-failure log). Also re-run on this commit: web `components/applications` + `utils/application` 13 files / 51 tests, server `application-pages.test.ts` + `node-access-boundaries` 12 tests.
- Next recipient or routing: `/code_reviewer` (targeted delta review).
- Remaining limitations or risks: as in `implementation-handoff.md`.

### IR-003 — Round B: standalone configuration command, secrets of gone applications, setup header

- Triggering role, report path, and round: Architecture reviewer, `design-review-report.md`, ARCH-REV-003 (Pass on SR-005), Round B (items 2, 3, 4).
- Triggering finding IDs: N/A. Review notes applied: N-B1 (both rollback shapes tested), N-B2 (the `SQLITE_BUSY` line is fixed text), N-B3 (server `console.info`/`console.log` lines go to stderr; stdout carries only the command's lines, tested), host order kept at every position and asserted (design case 37), clean-up positions (after the `try` in `runPackageTransitionExclusive`, directly after `commitAndRecover` in `reloadAndReenter`, never on the restoring commit), no secret in argv, output or logs (QR-003).
- Classification: `Initial Baseline` for Round B (Round A's IR-001/IR-002 are delivered).
- Prior authoritative result: IR-002 (Round A, delivered).
- Current authoritative result: the Round B part of `design-spec.md` (Change Sequence 1-5) is implemented on `codex/application-configuration-follow-ups`, base `9cd1281f13`; `task_size` `Medium`, `architectural_risk` `High` confirmed.
- Related solution revision IDs: SR-004, SR-005. Architecture review: ARCH-REV-002 (Fail, AR-B01), ARCH-REV-003 (Pass). Code review, API/E2E, delivery: N/A.
- Why recorded: first implementation round of Round B.
- Approved behavior or requirement IDs affected: BEH-005…BEH-007; REQ-008…REQ-010; AC-009…AC-013. REQ-011/AC-014 closed by decision (FU-006): nothing built.
- Implementation delta:
  1. Server: `standalone-data-dir.ts` (Part 1 `loadStandaloneDataDirConfig`, Part 2 `migrateStandaloneDatabase`, `closeStandaloneDataDir`), called by the host at the old positions; `openStandaloneApplicationConfiguration` with `StandaloneDataDirBusyError` (exported); the plan's `oldInvalidApplicationIds` input and `goneApplicationIds` output; the transition service removes the secrets of gone applications after every committed transition; `removeSecretsOfRemovedApplications` renamed `removeSecretsOfGoneApplications`; `runMigrations` takes `output: "inherit" | "stderr"` (default unchanged), which Part 2 passes through as `migrationOutput` for the command only.
  2. Devkit: `standalone-application-target.ts` (start and dev switched to it); `config` command (`list`, `set`, `set-secret`, `clear`, `--dev`) and its help line; `tests/application-config-command.test.mjs` in the `test` script.
  3. Web: `buildApplicationSetupHeader` and the panel's header variants; localization keys in en and zh-CN.
  4. Tests: plan unit tests; transition unit tests; host order test; transition integration tests with a real vault (both rollback shapes); built-server E2E API-29; devkit CLI tests with the built host running; panel and header specs in both locales.
  5. Docs: devkit README, `docs/custom-application-development.md`, server `docs/modules/applications.md`, `GLOSSARY.md`.
- Changed files or areas: see "Key Files Or Areas" in `implementation-handoff.md`.
- Local validation and result: Checks Run IMP-15…IMP-20 in the handoff.
- Next recipient or routing: `/code_reviewer` (architectural risk High), per `get_handoff_rules`.
- Remaining limitations or risks: see "Known Risks" in the handoff.

### IR-004 — Local Fix for CRR-004 (CR-003, CR-004)

- Triggering role, report path, and round: Code reviewer, `code-review-report.md`, CRR-004 (commit `55d78eb765`).
- Triggering finding IDs: CR-003, CR-004.
- Classification: `Local Fix`.
- Prior authoritative result: IR-003 (code `c675225437`).
- Current authoritative result: IR-003 plus the fixes below, commit `c68b3b2a75`; `task_size` Medium and `architectural_risk` High rechecked and unchanged.
- Related revision IDs: SR-005, ARCH-REV-003 (unchanged); CRR-004. API/E2E, delivery: N/A.
- Why recorded: an unused export pair and a doubled read of the user's config; no design or behavior change.
- Approved behavior or requirement IDs affected: BEH-005 (the target resolver as the one owner of the standalone paths).
- Implementation delta:
  - CR-003: `autobyteus-server-ts/src/index.ts` no longer exports `StandaloneDataDirBusyError` or `ApplicationConfigurationVaultError`. The classes stay where they are used; the devkit keeps importing only `ApplicationConfigurationChangeError` and `openStandaloneApplicationConfiguration`.
  - CR-004: `resolveStandaloneApplicationTarget` is now synchronous and takes `state: ApplicationDevelopmentProjectState`; it reads nothing. `start` resolves the state once (it replaces its own `loadApplicationDevkitConfig` call) and takes `standalone.enabled`, the port and the target from it; each dev rebuild passes the state it already resolved; `config` resolves the state once (still inside the stderr window, since the state loads the server module) and imports the resolver statically. The devkit CLI test's project config appends one mark per evaluation, and tests 1 and 2 assert one evaluation per `config` run and per `start`.
- Changed files or areas: `autobyteus-server-ts/src/index.ts`; `autobyteus-application-devkit/src/{standalone/standalone-application-target.ts, commands/start.ts, commands/config.ts, development/standalone-development-session.ts}`; `autobyteus-application-devkit/tests/application-config-command.test.mjs`.
- Local validation and result: IMP-21 (both typechecks at baseline 969 / 85; devkit build; no use of the removed exports; one state read per action), IMP-22 (devkit 28/28, incl. the read-count assertions; server `tests/architecture` + standalone host unit 17 files / 93 tests).
- Next recipient or routing: `/code_reviewer` (Targeted Delta Review).
- Remaining limitations or risks: as in `implementation-handoff.md`.
