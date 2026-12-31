param([string]$Scenario, [string]$Root)
$ErrorActionPreference = 'Continue'
$env:WSL_UTF8 = '1'
$disk = "$Root\Linux\ext4.vhdx"
function Say($t) { Write-Host ("[{0:HH:mm:ss}] {1}" -f (Get-Date).ToUniversalTime(), $t) }
function Installed {
  Get-ChildItem 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall' -ErrorAction SilentlyContinue | Get-ItemProperty |
    Where-Object DisplayName -like 'AutoByteus*' | Select-Object -First 1
}
function Show($when) {
  Say "--- $when"
  $app = Installed
  Say ("installed version: " + $(if ($app) { $app.DisplayVersion } else { 'none' }))
  Say ("program folder has AutoByteus.exe: " + (Test-Path "$Root\AutoByteus.exe"))
  if (Test-Path $Root) { Get-ChildItem $Root -Force | Select-Object -First 40 | ForEach-Object { Say "   $($_.Name)" } } else { Say "   $Root does not exist" }
  Say ("Linux disk exists: " + (Test-Path $disk))
  if (Test-Path $disk) { Say ("Linux disk bytes: " + (Get-Item $disk).Length) }
  Say ("half download exists: " + (Test-Path "$Root\downloads\half-download.bin"))
  Say ("registered with Windows: " + ((wsl.exe --list --quiet) -join ','))
}
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
function Texts($name) {
  $root = [Windows.Automation.AutomationElement]::RootElement
  foreach ($w in $root.FindAll('Children', [Windows.Automation.Condition]::TrueCondition)) {
    if ($w.Current.Name -like $name) {
      Say "   window: $($w.Current.Name)"
      foreach ($c in $w.FindAll('Descendants', [Windows.Automation.Condition]::TrueCondition)) { if ($c.Current.Name) { Say "      $($c.Current.ControlType.ProgrammaticName): $($c.Current.Name -replace '\s+',' ')" } }
    }
  }
}
function Run($file, $arguments) {
  $t = [Diagnostics.Stopwatch]::StartNew()
  $p = Start-Process $file -ArgumentList $arguments -PassThru
  if (-not $p.WaitForExit(150000)) {
    Say 'still open after 150 s; what it shows:'; Texts '*AutoByteus*'
    Get-Process | Where-Object { $_.ProcessName -like '*AutoByteus*' -or $_.ProcessName -like '*uninstall*' } | Stop-Process -Force
    return
  }
  Say ("exit code of $(Split-Path $file -Leaf) $arguments : $($p.ExitCode) after $([int]$t.Elapsed.TotalSeconds) s")
}
Say "scenario $Scenario, program folder $Root, $((Get-CimInstance Win32_OperatingSystem).Caption)"
Run "$PWD\old\$((Get-ChildItem old\*.exe)[0].Name)" "/S /D=$Root"
Show 'after installing the old version'
New-Item -ItemType Directory -Force "$Root\Linux", "$Root\downloads" | Out-Null
Set-Content "$Root\downloads\half-download.bin" 'half a download'
wsl.exe --import AutoByteus "$Root\Linux" "$PWD\alpine.tar.gz" --version 2
wsl.exe -d AutoByteus -- sh -c 'echo my-agents-and-chats > /root/marker; sync'
Say ("marker inside the Linux: " + (wsl.exe -d AutoByteus -- cat /root/marker))
wsl.exe --terminate AutoByteus
function Held { try { $f=[IO.File]::Open($disk,'Open','ReadWrite','None'); $f.Close(); $false } catch { $true } }
$clock = [Diagnostics.Stopwatch]::StartNew()
if ($Scenario -like '*cold*') {
  while ((Held) -and $clock.Elapsed.TotalSeconds -lt 300) { Start-Sleep 1 }
  Say ("Windows released the Linux disk $([int]$clock.Elapsed.TotalSeconds) s after the Linux was stopped; still held: $(Held)")
} else { Start-Sleep 2; Say "2 s after the Linux was stopped, still held: $(Held)" }
Say ("WSL state:"); wsl.exe --list --verbose
Show 'before'
if ($Scenario -like 'update*') { Run "$PWD\new\$((Get-ChildItem new\*.exe)[0].Name)" '--updated /S' }
else {
  Run "$Root\Uninstall AutoByteus.exe" '/S /currentuser'
  $until = (Get-Date).AddMinutes(5)
  while ((Installed) -and (Get-Date) -lt $until) { Start-Sleep 2 }
  Start-Sleep 10
}
Show 'after'
if ($Scenario -eq 'update-warm') {
  $clock.Restart(); while ((Held) -and $clock.Elapsed.TotalSeconds -lt 300) { Start-Sleep 1 }
  Say "disk released after another $([int]$clock.Elapsed.TotalSeconds) s; the person runs the installer again"
  Run "$PWD\new\$((Get-ChildItem new\*.exe)[0].Name)" '--updated /S'
  Show 'after running it again'
}
if ($hold) { wsl.exe --terminate AutoByteus }
Say ("marker inside the Linux afterwards: " + ((wsl.exe -d AutoByteus -- cat /root/marker 2>&1) -join ' '))
Say ("temporary copies: " + ((Get-ChildItem $env:TEMP -Recurse -Filter ext4.vhdx -ErrorAction SilentlyContinue | ForEach-Object FullName) -join ', '))
exit 0
