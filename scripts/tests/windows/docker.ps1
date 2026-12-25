# A Docker CLI double for the PowerShell launcher's Windows smoke (autobyteus-661 DEC-661-03), the PowerShell twin of the
# bash fake in test_public_docker_launcher_shared_workspace.py. Put its folder first on PATH: PowerShell then runs it
# in-process for `& docker …`, so arguments arrive exactly as the launcher passes them. State lives in FAKE_DOCKER_ROOT
# (one JSON file per container). Every path ends with `exit`, so the launcher's $LASTEXITCODE is always set.
#   FAKE_ACCESS_CODE_OLDER=1   the node predates access codes: the access-code client exits 3.
#   FAKE_UDP_BUSY=<port>       the computer's UDP port is taken (autobyteus-945): the launcher's check of it fails.
#   FAKE_RUN_REFUSAL=<text>    every run of a node's container is refused with this text (autobyteus-953).
# Volumes are files in FAKE_DOCKER_ROOT\volumes: `run -v <name>:…` creates one, `volume inspect` finds it (autobyteus-623).
$root = $env:FAKE_DOCKER_ROOT
if (-not $root) { [Console]::Error.WriteLine('FAKE_DOCKER_ROOT is not set'); exit 1 }
$containers = Join-Path $root 'containers'
$volumes = Join-Path $root 'volumes'
New-Item -ItemType Directory -Force -Path $containers, $volumes | Out-Null
Add-Content -Path (Join-Path $root 'calls.txt') -Value ($args -join ' | ')

function Read-Meta([string]$Name) {
  $file = Join-Path $containers $Name
  if (-not $Name -or -not (Test-Path $file)) { return $null }
  Get-Content -Raw $file | ConvertFrom-Json
}

