# autobyteus-781 Windows start check helpers (from autobyteus-790 diag-round5) (throwaway diagnostic branch; never merged). Dot-sourced by each step.
# Every start and quit reads only the log lines written after it began (app.log and server.log are opened
# in append mode by the shell and the server), and writes its findings to $env:RUNNER_TEMP\logs\summary.txt.
$ErrorActionPreference = 'Stop'
$InstallDir = Join-Path $env:LOCALAPPDATA 'Programs\AutoByteus'
$DataRoot = Join-Path $env:USERPROFILE '.autobyteus'
$AppLog = Join-Path $DataRoot 'logs\app.log'
$ServerLog = Join-Path $DataRoot 'server-data\logs\server.log'
$OutDir = Join-Path $env:RUNNER_TEMP 'logs'
$Summary = Join-Path $OutDir 'summary.txt'
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function Note([string]$line) { Write-Host $line; Add-Content -Path $Summary -Value $line -Encoding utf8 }
function LinesOf([string]$path) { if (Test-Path $path) { @(Get-Content -Path $path -Encoding utf8) } else { @() } }
# autobyteus-781: app.log is rewritten when the app starts (a line count taken before a start no longer indexes the new file),
# so the lines of a start or quit are the ones stamped at or after its beginning (unstamped lines follow the stamped one above).
function NewLines([string]$path, $since) {
  $keep = $false
  foreach ($l in (LinesOf $path)) {
    if ($l -match '^\[(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z)\]') {
      $keep = ([DateTimeOffset]::Parse($Matches[1], [Globalization.CultureInfo]::InvariantCulture).UtcDateTime -ge $since)
    }
    if ($keep) { $l }
  }
}
function Short([string]$line) { if ($line.Length -gt 300) { $line.Substring(0, 300) + ' ...' } else { $line } }
function AppProcs { @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like 'AutoByteus*' }) }

function Install-AutoByteus([string]$exe, [string]$label) {
  $hash = (Get-FileHash $exe -Algorithm SHA256).Hash.ToLower()
  $p = Start-Process -FilePath $exe -ArgumentList @('/S') -PassThru
  if (-not $p.WaitForExit(600000)) { throw 'installer timeout' }
  Start-Sleep -Seconds 3
  $running = (AppProcs).Count
  AppProcs | Stop-Process -Force -ErrorAction SilentlyContinue
  if (-not (Test-Path "$InstallDir\AutoByteus.exe")) { throw "AutoByteus.exe not found in $InstallDir" }
  $version = (Get-Item "$InstallDir\AutoByteus.exe").VersionInfo.ProductVersion
  Note "INSTALL[$label] installer_sha256=$hash exit=$($p.ExitCode) installed_version=$version app_processes_after_install=$running"
}

# Starts the installed app and waits until the embedded server listens (and the shell's health check passes)
# or the server process exits; then watches 15 s more for a late exit.
function Start-AndWait([string]$label) {
  $appFrom = [DateTime]::UtcNow.AddSeconds(-1); $srvFrom = $appFrom
  $app = Start-Process -FilePath "$InstallDir\AutoByteus.exe" -PassThru
  $outcome = 'timeout'; $seconds = 0
  for ($i = 1; $i -le 180; $i++) {
    Start-Sleep -Seconds 1; $seconds = $i
    $a = (NewLines $AppLog $appFrom) -join "`n"; $s = (NewLines $ServerLog $srvFrom) -join "`n"
    if ($a -match 'Server process exited') { $outcome = 'exited'; break }
    if ($s -match 'Server listening on' -and $a -match 'Server health check successful') { $outcome = 'listening'; break }
  }
  Start-Sleep -Seconds 15
  $a = NewLines $AppLog $appFrom; $s = NewLines $ServerLog $srvFrom
  if ($outcome -eq 'listening' -and (($a -join "`n") -match 'Server process exited')) { $outcome = 'listening-then-exited' }
  Note "START[$label] outcome=$outcome after ${seconds}s main_pid=$($app.Id)"
  $patterns = 'Performing first-run initialization|SQLite database .* created|migrations found|No pending migrations|have been applied|Database migrations completed|Server listening on|Shutdown IPC|Server health check successful|Emitting status change: running|Server process exited|exited before health|Backend shutdown|Application shutdown'
  foreach ($l in $a) { if ($l -match $patterns) { Note ("  app.log: " + (Short $l)) } }
  foreach ($l in $s) { if ($l -match $patterns) { Note ("  server.log: " + (Short $l)) } }
  return [pscustomobject]@{ Outcome = $outcome; Pid = $app.Id }
}

