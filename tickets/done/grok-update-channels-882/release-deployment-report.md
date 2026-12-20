# Delivery · autobyteus-882 / grok-update-channels-882

**Final — DR-004: [v1.5.20-beta.4](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.4) published and verified.** Earlier holds are historical. See [final release evidence](release-deployment-report.md#dr-004--release-resumed-under-sr-020--dec-021).

Medium / Low direct (independent reviews N/A); DR-001. [Handoff](handoff-summary.md) and [documentation sync](docs-sync-report.md) complete. RELEASE.md a7ebaa88b0. SR-005 DEC-008: “please write in the requirements that we need to release a new beta for this and check it.” No stable release, separate deployment, live settings changes, founder installation or paid calls. No persisted-data transition.

## Verification

Bootstrap (handoff.md), initial and post-audit fetch of origin/personal: d206c7f151b77d0293e4d061d8adff62b63678eb. Already current before edits at clean d197a291e07962f3e8e60598c09dc17f886179f3. No checkpoint, base integration or impact reruns needed. Strict pnpm check:module-cycles on that HEAD against fetched target/base above: exit 0, no findings or warnings. Since API-07 only a browser evidence label and ticket documents changed.

[API-REV-001 cases](api-e2e-execution-coverage-report.md) and [IR-002 checks](implementation-handoff.md) sufficient. Final confidence 97% (96–99% across categories), above 95/90 threshold. Broader execution completed. No product proof gap, accepted unverified DEC risk or user retest. Direct proof reviewed under evidence/:

| AC | Cases and receipts | Observation | Verdict |
| --- | --- | --- | --- |
| 001 | API-05c offer screenshot, API-06c, IMP-20 | Same real signed-out 1.0.116, base lacks fields, head names stable and separate unified 2.0.25. One local Switch button, no command. | Proven |
| 002 | API-03 AR-882, IMP-20 | Alpha Update 1.0.63 uses only ordinary argv; newer unified offer still separate. | Proven |
| 003 | API-06c, API-03 | Real 2.0.25 shows current, null channel and offer. Unnamed fixture makes no unified request. | Proven |
| 004 | API-03, IMP-15 strategy tests | 503, malformed 200 and timeout omit only the offer. | Proven |
| 005 | API-03, IMP-15 service | Bad own check clears both fields and latest; subsequent check recovers. | Proven |
| 006 | IMP-15 strategies | Equal/older than own latest, unknown/absent channel excluded; anonymous GET limited to eligible channels. | Proven |
| 007 | IMP-15 automation | Offer retained without notification or automatic update candidate. | Proven |
| 008 | IMP-15/27, API-03/05 | Node installs not channel-aware; ordinary Codex/Claude rows and notification behavior intact. | Proven |
| 009 | API-05 ARP-11/12, IMP-20 | Remote computer command selectable and correct; no Switch. | Proven |
| 010 | IMP-16/20, API-05 | Chinese progress, error, success, retries and stable status; command unchanged. | Proven |
| 011 | API-03 AR-882, API-05 switched screenshot and text | One explicit argv per action; switching progress and 1.0.116 → 2.0.25, offer removed. Scripted success. | Proven |
| 012 | API-06c, API-05 refused screenshot, IMP-15 | Genuine signed-out refusal preserves 1.0.116 and offer, browser retry, unchanged exit-zero check. | Proven |
| 013 | API-03, IMP-15/20 | Busy and missing offer rejected; active-agent guard and blocked Enter do not launch. | Proven |
| 014 | IMP-15 automation, API-03 | Automatic pass uses only regular update; switch absent before user action. | Proven |

API-03 15 HTTP + 54 related passes; API-05c supersedes scanner and verdict-label issues, 12 passes and no leaks over 572 responses. API-04 all 283 demo operations covered and server typecheck baseline; API-07 clean unsigned ARM64 DMG/ZIP, Prisma, terminal spawn and web baseline passed. No packaging or workflow edit requiring build-only dispatch. API-02 selected tests including 85 conversation-order passed; NAS-80 and native-input-history excluded (880 F-003/F-005). Not whole-suite proof. Live signed-in switch, Linux-only headless case and node distribution outside claims (FU-001/002).

## Repository and release

Archived after verification to tickets/done/grok-update-channels-882. Branch codex/autobyteus-882-grok-update-channels → origin/personal via dedicated finalize worktree branch. AC-015 and AC-016 pending at archive. No required user action for this change. [Release notes](release-notes.md). For regressions, revert the merge and ship forward with approval; never move a published tag. Desktop waits for newer versions; Docker can pin a prior version.

## DR-001 repository finalization — completed

- Ticket f39ea34ed6a61283747e1f47a1d023abb10e5b87 committed and pushed after archive and pre-commit path hygiene. Updated target in finalize/grok-update-channels-882 from origin/personal. No drift. Merged --no-ff 346594bde1f10e7087a3bff5454649006bee222b, confirmed second parent and identical ticket tree. Fetched again, pushed HEAD:personal and verified remote. Only this first-parent merge since v1.5.20-beta.3.
- User checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo on personal: no local-only commits. Fetched and fast-forwarded d206c7f151 → 346594bde1. All 52 existing status entries, tracked and staged diff hashes unchanged. Repeat after any further target push.
- scripts/check_secrets.sh on ticket (19 commits), merge (20) and v1.5.20-beta.3..HEAD (21): pass. pnpm check:module-cycles strict before merge push at 346594bde1 against target/base origin/personal d206c7f151: exit 0, no new pairs or warnings. pnpm check:test-catalog: 3660 OK. python3 scripts/check_licensing.py (10034) and python3 scripts/check_repository_artifact_hygiene.py (126382, max 200) passed.
- Node 22.23.1 / pnpm 10.28.2, serialized pnpm install --frozen-lockfile, pnpm -C autobyteus-server-ts prebuild, build, pnpm -C autobyteus-web codegen:check (current), both packages' typecheck (zero production errors, tests match server 848 and web 85 baselines). No contract package edits.
- Both public catalog keys match official upstream copies, both JSON and signature pairs present. Voice Input listed. Built node api-post-release-check without overrides verified proofline 0.3.1 and lead-radar 1.3.0. Admin ryan-zheng-teki, verified official remote, read-only helper used canonical HTTPS for the SSH alias. Desktop signing preflight passed (signing code 2be8978256, beta.3 witness run 50530924957 attempt 1).

## DR-001 release gate — blocked before versioning

Classification: **Unclear — authorization**, Solution Designer. No guide change proposed. The ticket's handoff forbids touching founder tools, accounts, settings or sessions. RELEASE.md requires signed-in Claude, Codex and Grok CLI turns on this machine or a named user waiver. DEC-008 approves a beta, not a waiver. No access to those accounts or user CLIs was attempted. Ran the guide's unmodified smoke script in the permitted environment: env -i, throwaway HOME/TMPDIR, PATH containing only Node 22 and system tools. Live executables deliberately excluded, not missing on the host. Exit 1. Live suite log: “1 skipped”, “no tests”. Preflight explains all nine FAIL rows. Both scripted runtimes passed every case. This is not a product defect or transient infrastructure failure. Repeating under the same constraint cannot resolve it.

```text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      FAIL    not available: claude not on PATH
claude      brand-new team member                    FAIL    not available: claude not on PATH
claude      different same-named skill               FAIL    not available: claude not on PATH
codex       new run + restore, linked workspace      FAIL    not available: codex not on PATH
codex       brand-new team member                    FAIL    not available: codex not on PATH
codex       different same-named skill               FAIL    not available: codex not on PATH
grok        new run + restore, linked workspace      FAIL    not available: grok not on PATH
grok        brand-new team member                    FAIL    not available: grok not on PATH
grok        different same-named skill               FAIL    not available: grok not on PATH
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    346594bde1f10e7087a3bff5454649006bee222b
models    not reported
duration  live 11s, antigravity 18s, autobyteus 12s
result    FAIL
```

User decision requested: explicitly waive Claude, Codex and Grok for this beta (disclose as a known gap in both ticket and public notes), or explicitly authorize standard signed-in release smoke only, no paid API use, and require a passing run. Otherwise hold. No assumed consent.

AC-015 blocked: no version bump, tag, publication or manual dispatch. No Desktop, Android, Server Docker or iOS release run initiated; all assets pending. AC-016 not run: no published beta containing the change. The earlier unsigned package is not evidence for AC-016. Once authorized, recheck target and gate state before preparing the single beta. Verify the downloaded macOS app only with env -i, exclusively owned data root, HOME, PATH and signed-out Grok 1.x; if launch cannot be safely isolated, record why and verify the released code as AC-016 specifies.

Branch and worktree cleanup deferred for recovery. Local delivery records retained in the dedicated worktree, not part of merge; protect them before release helper's clean-tree check. No running probe, watcher or build. No successful terminal handoff.

## DR-002 — existing sessions authorized and design rule delivered

The user clarified that requiring separate logins for releases is incorrect, requested a permanent project rule and instructed delivery to continue. Solution Designer confirmed that the 882 restriction does not prevent normal smoke. This supersedes DR-001's interpretation. No waiver. AC-016 continues to require the separate signed-out install. No user tool changes, credential extraction or paid API calls.

Solution Designer authored DESIGN.md rule 14 (6a0daa30061d03fe0a22ddf2bb29d5ed683f2a42). Pushed codex/design-rule-existing-cli-sessions and integrated it independently with --no-ff 73ad365cde37dcc18999ad8cd45746a5d90ed03e on personal, confirmed second parent, fetched before pushing, and fast-forwarded the main checkout from 346594bde1 with unchanged local status and diff hashes. Verified ancestry and removed the separate design worktree and branches. Post-merge secret scans passed on 1, 2 and 23 commits (rule, merge, beta.3 to merge). Strict cycles on 73ad365cde against fetched origin/personal 346594bde1: zero new pairs or findings. Catalog, license and path hygiene passed. Only DESIGN.md changed; product, tests and build inputs identical.

### Required smoke with existing sign-ins

env -i with PATH, HOME, USER, LOGNAME, LANG and TMPDIR; nice -n 15 python3 scripts/release_smoke.py. Existing subscription CLIs, no API key or test vault passed. At 346594bde1, live.log L644 confirms Grok 2.0.25 unified's model selection (grok-4.7); L661, 743, 775, 797 and 818 identify readiness failure for all three Grok rows, not signed-out or usage-limit errors. Durations 18.739, 22.577 and 18.704 s. The expected _x.ai/mcp/server_status for autobyteus_agent_tools did not settle as ready within 15 s (grok-build-mcp-readiness.ts, acp-agent-session.ts:173). This identifies the timeout, not why a ready status was not observed. No change to the ACP/Grok session backend versus beta.3. Sent the requested first-failure evidence to Solution Designer. No tag.

```text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      PASS
claude      brand-new team member                    PASS
claude      different same-named skill               PASS
codex       new run + restore, linked workspace      PASS
codex       brand-new team member                    PASS
codex       different same-named skill               PASS
grok        new run + restore, linked workspace      FAIL    failed: AssertionError: AgentCreationError: ACP_MCP_SERVER_NOT_READY: Grok Build did not report MCP server 'autobyteus_agent_tools' ready.: expected { success: false, …(2) } to match object { success: true }
grok        brand-new team member                    FAIL    failed: AssertionError: turn errors: {"code":"COLLABORATION_AGENT_ACTIVATION_FAILED","message":"ACP_MCP_SERVER_NOT_READY: Grok Build did not report MCP server 'autobyteus_agent_tools' ready.","error_scope":"runtime","error_effect":"terminal","turn_id":null,"occurred_at":"2026-12-20T06:26:36.268Z"}: expected
grok        different same-named skill               FAIL    failed: AssertionError: AgentCreationError: ACP_MCP_SERVER_NOT_READY: Grok Build did not report MCP server 'autobyteus_agent_tools' ready.: expected { success: false, …(2) } to match object { success: true }
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    346594bde1f10e7087a3bff5454649006bee222b
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 128s, antigravity 51s, autobyteus 22s
result    FAIL
```

Before the cause was confirmed, one focused rerun on 73ad365cde (same product; DESIGN.md only) reproduced this in 18.707 s. From autobyteus-server-ts, clean env as above with RUN_GROK_E2E=1: node_modules/.bin/vitest run tests/e2e/runtime/skills/workspace-skill-links-live.e2e.test.ts --no-watch --maxWorkers=1 -t "grok.*starts a new run". Log lines 260 and 270: ACP_MCP_SERVER_NOT_READY. No more runs until the prerequisite is merged.

### Confirmed prerequisite — hold publication

**Ours: existing Grok 2.x startup incompatibility, not load or login.** Solution Designer's 2026-12-20 two-version comparison (local delivery record grok-2-agent-tools-20261220/finding.md): Grok 1.0.116 reports _x.ai/mcp/server_status, ready when connected and unavailable when not. Grok 2.0.25 reads our tools when connected but never sends that notification. Even with the endpoint unreachable, 2.x's list still claims ready. AutoByteus waits 15 s for the missing readiness event and refuses startup. This affects released builds too. Shipping the Switch button before addressing it would invite users to move to a version that cannot start agents.

Solution Designer requested an urgent separate prerequisite Task from Project Task Manager and directed Delivery to hold. The change to runtime startup and its regression checks belong there, not in this ticket. No waiver. Once the prerequisite is merged, refresh from the new personal, verify the integrated evidence and rerun release gates including all Grok rows. Cut only one beta containing both changes. Then perform AC-016 against its published macOS package using disposable signed-out 1.x. Do not replay either completed merge.

DR-002 status: product verification and repository finalization complete. AC-015 blocked before versioning. No tag, release workflow, artifact, deployment or stable publication. AC-016 awaits publication. Preserve the 882 worktree and records for resumption. Terminal return not eligible.

## DR-003 — startup prerequisite in the same ticket

Part one stands (AC-001–014); the status above is historical. SR-019, IR-006, Medium / High, independent architecture pass, CRR-006 source pass (10), API-REV-005 pass (98%, each category ≥96), CRR-008 test review pass. No open review findings. User-directed single beta after both parts per DEC-008, with DEC-020 and DESIGN.md rule 14; no stable, separate deployment, real switch, paid calls or data transition. RELEASE.md a7ebaa88b0 plus this revision's AC-030 rule. No mandatory user action in this range; generated beta notes. No automatic channel change.

### Delivery verification from evidence

Audited [execution cases and AC proof](api-e2e-execution-coverage-report.md) and direct evidence under evidence/grok-2-agent-runs unless noted. Basis: code a254021cdd, last tests 7856706ec3, reviewed 758db973ff; c1530c675e changes authorization records only. Sufficient for merge; no user retest or accepted unverified in-scope criteria. Broader validation completed.

- AC-028: evidence/API-08-base.txt: original 1.0.116 pass, 2.0.25 ACP_MCP_SERVER_NOT_READY. AC-017–023, 026, 031: API-12i pair shows both real binaries with a loopback model, instructions once, agent/team tools, per-open readiness including failed reopen, stop, timeout, model/effort, relay, approval/denial, commands, goals, 1→2 history and 2.x compaction recovery. API-13 replays/shared controls and IMP-58 (284) support AC-022/027, including provider turns and other ACP paths. API-14 and IMP-42 show AC-029 catalog, new/load/resume tool reads. API-16 fresh start passed, including ARM64 package. Local smoke driver only, not a workflow, release build step or runtime-specific packaging gate; no build-only run required under DESIGN.md rule 12.
- AC-024/025: API-12i totals, IMP-39 previews, API-15b fallback/plan behavior. API-15c remains failed, unknown cause; DEC-013 corrected its authorization, not used as proof. Corrected controls API-15d, then DEC-019 API-15e observed marker, one tool, turn total equality and no fabricated count. Nonzero plan matched plain usage at 0–100; U-3 settled. No need to read prior sessions. Real signed-in channel switching and node-managed installs are outside this proof. See follow-ups.md including FU-008, not a startup blocker.
- AC-030 requires fresh merged smoke and separate signed-in proof, not fulfilled by earlier checks. AC-015 publication and AC-016 downloaded-app verification follow.

### Integration record and impact plan

Clean d82f742a4e-based branch, fetched origin/personal fc9a8c2d015e12302a2170f15dfe9cd009eb42e8, no checkpoint needed. Merged --no-ff at ec666803fcb851f03da1e39632283b04d0779fe0 without conflicts. Upstream moved the producer reader and Host/IP rules and changed the tracked-imports timeout. No changed GraphQL operations/generated clients or contract package. Other checks stand by impact.

1. Cheap gates and strict cycles on integrated tree. Zero production errors, server 845/274 and web 85/35 test errors/files at baseline. Licensing, hygiene and catalog pass. Strict cycles at ec666803fc against fc9a8c2d01 exit 0. Accepted advisory: existing server file group 409→409, acp-turn-prompts and grok-build-usage factor local logic. Six added internal edges: two helper imports and launch profile, type-only profile references from the two helpers and launcher authority type. No reciprocal folder edge or new runtime dependency back from the helpers.
2. No manual resolution.
3. Shared boundary MCP and application gateway, real CLI pair across the incoming access changes.
4. Incoming tests reached: auto-merged application route (producer ownership removal vs tool-list reads), request-host and tracked imports. Combined with (3), 14 files / 150 passed plus ordered version suite.

Commands (fresh temporary directories; no shell secrets, real inference or account for these tests; nice -n15 for heavy checks):

```bash
pnpm check:module-cycles
clean() { env -i PATH="$PATH" HOME="$P/home" TMPDIR="$P/tmp" COREPACK_HOME="$HOME/.cache/node/corepack" "$@"; }
clean pnpm -C autobyteus-server-ts prebuild
clean pnpm -C autobyteus-server-ts build
clean python3 scripts/check_licensing.py
clean python3 scripts/check_repository_artifact_hygiene.py
clean pnpm check:test-catalog
clean pnpm -C autobyteus-server-ts typecheck
clean pnpm -C autobyteus-web typecheck
cd autobyteus-server-ts
clean node_modules/.bin/vitest run tests/integration/agent-tools/mcp tests/unit/agent-tools/mcp tests/unit/application-agent-tools/application-agent-tool-gateway.test.ts tests/unit/remote-access/request-host.test.ts tests/architecture/others/tracked-imports.test.ts --no-watch --maxWorkers=1
dir=$(mktemp -d)
env -i HOME="$dir" TMPDIR="$dir" PATH="$PATH" RUN_GROK_VERSIONS_E2E=1 nice -n15 node_modules/.bin/vitest run tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts --no-watch
```

The first ordered fixture failed in setup: curl (35) connection reset fetching x.ai/cli/unified/install.sh. 18 passed, 31 skipped; cross-line restore then failed at useLine because that executable was absent. Both installer GETs subsequently returned 200. Recreated the whole ordered fixture as its header requires (fresh homes, both installations, transfer case depends on both); no filtered or cached substitute.

Full integrated result: **50/50 passed**, 396.53 s, including both empty-response controls. Sanitized rows:
~~~
GROK_VERSION_ROW {"line":"1.x","version":"1.0.116"}
GROK_AGENT 1.x instructions once; list_available_agents returned fixture; answer received
GROK_TIMEOUT 1.x 15527
GROK_EXIT 1.x start 15
GROK_EXIT 1.x wait 123
GROK_VERSION_ROW {"line":"2.x","version":"2.0.25"}
GROK_AGENT 2.x instructions once; list_available_agents returned fixture; answer received
GROK_TIMEOUT 2.x 16771
GROK_EXIT 2.x start 15
GROK_EXIT 2.x wait 71
~~~

### DR-003 — merge delivered; release stopped before tagging

Ticket a8485b28535f7397d45a6524fac19a46bd60011e pushed to origin/codex/autobyteus-882-grok-2-agent-runs. Merged --no-ff on finalize/grok-2-agent-runs-882. Verified parent 1 fc9a8c2d01, parent 2 ticket tip, identical ticket tree. Pushed personal 7d95038b99595bd1543e9eafa35f46254b55d870 after fetch and strict pnpm check:module-cycles on this merge (exit 0 against fc9a8c2d01, same one advisory and disposition as above). Secret checks passed: 68 ticket commits, 69 at merge, 144 since v1.5.20-beta.3.

Frozen install in clean HOME first refused to replace modules because the default store differed. Used pnpm install --frozen-lockfile --store-dir "$HOME/Library/pnpm/store" with the existing store, no replacement. Repeated prebuild, build and cheap gates above on the merge: pass, same baselines; catalog 3664 files / 65 groups. No code change since integrated tests. GitHub admin inspection passed, trust witness 50530924957 attempt 1. Both external keys matched, releases contained both signed files each, voice-input present, built node verified two applications. No user-action notes among the first-parent merges 882, design rule, 132, 133, 136 and 137.

DEC-020. Existing CLI logins, clean environment, plan read from new temporary folder with the ticket probe before smoke: complete, sufficient headroom. python3 scripts/release_smoke.py on the merged commit, exit 1:

~~~
Release smoke check
runtime     scenario                                                      result  reason
claude      new run + restore, linked workspace                           PASS
claude      brand-new team member                                         PASS
claude      different same-named skill                                    PASS
codex       new run + restore, linked workspace                           PASS
codex       brand-new team member                                         PASS
codex       different same-named skill                                    PASS
grok        new run + restore, linked workspace (2.0.25)                  PASS
grok        brand-new team member (2.0.25)                                PASS
grok        different same-named skill (2.0.25)                           PASS
Grok 1.x    real CLI + local model, tool call                             FAIL    skipped: Error: Command failed: bash install.sh
Grok 2.x    real CLI + local model, tool call                             FAIL    skipped: Error: Command failed: bash install.sh
antigravity brand-new run, linked workspace                               PASS
antigravity brand-new team member, linked workspace                       PASS
autobyteus  brand-new run, linked workspace                               PASS
autobyteus  brand-new team member, linked workspace                       PASS
other       restores history, instructions and model settings, then acce  FAIL    skipped:
other       resets an obsolete effort and renews a lost conversation      FAIL    skipped:
other       refuses a model not offered by Grok                           FAIL    skipped:
other       uses a team tool as the coordinator                           FAIL    skipped:
other       projects approved file changes and shell result; denial does  FAIL    skipped:
other       interrupts a running shell and counts its model usage once    FAIL    skipped:
other       shows a turn started by Grok when a background command ends   FAIL    skipped:
other       answers a message joining a command wake                      FAIL    skipped:
other       stops a message joining a command wake                        FAIL    skipped:
other       answers a message waiting at command hand-over                FAIL    skipped:
other       stops a message waiting at command hand-over                  FAIL    skipped:
other       waits for a late tool read; retries a failed reopen without   FAIL    skipped:
other       fails after the 15 second tool deadline and leaves no servic  FAIL    skipped:
other       reports that Grok stopped during start without waiting out t  FAIL    skipped:
other       reports that Grok stopped during wait without waiting out th  FAIL    skipped:
other       routes a provider-key turn through the node's xAI relay       FAIL    skipped:
other       loads workspace skills without enabling native orchestration  FAIL    skipped:
other       release proof control: exact                                  FAIL    skipped:
other       release proof control: before tool                            FAIL    skipped:
other       release proof control: after marker                           FAIL    skipped:
other       release proof control: missing marker                         FAIL    skipped:
other       release proof control: empty                                  FAIL    skipped:
other       release proof control: empty twice                            FAIL    skipped:
other       release proof control: denied                                 FAIL    skipped:
other       release proof control: no tool                                FAIL    skipped:
other       release proof control: wrong ledger                           FAIL    skipped:
other       restores history, instructions and model settings, then acce  FAIL    skipped:
other       resets an obsolete effort and renews a lost conversation      FAIL    skipped:
other       refuses a model not offered by Grok                           FAIL    skipped:
other       uses a team tool as the coordinator                           FAIL    skipped:
other       projects approved file changes and shell result; denial does  FAIL    skipped:
other       interrupts a running shell and counts its model usage once    FAIL    skipped:
other       shows a turn started by Grok when a background command ends   FAIL    skipped:
other       answers a message joining a command wake                      FAIL    skipped:
other       stops a message joining a command wake                        FAIL    skipped:
other       answers a message waiting at command hand-over                FAIL    skipped:
other       stops a message waiting at command hand-over                  FAIL    skipped:
other       answers two joined messages before continuing a goal          FAIL    skipped:
other       stops a goal with two joined messages                         FAIL    skipped:
other       shows watched output and command completion as separate note  FAIL    skipped:
other       waits for a late tool read; retries a failed reopen without   FAIL    skipped:
other       fails after the 15 second tool deadline and leaves no servic  FAIL    skipped:
other       reports that Grok stopped during start without waiting out t  FAIL    skipped:
other       reports that Grok stopped during wait without waiting out th  FAIL    skipped:
other       routes a provider-key turn through the node's xAI relay       FAIL    skipped:
other       loads workspace skills without enabling native orchestration  FAIL    skipped:
other       completes and interrupts /compact and continues after each    FAIL    skipped:
other       restores a 1.x conversation on 2.x without duplicating instr  FAIL    failed: TypeError: Cannot read properties of undefined (reading 'home')
other       grok-build-real-versions.e2e.test.ts                          FAIL    Error: Command failed: bash install.sh

commit    7d95038b99595bd1543e9eafa35f46254b55d870
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 136s, antigravity 18s, autobyteus 9s, grok-versions 313s
result    FAIL
~~~

The three previously failing live Grok starts now pass, along with the other ten installed/scripted cases. The final account-free installer phase failed during a network outage. Both bash install.sh commands stalled at "Installing Grok" (1.0.116, 2.0.25), exceeding the 150s installer budget per line. Download workers outlived their commands. Neither home was registered; 49 skips and the cross-line case at useLine:209 then read an absent home. Both x.ai installer URLs timed out on port 443 in separate bounded requests and github.com resolution timed out. SSH fetch also stalled. This is not a sign-in failure or a failed model response. Integrated 50/50 is not a substitute for the release gate.

The post-smoke limits read returned no usable plan answer; no assertion of unchanged pay-as-you-go use. The before value was memory-only and is no longer available for comparison. No account data or session IDs recorded. The extra signed-in instruction/tool/total test was not dispatched. No retry or waiver. AC-030 blocked; AC-015 and AC-016 pending. No version bump, tag, workflow, deployment, rollback or published artifact. Retain both worktrees; no repository rollback. Resume only after connectivity returns and Solution Designer resolves DEC-020 evidence and retry scope. Classify as external connectivity and incomplete release evidence, not a local product defect. Re-fetch before any push and run all applicable gates before the one authorized beta.

Connectivity intermittent: both installer scripts and GitHub API later returned 200 but SSH timed out again. After successful fetch the user's personal checkout fast-forwarded to 7d95038b99 with identical status and uncommitted diff hash. Local generated SDK dist moved aside. No further account checks.

## DR-004 — release resumed under SR-020 / DEC-021

Same package and code as DR-003. The only changes after merge 7d95038b99 were ticket records, then the release version itself. Hold receipts 98ef6b2277 / 1bf4482b23 and DEC-021 a81282fd1a pushed on personal. Only the unfinished release gates resumed. The user's checkout was fast-forwarded, including after the release commit at f043c7a723, with local status and diff hash preserved. RELEASE.md as of a8485b2853 applies.

### AC-030 — passed

Both real installer downloads were required **before** fresh account checks. The first account-free preflight stopped during the stable download (connection resets and DNS failure); waited for connectivity and completed both real vendor installs in private homes, including the stable installer's fallback. Verified 1.0.116 and 2.0.25 unified. No quota spent on install checks.

The DEC-021 replacement read proves **no pay-as-you-go use for DR-003**. For this release run, the probe from probes/grok-2-agent-runs/usage-limits-signed-in.mjs against the installed CLI in a clean environment from a new temp folder returned a complete plan with sufficient headroom under DEC-020. The private 0600 baseline stayed outside the repo and was deleted on comparison. The signed-in checks used existing logins, no API credentials or login changes.

Fresh python3 scripts/release_smoke.py summary (exit 0; no skips, waivers or model overrides):
~~~
Release smoke check
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.25)  PASS
grok        brand-new team member (2.0.25)                PASS
grok        different same-named skill (2.0.25)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.116)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.25)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    a81282fd1a8ec5a6f256cd191fcb7c84a70491a3
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 116s, antigravity 18s, autobyteus 8s, grok-versions 386s
result    PASS
~~~

