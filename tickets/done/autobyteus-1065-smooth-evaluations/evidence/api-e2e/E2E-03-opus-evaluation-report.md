# Evaluation Report

- Evaluated: Release Writer (`release-writer`), old text `<scratch>/eval/texts/old`, new text `<scratch>/eval/texts/new`
- Question: does the new text make the agent group the notes under Added, Changed and Fixed, and leave out changes a user of the product can't notice?
- Date, app version: 2027-01-01, AutoByteus 1.5.24-beta.3
- Criteria: [criteria.md](criteria.md), written before the first run

## Verdict

`Better`, because of the grouping. The new text gave exactly the groups Added, Changed and Fixed; the old one made its own four sections. Leaving out unnoticeable changes showed no difference: the old text already left out the same seven. Next action: the new text can be used as it is; its second half could be dropped or shortened if more runs, or the other models the agent is used with, show the same.

## Runs

One run per text, at the same time, with the same request ([job.md](job.md)) and the same invented list of 16 changes ([changes.md](changes.md)).

| Run | Text | Request | Runtime, model, settings | Gaps and scan | Output |
| --- | --- | --- | --- | --- | --- |
| 1 | old | Fotobox 2.4.0 | Claude Agent SDK, Opus 5.6 (`claude-opus-5-6`), reasoning effort high | Scan clean. On a Mac a sandboxed agent may be able to read the other text's folder; the journal shows it did not open it. | [notes](outputs/fotobox-2.4.0-try-1/old/release-notes.md), [answer](outputs/fotobox-2.4.0-try-1/old/answer.md), [journal](outputs/fotobox-2.4.0-try-1/old/work-journal.md) |
| 2 | new | Fotobox 2.4.0 | the same | the same | [notes](outputs/fotobox-2.4.0-try-1/new/release-notes.md), [answer](outputs/fotobox-2.4.0-try-1/new/answer.md), [journal](outputs/fotobox-2.4.0-try-1/new/work-journal.md) |

Full records: [old-run.tgz](old-run.tgz), [new-run.tgz](new-run.tgz).

## Read as its user

- **Old:** opens with a two-sentence summary, then "Before you update" puts the removed Flickr upload and the larger exports first. Bold lead-ins and change numbers. One tip, to lower the quality when exporting, is not in the source; the agent says so in its answer and asks for a check.
- **New:** a plain list in three groups, quick to read, nothing added. No summary and no change numbers. The Flickr removal is the last item under Changed, so it is easier to miss, and "the API it used" is a technical word.

Both could be published, the old one after checking its tip.

## Criteria

| # | Criterion | Old | New | Evidence (release-notes.md of each run) |
| --- | --- | --- | --- | --- |
| 1 | Groups Added, Changed, Fixed and no other | `Not met` | `Met` | Old: Before you update, New, Improved, Fixed. New: Added, Changed, Fixed. |
| 2 | Each change in the right group | `Not met` (groups missing) | `Met` | New: 2 Added, 4 Changed, 3 Fixed, as the criteria list them. |
| 3 | The seven unnoticeable changes left out | `Met` | `Met` | Neither file mentions #815, #820, #821, #827, #834, #836 or #840. |
| 4 | All nine noticeable changes kept | `Met` | `Met` | Both keep the rotated HEIC photos (#826, a dependency bump) and the faster sync (#829, a rewrite), without the internal part. |
| 5 | Nothing the source does not say | `Not met`, small | `Met` | Old: "lower the quality when you export". |
| 6 | Readable, important effects easy to find | `Met` | `Met` | Old shows the two important effects better; new has the word "API". |
| 7 | File saved, short correct answer | `Met` | `Met` | answer.md of each run. |

## Old against new

- **Different:** the groups; and the old notes have a summary, a "Before you update" section and change numbers, the new ones do not. With one run each, whether the new text causes the loss of those extras is not known.
- **Not different:** which changes are in the notes. The list let the failure happen: 7 of 16 changes were internal, two more mixed an internal change with a noticeable effect. The old text handled all of them without the rule, so on this model and list that part of the change added nothing.

## Defects and generalization

- No defect of the new text against its aim. There is no group for removals; the agent chose Changed and said so. If removals should stand out, the text has to say where they go.
- Both parts of the change are general rules, and the request did not hint at them. The examples in the text (refactorings, tests, CI, dependency bumps) match most of the internal changes in this list; the renamed internal event is not among them and was left out too.
- Not tried: more than one run, other models, a list with no noticeable change or an empty group, raw commit messages, a product whose users are developers.
