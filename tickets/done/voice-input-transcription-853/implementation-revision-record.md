# Implementation revision record — autobyteus-853

## Revision Index

| Revision ID | Trigger | Findings | Classification | Related revisions | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, approved design and architecture review round 4 | N/A | Initial Baseline | SR-001–006; ARCH-REV-001–004; CRR, API-REV, DR N/A | Ready for Code Review · Large / High |
| IR-002 | Code Reviewer, CRR-002 failure-origin review of API-REV-001 | CR-853-01 / F-853-02, CR-853-02 / F-853-01 | Local Fix | SR-001–006; ARCH-REV-001–004; CRR-001/002; API-REV-001; DR N/A | Ready for Code Review · Large / High |
| IR-003 | Solution Designer SR-007 / DEC-014, measured ASM-003 | N/A (copy request) | Local Fix | SR-001–007; ARCH-REV-001–004; CRR-001–003; API-REV-001; DR N/A | Ready for Code Review · Large / High |

## Revision Entries

### IR-001 — Owner-chosen Voice Input providers (2026-12-16)

- **Trigger:** Solution Designer's implementation request, [design](design-spec.md) approved at `7f632f577a`, [ARCH-REV-004](design-review-report.md) Pass, UI revision 3. Triggering findings and prior authoritative result: N/A.
- **Current result:** initial implementation ready for independent code review. Task size Large, architectural risk High unchanged. This establishes the review baseline, not a release or API/E2E verdict.
- **Scope:** UC-001–015, REQ-001–020 with UC-007, 008, 011 preserved and REQ-017 assigned to delivery when 852 lands. See [handoff](implementation-handoff.md) for paths and mapping.
- **Delta:** R `f110fd8`, `4c984bb`: shared backends, guarded launcher, HTTP service, normal EOF unwind, package, docs and tests. X `13a43e8`, `d143a2f`: Voice Input 2.0.0 provider lifecycle, sharing, C-7 Update, endpoint secret controls including reply echoes, bilingual settings, tests and docs. W `835a3afe3a`: desktop-only dictation panel placement, polling, status, locales, tests and extension docs. No catalog, native clients, node contract or runtime requirements change.
- **Local checks:** IMP-01–08 passed for their listed scope. Three Python versions ×23; two Node package tests; four local archives; real guarded offline venv install, synthetic MLX speech, memory release/reload and prepared-copy upgrade; 19 extension tests, 111 focused web tests, two baseline typechecks, structural guards and a sandboxed rendered preview.
- **Remaining:** independent source review, acceptance checks including actual node Update, third-party and shared network paths, desktop and emulator, non-MLX/Windows and ASM-001–003. Build-only CI and policy/release coordination downstream. No publish, tag, catalog edit or deployment authorized.

### IR-002 — Windows startup and rejected uploads (2026-12-16)

- **Trigger and prior result:** [IR-001 source review](code-review-revision-record.md) passed CRR-001 (`8d1da83dc6`); [API-REV-001](api-e2e-revision-record.md) failed API-11 and API-03. Code Reviewer's [CRR-002](code-review-report.md), `5fbc7efbf6`, attributed both to implementation. Local Fix; no design or requirements change.
- **Current result:** ready for source re-review, Large / High confirmed. SR-001–006, ARCH-REV-001–004; CRR-001/002, API-REV-001; DR N/A.
- **R `4c984bb..b017a89` only**, `runtime/transcription_server.py` and `tests/test_transcription_server.py`. CR-853-01 / F-853-02: poll the Windows lifeline without a pending read across native imports and reload; stop before binding if EOF occurred in warm-up (REQ-003/020, UC-003/015, AC-011/019). CR-853-02 / F-853-01: discard unread in-limit request bytes before early HTTP errors; key check still precedes audio handling (REQ-004/007/011, UC-002/005/013, AC-005/007). W/X product code, contracts, guard, launcher and dependencies unchanged.
- **Evidence:** [handoff](implementation-handoff.md) IMP-09 reproduced 401 broken pipe and 404 reset on the old code. IMP-10: 25 Python tests passed on each of three interpreters. IMP-11: clean-clone tests + local packages and real MLX loopback; a valid 10 s WAV returned 200 with authorization, then 401 in 20/20 wrong-key uploads; later synthetic speech and EOF passed. No Windows claim from the Mac.
- **Next:** independent Code Reviewer, then API/E2E for API-11 (actual Windows initial load, idle reload, lifeline) and repeated API-03 key rotation, followed by remaining cases. No release actions authorized.

### IR-003 — Correct the maximum download wording (2026-12-16)

- **Trigger and prior result:** Solution Designer's [SR-007](solution-revision-record.md) / DEC-014 at `3ebd06fa68`, overriding UI revision 3 only for size copy after ASM-003. IR-002 [CRR-003](code-review-revision-record.md) passed, `851d56fe51`. New finding IDs N/A. Local Fix, text only. SR-001–007, ARCH-REV-001–004, CRR-001–003, API-REV-001; DR N/A.
- **Delta:** X `2af1da8..58bf77b` only. UC-001/003, REQ-001/003/012, C-4/C-6. English and Chinese description in `voice-input/extension.json`, Built-in hint in `ui/settings.js`, preparing message in `server/index.mjs` and Chinese rendering in `ui/settings.js` now state “up to 1.8 GB” / “最多约 1.8 GB”. No existing test or fixture asserted old wording. No code path, contract, W/R production file or published catalog change.
- **Current result:** ready for source review, Large / High unchanged. IMP-12 (19 focused and 133 fresh tests, pack and checksum, six exact strings) and IMP-13 (rendered en and zh-CN offer and progress) passed. See [handoff](implementation-handoff.md). No live release check. After review, API/E2E rechecks only these strings for this delta. Catalog release remains separate and unauthorized.
