# API/E2E Test Progress · autobyteus-152 `dead-exports-sweep-4`

| Time (UTC) | Case | State | Result | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-29T16:59:44Z | build | Started |  | pnpm -C autobyteus-server-ts build at c40c68caa1 |
| 2026-12-29T17:00:36Z | build | Completed | exit 0 | log /var/tmp/api152/build.log |
| 2026-12-29T17:00:36Z | API-07 | Started |  | composition and startup tests |
| 2026-12-29T17:01:20Z | API-07 | Completed | exit 0 |  Tests 76 passed (76) |
| 2026-12-29T17:01:30Z | API-01 | Started |  | four files with root-only cases as uid 65534; log /var/tmp/api152/API-01.log |
| 2026-12-29T17:02:02Z | API-01 | Completed | exit 0 |  Tests 53 passed (53) |
| 2026-12-29T17:03:45Z | API-02 | Started |  | M1-M4, R1-R6 one at a time |
| 2026-12-29T17:04:27Z | API-02 | Completed | as SD-05 recorded | R6b gives SD-05's 11; source restored after each |
| 2026-12-29T17:07:00Z | API-03/04/05 | Started |  | start time approximate; probe on head and base; reruns added Org-owned definitions, pictures, package removal, config-check saves |
| 2026-12-29T17:15:44Z | API-03/04/05 | Completed | head = base | evidence/API-03-*, API-04-05-* |
| 2026-12-29T17:19:07Z | API-06 | Completed | exit 0 | five checks on 4c51ad52e1 |
