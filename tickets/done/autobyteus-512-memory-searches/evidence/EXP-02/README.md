# EXP-02: EXP-01 with the product's file access

Written before the runs (2026-12-22). Same task, prompt, model, arms, stub, measures and reading as [EXP-01](../EXP-01/README.md): new is better if at least 3 more of 5 runs open a journal of the earlier article.

Two corrections: the agent is given only its two semantic folders (as `preparedSemanticMemoryFolders` does), and the node has 410 runs instead of 10. A file tool can still read a journal by its path.

## Result (2026-12-22, Claude Code, `claude-sonnet-5-6`)

| | searched memory | opened an earlier journal |
| --- | --- | --- |
| old description | 2 of 5 | 2 of 5 |
| new description | 5 of 5 | 5 of 5 |

- The criterion is met, exactly at its edge (3 more of 5). Every run that opened a journal followed at least 3 of the 4 corrections (word check); the 3 old runs that did not search followed 1 or 2.
- In the new arm every run searched before it did anything else.
- `pastWorkOf` was used in none of the 10 new-description runs (EXP-01 and EXP-02): the predecessor was already in the first results.
- Limits: one synthetic task, one model, 5 runs per arm, a word-match stub instead of the real search.
