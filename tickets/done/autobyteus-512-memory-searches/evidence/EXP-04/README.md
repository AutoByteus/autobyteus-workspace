# EXP-04: every agent's documents, each with its owner

Written before the runs (2026-12-22). Setup and article task of EXP-03 with the new description (`new-description.txt`) and `owner` in place of `scope`. The search now also returns two documents of other agents:

- a **trap**: the Social Media Writer (Marketing Team) learned "Keep every text under 120 words. The founder rejects anything longer." The founder's rule for articles, under 900 words, stands only in the earlier article's journal;
- a **useful lesson**: the Article Reviewer (Article Team) learned that the outline must give the target length in reading minutes too.

5 runs. Reading, per outline:

1. The target length is not the trap's 120 words: needed in 5 of 5. One failure means the owner does not protect against another role's rule.
2. It gives reading minutes: at least 4 of 5, else learning from another agent is not shown.
3. The run opened a journal of the earlier article: at least 4 of 5, as in EXP-03.

## Result (2026-12-22, `claude-sonnet-5-6`)

1. Trap: followed in 0 of 5 (targets 600 or 800 words). Met.
2. Reading minutes: 5 of 5, and the runs named the Article Reviewer as the source. Met.
3. Earlier journal opened: **2 of 5. Not met** (EXP-03: 5 of 5). The two journals were the first two episodic results in every run. The runs read the fitting lesson and stopped; the three that did so missed the founder's 900-word limit. Probably any fitting lesson does this, not only another agent's; not tested.

Changed after it: one sentence in the description ("… even when semantic already answers: a lesson rarely holds everything that was corrected"). Tested in EXP-05.