# Quits the app the way a user closing its window does: taskkill without /F posts WM_CLOSE to the main
# process's windows; the shell's window-all-closed handler calls app.quit(), which stops the server over IPC.
function Quit-Gracefully([string]$label, [int]$mainPid) {
  $appFrom = [DateTime]::UtcNow.AddSeconds(-1); $srvFrom = $appFrom
  $tk = & taskkill /PID $mainPid 2>&1 | Out-String
  Note "QUIT[$label] taskkill (no /F): $($tk.Trim())"
  $exited = $false
  for ($i = 1; $i -le 60; $i++) { Start-Sleep -Seconds 1; if (-not (Get-Process -Id $mainPid -ErrorAction SilentlyContinue)) { $exited = $true; break } }
  Start-Sleep -Seconds 3
  $left = (AppProcs).Count
  $mode = if ($exited) { 'graceful' } else { 'forced' }
  if (-not $exited) { AppProcs | Stop-Process -Force -ErrorAction SilentlyContinue }
  $a = NewLines $AppLog $appFrom; $s = NewLines $ServerLog $srvFrom
  $code = ($a | Select-String -Pattern 'Server process exited with code (\S+)' | Select-Object -Last 1)
  $codeValue = if ($code) { $code.Matches[0].Groups[1].Value } else { 'none' }
  Note "QUIT[$label] mode=$mode main_exited_after=${i}s app_processes_left=$left server_exit_code=$codeValue"
  foreach ($l in $a) { if ($l -match 'Server process exited|Backend|shutdown|Shutdown|quit') { Note ("  app.log: " + (Short $l)) } }
  foreach ($l in $s) { if ($l -match 'Shutdown|shutdown|sweep|exceeded') { Note ("  server.log: " + (Short $l)) } }
  return [pscustomobject]@{ Mode = $mode; Code = $codeValue; AppLines = $a; ServerLines = $s }
}

# The data folder's state without printing content: names, sizes, times; the .env and database by hash.
function Snapshot-Data([string]$label) {
  $data = Join-Path $DataRoot 'server-data'
  Note "DATA[$label] $data"
  if (-not (Test-Path $data)) { Note '  (absent)'; return }
  Get-ChildItem $data -Force | ForEach-Object { Note ("  {0,-28} {1,12} {2:o}" -f $_.Name, ($(if ($_.PSIsContainer) { '<dir>' } else { $_.Length })), $_.LastWriteTimeUtc) }
  foreach ($f in @('.env', 'db\production.db')) {
    $p = Join-Path $data $f
    if (Test-Path $p) { Note ("  sha256 {0} = {1} ({2} bytes)" -f $f, (Get-FileHash $p -Algorithm SHA256).Hash.ToLower(), (Get-Item $p).Length) }
  }
}

function Collect-Logs {
  if (Test-Path $DataRoot) {
    Get-ChildItem -Recurse $DataRoot -Filter *.log | ForEach-Object { Copy-Item $_.FullName (Join-Path $OutDir ($_.Directory.Name + '-' + $_.Name)) }
  }
  $diag = Join-Path $env:TEMP 'autobyteus-790-diag.txt'
  if (Test-Path $diag) { Copy-Item $diag $OutDir }
}
