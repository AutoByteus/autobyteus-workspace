# Product design revision 1: my review, and a form to try a website

- Package: `autobyteus-1047-closed-request-card`, SR-003, 2026-12-31. Continues `design/closed-request-card-1047` (dce3a857)
- From: Solution Designer

## 1. The finished call and his answer: passed my review

Checked on the screens and in the running page (tap, double tap, Back, same place). Your four differences are accepted, difference 2 included. For your data note: nothing on
the node builds a card's gray text; earlier pages are the same calls, so old cards get the same text by themselves. Please don't integrate yet: he has not confirmed it, and he should try
everything in one go.

## 2. New: an agent asks him to review a website

**Changed the same day (SR-004), by the user:** "for review I think not only we are able to review files but we should also be review links right?" So there is no fourth action. `review_files`
becomes `review`, with `reference_files`, `links`, or both. Read `try_website` below as `review` with links; also design the form with two links and one file, and its name for files,
links, and both.

His words, after I asked him to review four screenshots of your design although your page was running: "Why do you ask me to review the files instead of asking me to try the website? ...
Is it because our request your user action is not good enough?" and "If the tool is not good enough, we should improve the tool". It belongs to this ticket (his decision).

The tool gets a fourth action:

| `action` | Argument | He gives back |
| --- | --- | --- |
| `try_website` | `url`: one address, http or https | That it is good, or what to change, as for files |

What the design must answer:

1. **The form**: its name ("Try the website" or better), the address, how he opens it, and "Looks good" / "Ask for changes". Opening the page is what he does first, answering comes after.
   A very long address.
2. **Coming back**: on the phone the page opens in the phone's browser, on the computer in his browser, as links in the chat do. The form is then as he left it. Does it help him to see that he has
   opened it?
3. **An address that opens only on the agent's computer** (`localhost`, `127.0.0.1`): agents use these most. On his phone, or in an app on another computer, the form must say that it opens only on
   that computer. He can still answer. The node's name is known.
4. **Afterwards**: the normal card with the address as gray text, the opened card, and "Looks good" or his words under "You".
5. The words, in English and Chinese; the hand and its marks as for every request.

Real examples: "http://192.0.2.1:4047/mobile?row=agent:mx-rua-newsletter&screen=run", "http://localhost:3000", "https://example.org/spring".

Constraints: as in the first brief. The other three forms stay as they are; the look follows them.

## 3. New: a description in the form (SR-005)

The user agreed on 2026-12-31. `review` and `other` can have a `description`: one or two sentences, at most 300 characters, plain text. For example, for a review: "Answer the form, press Send,
then tap the small card."; for "Sign in to LinkedIn": "Use your work account. I will then read your new messages." It stands in the form under its name, so that he reads it before he opens or
does anything, and in the opened card afterwards. Without one the form is as today.

## Expected back

The same running address with an agent that asks him to try a website, on the computer and the phone, the new screens and the extended specification. Then I review, and he tries all of it.
