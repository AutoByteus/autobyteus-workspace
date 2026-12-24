# Solution revision record: autobyteus-59

| Revision | Phase | Trigger | Findings | Prior | Current | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements and design | The user's screenshot, 2026-12-24 | N/A | N/A | Approved, Ready | REQ-001 to 003 | Baseline |
| SR-002 | Design, criteria made exact | CRR-001, CR-001: Design Impact | CR-001 | Ready (SR-001) | Ready | AC-001, AC-002 | Rows instead of a measured height |

## SR-001

- Trigger: the user, "there is small UI problem we need to fix"; taken over from autobyteus-39 FU-007 and FU-009
- Intended behavior: today's box without its scrollbar, in every page. Approved by the Solution Designer within the direction, user informed
- Classification: Small, Low. Direct implementation by the handoff rules
- Waits for the user: AutoByteus release, SDK publish

## Correction, 2026-12-24: branch history rewritten before the first push

A sample text in the measurement and its pictures was replaced ("Write a message"); the pictures of the implementation take their place. Requirements, design and code are unchanged. The commits have new hashes; evidence made before names the old ones:

| Old | New | Commit |
| --- | --- | --- |
| 4e1c75733e | 6ec43b0bd6 | Requirements and design |
| 6c268cee85 | 6cbd4cec65 | The fix. Its files are the same |
| 16190fd95d | 35f3a7e05a | Implementation handoff and evidence |

## SR-002: rows instead of a measured height

- Trigger: CRR-001 (CR-001), from API-04 and DESK-02: at real screen scales and zoom steps the scrollbar is still there
- My mistake in SR-001: E4 used an emulated scale, which hides the rounding
- Decided: count the lines, set `rows`, let the browser work out the height (E7). It keeps today's heights, needs no hidden overflow, and also takes away a line too many on narrow pages (E8)
- DESK-03, narrowing with a draft: stays outside, as before this ticket. Nothing is out of reach. FU-004
- Criteria: AC-001 names scales and zoom; AC-002's heights are those at 100 %
- Intended behavior changed: No. Approval of SR-001 stands
- Classification: Small, Low, unchanged
