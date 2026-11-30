# THROWAWAY PROOF for autobyteus-680 (never merged; the permanent Windows smoke arrives with 661). Derived from 661's
# launcher-access-code-smoke.ps1, reduced to origin/personal's new-container. It runs the real autobyteus-docker.ps1 in a
# child shell (LAUNCHER_SHELL: pwsh or powershell, the Windows PowerShell 5.1 the launcher's install shim uses) against a
# fake Docker (docker.ps1 here, first on PATH), with no, one and two managed nodes already in the state:
#   new-container exits 0, prints no "null-valued expression", prints the node's setup code, and picks a port no other
#   node holds. No real Docker, node or network change. Exit code 0 when every check passes.
$ErrorActionPreference = 'Stop'
$shell = if ($env:LAUNCHER_SHELL) { $env:LAUNCHER_SHELL } else { 'pwsh' }
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$launcher = Join-Path $repo 'scripts\public\docker\autobyteus-docker.ps1'
$work = Join-Path ([IO.Path]::GetTempPath()) "abx-680-smoke-$PID"
$failures = [Collections.Generic.List[string]]::new()

function Invoke-Launcher([string[]]$LauncherArgs) {
  # The launcher throws on failure; the wrapper prints where (ScriptStackTrace) and exits 1, as the launcher's own run would.
  $wrapper = 'param([string]$Launcher, [string[]]$Rest) try { & $Launcher @Rest; exit 0 } catch { Write-Output "$_"; Write-Output $_.ScriptStackTrace; exit 1 }'
  $output = & $shell -NoProfile -ExecutionPolicy Bypass -Command "& { $wrapper } -Launcher '$launcher' -Rest $(($LauncherArgs | ForEach-Object { "'$_'" }) -join ',')" 2>&1 | Out-String
  [pscustomobject]@{ Code = $LASTEXITCODE; Output = $output }
}

function Check([bool]$Condition, [string]$What, $Result) {
  if ($Condition) { Write-Host "PASS  $What" } else { Write-Host "FAIL  $What`n$($Result.Output)"; $failures.Add($What) }
}

function Get-BackendPort([string]$NodeName) {
  $path = Join-Path $env:AUTOBYTEUS_DOCKER_STATE_DIR "nodes\$NodeName.json"
  if (-not (Test-Path $path)) { return 0 }
  [int](Get-Content -Raw $path | ConvertFrom-Json).backendPort
}

if (Test-Path $work) { Remove-Item -Recurse -Force $work }
New-Item -ItemType Directory -Force -Path (Join-Path $work 'fake-docker') | Out-Null
$env:FAKE_DOCKER_ROOT = Join-Path $work 'fake-docker'
$env:AUTOBYTEUS_DOCKER_STATE_DIR = Join-Path $work 'state'
$env:AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR = Join-Path $work 'shared workspace'
$env:PATH = "$PSScriptRoot$([IO.Path]::PathSeparator)$env:PATH"

$version = & $shell -NoProfile -Command '$PSVersionTable.PSVersion.ToString() + " " + $PSVersionTable.PSEdition'
Write-Host "Launcher shell: $shell ($version)"
$resolved = (Get-Command docker).Source
Check ($resolved -eq (Join-Path $PSScriptRoot 'docker.ps1')) "docker resolves to the fake ($resolved)" ([pscustomobject]@{ Output = '' })

# No, one and two managed nodes already in the state: an empty used-port set, one port (an Int32 once unrolled) and
# several (an Object[] once unrolled).
$taken = @()
foreach ($index in 0..2) {
  $node = "autobyteus-server-$index"
  $result = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
  Check ($result.Code -eq 0) "new-container with $index node(s) in the state exits 0" $result
  Check ($result.Output -notmatch 'null-valued expression|Method invocation failed|fixed size') "new-container with $index node(s): no method call on an unrolled port set" $result
  Check ($result.Output -match "Setup code for ${node}: abps_fake-$node") "new-container with $index node(s) prints the setup code of $node" $result
  $port = Get-BackendPort $node
  Check ($port -gt 0 -and $taken -notcontains $port) "$node got a port no other node holds ($port; others: $($taken -join ', '))" $result
  $taken += $port
}

$calls = Join-Path $env:FAKE_DOCKER_ROOT 'calls.txt'
Check ((Test-Path $calls) -and ((Get-Content $calls) -match '^run \|').Count -eq 3) 'every docker call went to the fake (3 runs)' ([pscustomobject]@{ Output = $(if (Test-Path $calls) { Get-Content -Raw $calls } else { '' }) })

Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
if ($failures.Count -gt 0) { Write-Host "`n$($failures.Count) check(s) failed: $($failures -join '; ')"; exit 1 }
Write-Host "`nAll new-container checks passed ($shell)."
