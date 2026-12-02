# Architecture Review Revision Record — autobyteus-623

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Medium / High), 2026-12-02 | SR-001 | N/A | Fail (Design Impact) | AR-001 |
| ARCH-REV-002 | Round 2 / SR-002, 2026-12-02 | SR-001, SR-002 | Fail | Pass | AR-001 resolved |
| ARCH-REV-003 | Round 3 / SR-003 scope change, 2026-12-02 | SR-001…SR-003 | Pass | Fail (Design Impact) | AR-002, AR-003 new |
| ARCH-REV-004 | Round 4 / SR-004, 2026-12-02 | SR-001…SR-004 | Fail | Fail (Design Impact) | AR-002 resolved; AR-003 narrowed to two requirement lines |
| ARCH-REV-005 | Round 5 / two requirement lines, 2026-12-02 | SR-001…SR-004 (round-5 update) | Fail | Pass | AR-003 resolved |
| ARCH-REV-006 | Round 6 / SR-005 after INC-4, 2026-12-02 | SR-001…SR-005 | Pass | Fail (Design Impact) | AR-004, AR-005 new |
| ARCH-REV-007 | Round 7 / SR-006, 2026-12-02 | SR-001…SR-006 | Fail | Fail (Design Impact) | AR-004 resolved; AR-005 narrowed |
| ARCH-REV-008 | Round 8 / SR-007, 2026-12-02 | SR-001…SR-007 | Fail | Pass | AR-005 resolved |

## Revision Entries

### ARCH-REV-001 — Initial review

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/design-review-report.md`
- Review round and trigger: round 1; `handoff.md`.
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-001.
- Prior authoritative decision: N/A. Current: `Fail`, Design Impact.
- Baseline established, kept as rulings unless new evidence appears:
  - DEC-001: the guard in `AppConfig.initialize()`, after the SQLite and memory paths and before the logger, keyed on "data directory outside, root inside", with the account home from `os.userInfo()`. Verified against the startup order, the migrations and the Docker user.
  - The baseline-only Electron main environment.
  - Secret-store isolation in the e2e profile, with its fallback.
  - The three-package copy of the folder rule, as a recorded deviation.

#### Prior Finding Resolution

None.

- New finding IDs: AR-001 (the class strip reaches `tests/real-release`; the Voice Input real-release opt-in would be silently skipped).
- Material classification changes: none (Medium / High).
- Recommended recipient: `/solution_designer`.
- Remaining risks:
  - no account record;
  - the sibling `.autobyteus-test`;
  - the account-home app paths in `main.ts`;
  - `appendSwitch` timing;
  - hand-run package roots (FU-623-01).

### ARCH-REV-002 — Round 2: AR-001 resolved; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/design-review-report.md`
- Review round and trigger: round 2; Solution Designer message (SR-002).
- Prior authoritative decision: Fail. Current: Pass.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-002; design-spec DS-2; REQ-001; AC-001 | `TEST_KNOBS` keeps `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`, the catalog overrides and `AUTOBYTEUS_LIVE_STRICT`; the folder list is explicit; AC-001 covers `tests/real-release`; my own audit of the covered folders and test-support found no other caller input |

- New finding IDs: none.
- Recommended recipient: `/implementation_engineer`; `/solution_designer` informational.

### ARCH-REV-003 — Round 3: SR-003 (data folder as the single source)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/design-review-report.md`
- Review round and trigger: round 3; the founder's scope change (DEC-008), now Large / High.
- Prior authoritative decision: Pass (ARCH-REV-002). Current: Fail.
- What changed in the review result:
  - DEC-008 accepted. The explicit Prisma binding was verified in the server runtime, the standalone host, the writable vault target and the migrate child; `repository_prisma` falls back to the environment only when unbound.
  - Docker data is Directly Usable.
  - New findings:
    - AR-002: the settings contract and launcher inventory miss `pnpm dev`. It uses `db/development.db` and sets the retired inputs, so DEC-009's evidence is wrong. They also miss the release gate `verify-packaged-server-startup.mjs` and the other `DB_TYPE` writers and docs.
    - AR-003: the body still describes the dropped guard.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Resolved | Still resolved | SR-002 | Unchanged by SR-003 (REQ-001 stands) |

