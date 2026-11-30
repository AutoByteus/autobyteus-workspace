# IMP-003 — Checks (head of `codex/person-avatar-674`)

All runs used `env -i PATH HOME TMPDIR USER`. Logs and summaries are in `IMP-003/`.

| Check | Result |
| --- | --- |
| Server typecheck | PASS. Production errors 0; test-file errors 972 = baseline |
| Web typecheck | PASS. Production errors 0; test-file errors 85 = baseline |
| Server unit (`test:unit`) | 1119 files passed, 5 skipped; 9306 tests passed, 9 skipped |
| Server integration (`test:integration`, after `test:integration:prepare`) | 93 files passed, 21 skipped; 532 tests passed, 71 skipped |
| Web `test:nuxt` | 824 of 824 files; 6399 tests passed, 2 skipped |
| Web `test:electron` | 64 of 65 files passed. One timing case failed: `PortOwnerInspectorFaults` "enforces the real 1000ms subprocess deadline". It is not touched by 674 and passed 11 of 11 alone (`web-electron-rerun.log`) |
| `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | Pass. The localization guard caught a direct catalog import in the first `ProfileSettings.spec.ts`; the spec now uses the localization runtime |
| `codegen:check` | `generated/graphql.ts` is current |
| `check:contract-dist` | PASS. 674 does not touch the contract packages |
| Demo build (`autobyteus-ios/scripts/prepare-demo-web.sh --build`) | Pass. "The demo answers all 267 compiled operations (handled or listed as unreachable)." |
| Demo coverage spec and 669's avatar specs | `demo/__tests__`, `DefinitionAvatar.spec.ts`, `definitionAvatarStore.spec.ts` and `useAvatarObjectUrl.spec.ts` pass, both alone and in `test:nuxt` |
| Built-server E2E | IMP-001, 2 of 2 |
