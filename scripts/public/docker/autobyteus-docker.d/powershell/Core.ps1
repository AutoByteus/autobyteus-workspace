
$ErrorActionPreference = 'Stop'
$Script:LauncherLabelKey = 'com.autobyteus.launcher'
$Script:LauncherLabelValue = 'server-docker'
$Script:NodeLabelKey = 'com.autobyteus.nodeName'
$Script:ConfigLabelKey = 'com.autobyteus.configHash'
$Script:ConfigHashVersion = 'v11'
$Script:NodeNamePrefix = 'autobyteus-server'
$Script:DefaultNodeName = "$($Script:NodeNamePrefix)-0"
$Script:DefaultImage = 'autobyteus/autobyteus-server'
$Script:DefaultTag = 'latest'
$Script:MaxRunAttempts = 5
$Script:WorkspaceContainerPath = '/home/autobyteus/workspace'
$Script:SharedContainerPath = '/home/autobyteus/shared'
$Script:TempWorkspaceEnvValue = $Script:WorkspaceContainerPath
$Script:ServerPackagesContainerPath = '/home/autobyteus/server-packages'
$Script:ChromiumProfileContainerPath = '/home/vncuser/.config/chromium'

function Show-AutoByteusDockerHelp {
@"
AutoByteus Docker node launcher

Usage:
  autobyteus-docker <command> [options]
  powershell -NoProfile -ExecutionPolicy Bypass -Command "irm <script-url> | iex; autobyteus-docker install"

Commands:
  install            Install or replace the local autobyteus-docker CLI
  new-container [--allow-local-network]
                     Create a new Docker node with automatic indexed name and ports, and print its access code
  vpn [--name <node>] [--port <port>] [--address <address>]
                     Start a VPN on a computer without a window (AutoByteus WireGuard VPN): print the join code, the
                     access code and the UDP port to allow. Uses your only node, or makes one
  access-code [--name <node>]
                     Print a one-time access code to add a node in the desktop app (valid 30 minutes)
  upgrade --all      Upgrade all managed Docker nodes using their saved image refs
  destroy --all      Remove all managed Docker nodes, keeping named volumes
  destroy --name <node>
                     Remove one managed Docker node and keep named volumes
  reset              Destroy all managed Docker nodes, then create autobyteus-server-0
  workspace paths    Show host/container paths for node and shared workspaces
  workspace apply    Recreate node(s) to apply shared workspace bind mounts safely
  storage            Show named volumes and host bind mounts for node(s)
  urls | ports       Show Backend and GraphQL URLs
  status | ps        Show managed Docker nodes and the server version each runs
  update [--name <node> | --all] [--version <X.Y.Z[-beta.N]>]
                     Update the server inside running node(s), keeping the container and image
  logs               Show Docker logs for a managed node
  stop [--all]       Stop one or all managed Docker nodes
  help               Show this help

Advanced temporary use: powershell -NoProfile -ExecutionPolicy Bypass -Command "irm <script-url> | iex; autobyteus-docker <command> [options]"

Options:
  --name <name>      Friendly node name for status/logs/urls/stop (default: $Script:DefaultNodeName); destroy requires it explicitly
  --tag <tag>        Docker image tag (default: $Script:DefaultTag; explicit upgrade --all retargets all nodes, explicit vpn its node)
  --image <image>    Docker image repository or full image ref (default: $Script:DefaultImage; explicit upgrade --all retargets all nodes, explicit vpn its node)
  --port <port>      For vpn: the VPN's UDP port, 1024 to 65535 (default: the node's saved port, else 51820)
  --address <address>
                     For vpn: this computer's public address or domain name, when the node cannot find it
  --all              Required for upgrade/destroy; also applies stop/status/workspace/storage to all managed nodes
  --version <ver>    For update: the server version to update to (default: the newest on the node's track)
  --allow-local-network
                     For new-container: publish the node on every address of this computer (your local network
                     too), not only on this computer and its Tailscale address
  -h, --help         Show this help

In-place update (update):
  Without --version a node follows its saved image tag: latest or latest-zh -> the newest stable
  release, beta -> the newest release, beta or stable. A node pinned to a version tag or using another
  image needs --version. Only newer, signed server packages are accepted; a failed update leaves the
  old version running. A server that needs a newer system than the image has needs upgrade --all.

Access:
  Every request to a node needs a key. The desktop app gets one for an access code: run access-code on
  this computer and paste the code in the app (Manage Nodes > Add node > Access code). A node is published on this computer
  and, when Tailscale runs, on this computer's Tailscale address; --allow-local-network publishes it on
  every address. The VPN that vpn starts has its own UDP port, published on every address; only devices its owner
  added are answered there. The code carries the address another computer reaches the node at: the Tailscale address,
  else the local-network address with --allow-local-network, else this computer only (127.0.0.1).
  access-code first applies the current launcher configuration (a node created by an older launcher is
  recreated once, keeping its named volumes and port). It needs a node server with access codes; an older
  node is asked to update first (update --name <node>).

Release tracks:
  latest             Newest stable release (default). Plain upgrade --all keeps nodes on their saved tag.
  beta               Newest build, beta or stable. Switch once with: upgrade --all --tag beta
                     Later plain upgrade --all runs then follow each newer build.
  Back to stable:    upgrade --all --tag latest
                     Caution: only switch back once a stable release at least as new as your beta
                     is available. Otherwise an older server runs on data a newer version may have migrated.

State:
  AUTOBYTEUS_DOCKER_INSTALL_DIR overrides the install directory.
  Default install directory: %LOCALAPPDATA%\AutoByteus\bin
  AUTOBYTEUS_DOCKER_STATE_DIR overrides the state directory.
  Default state directory: %LOCALAPPDATA%\AutoByteus\docker-server
  AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR overrides the shared workspace root.
  Default shared workspace: %LOCALAPPDATA%\AutoByteus\docker-server\shared-workspace
  A state directory manages only its own nodes. Nodes a state directory other than the default one creates are named
  autobyteus-server-<state id>-<n>, and so are their volumes.
"@
}

