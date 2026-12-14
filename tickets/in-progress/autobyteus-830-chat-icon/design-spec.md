# Design Spec: autobyteus-830

## Solution And Approval Basis

- **Current: `SR-008`, round 2: Lead Radar 1.2.2 and Proofline 0.3.1** (the move-up, DEC-013). The Proofline section below applies again. Earlier: `SR-006`, round 2 (Proofline keeps its row and moves up: see "Proofline (0.3.1)", replaced) (section "Round 2: No Own Top Row" at the end). Round 1 below is done and released.

- `SR-001a` (IR-001 DI-001: the version lives only in `package.json`; the phone scroll margin goes with the pill). `SR-001`: requirements are approved within the direction (`requirements-doc.md`); the founder is informed.
- Authorities read:
  - `design-principles.md`;
  - AutoByteus `DESIGN.md` (rules 9, 11, 12; the "Before accepting a design" check) and `RELEASE.md` § Application SDK packages;
  - Lead Radar `DESIGN.md`.
- Worktrees: see `investigation-notes.md`.

## Task Size And Architectural Risk (Mandatory)

- `task_size`: **Small**: two SDK files (view, styles), and in Lead Radar its page HTML, CSS, `app.ts`, README and version, plus tests.
- `architectural_risk`: **Low**:
  - no contract, persistence, security or ownership change;
  - `launcherLabel` keeps its type and meaning;
  - the frontend SDK contract version stays 7;
  - the only user of the panel is Lead Radar.
- Escalation trigger: if the icon-only launcher needs a new SDK option or an API change, return a Design Impact.

## Task Design Health Assessment (Mandatory)

- Posture: a small look change.
- Root cause: `No Design Issue Found`. The SDK's view owns the launcher's markup and styles, and Lead Radar's page owns its title bar. Each change lands in its owner.
- Refactor needed now: no.

## Data Contract

None changes. `AgentChatOptions.launcherLabel` (`agent-chat.ts:42`) keeps its type. Its doc comment changes to: "What the launcher is called: its accessible name and tooltip. Default 'Chat with the agent'."

## Use Cases And Production Paths

| UC | Current | Target |
| --- | --- | --- |
| UC-001..003 | `mountAgentChat` → `createAgentChatView` → `drawLauncher` (`agent-chat-view.ts:79-88`) renders icon/spinner + text span + dot | `drawLauncher` renders the icon or spinner and the dot only. It sets `aria-label` and `title` to the label rule (below); the click is unchanged |
| UC-004 | `index.html` `.topbar` = brand + pill | `.topbar` = brand |
| UC-005 | `input.placeholder = options.placeholder` (`:134`); the CSS wraps it | The same, and `.abc-input::placeholder` stays on one line. Lead Radar passes "Ask about these leads" |
| UC-006 | — | Unchanged |

## The Launcher (SDK, `agent-chat-view.ts`, `agent-chat-styles.ts`)

```ts
const drawLauncher = (): void => {
  launcher.hidden = opened || !launcherShown;
  launcher.classList.toggle("abc-launcher-working", state.working);
  const dot = unseen && !state.working;
  const label = state.working ? "Agent working…" : options.launcherLabel ?? "Chat with the agent";
  const name = dot ? `${label}, new reply` : label;
  launcher.setAttribute("aria-label", name);
  launcher.title = name;
  launcher.innerHTML = `${state.working ? '<span class="abc-spin" aria-hidden="true"></span>' : ICON.chat}${dot ? '<span class="abc-dot" aria-hidden="true"></span>' : ""}`;
};
```

Styles:
- `.abc-launcher`: width = height (48 px; 52 px under the phone media query), `padding: 0`, `justify-content: center`, `border-radius: 50%`. Drop `gap`, `font-weight` and `font-size`, which no longer have text to style. Same position, shadow, colors, hover, focus and working colors.
- `.abc-launcher svg`: 24 × 24 px.
- `.abc-launcher .abc-spin`: 20 × 20 px.
- `.abc-dot`: `position: absolute; top: 2px; right: 2px;` (the launcher gets `position: fixed`, which already anchors it). Drop `margin-left`.
- `.abc-input::placeholder`: add `white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`. Chromium keeps the hint to one line (probe); the ellipsis may not draw, which is acceptable.

