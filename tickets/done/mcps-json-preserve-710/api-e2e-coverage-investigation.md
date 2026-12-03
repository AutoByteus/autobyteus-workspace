# API/E2E Coverage Investigation — autobyteus-710 (mcps-json-preserve-710)

- Package: `requirements-doc.md` (REQ-001…005, AC-001…005), `design-spec.md` (SR-001), `implementation-handoff.md` (IR-001;
  code `aaf76b73d1`, documents `15036e3b0e`; base `origin/personal` `c91d5ce471`).
- Classification: Small / Low, direct route. Output on Pass: `/delivery_engineer`.
- **Validated tree:** my own checkout of `15036e3b0e` (`git clone --no-local` of the worktree into `/tmp/api710/clone`):
  frozen install (`CI=true`), `prepare:source`, the server build, `test:integration:prepare`.
- Testing guideline: `TESTING.md`. Server source changed (`file-provider.ts`, the new `mcps-json-text.ts`,
  `store-utils.ts`), so these whole suites are due once:
  - the web guards and the localization audit ("anything");
  - the whole server E2E (mine);
  - the whole unit suite and `test:integration` (implementation's row; implementation ran the MCP and persistence
    suites only and handed the whole suites to me).

## What the change reaches

- `FileMcpServerConfigProvider`'s four writes. They are reached through the GraphQL mutations `configureMcpServer`
  (create or update), `deleteMcpServer`, `importMcpServerConfigs` (create or update per id) and
  `moveMcpSecretsToVault` (the vault move, with its backup).
- `store-utils.ts` gained `updateRawFile` (additive); `updateJsonFile` and the other writers are unchanged.
- The file's readers (`getAll`, at start and after each write through the cached provider) parse the same JSON.

## Reuse decisions

| Check | Decision | Why |
| --- | --- | --- |
| IMP-02 (the spec red 10/10 on the base writer) | Rerun in my checkout | the red-first claim is AC-001's proof; cheap |
| IMP-01/04 (AC-004 harness, base and fix) | Fix rerun on my build; base Reused | the harness is committed; my own probe adds a base run of its own |
| IMP-05 (MCP and persistence suites 67/67) | Superseded by the whole unit suite | — |

## Plan

| Case | Proves | How |
| --- | --- | --- |
| API-001 | gates | the server typecheck; the web guards and the localization audit |
| API-002 | AC-001…003 red first | the spec on the fix, then with the base's `file-provider.ts` and `store-utils.ts` |
| API-003 | AC-004 | the implementer's harness on my built server |
| API-004 | regression | the whole unit suite, `test:integration`, the whole server E2E |
| API-005 | the paths handed to me, and more on a built server | my probe: the vault move, the Settings import, eight concurrent creates, a no-op update, a duplicate-keyed file, the file's mode; on the fix and on a base build |
| API-006 | AC-005 | the module doc diff; the release-note line and the audit table in the handoff |
