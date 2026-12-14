$env:WSL_UTF8=1
$ProgressPreference='SilentlyContinue'
$d='autobyteus-proto'; $port=18017
$cfg = Join-Path $env:USERPROFILE '.wslconfig'
function T { (Get-Date).ToString('HH:mm:ss') }
function Conns { Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -eq $port -or $_.RemotePort -eq $port } | ForEach-Object { "  " + $_.State + " owner " + $_.OwningProcess + " local " + $_.LocalPort + " remote " + $_.RemotePort } }
function Bind { $r = wsl.exe -d $d -u root --exec bash -c "echo Y29uc3Qgcz1yZXF1aXJlKCduZXQnKS5jcmVhdGVTZXJ2ZXIoKTtzLm9uY2UoJ2Vycm9yJyxlPT57Y29uc29sZS5sb2coJ2JpbmQgJytlLmNvZGUpO3Byb2Nlc3MuZXhpdCgwKX0pO3MubGlzdGVuKDE4MDE3LCcwLjAuMC4wJywoKT0+e2NvbnNvbGUubG9nKCdiaW5kIG9rJyk7cy5jbG9zZSgpfSk= | base64 -d > /tmp/b.js; node /tmp/b.js"; "$(T) guest bind 0.0.0.0:$port -> $r" }
$l = wsl.exe -l -v | Out-String; if ($l -match 'Ubuntu\s+Running' -or $l -match 'docker-desktop\s+Running') { 'ABORT: user distribution running'; exit }
if (Test-Path $cfg) { 'ABORT: .wslconfig exists'; exit }
"$(T) NAT: server and 6 clients through the relay"
$srv = Start-Process wsl.exe -ArgumentList "-d $d -u root --exec bash -c ""echo cmVxdWlyZSgnbmV0JykuY3JlYXRlU2VydmVyKGM9PntjLm9uKCdlcnJvcicsKCk9Pnt9KX0pLmxpc3RlbigxODAxNywnMC4wLjAuMCcsKCk9PmNvbnNvbGUubG9nKCdsaXN0ZW5pbmcnKSk7c2V0SW50ZXJ2YWwoKCk9Pnt9LDFlNik= | base64 -d > /tmp/s.js; exec node /tmp/s.js""" -PassThru -WindowStyle Hidden
Start-Sleep 8
$clients = @(); 1..6 | ForEach-Object { $c = New-Object System.Net.Sockets.TcpClient; $c.Connect('127.0.0.1',$port); $clients += $c }
"$(T) clients: $($clients.Count)"
"$(T) close the clients FIRST, then mirrored + shutdown"
$clients | ForEach-Object { $_.Close() }; Start-Sleep 1; Conns
Set-Content -Path $cfg -Value "[wsl2]`r`nnetworkingMode=mirrored" -Encoding ascii
wsl.exe --shutdown; Start-Sleep 3
"$(T) after shutdown:"; Conns
Bind
"$(T) restore"
Remove-Item $cfg -Force; wsl.exe --shutdown; Start-Sleep 2
"wslconfig exists: $(Test-Path $cfg)"; wsl.exe -l -v
