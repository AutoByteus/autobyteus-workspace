# Implementation Revision Record — application-configuration-follow-ups (autobyteus-39)

The current code and `implementation-handoff.md` remain authoritative. This record locates the baseline and each later delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md` ARCH-REV-001 (Pass), Round A initial implementation | N/A (notes N-1, N-2, N-3 applied) | `Initial Baseline` | SR-001, SR-002; ARCH-REV-001; CRR `N/A`; API-REV `N/A`; DR `N/A` | Round A (REQ-001…REQ-007) implemented; checks IMP-01…IMP-11; routed to Code Review (Medium / High) |
| IR-002 | Code reviewer, `code-review-report.md` CRR-001 (Fail, Local Fix) | CR-001, CR-002 | `Local Fix` | CRR-001; SR/ARCH-REV unchanged | Desktop log redacts the page token; descriptor type defined once; checks IMP-12…IMP-14; back to Code Review |
| IR-003 | Architecture reviewer, `design-review-report.md` ARCH-REV-003 (Pass), Round B initial implementation | N/A (notes N-B1, N-B2, N-B3 and the host-order, clean-up-position and no-secret notes applied) | `Initial Baseline` (Round B) | SR-004, SR-005; ARCH-REV-002, ARCH-REV-003; CRR `N/A`; API-REV `N/A`; DR `N/A` | Round B (REQ-008…REQ-010, AC-009…AC-013) implemented; REQ-011/AC-014 closed by decision (FU-006), nothing built; checks IMP-15…IMP-20; routed to Code Review (Medium / High) |
| IR-004 | Code reviewer, `code-review-report.md` CRR-004 (Fail, Local Fix) | CR-003, CR-004 | `Local Fix` | CRR-004; SR-005 / ARCH-REV-003 unchanged | Unused exports removed; project state read once per action; checks IMP-21, IMP-22; back to Code Review |
| IR-005 | Architecture reviewer, `design-review-report.md` ARCH-REV-004 (Pass on SR-006); code reviewer CRR-006 (CR-005, Local Fix, folded in) | CR-005, CR-006, AR-B02 (Low); notes N-B3 (carried), N-B4 | `Design Revision` (SR-006: CR-006, DEC-009) + `Local Fix` (CR-005) | SR-006; ARCH-REV-004; CRR-006; API-REV-002 (F-2, B-11) | Bounded 5 s wait on every application storage open (host and command); setup page card pill and entry gate follow the setup kind; no control character reaches a hidden-prompt secret; Node ≥ 22.16 documented; checks IMP-23…IMP-27; to Code Review |
| IR-006 | Code reviewer, `code-review-report.md` CRR-008 (failure-origin review of API-REV-003, Local Fix) | CR-007 (API/E2E F-3; FU-012 taken into this ticket) | `Local Fix` | CRR-008; API-REV-003; SR-006 / ARCH-REV-004 unchanged | A bare Escape at the hidden prompt has no effect; check IMP-28; back to Code Review |
| IR-007 | Architecture reviewer, `design-review-report.md` ARCH-REV-006 (Pass on SR-007, SR-008), after delivery DR-002 (Design Impact at the base integration) | N/A (notes N-B6, the secret's path, the unknown-kind line, the prompt-terminal check applied); merge items of SR-007 | `Design Revision` (SR-007, SR-008) + base merge | SR-007, SR-008; ARCH-REV-005, ARCH-REV-006; DR-002 | Base `origin/personal` @ `76049d5fe1` merged; `config` through the devkit's engine boundary (`configureStandaloneApplication`); checks IMP-29…IMP-33 (FU-014 fixed in the round); to Code Review |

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

### IR-005 — SR-006 (CR-006 bounded wait, DEC-009 setup page wording) with CR-005 folded in

- Triggering role, report path, and round: Architecture reviewer, `design-review-report.md`, ARCH-REV-004 (Pass on SR-006, `design-spec.md` "Round B revision SR-006"); code reviewer, `code-review-report.md`, CRR-006 (CR-005, Local Fix, folded into this round per SR-006).
- Triggering finding IDs: CR-006 (via SR-006), CR-005, AR-B02 (Low). Review notes applied: N-B4 (source guard), N-B3 (carried: stdout carries only the command's lines).
- Classification: `Design Revision` (SR-006) plus `Local Fix` (CR-005).
- Prior authoritative result: IR-004 (code `c68b3b2a75`).
- Current authoritative result: IR-004 plus the delta below, commit `171048d178` on `342ab60d39`; `task_size` Medium and `architectural_risk` High rechecked and unchanged.
- Related revision IDs: SR-006; ARCH-REV-004; CRR-006; API-REV-002 (F-2, B-11).
- Why recorded: B-11 measured 8 of 146 config commands answering busy under agent write load (F-28); the setup page's own pill and gate still spoke of launch setup only (DEC-009); a raw-mode hidden prompt let control and escape bytes into a secret (CR-005).
- Approved behavior or requirement IDs affected: BEH-005 (REQ-008, AC-009), BEH-007 (REQ-010, AC-013).
- Implementation delta:
  1. CR-006: new `autobyteus-server-ts/src/application-storage/utils/open-application-database.ts` (`APPLICATION_DATABASE_BUSY_TIMEOUT_MS = 5000`, `openApplicationDatabase(filePath, { readOnly })`, exactly the design's signature, no test-only parameter). All 15 open sites of F-31 in its 7 files call it (the design's "16 sites" counts one more than F-31 lists; F-31's list has 15 and a source scan finds no other open under the three roots). The custom-provider migrator, memory-search and embeddings keep their bare opens (SR-006 "Not changed").
  2. N-B4: `tests/architecture/application-database-opens.test.ts`: no bare `new DatabaseSync(` under `application-storage/`, `application-orchestration/stores/`, `application-engine/services/` except the owner file; every other bare open in `src` is listed by name with its reason (the migrator explicitly).
  3. DEC-009: `buildApplicationSetupHeader` returns `kind` (`loading | slots | settings | both`); `applicationSetupGateTexts(kind)` in the same file gives the card pill (the header's own pill key), gate title and gate description keys. The panel emits `setup-kind-change` (immediate watch on the header's kind). `ApplicationShell.vue` keeps the reported kind (reset to `loading` with the gate state) and uses the gate texts for the card pill, the gate title, `preEntryGateDescription` (a waiting reason still replaces it) and the starting canvas; it does not compute the kind. Four keys in en and zh-CN; the loading title reuses `…TitleBoth`.
  4. CR-005: new `autobyteus-application-devkit/src/commands/hidden-line-editor.ts` (`HiddenLineEditor`): printable characters only reach the value; Enter ends, Ctrl-C cancels, Ctrl-D cancels on an empty line, Backspace/BS removes one character, Ctrl-U clears; escape sequences (CSI, SS3, ESC x) are dropped whole, also split across chunks; every other C0, DEL and C1 character is ignored. `readHiddenLine` decodes chunks with `StringDecoder('utf8')` and feeds the editor. The piped-stdin path is unchanged.
  5. AR-B02: devkit README "Requirements: Node.js ≥ 22.16"; F-29's runtime line in `investigation-notes.md` corrected to name the operator's Node (implementation edit, as ARCH-REV-004 asked).
  6. Docs: devkit README busy bullet (waits up to 5 s first), server `docs/modules/applications.md` (the owner, the bound, the guard), the busy-lock test's comment.
- Changed files or areas: server `src/application-storage/utils/open-application-database.ts` (new), the 7 F-31 files, `tests/architecture/application-database-opens.test.ts` (new), `tests/unit/application-storage/open-application-database.test.ts` (new), `docs/modules/applications.md`; devkit `src/commands/{hidden-line-editor.ts (new), config.ts}`, `tests/hidden-line-editor.test.mjs` (new), `tests/application-config-command.test.mjs` (comment), `package.json` (test script), `README.md`; web `utils/application/applicationSetupHeader.ts` and spec, `components/applications/{ApplicationLaunchSetupPanel.vue, ApplicationShell.vue}` and their specs, `localization/messages/{en,zh-CN}/applications.ts`; ticket `investigation-notes.md` (F-29 line).
- Local validation and result: IMP-23 (typechecks at baseline 969 / 85), IMP-24 (server application storage/orchestration/engine/standalone units, architecture incl. the wait test and the N-B4 guard; integration 17 files / 55 tests), IMP-25 (devkit 41/41, none skipped, incl. API/E2E's terminal tests and the editor tests), IMP-26 (web 33 files / 129 tests; guards), IMP-27 (architecture after the commit: 15 files / 75 tests; web typecheck after the spec change).
- Next recipient or routing: `/code_reviewer` (architectural risk High), per `get_handoff_rules`.
- Remaining limitations or risks: the B-11 rerun under agent write load is API/E2E's (expected 0 busy answers; a busy answer is a Design Impact to the Solution Designer). See the handoff.

### IR-006 — Local Fix for CRR-008 (CR-007)

- Triggering role, report path, and round: Code reviewer, `code-review-report.md`, section "API/E2E Failure-Origin Review of API-REV-003 (CRR-008)" (commit `5186cf903c`); API/E2E F-3 (`evidence/B-rerun-10-terminal-tests-bare-escape.log`, `evidence/B-rerun-10-lone-escape-exploration.log`).
- Triggering finding IDs: CR-007.
- Classification: `Local Fix`.
- Prior authoritative result: IR-005 (code `171048d178`, CRR-007 Pass).
- Current authoritative result: IR-005 plus the fix below, commit `421cc837a6`; `task_size` Medium and `architectural_risk` High rechecked and unchanged.
- Related revision IDs: SR-006, ARCH-REV-004 (unchanged); CRR-007, CRR-008; API-REV-003.
- Why recorded: a bare Escape key (ESC alone in its write) left the editor in its pending-escape state across writes, so the next character (or Enter) was taken as the rest of a sequence and the saved secret changed.
- Approved behavior or requirement IDs affected: BEH-005 (REQ-008, AC-009: a secret typed at the hidden prompt is saved as typed).
- Implementation delta: `HiddenLineEditor.feed` drops a pending bare ESC at the end of each write (state `escape` → `none`); `csi` and `ss3` states still carry across writes, so a sequence split after `ESC [` or `ESC O` is dropped whole; ESC plus one character in one write (an Alt key) is still one dropped key. Doc comment updated. Unit tests: the split-sequence case now splits after `ESC [` / `ESC O` (an ESC alone in a write is a bare Escape by the new rule) and adds API/E2E's case 21 shape; one case per new rule (bare Escape first, between characters, before `O` and `[`, before Enter; Alt key in one write).
- Changed files or areas: `autobyteus-application-devkit/src/commands/hidden-line-editor.ts`, `autobyteus-application-devkit/tests/hidden-line-editor.test.mjs`.
- Local validation and result: IMP-28 (devkit 68/68, none skipped: terminal cases 22-26 now pass, 1-21 and 27-28 still pass; lock-wait tests pass; editor 10/10). Other IR-005 results stand (no other code reached).
- Next recipient or routing: `/code_reviewer` (Targeted Delta Review), per `get_handoff_rules`.
- Remaining limitations or risks: an ESC that a slow link delivers alone, with its `[` or `O` in a later write, is now read as a bare Escape followed by printable text; terminals send a key's whole sequence in one write (API/E2E's case 21 splits after `ESC [`, which stays dropped whole).

### IR-007 — SR-007 / SR-008: `config` through the devkit's engine boundary, with the base merged

- Triggering role, report path, and round: Architecture reviewer, `design-review-report.md`, ARCH-REV-006 (Pass on SR-007 and SR-008, `design-spec.md` "Round B revision SR-007" and "Round B revision SR-008"); the trigger was delivery DR-002 (`delivery-base-integration-findings-round-b.md`: the base's devkit runs AutoByteus as a separate engine and no longer depends on the server, so Round B's in-process `config` did not build).
- Triggering finding IDs: N/A (Design Revision). Review notes applied: N-B6 (only a runner started with `--operation configure` loads the entry before its `engine` event; validate, start and dev keep the version check before the import); the secret only in the IPC `run` message after the capability is known, the runner never echoes a request, the export's errors value-free (tested with the fake and the real engine); the unknown-kind line in the normative subsection; the prompt-terminal check (the pseudo-terminal case asserts nothing lands on the prompt's line).
- Classification: `Design Revision` (SR-007, SR-008), with the base merge.
- Prior authoritative result: IR-006 (code `421cc837a6`; CRR-009 Pass; API-REV-005 Pass).
- Current authoritative result: merge `f3dc779d18` of `origin/personal` @ `76049d5fe1`, then code `f9d039de28`; `task_size` Medium and `architectural_risk` High rechecked and unchanged.
- Related revision IDs: SR-007, SR-008; ARCH-REV-005 (Fail, AR-B03, AR-B04), ARCH-REV-006 (Pass); DR-002; CRR and API-REV: none yet for this round.
- Why recorded: the merged devkit may not import the server; `config` now reaches the configuration code as `validate`, `start` and `dev` reach theirs, through one more frozen engine export.
- Approved behavior or requirement IDs affected: BEH-005 (REQ-008, AC-009 refined in SR-007/SR-008), BEH-006 (REQ-009, AC-010: the `update` kind).
- Implementation delta:
  1. Merge (`f3dc779d18`): the five devkit conflicts and `docs/design-cases.md` resolved per SR-007's merge items (Round B's `resolveStandaloneApplicationTarget` for the paths, the base's `resolveAutoByteusInstallation` and `startEngineHost` to host them; `config` in the usage text; the test scripts; Round B's case → Case 39).
  2. Server: `configureStandaloneApplication` in `standalone-application-configuration.ts` with the frozen `StandaloneConfigurationChange` / `StandaloneConfigurationResult`, the engine rule for changes (checked before anything opens), the translation from the internal view, value-free errors; `openStandaloneApplicationConfiguration` is internal and no longer exported, nor is `ApplicationConfigurationChangeError` (Round B's unreleased exports). Case 39 citations; the `standalone-data-dir.ts` comment (no `DATABASE_URL`; `APP_ENV` names the database).
  3. Devkit: `engine-protocol.ts` (the devkit's own copy of the two shapes, `EngineConfigureRequest`, `canConfigure`, the `configured` event); the runner (`--operation configure --server-root`, early entry load, `runConfigure` with the second capability guard); the controller (`EngineProcess` split into `handshake` / `perform`, `openConfigureEngine`, configure's stdout and announcement on stderr); `config.ts` through the engine (no server import; refusal before any prompt); new `config-format.ts` (reader rule, typing, the declared kind read from the package's `application.json`).
  4. Tests: `application-config-engine.test.mjs` (fake engines: capability, refusal before the prompt, error pass-through, stdout/stderr split, secret only over IPC, typing, a newer engine's result) and `application-config-format.test.mjs` (reader rule) in the plain gate; `test:engine-config` (prepare: `pnpm -C ../autobyteus-server-ts build`) runs the new `application-config-export.test.mjs` (every field kind, the engine rule) and Round B's command, terminal and lock-wait tests with `--autobyteus <worktree>/autobyteus-server-ts`; fake engine gains the configure behavior; AC-010 case for the `update` kind.
  5. Docs: `DESIGN.md` rule 9 (SR-008 text), the normative subsection "`configureStandaloneApplication`" in `autobyteus-server-ts/docs/modules/applications.md`, devkit README (prerequisites, config section), author guide, `TESTING.md` (the new gate's command).
  6. FU-014 taken into this round (Solution Designer, 2026-12-03: Round A of this ticket added the web probe that imports `@autobyteus/application-frontend-sdk`): the package declared in `autobyteus-web` `devDependencies` (`workspace:*`, as the other `@autobyteus` packages there); `pnpm-lock.yaml` gains the link entry; the declared-imports check passes for all four packages (IMP-33).
- Changed files or areas: as above; see "Key Files Or Areas" in the handoff.
- Local validation and result: IMP-29…IMP-33 in the handoff, with the merge's rerun plan.
- Next recipient or routing: `/code_reviewer` (architectural risk High), per `get_handoff_rules`.
- Remaining limitations or risks: see the handoff (the kind for `set` read from the package; host and command share a vault only with the same `APP_ENV`; the export validates the package on every call).
