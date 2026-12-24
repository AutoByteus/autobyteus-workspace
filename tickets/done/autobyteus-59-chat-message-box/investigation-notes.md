# Investigation notes: autobyteus-59

- Worktree `autobyteus-worktrees/autobyteus-59-chat-message-box`, branch `codex/autobyteus-59-chat-message-box`, base and target `origin/personal` at 3060fe3960
- Authorities read: requirements-engineering.md, ticket-scope.md, design-principles.md, DESIGN.md (rules on the SDK), TESTING.md, RELEASE.md (Application SDK packages)

| ID | Source | Finding |
| --- | --- | --- |
| E1 | `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts:171` | `grow()` sets the height to `min(scrollHeight, 168)`. `scrollHeight` holds the text and the padding, not the border |
| E2 | `agent-chat-styles.ts:95` | `.abc-input` has a 1 px border and 11 px padding and no `box-sizing`, so it takes the page's |
| E3 | `evidence/measure.mjs.txt`, unchanged source, Chrome headless with visible scrollbars | `border-box` page: 44 px (390: 45 px), content 2 px higher than the box, scrollbar in every state, also empty. Page without it: 90 px for one and two lines, up to 192 px |
| E4 | Same, with the change of SR-001. Valid at 100 % only: Playwright's `deviceScaleFactor` does not round the layout as a real scale does (CRR-001) | Both pages alike: 44, 66, 87, 131 px for 1, 2, 3, 5 lines (390: 45, 68, 92, 138), no scrollbar; 168 px with a scrollbar for 12 lines. Same at 1.1, 1.25 and 2 pixels per point and with two fonts |
| E5 | `git log application-sdk-v0.6.0..origin/personal` on the packages' `src` | One commit, tests only by its title. 0.6.0 is the last published version |

| E6 | CRR-001, API-04, DESK-02 | At a real scale or zoom `scrollHeight`, `offsetHeight` and `clientHeight` are each rounded to whole numbers, while a line is 21.75 px and the border not always 1 px. Their sum can be a fraction too small, and the scrollbar is back |
| E7 | `evidence/SR-002-compare.txt` | The number of lines is a whole number, so it survives the rounding. With `rows` set to it and no height written, the browser works out the height exactly: 0 of 4,992 states wrong in Chrome at 16 real scales, 0 of 1,092 in Firefox |
| E8 | Same | With the scrollbar on while measuring, the text wraps earlier and gets a line too many. The code before this ticket does this too |

`grow()` runs on input, on opening the panel, on dictated words, on a changed draft and after sending. All go through the one function.

Not run by me: Safari's engine with the design of SR-002, a real phone, macOS, Windows.

Applications that were built with an older SDK keep the fault until they are built again.
