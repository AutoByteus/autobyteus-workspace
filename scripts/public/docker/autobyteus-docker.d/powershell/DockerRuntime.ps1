function Assert-Docker {
  $dockerCommand = Get-Command docker -ErrorAction SilentlyContinue
  if (-not $dockerCommand) { Fail-Launcher 'Docker CLI was not found. Install Docker Desktop/Engine, then rerun this command.' }
  & docker info *> $null
  if ($LASTEXITCODE -ne 0) { Fail-Launcher 'Docker is not reachable. Start Docker Desktop/Engine, then rerun this command.' }
}

function Test-ContainerExists([string]$ContainerName) {
  & docker container inspect $ContainerName *> $null
  $LASTEXITCODE -eq 0
}

function Test-ManagedContainer([string]$ContainerName) {
  $value = & docker inspect --format "{{ index .Config.Labels `"$Script:LauncherLabelKey`" }}" $ContainerName 2>$null
  $LASTEXITCODE -eq 0 -and $value -eq $Script:LauncherLabelValue
}

function Get-ContainerLabelValue([string]$ContainerName, [string]$LabelKey) {
  $value = & docker inspect --format "{{ index .Config.Labels `"$LabelKey`" }}" $ContainerName 2>$null
  if ($LASTEXITCODE -ne 0) { return $null }; [string]$value
}

function Get-ExactManagedContainerNames([string]$NodeName) {
  $containers = & docker ps -a --filter "label=$Script:LauncherLabelKey=$Script:LauncherLabelValue" --filter "label=$Script:NodeLabelKey=$NodeName" --format '{{.Names}}' 2>$null
  if ($LASTEXITCODE -ne 0) { Fail-Launcher "Could not enumerate Docker containers for $NodeName." }
  $matches = [System.Collections.Generic.List[string]]::new()
  foreach ($container in @($containers)) {
    if (-not $container) { continue }
    $launcher = Get-ContainerLabelValue $container $Script:LauncherLabelKey; $node = Get-ContainerLabelValue $container $Script:NodeLabelKey
    if ($null -eq $launcher -or $null -eq $node) { Fail-Launcher "Could not verify Docker labels for $container." }; if ($launcher -ceq $Script:LauncherLabelValue -and $node -ceq $NodeName) { [void]$matches.Add([string]$container) }
  }
  $matches.ToArray()
}

function Get-ImageId([string]$ImageRef) { $value = & docker image inspect --format '{{.Id}}' $ImageRef 2>$null; if ($LASTEXITCODE -ne 0) { return '' }; [string]$value }
function Get-ContainerImageId([string]$ContainerName) { $value = & docker inspect --format '{{.Image}}' $ContainerName 2>$null; if ($LASTEXITCODE -ne 0) { return '' }; [string]$value }
function Get-ContainerConfigHash([string]$ContainerName) { $value = & docker inspect --format "{{ index .Config.Labels `"$Script:ConfigLabelKey`" }}" $ContainerName 2>$null; if ($LASTEXITCODE -ne 0 -or $value -eq '<no value>') { return '' }; [string]$value }
function Test-ContainerRunning([string]$ContainerName) { $value = & docker inspect --format '{{.State.Running}}' $ContainerName 2>$null; $LASTEXITCODE -eq 0 -and $value -eq 'true' }

function Get-ContainerForNode([string]$NodeName) { $containers = & docker ps -a --filter "label=$Script:LauncherLabelKey=$Script:LauncherLabelValue" --filter "label=$Script:NodeLabelKey=$NodeName" --format '{{.Names}}' 2>$null; if ($containers) { return @($containers)[0] }; $null }

function Add-UniqueString($List, $Seen, [string]$Value) {
  if ([string]::IsNullOrWhiteSpace($Value)) { return }
  if ($Seen.Add($Value)) { [void]$List.Add($Value) }
}

function Get-ManagedNodeNames {
  $names = [System.Collections.Generic.List[string]]::new()
  $seen = [System.Collections.Generic.HashSet[string]]::new()

  if (Test-Path (Get-StateDir)) {
    Get-ChildItem -Path (Get-StateDir) -Filter '*.json' | ForEach-Object {
      try {
        $state = Get-Content -Raw -Path $_.FullName | ConvertFrom-Json
        $name = if ($state.nodeName) { $state.nodeName } else { [System.IO.Path]::GetFileNameWithoutExtension($_.Name) }
        Add-UniqueString $names $seen $name
      } catch { }
    }
  }

  foreach ($container in @(Get-OwnedLauncherContainers)) {
    if (-not $container) { continue }
    $nodeName = & docker inspect --format "{{ index .Config.Labels `"$Script:NodeLabelKey`" }}" $container 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $nodeName -or $nodeName -eq '<no value>') { $nodeName = $container }
    Add-UniqueString $names $seen ([string]$nodeName)
  }

  $names.ToArray()
}

