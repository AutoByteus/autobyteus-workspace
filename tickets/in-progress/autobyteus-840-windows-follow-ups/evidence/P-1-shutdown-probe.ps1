$ProgressPreference='SilentlyContinue'
$dir="$env:LOCALAPPDATA\Temp"; $probe=Join-Path $dir 'ab840-shutdown-probe.ps1'; $out=Join-Path $dir 'ab840-shutdown-probe.out'
Remove-Item -LiteralPath $out -ErrorAction SilentlyContinue
@'
$out = Join-Path $env:LOCALAPPDATA 'Temp\ab840-shutdown-probe.out'
$id=[Security.Principal.WindowsIdentity]::GetCurrent(); $p=New-Object Security.Principal.WindowsPrincipal($id)
"user " + $id.Name + " elevated " + $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) | Out-File $out
(whoami /priv | Select-String 'SeShutdownPrivilege') | Out-File $out -Append
function Run($label, [hashtable]$envs) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo "$env:SystemRoot\System32\shutdown.exe", '/r /t 600 /c "ab840 probe"'
  $psi.UseShellExecute=$false; $psi.RedirectStandardOutput=$true; $psi.RedirectStandardError=$true; $psi.CreateNoWindow=$true
  if ($envs) { $psi.EnvironmentVariables.Clear(); foreach ($k in $envs.Keys) { if ($envs[$k]) { $psi.EnvironmentVariables[$k]=$envs[$k] } } }
  $pr=[Diagnostics.Process]::Start($psi); $o=$pr.StandardOutput.ReadToEnd(); $e=$pr.StandardError.ReadToEnd(); $pr.WaitForExit()
  "$label exit=$($pr.ExitCode) out=[$o] err=[$e]" | Out-File $out -Append
  & "$env:SystemRoot\System32\shutdown.exe" /a 2>&1 | Out-Null; "$label abort exit=$LASTEXITCODE" | Out-File $out -Append
}
$reduced=@{ SystemRoot=$env:SystemRoot; USERPROFILE=$env:USERPROFILE; LOCALAPPDATA=$env:LOCALAPPDATA; APPDATA=$env:APPDATA; TEMP=$env:TEMP; TMP=$env:TMP; SystemDrive=$env:SystemDrive; WINDIR=$env:WINDIR; PATH="$env:SystemRoot\System32"; WSL_UTF8='1'; WSLENV='' }
Run 'reduced-env' $reduced
foreach ($k in @('COMPUTERNAME','USERNAME','USERDOMAIN','ProgramData','ALLUSERSPROFILE','PUBLIC','ComSpec','PATHEXT','OS','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','ProgramFiles','CommonProgramFiles','HOMEDRIVE','HOMEPATH','LOGONSERVER','SESSIONNAME','PSModulePath')) { $e=$reduced.Clone(); $e[$k]=[Environment]::GetEnvironmentVariable($k); Run "reduced+$k" $e }
'@ | Set-Content -LiteralPath $probe -Encoding UTF8
schtasks.exe /Create /TN ab840-shutdown-probe /SC ONCE /ST 23:59 /IT /RL LIMITED /F /TR "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$probe`"" | Out-Null
schtasks.exe /Run /TN ab840-shutdown-probe | Out-Null
$t0=Get-Date; while (-not (Test-Path $out) -or ((Get-Content $out | Measure-Object).Count -lt 40)) { if (((Get-Date)-$t0).TotalSeconds -gt 100) { break }; Start-Sleep 2 }
Start-Sleep 2
Get-Content $out
schtasks.exe /Delete /TN ab840-shutdown-probe /F | Out-Null
Remove-Item -LiteralPath $probe,$out -ErrorAction SilentlyContinue
"probe task removed: " + -not (Get-ScheduledTask -TaskName ab840-shutdown-probe -ErrorAction SilentlyContinue)
