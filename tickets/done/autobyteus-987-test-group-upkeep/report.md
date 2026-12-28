# Do we only reuse the test groups? (autobyteus-987)

**Yes. The groups are used and added to, but nobody re-cuts them. It has not made testing slower overall so far, but one group already needs splitting.**

## What we found

- **Never re-cut.** The catalog had 65 groups two weeks ago and has 66 now. None was split, merged or removed.
- **One group is no longer logical.** "Runtimes: availability" grew from 61 to 86 test files. 23 of the 25 new files are about two other features: runtime accounts and runtime installs. Each should have become its own group.
- **Why.** The rules say where a new test goes. No rule asks whether the group still makes sense, the automatic check cannot see it, and the reviewer does not look for it.

## What it costs today

- **Test time per ticket is lower than before the catalog:** a median of 35 minutes, down from 46.
- **It has risen since 24 December,** to 71 minutes. The tickets were also much larger, which is at least part of the reason. We could not tell whether the groups add to it.
- **The groups are too wide to run whole.** A ticket picks about a quarter of all tests, then engineers choose files by hand. In autobyteus-687 a group was picked but one of its folders was never run, so failing tests there stayed hidden for several rounds.

## Options

1. **Leave it.** No cost now; new features keep piling into old groups.
2. **Make it part of normal work, and fix the one bad group now (recommended).**
3. **Re-cut the whole catalog.** A lot of file moves for little gain: 97% of the tests that tickets changed were in the groups they picked.

## What option 2 means

- **Rule:** when a ticket adds tests to a group, the implementation engineer asks whether the group is still one feature. If not, they split it in that ticket. The code reviewer checks the answer.
- **Signal:** the API/E2E engineer reports a picked group when only a small part of it mattered.
- **First split:** runtime accounts and runtime installs become their own groups, and the Claude and Codex client tests move to the Claude and Codex groups.

Evidence and limits: `investigation-notes.md`.
