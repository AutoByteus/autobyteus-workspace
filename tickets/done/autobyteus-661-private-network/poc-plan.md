# Proof-of-concept plan 2a — autobyteus-661 (Private Network, Tailscale first; local network)

Purpose: prove what the prototypes could not, before the build Tasks that depend on it (T-2, T-4, T-5, T-6). Run by
the Solution Designer's team within autobyteus-661, only on devices the founder names, never on his real nodes or `~/.autobyteus`.

## Devices (founder to confirm)

| Device | Role in the proof | What is installed (removed afterwards) |
| --- | --- | --- |
| This MacBook Pro (`normys-macbook-pro`) | node A, the desktop | a test AutoByteus instance (own data folder and port); the probe network program |
| `ryan-ai-linux` (Ubuntu 26.04, x86_64, Docker 29.8.1 without sudo, 150 GB free, Tailscale 1.104.7, avahi active) | node B; also a second desktop (it runs the AutoByteus desktop AppImage) for the relay check on Linux | a test node in its own Docker container on unused ports (not 8001/8002/6080/6081/5908/5909/9228/9229/29695), its own container and volume names |
| Xiaomi phone (`xiaomi-civi-5-pro`) | phone | nothing new: its Tailscale app; a browser |
| (no second computer needed) | local discovery between this Mac and `ryan-ai-linux`: both on 192.168.2.0/24 (Mac reached it via 192.168.2.124; avahi active there) | test nodes above |

The test machines join the founder's tailnet (`ryan.zheng.work@`) as extra machines named `abx-test-*`. They are removed from the tailnet at the end.

## Checks

| # | Check | Pass when | Requirement |
| --- | --- | --- | --- |
| 1 | Sign in with Tailscale (login link) on A and B | both joined as their own machines; the Mac's Tailscale app unchanged | REQ-001/002 |
| 2 | Device approval (if the tailnet requires it), key expiry (short expiry on a test key) | the states are reported, not silent failures | REQ-015 |
| 3 | Machine list and who-is, incl. a machine shared from another account | account / "shared by" reported as designed | REQ-004/016 |
| 4 | Caller hand-over: A's node receives B's requests with the right machine | caller matches; a local process cannot forge it | REQ-003 |
| 5 | Desktop relay in Electron: PAC only for listed addresses, proxy login | A's window opens B by its private address; `ryan-ai-linux`'s existing address via the system Tailscale still works (DIRECT) | REQ-010, AR-004 |
| 6 | Pairing over the tailnet (one click), signed requests incl. the streamed provider relay and the run view | works; refusals as in contract §5 | REQ-006/007 |
| 7 | Phone on home Wi-Fi and on mobile data | opens the test node; phone access works | REQ-011 |
| 8 | Network changes: A from Wi-Fi to a phone hotspot; restart of A and B | rejoin by themselves; pairing works | REQ-013 |
| 9 | Remove B from the tailnet | B's calls refused within a minute | REQ-009 |
| 10 | Tailnet access rules blocking test nodes (a temporary rule, if the founder agrees) | reported as blocked for known nodes | REQ-017 |
| 11 | Local discovery on one LAN between two computers; Wi-Fi with client isolation if available | found within seconds; withdrawn when off; fallback by address | REQ-018/019 |
| 12 | Windows hand-over on a GitHub Actions Windows runner (no founder device) | named pipe hand-over works | AR-005 |

## Safety

- No keys or codes in chat or logs. Auth keys, if used, are created by the founder and kept out of the record.
- Nothing listens on the public internet.
- His real nodes, his `~/.autobyteus` and his Tailscale app settings are untouched.
- Every test machine is removed from the tailnet at the end, and every test container and folder is deleted.

## Result

A report in this ticket: each check pass/fail with evidence. A failed check goes back into the design (escalation trigger) before the dependent build Task starts.

## Survey of ryan-ai-linux (2026-11-27, read-only, by its Computer Use Operator via cross-node delegation)

- Ubuntu 26.04, x86_64 (the network program build `linux-x64`); Docker 29.8.1, the user `ryan-ai` runs docker without sudo; 150 GB free on `/`.
- The founder's real nodes there (untouched): the desktop app's embedded node on `0.0.0.0:29695` (AppImage), and Docker nodes `autobyteus-server-0`/`-1` (`autobyteus/autobyteus-server:beta`) published on 8001/8002 (and 6080/6081, 5908/5909, 9228/9229) on all interfaces.
- Tailscale 1.104.7 (`ryan-ai-linux`, 100.100.151.112); outbound HTTPS to github.com and controlplane.tailscale.com: 200.
- Interfaces: `wlp10s0` 192.168.2.124/24 (the same LAN as this Mac), `docker0`, `tailscale0`; avahi-daemon active.

