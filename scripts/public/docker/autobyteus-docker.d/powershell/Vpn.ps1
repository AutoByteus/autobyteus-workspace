# The VPN a node runs (AutoByteus VPN, autobyteus-945): the UDP port the node's container publishes for it, and
# the `vpn` command for a computer without a window. Only Docker's side sees this computer's ports, so the launcher checks
# the port itself, before it touches the node's container.
#
# The node's local control socket answers "vpn-start <json>" with one line: installing, starting, running with a join
# code, or why not. The launcher asks again every second until the VPN runs. The join code is printed only, never written
# to a file or a log. A node older than the VPN answers UNKNOWN_REQUEST: exit 3.
$Script:VpnDefaultPort = 51820
$Script:VpnWaitSeconds = 180
# Single quotes only: Windows PowerShell drops double quotes inside native command arguments, and empty arguments, so
# the port and the address arrive as "port=..." and "address=...".
$Script:VpnClientJs = 'const [socketPath,portArg,addressArg]=process.argv.slice(1);const port=portArg.slice(5),address=addressArg.slice(8);const s=require(''net'').createConnection(socketPath,()=>s.write(''vpn-start ''+JSON.stringify({port:port?Number(port):null,address:address||null})+''\n''));s.setTimeout(5000,()=>{console.error(''the node did not answer within 5 seconds'');process.exit(1)});let d='''';s.setEncoding(''utf8'');s.on(''data'',(c)=>{d+=c});s.on(''end'',()=>{let r={};try{r=JSON.parse(d)}catch{}if(r.error===''UNKNOWN_REQUEST'')process.exit(3);if(r.state===''running'')console.log(''running ''+r.port+'' ''+r.expiresAt+'' ''+r.joinCode);else if(r.state)console.log(''wait ''+r.state);else if(r.error)console.log(''error ''+r.error+'' ''+String(r.message||'''').replace(/\s+/g,'' ''));else{console.error(''no answer'');process.exit(1)}});s.on(''error'',(e)=>{console.error(e.message);process.exit(1)})'

# The name under which members and phones see the VPN's server: this computer's own, so that its owner knows it again;
# the node's when that can't be read. Without it they would see the container's ID, which changes with every new one. It
# is not part of the configuration hash: a renamed computer does not make the container anew.
function Get-VpnServerName([string]$NodeName) {
  $name = [string]$env:COMPUTERNAME
  if ($name -and $name -ne 'localhost') { return $name }
  $NodeName
}

function Get-VpnPortTakenMessage([int]$Port) {
  "UDP port $Port is already used on this computer. Quit the program that uses it and run this again, or choose another port with vpn --port <port>."
}

# A running container holds its published ports itself, so Docker is asked only about a port it does not publish yet.
function Test-PublishesUdpPort([string]$ContainerName, [int]$Port) {
  if (-not (Test-ContainerRunning $ContainerName)) { return $false }
  & docker port $ContainerName "$Port/udp" *> $null
  $LASTEXITCODE -eq 0
}

# Refuses, before anything is changed, when this computer cannot publish the node's VPN port: a throwaway container of
# the node's image takes the port and ends at once. Docker itself answers, the same on every system.
function Assert-VpnPortFree([string]$ContainerName, [string]$ImageRef, [int]$Port) {
  if (-not $Port) { return }
  # A taken port arrives on standard error, which must not end the launcher (see Show-AccessCodeOfRunningNode). Each
  # line is taken as text: Windows PowerShell 5.1 would wrap it in a file.
  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    if (Test-PublishesUdpPort $ContainerName $Port) { return }
    $output = (& docker run --rm -p "${Port}:${Port}/udp" --entrypoint true $ImageRef 2>&1 | ForEach-Object { "$_" }) -join "`n"
    $exitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }
  if ($exitCode -eq 0) { return }
  if (Test-BindFailure $output) { Fail-Launcher (Get-VpnPortTakenMessage $Port) }
  Fail-Launcher "Docker could not check UDP port $Port; nothing was changed. Docker said: $output"
}

# The port was taken between the check and the start: the same answer. No other node port would help.
function Assert-VpnPortNotRefused([string]$Output, [int]$Port) {
  # Docker's message may have been wrapped on the way here.
  $text = $Output -replace '\r?\n', ''
  if (-not $Port -or -not (Test-BindFailure $text)) { return }
  if ($text -match "(0\.0\.0\.0|\[::\]):$Port([^0-9]|`$)") { Fail-Launcher (Get-VpnPortTakenMessage $Port) }
}

