# Evidence decision DEC-017 (autobyteus-1083), 2027-01-02

Decided by the Solution Designer, on the request of `/api_e2e_engineer` (API-REV-001, CRR-003). Requirements and design don't change. Nothing is dropped, no risk is accepted.

**What I saw at 08:34:** load 26.8 on 10 cores, falling from 33. It comes from the user's video call (Tencent Meeting), Spotlight (`mds_stores`, 97 %), and the
virtual machine of his own Docker node (about 135 %). No heavy test run was in front. Don't touch any of the three.

## 1. Now, without a desktop build

The built server of this branch in an isolated instance (own data folder, HOME and ports), the page served once, one headless browser. That is the real server and the real page; only
the desktop shell is missing. It proves AC-001 to 007, 009 to 012, 014 to 017, 019 to 024 as far as the window and the phone page show them: menu order, missing and old package, list and
states, sending with an app, install, update, broken version and removal through the real `install:app` against that instance, cards, languages, sizes, rows.
The live run belongs here too, since its work is mostly waiting for the model: a real App Builder with two apps of the same name and its link (AC-005, AC-008), a message with files into an existing
conversation (DS-001b), a working team and its deletion (AC-012, AC-013, DS-006). His Claude API key may be used for it, through the test vault; keep the runs few.

## 2. Once, limited: the desktop package for this Mac (arm64) only

It proves what only the package can: it starts with its own server, the page works in the packaged window, `install:app` reaches that instance and the list follows,
one click opens the app, and the steps "Verify bundled Prisma" and "Verify packaged terminal runtime". A short walk, not the whole list again.

Start it when all of these hold; look when you come back to it between checks, no loop:
- the user is in no call (no Tencent Meeting, Zoom, Teams or the like running a meeting);
- no other heavy run of any agent is going;
- the 1-minute load is below 20. If section 1 is finished and only background work (Spotlight, his Docker node) keeps it above, up to 30 is accepted for this one build, because it runs limited.

Limited means: `nice -n 15`, one worker each for V8, uv, rayon and Go, one target, nothing beside it. Stop it if the load passes 50.

## 3. The demo's production build

Its check of operations passed (API-04g). Build it after the desktop package under the same conditions, never beside it.

## If it still can't start

When section 1 is finished and the conditions don't hold, report what is proven and what is open, and tell me; I ask the user for a quiet time. Don't pass the open criteria on as passed.

## Addition, 2027-01-02: test keys and models

The test sharing node is `https://127.0.0.1:29780`; it starts with the installed app's server program (recipe sent to `/api_e2e_engineer`, from ticket 927). AC-005 and AC-008 run with
Claude Opus 5.6, not Codex (weekly allowance); by the vault's key or the user's sign-in, both allowed. Team, files and deletion may use the scripted AGY CLI.

AC-005 and AC-008 had already run when this arrived: real App Builder on Codex, GPT-6.1 Terra, two turns, both passed. Accepted: no requirement names a model, and Claude Opus 5.6 showed the
link and the folder in the App Builder's own evaluation. DS-001b and DS-006 passed with the scripted AGY CLI. Open: the desktop package and the demo's build.

Section 1 is done (09:00). Two failures found (AC-015; AC-014 and AC-016) go to failure-origin review. So the desktop package, the demo's build and the paired phone link (AC-009) run once, on the
corrected source, before the merge and under the same conditions. Still open, not waived. The user is asked for a quiet time then.

09:31, corrected source `91add45702` (CRR-005): the conditions hold (load 8.2; Tencent Meeting open but in no call, by CPU, network and display assertions). The builds may start, one after the other;
the user was told.