function Get-ManagedContainerNames {
  $names = [System.Collections.Generic.List[string]]::new()
  $seen = [System.Collections.Generic.HashSet[string]]::new()

  if (Test-Path (Get-StateDir)) {
    Get-ChildItem -Path (Get-StateDir) -Filter '*.json' | ForEach-Object {
      try {
        $state = Get-Content -Raw -Path $_.FullName | ConvertFrom-Json
        $name = if ($state.containerName) { $state.containerName } elseif ($state.nodeName) { $state.nodeName } else { [System.IO.Path]::GetFileNameWithoutExtension($_.Name) }
        Add-UniqueString $names $seen $name
      } catch { }
    }
  }

  foreach ($container in @(Get-OwnedLauncherContainers)) { Add-UniqueString $names $seen ([string]$container) }

  $names.ToArray()
}

function Test-PortAvailable([int]$Port) {
  $listener = $null
  try {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
    $listener.Start()
    return $true
  } catch {
    return $false
  } finally {
    if ($listener) { $listener.Stop() }
  }
}

function Get-RandomOpenPort {
  $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
  try {
    $listener.Start()
    return $listener.LocalEndpoint.Port
  } finally {
    $listener.Stop()
  }
}

function Get-UsedPorts {
  $ports = [System.Collections.Generic.HashSet[int]]::new()
  if (Test-Path (Get-StateDir)) {
    Get-ChildItem -Path (Get-StateDir) -Filter '*.json' | ForEach-Object {
      try {
        $state = Get-Content -Raw -Path $_.FullName | ConvertFrom-Json
        foreach ($property in $state.PSObject.Properties) {
          if ($property.Name -like '*Port' -and $property.Value) { [void]$ports.Add([int]$property.Value) }
        }
      } catch { }
    }
  }
  # The set itself, not its items: PowerShell unrolls a returned collection, so an empty set would arrive as $null and
  # one port as a bare int, and Pick-Port's .Contains/.Add would fail (found by the Windows smoke, DEC-661-03).
  return ,$ports
}

function Pick-Port($UsedPorts, [Nullable[int]]$Preferred) {
  if ($Preferred.HasValue -and -not $UsedPorts.Contains($Preferred.Value) -and (Test-PortAvailable $Preferred.Value)) {
    [void]$UsedPorts.Add($Preferred.Value)
    return $Preferred.Value
  }
  while ($true) {
    $candidate = Get-RandomOpenPort
    if (-not $UsedPorts.Contains($candidate) -and (Test-PortAvailable $candidate)) {
      [void]$UsedPorts.Add($candidate)
      return $candidate
    }
  }
}

function Select-Ports([bool]$PreferDefaults, [int]$VpnPort = 0) {
  $used = Get-UsedPorts
  # A VPN port not yet written to the state file is taken too.
  if ($VpnPort) { [void]$used.Add($VpnPort) }
  if ($PreferDefaults) {
    return [ordered]@{
      backend = Pick-Port $used 8001
    }
  }
  [ordered]@{
    backend = Pick-Port $used $null
  }
}

function Test-NodeNameAvailable([string]$NodeName) {
  if (Test-Path (Get-StatePath $NodeName)) { return $false }
  if (Get-ContainerForNode $NodeName) { return $false }
  if (Test-ContainerExists $NodeName) { return $false }
  $true
}

function Get-NextNodeName {
  $index = 0
  while ($true) {
    $candidate = "$(Get-NodeNamePrefix)-$index"
    if (Test-NodeNameAvailable $candidate) { return $candidate }
    $index += 1
  }
}

function Print-Urls($State) {
  $nodeName = [string]$State.nodeName
@"
AutoByteus Docker node: $nodeName
Container: $($State.containerName)
Image: $($State.imageRef)
Backend: http://localhost:$($State.backendPort)
GraphQL: http://localhost:$($State.backendPort)/graphql
Workspace: $Script:WorkspaceContainerPath -> $(Get-NodeWorkspaceHostPath $nodeName)
Shared folder: $Script:SharedContainerPath -> $(Get-SharedWorkspaceHostPath)
Private app data: /home/autobyteus/data -> $(Get-VolumePrefix $nodeName)-data (Docker named volume)
"@ | Write-Host
}

