$env:WSL_UTF8=1
$ErrorActionPreference='Continue'
$d='autobyteus-proto'; $port=18017
$cfg = Join-Path $env:USERPROFILE '.wslconfig'
function T { (Get-Date).ToString('HH:mm:ss') }
function Conns { Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -eq $port -or $_.RemotePort -eq $port } | Group-Object State,OwningProcess | ForEach-Object { "  " + $_.Name + " x" + $_.Count } }
function Bind { $r = wsl.exe -d $d -u root --exec bash -c "echo Y29uc3Qgcz1yZXF1aXJlKCduZXQnKS5jcmVhdGVTZXJ2ZXIoKTtzLm9uY2UoJ2Vycm9yJyxlPT57Y29uc29sZS5sb2coJ2JpbmQgJytlLmNvZGUpO3Byb2Nlc3MuZXhpdCgwKX0pO3MubGlzdGVuKDE4MDE3LCcwLjAuMC4wJywoKT0+e2NvbnNvbGUubG9nKCdiaW5kIG9rJyk7cy5jbG9zZSgpfSk= | base64 -d > /tmp/b.js; node /tmp/b.js"; "$(T) guest bind 0.0.0.0:$port -> $r" }
$l = wsl.exe -l -v | Out-String; if ($l -match 'Ubuntu\s+Running' -or $l -match 'docker-desktop\s+Running') { 'ABORT: user distribution running'; exit }
if (Test-Path $cfg) { 'ABORT: .wslconfig exists'; exit }
"$(T) phase NAT: start server in $d"
$srv = Start-Process wsl.exe -ArgumentList "-d $d -u root --exec bash -c ""echo cmVxdWlyZSgnbmV0JykuY3JlYXRlU2VydmVyKGM9PntjLm9uKCdlcnJvcicsKCk9Pnt9KX0pLmxpc3RlbigxODAxNywnMC4wLjAuMCcsKCk9PmNvbnNvbGUubG9nKCdsaXN0ZW5pbmcnKSk7c2V0SW50ZXJ2YWwoKCk9Pnt9LDFlNik= | base64 -d > /tmp/s.js; exec node /tmp/s.js""" -PassThru -WindowStyle Hidden
Start-Sleep 8
$clients = @(); 1..6 | ForEach-Object { try { $c = New-Object System.Net.Sockets.TcpClient; $c.Connect('127.0.0.1',$port); $clients += $c } catch { "connect failed: $_" } }
"$(T) clients connected: $($clients.Count)"; Conns
"$(T) write mirrored .wslconfig and wsl --shutdown (clients kept open, as Electron did)"
Set-Content -Path $cfg -Value "[wsl2]`r`nnetworkingMode=mirrored" -Encoding ascii
wsl.exe --shutdown; Start-Sleep 3
"$(T) after shutdown:"; Conns
"$(T) (a) mirrored, clients still open:"; Bind
$m = wsl.exe -d $d -u root --exec wslinfo --networking-mode; "mode: $m"
Conns
"$(T) (b) close the 6 Windows client sockets"
$clients | ForEach-Object { $_.Close() }; Start-Sleep 2; Conns; Bind
"(c) poll every 15 s up to 300 s"
$t0 = Get-Date
while (((Get-Date)-$t0).TotalSeconds -lt 300) { Start-Sleep 15; $tw = @(Get-NetTCPConnection -State TimeWait -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -eq $port -or $_.RemotePort -eq $port }).Count; $b = Bind; "$([int]((Get-Date)-$t0).TotalSeconds)s TIME_WAIT=$tw $b"; if ($b -match 'bind ok') { break } }
Conns
"$(T) (d) mirrored: start server, 6 clients via localhost, then stop the distribution with clients still open, reopen at once"
$srv2 = Start-Process wsl.exe -ArgumentList "-d $d -u root --exec bash -c ""echo cmVxdWlyZSgnbmV0JykuY3JlYXRlU2VydmVyKGM9PntjLm9uKCdlcnJvcicsKCk9Pnt9KX0pLmxpc3RlbigxODAxNywnMC4wLjAuMCcsKCk9PmNvbnNvbGUubG9nKCdsaXN0ZW5pbmcnKSk7c2V0SW50ZXJ2YWwoKCk9Pnt9LDFlNik= | base64 -d > /tmp/s.js; exec node /tmp/s.js""" -PassThru -WindowStyle Hidden
Start-Sleep 8
$c2 = @(); 1..6 | ForEach-Object { try { $c = New-Object System.Net.Sockets.TcpClient; $c.Connect('127.0.0.1',$port); $c2 += $c } catch { "connect failed: $_" } }
"$(T) clients: $($c2.Count)"; Conns
wsl.exe --terminate $d; Start-Sleep 2
"$(T) after terminate:"; Conns; Bind
$c2 | ForEach-Object { $_.Close() }; Start-Sleep 2; "$(T) clients closed:"; Conns; Bind
"$(T) restore: remove .wslconfig, shutdown"
Remove-Item $cfg -Force; wsl.exe --shutdown; Start-Sleep 2
"wslconfig exists: $(Test-Path $cfg)"; wsl.exe -l -v
