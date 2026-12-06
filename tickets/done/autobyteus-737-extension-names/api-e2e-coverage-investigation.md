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

## Round 2 (API-REV-002): IR-002 at `c674576c49` (Large / High), after CRR-001

- Code: `462d4d0698` (SR-003/SR-004: ids `private-network-tailscale`, two startup migrations, provider on peers, NAS-47 by provider, "Network providers" group), `c674576c49` docs, after the merge `8f0de7ddeb`; extensions repo `390eb8d` (1.1.0, program pin 0.2.0); program repo `c0ab487` (`autobyteus-tailscale`). Nothing pushed.
- Reused: IMP-11…19 (typechecks, touched server/web units 1417/1844, guards, codegen, the layout probe 20 cases, extensions repo 24/24, program `go test`/`go vet`); CRR-001's own rerun (92 files, 782 tests). Round 1's results stand only where round 2 does not reach (most areas changed).

| Case | Need | How |
| --- | --- | --- |
| API-737-R2-01 | The suites whose fixtures changed | `private-network-two-server` (with scripted AGY), `node-access-model`, `provider-relay-peer` integration |
| API-737-R2-02 | Design §2 item 9, AC-012, AC-016 | A temporary probe on the suite's `Node` helper: a node data folder in the released shape (the released 1.0.0 package packed by the extensions repo's `pack.mjs` at `0f3077a`, extracted; its `data/` written by that package's own server part (install → start → useAuthKey → stop) against a scripted program keeping its membership in `--state-dir`; the released `state.json`), the new server's first start, then the 1.1.0 update from a catalog signed in the probe, then a second start |
| API-737-R2-03 | NAS-47 by provider (AC-014), AC-017 end to end | Durable cases in `private-network-two-server`: PN-09 (B's other provider on → A's own key from machine-a refused; back → taken; both records keep `provider`), PN-10 (scripted AGY: A's other provider on → `delegate_task` to B answers "Network Stand-in is not on", nothing through the relay; back → reached) |
| API-737-R2-04 | Whole suites (the shared e2e helpers and `tests/setup/prisma-env.ts` changed: step 5; server, web and Electron source) | server unit + `test:integration`, `test:nuxt`, `test:electron`, the whole server E2E suite, the phone build and the whole phone probe (Corepack from the real cache this time) |
| API-737-R2-05 | The Nodes card and the Extensions group in a browser (AC-015) | A temporary probe: a probe-owned node, a development catalog (Tailscale 1.1.0 packed at `390eb8d`, the released Voice Input entry), the scripted program, a Nuxt dev server, headless Chrome; no provider → the card and its link, the link's landing (`#network-providers`, observed), the group holds Tailscale only, install from the page, joined (en, zh-CN), off |
| API-737-R2-06 | AC-018 rename completeness | API/E2E's own searches over the three repositories, compared with the implementation's classified table |
