# Design Spec — autobyteus-870 Voice Input Auto label

## Solution And Approval Basis

- Requirements: `requirements-doc.md` SR-001, Approved (Solution Designer within the direction; wording approved by the founder via 867, 2026-12-16).
- Authorities read: `references/design-principles.md` (whole), `autobyteus-extensions/DESIGN.md`, `RELEASE.md`, `TESTING.md`, `README.md` §Releasing (2026-12-16).
- Design approval: not required by the direction; routing by classification below.

## Current-State Read

- The page's texts live in one table, `TEXT`, in `voice-input/ui/settings.js` (`en` from line 14, `zh-CN` from line 40). `translatePage()` (`settings.js:441-447`) sets every `[data-i18n]` element from `TEXT[LOCALE]`. The app sends the locale once; unknown locales fall back to `en` (`settings.js:451`).
- `ui/index.html:187` holds the English text a second time, as the option's initial content until `translatePage()` runs at load (`settings.js:458`).
- Language values are owned by the server part: `setLanguage` accepts only `auto`, `en`, `zh` (`server/index.mjs:430-432`); `auto` sends no `language` (`server/index.mjs:280`).
- Update: `install(ctx)` returns at once when `installation.json` exists and the settings hold `provider` (`server/index.mjs:483-486`), i.e. for every 2.0.0 install.
- Base checks: `node --test --test-concurrency=1 tests/voice-input.test.mjs tests/pack-and-catalog.test.mjs` → 19/19 pass at `origin/main` 3eddab2 (Node 22.23.1).

## Task Size And Architectural Risk (Mandatory)

- `task_size`: Small. `architectural_risk`: Low.
- Evidence: two text values in one table, one fallback HTML text, one version field, one test file. Structural surfaces (server part, contract, stored settings, runtime, catalog format) unchanged. The page text is payload.
- Escalation trigger: any need to change `server/index.mjs`, the language values, the runtime or the app → Design Impact back to the Solution Designer.

## Intended Change

Replace the Auto text in `TEXT.en`, `TEXT['zh-CN']` and the HTML fallback; raise Voice Input to 2.0.1; add a test that pins the texts and one that proves a 2.0.0 folder updates without any download.

## Change Scope (Mandatory)

- Modifies (`autobyteus-extensions`, branch `codex/autobyteus-870-auto-label` off `origin/main` 3eddab2):
  - `voice-input/ui/settings.js`: `TEXT.en.auto` → `'Auto (detects the language)'`; `TEXT['zh-CN'].auto` → `'自动（识别语言）'`.
  - `voice-input/ui/index.html:187`: option content → `Auto (detects the language)`.
  - `voice-input/ui/index.html:26` (SR-004, AC-001): remove the rule `select{padding-right:32px}`, so both selects use the shared `padding:7px 12px` of line 23. Reason: the native select (default appearance) already reserves its arrow outside that padding, so the extra 32 px is empty space; it came in with 516 (4d00904) with no recorded reason, in the form a custom-arrow select (`appearance:none`) needs. With it the English Auto text lost ~1 px of its ")" in Chromium at 240 px (evidence IMP-07-en.png vs IMP-07-reference.png). One rule for both selects, not an override for the language select only. Widths (240 px), fonts and all wording unchanged.
  - `voice-input/extension.json`: `"version": "2.0.1"`. Nothing else in it (the description does not mention languages).
  - `tests/voice-input.test.mjs`: two tests (below).
  - `TESTING.md` (SR-003, REQ-005), **its own commit**, at the end of "Setup and layers", exactly:
    > Tests never write out a package's own version. They read it from the package's `extension.json` or the packed
    > description, so raising a version changes no test.
  - `tests/pack-and-catalog.test.mjs` (SR-002, REQ-005): lines 24, 33 and 35 hard-code Voice Input's version 2.0.0 (the pack-mismatch message, the test catalog's `packageUrl`, the checked result). The bump to 2.0.1 makes them stale. They take the version from the packed `description.version` instead, so the next bump does not break them; every assertion is kept. Nothing else in the file changes.
