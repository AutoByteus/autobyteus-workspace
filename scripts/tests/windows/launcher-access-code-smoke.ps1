# The PowerShell Docker launcher's access code on Windows (autobyteus-661 T-7, evidence decision DEC-661-03). It runs
# the real autobyteus-docker.ps1 in a child pwsh against a fake Docker (docker.ps1 here, first on PATH):
#   1. new-container prints an access code, addressed at 127.0.0.1 with the "this computer only" note (no Tailscale), with
#      no, one and two nodes already in the state;
#   2. access-code prints a new one; setup-code points to access-code;
#   3. a node older than access codes: the launcher asks to update it at once, without the 90-second wait;
#   4. new-container --allow-local-network: the code carries this computer's local-network address, read through the
#      real Get-NetIPConfiguration;
#   5. state ownership (autobyteus-623 AC-012 (a), (d)): a temporary state directory never touches three existing nodes
#      of the default state, and its own new nodes and volumes carry its identity; an existing unlabelled node named in a
#      temporary state's node file keeps its name and volumes on upgrade, gains that state's label and can be destroyed.
#   6. the old <node>-workspace volume (autobyteus-344 FU-004): a new node gets none, and its storage text does not list
#      it (step 1); a node that has it keeps the mount and its storage line (step 5d);
#   7. vpn (autobyteus-945): the VPN's UDP port is published, both codes and the port to allow are printed, the port and
#      address reach the node's client (empty ones included, which Windows PowerShell would otherwise drop), and a taken
#      port is refused with nothing run;
#   8. the Tailscale address (autobyteus-953): the fake Tailscale CLI (tailscale.ps1 here) names an address this computer
#      lacks, as the real one does while Tailscale is off: the node is published on this computer only. An address the
#      computer has is published too: SMOKE_TAILSCALE_ADDRESS names one (the workflow adds it to the loopback interface);
#      without it those checks are skipped. A missing address Docker refuses gets one run and an error that names the
#      cause and the kept volumes, also under Windows PowerShell 5.1 (the installed command's shell) with a native fake
#      docker whose refusal arrives on standard error, as docker.exe's does; a taken port is retried, then says the same.
# No real Docker, node or network change: a real docker that ran anyway finds no daemon (DOCKER_HOST an unused pipe, no
# DOCKER_CONTEXT, DOCKER_CONFIG in the work folder; autobyteus-623 REQ-013). The default state directory (the account's
# LocalApplicationData) is never used. Exit code 0 when every check passes.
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
  $env:DOCKER_HOST = "npipe:////./pipe/autobyteus-launcher-test-no-docker-$PID"
  $env:DOCKER_CONFIG = Join-Path $work 'docker-config'
  # The launcher's published files (autobyteus-344 FU-009 reads launcher-revision.json there): an address nothing
  # answers, so upgrade's notice never reaches the network.
  $env:AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE = 'http://127.0.0.1:9/autobyteus-launcher-smoke'
  Remove-Item Env:DOCKER_CONTEXT -ErrorAction SilentlyContinue
  Remove-Item Env:FAKE_ACCESS_CODE_OLDER -ErrorAction SilentlyContinue
  Remove-Item Env:FAKE_UDP_BUSY -ErrorAction SilentlyContinue
  Remove-Item Env:FAKE_TAILSCALE_IP -ErrorAction SilentlyContinue
  Remove-Item Env:FAKE_RUN_REFUSAL -ErrorAction SilentlyContinue
}

# The node names of the temporary state: autobyteus-server-<identity>-<n>, the identity being `s` and the first 10 hex
# characters of the SHA-256 of the state root (full path, lower case on Windows).
function Get-TestNodeName([int]$Index) {
  $root = [IO.Path]::GetFullPath($env:AUTOBYTEUS_DOCKER_STATE_DIR).TrimEnd('\', '/')
  if ($env:OS -eq 'Windows_NT') { $root = $root.ToLowerInvariant() }
  $sha = [Security.Cryptography.SHA256]::Create()
  try { $hash = ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($root)) | ForEach-Object { $_.ToString('x2') }) -join '' } finally { $sha.Dispose() }
  "autobyteus-server-s$($hash.Substring(0, 10))-$Index"
}