function Write-WorkspacePathsForNode([string]$NodeName) {
@"
AutoByteus Docker workspace paths: $NodeName
Shared workspace host root: $(Get-SharedWorkspaceRoot)
Node workspace host path: $(Get-NodeWorkspaceHostPath $NodeName)
Node workspace container path: $Script:WorkspaceContainerPath
Shared folder host path: $(Get-SharedWorkspaceHostPath)
Shared folder container path: $Script:SharedContainerPath
Default temp workspace env: AUTOBYTEUS_TEMP_WORKSPACE_DIR=$Script:TempWorkspaceEnvValue
"@ | Write-Host
}

function Set-StateProperty($State, [string]$Name, $Value) {
  if ($State.PSObject.Properties[$Name]) { $State.$Name = $Value; return }
  $State | Add-Member -NotePropertyName $Name -NotePropertyValue $Value
}

function Test-StateHasPorts($State) { $State -and $State.backendPort }

function New-NodeState([string]$NodeName, [string]$ContainerName, [string]$ImageRef, $Ports, [string]$CreatedAt) {
  $state = [pscustomobject]@{ nodeName = $NodeName; containerName = $ContainerName; backendPort = [int]$Ports.backend; imageRef = $ImageRef; configHash = ''; createdAt = $CreatedAt; updatedAt = Get-NowUtc }
  $state
}

# Docker refuses to publish on an address that this computer, or the machine Docker runs on, does not have, in these
# words (macOS, Linux, Windows). No other port helps then. Docker's message may have been wrapped on the way here.
function Test-MissingAddressFailure([string]$Output) {
  ($Output -replace '\r?\n', '') -match "can't assign requested address|cannot assign requested address|requested address is not valid in its context"
}

# A taken port: another port helps.
function Test-BindFailure([string]$Output) {
  if (Test-MissingAddressFailure $Output) { return $false }
  $Output -match 'port is already allocated|bind: address already in use|Ports are not available|address already in use|Bind for'
}

function Get-ContainerStartFailure([string]$ContainerName) {
  $state = $null
  for ($attempt = 1; $attempt -le 5; $attempt += 1) {
    $inspectOutput = & docker inspect --format '{{json .State}}' $ContainerName 2>&1
    if ($LASTEXITCODE -ne 0) {
      return "docker inspect failed for $ContainerName`: $inspectOutput"
    }

    try {
      $state = $inspectOutput | ConvertFrom-Json
    } catch {
      return "docker inspect returned invalid state for $ContainerName`: $inspectOutput"
    }

    if ($state.Running -eq $true) {
      return ''
    }

    if ($state.Error -or $state.Status -in @('exited', 'dead')) {
      break
    }

    Start-Sleep -Seconds 1
  }

  if (-not $state) {
    return "container $ContainerName did not return Docker state"
  }

  "container $ContainerName did not reach running state (status=$($state.Status) running=$($state.Running) exitCode=$($state.ExitCode) error=$($state.Error))"
}

