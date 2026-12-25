# A Tailscale CLI double for the PowerShell launcher's Windows smoke (autobyteus-953). `tailscale ip -4` prints
# FAKE_TAILSCALE_IP whether or not this computer has that address, as the real CLI does while Tailscale is off; nothing
# when it is unset. Its folder is first on PATH, so the smoke never asks a real Tailscale.
if ($args[0] -eq 'ip' -and $args[1] -eq '-4' -and $env:FAKE_TAILSCALE_IP) { Write-Output $env:FAKE_TAILSCALE_IP }
exit 0