One separate signed-in Grok 2.0.25 instruction/tool/turn check **passed**, exit 0, one selected test, one proof. Instruction marker present, exactly one successful list_available_agents, no denial, TURN_COMPLETED/end_turn. Stored tokens matched Grok's total, no invented model-call count. Complete post-read, pay-as-you-go use unchanged. No further repeat. Command from autobyteus-server-ts (clean HOME login, temporary working data, CLI updater disabled):

~~~bash
env -i HOME="$HOME" USER="$USER" LOGNAME="$USER" PATH="$node_path:/usr/bin:/bin:/usr/sbin:/sbin" TMPDIR="$dir" GROK_DISABLE_AUTOUPDATER=1 GROK_BUILD_COMMAND="$(command -v grok)" RUN_GROK_RELEASE_TURN=1 RUN_GROK_E2E=1 node_modules/.bin/vitest run tests/e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts -t 'checks one signed-in Grok 2.x instruction and turn total' --no-watch --maxWorkers=1 --retry=0
~~~

### AC-015 — repository and publication

The unchanged integrated product's prior verification, external catalog checks and build stand. Rechecked licensing and path hygiene, prebuild, clean tree, admin inspection and next-beta on the refreshed target. Secret Gate passed through a81282fd1a (147 commits since previous tag), again on the bump alone and the full 148-commit release. Used bash scripts/desktop-release.sh beta --branch finalize/grok-2-agent-runs-882 --no-push with per-command read-only canonical URL normalization for the official github.com-ryan alias. Trust witness 50530924957 attempt 1 (signer 2be8978256); migration recorder unchanged. No action notices. Only autobyteus-web/package.json changed in the release commit.

