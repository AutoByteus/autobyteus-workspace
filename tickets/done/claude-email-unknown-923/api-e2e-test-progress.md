# API/E2E Test Progress

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 05:59 | API-02 | Started | — |  |
| 05:59 | API-02 | Completed | Pass | key: api_key without email; no sign-in: signed out; login token: oauth_token without email; isolated, no dialog |
| 05:59 | API-06 | Started | — |  |
| 06:01 | API-03 | Started | server and phone page builds first |  |
| 06:03 | API-03 | Completed | Pass | base check: Email unknown on both screens; fixed: email on both, same node data |
| 06:03 | API-04 | Completed | Pass | not signed in, Sign in on desktop, then email; sign-in ended shown |
| 06:04 | API-05 | Started | — |  |
| 06:04 | API-07 | Started | — |  |
| 06:05 | API-07 | Completed | Pass | real auth login starts the same with and without a made-up key; sandboxed, never completed |
| 06:05 | API-05 | Completed | Pass | installed Claude behind the node: base check Email unknown, fixed Not signed in + Sign in |
| 06:06 | API-06 | Completed | Pass | gates pass; server others 181 passed, only NAS-86 |
