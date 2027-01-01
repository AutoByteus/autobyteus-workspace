# API/E2E execution — autobyteus-1028

API-REV-001 (api-e2e-revision-record.md), first round after CRR-002, Large / High reviewed.
Plan and upstream: api-e2e-coverage-investigation.md; progress: api-e2e-test-progress.md. No merge.
Mac arm64, Node 22.23.1. Evidence relative to this ticket's evidence/.

## Confidence and broader-validation decision
After repository tests (preflight API-05 and signed-out part of API-07 included;
packaging under API-02 starts the isolated tier): **Required**. No release, live users,
signing, other platforms or provider API keys needed. Narrow probes in scratch
using the packed packages and product surfaces, no injected application state.
Validate through opened desktop and capture screenshots; compare actual command
results against card, data and conversation state. See plan for reality checks.

| Dimension | Repository % | Gap / next proof | Final % | Limits |
|---|---:|---|---:|---|
| Requirements | 74 | missing full creator journeys | 97 | all AC evidenced; Windows refusal by simulation |
| Directness | 86 | real process npm/pnpm prompts | 98 | actual packed users and sockets; stand-in registry |
| Cross-boundary | 78 | real model + Electron | 98 | real tools, data and chat; no public publication |
| Environment | 85 | new bundle and signed-in settings | 96 | isolated identities, macOS only |
| Failures | 87 | repair through watch | 96 | real repairs; launch refusal injected |
| User surface | 68 | real focus, chat and layout | 97 | real focus and chat; no manual OS switch |
| Durable coverage | 96 | strong serial and suite coverage, live OS/model manual | 96 | new guard and corrected baseline; no automated live model promise |
| Mean | 82 | below 95 gate | 96.9 | equal weights, minimum 96 |

## Cases

Screenshot provenance: 2027-01-01 Darwin arm64 77c93d4be8. API-06 and API-08: isolated unsigned Electron 42.11.16. API-07: headless Chrome 159 plus released engine. Commands in same-ID text evidence.

| ID | Command / evidence scope | Result | Evidence / look for |
|---|---|---|---|
| R | IR-002 Checks Run (same IDs and commands); CRR-001 Review Scope. See plan for reuse. | Pass | IMP-01..14 .txt: 95 server, 11+125 devkit, both CLI installs, 8 packed paths, 29+25 tools, 22 web (page superseded by 7/7 IMP-12), refusal retains topic, no new pair, both typechecks PASS, runner inventory with reviewed counts (not additional passes) |
| API-01 | Fresh SDK workflow isolated, SDK/devkit and script checks, matrix, no publish | Pass | API-01-sdk.txt: npm 10 and 11 workflow; 34+145+14+136+14 tests; 8 releases locally and 5 dry runs |
| API-05 | npm noninteractive pack and install into no node, then isolated released binary | Pass | API-05-released.txt: exits 1 with correct advice both times |
| API-03 | SDK clone API-01; engine-config steps serialized, samples and devkit. Rule 9 baseline test replacement, not a template failure. | Pass after fix | API-03-engine.txt: three packages valid, 32 pass + deleted CLI failure reproduced; unchanged 29 + corrected 4/4. See plan. |
| API-04 | SDK clone API-01; scoped shell commands and Vitest subsets in evidence | Pass | API-04-boundaries.txt: 101 tools, 44 MCP (+1 gated real-user not run), 18 Nuxt, 2+85 harness, 101 server others, 6 reload, 8 setup, 28 node access, catalog OK |
| API-09 | npm test temporary handler probe in API-05 project | Pass | API-09-refusal.txt: Vitest code, 1 pass; paired with R IMP-08 UI refusal |
| API-02 | Fresh checkout except tickets/done; workflow macOS arm64 (unsigned), cycles | Pass | API-02-desktop.txt: Vite build, baseline, zip+DMG, Prisma file checks and PTY spawn. All 13 ticket warnings expected: new create and two templates with SDK + CSS imports; removed basic, as IMP-09. |
| API-06 | PTY plus Playwright CDP, real packaged desktop and live Codex, App.vue and App.tsx checked | Pass | API-06-terminal.txt, API-06-live.txt and API-06-{react,vue}-{draft,approved,kept}.png + react-card: two projects, actual focus, owner read, independent subjects and saved approval |
| API-08 | npm repeat install, menu Reload, studio watch with normal project edits and SIGINT | Pass | API-08-repair.txt + API-08-repaired.png: blocked installs diagnosed, Spring/Edited, working Summer retained on error, Winter and original body recovered after save, one card |
| API-10 | node --test tests/local-application-install.test.mjs in SDK clone with new unit | Pass | API-10-platform.txt 3/3; Windows guard + API advice, not a native Windows claim |
| API-07 | Extracted release 1.5.24-beta.3, both dev projects; SIGINT and restart, config, alternate, validate/start | Pass | API-07-standalone.txt: 2× reopens, geometry, type error/clean, config reload, Vite reason and repair, model. API-07-{react,vue}-{1340,740}.png and API-07-alternate.png |

