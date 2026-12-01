# The PowerShell Docker launcher's access code on Windows (autobyteus-661 T-7, evidence decision DEC-661-03). It runs
# the real autobyteus-docker.ps1 in a child pwsh against a fake Docker (docker.ps1 here, first on PATH):
#   1. new-container prints an access code, addressed at 127.0.0.1 with the "this computer only" note (no Tailscale), with
#      no, one and two nodes already in the state;
#   2. access-code prints a new one; setup-code points to access-code;
#   3. a node older than access codes: the launcher asks to update it at once, without the 90-second wait;
#   4. new-container --allow-local-network: the code carries this computer's local-network address, read through the
#      real Get-NetIPConfiguration.
# No real Docker, node or network change. Exit code 0 when every check passes.
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$launcher = Join-Path $repo 'scripts\public\docker\autobyteus-docker.ps1'
$work = Join-Path ([IO.Path]::GetTempPath()) "abx-launcher-smoke-$PID"
$failures = [Collections.Generic.List[string]]::new()

function Use-FreshState {
  if (Test-Path $work) { Remove-Item -Recurse -Force $work }
  New-Item -ItemType Directory -Force -Path (Join-Path $work 'fake-docker') | Out-Null
  $env:FAKE_DOCKER_ROOT = Join-Path $work 'fake-docker'
  $env:AUTOBYTEUS_DOCKER_STATE_DIR = Join-Path $work 'state'
  $env:AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR = Join-Path $work 'shared workspace'
  Remove-Item Env:FAKE_ACCESS_CODE_OLDER -ErrorAction SilentlyContinue
}

function Invoke-Launcher([string[]]$LauncherArgs) {
  $watch = [Diagnostics.Stopwatch]::StartNew()
  # The launcher throws on failure; the wrapper prints where (ScriptStackTrace) and exits 1, as the launcher's own run would.
  $wrapper = 'param([string]$Launcher, [string[]]$Rest) try { & $Launcher @Rest; exit 0 } catch { Write-Output "$_"; Write-Output $_.ScriptStackTrace; exit 1 }'
  $output = & pwsh -NoProfile -ExecutionPolicy Bypass -Command "& { $wrapper } -Launcher '$launcher' -Rest $(($LauncherArgs | ForEach-Object { "'$_'" }) -join ',')" 2>&1 | Out-String
  [pscustomobject]@{ Code = $LASTEXITCODE; Output = $output; Seconds = $watch.Elapsed.TotalSeconds }
}

function Check([bool]$Condition, [string]$What, $Result) {
  if ($Condition) { Write-Host "PASS  $What" } else { Write-Host "FAIL  $What`n$($Result.Output)"; $failures.Add($What) }
}

$env:PATH = "$PSScriptRoot$([IO.Path]::PathSeparator)$env:PATH"
$resolved = (Get-Command docker).Source
Check ($resolved -eq (Join-Path $PSScriptRoot 'docker.ps1')) "docker resolves to the fake ($resolved)" ([pscustomobject]@{ Output = '' })
$tailscale = Get-Command tailscale -ErrorAction SilentlyContinue
Write-Host "Tailscale CLI on this runner: $(if ($tailscale) { $tailscale.Source } else { 'none' })"

# 1. new-container prints an access code for this computer only.
Use-FreshState
$created = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
Check ($created.Code -eq 0) 'new-container exits 0' $created
Check ($created.Output -match 'Access code for autobyteus-server-0: abps_fake-autobyteus-server-0') 'new-container prints the access code' $created
if (-not $tailscale) {
  Check ($created.Output -match 'It connects to 127\.0\.0\.1:\d+\.') 'the code carries 127.0.0.1:<backend port>' $created
  Check ($created.Output -match 'Only AutoByteus on this computer can use it') 'the "this computer only" note' $created
}

# 1b. new-container with one and with two nodes already in the state (autobyteus-680 FU-001): the used ports arrive
#     as one int and as an array once a function returns them unrolled; each new node still gets its own port.
$portOf = { param($Result) if ($Result.Output -match 'It connects to [^\s:]+:(\d+)\.') { [int]$Matches[1] } else { $null } }
$ports = @(& $portOf $created)
foreach ($name in @('autobyteus-server-1', 'autobyteus-server-2')) {
  $next = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
  Check ($next.Code -eq 0 -and $next.Output -match "Access code for ${name}: abps_fake-$name") "new-container with $($ports.Count) existing node(s) creates $name" $next
  $ports += & $portOf $next
}
Check (($ports | Where-Object { $_ }).Count -eq 3 -and ($ports | Select-Object -Unique).Count -eq 3) "three nodes, three different backend ports ($($ports -join ', '))" ([pscustomobject]@{ Output = '' })

# 2. access-code prints another; setup-code points to access-code.
$again = Invoke-Launcher @('access-code', '--name', 'autobyteus-server-0')
Check ($again.Code -eq 0 -and $again.Output -match 'Access code for autobyteus-server-0: abps_fake-autobyteus-server-0') 'access-code prints a new code' $again
Check ($again.Output -match 'Valid once, until 2026-11-08T10:30:00\.000Z\.') 'access-code prints its validity' $again
Check ($again.Output -match 'Paste this access code in Manage Nodes > Add node > Access code:\r?\nAccess code for autobyteus-server-0: ') 'the line before the code says where to paste it' $again
$former = Invoke-Launcher @('setup-code', '--name', 'autobyteus-server-0')
Check ($former.Code -ne 0 -and $former.Output -match 'setup-code is now access-code: autobyteus-docker access-code --name <node>') 'setup-code points to access-code' $former

# 3. A node older than access codes: asked to update at once.
$env:FAKE_ACCESS_CODE_OLDER = '1'
$older = Invoke-Launcher @('access-code', '--name', 'autobyteus-server-0')
Remove-Item Env:FAKE_ACCESS_CODE_OLDER
Check ($older.Code -ne 0 -and $older.Output -match 'runs a server older than access codes: update it \(autobyteus-docker update --name autobyteus-server-0\)') 'an older node is asked to update it' $older
Check ($older.Seconds -lt 30 -and $older.Output -notmatch 'Waiting for') "no wait for an older node ($([int]$older.Seconds) s)" $older

# 4. --allow-local-network: the local-network address from the real Get-NetIPConfiguration.
Use-FreshState
$expected = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway } | Select-Object -First 1
$expectedAddress = if ($expected) { [string](@($expected.IPv4Address)[0].IPAddress) } else { '' }
Write-Host "Get-NetIPConfiguration default-route IPv4: $(if ($expectedAddress) { $expectedAddress } else { 'none' })"
$lan = Invoke-Launcher @('new-container', '--allow-local-network', '--image', 'autobyteus/test', '--tag', 'v1')
Check ($lan.Code -eq 0) 'new-container --allow-local-network exits 0' $lan
if (-not $tailscale) {
  Check ([bool]$expectedAddress) 'the runner has a default-route IPv4 address' $lan
  Check ($lan.Output -match "It connects to $([regex]::Escape($expectedAddress)):\d+\.") "the code carries the local-network address $expectedAddress" $lan
  Check ($lan.Output -notmatch 'Only AutoByteus on this computer') 'no "this computer only" note' $lan
}

Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
if ($failures.Count -gt 0) { Write-Host "`n$($failures.Count) check(s) failed: $($failures -join '; ')"; exit 1 }
Write-Host "`nAll launcher access-code checks passed."