After fetch confirmed origin/personal still a81282fd1a, pushed personal then one annotated tag [v1.5.20-beta.4](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.4), object 9bf852a477540a6bb1f106bb03e1813ed1d70f24. Remote target and peeled tag f043c7a723a2db2ae6936820230032c139b70340 include both parts (346594bde1 and 7d95038b99). No stable tag, separate deployment or change to installed products. Never move or delete the tag. Recovery: revert the affected merge on personal and release a new authorized version; desktop updates never downgrade. Docker users can pin a previous version.

All four tag workflows were watched together. **22/22 jobs succeeded on attempt one**, none missing, failed, cancelled or skipped. [Run and job receipts](evidence/DR-004-jobs.json) · [30 published files and WSL manifest](evidence/DR-004-assets.json).

- [Desktop 50646109848](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50646109848): nine jobs. Both macOS architectures (DMG, ZIP and blockmaps), both Linux AppImages and signed records, Windows EXE, WSL manifest and two parts, four versioned updater feeds. Signed records verified against the repository public key and release sizes/digests. Both Linux feeds include block map sizes. WSL part sizes (1,900,000,000 and 915,555,034 bytes) and digests matched GitHub and the manifest; both SHA-256s and joined digest matched build job 156277641452. This is a manifest/job comparison, not a local reassembly: stopped the optional full download on the slow link after verifying published metadata.
- [Server 50646109870](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50646109870): six jobs. Docker version and beta tags match sha256:43387bebd48418138d285c0d71ed50eb5a582d91a6009402fc0f18125f15570e (linux/amd64, linux/arm64); latest unchanged. Both server archive signatures over their records and the corresponding asset sizes/digests verified. All six server files uploaded by 15:59:10 UTC before the first desktop updater file at 16:15:52 UTC.
- [Android 50646109821](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50646109821): three jobs. Signed APK and checksum uploaded. Download digest verified against GitHub and the checksum.
- [iOS 50646109814](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/50646109814): four jobs. Archive/upload job 156288082939 reported “UPLOAD SUCCEEDED with no errors” at 16:29:34 UTC. TestFlight upload only; no assertion of App Store review or availability.

