# Requirements Document — autobyteus-870 Voice Input Auto label

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: `autobyteus-870-auto-label`
- Request / ticket: autobyteus-870 "Voice Input: correct the Auto language label in English and Chinese" (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`); origin 867 FU-001
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-16
- Approved by and reference: `Solution Designer within the direction (user informed)`. The founder approved the fix and its wording in the 867 conversation on 2026-12-16 ("I like your recommendation let's go"; the recommendation named "Auto (detects the language)"). The Task fixes the rest.
- Exact approved requirements baseline: SR-003 (REQ-005 and AC-008 approved by the founder, 2026-12-16: "Yeah, the test should be updated right in the requirement. Thanks", answering whether to add the TESTING.md rule in 870)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: Voice Input's language setting labels Auto "Auto (English or Chinese)" / "自动（英文或中文）". Auto actually sends no language, so the transcription server (multilingual Whisper) detects whatever is spoken, German included (867 report §1, measured). The label tells users that German and other languages are not supported.
- Desired outcome: the Auto option says it detects the spoken language, in English, in Chinese and in the page's fallback HTML. Nothing else changes.
- Observable definition of success: in both locales the Language select shows the new Auto text; choosing Auto, English or Chinese saves and transcribes exactly as before; an update from Voice Input 2.0.0 keeps the settings and downloads nothing.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The owner opens Voice Input's settings (node's Extensions settings) with the app in English | the Language select shows the Auto option's text | — | Changed | "Auto (English or Chinese)" (`voice-input/ui/settings.js:38`; fallback `ui/index.html:187`) | "Auto (detects the language)" | Supported Normal Scenario (853 UC-009) |
| UC-002 | User | Same, with the app in Chinese (`zh-CN`) | as UC-001 | — | Changed | "自动（英文或中文）" (`settings.js:64`) | "自动（识别语言）" | Supported Normal Scenario |
| UC-003 | User | The owner chooses Auto, English or Chinese | `setLanguage` saves `auto`/`en`/`zh`; dictation sends no language for `auto`, the code otherwise | any other value refused "The language must be auto, en or zh." | Passing through | `server/index.mjs:280, 430-432` | Same as current | Supported Normal Scenario (853 REQ-008) |
| UC-004 | Operational | The owner updates Voice Input 2.0.0 to the new package version | node runs the new `install(ctx)` on the existing folder → nothing downloaded, settings, provider and language kept | install failure keeps the old package (node rule) | Passing through | `install` returns when settings hold a provider (`server/index.mjs:483-486`) | Same as current | Supported Normal Scenario (DESIGN.md Update rule) |
| UC-005 | Operational | The owner updates from Voice Input 1.0.0 | 853 carry-over | as 853 | Passing through | `server/index.mjs:483-491` | Same as current | 853 UC-006 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A "German" choice in the select | Out of scope by decision | The founder: keep Whisper and Auto; add German only if needed later | 867 decision; the Task |
| Other app locales | Technically Possible but Unsupported | The page has only `en` and `zh-CN`; any other locale falls back to `en` (`settings.js:451`) | code |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002: the Auto text in `voice-input/ui/settings.js` (en, zh-CN) and the fallback text in `voice-input/ui/index.html`; Voice Input's package version; a test that guards the texts. REQ-005: the package tests stop writing out Voice Input's version, and `TESTING.md` gets the rule.

### Out Of Scope

- The runtime (`autobyteus-voice-runtime`), the AutoByteus app, the language values, other texts, other extensions.
- A German (or any other) language choice; benchmarks.
- Publishing the package or the catalog without the founder's explicit word.

### Non-Goals

None.

### Preserved Behavior Boundary

UC-003, UC-004, UC-005: stored settings, the language values and what dictation sends, the update path.

### Prerequisites

None.

### Review Authority

As the template states.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The Auto option reads "Auto (detects the language)" in English and in the page's fallback HTML, and "自动（识别语言）" in Chinese; no text on the page says Auto means English or Chinese | UC-001, UC-002 | Must | the label must match what Auto does | 867 report §1 (Auto detects German, measured) | the founder; the Task |
| REQ-002 | Language values, stored settings, requests and every other text stay unchanged | UC-003 | Must | text-only fix | N/A | the Task |
| REQ-003 | The change ships as a new Voice Input package version; an update from 2.0.0 downloads nothing and keeps the settings | UC-004, UC-005 | Must | nodes see the fix only through a package update | `install` early return (code) | DESIGN.md, RELEASE.md |
| REQ-004 | The package and the catalog are released only on the founder's explicit word, package first | — | Must | RELEASE.md, the Task | N/A | RELEASE.md |
| REQ-005 | Tests never write out a package's own version; they read it from the package (`extension.json` or the packed description), so raising a version changes no test. `TESTING.md` states this rule | UC-004 | Must | the version was hard-coded in 516 (1.0.0) and only renumbered in 853 (2.0.0, commit 13a43e8); every bump broke tests unrelated to the version | `tests/pack-and-catalog.test.mjs:24,33,35` at 3eddab2 | the founder, 2026-12-16 |

## Acceptance Criteria

| AC ID | Requirement IDs | Use-Case IDs | Trigger | Observable Expected Outcome | Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | page loaded with locale `en`, and before any locale message | the Language select's Auto option shows "Auto (detects the language)", whole, not cut off, in the 240 px select | — | a test on the texts; a rendered page screenshot |
| AC-002 | REQ-001 | UC-002 | page loaded with locale `zh-CN` | the option shows "自动（识别语言）" | — | test; screenshot |
| AC-003 | REQ-001 | UC-001, UC-002 | the package's files | no "English or Chinese" / "英文或中文" remains | — | test |
| AC-004 | REQ-002 | UC-003 | the existing Voice Input suite | passes unchanged (19/19 on base with the package tests) | — | `node --test` per TESTING.md |
| AC-005 | REQ-003 | UC-004 | a 2.0.0 install's folder updated with the new package's `install` | no download; settings, provider and language unchanged | — | a test calling `install` on a 2.0.0-shaped folder with no network |
| AC-006 | REQ-003 | UC-004 | fresh-start build | `node scripts/pack.mjs voice-input --expect-version <new>` packs the four files | — | TESTING.md fresh-start build |
| AC-007 | REQ-004 | — | release | no tag, package or catalog change before the founder's word | — | delivery record |
| AC-008 | REQ-005 | UC-004 | the extensions repository after the change | no test file contains Voice Input's own version (`2.0.0`, `2.0.1`) as text; the package tests pass at 2.0.1 unchanged in their checks; `TESTING.md` holds the rule | — | `git grep` over `tests/`; test run; TESTING.md diff |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, text only. No Product design needed: the founder approved the exact wording. The only visual condition is AC-001's fit.

## Quality And Non-Functional Requirements

N/A.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (settings.json and installation.json untouched; REQ-003).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Extension contract §5 (page, locale message) | unchanged | `autobyteus-server-ts/docs/modules/extensions.md` | none |
| Catalog signing workflow | unchanged | RELEASE.md | publication needs approval |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Wording | visible text | "Auto (detects the spoken language)" fits worse in the 240 px select; "Auto (any language)" overstates (quality varies by language) | "Auto (detects the language)" / "自动（识别语言）": true, short, the wording the founder approved | Founder (via 867) | Decided |
| DEC-002 | Version | nodes need an Update | patch vs minor | 2.0.1: text only, same contract, same runtime | Solution Designer | Decided |
| DEC-003 | Guard | the label regressed once unnoticed | none vs a test on the texts | a small test that reads the page texts: cheap, catches a copy back | Solution Designer | Decided |
| DEC-004 | Publication | release | the founder's word per step | Package, then catalog, each on his explicit word; asked at delivery, not assumed | Founder | Needs user (at release time) |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs |
| --- | --- | --- |
| REQ-001 | UC-001, UC-002 | AC-001, AC-002, AC-003 |
| REQ-002 | UC-003 | AC-004 |
| REQ-003 | UC-004, UC-005 | AC-005, AC-006 |
| REQ-004 | — | AC-007 |
| REQ-005 | UC-004 | AC-008 |

## Readiness Check

- Content ready for approval: `Yes`. Approval recorded: `Yes` (within the direction; the founder's wording). Ready for design: `Yes`.
