# Design Spec — autobyteus-707

- Basis: requirements-doc.md SR-001 (Approved within the direction).
- Authorities read: design-principles.md, architecture-design.md, root DESIGN.md (rules 7, 11), TESTING.md as merged.
- Current state: `AppConfig.getSqlitePath` (`autobyteus-server-ts/src/config/app-config.ts:201-205`) is private; tests that spawn a built server hard-code `db/production.db`.
- Change:
  - (1) Extract `serverDatabasePath(dataDir: string, appEnv: string | undefined): string` (pure; `development`/`test` → `<env>.db`, otherwise `production.db`, under `<dataDir>/db`) into `src/config/server-database-location.ts`. `AppConfig.getSqlitePath` calls it; the behavior is identical. One owner of the naming rule (Principle 11).
  - (2) Gated and live suites that read or place a server's database import it, with the `APP_ENV` their fixture gives the server.
  - (3) Fix the other audited failures test-side, each under the class it belongs to (requirements-doc.md audit list).
- Task design health: Missing Invariant in tests (they duplicated the server's naming rule as a literal). Refactor needed now: the pure extraction only.
- Data contract: unchanged. Persisted data: Not Affected.
- Classification: task_size **Small**, architectural_risk **Low**. Test code plus a behavior-preserving extraction in one config file; no contract, persistence, security or startup change.
- Tests: a unit test of `serverDatabasePath` (three `APP_ENV` cases); each fixed gated suite green under its gate, red on `f63dbee98d` where 623 broke it.
- Change Scope: `src/config/app-config.ts`, the new `server-database-location.ts`, the audited test files. Left alone: product behavior; TESTING.md.
