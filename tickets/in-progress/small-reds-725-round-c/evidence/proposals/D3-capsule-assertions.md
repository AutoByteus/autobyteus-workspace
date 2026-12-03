# D3 (REQ-C6): the probe's capsule assertions predate AGY's skill links. A proposal for the SD's decision.

Author: implementation engineer, 2026-12-03.

**Decided: option (a)** (the SD's DEC-C6 / SR-004, 2026-12-03). It is built on the branch.

## What I found

- The probe's precondition (L45) is fixed on the branch: the two principle links are checked in the skill's
  `references/` folder. Against today's package (`autobyteus-agents` @ `919c284`), both are links, and both resolve inside
  the Team, to `shared/design-examples.md` and `shared/design-principles.md`.
- The Team lookup also drifted. The package renamed "Product Design & Prototyping Team" to **"Product Team"**
  (`autobyteus-agents` `a3f0699`), so the probe would stop at `Imported Team unavailable` next. Changed on the branch.
  The member counts are still **6, 2, 6** (team-config.json members: Software Engineering 6, Product 2, STORM 6), so
  the 14-agent tree check is unchanged.
- **The capsule assertions no longer match the product.** Since `e5edfafdfd` (2026-10-01, "fix(agy): link skills into the
  run capsule"), AGY links each skill folder into `<capsule>/.agents/skills/<name>` (`agy-configured-skill-linker.ts:103-104`),
  with "no walk, fingerprint or copy". The probe still expects a copied snapshot:
  - L80 `${name} was not ordinary capsule file`: `lstat(<capsule>/.agents/skills/solution-designer/references/<name>)`
    passes through the directory link and lands on the source's own link, so `isFile()` is false. It **fails right after
    the precondition fix.**
  - L80 `capsule bytes differ from source` and L98 `snapshot changed after restore` describe the removed copy.
  - The comment at L83 ("the approved restore contract keeps the checked run-start skill snapshot") is stale for the same
    reason.
- The precondition failure hid this since 2026-10-01: the probe has not reached these lines since then.

## Proposal (what each assertion becomes; the intent of each is kept)

| Today (copy design) | Proposed (link design, e5edfafdfd) |
|---|---|
| capsule `…/<name>` is an ordinary file, not a link | the capsule's `.agents/skills/solution-designer` is a **directory link** whose realpath is the source skill folder's realpath |
| capsule bytes' sha256 = source sha256 | reading `…/solution-designer/<name>` through the capsule gives the source's sha256 (the agent sees the shared principles) |
| source link not mutated | unchanged (the source principle links are still links) |
| after restore: capsule file still the snapshot bytes | after restore: the capsule link still resolves to the source skill folder and reads the same sha256 (no snapshot claim) |
| manifest lists `solution-designer`; workspace unchanged | unchanged |

Evidence fields follow: `copiedLinks` becomes `linkedSkill: {capsuleLink: true, realPath, sha256 per file}`, and
`restore.sameSnapshot` becomes `restore.sameLink`.

## The decision asked

- (a) Change the capsule assertions as above, inside D3. It's a test-only change that follows an approved product change.
- (b) Keep them as they are. The live run then fails at L80 after the precondition, and that goes in the result as a
  known probe drift.