$command = if ($args.Count -gt 0) { [string]$args[0] } else { '' }
switch ($command) {
  'info' { exit 0 }
  'pull' { Write-Output "pulled $($args[1])"; exit 0 }
  'image' {
    if ($args[1] -eq 'inspect') { Write-Output 'sha256:fake-image'; exit 0 }
    if ($args[1] -eq 'rm') { exit 0 }
  }
  'container' { if ($args[1] -eq 'inspect') { if (Read-Meta ([string]$args[2])) { exit 0 } else { exit 1 } } }
  'ps' {
    $filters = @()
    for ($i = 1; $i -lt $args.Count; $i++) { if ($args[$i] -eq '--filter') { $filters += [string]$args[$i + 1]; $i++ } elseif ($args[$i] -eq '--format') { $i++ } }
    foreach ($file in Get-ChildItem -File $containers) {
      $meta = Get-Content -Raw $file.FullName | ConvertFrom-Json
      $include = $true
      foreach ($filter in $filters) {
        if ($filter -like 'label=com.autobyteus.launcher=*') { if ($meta.launcher -ne $filter.Substring('label=com.autobyteus.launcher='.Length)) { $include = $false } }
        elseif ($filter -like 'label=com.autobyteus.nodeName=*') { if ($meta.nodeName -ne $filter.Substring('label=com.autobyteus.nodeName='.Length)) { $include = $false } }
        elseif ($filter -like 'label=com.autobyteus.launcher.state=*') { if ([string]$meta.state -ne $filter.Substring('label=com.autobyteus.launcher.state='.Length)) { $include = $false } }
      }
      if ($include) { Write-Output $file.Name }
    }
    exit 0
  }
  'inspect' {
    $format = ''; $name = ''
    for ($i = 1; $i -lt $args.Count; $i++) { if ($args[$i] -eq '--format') { $format = [string]$args[$i + 1]; $i++ } else { $name = [string]$args[$i] } }
    $meta = Read-Meta $name
    if (-not $meta) { exit 1 }
    if ($format -like '*.Image*') { Write-Output 'sha256:fake-image' }
    elseif ($format -like '*.State.Running*') { Write-Output 'true' }
    elseif ($format -like '*.State.Status*') { Write-Output 'running' }
    elseif ($format -like '*json .State*') { Write-Output '{"Running":true,"Status":"running","ExitCode":0,"Error":""}' }
    elseif ($format -like '*com.autobyteus.launcher.state*') { if ($meta.state) { Write-Output $meta.state } else { Write-Output '<no value>' } }
    elseif ($format -like '*com.autobyteus.launcher*') { Write-Output $meta.launcher }
    elseif ($format -like '*com.autobyteus.nodeName*') { Write-Output $meta.nodeName }
    elseif ($format -like '*com.autobyteus.configHash*') { Write-Output $meta.configHash }
    else { Write-Output '' }
    exit 0
  }
  'port' {
    # `port <container> <p>/udp`: answers for a container that publishes it.
    $meta = Read-Meta ([string]$args[1])
    if ($meta -and "$($meta.udpPort)/udp" -eq [string]$args[2]) { Write-Output "0.0.0.0:$($meta.udpPort)"; exit 0 }
    exit 1
  }
  'run' {
    # `run --rm -p P:P/udp --entrypoint true <image>`: the launcher's check of a UDP port.
    if ($args[1] -eq '--rm') {
      $udp = ([string]$args[3]).Split(':')[0]
      if ($udp -eq [string]$env:FAKE_UDP_BUSY) {
        # On the output stream: an in-process script's console writes never reach the launcher, a real docker.exe's do.
        Write-Output "docker: Error response from daemon: Bind for 0.0.0.0:$udp failed: port is already allocated"
        exit 125
      }
      exit 0
    }
    Add-Content -Path (Join-Path $root 'run-args.txt') -Value ($args -join ' | ')
    # On the output stream, as the port check above.
    if ($env:FAKE_RUN_REFUSAL) { Write-Output "docker: Error response from daemon: $($env:FAKE_RUN_REFUSAL)"; exit 125 }
    $name = 'unnamed'; $meta = [ordered]@{ launcher = 'server-docker'; nodeName = ''; configHash = ''; state = ''; udpPort = '' }
    for ($i = 1; $i -lt $args.Count; $i++) {
      if ($args[$i] -eq '--name') { $name = [string]$args[$i + 1]; $i++ }
      elseif ($args[$i] -eq '-p') { if (([string]$args[$i + 1]).EndsWith('/udp')) { $meta.udpPort = ([string]$args[$i + 1]).Split(':')[0] }; $i++ }
      elseif ($args[$i] -eq '-v') { $volume = ([string]$args[$i + 1]).Split(':')[0]; Set-Content -Path (Join-Path $volumes $volume) -Value ''; $i++ }
      elseif ($args[$i] -eq '--label') {
        $label = [string]$args[$i + 1]; $i++
        if ($label -like 'com.autobyteus.launcher=*') { $meta.launcher = $label.Split('=', 2)[1] }
        elseif ($label -like 'com.autobyteus.nodeName=*') { $meta.nodeName = $label.Split('=', 2)[1] }
        elseif ($label -like 'com.autobyteus.configHash=*') { $meta.configHash = $label.Split('=', 2)[1] }
        elseif ($label -like 'com.autobyteus.launcher.state=*') { $meta.state = $label.Split('=', 2)[1] }
      }
    }
    if (-not $meta.nodeName) { $meta.nodeName = $name }
    $meta | ConvertTo-Json | Set-Content -Path (Join-Path $containers $name)
    Write-Output 'fake-container-id'
    exit 0
  }
  'volume' { if ($args[1] -eq 'inspect') { if (Test-Path (Join-Path $volumes ([string]$args[2]))) { exit 0 } else { exit 1 } } }
  'rm' { foreach ($arg in $args[1..($args.Count - 1)]) { if ($arg -ne '-f') { Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $containers $arg) } }; exit 0 }
  'start' { Write-Output $args[1]; exit 0 }
  'stop' { Write-Output $args[1]; exit 0 }
  'logs' { Write-Output 'fake logs'; exit 0 }
  'exec' {
    # `exec <container> node -e <client> <socket> <published address>`: the node's local control socket answering
    # `access-code`, printed as the launcher's client prints it ("<code> <expiresAt> <address>").
    if ($args[2] -eq 'node' -and $args[3] -eq '-e') {
      if (-not (Read-Meta ([string]$args[1]))) { exit 1 }
      if ($args[5] -ne '/home/autobyteus/data/node-access/local-control.sock') { exit 1 }
      # `vpn-start`: the arguments are kept, and the VPN runs on the port asked for.
      if (([string]$args[4]).Contains('vpn-start')) {
        Add-Content -Path (Join-Path $root 'vpn-requests.txt') -Value "$($args[6]) | $($args[7])"
        $port = ([string]$args[6]).Substring(5)
        if (-not $port) { $port = '51820' }
        Write-Output "running $port 2026-11-08T10:30:00.000Z abvpn_fake-$($args[1])"
        exit 0
      }
      if ($env:FAKE_ACCESS_CODE_OLDER) { [Console]::Error.WriteLine('the node does not know access codes'); exit 3 }
      Write-Output "abps_fake-$($args[1]) 2026-11-08T10:30:00.000Z $($args[6])"
      exit 0
    }
  }
}
[Console]::Error.WriteLine("unsupported fake docker command: $($args -join ' ')")
exit 1