function Write-FakeContainer([string]$Name, [string]$State = '') {
  [ordered]@{ launcher = 'server-docker'; nodeName = $Name; configHash = 'old'; state = $State } | ConvertTo-Json | Set-Content -Path (Join-Path $env:FAKE_DOCKER_ROOT "containers\$Name")
  foreach ($suffix in @('workspace', 'data', 'root-home', 'chromium-profile', 'server-packages')) { Set-Content -Path (Join-Path $env:FAKE_DOCKER_ROOT "volumes\$Name-$suffix") -Value '' }
}

function Get-FakeContainerText([string]$Name) {
  $path = Join-Path $env:FAKE_DOCKER_ROOT "containers\$Name"
  if (Test-Path $path) { Get-Content -Raw $path } else { '' }
}

function Invoke-Launcher([string[]]$LauncherArgs, [string]$Shell = 'pwsh') {
  $watch = [Diagnostics.Stopwatch]::StartNew()
  # The launcher throws on failure; the wrapper prints where (ScriptStackTrace) and exits 1, as the launcher's own run would.
  $wrapper = 'param([string]$Launcher, [string[]]$Rest) try { & $Launcher @Rest; exit 0 } catch { Write-Output "$_"; Write-Output $_.ScriptStackTrace; exit 1 }'
  $output = & $Shell -NoProfile -ExecutionPolicy Bypass -Command "& { $wrapper } -Launcher '$launcher' -Rest $(($LauncherArgs | ForEach-Object { "'$_'" }) -join ',')" 2>&1 | Out-String
  [pscustomobject]@{ Code = $LASTEXITCODE; Output = $output; Seconds = $watch.Elapsed.TotalSeconds }
}

function Check([bool]$Condition, [string]$What, $Result) {
  if ($Condition) { Write-Host "PASS  $What" } else { Write-Host "FAIL  $What`n$($Result.Output)"; $failures.Add($What) }
}

$env:PATH = "$PSScriptRoot$([IO.Path]::PathSeparator)$env:PATH"
$resolved = (Get-Command docker).Source
Check ($resolved -eq (Join-Path $PSScriptRoot 'docker.ps1')) "docker resolves to the fake ($resolved)" ([pscustomobject]@{ Output = '' })
$resolved = (Get-Command tailscale).Source
Check ($resolved -eq (Join-Path $PSScriptRoot 'tailscale.ps1')) "tailscale resolves to the fake ($resolved)" ([pscustomobject]@{ Output = '' })

# 1. new-container prints an access code for this computer only.
Use-FreshState
$first = Get-TestNodeName 0
$created = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
Check ($created.Code -eq 0) 'new-container exits 0' $created
Check ($created.Output -match "Access code for ${first}: abps_fake-$first") 'new-container prints the access code' $created
Check ($created.Output -match 'It connects to 127\.0\.0\.1:\d+\.') 'the code carries 127.0.0.1:<backend port>' $created
Check ($created.Output -match 'Only AutoByteus on this computer can use it') 'the "this computer only" note' $created
$runArgs = Get-Content -Raw (Join-Path $env:FAKE_DOCKER_ROOT 'run-args.txt')
Check ($runArgs -notmatch '-workspace:/app/autobyteus-server-ts/workspace' -and -not (Test-Path (Join-Path $env:FAKE_DOCKER_ROOT "volumes\$first-workspace"))) 'FU-004: a new node gets no workspace volume' ([pscustomobject]@{ Output = $runArgs })
$storage = Invoke-Launcher @('storage', '--name', $first)
Check ($storage.Code -eq 0 -and $storage.Output -match "$first-data -> " -and $storage.Output -notmatch "$first-workspace") 'FU-004: its storage text lists no workspace volume' $storage

