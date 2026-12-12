# Implementation Revision Record — autobyteus-810

The current code and [implementation-handoff.md](implementation-handoff.md) are the authority. This record locates each
implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, [design-review-report.md](design-review-report.md) ARCH-REV-002 (Pass), round 1; Solution Designer SR-006 | N/A | `Initial Baseline` | SR-006, ARCH-REV-002 | Implemented steps 0–8 of the design's Change Sequence; ready for code review |
| IR-004 | Code reviewer, [code-review-report.md](code-review-report.md) CRR-006 (failure-origin review of API-REV-003 / API-10: Fail) | CR-003 | `Local Fix` | CRR-006, API-REV-003 | Fixed in `df3d9a19ff`; ready for code review |
| IR-003 | Architecture reviewer, ARCH-REV-004 (Pass on SR-008, design D-10), round 4 | FU-006 | `Design Impact` (test-only addition at the requester's request, SR-008) | SR-008, ARCH-REV-004 | Done in `e0dd1a4823`; ready for code review |
| IR-002 | Code reviewer, [code-review-report.md](code-review-report.md) CRR-001 (Fail); architecture reviewer ARCH-REV-003 (Pass on SR-007), round 3 | CR-001, CR-002 | `Design Impact` (CR-001, answered by SR-007) / `Local Fix` (CR-002) | SR-007, ARCH-REV-003, CRR-001 | Both fixed in `1fe7795f0f`; ready for code review |

## Revision Entries

### IR-001 — Applications in TypeScript, steps 0–8

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md` ARCH-REV-002 (Pass on
  design SR-005 / requirements SR-003), round 1; then the Solution Designer's SR-006 (releases in scope; design step 9
  is delivery's, steps 0–8 unchanged).
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: steps 0–8 implemented on `codex/autobyteus-810-applications-typescript` (base
  `a8d348cd22`), ten development commits `7042a9ea91..df06fa4152`; implementation-scoped checks pass (Checks Run in the
  handoff).
- Related solution revision IDs: SR-006 (requirements and design)
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: initial implementation handoff.
- Approved behavior or requirement IDs affected: UC-001..UC-010 (UC-007 preserved), REQ-001..REQ-013, AC-001..AC-011.
  UC-011 / REQ-014 / AC-012 are delivery's (step 9); verify-packed, which AC-012 reuses with `--registry`, is in this round.
- Implementation delta: see the handoff's Behavior Trace and Key Files. Three implementation decisions the design did
  not spell out, each in the handoff's Important Assumptions: `defineApplication` returns queries and commands typed
  `(input, context) => result` (`DefinedApplication<D>`), the starter pins `vitest ~4.0.18` (npm 10 cannot install
  vitest 4.1), and verify-packed installs the newer pnpm lines with npm instead of corepack (corepack cannot start pnpm 12).
- Changed files or areas: contracts, backend SDK, frontend SDK, devkit (commands, type check, release, config, builders,
  starter), server worker stack reports, the three example apps, verify-packed, the guide and the package READMEs.
- Local validation and result: Pass. The fresh-clone proof (IMP-01) and IMP-02..IMP-12 in the handoff; IMP-08 (`test:engine-config`) is blocked by this machine's runtime sign-in.
- Next recipient or routing: code review (Large / High).
- Remaining limitations or risks: autobyteus-789 has not merged into `personal`; this round was built on `a8d348cd22`
  by the founder's decision and is rebased when 789 merges (handoff, Step 0 and the rebase plan). Handoff Known Risks.

### IR-002 — Settings values `| null`; `dev` refreshes the declarations on every change

- Triggering role, report path, and round: code reviewer, `code-review-report.md` CRR-001 (Fail); CR-001 answered by
  the Solution Designer's SR-007, passed by the architecture reviewer, `design-review-report.md` ARCH-REV-003 (round 3).
- Triggering finding IDs: CR-001 (Medium, Design Impact), CR-002 (High, Local Fix).
- Classification: `Design Impact` (CR-001) and `Local Fix` (CR-002), one rework round.
- Prior authoritative result: IR-001, code review Fail.
- Current authoritative result: both findings fixed (commit `1fe7795f0f`); checks IMP-13..IMP-15 pass.
- Related solution revision IDs: SR-007 (design), SR-006 (requirements)
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: code review findings.
- Approved behavior or requirement IDs affected: UC-008 / REQ-011 / AC-009 (CR-001); UC-003 / REQ-005 with UC-008 (CR-002).
- Implementation delta:
  - CR-001: `ApplicationDeclaredConfigurationValues` gives `DeclaredFieldValue<F> | null` for every non-secret field
    (the `default → never` branch removed) and its comment says why; backend SDK README; declared type test
    (`number` and `multiChoice` with a default are `| null`; `?? []` use); guide (null check in the example, the
    `read()` note, the TypeScript section). Host unchanged.
  - CR-002: `standalone-development-session.ts` and `studio-development-session.ts` call `writeApplicationDeclarations`
    on every watched change while the type-check watch runs (the `application.json` basename check removed). AC-003
    test: declarations removed, a page saved, declarations back.
- Changed files or areas: `autobyteus-application-sdk-contracts/src/application-declared-types.ts`,
  `autobyteus-application-backend-sdk/{README.md,tests/declared-definition.type-test.ts}`,
  `docs/custom-application-development.md`, `autobyteus-application-devkit/src/development/{standalone,studio}-development-session.ts`,
  `autobyteus-application-devkit/tests/autobyteus-cli-engine.test.mjs`.
- Local validation and result: Pass. IMP-13 (contracts, backend SDK, apps, server typecheck), IMP-14 (devkit 116/116),
  IMP-15 (both guards fail on the old code).
- Next recipient or routing: code review.
- Remaining limitations or risks: unchanged from IR-001 (the 789 rebase; IMP-08 blocked by the machine's sign-in).

### IR-003 — The engine-config terminal test driver: an empty `send` only waits (D-10)

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md` ARCH-REV-004 (Pass on
  SR-008), round 4; the Solution Designer's SR-008 (REQ-015, AC-013, DEC-011) at the requester's request.
- Triggering finding IDs: FU-006 (A-20).
- Classification: test-only design addition (D-10); on its own Small / Low, the package stays Large / High.
- Prior authoritative result: IR-002, code review Pass (CRR-002); API/E2E Pass (API-REV-001).
- Current authoritative result: D-10 implemented (commit `e0dd1a4823`); AC-013 met on macOS arm64.
- Related solution revision IDs: SR-008
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: CRR-002, CRR-003
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: the design's D-10.
- Approved behavior or requirement IDs affected: REQ-015, AC-013 (test-only).
- Implementation delta: `PTY_DRIVER` writes `bytes.fromhex(hex)` or `send` only when the step has `hex` or a non-empty
  `send` (a comment gives the reason: a pty write after the child exited raises EIO on macOS); the `runInTerminal`
  doc comment says an empty `send` only waits and any other write after the exit still fails the run. No case's steps
  or expectations changed; no blanket `except OSError`.
- Changed files or areas: `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` only.
- Local validation and result: Pass. IMP-16 (`test:engine-config` 33/33 with the scripted `agy`), IMP-17 (the case
  alone 3 of 3), IMP-18 (the old write fails with `OSError: [Errno 5] Input/output error`).
- Next recipient or routing: code review.
- Remaining limitations or risks: Linux not run (none available). The 789 rebase is still owed.

### IR-004 — The licensing check exempts the devkit's starter-0.2.0 fixture (CR-003)

- Triggering role, report path, and round: code reviewer, `code-review-report.md` CRR-006, the failure-origin review of
  API/E2E `API-REV-003` (API-10, the release workflows' pre-build checks).
- Triggering finding IDs: CR-003.
- Classification: `Local Fix` (an implementation defect of this ticket: d14dccaa02 added the fixture).
- Prior authoritative result: IR-003, code review Pass (CRR-004); API/E2E API-REV-003 Fail (API-10).
- Current authoritative result: fixed (commit `df3d9a19ff`); IMP-19 and IMP-20 pass.
- Related solution revision IDs: SR-008
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: CRR-006
- Related API/E2E revision IDs: API-REV-003
- Related delivery revision IDs: DR-001 (blocked at this check)
- Why this implementation revision is recorded: code review finding.
- Approved behavior or requirement IDs affected: REQ-014 / UC-011 (the release's pre-build check); AC-008 (fixture unchanged).
- Implementation delta: `MANIFEST_EXCLUDES` gains exactly `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/`
  under the developer-owned-manifests comment (option (b) of CR-003); `scripts/tests/test_check_licensing.py` gains
  `test_devkit_starter_0_2_0_fixture_manifest_is_ignored` and `test_other_devkit_fixture_manifest_is_checked`.
- Changed files or areas: `scripts/check_licensing.py`, `scripts/tests/test_check_licensing.py`.
- Local validation and result: Pass. IMP-19 (licensing and hygiene exit 0; licensing tests 14/14), IMP-20 (guard
  fails without the entry; devkit 116/116 with AC-008).
- Next recipient or routing: code review (targeted), then API/E2E (API-10 on a fresh clone).
- Remaining limitations or risks: unchanged (the 789 rebase).