Removal:
- the text `<span>` and its `querySelector` (`:85-86`);
- the dot's `role="img"` and `aria-label`, now in the button's name;
- the launcher's text styles.

The SDK test fake DOM (`tests/agent-chat-fake-dom.mjs`) no longer needs the launcher's span lookup. Adjust its comment and tests to assert `aria-label` and `title`.

## Lead Radar (`AutoByteus/autobyteus-lead-radar`)

- `src/frontend/index.html`: remove the pill `<span>` (`:19`).
- `src/frontend/styles.css`: remove `.topbar .pill { … }` (`:177`) and the phone override `.lead, .draft, .card { scroll-margin-top: 116px; }` (`:183`). Both are dead once the pill goes (Principle 17): the override existed only because the note wrapped and made the top bar taller, so the standard 72 px (`:120`) applies again. Keep `.topbar`'s 88 px right padding, which leaves room for Studio's configure button. Keep `.pill-muted`, which lead kinds and "Edited" still use.
- `tests/topbar-style.test.ts`: remove the pill-wrap test (`:15-17`); keep the others.
- `src/frontend/app.ts`: `placeholder: "Ask about these leads"`. Remove `launcherLabel: "Chat with the agent"`, which only repeats the SDK default.
- `README.md` (`:16, :71`): call it "The chat button (the speech bubble at the bottom right)".
- `package.json`:
  - version 1.2.1, with the two root `version` values in `package-lock.json` kept in sync (`npm version --no-git-tag-version 1.2.1`, Lead Radar `RELEASE.md`);
  - `@autobyteus/application-frontend-sdk`, `-backend-sdk` and `-devkit` `^0.4.2` (the four move together);
  - lockfile.
  Until 0.4.2 is published, build and test against the local SDK: pack the four from the AutoByteus worktree (`pnpm application-sdk:verify-packed`, or `pnpm pack` of each built package) and install the tarballs in a scratch copy of the Lead Radar worktree. Never commit tarball paths. Commit the `^0.4.2` ranges and the lockfile only after publication (Delivery), as 816 did for 0.4.1.
- `application.json`: unchanged. It has no version field, and the manifest parser rejects unknown fields (`application-manifest.ts:209`); the version lives only in `package.json` (Lead Radar `RELEASE.md`).

## Change Scope (Mandatory)