# 1b. new-container with one and with two nodes already in the state (autobyteus-680 FU-001): the used ports arrive
#     as one int and as an array once a function returns them unrolled; each new node still gets its own port.
$portOf = { param($Result) if ($Result.Output -match 'It connects to [^\s:]+:(\d+)\.') { [int]$Matches[1] } else { $null } }
$ports = @(& $portOf $created)
foreach ($name in @((Get-TestNodeName 1), (Get-TestNodeName 2))) {
  $next = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
  Check ($next.Code -eq 0 -and $next.Output -match "Access code for ${name}: abps_fake-$name") "new-container with $($ports.Count) existing node(s) creates $name" $next
  $ports += & $portOf $next
}
Check (($ports | Where-Object { $_ }).Count -eq 3 -and ($ports | Select-Object -Unique).Count -eq 3) "three nodes, three different backend ports ($($ports -join ', '))" ([pscustomobject]@{ Output = '' })

# 2. access-code prints another; setup-code points to access-code.
$again = Invoke-Launcher @('access-code', '--name', $first)
Check ($again.Code -eq 0 -and $again.Output -match "Access code for ${first}: abps_fake-$first") 'access-code prints a new code' $again
Check ($again.Output -match 'Valid once, until 2026-11-08T10:30:00\.000Z\.') 'access-code prints its validity' $again
Check ($again.Output -match "Paste this access code in Manage Nodes > Add node > Access code:\r?\nAccess code for ${first}: ") 'the line before the code says where to paste it' $again
$former = Invoke-Launcher @('setup-code', '--name', $first)
Check ($former.Code -ne 0 -and $former.Output -match 'setup-code is now access-code: autobyteus-docker access-code --name <node>') 'setup-code points to access-code' $former

# 3. A node older than access codes: asked to update at once.
$env:FAKE_ACCESS_CODE_OLDER = '1'
$older = Invoke-Launcher @('access-code', '--name', $first)
Remove-Item Env:FAKE_ACCESS_CODE_OLDER
Check ($older.Code -ne 0 -and $older.Output -match "runs a server older than access codes: update it \(autobyteus-docker update --name $first\)") 'an older node is asked to update it' $older
Check ($older.Seconds -lt 30 -and $older.Output -notmatch 'Waiting for') "no wait for an older node ($([int]$older.Seconds) s)" $older

# 4. --allow-local-network: the local-network address from the real Get-NetIPConfiguration (Windows only; the other steps
#    also run in pwsh on macOS or Linux).
if ($env:OS -eq 'Windows_NT') {
  Use-FreshState
  $expected = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway } | Select-Object -First 1
  $expectedAddress = if ($expected) { [string](@($expected.IPv4Address)[0].IPAddress) } else { '' }
  Write-Host "Get-NetIPConfiguration default-route IPv4: $(if ($expectedAddress) { $expectedAddress } else { 'none' })"
  $lan = Invoke-Launcher @('new-container', '--allow-local-network', '--image', 'autobyteus/test', '--tag', 'v1')
  Check ($lan.Code -eq 0) 'new-container --allow-local-network exits 0' $lan
  Check ([bool]$expectedAddress) 'the runner has a default-route IPv4 address' $lan
  Check ($lan.Output -match "It connects to $([regex]::Escape($expectedAddress)):\d+\.") "the code carries the local-network address $expectedAddress" $lan
  Check ($lan.Output -notmatch 'Only AutoByteus on this computer') 'no "this computer only" note' $lan
  # autobyteus-953: with Tailscale off the code carried the address this computer lacks.
  $env:FAKE_TAILSCALE_IP = '100.88.9.9'
  $lan = Invoke-Launcher @('access-code', '--name', (Get-TestNodeName 0))
  Check ($lan.Code -eq 0 -and $lan.Output -match "It connects to $([regex]::Escape($expectedAddress)):\d+\.") 'Tailscale off with --allow-local-network: the code carries the local-network address' $lan
} else {
  Write-Host 'SKIP  step 4 (Get-NetIPConfiguration) runs on Windows only'
}

