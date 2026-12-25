# Requirements — autobyteus-951: connecting a phone over AutoByteus VPN

## Document Status
- Status: `Draft`. DEC-001 needs the user.
- Current solution revision ID: N/A (first baseline follows DEC-001)
- Requested by: `/project_task_manager`, from the user's request
- Requirements owner: Solution Designer. Date: 2026-12-25

## Problem And Desired Outcome
- Problem: in the user's first trial the phone needed two apps and two look-alike codes. He scanned the wrong one, and no message told him what to do next.
- Desired outcome, his words: "also configure for my phone. Just scan, that's it."
- Success: a person who has never seen it connects a phone without help and without scanning a wrong code.

## Decisions
| ID | Question | Options | Recommendation and reasoning | Owner | State |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | How does the phone get onto the VPN? | A: AutoByteus on the phone brings WireGuard itself: one app, one code, one scan. B: the WireGuard app stays; one code that both apps understand, and a page that always shows the next step | A. It removes the cause (two apps), not only the confusing texts; the phone's own VPN stays free for another app. Proven in a test app on both systems (F-7). It costs more work, needs a new phone app version, and only AutoByteus uses the VPN, not the phone's other apps. It changes the Task's scope ("no new VPN functions") | Needs user | Open |
