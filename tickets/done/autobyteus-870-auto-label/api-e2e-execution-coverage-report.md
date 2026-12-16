# API/E2E execution coverage report — autobyteus-870

## Round and classification

Round 1, IR-001 direct handoff; [plan](api-e2e-coverage-investigation.md), [progress](api-e2e-test-progress.md), [history](api-e2e-revision-record.md) API-REV-001. No prior round or base merge. Small / Low → Delivery. Proportional test-code review: Not Required — direct low-risk route.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-870-auto-label/tickets/in-progress/autobyteus-870-auto-label/evidence

## Tested builds and environments

E = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-870-auto-label-extensions, aa98cc62bff1e9c0f09954570a5bbe3225cd1855. W = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-870-auto-label at 50a0b7b06d (bridge only). Reused environments and original commands in [implementation handoff](implementation-handoff.md) Checks Run and file headers.

## Cases

| ID | UC / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | 001–005 / 001–005,008 | Node and loopback | Reused IMP-09 | E | Pass | IMP-09-final-focused.log | 21/21, #4 copy, #5 refusal, #8 multipart, #17 saved files/no requests, #18 recovery | Same HEAD. IMP-01-old-label.log shows old English fails the new guard at 3eddab2. |
| API-02 | 003–005 / 004–006,008 | Fresh start | Reused IMP-10 | E | Pass | IMP-10-final-npm-excerpt.log, IMP-10-final-package.log | 135 passed, zero skips; four files; “Extracted package matches voice-input/ byte for byte” | Same HEAD. Node 22 macOS, not Linux CI. |
| API-03 | 001–004 / 003,006–008 | Source scope | Reused IMP-08/14, git tag -l voice-input-v2.0.1 (empty locally) | E | Pass | IMP-08-version-rule.log, IMP-14-scope.log | “Setup and layers ends in approved rule”; “No tag at HEAD, no catalog or server diff”; no old copy/version | Only index.html changed after IMP-08; IMP-14 at HEAD. No remote or release action. |
| API-04 | 004 / 008 | Release independence | E git archive HEAD to temp; change only extension.json patch to next; diff -qr tests against E before/after node --test --test-concurrency=1 tests/pack-and-catalog.test.mjs | Darwin arm64 Node 22.23.1 clean HOME/TMPDIR | Pass | API-04-next-patch.log | 2.0.1 → 2.0.2 fixture, 3/3, “Tests identical before and after.” | No repository version change. |
| API-05 | 001–003 / 001,002,004 | Packaged renderer | Reused IMP-12/13; inspected both engines, both locales, both selects vs widened English reference | E | Pass | IMP-12-webkit.log, IMP-13-chromium.log; IMP-{12,13}-{en,zh-CN,reference,en-other,zh-CN-other}.png | 240px; final parenthesis fully visible, both provider labels clear of arrows; saved feedback and tab focus | Same HEAD. Scripted Ready parent; not a host window. |
| API-06 | 001–004 / 001–006 | Browser → part → wire | From W: verify E archive hash, extract to temp. Configure endpoint and zh via 3eddab2 server, stop. Call packed install/start, wait for ready-server. Load /en then /zh-CN fixture in one 320×800 Chrome page using W connectExtensionPage and sandboxed packed frame. For each select en → zh → auto, assert localized Saved, file and getSettings, transcribe synthesized mono PCM16 16kHz WAV to loopback, parse FormData, stop/start and read back. Refuse de. | macOS arm64 Node 22.23.1 clean HOME/TMPDIR, Chrome 159.0.8154.107 | Pass | API-06-bridge.log, API-06-en.png, API-06-zh-CN.png | “6/6 saves and multipart requests verified”, explicit en/zh vs language=<absent>, both 240px and Saved/已保存 | Narrow fixture on busy host; bridge TS types stripped by Node (experimental warning); dispatch replaces store/host transport. Server module byte-identical to base. |

## Confidence scorecard