function Write-LauncherInfo([string]$Message) { Write-Host "[AutoByteus Docker] $Message" }
function Fail-Launcher([string]$Message) { throw "error: $Message" }

# One line when a newer launcher is published (autobyteus-344 FU-009): upgrade, update and status read
# launcher-revision.json from the launcher's source (3 s at most, no API quota). A failed read prints nothing.
function Write-LauncherRevisionNotice {
  $own = if ($Script:AUTOBYTEUS_DOCKER_LAUNCHER_REVISION) { [int]$Script:AUTOBYTEUS_DOCKER_LAUNCHER_REVISION } else { 0 }
  $base = if ($env:AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE) { $env:AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE } else { $Script:AutoByteusDockerPublicSourceBaseDefault }
  if (-not $base) { return }
  $base = $base.TrimEnd('/')
  try {
    $published = Invoke-RestMethod -Uri "$base/launcher-revision.json" -TimeoutSec 3 -ErrorAction Stop
    $revision = [int]$published.revision
  } catch { return }
  if ($revision -gt $own) {
    Write-LauncherInfo "A newer AutoByteus Docker launcher is available (revision $revision; this one is $own). Reinstall it: powershell -NoProfile -ExecutionPolicy Bypass -Command `"irm $base/autobyteus-docker.ps1 | iex; autobyteus-docker install`""
  }
}
function Get-NowUtc { (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ') }

function Get-StateRoot {
  if ($env:AUTOBYTEUS_DOCKER_STATE_DIR) { return $env:AUTOBYTEUS_DOCKER_STATE_DIR }
  $localAppData = $env:LOCALAPPDATA
  if (-not $localAppData) { $localAppData = Join-Path $HOME 'AppData\Local' }
  Join-Path $localAppData 'AutoByteus\docker-server'
}

function Get-StateDir { Join-Path (Get-StateRoot) 'nodes' }
function Ensure-StateDir { New-Item -ItemType Directory -Force -Path (Get-StateDir) | Out-Null }

function Get-SharedWorkspaceRoot {
  if ($env:AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR) { return $env:AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR }
  Join-Path (Get-StateRoot) 'shared-workspace'
}

function Get-NodeWorkspaceHostPath([string]$NodeName) {
  Join-Path (Join-Path (Get-SharedWorkspaceRoot) 'nodes') (Normalize-NodeName $NodeName)
}

function Get-SharedWorkspaceHostPath {
  Join-Path (Get-SharedWorkspaceRoot) 'shared'
}

function Ensure-SharedWorkspaceDirs([string]$NodeName) {
  New-Item -ItemType Directory -Force -Path (Get-NodeWorkspaceHostPath $NodeName) | Out-Null
  New-Item -ItemType Directory -Force -Path (Get-SharedWorkspaceHostPath) | Out-Null
}


function Normalize-NodeName([string]$Raw) {
  if ([string]::IsNullOrWhiteSpace($Raw)) { $Raw = $Script:DefaultNodeName }
  $normalized = $Raw.ToLowerInvariant() -replace '[^a-z0-9]+', '-'
  $normalized = $normalized.Trim('-')
  if ([string]::IsNullOrWhiteSpace($normalized)) { return $Script:DefaultNodeName }
  $normalized
}

function Get-StatePath([string]$NodeName) {
  Join-Path (Get-StateDir) "$(Normalize-NodeName $NodeName).json"
}

function Read-NodeState([string]$NodeName) {
  $path = Get-StatePath $NodeName
  if (-not (Test-Path $path)) { return $null }
  Get-Content -Raw -Path $path | ConvertFrom-Json
}

function Save-NodeState($State) {
  $path = Get-StatePath $State.nodeName
  $State.updatedAt = Get-NowUtc
  $volumePrefix = Get-VolumePrefix $State.nodeName
  $saved = [ordered]@{
    nodeName = $State.nodeName
    containerName = $State.containerName
    backendPort = [int]$State.backendPort
    imageRef = $State.imageRef
    configHash = $State.configHash
    allowLocalNetwork = [bool]$State.allowLocalNetwork
    volumePrefix = $volumePrefix
    createdAt = $State.createdAt
    updatedAt = $State.updatedAt
  }
  if ($State.vpnPort) { $saved.vpnPort = [int]$State.vpnPort }
  [pscustomobject]$saved | ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 -Path $path
}

function Assert-Docker {
  $dockerCommand = Get-Command docker -ErrorAction SilentlyContinue
  if (-not $dockerCommand) { Fail-Launcher 'Docker CLI was not found. Install Docker Desktop/Engine, then rerun this command.' }
  & docker info *> $null
  if ($LASTEXITCODE -ne 0) { Fail-Launcher 'Docker is not reachable. Start Docker Desktop/Engine, then rerun this command.' }
}

function Get-ImageRef([string]$Image, [string]$Tag) {
  $leaf = Split-Path -Leaf $Image
  if ($Image.Contains('@') -or $leaf.Contains(':')) { return $Image }
  "$Image`:$Tag"
}

function Get-StringSha256([string]$Value) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try { ($sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($Value)) | ForEach-Object { $_.ToString('x2') }) -join '' } finally { $sha.Dispose() }
}
