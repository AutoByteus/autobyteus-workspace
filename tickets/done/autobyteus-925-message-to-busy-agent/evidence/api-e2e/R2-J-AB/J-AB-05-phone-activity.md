# R2 J-AB-05  AutoByteus on the phone-size Activity page (AC-011)
command: node phone.mjs <run id of J-AB-04 run 3> <screenshot base> (the script kept in J-CL/J-CL-04-phone-probe.md, with this instance's ports)
commit: a95655a730   environment: headless Chrome 390x844, time zone UTC, paired through Phone Access to isolated instance iso-57670-62f4   date: 2026-12-24

## What to look for
- The moved command of run AB4R3 is listed under Background tasks: Stopped, signal SIGTERM, 'Started 05:07 PM'.
- Its real start is 17:07:55.779Z (the stored result's startedAt); it was moved at 17:09:03.865Z. The page shows the real start.

## Activity page text and values read from the page
--- activity page
Activity
BACKGROUND TASKS
1 ended
python3 -c "import time; [(print('tick', i, flush=True), time.sleep(1)) for i in range(1, 301)]; print('ALL-DONE-AB4R3')"
Stopped
signal SIGTERM
Started 05:07 PM
System instructions
AutoByteus-supplied · AutoByteus configured system prompt
Captured Dec 24, 2026, 5:07:53 PM · 8418 characters
AVAILABLE
run_bash
python3 -c "import time; [(print('tick', i, flush=True), time.sleep(1)) for i in range(1, 301)]; print('ALL-DONE-AB4R3')"
run_bash
kill -- -42477 2>/dev/null || true python3 -c "import time; [(print('tick', i, flush=True), time.sleep(1)) for i in range(1, 6)]; print('ALL-DONE-AB4R3')"
started lines: ["Started 05:07 PM"]
status: ["stopped"]