function Start-Node([string]$NodeName, [string]$ImageRef, [bool]$PreferDefaults, [switch]$NoUrls) {
  $existingState = Read-NodeState $NodeName
  $containerName = if ($existingState) { $existingState.containerName } else { $NodeName }
  $createdAt = if ($existingState) { $existingState.createdAt } else { Get-NowUtc }
  # new-container --allow-local-network: kept in the node's state for every later recreate.
  $allowLocalNetwork = ($existingState -and [bool]$existingState.allowLocalNetwork) -or [bool]$Script:RequestedAllowLocalNetwork
  # vpn: the VPN's port, kept in the node's state for every later recreate.
  $vpnPort = if ($Script:RequestedVpnPort) { [int]$Script:RequestedVpnPort } elseif ($existingState -and $existingState.vpnPort) { [int]$existingState.vpnPort } else { 0 }

  if ((Test-ContainerExists $containerName) -and -not (Test-ManagedContainer $containerName)) {
    Fail-Launcher "Container $containerName already exists and is not managed by this launcher. Use --name with another friendly name."
  }
  Assert-ContainerOwned $containerName
  Assert-VolumesOwned $NodeName $containerName

  Write-LauncherInfo "Checking image $ImageRef"
  & docker pull $ImageRef | Out-Host
  if ($LASTEXITCODE -ne 0) { Fail-Launcher "docker pull failed for $ImageRef" }
  $desiredImageId = Get-ImageId $ImageRef
  if (-not $desiredImageId) { Fail-Launcher "Could not inspect image $ImageRef after pull." }
  Assert-VpnPortFree $containerName $ImageRef $vpnPort

  $state = $existingState
  if ($state) {
    $state.imageRef = $ImageRef
    Set-StateProperty $state 'allowLocalNetwork' $allowLocalNetwork
    Set-StateProperty $state 'vpnPort' $vpnPort
    Set-StateProperty $state 'configHash' (Get-StateConfigHash $state)
  }

  if ((Test-ContainerExists $containerName) -and (Test-StateHasPorts $state)) {
    $currentImageId = Get-ContainerImageId $containerName
    $currentConfigHash = Get-ContainerConfigHash $containerName

    if ($currentImageId -eq $desiredImageId -and $currentConfigHash -eq $state.configHash) {
      if (Test-ContainerRunning $containerName) {
        Save-NodeState $state
        Write-LauncherInfo "$NodeName is already running with the current image and launcher config."
        if (-not $NoUrls) { Print-Urls $state }
        return
      }

      $startOutput = & docker start $containerName 2>&1
      if ($LASTEXITCODE -eq 0) {
        $startFailure = Get-ContainerStartFailure $containerName
        if (-not $startFailure) {
          Save-NodeState $state
          Write-LauncherInfo "Started $NodeName."
          if (-not $NoUrls) { Print-Urls $state }
          return
        }
        $startOutput = "$startOutput`n$startFailure"
      }

      Assert-VpnPortNotRefused ([string]$startOutput) $vpnPort
      if (Test-BindFailure ([string]$startOutput)) {
        Write-LauncherInfo "Saved ports are unavailable; recreating $NodeName with fresh ports."
        & docker rm -f $containerName *> $null
        $state = $null
      } else {
        Fail-Launcher "docker start failed: $startOutput"
      }
    } elseif ($currentImageId -ne $desiredImageId) {
      Write-LauncherInfo "Recreating the container of ${NodeName}: a newer image was downloaded. Its named volumes are kept."
    } elseif (-not $currentConfigHash) {
      Write-LauncherInfo "Recreating the container of ${NodeName}: the container predates launcher configuration tracking. Its named volumes are kept."
    } else {
      Write-LauncherInfo "Recreating the container of ${NodeName}: the launcher configuration changed. Its named volumes are kept."
    }
  }

  for ($attempt = 1; $attempt -le $Script:MaxRunAttempts; $attempt += 1) {
    if ($attempt -gt 1 -or -not $state) {
      $ports = Select-Ports $PreferDefaults $vpnPort
      $PreferDefaults = $false
      $state = New-NodeState $NodeName $containerName $ImageRef $ports $createdAt
      Set-StateProperty $state 'allowLocalNetwork' $allowLocalNetwork
      Set-StateProperty $state 'vpnPort' $vpnPort
    } else {
      $state.imageRef = $ImageRef
    }
    Set-StateProperty $state 'configHash' (Get-StateConfigHash $state)

    if (Test-ContainerExists $containerName) { & docker rm -f $containerName *> $null }
    $stateNodeName = [string]$state.nodeName
    Ensure-SharedWorkspaceDirs $stateNodeName
    $nodeWorkspaceHost = Get-NodeWorkspaceHostPath $stateNodeName
    $sharedWorkspaceHost = Get-SharedWorkspaceHostPath
    $outputFile = [System.IO.Path]::GetTempFileName()
    try {
      $runArgs = Get-ContainerRunArgs $state $nodeWorkspaceHost $sharedWorkspaceHost
      $runArgs += $state.imageRef
      & docker @runArgs *> $outputFile
      $exitCode = $LASTEXITCODE
      $output = Get-Content -Raw -Path $outputFile
    } finally {
      Remove-Item -Force -ErrorAction SilentlyContinue $outputFile
    }

    if ($exitCode -eq 0) {
      $startFailure = Get-ContainerStartFailure $containerName
      if (-not $startFailure) {
        Save-NodeState $state
        Write-LauncherInfo "Started $NodeName."
        if (-not $NoUrls) { Print-Urls $state }
        return
      }
      $output = "$output`n$startFailure"
    }

    if (Test-ContainerExists $containerName) { & docker rm -f $containerName *> $null }
    Assert-VpnPortNotRefused ([string]$output) $vpnPort
    if ((Test-BindFailure $output) -and $attempt -lt $Script:MaxRunAttempts) {
      Write-LauncherInfo "Port bind failed; retrying with fresh ports (attempt $($attempt + 1)/$Script:MaxRunAttempts)."
      $state = $null
      continue
    }
    $cause = if (Test-MissingAddressFailure $output) { "`nThis computer does not have the address the node should be published on, so another port cannot help. This is usually Tailscale being switched on or off right now; if it comes back, switch Tailscale off first." } else { '' }
    Fail-Launcher "docker run failed: $("$output".TrimEnd())$cause`n$NodeName has no container now. Its named volumes are kept: run the same command again to start it."
  }
}

