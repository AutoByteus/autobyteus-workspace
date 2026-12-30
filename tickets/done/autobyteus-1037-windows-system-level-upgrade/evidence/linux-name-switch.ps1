. D:\abt-1037-test\lib.ps1
$lx='HKCU:\Software\Microsoft\Windows\CurrentVersion\Lxss'
function Rename-Distro($a,$b){ $k=Get-ChildItem $lx | ?{ (Get-ItemProperty $_.PSPath).DistributionName -ceq $a }; if(-not $k -or $a -notlike 'AbtT-*'){ throw "no $a" }; Set-ItemProperty $k.PSPath DistributionName $b; "renamed $a -> $b" }
"--- switch names (old keeps its mount exposed)"
T 'terminate' { wsl --terminate AbtT-Old; wsl --terminate AbtT-Next }
Rename-Distro AbtT-Old AbtT-Previous; Rename-Distro AbtT-Next AbtT-Old
wsl -l -v
T 'start new under the old name' { In AbtT-Old verify.sh }
"path: $(Test-Path '\\wsl.localhost\AbtT-Old\opt\autobyteus\system-level') $(Get-Content '\\wsl.localhost\AbtT-Old\opt\autobyteus\system-level')"
wsl -d AbtT-Old --exec bash -c 'echo name=$WSL_DISTRO_NAME'
"--- switch back"
T 'terminate' { wsl --terminate AbtT-Old }
Rename-Distro AbtT-Old AbtT-Next; Rename-Distro AbtT-Previous AbtT-Old
T 'start old again' { In AbtT-Old verify.sh }
"path level: $(Get-Content '\\wsl.localhost\AbtT-Old\opt\autobyteus\system-level')"
"--- switch forward again, then remove the previous while exposed and running"
wsl --terminate AbtT-Old; Rename-Distro AbtT-Old AbtT-Previous; Rename-Distro AbtT-Next AbtT-Old
T 'start new' { In AbtT-Old verify.sh }
T 'old, exposed' { In AbtT-Previous expose.sh }
T 'unregister previous' { wsl --unregister AbtT-Previous }
In AbtT-Old mounts.sh
Get-ChildItem -Recurse $i | select FullName,Length | ft -AutoSize
wsl -l -v
"--- WSL's own move, to the usual folder"
wsl --terminate AbtT-Old
T 'move' { wsl --manage AbtT-Old --move "$i\Moved" }
Get-ItemProperty "$lx\*" | select DistributionName,BasePath | ft -AutoSize
Get-ChildItem -Recurse $i | select FullName,Length | ft -AutoSize
T 'start after move' { In AbtT-Old verify.sh }
