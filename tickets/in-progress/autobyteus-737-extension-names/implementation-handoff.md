# Implementation Handoff — autobyteus-737 (the extension is named Tailscale; the app finds the network extension by its role)

## Upstream Artifact Package

- Route: direct implementation (Medium / Low, SR-001; no architecture review). The founder approved the design, its wording and the RELEASE.md wording (2026-12-05).
- Requirements, investigation notes, design spec, solution record, `follow-ups.md` (FU-737-01) and `handoff.md`: this folder.

## Current Implementation Summary

- **This repository:** branch `codex/autobyteus-737-extension-names`, base `origin/personal` `b441ecbb5c`. Commits, not pushed:
  - `78b92a7e09`: the app change, with the ticket folder;
  - `abc9c6d195`: RELEASE.md alone, the approved wording;
  - this commit: the layout fixture's not-ready sentence, the handoff, the evidence.
- **Extensions repository:** `AutoByteus/autobyteus-extensions`, a fresh clone at `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extensions` (the founder's checkout was not touched), branch `codex/autobyteus-737-extension-names` from `origin/main` `0f3077a`. Commit `52f1cd2`, not pushed. No tag, no package release, no catalog run.
- Implementation cycle: `Initial`; revision `IR-001`. Related: SR-001. Reviews: N/A.

## Routing Classification

- `Medium` / `Low`: `Confirmed`. One additive field in the node's own API; the rest is wording and the role lookup. No id, role, stored file, key or extension-contract change.
- Selected route: `Direct API/E2E`.
- Lightweight self-review: `Yes`.
  - **Greps.** The id literal in app code is left only as the web's role constant and the server's role uses (`enabledProvider("private-network")`, the server-part host's `provides` check, the role type) and the slot's socket folder. "Private Network" is left only in one test's negative assertion (`not.toContain('Private Network')`).
  - **No compatibility path:** no id fallback, and `networkLabel` is removed.
  - **Dead code** in touched files: removed (the store label).
  - **Shared structure:** the item gains one field with the description's meaning.

## Reviewed Behavior Implementation Trace

| Behavior | Change | Path | Result |
| --- | --- | --- | --- |
| BEH-001/005, DS-001 | The item carries `provides` (installed package, else catalog entry) | `extension-item.ts`, `extension-manager.ts` `itemOf` (`provides: shown?.provides ?? null`), GraphQL `ExtensionItemGql.provides`; web type, fragment, `generated/graphql.ts` | Server test: catalog-only and installed items |
| BEH-002/003/005, DS-002 | The app finds the network extension by role; its localized name labels the network | `extensionsStore.networkExtension` (on, else installed, else the only one offered, else `null`); `PrivateNetworkCard.vue` (`networkName`, `networkLabel` = name ` · ` account; generic texts without one); `NodeJoinFirstNotice.vue`; `ExtensionsManager.vue` (`item.provides === PRIVATE_NETWORK_ROLE`); `privateNetworkNodesStore.networkLabel` removed | Card spec, including AC-004 (another id and name: "WireGuard · …"); getter spec; rendered check |
| BEH-002 texts | Text Changes table (en, zh-CN) | `localization/messages/{en,zh-CN}/privateNetworkNodes.ts`: `setup.lead/off/action/open` take `{{name}}`; new `setup.leadNone`, `setup.actionNone`; `dockerGuide.connectStep3` | Localization guards and specs |
| BEH-006 | Three slot messages | `private-network-role.ts`, `private-network-composition.ts`, `peer-connector.ts`; comments naming the slot | Server unit tests |
| BEH-004, BEH-007 | The extension named Tailscale; 1.0.1 prepared | extensions repo: `extension.json` (name, description, zh-CN, 1.0.1), `ui/index.html` (title, texts, zh-CN map, header), `server/index.mjs` (messages, header), README, `catalog.json` entry prepared with `sha256: "not-released-yet"` (the catalog release refuses it until the package is released, the same placeholder as the program pins) | 23/23 extension tests, with a new test: an update with the same program version keeps the program and `state/` and downloads nothing (AC-007) |
| BEH-008 | Docs | GLOSSARY (the approved entries), `extensions.md`, `private_network.md`, modules README, `node_access_model.md` NAS-54, web `settings.md`, `remote_access.md`; RELEASE.md in its own commit | Read |

- Scope Guardrail: `Yes`.
- Left alone as designed:
  - the id, the role, `PRIVATE_NETWORK_VISIBLE`, `/rest/private-network/*`, folders, store and component names;
  - `possiblyBlocked`/`blockedAdvice` (DEC-737-05);
  - the program (FU-737-01);
  - the server part's log line "leave: this machine left the private network" (a log, not a shown text).

## Key Decisions While Building

- **The catalog entry's `sha256` placeholder.** The design says it is filled only on release. `check-catalog` requires 64 hex, and only the hand-started catalog release runs it; nothing runs on a push to `main`. So the placeholder `not-released-yet` (the program pins' own convention) makes that release refuse until the hash is filled.
- **Without a network extension** (a window that cannot read the list), the card's network line uses the slot's title: "Private network · account".

## Checks Run

| Check ID | Command | Commit Tested | Result | Evidence (`evidence/implementation/`) | Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | `78b92a7e09` content | Pass | `server-typecheck.log` | `production errors: 0; test-file errors: 925 in 291 files (baseline 925 in 291 files)` |
| IMP-02 | `env -i … ./node_modules/.bin/vitest run tests/unit/extensions tests/unit/private-network tests/unit/remote-collaboration tests/unit/api` (server) | same | Pass | `server-unit.log` | `Test Files  95 passed (95)`, `Tests  620 passed (620)` |
| IMP-03 | `pnpm -C autobyteus-web typecheck` | same | Pass | `web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-04 | `env -i … ./node_modules/.bin/vitest run components/settings/nodes components/settings/extensions components/settings/__tests__/ExtensionsManager.spec.ts stores/__tests__/extensionsStore.spec.ts stores/__tests__/privateNetworkNodesStore.spec.ts services/nodeCollaboration services/extensions localization` (web) | same | Pass | `web-unit.log` | `Test Files  38 passed (38)`, `Tests  231 passed (231)` |
| IMP-05 | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `codegen:check` (after `codegen:local`) | same | Pass | `web-*.log` | exit 0; `generated/graphql.ts is current` |
| IMP-06 | `node tests/e2e/nodes-sections-layout-probe.mjs --output-dir=…` (the Nodes card fixture, headless Chrome, 800 px Default/Extra large en+zh-CN, 1440 px en) | this commit | Pass | `nodes-sections-layout-probe.log`, `nodes-sections-layout/*.png` | 15 states `Pass`; screenshots show "Set up Tailscale", "Open Tailscale", "On Tailscale · owner@example.com", "设置 Tailscale", "打开 Tailscale" |
| IMP-07 | extensions repo: `node --test tests/*.test.mjs` | `52f1cd2` | Pass | `extensions-repo-tests.log` | `# tests 23`, `# pass 23` |

- Base merged this round: `No`.
- Environment note: under `env -i` with a temporary HOME, `pnpm exec` makes Corepack download pnpm, and the network refused it (EHOSTUNREACH). The package's own `node_modules/.bin/vitest` runs the same tests without pnpm.
- Not run here:
  - the full server and web suites (the touched areas only);
  - the package build and catalog signing (no release);
  - a real tailnet update (R-2: on the founder's own nodes, only when he updates).

## Frontend Rendered-Result Check

- Affected surface: Settings → Nodes → This node (private-network line), the join notice, the Extensions page's notice slot.
- Rendered with the repository's own layout probe and fixture (invented data, server calls stubbed).
- States: not set up, not ready, joined; 800 px Default and Extra large in en and zh-CN; 1440 px in en.
- Inspected: the button and lead texts name Tailscale; the joined line reads "On Tailscale · <account>"; zh-CN wraps cleanly; no sideways scroll; layout rules pass.
- The fixture's invented not-ready sentence was reworded to the extension's 1.0.1 wording.
- Not exercised visually: the no-extension generic texts (covered by the card spec), and the join notice inside a row (covered by its component logic and the store spec).

## Legacy / Persisted Data

- No compatibility mechanism. `Not Affected`: no stored file, key or setting changes; the id stays.

## Downstream Coverage Hints

- AC-004 with a second provider in a built node needs a second network package: the card spec covers it with another id and name.
- AC-007 on a real tailnet waits for the founder's own update (R-2).
- R-1 (zh-CN wording): the screenshots show the zh-CN card.
