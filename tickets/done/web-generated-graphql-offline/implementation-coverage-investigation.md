# Implementation coverage investigation · autobyteus-112 / Round 17

2026-12-15 UTC before checks. SR-001 approved, SR-002, ARCH-REV-001 pass, Small / Low with independent review DEC-004. Branch starts at a4048795bb plus ticket records. Fetched origin/personal now 8016b7327c (application-chat changes and version bump); no incoming edits to F, the codegen script, schema directory, generated types, setup or pins. Use the assigned base for the comparison; delivery re-fetches before integration.

## Impact and choices

F = autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts, catalog group others. Search of server tests and web scripts for codegen:check, COREPACK_HOME and the test name found F and autobyteus-web/scripts/codegen-local.mjs. No downstream caller imports F. Unlike unit/integration/app-data-migrations, the architecture folder retains tool cache variables in tests/setup/test-environment-isolation.ts.

- UC-001/002, REQ-001: update only F's child env. Real schema built in-process → scratch SDL → codegen-local.mjs --check --schema-file → web pnpm via Corepack → graphql-codegen → byte comparison. The script inherits F's child environment. Scratch HOME isolates user config but hides the pinned pnpm too. Keep this isolation and pass just the cache and optional network switch. Follow the locally installed Corepack rule (corepack.cjs:13017–22), not a root-specific path. No new test needed: exercise the unchanged case with different caller environments.
- UC-003/004, REQ-002: keep both the current-schema success and the added-type refusal with its out-of-date assertion. Negative controls: privately substitute stale committed output (not a schema change), and omit the web pnpm offline. Both must fail at the first assertion for the right reason. No skip. No generated output, production, version or release-path change.
- REQ-003: preserve all existing assertions; no new dependencies. Unchanged schema consumers, build pipeline, UI, E2E and real-provider paths never run this file. No API or browser change. Independent executable assessment belongs to API/E2E.

## Selected checks

- AC-001: base download failure, then F offline as root ×3 with a cached web pin, unprivileged uid 65534 without capabilities with HOME and XDG-only cache, explicit primed validation cache. Check LOCALAPPDATA fallback on Linux as well.
- AC-002: F online with scratch tool cache. AC-003: offline stale bytes and empty explicit cache (including network disabled). Every pass verifies the changed-schema half.
- AC-004: diff and test-body identity, server/web typechecks, catalog, licensing, artifact hygiene, cycles --ticket and secret gate. Run pnpm -C autobyteus-server-ts test:unit offline against the primed cache. Reuse Round 16 IMP-07a–c as full suite baseline: git diff db7ec490f2 HEAD outside tickets is empty. Known failure is F (every run); two independent architecture scans sometimes exceed 5 s (Round 16 FU-002).
- Serialize heavy checks after load checks. Test-owned homes, temporary files, copied tool caches, no real nodes, user data or credentials. No release.