## Acceptance-Criteria Proof

IDs are AC numbers in requirements-doc.md. R means the numbered IMP evidence and
API case IDs name the exact files in Cases. Product code identical throughout
(77c93d4be8); f2ef8b0179 is an engine-config test only, 8834397662 is Rule 14 prose.

| AC | Verdict | What to see |
|---|---|---|
| 001 | Proven | API-01: releases after all 8 create/install/test/build/validate paths; IMP-05 details. No automatic app install. |
| 002 | Proven | IMP-02 1,4–6, API-05 automation: refusal, untouched folder, defaults. |
| 003,004 | Proven | API-06: two Yes paths; draft, shorter page text, approve, distinct conversations, re-entry and delete, screenshots. Re-entry via Applications (the desktop can retain running surfaces). |
| 005 | Proven | API-07: both external projects on real engine, two independent subjects, full dev stop/start before checking body, status and both chats, then delete. |
| 006 | Proven | IMP-08 both pages: error, retained topic and retry. API-09: same backend, failing startAgent, no row. No claim of provider outage. |
| 007 | Proven | API-07 wide and narrow captures, after scrolling to bottom; paragraph right or bottom edge before chat. Also API-06 Vue wide. |
| 008 | Proven | IMP-02 5–6 and API-01: TS diagnostics, Vue expression, no package. |
| 009 | Proven | API-07: watched diagnostic + zero, config rebuild, syntax reason, corrected text through served page. |
| 010 | Proven | IMP-02 9–11, API-01: rejected builder, entry, Vite/config combinations. |
| 011,016 | Proven | API-05 build and automation; API-06 exact create PTYs and next steps, API-07/08 follow-through. Local registry substitutes for unreleased public version, isolated data and browser switches only. |
| 012 | Proven | API-07 slot-specific refusal; then README config change, Antigravity CLI, Gemini Hydrogen (Medium) in header + actual draft. |
| 013 | Proven | API-01 and IMP-06 7/9/10: ranges written and wrong range named by verify. |
| 014 | Proven | IMP-02 4, API-01 parity assertion checks each shared application file. |
| 015 | Proven | API-03 three sample validations; CRR-001 counts in IMP-13; IMP-03 test 36 / API-01 39 old starter pack and validate as before (no tsconfig). |
| 017 | Proven | API-08 Spring + Edited title after second install, unique card, same approved text. |
| 018 | Proven | API-05 absent/released; API-08 actual first and later JSON, wrong tool, TS2322; IMP-01 integration and IMP-02 7–8 cover first refusal and starting; API-10 selects Windows. Diagnostics include offending file, location or invalid tool; no false success. Not a native Windows run. |
| 019 | Proven | IMP-01: protocol, permissions, VPN and access code, rejection boundaries. API-04 28 node access tests; API-06 live socket 0600, Controlled by stable. No credential issued by install. |
| 020 | Proven | API-08 saves, syntax failure and last good opened, fix and SIGINT with reopened card. IMP-02 and API-01 flag rejection. |
| 021 | Proven | API-06 real PTY prompts and lockfiles. IMP-02 1–3 and API-01 repeat negative, cancellation and No paths. |
| 022 | Proven | API-06: unfocused renderer had 0 matching cards even after install, then CDP Page.bringToFront, 1 matching card, GetApplicationPackages + ListApplications only. Locked host so no OS switch; Playwright focus emulation disabled, no dispatched event. IMP-12/14 retained errors and recovery. |
| 023 | Proven | API-04 reload repair + IMP-01 real integration. API-08 wrong tool and corrections via explicit install, save and card menu Reload; reopened with prior body. |

