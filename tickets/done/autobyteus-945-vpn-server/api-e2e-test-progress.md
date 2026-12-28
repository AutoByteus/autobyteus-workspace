# API/E2E Test Progress — autobyteus-945

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- My clones: `/private/tmp/945-api.lTDZya/{ws,ext,ts}`; lab state under the same folder

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 12-24 19:36:20 | API-10 | Started | - | fresh export of cc20fff3ef (code = 286e4de772) built with Dockerfile.monorepo in my VM; log /private/tmp/945-api.lTDZya/api-10-build.log |
| 12-24 19:43:55 | API-10 | Completed | Pass | image 1.5.21-beta.5 arm64 built, 0 errors; evidence/API-10-server-image.txt |
| 12-24 19:44:21 | API-11 | Started | - | fresh clone /private/tmp/945-api.lTDZya/fresh at cc20fff3ef, release commands, env -i; log /private/tmp/945-api.lTDZya/api-11-build.log |
| 12-24 19:44:29 | API-12 | Started | - | launcher vpn in lab VM with image localhost:5000/autobyteus-server:945-api |
| 12-24 19:45:17 | API-12 | Completed | Pass | codes printed, 10.94.0.1:8000, UDP 51820 published, no interface/tun; evidence/API-12-launcher-vpn-clean-server.txt |
| 12-24 19:45:17 | API-13 | Started | - | vpn again on the running node; port-taken and existing-node part runs with API-14 |
| 12-24 19:46:37 | API-16 | Started | - | UDP 51820 dropped in the lab VM; node B joins with the first code |
| 12-24 19:47:32 | API-16 | Completed | Pass | NO_ANSWER after 8 s naming port 51820; same code joins in 1 s after opening; evidence/API-16-join-port-closed.txt |
| 12-24 19:47:43 | API-19 | Started | - | file for a computer from the server's page action; kernel WireGuard wg-quick in netns outside |
| 12-24 19:48:39 | API-19 | Completed | Pass | silent to unknown packets; file joins, reaches both nodes, port 8000 only; removal cuts off in 1 s; evidence/API-19-wireguard-file.txt |
| 12-24 19:49:13 | API-20 | Started | - | 20 docker restarts of autobyteus-server-0; node B + idle file computer; restarts.sh in VM, output /private/tmp/945-api.lTDZya/api-20.txt |
| 12-24 19:51:23 | API-11 | Completed | Pass | install, build, hygiene, licensing, prisma and terminal-runtime checks pass; signing policy Not Tested (runner secret); evidence/API-11-desktop-build.txt |
| 12-24 20:07:34 | API-20 | Completed | Pass | 20/20 linked <=2.2 s after node health; file computer handshake 4 s after container start (5/5); 5 min pause: back in 3 s; evidence/API-20-restarts-and-sleep.txt |
| 12-24 20:07:34 | API-15 | Started | - | node-0 address set to the VM's 192.168.64.35 with vpn --address; then the isolated desktop app joins |
| 12-24 20:11:52 | API-15 | Completed | Pass | joined, added server by access code at 10.94.0.1:8000 through the app's relay, node window controls it, paired server and node B; evidence/API-15-* |
| 12-24 20:12:00 | API-17 | Started | - | server window > Phone Setup; emulator-5590 with official WireGuard 1.0.20260315 and my debug AutoByteus build |
| 12-24 20:19:59 | API-17 | Completed | Pass | one tap connected; 404 for devices not just added; phone back 1 s after health in 5/5 restarts |
| 12-24 20:25:51 | API-21 | Checkpoint | Fail | vpn after page port change: exit 1 'turned off' (start race); 7 of 8 more from a stopped node fail; rerun on a running node works |
| 12-24 20:29:11 | API-21 | Completed | Pass | connected Mac moved to 51830 by itself; off computer named Old address and back with New code under its name; vpn republish failure recorded as API-29 |
| 12-24 20:29:35 | API-29 | Completed | Fail | vpn on a node it has to start exits 1 'AutoByteus VPN is turned off on this node.' (8 of 9 starts); evidence API-21-vpn-command-start-race.txt |
| 12-24 20:32:51 | API-27 | Checkpoint | - | a Docker node ignores AUTOBYTEUS_WSL_NETWORKING (design D-13), so node C could not stand in for the Windows app; AC-014 runs on the desktop app's own node |
| 12-24 20:34:57 | API-23 | Checkpoint | - | used and wrong codes refused; no code or key in any log; expired code check after 20:52 |
| 12-24 20:45:31 | API-18 | Completed | Pass | new code renews the phone under its row; old key refused on the same path; app reconnects without pairing |
| 12-24 21:00:23 | API-31 | Completed | Fail | after 'is back on your VPN', Manage Nodes then Phone Setup makes another renewal code unpressed and cuts the phone off (2 of 2); way tabs trigger it too; evidence API-31-renew-code-repeats.txt |
| 12-24 21:03:58 | API-27 | Completed | Pass | Windows-mode app: no Start and the sentence, start refused CANNOT_START, join behind NAT works; nat and mirrored |
| 12-24 21:03:58 | API-28 | Completed | Pass | phone on the VPN reached the joined computer through the server with its usual code (nat); mirrored tabs as elsewhere |
| 12-24 21:04:25 | API-30 | Started | - | member node, main window; program renamed and killed, then Phone Setup opened, then restored |
| 12-24 21:05:16 | API-30 | Completed | Pass | not-ready line while the program cannot run; usable 3 s after it can, nothing pressed |
| 12-24 21:05:38 | API-23 | Completed | Pass | expired code refused CODE_EXPIRED; used and wrong refused; no code or key in any log |
| 12-24 21:05:45 | API-26 | Started | - | server window > VPN page: remove the paired phone |
| 12-24 21:07:59 | API-26 | Completed | Pass | removed phone cut off within 3 s; not in Connected phones; History says Revoked |
| 12-24 21:09:29 | API-02 | Completed | Pass | 61 files, 600 tests |
| 12-24 21:09:29 | API-08 | Completed | Pass | no new reciprocal pair; test catalog OK (3741 files, 66 groups) |
| 12-24 21:09:29 | API-01 | Completed | Pass | reused IMP-19: it ran the settings group at a875668f5f and no settings code changed since |
| 12-24 21:09:50 | API-13 | Started | - | VM: UDP 51820 held by another program; vpn, then --port |
| 12-24 21:10:23 | API-14 | Started | - | VM: node made by the base launcher, then vpn (port held), then --port |
| 12-24 21:10:52 | API-13 | Completed | Pass | held port: refused with the --port message, nothing changed; --port 51821 works and is kept |
| 12-24 21:10:52 | API-14 | Completed | Pass | base launcher node upgraded by vpn: data, volumes, backend port and owner token kept |
| 12-24 21:11:55 | API-25 | Started | - | member app (joined): install Tailscale stand-in, switch to it, then back to AutoByteus VPN |
| 12-24 21:15:44 | API-25 | Completed | Pass | switch to Tailscale stand-in and back; times out to the VPN when not signed in; visible default restored |
| 12-24 21:15:50 | API-22 | Started | - | server page: set domain name with update address; then move the server; time node B back |
| 12-24 21:18:13 | API-22 | Checkpoint | - | my first stand-in public address was private (rejected by the program, rightly); now 203.0.113.10 on the VM loopback |
| 12-24 21:28:28 | API-32 | Started | - | address back from the unresolvable name to 192.168.64.35; watch the Mac member |
| 12-24 21:30:17 | API-22 | Completed | Pass | name updated 38 s after the move; node B back 8 s after losing the old address |
| 12-24 21:30:17 | API-32 | Completed | - | a computer that cannot resolve the new name stays cut off even after the address is corrected; requirement question for the Solution Designer |
| 12-24 21:31:19 | API-24 | Started | - | own macOS VM api945-mac (throwaway clone): desktop build, Install, Start, join from the Linux lab; firewall on |
| 12-24 22:01:29 | API-24 | Completed | Fail | AC-001 holds (no password, no interface). Firewall on: macOS asks to allow autobyteus-vpn at the first join; join fails unanswered; page help does not name it (design Risks row) |
| 12-24 23:53:33 | API-10 | Started | - | round 2: server image from 9040f2c0ea (git archive without tickets/) with Dockerfile.monorepo in the lab VM |
| 12-25 00:01:49 | API-10 | Completed | Pass | image autobyteus-server:945-head cfd7b637d41b built, exit 0; evidence/API-10-r2-server-image.txt |
| 12-25 00:01:49 | API-11 | Started | - | fresh clone at 9040f2c0ea, frozen install, release job's mac arm64 build |
| 12-25 00:02:01 | API-12 | Started | - | vpn on a clean server (new launcher, real Docker), computer name studio-server; API-33 name check follows on the same node |
| 12-25 00:03:44 | API-12 | Completed | Pass | clean server: join code, access code, UDP port line, exit 0; no tun device; evidence/API-12-r2-vpn-clean-server.txt |
| 12-25 00:03:44 | API-33 | Started | - | member joined: server shown as studio-server; still to do: phone, container made anew |
| 12-25 00:04:51 | API-35 | Started | - | negative control: round 1's program 69d9606 in the member, same wrong name, same router |
| 12-25 00:11:49 | API-35 | Completed | Pass | old program 69d9606 cut off 5 s after the wrong name and still 3 min after the correction; probes from unused addresses dropped |
| 12-25 00:12:13 | API-11 | Completed | Pass | BUILD_DONE, prisma and terminal runtime PASS; signing policy not tested (no identity); evidence/API-11-r2-desktop-build.txt |
| 12-25 00:15:10 | API-32 | Started | - | AC-016 through the server's real page (desktop window of studio-server): wrong name vpm.lab.test, member behind home-lan on 316b242 |
| 12-25 00:21:52 | API-29 | Started | - | vpn after the port was changed on the page (51820 -> 51830), then on a stopped node, repeated |
| 12-25 00:25:58 | API-32 | Completed | Pass | stays/returns over the old address (7 s), after restart (13 s), with new port after vpn (6 s); corrected name taken by itself; evidence/API-32-r2-wrong-name.txt |
| 12-25 00:26:09 | API-22 | Started | - | domain update ticked on the page (provider other, stand-in update address), then the server's public address moves 203.0.113.10 -> .20 |
| 12-25 00:30:13 | API-22 | Completed | Pass | update accepted 16 s after the move, member back after 21 s at .20; evidence/API-22-r2-server-moves.txt |
| 12-25 00:30:13 | API-20 | Started | - | 5 restarts of the server container, joined node idle, timed |
| 12-25 00:32:39 | API-20 | Completed | Pass | 5 of 5, connected within 1.6 s of health; evidence/API-20-r2-restarts.txt |
| 12-25 00:34:25 | API-29 | Completed | Pass | after port change: exit 0; stopped node: 10/10 exit 0; node answers starting then running; evidence/API-29-r2-vpn-start.txt |
| 12-25 00:34:31 | API-14 | Started | - | node made by the launcher of 480382a1bb, then vpn with this launcher |
| 12-25 00:34:50 | API-14 | Completed | Pass | data, volumes and port kept; hostname studio-server; evidence/API-14-r2-launcher-upgrade.txt |
| 12-25 00:34:50 | API-33 | Checkpoint | - | made anew (vpn port change; upgrade): container hostname studio-server, member still shows studio-server; phone part next |
| 12-25 00:37:24 | API-31 | Started | - | Add a phone / New code on the server's pages, real WireGuard app on the emulator; requests recorded from the window |
| 12-25 00:44:45 | API-30 | Started | - | VPN program made unable to run, Phone Setup opened, program restored |
| 12-25 00:44:45 | API-31 | Completed | Pass | New code and Add a phone: 1 request per press, 0 on 30 leave-and-return steps; phone 200 over VPN; evidence to be written |
| 12-25 00:46:10 | API-30 | Completed | Pass | says why while missing; usable 4 s after restore; no request; evidence/API-30-r2-* |
| 12-25 00:46:10 | API-33 | Completed | Pass | studio-server on the joined node and in the phone offer, also after the container was made anew; evidence/API-33-* |
| 12-25 00:46:20 | API-23 | Started | - | scan this round's node and extension logs for codes, keys and the domain password |
| 12-25 00:47:21 | API-23 | Completed | Pass | no code, key or password in either node's logs |
| 12-25 00:47:39 | API-24 | Started | - | macOS VM 945-r2-mac, firewall on: Install, Start, note, Don't Allow, help, allow, join, reopen, zh-CN |
| 12-25 00:52:43 | API-24 | Checkpoint | - | installed, firewall on, Start: note has the Mac sentence, help names the path; address set to guest LAN; first join now |
| 12-25 00:57:22 | API-24 | Checkpoint | - | Deny, join refused; help's path shows Block; set Allow; joined 4 s after second Join; now quit and reopen |
| 12-25 01:00:25 | API-24 | Completed | Pass | note from Start, help path leads to the Block entry, Allow, joined, no second question on reopen, zh-CN |
| 12-25 01:00:25 | API-34 | Started | - | same Mac: publish 1.0.1 with program 0.1.1, press Update, watch for a second firewall question and whether the second computer stays away |
| 12-25 01:05:51 | API-34 | Completed | Pass | arm64: no second question; new-source-port call allowed by the stored rule |
| 12-25 01:06:14 | API-36 | Started | - | Intel (unsigned x86_64 under Rosetta) builds: allow the first, update to the second, call in |
| 12-25 01:09:32 | API-36 | Completed | Pass | unsigned build replaced at the same path: no second question (Rosetta stand-in) |
| 12-25 01:11:10 | API-21 | Started | - | rerun: member.go changed; lab member connected, isolated app off at the port change |
| 12-25 01:14:35 | API-21 | Completed | Pass | connected one back 2 s after vpn; off one named, rejoined with a new code under its name |
| 12-25 01:16:30 | API-37 | Started | - | PowerShell launcher cases with pwsh 7.7.1 on the fake Docker |
| 12-25 01:18:46 | API-37 | Completed | Pass | 26 of 26 with pwsh 7.7.1, including --hostname from COMPUTERNAME |
| 12-25 01:21:23 | API-38 | Started | - | AC-005's 20-crash test and the new-port test on 316b242 |
| 12-25 01:22:00 | API-38 | Completed | Pass | 20 crash restarts: both back within 1.12 s; new-port test passes |
