# API/E2E Coverage Investigation — autobyteus-737 (the network extension's own name; the app finds it by role)

## Meta

- Code under test: `8ccff13255` (`78b92a7e09` app, `abc9c6d195` RELEASE.md (approved 2026-12-05), `8ccff13255` docs), base `b441ecbb5c`; extensions repo `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extensions` `52f1cd2`. Medium / Low, direct route (IR-001, self-review). Nothing pushed, released or tagged.
- Guidelines: TESTING.md ("Choosing the path", "Cheap gates and whole suites", Rules), `autobyteus-web` and server `AGENTS.md`.
- Changed: server source (GraphQL `ExtensionItemGql.provides`, three slot messages), web source (stores, settings components, localization, generated GraphQL), `autobyteus-web/electron/privateNetwork/privateNetworkProxy.ts`, docs, RELEASE.md; the extensions repo (name, 1.0.1, page, catalog entry).

## Reused and planned

| Need | Decision |
| --- | --- |
| Typechecks, guards, `codegen:check` | **Reused** IMP-01, 03, 05 (`78b92a7e09` content; later commits docs and a layout-fixture sentence) |
| Touched unit areas, the Nodes layout probe (15 states, en/zh-CN, screenshots) | **Reused** IMP-02, IMP-04, IMP-06 |
| Extensions repo tests (AC-005, AC-007's update keeping `state/`) | **Reused** IMP-07, and rerun myself (23/23) |
| Whole suites (TESTING.md, once per ticket) | Server source: the whole server unit and `test:integration` (not run by the implementation: touched areas only) and the whole server E2E suite (API/E2E; includes `private-network-two-server`, the stand-in extension `provides: private-network`, whose message lines changed); web source: `test:nuxt`, `test:electron` (`electron/` changed); the whole phone probe (the stores changed are in the phone bundle: the same Nuxt app with `AUTOBYTEUS_MOBILE_WEB_BUILD`) |
| AC-004: no id literal drives the web | Repository search (only `PRIVATE_NETWORK_ROLE`, the role) and the store's selection by `provides` |
| AC-008: no migration, no stored name | Diff review |
| AC-009: docs | Search for "Private Network" in GLOSSARY, docs, en messages |
| AC-010: the catalog check | The prepared entry has `sha256: "not-released-yet"` (design L333: filled on release); `check-catalog` refuses it and, with a locally packed hash, needs the released file (HTTP 404): evidence decision asked of the Solution Designer (2026-12-05) |
| R-2: a real tailnet update | Not reachable here (the founder's nodes): recorded by the implementation as the founder's own update |