function Test-ImageIdInUse([string]$ImageId) {
  if ([string]::IsNullOrWhiteSpace($ImageId)) { return $false }; $containers = & docker ps -a --format '{{.Names}}' 2>$null
  foreach ($container in @($containers)) {
    if (-not $container) { continue }; if ((Get-ContainerImageId $container) -eq $ImageId) { return $true }
  }
  $false
}

function Remove-UnusedImageIds([string[]]$ImageIds) {
  $seen = [System.Collections.Generic.HashSet[string]]::new()
  foreach ($imageId in @($ImageIds)) {
    if ([string]::IsNullOrWhiteSpace($imageId)) { continue }
    if (-not $seen.Add($imageId)) { continue }
    if (Test-ImageIdInUse $imageId) {
      Write-LauncherInfo "Keeping image $imageId; it is still used by a Docker container."
      continue
    }
    & docker image inspect $imageId *> $null
    if ($LASTEXITCODE -ne 0) { continue }
    & docker image rm $imageId *> $null
    if ($LASTEXITCODE -eq 0) { Write-LauncherInfo "Removed unused AutoByteus server image $imageId." }
  }
}

function Get-ManagedContainerImageIds {
  $ids = [System.Collections.Generic.List[string]]::new()
  foreach ($container in @(Get-ManagedContainerNames)) {
    if (-not $container) { continue }
    if (-not (Test-ContainerExists $container)) { continue }
    $imageId = Get-ContainerImageId $container
    if ($imageId) { [void]$ids.Add($imageId) }
  }
  $ids.ToArray()
}

function Remove-AllStateFiles {
  if (-not (Test-Path (Get-StateDir))) { return }
  Get-ChildItem -Path (Get-StateDir) -Filter '*.json' | Remove-Item -Force -ErrorAction SilentlyContinue
}

function Resolve-DestroyTarget([string]$NodeName) {
  $statePath = Join-Path (Get-StateDir) "$NodeName.json"
  $statePresent = Test-Path -LiteralPath $statePath
  $state = $null
  if ($statePresent) {
    if ((Get-Item -LiteralPath $statePath).PSIsContainer) { Fail-Launcher "Cannot destroy ${NodeName}: launcher state is malformed." }; try { $state = Get-Content -Raw -Path $statePath | ConvertFrom-Json } catch { Fail-Launcher "Cannot destroy ${NodeName}: launcher state is malformed." }
    if (-not $state -or [string]$state.nodeName -cne $NodeName -or [string]::IsNullOrWhiteSpace([string]$state.containerName)) { Fail-Launcher "Cannot destroy ${NodeName}: launcher state does not identify that node and its container." }
  }

  $labelled = @(Get-ExactManagedContainerNames $NodeName)
  $candidates = @($labelled | Where-Object { Test-ContainerOwned $_ })
  if ($candidates.Count -gt 1) { Fail-Launcher "Cannot destroy ${NodeName}: multiple managed containers carry the exact launcher and node labels. Resolve the ambiguity manually; no changes were made." }
  if ($statePresent) {
    if ($candidates.Count -eq 1) {
      if (-not (Test-ContainerExists $state.containerName) -or $candidates[0] -cne $state.containerName) { Fail-Launcher "Cannot destroy ${NodeName}: launcher state and Docker labels disagree; no changes were made." }; $target = [string]$candidates[0]
    } elseif (Test-ContainerExists $state.containerName) { Fail-Launcher "Cannot destroy ${NodeName}: container $($state.containerName) exists but is not proven to be launcher-managed; no changes were made." } else { $target = '' }
  } elseif ($candidates.Count -eq 1) {
    $target = [string]$candidates[0]
  } elseif ($labelled.Count -gt 0) {
    Fail-Launcher "Cannot destroy ${NodeName}: its container belongs to another launcher state directory than $(Get-StateRoot); no changes were made."
  } else {
    Fail-Launcher "No uniquely identified AutoByteus-managed Docker node was found for ${NodeName}; only managed server nodes can be destroyed."
  }
  [pscustomobject]@{ statePath = $statePath; statePresent = $statePresent; containerName = $target }
}

