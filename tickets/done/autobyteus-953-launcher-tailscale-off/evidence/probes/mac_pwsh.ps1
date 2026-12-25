# API-14, API-15 on this Mac with a temporary PowerShell 7. usage: pwsh -File mac_pwsh.ps1 <worktree> <base launcher dir> <work dir> <published url>
param($Worktree, $BaseDir, $Work, $Published)
$ErrorActionPreference = 'Stop'
$failures = 0
function Check($ok, $what) { if ($ok) { Write-Output "PASS  $what" } else { Write-Output "FAIL  $what"; $script:failures++ } }
$env:FAKE_DOCKER_ROOT = Join-Path $Work 'fake'; $env:AUTOBYTEUS_DOCKER_STATE_DIR = Join-Path $Work 'state'
$env:AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR = Join-Path $Work 'shared'; $env:DOCKER_CONFIG = Join-Path $Work 'dc'
$env:DOCKER_HOST = "unix://$Work/no-docker.sock"; $env:AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE = $Published
$env:PATH = (Join-Path $Worktree 'scripts/tests/windows') + [IO.Path]::PathSeparator + $env:PATH

Write-Output '== API-14: the installed PowerShell launcher of the base commit, revision 3 published =='
$resolved = (Get-Command docker).Source
Check ($resolved -eq (Join-Path $Worktree 'scripts/tests/windows/docker.ps1')) "docker resolves to the tests' fake"
if ($resolved -notlike '*scripts/tests/windows/docker.ps1') { exit 2 }
$pwsh = (Get-Process -Id $PID).Path
$launcher = Join-Path $BaseDir 'autobyteus-docker.ps1'
foreach ($command in @(@('new-container', '--image', 'autobyteus/test', '--tag', 'v1'), @('status'), @('upgrade', '--all'))) {
  $out = (& $pwsh -NoProfile -File $launcher @command *>&1 | Out-String)
  $code = $LASTEXITCODE
  $notice = @($out -split "`n" | Where-Object { $_ -match 'newer AutoByteus' })
  Write-Output "`$ autobyteus-docker.ps1 (base) $($command -join ' ')  -> exit $code"
  $notice | ForEach-Object { Write-Output "    | $($_.Trim())" }
  if ($command[0] -ne 'new-container') { Check ($code -eq 0 -and $notice.Count -eq 1 -and $notice[0] -match 'revision 3; this one is 2\)\. Reinstall it: powershell .*autobyteus-docker\.ps1 \| iex; autobyteus-docker install') "$($command[0]): one notice with the install command" }
  elseif ($code -ne 0) { Write-Output $out; exit 2 }
}

Write-Output ''
Write-Output "== API-15: the ticket's PowerShell address check, this Mac's real Tailscale CLI (switched off) and real sockets =="
$env:PATH = '/usr/bin:/bin:/usr/sbin:/sbin'
. (Join-Path $Worktree 'scripts/public/docker/autobyteus-docker.d/powershell/ContainerConfig.ps1')
$cli = if (Get-Command tailscale -ErrorAction SilentlyContinue) { 'tailscale' } else { '/Applications/Tailscale.app/Contents/MacOS/Tailscale' }
$answer = ([string](@(& $cli ip -4 2>$null)[0])).Trim(); $code = $LASTEXITCODE
Write-Output "real CLI: ip -4 exit $code; answered a 100.x address: $($answer -match '^100\.\d+\.\d+\.\d+$')"
Check ($code -eq 0 -and $answer -match '^100\.') 'the CLI names the address while Tailscale is off'
Check (-not (Test-ComputerHasAddress $answer)) 'Test-ComputerHasAddress: that address -> false (nothing can bind to it)'
Check ($null -eq (Get-HostTailscaleAddress)) 'Get-HostTailscaleAddress returns nothing'
$own = (& /bin/sh -c "ifconfig | awk '`$1==`"inet`" && `$2!=`"127.0.0.1`" {print `$2; exit}'").Trim()
Check ($own -and (Test-ComputerHasAddress $own)) 'Test-ComputerHasAddress: an address this Mac has -> true'
Check (-not (Test-ComputerHasAddress '192.0.2.10')) 'Test-ComputerHasAddress: an address it does not have (192.0.2.10) -> false'
if ($failures) { Write-Output "RESULT $failures failed"; exit 1 }
Write-Output 'RESULT all checks passed'