- Recommended recipient: `/solution_designer`.

### ARCH-REV-004 — Round 4: SR-004

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/design-review-report.md`
- Review round and trigger: round 4; SR-004.
- Prior authoritative decision: Fail. Current: Fail (AR-003, two lines).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-002 | Open | Resolved | SR-004; design-spec Data Contract and Validation; REQ-012; DEC-009 | Every writer named in round 3 is in the contract and the scope; `APP_ENV` names `development.db`; the temp workspace stays a setting, with a stated reason |
| AR-003 | Open | Partly resolved; still open | SR-004 | The design body has no guard text; QR-001 and ASM-001 are rewritten. Still stale: requirements SCN-002 (`:106`, "Refused when a root is in the live folder") and DEC-006 (`:148`, "The server must still start") |

- Recommended recipient: `/solution_designer`.
- Note for implementation: the dev launcher keeps deleting inherited values of the names it owned, especially `AUTOBYTEUS_TEMP_WORKSPACE_DIR`.

### ARCH-REV-005 — Round 5: Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/design-review-report.md`
- Prior authoritative decision: Fail. Current: Pass.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-003 | Open (two lines) | Resolved | solution-revision-record round-5 update | SCN-002 (`:106`) states REQ-002's outcome; DEC-006 (`:148`) is scoped to the helper and the e2e profile; BEH-002 is restored; every row is present once |

- Recommended recipient: `/implementation_engineer`; `/solution_designer` informational.

### ARCH-REV-006 — Round 6: SR-005 (launcher ownership after INC-4)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/design-review-report.md`
- Prior authoritative decision: Pass (ARCH-REV-005). Current: Fail.
- Accepted:
  - REQ-013 (fake docker that cannot reach the daemon) and the TESTING.md rule;
  - REQ-014's direction (state identity label, one ownership function, global name counting, refusals);
  - DEC-011, DEC-012, DEC-013.
- New findings:
  - AR-004: identity names and the label-only ownership break existing nodes of the documented `AUTOBYTEUS_DOCKER_STATE_DIR` override. Their volumes are renamed on the next upgrade, and their own containers are refused.
  - AR-005: `default` is decided from `HOME`, so a scratch-HOME launcher run claims the founder's unlabelled nodes. The Windows default root is not named.

#### Prior Finding Resolution

None open from earlier rounds (AR-001…AR-003 resolved).

- Recommended recipient: `/solution_designer`.

### ARCH-REV-007 — Round 7: SR-006

- Prior: Fail. Current: Fail (AR-005 narrowed).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-004 | Open | Resolved | SR-006; design-spec `:218-227`; REQ-014; AC-012(d) | Ownership includes node files; `VOLUME_PREFIX` is recorded or derived as today; identity names only for new nodes; refusals use the same rule |
| AR-005 | Open | Partly resolved; still open | SR-006; design-spec `:211`, `:235` | The OS-record direction and the Windows API are accepted. Still open: `~$(id -un)` does not expand in bash (checked: it prints `~normy`); AC-012(c) "from the real default folder" would make the tests use the founder's real `~/.autobyteus/docker-server` |

- Recommended recipient: `/solution_designer`.

### ARCH-REV-008 — Round 8: Pass

- Prior: Fail. Current: Pass.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-005 | Open (narrowed) | Resolved | SR-007; design-spec `:211-215`, `:241-243`; AC-012(c) | `account_home()` uses dscl/getent with a quoted name (checked: the real home with a scratch HOME, empty stdout for an unknown user); a fake `id` falls back to the scratch HOME for case (c); no test touches the real launcher state |

- Recommended recipient: `/implementation_engineer`; `/solution_designer` informational.
