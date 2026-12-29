# Investigation Notes

## Investigation Meta

- Package identifier: autobyteus-1001
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language`, branch `codex/autobyteus-1001-application-name-language`
- Base and finalization target: `origin/personal`, created at `1b88350f44`; no newer commit at the design's end (fetched 2026-12-29)
- Bootstrap: done 2026-12-29; no blocker. Dependencies installed (`pnpm install --frozen-lockfile --offline`); the SDK packages' `dist` was built for the probes and removed again: build it before tests (`pnpm --filter "@autobyteus/application-devkit..." run build`), and never commit it: git does not ignore it
- Current solution revision ID: `SR-003`
- Authorities read (2026-12-29): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `design-principles.md`, `DESIGN.md`
- Status: complete for the design

## Initial Request And Clarifications

- Task text and the user's words: requirements-doc.md. Open there: the description (DEC-001).

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-29 | Code | `autobyteus-server-ts/src/application-bundles/utils/application-manifest.ts:211,266,277`; `autobyteus-application-devkit/src/validation/application-root-validator.ts` | Both refuse unknown top-level keys; optional fields are parsed by the contracts package's parsers. A refused application's name is read leniently by `readApplicationManifestName` |
| 2026-12-29 | Code | `application-bundles/domain/models.ts`, `providers/file-application-bundle-provider.ts` (490 lines), `domain/{application-catalog-snapshot,unavailable-application}.ts`, `services/application-bundle-service.ts:178` | The path of a manifest field to the list, and of a refused application's name |
| 2026-12-29 | Code | `api/graphql/types/{application,application-listing}.ts` | One name and description per application; the listing sends `translations` as `GraphQLJSON` |
| 2026-12-29 | Code | `application-packages/listing/application-listing-entry.ts`; `autobyteus-application-devkit/src/release/listing-entry.ts` | The listing already has `translations: { "zh-CN": { name?, description? } }`; `release` does not fill it |
| 2026-12-29 | Code | `autobyteus-web/types/applicationListing.ts` `applicationListingTextOf`, `ApplicationAvailableCard.vue` | The rule "the locale's text, else the default, per field" exists, for listed applications only |
| 2026-12-29 | Code | `autobyteus-web/stores/applicationStore.ts` and all its readers (cards, tile, info, shell, menus, dialogs, running rows, sidebar strip, the phone's application screens, `applicationsPageStore.namesOfInstall`, `pages/applications/index.vue:200`) | Every Applications screen takes the name from this one store |
| 2026-12-29 | Code | `WorkspaceHistoryWorkspaceSection.vue`, `ApplicationOwnedRunNotice.vue`, `settings/sharedFolders/{ComputerRow,EngineRestartDialog}.vue`, `ApplicationInstallDialog.vue`, `utils/definitionOwnership.ts` and its callers, `AgentList.vue:220`, `AgentTeamList.vue:156`, `settings/vault/VaultOtherSecretsTab.vue` (server: `key-vault/other-secrets.ts:67`) | Names from other records. Each record holds the application id next to the name (the replace question: the package id) |
| 2026-12-29 | Code | `components/applications/ApplicationSurface.vue:313`, `fullMode/ApplicationKeptPage.vue` | The page's start data gets `application.name`. The kept page holds the record it opened with; the page's reload watch reads only the application id, launch id and binding |
| 2026-12-29 | Code | `fullMode/ApplicationFullModeHost.vue:186`; `stores/runningApplicationsStore.ts` `received` | The window loads the application list only when something runs or is shown; `received` becomes true when the bound node's first list arrives, and false when the window changes node |
| 2026-12-29 | Code | `localization/runtime/localizationRuntime.ts` | `resolvedLocale` is reactive, `en` or `zh-CN` |
| 2026-12-29 | History | `tickets/done/autobyteus-72-app-requires-extension/`, commit `3351f1485b` | Precedent of an optional manifest key: manifest version unchanged, older AutoByteus refuses the package |

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication |
| --- | --- | --- | --- | --- |
| `probes/translations-contract-probe.test.ts.txt` (copied to `autobyteus-server-ts/tests/unit/application-bundles/*.test.ts`, `npx vitest run <file> --silent=false --reporter=verbose`, then moved out) | Today's readers with the key | Server: "Application manifest contains unsupported key 'translations'."; devkit: `INVALID_MANIFEST` "translations is not supported."; the listing reader reads the same shape unchanged | Reproduced | Clean cut; one shape for both |
| Same probe | A draft parser over 6 accepted and 11 refused values, and both languages | All as REQ-001 to REQ-003; `Intl.getCanonicalLocales` turns `zh-cn` into `zh-CN` and throws on `zh_CN` and `""` | Reproduced | The tag check needs no list of languages |
| Same probe | Sorting five mixed names | `en`: Latin first; `zh-CN`: 备忘录 花园规划 日历 Brief Todo | Reproduced | Sort with AutoByteus's locale, not the browser's |
| `probes/name-language-store-probe.spec.ts.txt` (in `autobyteus-web/stores/__tests__/*.spec.ts`) | A small store that keeps records and computes shown names; `en → zh-CN → en` on the real localization runtime | Names and order change on each switch; an unknown id gives the recorded name | Reproduced | The store design |

| `probes/list-load-probe.spec.ts.txt` with `probes/list-load-rule.diff.txt` applied (in `components/applications/fullMode/__tests__/`; extends the reviewer's `review-list-load-probe`) | Installed and entered in another window; an application the list never holds; one shown before the first running list | The row appears after a second read; one read for the unknown one, none for a known one; one read for the shown one. The host's 10 tests pass | Reproduced | DS-003's two reads |
| `probes/list-load-rule.diff.txt` (SR-003: one watch, as the reviewer tried it) with `list-load-probe`, `review-failed-read-probe` and the host's tests | A failed first read, then an application runs; a failed read, then a second runs; the cases above | All pass, 2026-12-29. With SR-002's two watches the two failure cases gave one query and no row (review) | Reproduced | DS-003 |
| Code | `utils/catalog/agentDefinitionOriginGroups.ts` `compareGroups`; `other-secrets.ts` | Groups sort in the browser's locale; the vault keeps the server's order by manifest name | Read | AR-002 |

- 21 of 21 and 1 of 1 pass on 2026-12-29. Not proven by a run: that a switch does not reload an open page (read in the code; AC-004 checks it).
- Temporary diagnostics: the two probe files, removed from the source tree; the host component was restored.

## Persisted Data And State Facts

None affected.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Related | Status |
| --- | --- | --- | --- | --- |
| `probes/translations-contract-probe.test.ts.txt`, `evidence/translations-contract-probe.txt` | Solution Designer | Contract validation | REQ-001, REQ-002, REQ-005, REQ-007 | Done |
| `probes/name-language-store-probe.spec.ts.txt` | Solution Designer | Live switch | REQ-003, REQ-004 | Done |
| `probes/list-load-probe.spec.ts.txt`, `probes/list-load-rule.diff.txt` | Solution Designer | When the list is read | REQ-003, REQ-008 | Done |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| RISK-001 | Risk | A place that names an application and was missed keeps English | The list above is from searches over the web sources; AC-005 checks each |
