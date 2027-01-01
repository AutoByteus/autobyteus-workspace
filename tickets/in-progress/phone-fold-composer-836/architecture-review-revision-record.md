# Architecture Review Revision Record — phone-fold-composer-836 (autobyteus-836)

The latest `design-review-report.md` is authoritative. This record keeps the baseline and, later, one entry per review round.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (SR-003) | SR-001…SR-003 | N/A | Fail (Design Impact) | 9.7; category 1 at 8 | AR-001 (Medium), AR-002 (Low), AR-003 (Low) |
| ARCH-REV-002 | Round 2 / SR-004 answers ARCH-REV-001 | SR-004 | Fail | Pass | 9.95; category 7 at 9.5 | AR-001, AR-002 resolved; AR-003 narrowed (Low) |

## Revision Entries

### ARCH-REV-001 — Phone composer fold: baseline review

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836/tickets/in-progress/phone-fold-composer-836/design-review-report.md`
- Review round and trigger: round 1. Solution Designer `handoff-architecture-review.md` (Medium/High)
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md` SR-003; none prior
- Relevant solution revision IDs: SR-001, SR-002, SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What was established:
  - The fold design is sound: one owner instance, `resolveRunStopAction` and `hasUnsentInput` as the single rules, and no module state.
  - The module graph, built with an import parser over 1,465 files at `b8485fcf1b`, shows no cycle in the area and no planned edge closing one.
  - The static viewport's passing-through screens are missing (AR-001).

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Medium, category 1): keyboard-taking `/mobile` screens passing through `resizes-content` are not listed, decided or walked. That includes the node desktop's Control keyboard (picture refits, P-001) and the clipboard's existing `visualViewport` handling. The fallbacks are not listed, and the Reuse Check row is false.
  - AR-002 (Low, category 6): the "or" edge to `mobileRuntime`, and the unlisted localization and icon edges.
  - AR-003 (Low, category 7): `controls` and `field` are undefined; `useComposerTarget` is called an "injection".
- Material classification changes: none (Medium/High)
- Score change and the resolved or new findings behind it: baseline 9.7/10; category 1 at 8 (AR-001), categories 6 and 7 at 9.5 (AR-002, AR-003).
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: U-002 until step 7; iOS ignores `interactive-widget`; the founder's real-iPhone check.

### ARCH-REV-002 — Round 2: keyboard screens listed and decided; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836/tickets/in-progress/phone-fold-composer-836/design-review-report.md`
- Review round and trigger: round 2; Solution Designer SR-004 (UC-011…016, DEC-006, fallbacks F-1…F-3; FU-002)
- Triggering role, report path, and finding IDs: Solution Designer; AR-001…AR-003
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Fail (ARCH-REV-001, 9.7)
- Current authoritative decision: Pass
- What changed:
  - The resolutions were verified against the code. DEC-006: `usePictureZoom.ts:31-32,86` keeps Control fitted, and `useVncSession.ts:65` `scaleViewport = true`.
  - The keyboard-screen inventory was re-searched.
  - The module graph is carried from ARCH-REV-001 (base unchanged, `b8485fcf1b`); the new package edges add no cycle.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-004; UC-011…016; DEC-006; walk 7b; F-1…F-3; Reuse Check | Each keyboard-taking `/mobile` screen is listed with its outcome; the node-desktop refit is decided and confirmed in code; the walk covers Chrome and the Android app with a tap-point check; the fallbacks are listed; the clipboard handler is named and kept |
| AR-002 | Open (Low) | Resolved | Dependency Rules `:326-333` | `phoneRuntime` passed in; the fold → `mobileRuntime` edge forbidden; the localization, iconify and vue edges listed |
| AR-003 | Open (Low) | Narrowed, still open (Low) | Interfaces `:345-346`, Collaborators `:339`, Task Design Health deviation | `controls` and `field` are defined and the deviation is recorded; one stale duplicate row remains at `:347` ("Composer target (injected)") |

- New or remaining finding IDs: AR-003 (Low, category 7), named in the handoff to implementation.
- Material classification changes: none (Medium/High)
- Score change and the resolved or new findings behind it:
  - 9.7 → 9.95. Category 1: 8 → 10 (AR-001). Category 6: 9.5 → 10 (AR-002). Category 7 stays 9.5 (AR-003 narrowed).
- Recommended recipient: implementation engineer; informational notice to the Solution Designer
- Remaining risks or uncertainty: U-002 until step 7; iOS ignores `interactive-widget`; the founder's real-iPhone check (DEC-005)