GitHub prerelease, not a draft. Transient TLS read timeout during post-publication signature download resolved by fetching the public records again and verifying digests before signature checks. No workflow rerun or second tag.

### AC-016 — published macOS beta passed

Downloaded AutoByteus_personal_macos-arm64-1.5.20-beta.4.zip from this release. SHA-256 22ba8766699b7740fb98be356fd84cad035d2819b14a9768548608f7ee16ae8d matched the asset, version matched Info.plist, codesign --verify --deep --strict passed. Unpacked outside Applications with ditto. Launched only this copy (isolated contract 2) with the repository's isolated-app CLI, disposable data root, env -i, throwaway HOME and PATH containing only the disposable stable install, Node and system tools. No user login, API key, production data or installed app.

Inspected the isolated renderer over its loopback control port. The collapsed-strip selector was absent; opened Settings by its visible label, then Agent Runtimes. Initial stable status without the optional note during slow connectivity (direct unified GET took 13.7s versus a 10s optional lookup). Used Check again after the public endpoint answered. [Visible Grok row](evidence/DR-004-grok-offer.png): installed 1.0.116, Not signed in, “Up to date on the stable channel”, “Version 2.0.25 is on the unified channel.” and enabled “Switch to 2.0.25”. Did not sign in or switch. Isolated stop used its forced fallback on its own process group, removed data, released both ports and left no instance. Verified Grok still 1.0.116 stable.

AC-015, AC-016 and AC-030 passed. Release hold resolved, no unverified criteria or waiver. Final checkout and worktree disposition are in the external receipt alongside the archived records.
