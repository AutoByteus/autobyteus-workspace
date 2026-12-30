# Handoff summary — autobyteus-927, part 1

Part 1 of 3: the tools `start_evaluation_instance` and `stop_evaluation_instance`. Parts 2 (the builder's skill) and 3
(the Agent Builder page) are not approved and not built, so the ticket folder stays in `tickets/in-progress/` and the
worktree and branch stay.

## State

- Verified from the evidence on the integrated code, and merged into `origin/personal` (`1d6604be06`).
- Released as beta `v1.5.22-beta.9` (`9ed7d842ee`), which the user asked for on 2026-12-30 (DEC-041). All four release
  workflows succeeded and the published files were checked: `release-deployment-report.md`.
- Task size `Medium`, architectural risk `High`, route `Reviewed`: source review CRR-003 (10/10), API/E2E API-REV-002
  (`Pass`, 96%), test-code review CRR-004, design SR-054 with ARCH-REV-006, implementation IR-003.

## What a user gets

Two opt-in tools. An agent that lists them starts a temporary second server with this node's keys and accounts in use,
loads agent packages into it, tests there and removes it. No agent we ship lists them yet; a user adds them to an agent
himself. Module document: `autobyteus-server-ts/docs/modules/evaluation_instances.md`.

## Accepted and not proven

- DEC-037: a real provider accepting a copied key was not tried.
- DEC-038: no real Windows PC. It stays a condition of part 2.
- DEC-039: after a force quit of the desktop app while an agent works, the app's server can go on and the next start
  fails until it is ended, as today without a test.
- DEC-040: the app deletes nothing in the folders of Claude, Codex, Grok and Antigravity; test chats stay there.
- Not run through the tools themselves, and no `DEC` row: a **signed-in** added Claude account or second Grok account.
  Judged proven for AC-025 all the same: the instance receives the account in use on all four runtimes and falls back to
  no default (API-10), signed-in added Codex and Antigravity accounts answered (API-10), the user's added Claude account
  answered in the design trial with the same setting (E-38), and added Grok accounts work in the app with the same
  setting (autobyteus-498). No check by the user was waited for.

## Base integration

- `origin/personal` `9e355bd872` merged as `71ec60d9f0`; then `04aee530c8` (autobyteus-1032) as `4c24a39ccc`. Both
  clean, no conflicts. Both sides changed only `GLOSSARY.md`.
- `build-studio-server.ts` is still at exactly 500 non-empty lines. The next line added there breaks the limit.

### Rerun plan and results

| Group | Merge 1 (`71ec60d9f0`; validated before it: tip `8d32777637`) | Merge 2 (`4c24a39ccc`) |
| --- | --- | --- |
| Cheap gates | licensing, hygiene, test catalog, contract dist, module cycles (no new pair; the three review notes already accepted), secret gate, both typechecks, server build: all pass | the same without contract dist: all pass |
| Files resolved by hand | none | none |
| Ticket tests reached by incoming code | the two built-server E2E files (the base reshaped agent packages, which a new instance imports): lifecycle 5 of 5, shutdown 3 of 3 | none: the new commits are run settings and a Codex model list |
| Incoming tests reaching ticket code | `brief-studio-agent-tool-mcp` (tool adapters) and `configured-skill-on-demand-loading` (tool loader): pass | none |
| Also | `tests/architecture`, since both sides move server source: pass | — |

In all 104 tests. One failed first because the clean checkout had no built `brief-studio` package; it passed after that
build. Everything else stands on the commit it passed on. Evidence: `evidence/DEL-01-merge-checks.log`,
`DEL-02-merge-tests.log`, `DEL-03-module-cycles.log`.

## Commit IDs changed before the first push

107 of the branch's commits carried this computer's name in the author address, and one line of
`solution-revision-record.md` carried its home-network address. This repository is public and the branch was unpushed, so
delivery rebuilt the commits: names, messages, dates and trees are the same except that one line. Earlier reports cite
the old IDs; the full map is `evidence/DEL-04-commit-id-map.txt`.

| Cited as | Now |
| --- | --- |
| `43a6ebb553` (delivery package) | `8d32777637` |
| `556e7b04d2` (reviewed source) | `2c9cc776dd` |
| `d64b6d8f88` (tests) | `a92ee2764f` |
| `6d5ade92b9` (round 1 source) | `5cf055824c` |
| `dda247df18` (SR-055) | `5dd7edc084` |

## Left open

- Parts 2 and 3; the Windows check before part 2 is published.
- Follow-ups FU-001 to FU-006 in `follow-ups.md`.
- API/E2E's image builds left 19.9 GB of Docker build cache on this computer; `docker builder prune` reclaims it.