# 5a. A temporary state directory and three existing nodes of the default state (no state label, as every node before it).
Use-FreshState
New-Item -ItemType Directory -Force -Path (Join-Path $env:FAKE_DOCKER_ROOT 'containers'), (Join-Path $env:FAKE_DOCKER_ROOT 'volumes') | Out-Null
$foreign = @('autobyteus-server-0', 'autobyteus-server-1', 'autobyteus-server-2')
foreach ($name in $foreign) { Write-FakeContainer $name }
$before = @{}; foreach ($name in $foreign) { $before[$name] = Get-FakeContainerText $name }
foreach ($launcherArgs in @(@('upgrade', '--all'), @('destroy', '--all'), @('stop', '--all'), @('reset', '--image', 'autobyteus/test', '--tag', 'v1'),
    @('destroy', '--name', 'autobyteus-server-0'), @('workspace', 'apply', '--name', 'autobyteus-server-0'), @('access-code', '--name', 'autobyteus-server-0'),
    @('new-container', '--image', 'autobyteus/test', '--tag', 'v1'))) {
  $result = Invoke-Launcher $launcherArgs
  $untouched = @($foreign | Where-Object { (Get-FakeContainerText $_) -eq $before[$_] }).Count -eq 3
  $runArgs = if (Test-Path (Join-Path $env:FAKE_DOCKER_ROOT 'run-args.txt')) { Get-Content -Raw (Join-Path $env:FAKE_DOCKER_ROOT 'run-args.txt') } else { '' }
  $mounted = $foreign | Where-Object { $runArgs -match "(^|\| )$_-data:" -or $runArgs -match "--name \| $_ \|" }
  Check ($untouched -and -not $mounted) "temporary state: '$($launcherArgs -join ' ')' leaves the default state's three nodes and volumes alone" $result
}
# autobyteus-697 I-7 (FU-623-07): a node's server picks its own database; no `docker run` of the launcher sets DB_TYPE or
# DATABASE_URL, in any form Docker takes (`-e NAME`, `--env NAME`, `--env=NAME`, `-eNAME`). run-args.txt holds every run.
function Test-NoDatabaseEnv([string]$RunArgs) {
  -not ($RunArgs -match '(^|\| )(-e|--env) \| (DB_TYPE|DATABASE_URL)(=| |$)' -or $RunArgs -match '(^|\| )(--env=|-e)(DB_TYPE|DATABASE_URL)(=| |$)')
}
Check (Test-NoDatabaseEnv $runArgs) 'no docker run of the launcher sets DB_TYPE or DATABASE_URL (new-container, upgrade)' ([pscustomobject]@{ Output = $runArgs })
$own = Get-TestNodeName 0
Check ((Test-Path (Join-Path $env:FAKE_DOCKER_ROOT "containers\$own")) -and (Test-Path (Join-Path $env:FAKE_DOCKER_ROOT "volumes\$own-data"))) "new-container in a temporary state creates $own and its volumes" ([pscustomobject]@{ Output = $runArgs })
Check ((Get-Content -Raw (Join-Path $env:FAKE_DOCKER_ROOT "containers\$own") | ConvertFrom-Json).state -eq $own.Split('-')[2]) 'the new container carries the state label' ([pscustomobject]@{ Output = (Get-FakeContainerText $own) })

