# One Testing Approach Everywhere: Proposal (autobyteus-839)

For the founder's decision. Nothing in the three repositories changes until he approves.

## The idea in one paragraph

The main product's approach (autobyteus-823) has three parts:
- **a test catalog**: tests grouped by the feature they prove;
- **the same steps for every ticket**: investigate the change's impact, pick the groups it reaches plus a search for every renamed or removed name, record the plan;
- **one rule for whole suites**: run one only for a stated reason.

The team's role skills already follow these steps automatically in any repository whose TESTING.md has a catalog. So giving Lead Radar, Proofline and the website a catalog, in the same format and with the same words, is what makes the agents test the same way everywhere. No skill change is needed.

What differs is only **what runs**. Where a whole layer takes seconds, it keeps running whole. Picking the groups still decides which tests to change, add or remove. Groups choose what runs only in the slow layers.

## What each repository gets (the same in all three)

1. **`TEST-CATALOG.md`** at the repository root, in the main product's format. Each group has an id, a title, what it proves, when it is needed, where its code lives and its folders. An `others` group (whole-repository checks) runs on every ticket. A short "Changes that reach other features" list is added where a repository has such links.
2. **Tests in their group's folder.** A folder holds only one group's tests, and a new test goes into its group's folder. Layer folders stay where the test runners need them, with group folders inside: for example `tests/browser/homepage-downloads/` on the website. Only moves, with no test deleted or changed in what it asserts:
   - Lead Radar: about 21 files;
   - Proofline: about 24 files;
   - the website: about 41 files.
3. **A catalog check inside the normal test command.** It is a test in `others` that fails when a test file sits in no group's folder or a catalog line is wrong. It runs wherever the repository's tests already run (`npm test` / `yarn test`, and CI where there is one), so there is no new command to remember.
4. **TESTING.md additions, in the main product's words:**
   - "Choosing the path" steps 1–4;
   - "Using the test catalog";
   - "Keeping the catalog true";
   - "Expand only for a stated reason";
   - the repository's own line on which layers run whole.

   Everything else in each TESTING.md stays: setup, layers, credentials, rules.

## Per repository: what runs

| Repository | Test files | Fast layers (measured on this Mac) | Proposal for the fast layers | Slow layers | Proposal for the slow layers |
| --- | --- | --- | --- | --- | --- |
| **Lead Radar** | 21 (16 unit, 5 real-node) | typecheck 3 s, `npm test` 4 s (CI job about 25 s) | **Run all** on every change, as today | Real-node suites on a built AutoByteus server: the main one 24 tests in about 4 min, plus the browser, phone, deletion and upgrade suites (about 1 min or more each) | **By picked group**, replacing today's "the real-node suite for any change under `src/backend/`"; every suite still runs once per release candidate |
| **Proofline** | 24 (23 in `npm test`, 1 live) | `npm test` 17 s (CI job about 70 s) | **Run all** on every change, as today | Node journey and link probes (about 5–8 min each), the gated live suite | **By picked group**; once per release candidate stays |
| **Website** | 41, plus 7 output validators | typecheck 6 s, unit 14 s, build 12 s + built-server 29 s | **Run all** on every change (under about a minute together) | **Browser layer: 26 min** (9 files, three browsers); 8 of the 9 files are homepage features | **By picked group.** A change outside the homepage runs only its own group's browser file, or none; a homepage change runs only the homepage groups it reaches. The Docker image, Nginx, speed and memory checks keep their existing "when" rules |

## What it gives and what it costs

- **Same way of working everywhere.** Agents get the same steps, the same plan sections, the same rule for where a new test goes, and the same check.
- **Time saved:** mostly on the website, where today the 26-minute browser layer is the only way to prove a visible change. In Lead Radar and Proofline the saving is minutes per ticket on the gated suites. Their fast layers stay "run all", because picking would save seconds.
- **Cost:** one small ticket per repository. Each moves the files, writes the catalog, adds the check and adds the TESTING.md sections. All three merge to `main`, with no release and no deployment.
- **What it can miss:** the same as in the main product. A failure caused by the environment, or a link no feature or name shows, is not found by picking. The gap check and "Expand only for a stated reason" stay for those, and whole runs once per release candidate stay as they are.

## Decision needed

Approve this approach for all three repositories: the catalog with tests in group folders, the check inside the normal test command, the TESTING.md sections in the main product's words, fast layers run whole, and slow layers chosen by group. Changes after approval:
- the team writes the three catalogs and moves the tests;
- each repository's TESTING.md gets the sections above;
- everything merges to each `main`, with no release.
