# Launcher desired container configuration: the config hash, the docker run arguments and the
# storage text, which all name the same volumes and mounts.

# True when this computer has the address now: the system lets a socket bind to it. Nothing listens, so Windows asks no
# firewall question.
function Test-ComputerHasAddress([string]$Address) {
  $socket = [System.Net.Sockets.Socket]::new([System.Net.Sockets.AddressFamily]::InterNetwork, [System.Net.Sockets.SocketType]::Stream, [System.Net.Sockets.ProtocolType]::Tcp)
  try { $socket.Bind([System.Net.IPEndPoint]::new([System.Net.IPAddress]::Parse($Address), 0)); return $true } catch { return $false } finally { $socket.Dispose() }
}

# This computer's Tailscale IPv4 address: what the first Tailscale CLI found answers, while this computer has it (the CLI
# names the address while Tailscale is off too); nothing otherwise.
function Get-HostTailscaleAddress {
  $candidates = @('tailscale', '/Applications/Tailscale.app/Contents/MacOS/Tailscale')
  if ($env:ProgramFiles) { $candidates += (Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe') }
  foreach ($candidate in $candidates) {
    if (-not $candidate -or -not (Get-Command $candidate -ErrorAction SilentlyContinue)) { continue }
    $answer = & $candidate ip -4 2>$null
    $address = ([string](@($answer)[0])).Trim()
    if ($LASTEXITCODE -eq 0 -and $address -match '^100\.\d+\.\d+\.\d+$' -and (Test-ComputerHasAddress $address)) { return $address }
    return $null
  }
  $null
}

# Where the node's port is published (node access model NA-4): this computer, and its Tailscale address while it has it;
# every address with --allow-local-network. A container cannot tell this computer from the local network, so the
# published addresses are the node's network admission.
function Get-PublishAddresses($State) {
  if ([bool]$State.allowLocalNetwork) { return @('all') }
  $addresses = @('127.0.0.1')
  $tailscale = Get-HostTailscaleAddress
  if ($tailscale) { $addresses += $tailscale }
  $addresses
}

# The old `<node>-workspace` volume, when this node already has it (FU-004, autobyteus-344). Only such a node mounts it
# and names it in its config hash and storage text, so an existing node keeps its hash and is not recreated; a new
# node gets none. Nothing else reads the volume.
function Get-LegacyWorkspaceVolume([string]$NodeName) {
  $volume = "$(Get-VolumePrefix $NodeName)-workspace"
  & docker volume inspect $volume *> $null
  if ($LASTEXITCODE -eq 0) { return $volume }
  return $null
}

function Get-StateConfigHash($State) {
  $nodeName = [string]$State.nodeName
  $volumePrefix = Get-VolumePrefix $nodeName
  $workspaceVolume = Get-LegacyWorkspaceVolume $nodeName
  $lines = @(
    "version=$Script:ConfigHashVersion",
    "state=$(Get-StateIdentity)",
    "node=$nodeName",
    "image=$($State.imageRef)",
    "backend=$($State.backendPort)"
  )
  if ($workspaceVolume) { $lines += "workspace_volume=$workspaceVolume" }
  if ($State.vpnPort) { $lines += "vpn_port=$($State.vpnPort)" }
  $lines += @(
    "data_volume=$volumePrefix-data",
    "root_volume=$volumePrefix-root-home",
    "chromium_profile_volume=$volumePrefix-chromium-profile",
    "chromium_profile_target=$Script:ChromiumProfileContainerPath",
    "server_packages_volume=$volumePrefix-server-packages",
    "server_packages_target=$Script:ServerPackagesContainerPath",
    "shared_workspace_root=$(Get-SharedWorkspaceRoot)",
    "node_workspace_host=$(Get-NodeWorkspaceHostPath $nodeName)",
    "node_workspace_target=$Script:WorkspaceContainerPath",
    "shared_workspace_host=$(Get-SharedWorkspaceHostPath)",
    "shared_workspace_target=$Script:SharedContainerPath",
    "temp_workspace_env=AUTOBYTEUS_TEMP_WORKSPACE_DIR=$Script:TempWorkspaceEnvValue",
    "server_host=http://localhost:$($State.backendPort)",
    "publish=$((Get-PublishAddresses $State) -join ',')"
  )
  Get-StringSha256 ($lines -join "`n")
}

function Get-ContainerRunArgs($State, [string]$NodeWorkspaceHost, [string]$SharedWorkspaceHost) {
  $nodeName = [string]$State.nodeName
  $volumePrefix = Get-VolumePrefix $nodeName
  $workspaceVolume = Get-LegacyWorkspaceVolume $nodeName
  $workspaceArgs = @()
  if ($workspaceVolume) { $workspaceArgs = @('-v', "${workspaceVolume}:/app/autobyteus-server-ts/workspace") }
  $publishArgs = @()
  foreach ($address in @(Get-PublishAddresses $State)) {
    if ($address -eq 'all') { $publishArgs += @('-p', "$($State.backendPort):8000") } else { $publishArgs += @('-p', "${address}:$($State.backendPort):8000") }
  }
  # The VPN this node runs is reached from outside: its devices are admitted by their keys, not by the published address.
  if ($State.vpnPort) { $publishArgs += @('-p', "$($State.vpnPort):$($State.vpnPort)/udp") }
  $nameArgs = @()
  if ($State.vpnPort) { $nameArgs = @('--hostname', (Get-VpnServerName $nodeName)) }
  @(
    'run', '-d',
    '--name', $State.containerName
  ) + $nameArgs + @(
    '--restart', 'unless-stopped',
    '--label', "$Script:LauncherLabelKey=$Script:LauncherLabelValue",
    '--label', "$Script:NodeLabelKey=$($State.nodeName)",
    '--label', "$Script:StateLabelKey=$(Get-StateIdentity)",
    '--label', "$Script:ConfigLabelKey=$($State.configHash)",
    '-e', 'AUTOBYTEUS_DATA_DIR=/home/autobyteus/data',
    '-e', 'AUTOBYTEUS_BIND_HOST=0.0.0.0',
    '-e', 'AUTOBYTEUS_SERVER_PORT=8000',
    '-e', "AUTOBYTEUS_SERVER_HOST=http://localhost:$($State.backendPort)",
    '-e', 'APP_ENV=production',
    '-e', 'LOG_LEVEL=INFO',
    '-e', "AUTOBYTEUS_TEMP_WORKSPACE_DIR=$Script:TempWorkspaceEnvValue"
  ) + $workspaceArgs + @(
    '-v', "$volumePrefix-data:/home/autobyteus/data",
    '-v', "$volumePrefix-root-home:/root",
    '-v', "$volumePrefix-chromium-profile:$Script:ChromiumProfileContainerPath",
    '-v', "$volumePrefix-server-packages:$Script:ServerPackagesContainerPath",
    '--cap-add', 'SYS_ADMIN',
    '--security-opt', 'seccomp=unconfined'
  ) + $publishArgs + @(
    '--mount', "type=bind,source=$NodeWorkspaceHost,target=$Script:WorkspaceContainerPath",
    '--mount', "type=bind,source=$SharedWorkspaceHost,target=$Script:SharedContainerPath"
  )
}

function Write-StorageForNode([string]$NodeName) {
  $volumePrefix = Get-VolumePrefix $NodeName
  $workspaceVolume = Get-LegacyWorkspaceVolume $NodeName
  $workspaceLine = if ($workspaceVolume) { "`n  $workspaceVolume -> /app/autobyteus-server-ts/workspace (existing build/runtime workspace volume)" } else { '' }
@"
AutoByteus Docker storage: $NodeName
Private Docker named volumes (kept during recreate/destroy/reset):
  $volumePrefix-data -> /home/autobyteus/data (private server app state: DB, logs, memory, media, agents, skills)
  $volumePrefix-root-home -> /root (Codex/Claude auth and root home settings)
  $volumePrefix-chromium-profile -> $Script:ChromiumProfileContainerPath (private Chromium browser profile state: cookies, local storage, preferences)
  $volumePrefix-server-packages -> $Script:ServerPackagesContainerPath (server packages the node installed in place, and the starter's update state)$workspaceLine
Host bind mounts (host-visible user files):
  $(Get-NodeWorkspaceHostPath $NodeName) -> $Script:WorkspaceContainerPath (this node's user workspace and default temp workspace)
  $(Get-SharedWorkspaceHostPath) -> $Script:SharedContainerPath (shared across launcher-managed Docker nodes)
Launcher state directory: $(Get-StateRoot)
Note: adding these bind mounts to an existing container requires recreation; workspace apply keeps the named volumes above.
Note: existing /home/autobyteus/data/temp_workspace files remain in the data volume, but the default temp workspace becomes $Script:WorkspaceContainerPath after apply.
"@ | Write-Host
}
