# Code review — post-personal merge, CRR-041

- Outcome: **Pass**, bounded semantic source review, not API/E2E or delivery acceptance.
- Size / risk: Large / High, unchanged. Trigger IR-010; merge `5b4e3d5c56`, incoming `918f75425c`, follow-up `2ef65ec167`; prior slice reviews through CRR-040 carry forward. Scope is the explicit merge resolutions, follow-up, and integration with incoming restore and peer-run changes, not a fresh review of every upstream commit. Incoming changes span shared schemas; full merge validation remains with API/E2E.
- Basis: requirements and design for pairing and peer-run access, and source review records; `merge-semantic-check.md` records implementation checks. No change to intended Private Network behavior.
- GraphQL: regenerated output contains both new PersonProfile and Private Network/pairing shapes; the removed test-only restore and old peer-member projection are absent. Implementation reports `codegen:check` passed and zero production type errors. No manual resolution of generated content is needed.
- Demo conflict: kept incoming `SetPersonAvatar`, omitted removed `SetRemoteCollaborationEnabled`; existing demo `GetPersonProfile` handler remains. Follow-up classifies eight private-network operations under desktop-only peer settings; checked the overview/found/pair/visibility operations' store entry points. Web full suite including inventory reportedly passed. Font conversion is mathematically equivalent at a 16px root; unlike px it respects changed root font size.
- Restore integration: incoming change removes test-only GraphQL restore, keeps service restore for in-process suites, and restores from a user's own-stream message in separate-process suites. Peer conversation tests now use the `/ws/peer-run` snapshot, matching `services/peerRuns/peerRunStreams.ts`; source comparison shows no incoming modifications to private-network or remote-collaboration implementation. The changed two-server cases retain stored conversation, one-message and peer-down assertions. No matching removed GraphQL operation found in web source. Implementation reports 61/61 remote delegation and other selected restore paths passing.
- Candidate gate: no supported, evidenced in-scope defect identified. No new scenarios or mechanisms inferred from tests alone; no findings or score deductions for this bounded review. Prior reviewed source scorecards remain applicable to their respective slices.
- Checks: read merge re-resolution and follow-up, compared incoming source and affected test paths, checked production peer-run entry and generated symbols, and ran `git diff --check` on the resolution/follow-up. Did not rerun checks already recorded. Implementation's full server unit run is **not a pass** (two file-event timeouts; isolated rerun passes), Electron has three known failures (FU-661-08), and gated live-provider/timing coverage was skipped. Logs are temporary; API/E2E must assess reproducibility, durable evidence, remaining gates and merge validation independently. Phase C on founder devices remains outstanding and no release is authorized by this review.
- Next: API/E2E semantic review and validation; implementation notified informationally.

## Merge 3 — origin/personal aa6427ed70 (v1.5.15-beta.6) into 65d81f2890 (CRR-048)

- Merge **481e728729** (local); docs b2b840a17e. IR-015. Bounded semantic check. Large / High.
- **No hand resolution:** `git show --remerge-diff 481e728729` is empty, so the result equals git's automatic merge.
- **Files changed on both sides** (merge base b835c56f5c): `TESTING.md`, `remote-delegation-two-server`, `peer-runtime-switch-two-server`, `collaboration-contract-stories`, `mobile-shell-probe.mjs`. All are tests or the testing guide. At the merge:
  - grant pairing is kept: `pairNodes({granter, asker})` / `createPairingGrant` appear 10, 2 and 2 times in the three server suites, and once in the mobile probe;
  - no removed API (`createPeerInvite`, `acceptPeerInvite`, `setRemoteCollaborationEnabled`, `SetUsageLimitSwitch*`) is back;
  - 661's TESTING.md lines (the Docker launcher rows, grant pairing in the e2e rule, rule 11 for the Windows runner) are all present, beside 685's additions.
- **Incoming production source** (19 files): the Codex app-server client and manager (generations, process groups), the Codex thread manager, the Org run service, runtime strategies, `agentOrgContextsStore`, the web version bump to 1.5.15-beta.6, and docs. `git diff` shows no reference to peer, remote-collaboration, pairing, private-network or node-access code. There is no semantic interaction with 661: no shared interface, no composition change. The typecheck baseline moved only for a Claude backend test (41 → 39).
- **Implementation's checks** (`env -i`):
  - typechecks at baseline (server 0 production errors), `codegen:check` current, server build passes;
  - remote delegation 61/61, peer runtime switch 2/2, contract stories 3/3, PN 7 + 1 gated, one-click pairing 1/1;
  - mobile shell: the full run had 7 failures (5 `ffmpeg` missing from the allowlist PATH, 2 timing failures in the 55-minute run). The 7 reran 7/7. That is recorded as a rerun, not a clean full run. The probe's only 661 line, the pairing, is unchanged by the merge.
- **Result: Pass.** API/E2E rerun: **not needed**. The merge is an exact union, and the suites the shared files touch were run on the merge.

## Merge 4 — delivery's base refresh: origin/personal fb362a7e57 into 92a48d602e (CRR-049)

- Merge **532a917b52** (local); docs 3e8e1f30ba (IR-016). Request: `delivery-base-refresh-request.md`. The Solution Designer confirmed: keep 661's form, 36/56 rem and UI-001; carry NP-C2's coverage into an MN case. Large / High.
- `git show --remerge-diff 532a917b52`: exactly the three conflicted files were resolved by hand. Everything else is git's automatic merge.

