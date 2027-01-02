# Handoff: Provider Organizations In The Key Vault

| | |
| --- | --- |
| Task | autobyteus-1097, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (part A of autobyteus-937). Requested by the Project Task Manager |
| Result | `Architecture Design Complete`, SR-019, 2027-01-02 |
| Size, risk | `Large`, `High`: the Key Vault's record and two usage tables are converted, and the contract between nodes changes |
| Next | Independent architecture review, then implementation |
| Worktree, branch | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-937-spend-budgets`, `codex/autobyteus-937-spend-budgets` |
| Base, target | `origin/personal` at 6db0e7a26c, its newest commit today; target `origin/personal` |

## What is asked

At a provider, a key belongs to an organization. The organization has a label and a lasting ID; its key can be exchanged or removed, so an expired key is exchanged without losing anything. The stored vault and the stored usage are converted, with a backup. Budgets are part B, a later Task, and are not built here.

## Approval

The founder, 2027-01-02, in the Solution Designer's conversation: "now you will review the UI validates the logical consistencies, whether your data model actually can drive the business correctly ... if you don't find any problem, it's one automatic approval from my side. And then you can start your task." He was told that this is taken as a yes to the pages, the conversion and building; he has not objected. He has not seen the technical design; the Task does not ask for that.

## What to look at first

1. **The conversion adds and never replaces.** New record `vault.provider-organizations`, new column `provider_organization_id`; `vault.keyrings` and `key_id` stay as the backup and are read by no current code. A record of a wrong form would close the whole vault, other secrets included.
2. **The December migration `20261220_label_saved_keys` is frozen now.** It writes through live code today, which this change would bend.
3. **`NodeKeyrings.open()` reads the own record before the connection**, so an unconverted vault is named as such and not as corrupt.
4. **One transaction** writes the new record and the connection's new field.

## Open risks

- After the merge, live tests need the founder's test node on this version (`DESIGN.md` rule 9: one version). Updating it is his decision. This ticket's checks use built nodes and invented keys.
- The design branch also holds part B. The design spec's "Pages" says what to take.
- The Product Team merges its design when the founder has looked at the pages. A wish of his would come back to the Solution Designer as a requirement change.

## Constraints

Invented data and test keys only, never his real keys, token data, nodes or settings. No key is printed, logged or committed. Test servers start under `env -i` with an allowlist. One heavy run at a time. No release without his word.

## Documents, in this folder

`requirements-doc.md` (part A is the approved scope), `data-contract.md` (sections 1, 2, 5, 7), `design-spec.md`, `investigation-notes.md` (A-01 to A-14 for the architecture), `solution-revision-record.md`, `follow-ups.md` (FU-001, not urgent), `prototype/`. Design pages, with the final specification, word list and pictures (`ui-ux-spec.md`, `ui-copy.md`, `visual-references/` at eaa23a5e, each row marked A or B): branch `design/spend-budgets-937` of the design repository, worktree `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/spend-budgets-937`.

Reviews: architecture review round 1, ARCH-REV-001, Fail with AR-001 to AR-004 (`design-review-report.md`). All four are answered in SR-018; round 2, ARCH-REV-002, Pass. SR-019 then answers IMP-F-001 of the implementation engineer: AC-114 is about a healthy vault, and damaged storage closes the vault as today. No app code is written yet; this clarification is to be reviewed.
