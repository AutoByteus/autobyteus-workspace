# Probe of Write-LauncherRevisionNotice (autobyteus-344 FU-009, AC-011) in pwsh: published revision 2, 1, bad JSON, unreachable.
$ErrorActionPreference = 'Stop'
. /launcher/autobyteus-docker.d/powershell/Core.ps1
$Script:AUTOBYTEUS_DOCKER_LAUNCHER_REVISION = 1
foreach ($case in @(
  @{ name = 'revision 2 published'; base = "$env:PROBE_BASE/r2" },
  @{ name = 'revision 1 published'; base = "$env:PROBE_BASE/r1" },
  @{ name = 'bad JSON'; base = "$env:PROBE_BASE/bad" },
  @{ name = 'unreachable'; base = 'http://127.0.0.1:9/nothing' }
)) {
  $env:AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE = $case.base
  $out = (Write-LauncherRevisionNotice 6>&1 | Out-String).Trim()
  $lines = @($out -split "`n" | Where-Object { $_ -ne '' })
  Write-Output ("CASE {0}: {1} line(s){2}" -f $case.name, $lines.Count, $(if ($lines.Count) { ": " + $lines[0] } else { '' }))
}
