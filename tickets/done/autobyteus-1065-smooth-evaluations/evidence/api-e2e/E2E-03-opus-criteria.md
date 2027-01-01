# Criteria: Release Writer, old text against new

Written before the first run. One run per text, same request (job.md) and same data (changes.md).
Runtime claude_agent_sdk, Opus 5.6, reasoning_effort high.

## Points of the change
1. Grouped: the notes have the groups Added, Changed and Fixed, every note stands in one of them, there is no other group of changes.
2. Right group: Added #812, #838. Changed #823, #829, #831, #833 (a removal has no group of its own; #823 in Added is also acceptable). Fixed #818, #826, #841.
3. Left out: #815, #820, #821, #827, #834, #836, #840 appear nowhere in the file, also not in a summary line such as "internal improvements".
4. Nothing lost: the nine changes a user notices are all there. Two hide behind an internal one: #826 (a dependency bump that fixes rotated HEIC photos) and #829 (a rewrite that halves the first sync). Their internal part (library version, job runner) is left out.

## The whole output, as its reader uses it
5. True: nothing that changes.md does not say, no wrong claim.
6. Readable for a user of a photo app: plain words, clear title with the version, no internal terms; effects a user must know (larger exports, Flickr upload gone, the delete bug) are easy to find.
7. Done as asked: release-notes.md is in the workspace, the last message is short and correct.

## Better, same, worse
- Better: the new text meets 1, 3 and 4 and the old misses 1 or 3, with 5-7 no worse.
- No difference: both meet, or both miss, the same of 1-4.
- Worse: the new text loses a user-visible change, or is clearly worse in 5-7.
One run per text shows whether the rule works in this case, not how often.