# The node `vpn` starts the VPN of: the named one, else the only one, else a new one.
function Get-VpnNodeName([string]$NameArg) {
  if ($NameArg) {
    $node = Normalize-NodeName $NameArg
    if (-not (Test-NodeKnownForApply $node)) { Fail-Launcher "No managed Docker node found for $node. Without --name, vpn uses your only node or makes one." }
    return $node
  }
  $names = @(Get-ManagedNodeNames)
  if ($names.Count -eq 0) { return Get-NextNodeName }
  if ($names.Count -eq 1) { return $names[0] }
  Fail-Launcher "More than one node is here. Choose one with vpn --name <node>:$(($names | ForEach-Object { "`n  $_" }) -join '')"
}

function Get-VpnStartFailureMessage([string]$Code, [string]$Message) {
  if ($Code -eq 'NO_ADDRESS') {
    if (-not $Message) { $Message = 'The public address could not be found.' }
    return "$Message Run it again with --address <public address>."
  }
  if ($Code -eq 'ADDRESS_INVALID') {
    if (-not $Message) { $Message = 'The address cannot be used.' }
    return "$Message Check --address."
  }
  if ($Message) { return $Message }
  "The VPN could not start ($Code)."
}

# Asks the node until its VPN runs, and returns its port, the code's expiry and the join code. One attempt is bound by
# the client's own 5 s socket timeout, the wait by wall-clock time.
function Wait-ForVpn([string]$NodeName, [string]$ContainerName, [string]$Port, [string]$Address) {
  $stopwatch = [Diagnostics.Stopwatch]::StartNew()
  $lastMessageAt = -1
  while ($true) {
    # A failed attempt's stderr must not end the wait (see Show-AccessCodeOfRunningNode).
    $previousErrorActionPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
      $answer = & docker exec $ContainerName node -e $Script:VpnClientJs $Script:NodeControlSocket "port=$Port" "address=$Address" 2>&1
      $exitCode = $LASTEXITCODE
    } finally {
      $ErrorActionPreference = $previousErrorActionPreference
    }
    if ($exitCode -eq 3) {
      Fail-Launcher "$NodeName runs a server older than the VPN: update it (autobyteus-docker update --name $NodeName), then try again."
    }
    $line = ([string](@($answer)[-1])).Trim()
    if ($exitCode -eq 0) {
      $parts = $line.Split(' ', 3)
      if ($parts[0] -eq 'running') {
        $rest = $parts[2].Split(' ', 2)
        return [pscustomobject]@{ port = [int]$parts[1]; expiresAt = $rest[0]; joinCode = $rest[1] }
      }
      if ($parts[0] -eq 'error') {
        Fail-Launcher (Get-VpnStartFailureMessage $parts[1] $(if ($parts.Count -gt 2) { $parts[2] } else { '' }))
      }
    }
    $elapsed = [int]$stopwatch.Elapsed.TotalSeconds
    if ($lastMessageAt -eq -1) {
      Write-LauncherInfo "Waiting for the VPN of $NodeName to start (up to $Script:VpnWaitSeconds seconds)..."
      $lastMessageAt = $elapsed
    } elseif (($elapsed - $lastMessageAt) -ge 10) {
      Write-LauncherInfo "Still waiting for the VPN of $NodeName ($elapsed s)..."
      $lastMessageAt = $elapsed
    }
    if ($stopwatch.Elapsed.TotalSeconds -ge $Script:VpnWaitSeconds) {
      Fail-Launcher "The VPN of $NodeName did not start within $Script:VpnWaitSeconds seconds (last answer: $line). Check: autobyteus-docker logs --name $NodeName"
    }
    Start-Sleep -Seconds 1
  }
}

# vpn: publishes the VPN's port on the node's container, waits until the node runs the VPN, and prints what the owner
# needs: the join code for his computer, the access code that controls this node, and the port to allow. When the node
# answers another port than the published one (the owner changed it on the page), that one is published and asked again.
function Start-Vpn([string]$NodeName, [string]$ImageRef, [string]$Port, [string]$Address) {
  $state = Read-NodeState $NodeName
  $published = if ($Port) { [int]$Port } elseif ($state -and $state.vpnPort) { [int]$state.vpnPort } else { $Script:VpnDefaultPort }
  while ($true) {
    $Script:RequestedVpnPort = $published
    Start-Node $NodeName $ImageRef ($NodeName -eq $Script:DefaultNodeName) -NoUrls
    $state = Read-NodeState $NodeName
    $answer = Wait-ForVpn $NodeName $state.containerName $Port $Address
    if ($answer.port -eq $published) { break }
    Write-LauncherInfo "The VPN of $NodeName uses UDP port $($answer.port); publishing that one."
    $published = $answer.port
  }
  Write-Host ''
  Write-Host 'In AutoByteus on your computer, paste this join code under "Join a VPN you already started".'
  Write-Host "Join code for ${NodeName}: $($answer.joinCode)"
  Write-Host "Valid once, until $($answer.expiresAt)."
  Show-AccessCodeOfRunningNode $NodeName
  Write-Host ''
  Write-Host "Allow UDP port $published in your provider's firewall."
}
