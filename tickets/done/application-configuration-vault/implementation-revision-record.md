# Implementation Revision Record — application-configuration-vault (autobyteus-37)

The current code and `implementation-handoff.md` remain authoritative. This record locates the baseline and each later delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md` ARCH-REV-002 (Pass), initial implementation | N/A | `Initial Baseline` | SR-001, SR-002; ARCH-REV-001, ARCH-REV-002; CRR `N/A`; API-REV `N/A`; DR `N/A` | Design steps 1-9 implemented; checks IMP-01…IMP-12; routed to Code Review (Large / High) |
| IR-002 | Code reviewer, `code-review-report.md` CRR-001 (Fail, Local Fix) | CR-001, CR-002 | `Local Fix` | CRR-001; SR/ARCH-REV unchanged | CR-001 and CR-002 fixed; classification Large / High unchanged |

## Revision Entries

### IR-001 — Application configuration and secrets through the platform vault: initial implementation

- Triggering role, report path, and round: Architecture reviewer, `design-review-report.md`, round 2 (ARCH-REV-002, Pass on SR-002).
- Triggering finding IDs: N/A (notes N-2 and the A-14 / commitAndRecover guidance were applied, see below).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: the design's Change / Refactor Sequence steps 1-9 are implemented on branch `codex/application-configuration-vault`; `task_size` `Large` and `architectural_risk` `High` confirmed.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: first implementation round against the approved SR-001 requirements and the SR-002 design.
- Approved behavior or requirement IDs affected: BEH-001…BEH-008; REQ-001…REQ-012; AC-001…AC-011 (implementation-scoped checks only; API/E2E owns the Studio E2E).
- Implementation delta (by design step):
  1. sdk-contracts `application-configuration.ts` (declaration types, `parseApplicationConfigurationFields`, `validateApplicationConfigurationValue`, view/change/snapshot types, `ApplicationSecret`, `ApplicationConfiguration`, `ApplicationConfigurationError`, redaction marker); `ApplicationManifest.configurationFields`; `ApplicationHandlerContext.configuration`; backend-sdk exports.
  2. Server manifest parser and bundle model (`configurationFields`), devkit validator.
  3. Vault consumer `applicationConfiguration` and the `app-config.<uuid>` catalog rule.
  4. `application-platform/configuration/`: `ApplicationConfigurationValueStore`, `ApplicationConfigurationSecrets`, `ApplicationConfigurationService`.
  5. Engine: `configuration` capability (protocol, handler, launcher dependency), typed-error passthrough both ways, `context.configuration`, `createApplicationSecret`, `WorkerOutputRedactor` (value-level frame redaction through `JsonLineFrameWriter`, text pass on stdout/stderr writes, crash handlers), the worker entry and `ApplicationBackendHost` wiring.
  6. Catalog transition removal step (`commitAndRecover` returns the removed application IDs), runtime wiring in `build-application-platform-runtime.ts`, REST contract and `GET`/`PUT /rest/applications/:id/configuration`.
  7. Web: `applicationRestClient.ts` (fetch helper moved out of the panel), `useApplicationConfiguration.ts`, `ApplicationConfigurationSection.vue`, `ApplicationConfigurationFieldInput.vue`, gate input in `applicationSetupGate.ts`, panel mount (panel 534 → 529 lines), en and zh-CN strings.
  8. Fixture application (`autobyteus-server-ts/tests/fixtures/application-configuration/`: `application.json` with every kind, a backend that mishandles its secret on purpose) and the real-worker integration test.
  9. Docs: `docs/custom-application-development.md`, server module docs (applications, application_engine, secret_management), web applications doc, both SDK READMEs, `GLOSSARY.md`.
- Changed files or areas: see "Key Files Or Areas" in `implementation-handoff.md`.
- Local validation and result: `implementation-handoff.md` Checks Run (IMP-01…IMP-12). Both typechecks pass at their baselines; every new and changed spec passes; the full server unit suite fails only in tests that fail the same way without this change or that time out under host load (see the handoff).
- Next recipient or routing: `Code Reviewer` (Large / High), per `get_handoff_rules`.
- Remaining limitations or risks: see "Known Risks" in the handoff.

### IR-002 — Local Fix for CRR-001 (CR-001, CR-002)

- Triggering role, report path, and round: Code reviewer, `code-review-report.md`, CRR-001.
- Triggering finding IDs: CR-001, CR-002 (a, b).
- Classification: `Local Fix`.
- Prior authoritative result: IR-001.
- Current authoritative result: IR-001 plus the three fixes below; `task_size` Large and `architectural_risk` High rechecked and unchanged.
- Related solution / architecture-review revision IDs: SR-002 / ARCH-REV-002 (unchanged). Code-review: CRR-001. API/E2E, delivery: N/A.
- Why recorded: the reviewer found cleanup gaps, no design or behavior change.
- Approved behavior or requirement IDs affected: none (BEH-001…BEH-008 unchanged).
- Implementation delta:
  - CR-001: `git rm -r --cached autobyteus-application-backend-sdk/dist` (12 generated files re-tracked by `c48c04d05b`; files stay on disk, untracked as on base).
  - CR-002(a): `ApplicationConfigurationValueStore` takes a required `platformStateStore`; the silent default construction is gone.
  - CR-002(b): `ApplicationConfigurationSaveRequest` is used by the REST route body (`Partial<…>`) and by the composable's `PUT` body (`satisfies`).
- Changed files or areas: `autobyteus-application-backend-sdk/dist/` (untracked), `autobyteus-server-ts/src/application-platform/configuration/application-configuration-value-store.ts`, `autobyteus-server-ts/src/api/rest/application-configuration.ts`, `autobyteus-web/composables/useApplicationConfiguration.ts`.
- Local validation and result: server typecheck `production errors: 0; test-file errors: 972 … (baseline 972 …) PASS`; web typecheck `production errors: 0; … 85 in 35 files (baseline 85 …) PASS`; service + real-worker integration and REST route unit: 3 files / 18 tests pass; web composable + `components/applications`: 11 files / 46 tests pass. All on the IR-002 commit. Earlier IMP rows for unchanged code stay valid.
- Next recipient or routing: `/code_reviewer` (targeted delta review), per `get_handoff_rules` (Large / High).
- Remaining limitations or risks: as in `implementation-handoff.md`.