## Desktop, dependencies, persistence and compatibility

API-02/06/08: git shared clone (only git objects reused; omitted historical ticket
files, no existing build outputs), pinned pnpm 10.28.2, frozen install, release workflow
steps in order, then isolated-app start --app <built-app> --data-root <test>/studio.
Only that renderer was driven. Initial locked-screen setup could not switch apps
through AppKit. Restarted before creation for an unfocused renderer and used
Playwright CDP, disabling default focus emulation. Focus changed naturally when
bringing the page forward. When both frames stayed mounted, selected the right
one by heading (initial locator saw the retained React surface). Nothing dispatched.
The public-list query seen at page load did not repeat on focus. Each card was
entered again from Applications. No claim that navigating away destroys a running
frame. API-07 fresh engine process and API-08 installed reload exercise actual readers.

Directly usable; no migration or schema change. Approved text survives all three
correction routes, both chat histories survive restart, and deletion doesn't remove
the other brief. No legacy install branch: removed URL flag rejected, released
node refuses the unknown action, old plain starter remains an ordinary project.

API-01/03/04 separate fresh SDK checkout with shared git objects. Workload split and
serialized; pinned pnpm used directly. Server prerequisites built with prepare:source,
build:full, SDK and devkit builds plus integration prerequisite check. Scripted CLIs
only for repository fixtures. The isolated live runs used codex-cli 0.180.0
(gpt-6.1-terra) with disposable CODEX_HOME and login link; alternate used agy
1.6.7 in its own throwaway HOME per TESTING.md. API-05/07 used a clone of released
1.5.24-beta.3, never the active desktop. CLI data override on every explicit
install/studio invocation, test HOME mapping for create. No real provider keys
from environment files. No tests required users to interact.

## Durable coverage and latest result

**Pass. Large / High, reviewed; request proportional test-code review.**
Broader validation required and completed. No prior failure, unresolved in-scope
finding, accepted-unverified item, blocker, or user-only criterion.

- f2ef8b0179: autobyteus-application-devkit/tests/application-config-command.test.mjs,
  replace obsolete CLI setup/assertion per Rule 9; same synthetic no-disclosure
  boundary, now checks real local write and subsequent read without selector.
- e4a739dc30: autobyteus-application-devkit/tests/local-application-install.test.mjs,
  Windows advisory. No files moved or removed. 8834397662: TESTING.md Rule 14 count.
- Same app-sdks group, no source changes. Both changed files green. Hygiene,
  licensing and check:test-catalog also passed on e4a739dc30. See API-04 for
  scratch count difference. Dist and architecture-reviewer edits not staged.

Residual: no native Windows/FU-004, Linux desktop runner, signing, notarization,
CI, public release, or all unrelated Vite 8 server/core suites. Coverage samples
in API-04 supplement IMP-13 rather than imply full sweeps. One user-kind MCP gate
not run. SIGINT for pnpm dev may print lifecycle interruption; actual process and
port stopped, restart successful. The registry stand-in cannot prove public
distribution. Live model output can vary. Delivery owns branch SDK verify, Secret
Gate and public author-address repair noted by CRR-002 before push.

Temporary raw logs held only under private scratch during execution, selected safe
output and captures here. Stopped isolated instances by ID and verified ports
released; dev and registry processes stopped. Removed private scratch including
fixtures, clones, generated apps, temporary login material and instance data.