# 5d. An existing unlabelled node named in a temporary state's node file: upgrade keeps its name and volumes and labels it.
Use-FreshState
New-Item -ItemType Directory -Force -Path (Join-Path $env:FAKE_DOCKER_ROOT 'containers'), (Join-Path $env:FAKE_DOCKER_ROOT 'volumes'), (Join-Path $env:AUTOBYTEUS_DOCKER_STATE_DIR 'nodes') | Out-Null
Write-FakeContainer 'autobyteus-server-0'
[ordered]@{ nodeName = 'autobyteus-server-0'; containerName = 'autobyteus-server-0'; backendPort = 18001; imageRef = 'autobyteus/test:v1'; configHash = 'old'; allowLocalNetwork = $false; createdAt = '2026-07-13T00:00:00Z'; updatedAt = '2026-07-13T00:00:00Z' } |
  ConvertTo-Json | Set-Content -Path (Join-Path $env:AUTOBYTEUS_DOCKER_STATE_DIR 'nodes\autobyteus-server-0.json')
$upgraded = Invoke-Launcher @('upgrade', '--all')
$meta = Get-Content -Raw (Join-Path $env:FAKE_DOCKER_ROOT 'containers\autobyteus-server-0') | ConvertFrom-Json
$runArgs = Get-Content -Raw (Join-Path $env:FAKE_DOCKER_ROOT 'run-args.txt')
$saved = Get-Content -Raw (Join-Path $env:AUTOBYTEUS_DOCKER_STATE_DIR 'nodes\autobyteus-server-0.json') | ConvertFrom-Json
Check ($upgraded.Code -eq 0 -and $meta.state -eq (Get-TestNodeName 0).Split('-')[2] -and $runArgs -match 'autobyteus-server-0-data:/home/autobyteus/data' -and $saved.volumePrefix -eq 'autobyteus-server-0') 'upgrade keeps the existing node''s name and volumes and gives it this state''s label' $upgraded
Check (Test-NoDatabaseEnv $runArgs) 'upgrade recreates the node without DB_TYPE or DATABASE_URL' ([pscustomobject]@{ Output = $runArgs })
Check ($runArgs -match 'autobyteus-server-0-workspace:/app/autobyteus-server-ts/workspace') 'FU-004: a node that has the workspace volume keeps its mount' ([pscustomobject]@{ Output = $runArgs })
$storage = Invoke-Launcher @('storage', '--name', 'autobyteus-server-0')
Check ($storage.Output -match "autobyteus-server-0-server-packages -> [^\r\n]+\r?\n  autobyteus-server-0-workspace -> /app/autobyteus-server-ts/workspace \(existing build/runtime workspace volume\)") 'FU-004: and its storage line' $storage
$destroyed = Invoke-Launcher @('destroy', '--name', 'autobyteus-server-0')
Check ($destroyed.Code -eq 0 -and -not (Test-Path (Join-Path $env:FAKE_DOCKER_ROOT 'containers\autobyteus-server-0'))) 'destroy removes that node' $destroyed

# 7. vpn: the port published, the two codes and the port to allow; a taken port refused.
Use-FreshState
$vpnNode = Get-TestNodeName 0
$vpn = Invoke-Launcher @('vpn', '--image', 'autobyteus/test', '--tag', 'v1', '--address', 'vpn.example.com')
Check ($vpn.Code -eq 0 -and $vpn.Output -match "Join code for ${vpnNode}: abvpn_fake-$vpnNode" -and $vpn.Output -match "Access code for ${vpnNode}: abps_fake-$vpnNode" -and $vpn.Output -match "Allow UDP port 51820 in your provider's firewall\.") 'vpn prints the join code, the access code and the port to allow' $vpn
$runArgs = Get-Content -Raw (Join-Path $env:FAKE_DOCKER_ROOT 'run-args.txt')
Check ($runArgs -match '-p \| 51820:51820/udp') 'vpn publishes the VPN''s UDP port' ([pscustomobject]@{ Output = $runArgs })
$requests = Get-Content -Raw (Join-Path $env:FAKE_DOCKER_ROOT 'vpn-requests.txt')
Check ($requests -match 'port= \| address=vpn\.example\.com') 'the node is asked with the address given and no port' ([pscustomobject]@{ Output = $requests })
$env:FAKE_UDP_BUSY = '51900'
$taken = Invoke-Launcher @('vpn', '--port', '51900')
Remove-Item Env:FAKE_UDP_BUSY
Check ($taken.Code -ne 0 -and $taken.Output -match 'UDP port 51900 is already used on this computer\.' -and $taken.Output -match 'vpn --port <port>' -and (Get-Content -Raw (Join-Path $env:FAKE_DOCKER_ROOT 'run-args.txt')) -eq $runArgs) 'a taken port is refused and no container is run' $taken