| Resolution | Result | Evidence |
| --- | --- | --- |
| `AddNodePanel.vue` | Pass | 661's form is kept: access code, `NodeJoinFirstNotice`, `useAddWithAccessCode`, no switch. 685's `data-testid="add-node-grid"` is on the grid. 685's `.anp-form` container, the 48 rem grid, `NodeCollaborationSwitch` and `draft.collaborate` are gone (0 `git grep` hits). One `<style scoped>` block; the container is still `.nodes-card`. Layout: one column; from 36 rem two columns with the address spanning both (`.anp-address`), so name and code share the next line and Add node goes beneath; from 56 rem `2fr 1fr 1.4fr auto`, one line. The thresholds and UI-001 are unchanged. The only layout change is the address getting the width its example address needs, which MN-C2 found clipped in 22 of 270 measurements. That is a fix inside the confirmed design, not a design change. |
| `remote-nodes-page-probe.mjs` | Pass (test code) | Ours is kept, with no old `NP-*` cases. The new **MN-C2** finds the grid by `add-node-grid` (not 685's `form.firstElementChild`, which is the `<h4>` here). It walks up to the nearest `inline-size` container and measures its content width, as CSS container queries do. It asserts per width: container = `node-list-card`, columns 1 / 2 / 4 at 36 and 56 rem, no clipped child, no overflow of the button or band, no sideways scroll, and each placeholder fully shown (one column records the input at full width, as 685 did). It runs 800–2560 px in 40 px steps × 3 sizes × en / zh-CN = 270. Red before the layout fix (22), green after (270/270). |
| `docs/settings.md` | Pass | 661's "Add a node" text, with the band's card-width layout in the new thresholds. 685's old "Add" bullet (the capsule, `.anp-form`, 48 rem) is gone. |
| Auto-merged on both sides | Pass | `message-sender-built-server` and `mobile-shell-probe` keep grant pairing, with no removed API. `generated/graphql.ts` was regenerated with no change, and `codegen:check` is current. No 675 usage-limit name or removed pairing API in production source. |
| Incoming production code near 661 | Pass by reading; runtime proof is API/E2E's | 685 D2 owner labels (`peerOwnerNode` / `peerRunNode`) read 677's marks and the peer record's `name`, which 661's `PeerStore` keeps. 685 Round C's Team open is client-side. 688's `inter_agent_delivery`. The server/electron delta from 661's side is 4 files, 27 lines (event-monitor projection types, not 661). Implementation's semantic table agrees. |

### Candidate gate

| ID | Observation | Disposition | Scope |
| --- | --- | --- | --- |
| CR-PC-03 | **Unused message keys**, en and zh-CN. 661's Manage Nodes rewrite (T-6/T-7) removed the UI that used them but left the keys. All were used on origin/personal or did not exist there; at the merged head nothing reads them, including through dynamic builders, which I checked. Merge 4 did not cause this: the keys were already unused at 92a48d602e. `nodesPage.ts` (18): `collab.title`, `collab.description`, `rules.title`, `rules.lead`, `rules.runtime`, `rules.workspace`, `rules.login`, `rules.refused`, `list.description`, `list.empty`, `row.agentsHint`, `row.agentsLabel`, `add.collaborate`, `add.collaborateHint`, `access.needsConnectingText`, `access.codeLabel`, `access.codePlaceholder`, `access.disconnect`. 661's own `privateNetworkNodes.ts` (4): `nodes.sections.controlSample`, `nodes.dockerGuide.simulate`, `nodes.dockerGuide.printedHead`, `nodes.dockerGuide.printedTail`. | **Promote** (Principle 7: dead code in files this ticket edits; DESIGN.md rule 7 scope) | This ticket, **Local Fix** (implementation): remove the 22 keys from en and zh-CN; any catalog parity or audit test keeps passing. |

- **Earlier review gap (mine):** CRR-045's dead-code audit covered TypeScript exports, methods, store members and compiler checks, but not the message catalogs. These keys were already unused then.

### Result (CRR-049)

- The merge resolution itself: **Pass**. AddNodePanel, MN-C2 and settings.md are correct and keep both sides' proven behavior.
- **Fail — Local Fix (CR-PC-03)** → `/implementation_engineer`: remove the 22 unused keys (en and zh-CN).
- Then a targeted review, then API/E2E's rerun on the merged head as delivery asked:
  - the add form in the real page;
  - two-server message-sender and the RC-35 family;
  - MSP-685-2/3 and MSP-688-1;
  - `test:conversation-order`.

### Targeted review of CR-PC-03 (CRR-050)

- Commit **143bb50790**, deletion only: 44 lines (22 keys × en / zh-CN) in `nodesPage.ts` and `privateNetworkNodes.ts`, plus IR-017. No other catalog line changed.
- `git grep` at 143bb50790: none of the 22 keys remain in any catalog.
- Implementation's checks are accepted: `guard:localization-boundary` and `audit:localization-literals` pass; catalog, literal-audit and Nodes specs 153/153; web typecheck at baseline.
- **Result: Pass.** CR-PC-03 resolved; no open findings.
- Next: `/api_e2e_engineer` reruns on the merged head, as delivery's request lists:
  - the add form in the real page (MN-C2);
  - two-server message-sender and the RC-35 family;
  - MSP-685-2/3 and MSP-688-1;
  - `test:conversation-order`;
  - both typechecks and `codegen:check`.
