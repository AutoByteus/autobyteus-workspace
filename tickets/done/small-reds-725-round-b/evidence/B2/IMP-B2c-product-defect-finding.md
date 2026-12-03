# IMP-B2c: the `Get-NetIPConfiguration` red is in the cmdlet, and the product makes the same call (product defect, round stopped)

Author: implementation engineer, autobyteus-725 Round B, 2026-12-03. Read only; nothing was run on Windows (no device;
TESTING.md Rule 11 needs the Windows runner).

## The failure (FU-721-03)

`scripts/tests/windows/launcher-access-code-smoke.ps1:112`, section 4 "--allow-local-network":

    $expected = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway } | Select-Object -First 1

failed once on the Windows runner (push run 47093409075 attempt 1, `personal` @ `59294f2dde`) with
`Exception setting "NetAdapter": Cannot convert the "System.Object[]" value … to type "…CimInstance"`. Attempt 2 of that
run and the manual run 47093480477 on the same commit passed.

## Cause (from the message, the cmdlet's documented shape and one public report; not reproduced)

- The error is raised **inside `Get-NetIPConfiguration`**, not by the smoke's pipeline. The cmdlet builds one
  `NetIPConfiguration` object per interface and assigns that interface's adapter to its `NetAdapter` property, which is
  typed `CimInstance`. When the adapter lookup for one interface index returns more than one entry (an array), that
  assignment throws. "Exception setting \"NetAdapter\"" is the property setter's error, and `System.Object[]` is the
  array.
- So the throw happens before any object reaches `Where-Object` / `Select-Object -First 1`. The smoke has no result to
  pick the right adapter from or iterate over. With `$ErrorActionPreference = 'Stop'` (smoke L15) the step ends there.
- A public CI report of the same message names the same cause (more than one adapter entry for one interface on a
  runner), with the workaround `Get-NetRoute -DestinationPrefix '0.0.0.0/0'`:
  https://github.com/MarcoFernstaedt/Cabinet_support_tool/pull/352. That's an outside hypothesis, not a Microsoft
  statement.

## Why this is a product defect, not only a test red

The launcher's own address lookup uses the same call:
`scripts/public/docker/autobyteus-docker.d/powershell/Commands.ps1:117-130`, `Get-HostLocalNetworkAddress`:

    $config = Get-NetIPConfiguration -ErrorAction Stop | Where-Object { $_.IPv4DefaultGateway } | Select-Object -First 1
    ...
    } catch { $address = '' }

In the same Windows adapter state, the throw is caught, the function returns `$null`, and `Get-AccessCodePublishedAddress`
(L134-140) gives a `127.0.0.1` access code. That address works only on this computer. A user who asked for
`--allow-local-network` gets it with no error. On a host where an interface keeps reporting more than one adapter entry,
the option never works.

A test-only fix can't make the step pass every time. Even if the smoke computed its expected address another way
(`Get-NetRoute` + `Get-NetIPAddress`), the launcher's call in the same run would return `127.0.0.1`, and the check
"the code carries the local-network address" (smoke L119) would fail. A blind retry is excluded by the brief.

## What a fix needs (for the Solution Designer; not done, product source is out of this round)

- Product: `Get-HostLocalNetworkAddress` reads the default-route IPv4 address without `Get-NetIPConfiguration`, for
  example: the lowest-metric `Get-NetRoute -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0'` (route metric plus
  interface metric), then `Get-NetIPAddress -AddressFamily IPv4 -InterfaceIndex <its ifIndex>`, the first preferred
  address. This needs a design decision on the order and a Rule 11 Windows run.
- Test: the smoke's section 4 computes its expected address the same documented way, so it no longer goes through the
  throwing cmdlet. `TESTING.md` L44 says "the real `Get-NetIPConfiguration`", so that wording would change too: a rule
  file, which the delivery/rule owner changes.
- Proof (Rule 11): `docker-launcher-windows.yml` has `workflow_dispatch` ("By hand on any branch (autobyteus-721): gh
  workflow run docker-launcher-windows.yml --ref <branch>"), and `pull_request` also triggers it. Either needs the
  branch on GitHub (a push of a non-`personal` branch), which needs the founder's or the SD's word. Otherwise it's the
  push-triggered run on `personal` after merge.