# 8. The Tailscale address counts only while this computer has it (autobyteus-953).
function Get-RunLines {
  $path = Join-Path $env:FAKE_DOCKER_ROOT 'run-args.txt'
  if (Test-Path $path) { @(Get-Content -Path $path) } else { @() }
}
$absent = '100.88.9.9'
$present = $env:SMOKE_TAILSCALE_ADDRESS
$hint = 'This computer does not have the address the node should be published on, so another port cannot help\.'
$kept = 'has no container now\. Its named volumes are kept: run the same command again to start it\.'
$windowsRefusal = 'Ports are not available: exposing port TCP 100.88.1.2:8001 -> 0.0.0.0:0: listen tcp4 100.88.1.2:8001: bind: The requested address is not valid in its context.'

Use-FreshState
$node = Get-TestNodeName 0
$env:FAKE_TAILSCALE_IP = $absent
$off = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
$runs = @(Get-RunLines)
Check ($off.Code -eq 0 -and $runs.Count -eq 1) 'Tailscale off: new-container runs the node once' $off
Check ($runs[0] -match '-p \| 127\.0\.0\.1:\d+:8000' -and $runs[0] -notmatch [regex]::Escape($absent)) 'Tailscale off: the node is published on this computer only' ([pscustomobject]@{ Output = $runs -join "`n" })
Check ($off.Output -match 'It connects to 127\.0\.0\.1:\d+\.' -and $off.Output -match 'Only AutoByteus on this computer can use it') 'Tailscale off: the code connects to 127.0.0.1 and says so' $off

