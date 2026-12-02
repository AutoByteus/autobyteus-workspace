# Investigation Notes — autobyteus-707

- Authorities read: requirements-engineering.md, architecture-design.md, design-principles.md, DESIGN.md (this conversation); the updated shared handoff.md and ticket-scope.md (one result per round).
- F-01: `app-config.ts:201-205` names the database by `APP_ENV` (`development.db`, `test.db`, else `production.db`) under `<dataDir>/db` (623 SR-004, `1b7be45124`).
- F-02: `context-file-startup-recovery.e2e.test.ts:34` reads `<root>/db/production.db`; its fixture writes `APP_ENV=test` and passes no `DATABASE_URL` → empty file, 4/4 red; 4/4 green with `test.db` (688 IMP-25, run 3, origin/personal 55717c7bf0).
- F-03 (grep on f63dbee98d): suites naming a database file, with their `APP_ENV` use and gates. See requirements-doc.md audit list items 1–2.
- F-04: 34 files mention `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` or `databaseUrlOverride` (classes b–d).
- F-05: `AUTOBYTEUS_*` reads in e2e/real-release as inputs or gates: `AGENT_PACKAGE_ROOTS ??` (3, set-and-restore), `VOICE_INPUT_REAL_E2E`, `LIVE_E2E_PREFLIGHT_ONLY` (kept by TEST_KNOBS).
- Supplements: `IMP-25-merge-personal-9a77fba5bc.log` (evidence, from the Task).