function Remove-NodeStateChecked([string]$StatePath) { if (-not (Test-Path -LiteralPath $StatePath)) { return $true }; try { Remove-Item -LiteralPath $StatePath -Force -ErrorAction Stop } catch { return $false }; -not (Test-Path -LiteralPath $StatePath) }

function Destroy-AllNodes {
  $imageIds = @(Get-ManagedContainerImageIds)
  $any = $false
  foreach ($container in @(Get-ManagedContainerNames)) {
    if (-not $container) { continue }
    if (Test-ContainerExists $container) { & docker rm -f $container *> $null; Write-LauncherInfo "Removed managed container $container. Named volumes were kept."; $any = $true }
  }
  Remove-AllStateFiles
  if (-not $any) { Write-LauncherInfo 'No managed Docker containers were found.' }
  Remove-UnusedImageIds $imageIds
}

function Destroy-Node([string]$NodeName) {
  $resolved = Resolve-DestroyTarget $NodeName; $target = [string]$resolved.containerName; $imageId = ''
  if ($target) {
    $imageId = Get-ContainerImageId $target; if (-not $imageId) { Fail-Launcher "Cannot destroy ${NodeName}: could not capture the managed container image before removal; no changes were made." }
    & docker rm -f $target *> $null; if ($LASTEXITCODE -ne 0) { Fail-Launcher "Could not remove managed container $target; launcher state was kept." }; if (Test-ContainerExists $target) { Fail-Launcher "Partial cleanup for ${NodeName}: Docker did not remove container $target; launcher state was kept." }; Write-LauncherInfo "Removed managed container $target for ${NodeName}. Named volumes and host workspaces were kept."
  } else {
    Write-LauncherInfo "Container for ${NodeName} was already absent; forgetting its stale launcher state. Named volumes and host workspaces were kept."
  }
  if (-not (Remove-NodeStateChecked $resolved.statePath)) { if ($target) { Fail-Launcher "Partial cleanup for ${NodeName}: container $target was removed, but launcher state could not be deleted or verified. No rollback was attempted; recover the state file manually." }; Fail-Launcher "Could not forget stale launcher state for ${NodeName}; no Docker container was changed." }
  if ($resolved.statePresent) { Write-LauncherInfo "Removed launcher state for ${NodeName}." }
  if ($imageId) { Remove-UnusedImageIds @($imageId) }
}

function Get-UpgradeImageRefForNode([string]$NodeName, [string]$OverrideImageRef, [bool]$HasImageRefOverride) {
  if ($HasImageRefOverride) { return $OverrideImageRef }
  $state = Read-NodeState $NodeName
  if ($state -and $state.imageRef) { return $state.imageRef }
  Get-ImageRef $Script:DefaultImage $Script:DefaultTag
}

function Upgrade-AllNodes([string]$ImageRef, [bool]$HasImageRefOverride) {
  $nodes = @(Get-ManagedNodeNames)
  if ($nodes.Count -eq 0) { Write-LauncherInfo 'No managed Docker nodes found.'; return }
  $imageIds = @(Get-ManagedContainerImageIds)
  foreach ($node in $nodes) {
    $preferDefaults = $node -eq $Script:DefaultNodeName
    $targetImageRef = Get-UpgradeImageRefForNode $node $ImageRef $HasImageRefOverride
    Start-Node $node $targetImageRef $preferDefaults
  }
  Remove-UnusedImageIds $imageIds
}

function New-Container([string]$ImageRef) {
  $nodeName = Get-NextNodeName
  $preferDefaults = $nodeName -eq $Script:DefaultNodeName
  Start-Node $nodeName $ImageRef $preferDefaults
  Show-AccessCodeOfRunningNode $nodeName
}

function Reset-Nodes([string]$ImageRef) {
  Destroy-AllNodes
  $nodeName = Get-DefaultNodeName
  Start-Node $nodeName $ImageRef ($nodeName -eq $Script:DefaultNodeName)
}
