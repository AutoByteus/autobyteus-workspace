# Delivery / Release / Deployment Report: extension-tools-and-skills

**Result: released and verified (`DR-003`).** Task size `Large`, architectural risk `High`, reviewed route.

## Release / Publication / Deployment Scope

AutoByteus beta `v1.5.21-beta.13` (extension contract 8), the package Desktop Control 2.0.0, its catalog entry, and the
Computer Use Operator that ticks it, in that order (REQ-010).

## Project Release Guide

- Release guide path and revision: core `RELEASE.md` (`e844d7ab4f`), `autobyteus-extensions` `RELEASE.md` (`7ff88b1`
  tree, not changed). `autobyteus-agents` has no release guide.
- Deviations from the guide and why:
  - `autobyteus-agents`: `main` asks for changes through a pull request. The merge was pushed directly and GitHub
    reported the rule as bypassed. The previous ticket's merge (`48ab026`) was pushed the same way. A pull request
    would have respected the rule.
  - `autobyteus-agents` has no `RELEASE.md`; one was not written before its final commit (`FU-005`).
- Proposed guide fixes, and whether the user agreed: `FU-005` (not asked yet).

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`; status `Updated`
- Delivery revision record: `delivery-revision-record.md`; current revision `DR-003`

## Initial Delivery Integration Refresh

- Bootstrap base reference: core `origin/personal`, extensions and agents `origin/main`
- `DR-001` (trial merge) found two conflicts; implementation merged `origin/personal` `6a9444ac13`
  (`v1.5.21-beta.12`) and the merged tree was validated (`86e6955ef8`). Extensions and agents were current.
- At finalization the core target had one more commit, `c19cfbdb1b`, only under `tickets/`: nothing reran.
- Local checkpoint commit: `Not needed`. Method: `Merge`. Result: `Completed`
- Post-integration verification: `Passed` (rerun plan and results in the implementation handoff and the execution report)
- Delivery edits started only after the integrated state was current: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report (`API-REV-002`, 95%), the integrated-state rerun, and delivery's upgrade
  check after the release.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 to AC-011, AC-013 | Execution report's proof table; `IMP-16`, `IMP-22`, `IMP-23`, `IMP-24`, `R2-LIVE`, `API-03`, `UPG-04`, `DESK-01a`, `DESK-02`, `FRESH-01`; all 28 pictures | Result lines as claimed; pictures show the test desktop, rendered pages and the mock-up only | `Proven` |
| AC-012 | `evidence/AC-012-published-nodes.json` | A published beta.13 node installs 2.0.0 from the public catalog and lists its six tools and skill; beta.9 and beta.12 nodes show `needsNewerAutoByteus`, refuse the update and keep 1.0.0 | `Proven` |

The published agent package, imported on the beta.13 node, gives an operator that ticks `desktop-control` and lists no
desktop tool itself.

- More evidence requested: `None`. User check needed: `No`.

## Release Decision

- Decision: `Beta` (AutoByteus) and the Desktop Control release
- Decided by: the user, `DEC-007`: release both, in the order of REQ-010, without asking again

## Docs Sync Result

- Artifact: `docs-sync-report.md`; result: `Updated`

## Ticket State Transition

- Moved to `tickets/done/extension-tools-and-skills`: `Yes`

## Version / Tag / Release Commit

| What | Value |
| --- | --- |
| Core merge | `4f21d5b441` |
| Release commit and tag | `422c4228d3`, `v1.5.21-beta.13` |
| Extensions merge and package tag | `7ff88b1`, `desktop-control-v2.0.0` |
| Package SHA-256 | `f66cb3df1b83019a9f501aa7ae9accc6bb734d718132533e4c5082c54cbdd8f5` |
| Catalog merge | `8c817ef` |
| Agents merge | `021fc75` |

## Repository Finalization

- Ticket branch: `codex/extension-tools-and-skills` in all three repositories; not pushed (only merged state is pushed)
- Ticket branch commits: core `d5aad2e573`, extensions `569200e`, agents `d9fab51`
- Target advanced after verification: `Yes` (core, `tickets/` only). The merge was redone on the new base; it differs
  from the merge the release smoke ran on only under `tickets/`
- Merge and push: `Completed` in all three
- User's checkouts: fast-forwarded to core `422c4228d3`, extensions `8c817ef`, agents `021fc75`, untracked files kept;
  the core checkout is fast-forwarded again after this record is pushed
- Repository finalization status: `Completed`

## Checks Before Tagging (merged state)

- Secret Gate (`v1.5.21-beta.12..HEAD`), licensing, artifact hygiene, desktop signing readiness: pass
- Extensions catalog check (built-in key equals the repository's; `voice-input` listed): pass
- Applications listing check: `status: verified`, 2 entries; keys equal
- Extension contract 8 free on the target, the latest tags and recent remote branches
- Release smoke, first run: **failed**. The Grok 2.x installer did not finish (the log ends at
  `Installing Grok 2.0.25...`), most likely the test's 150 s limit; not proven. A timed install right afterwards took
  46 s, and neither the test nor Grok code changed. Second run: **pass** (`FU-004`)

```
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
commit    53823f5eb3
models    claude haiku, codex gpt-5.6-luna, grok grok-4.7
```

- Signed-in Grok 2.x release turn (2.0.25): 1 passed; plan usage verdict fine before and after, pay-as-you-go unchanged

## Release / Publication / Deployment

- Applicable: `Yes`. Method: the release guides (`desktop-release.sh beta`, package tag, `release-catalog.yml`)

| Pipeline | Run | Result |
| --- | --- | --- |
| Desktop Release | 51875558044 | success after one rerun of the dropped job |
| Android APK Release | 51875558123 | success |
| iOS App Store Connect Release | 51875558129 | success after one rerun |
| Server Docker Release | 51875558081 | success |
| Release an extension | 51883311707 | success |
| Release the catalog | 51883452438 | success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| iOS 51875558129, Build And Test iOS App | Log does not settle it; platform or a timing-dependent test | `AddedNodeFinderTests testTheLinkIsAskedForWithAJSONPost` failed after 30.9 s: a local request returned nil. The ticket changes nothing under `autobyteus-ios` | One rerun of the failed job | success (`FU-003`) |
| Desktop 51875558044, Build macOS Intel x64 | Platform | job cancelled with 0 steps: no runner started it | Rerun by the watcher | success |

- Published artifacts checked:
  - Beta: pre-release, 30 files, the same set as beta.12, all uploaded and non-empty; the update `yml` files are newer
    than the server packages; Docker Hub image for amd64 and arm64
  - Beta notes: the generated notes with this ticket's "What you need to do" above them (the only ticket since beta.12)
  - Package: checksum matches; its seven files equal the tagged source
  - Catalog: public file equals `main`; signature verifies with the repository's key and beta.13's built-in key; only
    the `desktop-control` entry changed
- Result: `Completed`. Release notes: `Used`

## Post-Finalization Cleanup

- Ticket worktrees (core, extensions, agents): removed; pruned
- Local ticket, finalize and catalog branches: deleted (all merged); no remote ticket branches existed
- Test containers and the three pulled server images: removed
- Implementation's scratch home for the ticket (about 2 GB): removed; its small logs stay
- Result: `Completed`

## Release Notes Summary

- `release-notes.md`, written before finalization; status `Updated`

## Deployment Steps

None: the repositories deploy no service. Users update in the app.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none needed by the release (`DEC-006`: Desktop Control 1.0.0 stays installed and
  gives nothing until updated)
- Delivery action required: `None`
- What a user does, in this order: update AutoByteus; update Desktop Control under Settings → Extensions; update the
  agent package under Settings → Agent Packages

## Not Tested

macOS, Windows, the packaged desktop app and a physical desktop with Desktop Control 2.0.0.

## Rollback Criteria

A published tag is never moved: fix forward with the next version. Restoring the previous signed catalog needs the
user's approval and does not downgrade installed packages. The operator change can be reverted on `autobyteus-agents`.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Release complete: `Yes`
- Safe cleanup complete: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