| Category | Repository incl. reused checks | Final | Evidence, gap and gain |
| --- | --- | --- | --- |
| Requirements and AC | 95% | 100% | API-06 closes explicit en through to multipart; current AC-007 is a hold, not a future release. |
| Changed boundary | 95% | 100% | Actual package in both engines; API-06 joins UI, production bridge and actions. |
| Cross-boundary realism | 90% | 95% | Previously separate UI and part now joined through actual save → file → request. Host dispatch and recognition simulated. |
| Environment/identity | 95% | 95% | Real Node 22 and renderer engines, controlled data; not a full app. |
| Edges/lifecycle | 95% | 95% | Refusal, failed overlay/retry, configured update, restart readback added; not host rollback. |
| User surface | 95% | 95% | Both engines, widths and locales; added real endpoint status; other OS font variations not measured. |
| Durable regressions | 95% | 95% | Failure against old label, no-request test, moved-version proof. Native glyph checks remain visual. |

Post-repository: 660/7 = 94.3% (unweighted mean).

## Broader validation decision

Required — browser and part lifecycle, API-06. Bridge to packed actions and inspect form fields after real select saves, including en, under an actual configured endpoint, not only scripted responses. See investigation for fixture plan. No Electron-only code or runtime/model change.

## Acceptance-criteria proof

| AC | Critical | Cases | Result | Observation |
| --- | --- | --- | --- | --- |
| 001 | Yes | API-01,05,06 | Proven | Exact English fallback and pre-message value, rendered English whole including “)” at 240px. Other server and Built-in clear both engines’ arrows. |
| 002 | Yes | API-01,05,06 | Proven | 自动（识别语言） with both provider choices clear; zh-CN save confirmed. |
| 003 | Yes | API-01,03 | Proven | Neither old phrase left in package. |
| 004 | Yes | API-01,02,05,06 | Proven | Original cases retained, package expectations derived; direct saves and POST bodies in both locales. |
| 005 | Yes | API-01,06 | Proven | Built-in saved settings and installation unchanged, request listener empty; additional previous endpoint install unchanged and reopened with zh. |
| 006 | Yes | API-02,06 | Proven | Clean 2.0.1 four-file pack; same SHA-256 exercised. |
| 007 | Yes | API-03 | Proven | Through this stage only: no tag, catalog edit, push or publication by this work. Local test pack only. Delivery must keep the hold and document explicit approval separately for package then catalog. |
| 008 | Yes | API-01–04 | Proven | No literal/escaped Voice Input version in E tests, exact rule, all assertions preserved, pack/catalog suite also passes unchanged on a next-patch fixture. |

## Desktop, persistence and compatibility

Web-equivalent proof only (API-05/06). No app lifecycle, IPC, desktop window, installed client, actual Safari, signed catalog/node installation, live model or sharing validation claimed; no interactions with running user app. No deviation from plan. Not Affected: install-only historical overlay with interrupted retry (API-01), ordinary configured folders retained (API-01/06). No migration needed or introduced. No dual runtime paths, version fallback, compatibility-only scope or tests.

## Durable coverage

No API/E2E additions, updates or removals. IR-001 cumulative E paths: tests/voice-input.test.mjs (added copy and update regressions) and tests/pack-and-catalog.test.mjs (updated version references), API-01/02/04. No removals or review attachments required. External historical probe limitation: [FU-002](follow-ups.md); no stale assertion found in E.

## Emulation and cleanup

| Dependency or resource | Method and limitation | Disposition |
| --- | --- | --- |
| IMP fixtures | Scripted workers and Ready parent; no inference or desktop guarantee | Reused evidence, implementation cleaned; E/dist local archive retained for delivery. |
| API-04 scratch | git archive, manifest-only patch fixture, test keys generated by existing suite | TemporaryDirectory removed including nested test artifacts. |
| API-06 | Single Chrome, real bridge JS, direct action callback instead of host REST/auth, ephemeral loopback /v1/models and /v1/audio/transcriptions answer metadata and synthetic result. Tests the language field, not detection quality. | Owned browser closed, both parts stopped, listener closed, temporary script, data, home, extraction and WAV removed. Only log and screenshots retained. |

## Latest authoritative result

**Pass — 96.4%** final (675/7, arithmetic mean); every critical criterion directly proven for this stage. Target ≥95%, minimum category 95%. No unresolved failures, user-only checks, risk exceptions, evidence decisions or blocked scope. Residual risk limited to platform rendering variation and unchanged host/real inference paths not exercised. Next: Delivery Engineer, direct route. No release authorization.