if ($present) {
  Use-FreshState
  $env:FAKE_TAILSCALE_IP = $present
  $on = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
  $runs = @(Get-RunLines)
  $port = if ($runs.Count -and $runs[0] -match '-p \| 127\.0\.0\.1:(\d+):8000') { $Matches[1] } else { 'none' }
  Check ($on.Code -eq 0 -and $runs[0] -match "-p \| $([regex]::Escape($present)):${port}:8000") "Tailscale on: the node is published on $present too" ([pscustomobject]@{ Output = "$($on.Output)`n$($runs -join "`n")" })
  Check ($on.Output -match "It connects to $([regex]::Escape($present)):$port\.") 'Tailscale on: the code carries the Tailscale address' $on
  $env:FAKE_TAILSCALE_IP = $absent
  $switched = Invoke-Launcher @('access-code', '--name', $node)
  $runs = @(Get-RunLines)
  Check ($switched.Code -eq 0 -and $runs.Count -eq 2 -and $runs[-1] -match "-p \| 127\.0\.0\.1:${port}:8000" -and $runs[-1] -notmatch [regex]::Escape($present)) 'switched off: access-code recreates the node on this computer only, same port' ([pscustomobject]@{ Output = "$($switched.Output)`n$($runs -join "`n")" })
} else {
  Write-Host 'SKIP  step 8 "Tailscale on": SMOKE_TAILSCALE_ADDRESS names no address this computer has'
}

Use-FreshState
if ($present) { $env:FAKE_TAILSCALE_IP = $present }
$env:FAKE_RUN_REFUSAL = $windowsRefusal
$refused = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
Check ($refused.Code -ne 0 -and @(Get-RunLines).Count -eq 1 -and $refused.Output -notmatch 'retrying with fresh ports') 'a missing address Docker refuses gets one run' $refused
Check ($refused.Output -match 'docker run failed: ' -and $refused.Output -match 'The requested address is not valid in its context' -and $refused.Output -match $hint -and $refused.Output -match "$node $kept") 'its error holds Docker''s text, the cause and the kept volumes' $refused
Remove-Item Env:FAKE_RUN_REFUSAL
$after = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
Check ($after.Code -eq 0 -and $after.Output -match "Access code for ${node}: ") 'the same command then starts the node' $after

Use-FreshState
$env:FAKE_RUN_REFUSAL = 'Bind for 0.0.0.0:8001 failed: port is already allocated'
$taken = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1')
Check ($taken.Code -ne 0 -and @(Get-RunLines).Count -eq 5 -and $taken.Output -match $kept -and $taken.Output -notmatch $hint) 'a taken port is retried five times, then the error says the volumes are kept' $taken

# The installed command runs Windows PowerShell 5.1, which treats a native command's standard error differently from
# pwsh. A native fake docker (a .cmd, so its output takes the same way as docker.exe's) refuses the node's container.
if (Get-Command powershell -ErrorAction SilentlyContinue) {
  Use-FreshState
  if ($present) { $env:FAKE_TAILSCALE_IP = $present }
  $nativeDir = Join-Path $work 'native-docker'
  New-Item -ItemType Directory -Force -Path $nativeDir | Out-Null
  @(
    '@echo off',
    'if "%1"=="info" exit /b 0',
    'if "%1"=="pull" goto ok',
    'if "%1"=="image" goto image',
    'if "%1"=="ps" exit /b 0',
    'if "%1"=="rm" exit /b 0',
    'if "%1"=="run" goto run',
    'echo Error response from daemon: No such object 1>&2',
    'exit /b 1',
    ':ok',
    'echo pulled',
    'exit /b 0',
    ':image',
    'echo sha256:fake-image',
    'exit /b 0',
    ':run',
    '>>"%FAKE_DOCKER_ROOT%\native-runs.txt" echo run',
    'echo docker: Error response from daemon: Ports are not available: exposing port TCP 100.88.1.2:8001 -^> 0.0.0.0:0: listen tcp4 100.88.1.2:8001: bind: The requested address is not valid in its context. 1>&2',
    'exit /b 125'
  ) | Set-Content -Encoding ASCII -Path (Join-Path $nativeDir 'docker.cmd')
  $pathBefore = $env:PATH
  $env:PATH = "$nativeDir$([IO.Path]::PathSeparator)$env:PATH"
  try {
    Check ((Get-Command docker).Source -eq (Join-Path $nativeDir 'docker.cmd')) 'docker resolves to the native fake' ([pscustomobject]@{ Output = (Get-Command docker).Source })
    $old = Invoke-Launcher @('new-container', '--image', 'autobyteus/test', '--tag', 'v1') -Shell 'powershell'
  } finally {
    $env:PATH = $pathBefore
  }
  $runsFile = Join-Path $env:FAKE_DOCKER_ROOT 'native-runs.txt'
  $nativeRuns = if (Test-Path $runsFile) { @(Get-Content -Path $runsFile).Count } else { 0 }
  $flat = $old.Output -replace '\r?\n', ''
  Check ($old.Code -ne 0 -and $nativeRuns -eq 1) "Windows PowerShell 5.1: one run for a missing address ($nativeRuns)" $old
  Check ($flat -match 'docker run failed: ' -and $flat -match 'requested address is not valid in its context' -and $flat -match $hint -and $flat -match "$node $kept") 'Windows PowerShell 5.1: the error holds Docker''s text, the cause and the kept volumes' $old
} else {
  Write-Host 'SKIP  step 8 under Windows PowerShell 5.1: this computer has no powershell'
}

Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
if ($failures.Count -gt 0) { Write-Host "`n$($failures.Count) check(s) failed: $($failures -join '; ')"; exit 1 }
Write-Host "`nAll launcher access-code checks passed."
