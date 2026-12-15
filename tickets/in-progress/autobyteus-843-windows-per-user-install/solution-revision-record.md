# Solution revision record — autobyteus-843

| SR | Date | Trigger | Changed | Approval | Route |
| --- | --- | --- | --- | --- | --- |
| SR-001 | 2026-12-15 | Task autobyteus-843 "Start here": the founder wants Windows to always install for the individual user, then one beta | requirements (UC-1…4, REQ-1…7, AC-1…7, DEC-1…4); investigation P-1…P-5; design (customInstallMode, refusal over an all-users copy, folder check); Small / High | Founder's words (DEC-1…4) | `/architecture_reviewer` |
| SR-002 | 2026-12-15 | ARCH-REV-001 Fail, Design Impact AR-001 (Medium) on SR-001 at 2e25c20b04 | design only: refusal skips the elevated inner run (`UAC_IsInnerInstance`); `customInstallMode` guarded by `!ifndef BUILD_UNINSTALLER`; Walk adds the inner run and the uninstaller; AC-2/4/6 test text extended; review notes adopted (plain `Page custom`, local target, nothing after the go-back Abort, non-zero exit on silent refusal, keep the macro name); investigation P-6. Requirements unchanged; Small / High unchanged | Requirements approval unchanged (DEC-1…4); no new approval needed (evidence/design only) | `/architecture_reviewer` (re-review) |