| File | Change |
| --- | --- |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts` | Modify (`drawLauncher`) |
| `…/agent-chat-styles.ts` | Modify (launcher, dot, placeholder) |
| `…/agent-chat.ts` | Modify (the `launcherLabel` comment) |
| `…/tests/agent-chat-fake-dom.mjs`, `agent-chat-controller.test.mjs` | Modify (assert name and title) |
| `docs/custom-application-development.md:608` | Modify: "a round chat button (its label is its name and tooltip)" |
| Lead Radar `index.html`, `styles.css`, `app.ts`, `README.md`, `package.json`, `package-lock.json` (root version only), `tests/topbar-style.test.ts` | Modify, as above. `application.json`: Keep |

Left alone:
- the panel's header, sheet, composer, send and Stop;
- Lead Radar's other pills;
- the AutoByteus host app.

Follow-ups: none.

Dependencies: none added. Lead Radar keeps depending on the published packages only (its `DESIGN.md`).

## Design Walk

| Case | Result |
| --- | --- |
| UC-001, desktop: chat closed | Round blue icon button; hover shows "Chat with the agent"; click → the docked panel (unchanged) |
| UC-001, phone | Round 52 px button above the safe area; tap → the sheet |
| UC-002 | `state.working` → white circle, spinner, name "Agent working…"; the turn ends → the icon is back |
| UC-003 | A reply arrives while closed (`unseen`) → dot on the edge, name "Chat with the agent, new reply"; open → `unseen` clears (existing) |
| UC-004 | Title bar shows only the brand; Studio's button still has its 88 px; phone header one row, so a lead or draft scrolled into view clears it with the standard 72 px |
| UC-005 | Phone sheet, empty input → "Ask about these leads" on one line |
| UC-006 | Lead Radar e2e (`data-testid` selectors) unchanged |
| A search with no agent | `chat.showLauncher(false)`, unchanged |

## Verification

- SDK: `pnpm -C autobyteus-application-frontend-sdk test`.
- Lead Radar, against the local SDK tarballs:
  - `npm run typecheck`, `npm test`, `npm run build`, `npm run validate`;
  - the ui and phone e2e on an isolated node, never the founder's.
- Screenshots for the founder (desktop window; 390×844 phone view), of:
  - the closed chat button;
  - its working state;
  - the open chat with the hint;
  - the title bar.
- Under the machine-load rule: one heavy run at a time.

## Release Plan (in scope: DEC-005, the founder's word of 2026-12-14)

1. An AutoByteus beta (the next beta by `RELEASE.md`; stable `v1.5.16` is out, so likely `v1.5.17-beta.1`) carrying the SDK change (`RELEASE.md`: the SDK's minimum AutoByteus).
2. SDK `application-sdk-v0.4.2` (the four packages), with its row in the compatibility table.
3. Lead Radar 1.2.1, built on `^0.4.2`, release file `lead-radar-1.2.1.tar.gz`.
4. The listing PR on `AutoByteus/autobyteus-applications`: `autobyteus/lead-radar` 1.2.1 with the same `requires` (contract 7). `minimumAutoByteus` stays **`1.5.16-beta.9`**, not the new beta. The field means the oldest AutoByteus that *runs* the app. The changed SDK code is bundled into Lead Radar's own page, and the frontend contract stays 7, so every contract-7 AutoByteus runs 1.2.1: beta.9 and later, including stable `v1.5.16` (`v1.5.16` has `APPLICATION_FRONTEND_SDK_CONTRACT_VERSION = "7"` and contains beta.10). The SDK table's new minimum is the devkit's *build-time* check, not a runtime need. The field never blocks an install anyway (816 C2: only `requires` decides), but it must not tell stable users they need a beta (SR-003).

Delivery then verifies AC-006 and AC-007 on isolated nodes. The founder then gets "Update 1.2.1" on Lead Radar's card, and his data is kept, as with 816's in-place update.

---

## Round 2: No Own Top Row (SR-005)

### Basis And Classification

- Requirements: REQ-007..009, AC-008..010, DEC-007..010, approved by the Solution Designer within the direction (the founder informed); the release waits for his word (DEC-007).
- Worktrees:
  - Lead Radar `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-lead-radar-top-row`, branch `codex/autobyteus-830-top-row`, from `origin/main` @ `3725266` (`v1.2.1`);
  - Proofline `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-proofline`, branch `codex/autobyteus-830-top-row`, from `origin/main` @ `4d543c3` (`v0.3.0`);
  - ticket documents `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-top-row` (AutoByteus, branch `codex/autobyteus-830-top-row`, from `origin/personal` @ `b8485fcf1b`). No AutoByteus or SDK code changes.
- `task_size` **Small**; `architectural_risk` **Low**. It changes page markup and styles in two apps; there is no contract, data, SDK or host change.
- Design health: `No Design Issue Found`. Each app's page owns its row.
- Host check: after 749, AutoByteus puts nothing over an entered app's page (`ApplicationFullModeHost.vue`: the side panel only opens on request). So the 88 px right padding Lead Radar kept for a floating button (API-40) goes with the row it padded.

### Lead Radar (1.2.2)

- `src/frontend/index.html`: remove `<header class="topbar">…</header>` (the mark and the name).
- `src/frontend/styles.css`:
  - remove `.topbar` (`:21`) and every rule that only styled the top row or its brand (`.brand`, `.brand-mark`, if nothing else uses them; search first);
  - `.lead, .draft, .card { scroll-margin-top: 16px; }` (`:120`; no sticky row is left).
  - The hero keeps its 36 px top padding, so the page needs no new spacing.
- `tests/topbar-style.test.ts`: drop the two top-row tests. Move the remaining search-box test (API-41) into a file named for it (`tests/search-style.test.ts`).
- The e2e tests and anything else that reads `.topbar` or the brand (search `topbar`, `brand`): update.
- `README.md`: no mention of the top row is expected; check.
- `package.json` 1.2.2, with the root `version` values in the lockfile in sync. `application.json` is unchanged. The SDK stays `^0.4.2`.

### Proofline (0.3.1): keep the row, move up (SR-006 / DEC-011; back in scope by SR-008 / DEC-013; built in `bed662f`)

The founder kept Proofline's row: "it seems to be okay or we can move it a little bit up". So:
- `index.html` and `main.js`: unchanged. The row, "How we measure" and "← Back to the app" stay as they are.
- `src/frontend/style.css`:
  - the row: `.bar { padding-top: 10px; padding-bottom: 10px; }` (`:262`, was 16; the base 18 at `:13`), and at ≤699 px `.bar { padding: 8px 16px; }` (`:400`, was 12);
  - the headline: `.hero { padding-top: 24px; }` (`:247`, was 56). The phone value 12 px goes into the ≤699 px block after it, so it is not overridden as the 24 px at `:119` is today; remove the dead `.hero { padding-top: 24px; }` at `:119`;
  - the compact hero (`:48`, `:260`, `:402`) is unchanged.
- `test/page.test.js`: no change is expected; add nothing beyond what the screenshots show.
- `package.json` 0.3.1, with the lockfile in sync. `application.json` is unchanged.

### Design Walk

| Case | Result |
| --- | --- |
| Lead Radar, phone (the founder's screenshot) | AutoByteus's bar "Applications", then the hero directly |
| Lead Radar, desktop beside the navigation, and Full screen | The hero at the top; the name is in AutoByteus's navigation (Full screen: the host's strip) |
| Lead Radar, jump to a lead or draft | It lands 16 px from the top |
| Proofline, desktop (the founder's screenshot) | The row is about 16 px shorter and the headline about 32 px higher: roughly 50 px less empty space above it |
| Proofline, phone | The row is 8 px shorter; the headline 44 px higher (56 → 12) |
| Proofline, evaluation view and running dossier | As today, under the tighter row |

### Verification

- Lead Radar: `npm run typecheck`, `npm test`, `npm run build`, `npm run validate`; the ui and phone e2e on an isolated node.
- Proofline: `npm test` (the page tests), build and validate.
- Screenshots of both apps on the desktop (beside the navigation) and the phone (a 390×844 view and an Android emulator, in AutoByteus's phone screen):
  - Lead Radar: the start page and a search with results;
  - Proofline: the start page before (0.3.0) and after (0.3.1) at the same window size, on desktop and phone.
- One heavy job at a time.

### Release Plan (only on the founder's word, DEC-007)

1. Lead Radar `v1.2.2`: release file and checksum.
2. Proofline `v0.3.1`: release file and checksum.
3. One listing PR: `autobyteus/lead-radar` 1.2.2 and `autobyteus/proofline` 0.3.1, with the same `requires` and `minimumAutoByteus` `1.5.16-beta.9`.
4. AC-010 on isolated stable v1.5.16 nodes.

No AutoByteus beta and no SDK release (DEC-010). The real-search and real-key checks follow DEC-006's reasoning: no backend or agent changes. Delivery records it for both apps, Proofline's Nebius key included.

### Change Scope

- Lead Radar: `index.html`, `styles.css`, the tests named above, `package.json`, `package-lock.json`.
- Proofline: `style.css`, `package.json`, `package-lock.json`, `test/manifest.test.js` (the version), as in `bed662f`.
- Left alone:
  - AutoByteus (its bar: DEC-008, a suggestion only);
  - the SDK;
  - both backends;
  - `application.json`.
- Follow-ups: none.