- Leaves alone: `server/index.mjs`, every other text, other extensions, `catalog.json` (changed only at release, by delivery, after the founder's word), the runtime, the app.
- Docs: `README.md` §Releasing names Voice Input's order for 2.0.0; delivery's docs sync records 2.0.1's order (package → catalog; no runtime or app release).
- Follow-ups found during design: none.

## Terminology

Project vocabulary unchanged: "Auto" stays the option's name; "language" is what the select chooses. No project glossary in this repository.

## Use Cases And Production Paths (Mandatory)

| UC | Path | Owner of the change |
| --- | --- | --- |
| UC-001/002 | App opens the extension page → page `translatePage()` → `TEXT[LOCALE].auto` → option text | `settings.js` `TEXT` (sole owner of page texts); `index.html` only its pre-translation fallback |
| UC-003 | select change → `setLanguage` action → server part saves value → `send` adds `language` unless `auto` | unchanged (`server/index.mjs`) |
| UC-004/005 | node Update → new `install(ctx)` on old `ctx.dir` | unchanged (`install`) |

## Task Design Health Assessment (Mandatory)

- Change posture: text correction. Root cause: wrong copy (`Local Implementation Defect`). Refactor needed now: no.
- The second copy of the English text in `index.html` is the page's pre-script fallback, a pattern every `data-i18n` element on the page follows; it stays, changed in the same commit, and the new test pins both copies equal.

## Data Contract

N/A: no stored or exchanged shape changes (`settings.json`, `installation.json`, actions, wire request unchanged).

## Persisted Data / State Transition Decision

`Not Affected`.

## Ownership Overlap Check (Mandatory)

One pass over the touched owners: the Auto text has two holders (`TEXT.en.auto`, `index.html` fallback). They are one fact by the page's own pattern (fallback before translation); kept, with the test as the guard that they match (Principle 14 "verify and refuse a mismatch"). No other overlap.

## Dependency Rules

No dependency added or removed. The new tests read the two page files from disk, as the private-network tests already do (`tests/private-network-tailscale.test.mjs:254`).

## Removal / Decommission Plan (Mandatory)

Removed: the old texts "Auto (English or Chinese)" and "自动（英文或中文）", replaced as above. No dead code found in the touched files' Auto path.

## Backward-Compatibility Rejection Log (Mandatory)

None needed: no old-text compatibility.

## Concrete Examples / Shape Guidance

```js
language: 'Language', auto: 'Auto (detects the language)', english: 'English', chinese: 'Chinese',
...
language: '语言', auto: '自动（识别语言）', english: '英文', chinese: '中文',
```
```html
<option value="auto" data-i18n="auto">Auto (detects the language)</option>
```

Tests (in `tests/voice-input.test.mjs`, Node's runner, no dependencies):
1. **Texts:** read `voice-input/ui/settings.js` and `ui/index.html`; assert the en and zh-CN Auto strings are exactly as above, the HTML option text equals the en string, and neither file contains "English or Chinese" or "英文或中文" (AC-001..003).
2. **2.0.0 update is a no-op:** with a 2.0.0-shaped folder (`installation.json` `{runtimeVersion:'0.4.0', …}`, `settings.json` `{language:'zh', provider:{kind:'built-in',sharing:null}}`) call `part.install(ctx)`; assert no request reached the scripted manifest/download server and both files are byte-identical afterwards (AC-005). Reuse the suite's existing fixtures (`put`, `json`). The suite's `calls` log does not see manifest or archive requests, so the test counts requests with a listener added for the test only on the suite's existing loopback server, and removes it afterwards (SR-002).

## Change / Refactor Sequence

1. Texts and HTML. 2. Version 2.0.1. 3. Tests. 4. `node --test --test-concurrency=1 tests/voice-input.test.mjs tests/pack-and-catalog.test.mjs`, then `npm test`, then the fresh-start pack `node scripts/pack.mjs voice-input --expect-version 2.0.1` on a clean checkout (TESTING.md).

## Risks

- Width: measured in Chromium, the en text was clipped by ~1 px with the old 32 px right padding; SR-004 removes that padding. Verify both selects (provider and language), both locales, in Chromium (the desktop app's engine) and WebKit (Safari, for the web app in a browser): no clipping, and no text under the arrow. If WebKit draws text under its arrow, return a Design Impact instead of adding a per-engine rule.
- Publication: DEC-004; the founder's word per step.

## Design Walk (Mandatory)

- UC-001: app (en) → `translatePage` → `TEXT.en.auto` new text ✔; before translation, `index.html` shows the same text ✔.
- UC-002: app (zh-CN) → `TEXT['zh-CN'].auto` new text ✔. Other locale → en ✔.
- UC-003: select value `auto` unchanged (`index.html:187` value attribute untouched) → `setLanguage` unchanged → request unchanged ✔.
- UC-004: 2.0.1's `install` = 2.0.0's `install` (file untouched) → early return → no download ✔ (test 2).
- UC-005: unchanged carry-over test (line 270) still passes ✔.
- Dependencies: none added ✔. Inventory: four files ✔. Claims cite lines ✔.

## Guidance For Implementation

Text-only; do not touch `server/index.mjs`. Commit on `codex/autobyteus-870-auto-label` in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-870-auto-label-extensions`. No push, tag or catalog change (RELEASE.md: before any push run gitleaks; publication is delivery's, on the founder's word).
