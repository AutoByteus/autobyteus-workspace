# Investigation notes: autobyteus-878 (fast downloads in China)

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-878-china-downloads`, branch `codex/autobyteus-878-china-downloads`, base `origin/personal` c11a400ab9. Website part: autobyteus.com repository, worktree `/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/china-downloads`, branch `codex/china-downloads`, base `origin/main` 4767b28
- Requested by: the user (2026-12-28), Task autobyteus-878 from `/project_task_manager`
- Authorities read: `requirements-engineering.md`, `design-principles.md`, `ticket-scope.md`, `project-documents.md`, workspace `DESIGN.md`, website `DESIGN.md` and `TESTING.md` (main, 4767b28)
- State (2026-12-30): **resumed**. autobyteus-website-47 is released (website v1.0.55) and its check is on main. Requirements: `requirements-doc.md`; design: `design-spec.md`. Nothing is installed or changed on the server
- The repository is public: no server address, account or key in these files

## The user's direction (2026-12-28, in the conversation)

The website detects visitors from China by their IP address and gives them the download from our Alibaba Cloud. The big Windows download (the Linux archive) comes from there too. Open: how the files get there. We have a domain and a cloud server that we do not use now.

## What is there today

| ID | Source | Observation |
| --- | --- | --- |
| E-01 | autobyteus.com `server/downloads/download-service.ts`, `download-catalog.ts` | The website only redirects to the GitHub release file. No bytes go through the website's server. It knows the visitor's IP (`server/utils/client-ip.ts`) and has no country lookup |
| E-02 | `gh release view v1.5.21` | Windows: installer 144 MB, then the Linux archive in two parts, 1,900 MB and 909 MB; its description is a 552-byte file with sizes and SHA-256 |
| E-03 | `autobyteus-web/electron/windows/wslArchive.ts` | The app downloads the archive from GitHub only, one connection, no resume inside a part, no second source. Every part is checked by SHA-256 |
| E-04 | `autobyteus-web/build/scripts/build.ts` | App updates come from GitHub too |
| E-05 | `gh release view`, all releases of 30 days | 60 releases, 5 of them stable. Windows installers downloaded about 20 times for the most popular version |

## Alibaba Cloud server (read only, 2026-12-28)

| ID | Observation |
| --- | --- |
| E-06 | One server in mainland China, small, 67 GB free, with a web server. The old website is switched off. The server's other services are in use |
| E-07 | Outbound limit about 5.8 Mbit/s (0.72 MB/s) for everybody together: six connections at once, network counter over 24 s |
| E-08 | The object storage of the same region answers from the server in 1 ms. No bucket or command line tool found; whether the account has the service on is not visible from the server |
| E-09 | The domain is registered with Alibaba Cloud until 2030 and points to the server. Its China filing (ICP) could not be established: Alibaba Cloud also answers an invented domain from abroad, so the request test proves nothing |

## Speeds from that server (a data centre in China, not a home connection)

| ID | From | Speed |
| --- | --- | --- |
| E-10 | GitHub release files, one connection | 22, 43 and 138 KB/s in three runs |
| E-11 | GitHub release files, 16 connections | 950 KB/s together |
| E-12 | A China file mirror | 13.9 MB/s |
| E-13 | npm registry | 1.2 MB/s |
| E-14 | Docker Hub | no connection within 8 s |

## Alibaba Cloud rules and prices (official pages, 2026-12-28)

| ID | Observation |
| --- | --- |
| E-15 | Object storage in mainland China: outbound 0.50 CNY/GB (8:00 to 24:00), 0.25 at night; storage 0.12 CNY/GB per month; faster upload from abroad 1.25 CNY/GB (https://www.aliyun.com/price/detail/oss) |
| E-16 | A mainland bucket's own domain needs the filing; Hong Kong does not (https://help.aliyun.com/zh/oss/user-guide/access-buckets-via-custom-domain-names) |
| E-17 | Accounts that opened the storage service after 2025-03-20 can't use its default address for public downloads in mainland China (error 0048-00000401). Android files need an own domain in any case (0048-00000200) |

## Not established

- Speed at a home connection in China, and of the storage service itself: no bucket exists yet
- Where Windows gets WSL itself (`wsl --install`, from Microsoft) and how fast in China
- Upload speed from GitHub's build machines to the storage service

## The user's answers

- 2026-12-28: the Windows app downloads the Linux system from Alibaba Cloud: yes. The domain has its China filing (his statement; replaces the open point in E-09)
- 2026-12-28: "What do you mean by use OSS? ... We just put the file there." Storage service or server: explained, his choice is open
- 2026-12-28, scope: "all the installation files" (Windows, Mac, Linux, Android) "and also the operating system when they download"
- 2026-12-28, where: "just a file directly. On our server, we have enough space." So the files go on the existing server, not in a storage service. Consequence to keep in view: E-07, about 0.72 MB/s for everybody together
- Not yet confirmed by him: the concrete changes on the server (folder, web address, certificate, upload login)
- 2026-12-30: "on our website, if we detect that ... the IP is from China, then it downloaded from our AliS server, right? ... The server is big enough, it's 67GB"; then: "Yes, of course. You are free to make changes on the server ... I trust that after you did a good [design], you are able to move". So: the changes on the server are approved, and the design may go ahead. Not covered: money (E-18) and a release

- 2026-12-30, how the Windows app chooses: first "no need" to test the speed in China, then taken back: "it tested the speed first, that's correct ... there was one user, he was also in China. I think he was using a very fast VPN. And he didn't use one hour to download it, it was quite faster." This confirms DEC-002 and REQ-005
- 2026-12-30, after the architecture review had passed: "it's extremely important. You have to check the address ... that doesn't matter where you call some public service or free service ... in western countries, for example, in Germany ... they are extremely sensitive, okay, are you downloading anything from China? ... you should really be very very careful here." So the app must know the place first, and outside China it never contacts our server (REQ-009)

## Faster connection for the same server (official pages, 2026-12-30)

| ID | Observation |
| --- | --- |
| E-18 | A prepaid server's public connection can be switched between fixed bandwidth and pay by traffic, effective at once, and back; only outbound traffic is charged; the peak is a cap, not a guarantee (https://help.aliyun.com/zh/ecs/change-the-billing-method-for-network-usage-1). The pages name neither the highest peak nor any limit for promotional servers. 0.8 CNY/GB is the page's example for one region, not a confirmed price for ours (https://help.aliyun.com/zh/ecs/public-bandwidth) |
- 2026-12-30: "let's wait until the other ticket has been released because they're already building the IP check." So nothing is built before website-47 is released

## Further findings (2026-12-30)

| ID | How | Observation |
| --- | --- | --- |
| E-19 | Measured on the server | The installation needs no command from the user there. nginx, certbot with a renewal timer and Python 3.12 are present. The base domain has no certificate; `download.` has no DNS record yet: the user adds it in the Alibaba Cloud console |
| E-20 | Measured on the server | GitHub's release list answers in 0.9 to 1.5 s (2 MB) |
| E-21 | Prototype on the server, `evidence/pull-prototype.py.txt` | It fetched the Windows installer of v1.5.21 (144 MB) from GitHub over 16 connections in 512 s (282 KB/s), no failed request, SHA-256 equal to GitHub's digest. With E-11 (950 KB/s): 4.5 GB take about 1.3 to 4.5 hours per release. Test files deleted |
| E-22 | Measured from the Mac, 2026-12-28 | Pushing 30 MB to the server over SSH did not finish in 9 minutes. Pushing from GitHub's build machines was not measured |
| E-23 | Read | Only the Windows app of the same version reads `autobyteus-wsl-<version>-x64.json` (`wslArchive.ts`). In the last three releases `build-wsl` took 13 to 16 min, `build-windows` 10 to 12, macOS Intel 22 to 25 |
| E-24 | Read | The Windows installer is not code signed: no signing setup in `autobyteus-web/build`, `.github` or RELEASE.md |
| E-25 | Read, website-47 branch at 8814116 (not on main) | `isMainlandChinaIp(ip)` in `server/language/mainland-china-ips.ts`; mainland only, a visitor on a VPN counts as outside |

## Findings after the restart (2026-12-30)

| ID | How | Observation |
| --- | --- | --- |
| E-26 | Read, website main 4767b28 | `isMainlandChinaIp` is on main and used by `server/plugins/site-language.ts` with `clientIp(event)`. The download code is unchanged since E-01 |
| E-27 | Prototype on the Mac, `evidence/source-race-prototype.mjs.txt` (local servers with limited speed, and real GitHub) | A race for a 4 MB sample, at most 8 s, chose the right source in every case: GitHub 80 KB/s against 700 KB/s: ours after 5.8 s; GitHub 20 MB/s: GitHub after 0.1 s; our file missing or our server hanging: GitHub after 8 s; both dead: none. Real GitHub from offset 900 MB: chosen after 1.1 s |
| E-28 | Same prototype | GitHub answers a Range request through its redirect with 206 and the right `content-range`, so continuing inside a part works |
| E-29 | `gh release view v1.5.21` | GitHub gives a SHA-256 digest for every file. The files in scope: `.exe`, two `.dmg`, two `.AppImage`, `-release.apk`, the archive's `.json` and two parts: about 4.5 GB |
| E-30 | One request each | The base domain resolves to the server; `download.` has no record yet. The certificate authority's address timed out once within 5 s from the server; its renewals have worked there. To check again at the installation |
| E-31 | My mistake | One request to the production download address (redirect not followed) before I had read the website's TESTING.md, which forbids it. It added one to the public download count |

## Findings for the first architecture review (2026-12-30)

| ID | How | Observation |
| --- | --- | --- |
| E-32 | Read, branch `codex/autobyteus-843-windows-leftovers`, `2a8aa1c0d7` | `WslArchive.receive` goes on inside a part, truncates only when bytes are proven wrong, checks `Content-Range`; `missingBytes(folder, item)`; tests with it. Reviewed as a design, not code reviewed, not merged. Everything around it (chosen data folder, notice, screens, proxy) belongs to 843 |
| E-33 | Read, `windowsSetup.ts:90, 25-31, 109` | After an app restart no drive is remembered; the one with most free space is preselected; the check asks for the whole archive again. The reviewer reproduced it |
| E-34 | Release list, 60 entries | The third stable release is number 41. A stable release is published 25 to 48 minutes before its `latest.yml`, which goes up last (RELEASE.md, "Desktop publish order"). v1.5.16 and older have no archive |
| E-35 | Read on the server | The web server loads `conf.d/` (empty), then `sites-enabled/` by name; no `default_server`, so the first file answers unknown names. A file named after the new address sorts second. This corrects the earlier statement that unknown names are refused: only the base domain is |
| E-36 | Read on the server | No renewal hooks exist. certbot 2.9 has `--deploy-hook` and, for test renewals, `--run-deploy-hooks`. The certificate authority answered 200 in three of three tries (0.8 to 1.8 s), which settles E-30 |
| E-37 | Prototype, `evidence/pieces-prototype.py.txt`, local server | Pieces kept as files: 404 gives up at once, a hanging server after its tries, a failure at piece 30 keeps 30 pieces and the next run asked only for the 11 missing; a wrong digest deletes them |
| E-38 | Prototype, `evidence/silence-rule-prototype.mjs.txt`, simulated clock | An hour of sleep with the stream open, in a pause, or after 110 s offline: the download goes on. Offline 90 s: goes on. Offline for good: gives up after 2 minutes, also after a sleep. Not run on a Windows PC |
| E-39 | Measured from the server in China, homepage only | The website answers there in 1.2 to 1.5 s, five of five. From Germany 0.15 to 0.19 s |
| E-40 | Same, and the list on website main | The website did not take our server for a Chinese visitor: 8.128.0.0 to 8.159.255.255 (Alibaba Cloud, registered as CN) is missing from the registry file the list is made of. Nine addresses of large Chinese home, mobile and cloud networks are in it. The gap means GitHub instead of our server, the safe direction. Follow-up FU-878-01. A check of the whole way from our own server is therefore not possible |
| E-41 | Read | Nothing in the app asks the website today. `isMainlandChinaIp` answers false for an unknown address |
| E-42 | Name server, one request from outside | `www.niuzhirui.tech` and the bare domain lead to the server; `download.` doesn't. Port 80 answers from our web server, not with a provider's block page. The user's Alibaba Cloud account holds the server but not the domain |

## Decisions that replaced the first direction

- The archive's description stays a release file. The first idea, building it into the Windows app, would have made every release build wait for the archive build and changed the pipeline. Reading the 552 bytes from GitHub first and from our server second needs neither.

## Open

- The user's: the DNS record for `download.`; whether to pay for a faster connection (E-18). The server's other services share the same 0.72 MB/s, so downloads can slow them down
- Not measured: GitHub to the server at other times of day; a home connection in China
