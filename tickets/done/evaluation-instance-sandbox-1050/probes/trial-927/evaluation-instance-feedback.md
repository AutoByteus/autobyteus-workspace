# Evaluation instances: what I experienced, and how to isolate them

From: Agent Package Creator, 2026-12-31. For: the Software Engineering Team that built `start_evaluation_instance`.
AutoByteus 1.5.22 on an Apple silicon Mac, Claude Code 2.1.356 (Claude Code).

**Used for:** Task autobyteus-agents-6: about 20 instances, each with the whole Software Engineering Team on a small test project, old agent text against new.

## What works well

- One call starts an instance, one stops it. Every instance started, and every stop worked.
- The agents use the runtime accounts and keys of this node: nothing to set up. **This must stay.**
- Own data per instance; the full run records are there to read.

## Problem 1, the important one: the runs are not isolated from each other

The data is separate. The agents' commands are not: they run on the same Mac as the same user, so they share the list of running programs and all folders.

What happened: the test project says "one heavy test at a time", as real projects do. So a careful tester ran `ps` and `lsof`, saw the test programs of another instance's run, and waited for it.

- 3 runs were lost: all three testers waited for the other run, two read its scripts, one its project folder.
- Testers also saw command lines and folder names of the user's own programs. I found no secret in the transcripts.
- Since then I run one test at a time. What could run side by side now runs one after another, 5 to 25 minutes each.

## Smaller problems

| Problem | What I had to do | Wish |
| --- | --- | --- |
| No sign that a team is finished: idle can also mean waiting | a script that reads the transcripts for the handoff that ends the run | a run can be given an end condition, or the instance reports "handed off to X" |
| An instance without activity is deleted after 60 minutes, also one that has not been used yet | start instances late, in small groups | the time counts from the first run, or can be set |
| No queue, no saving at the end; a stop deletes everything | own scripts for prepare, queue, save, scan, clean up | "run these, one after another or side by side, and keep the records in this folder" |
| Files that agents and Claude Code write to `/private/tmp` stay after the stop | delete them by hand, or the next run finds them | a temporary folder per instance, removed with it |

## The blocker for isolation: the Claude sign-in

A computer with AutoByteus (`create_computer`) isolates well, and its model calls go through the host node. But for a Claude subscription the relay needs a token from `claude setup-token`, which the user has to create and store himself. The user finds this too inconvenient; it is why evaluation instances run directly on the Mac.

**What we need: isolated, and still with the sign-in that is already on the Mac, with nothing for the user to do.**

## Two ways I see

### A. Keep the instance on the Mac and lock only the commands (tried, works in a small test)

Claude Code has a built-in sandbox for its shell commands. Claude itself stays outside, with the normal sign-in; what it starts is locked in. I ran `claude -p` twice with this and the Mac's existing sign-in:

```json
{"sandbox":{"enabled":true,"autoAllowBashIfSandboxed":true,"allowUnsandboxedCommands":false,
 "filesystem":{"denyRead":["<folders of other runs>","<the user's projects>"]}}}
```

| Tried inside | Result |
| --- | --- |
| sign-in | works, no token |
| `ps` | "Operation not permitted" |
| `pgrep` | "Cannot get process list" |
| `lsof` | shows nothing |
| read a denied folder | "Operation not permitted" |
| run `node` | works |
| start a local web server and call it | no connection. Not clear whether the sandbox forbids it or it started too slowly |

Open points:

- Local servers must work, or most real tests cannot run. Look for the sandbox's setting for local ports.
- Claude's Read, Edit and Write tools run outside this sandbox ([documentation](https://code.claude.com/docs/en/sandboxing)); they need deny rules for the same folders.
- Its documentation says it is no security boundary. For keeping test runs apart that is enough; for agents nobody trusts it is not.
- Codex, Grok and the others need their own equivalent. I did not look at them.
- Two runs that use the same port still collide.

A plain macOS profile (`sandbox-exec` with "allow default") was not enough: `pgrep` still listed all programs.

### B. Run the instance in a closed computer and let the relay read the Mac's own Claude sign-in

For Codex and Grok the relay already reads the login on this Mac for each call and never renews it. If it could do the same for Claude, `setup-token` would not be needed, and the closed computer would be a complete solution.

Not checked, and needed first:

- whether the relay can read Claude's sign-in on macOS without a password question, and the accounts AutoByteus manages itself;
- it expires after some hours; Claude Code renews it when it is used on the Mac. The relay must not renew it, or one of the two becomes invalid;
- whether Anthropic accepts the call this way, and whether its terms allow it (login tokens are off by default for that reason, ticket 581);
- limits of a computer: 6 GB each, 4 at a time, Linux only, and the request arrives as a Task instead of a user message.

## My recommendation

Start with A: it needs no new sign-in, little memory, and the first test worked. The first thing to find out is whether local servers work in it. Check B's first two points beside it, because B isolates completely and for every runtime.

**Done when:** two instances run the same scenario at the same time; in each, `ps`, `pgrep` and `lsof` show nothing of the other or of the user, and the other's folder cannot be read; the user did nothing for the sign-in.
