# API/E2E coverage investigation — autobyteus-792 Part A

## Investigation meta and authority

API-REV-001, 2026-12-13, initial round requested by /implementation_engineer. **Small / Low, direct** (design and IR-001 agree); no independent architecture or code review selected, no prior result, finding or base refresh. This is the active investigation. T = tickets/in-progress/autobyteus-792-windows-computer-engine on codex/autobyteus-792-windows-computer-engine, superrepo a357cf33a6. X = the autobyteus-792-stamp-read worktree of autobyteus-extensions, branch codex/autobyteus-792-stamp-read, 9784eb741cf048fd11589029e6c7c284486cfa9d on 43c5911aff.

Read T/requirements-doc.md **Part A only** (approved in SR-001 within the founder's direction), investigation-notes.md, solution-revision-record.md, design-spec.md, implementation-handoff-request.md, implementation-handoff.md including clean cut and persisted data, and implementation-revision-record.md IR-001. Former 819 is this fix. The draft Windows brief (product-design-brief.md), hardware facts, user flows and open decisions are Part B, not approval to build or test Windows. Leave this ticket open. No catalog, publication or release.

## Supported scenarios, changed behavior and boundaries

| Use / requirement | Changed executable boundary | Required observation |
|---|---|---|
| UC-A1 / REQ-A1, AC-A1 | package install (also Update), status and actions.start → readStamp → real filesystem before any provisioning | Non-ENOENT errors, malformed JSON and other unknown shapes give the same reason and no cleanup, command or download. No generic swallowing of later machine errors. |
| UC-A3 / both, AC-A2 | setup/clearUnfinished and C-D data | ENOENT or a non-array pins object with no image key still means set up again. A present invalid image is not 770. Fresh setup takes every pin. |
| UC-A2 / REQ-A2, AC-A3 | installed pins → selection, local download/cache, replacement and stamp | Missing unchanged archives cause no fetch, changed engine alone is fetched. A replacing marker still forces retry; keep the original image, disk and unchanged programs. |
| All / AC-A4 | source bound and package contract | Only X/computer-engine/server/index.mjs and X/tests/computer-engine.test.mjs. At most 600 effective lines. No change to C-2 actions, description, contract 4 or C-D schema. |

**Transition:** current stamp directly usable, no migration. Only the existing 770 discard/rebuild case remains in addition to true absence. The version boundary and atomic writer are unchanged. No old reader to retain, recovery command or repair feature. An unreadable record is not an absent record. Escalate a need for a new field or runtime change outside the package to design.

## Execution discovery and coverage decisions

- Superrepo AGENTS.md and TESTING.md (same blob as e69fa6cbb3, rechecked applicable sections): isolated data, verify negative behavior, reuse by exercised path, one worker, clean up only owned fixtures. No closer testing guide. The independent extensions repository has no AGENTS.md or TESTING*.md; the ticket invokes the workspace guideline. X/README.md §§ Computer Engine and Tests, package.json, .github/workflows/release-extension.yml, scripts/pack.mjs and tests/computer-engine.test.mjs specify Node 22, no dependencies, node --test and a local packer. No workspace build input, new import, shared foundation or release job changed. Only T records in the superrepo; this is not a superrepo software integration. No server, TS, browser, shell, login, node API, real VM, provider, signing or PC action. README's “no valid stamp” and “every pin” wording needs delivery sync; not the behavioral authority.
- Checked the actual two-file diff, test preconditions and assertions, other stamp/absence expectations in X/tests and the workspace engine E2Es, and IMP-01…04. **Still Valid:** X/tests/computer-engine.test.mjs initial setup, interrupted setup, changed, unchanged and failed updates, 770, engine role, start/stop, and IR-001's three new regressions including list failure. The former malformed→notSetUp expectations have already been replaced. No stale test found. CLI folder is layout.cli = data/docker, not a literal data/cli. No new durable case, rewrite or removal needed. Keep scripted tools: the protection is decided before any VM command.
- **Temporary executable probe only:** one compound recovery sequence using the packed module and existing scripted fixture. Permission and content failures, retry markers and archive selection are already individually durable. Close the remaining cross-step question (same machine usable once access returns with unchanged archives unavailable), without maintaining a parallel fixture or simulating an actual owner's data loss.

## Planned cases

| ID | Kind / input | Purpose |
|---|---|---|
| IMP-01 | Reused negative control | Prior behavior only: wrong EISDIR failure and unnecessary download. |
| IMP-02 | Reused exact X commit | Full extensions tests including non-root mode 000, invalid shapes, command log, first setup, 770 and downloads. No repeat of passing cases. |
| IMP-03 | Reused exact X commit + diff inspection | Syntax, size, scope, C-2 and C-D. |
| IMP-04 / A-ART | Reused then rerun for added records | Licensing and tracked path hygiene after staging new ticket evidence only. |
| A-REC | Targeted packed-package probe | Pack locally in temporary storage; verify bytes and contract; exercise stamp fault and recovery with a kept disk sentinel. Require zero machine calls, no partial cleanup, unchanged identities and successful retry/start without unchanged archives. |

Use an empty temporary HOME and short TMPDIR, scripted limactl and docker, test pins only. No real clients, services, ports, network or credentials needed. Keep value-free output and probe under T/evidence. Verify no scratch roots remain and X is unchanged. No known infeasible check in Part A. Ticket documents: api-e2e-execution-coverage-report.md, api-e2e-test-progress.md and api-e2e-revision-record.md.
