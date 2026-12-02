# Which Docker containers and volumes this launcher state directory owns (autobyteus-623 REQ-014), the twin of
# state-ownership.sh. Container and volume names are global on a Docker daemon, and launcher containers of every state
# directory carry the same launcher label, so the label alone does not tell whose a container is. Every daemon lookup of
# the launcher goes through Test-ContainerOwned; start, destroy and the all-node commands act only on what it owns.

$Script:StateLabelKey = 'com.autobyteus.launcher.state'
$Script:LauncherVolumeSuffixes = @('workspace', 'data', 'root-home', 'chromium-profile', 'server-packages')
$Script:StateIdentity = ''

function Test-WindowsHost { $env:OS -eq 'Windows_NT' }

# The account's default state root from the shell API, not %LOCALAPPDATA% (REQ-008): an environment override does not
# make a run the default state. The environment's root only when the API gives nothing.
function Get-AccountDefaultStateRoot {
  $localAppData = [Environment]::GetFolderPath('LocalApplicationData')
  if (-not $localAppData) { $localAppData = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { Join-Path $HOME 'AppData\Local' } }
  Join-Path $localAppData 'AutoByteus\docker-server'
}

function Get-CanonicalDir([string]$Path) {
  $full = [System.IO.Path]::GetFullPath($Path)
  $root = [System.IO.Path]::GetPathRoot($full)
  if ($full.Length -gt $root.Length) { $full = $full.TrimEnd([System.IO.Path]::DirectorySeparatorChar, [System.IO.Path]::AltDirectorySeparatorChar) }
  # Windows paths are case-insensitive: one spelling per directory.
  if (Test-WindowsHost) { $full = $full.ToLowerInvariant() }
  $full
}

# `default` when the state root is the account's default root; otherwise `s` and the first 10 hex characters of the
# SHA-256 of the canonical state root.
function Get-StateIdentity {
  if ($Script:StateIdentity) { return $Script:StateIdentity }
  $root = Get-CanonicalDir (Get-StateRoot)
  $Script:StateIdentity = if ($root -eq (Get-CanonicalDir (Get-AccountDefaultStateRoot))) { 'default' } else { 's' + (Get-StringSha256 $root).Substring(0, 10) }
  $Script:StateIdentity
}

# New nodes of the default state are named as before (autobyteus-server-<n>); another state's carry its identity
# (autobyteus-server-<identity>-<n>), so their containers and volumes never meet another state's names.
function Get-NodeNamePrefix {
  if ((Get-StateIdentity) -eq 'default') { return $Script:NodeNamePrefix }
  "$Script:NodeNamePrefix-$(Get-StateIdentity)"
}

# The node single-node commands and reset use by default: autobyteus-server-0, or another state's first node, unless that
# state already has an autobyteus-server-0 from before the identity names.
function Get-DefaultNodeName {
  if ((Get-StateIdentity) -eq 'default' -or (Test-Path (Get-StatePath $Script:DefaultNodeName))) { return $Script:DefaultNodeName }
  "$(Get-NodeNamePrefix)-0"
}

# The volume prefix a node's file records; nodes from before the record derive it from their name, as before.
function Get-VolumePrefix([string]$NodeName) {
  $state = Read-NodeState $NodeName
  if ($state -and $state.PSObject.Properties['volumePrefix'] -and $state.volumePrefix) { return [string]$state.volumePrefix }
  Normalize-NodeName $NodeName
}

# The containers this state's node files name: containerName, else nodeName, else the file's name.
function Get-StateContainerNames {
  $names = [System.Collections.Generic.List[string]]::new()
  if (-not (Test-Path (Get-StateDir))) { return ,$names }
  Get-ChildItem -Path (Get-StateDir) -Filter '*.json' | ForEach-Object {
    try {
      $state = Get-Content -Raw -Path $_.FullName | ConvertFrom-Json
      $name = if ($state.containerName) { $state.containerName } elseif ($state.nodeName) { $state.nodeName } else { [System.IO.Path]::GetFileNameWithoutExtension($_.Name) }
      [void]$names.Add([string]$name)
    } catch { }
  }
  ,$names
}

# A container is this state's when one of its node files names it, when its state label is this state's identity, or,
# for the default state only, when it is a launcher container without a state label (every node from before the
# label). A second state's unlabelled node is then claimed by both until its first recreate gives it its own label.
function Test-ContainerOwned([string]$ContainerName) {
  if (-not $ContainerName) { return $false }
  if ((Get-StateContainerNames).Contains($ContainerName)) { return $true }
  $stateLabel = Get-ContainerLabelValue $ContainerName $Script:StateLabelKey
  if ($null -eq $stateLabel) { return $false }
  if ($stateLabel -and $stateLabel -ne '<no value>') { return $stateLabel -ceq (Get-StateIdentity) }
  if ((Get-StateIdentity) -ne 'default') { return $false }
  (Get-ContainerLabelValue $ContainerName $Script:LauncherLabelKey) -ceq $Script:LauncherLabelValue
}

# This state's launcher containers on the daemon, by the ownership rule.
function Get-OwnedLauncherContainers {
  $containers = & docker ps -a --filter "label=$Script:LauncherLabelKey=$Script:LauncherLabelValue" --format '{{.Names}}' 2>$null
  foreach ($container in @($containers)) { if ($container -and (Test-ContainerOwned ([string]$container))) { [string]$container } }
}

function Get-OwnedContainerForNode([string]$NodeName) {
  $containers = & docker ps -a --filter "label=$Script:LauncherLabelKey=$Script:LauncherLabelValue" --filter "label=$Script:NodeLabelKey=$NodeName" --format '{{.Names}}' 2>$null
  foreach ($container in @($containers)) { if ($container -and (Test-ContainerOwned ([string]$container))) { return [string]$container } }
  $null
}

function Assert-ContainerOwned([string]$ContainerName) {
  if (-not (Test-ContainerExists $ContainerName)) { return }
  if (Test-ContainerOwned $ContainerName) { return }
  Fail-Launcher "Container $ContainerName belongs to another launcher state directory than $(Get-StateRoot); no changes were made."
}

# A node mounts existing volumes only when they are its own: its node file names their prefix, this state owns the node's
# container that uses them (the one being recreated), or the prefix is one of this state's node names
# (autobyteus-server-<n> for the default state, autobyteus-server-<identity>-<n> for another).
function Assert-VolumesOwned([string]$NodeName, [string]$ContainerName) {
  if (Test-Path (Get-StatePath $NodeName)) { return }
  if ((Test-ContainerExists $ContainerName) -and (Test-ContainerOwned $ContainerName)) { return }
  $prefix = Get-VolumePrefix $NodeName
  if ($prefix -match "^$([regex]::Escape((Get-NodeNamePrefix)))-\d+$") { return }
  foreach ($suffix in $Script:LauncherVolumeSuffixes) {
    & docker volume inspect "$prefix-$suffix" *> $null
    if ($LASTEXITCODE -eq 0) { Fail-Launcher "Volume $prefix-$suffix exists and is not this launcher state's ($(Get-StateRoot)); no changes were made." }
  }
}
