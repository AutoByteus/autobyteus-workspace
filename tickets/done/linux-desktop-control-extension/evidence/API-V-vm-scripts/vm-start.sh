#!/usr/bin/env bash
# The test virtual machine: no window on the host, no audio, no shared folder; SSH on 127.0.0.1:2260 only.
R=/var/tmp/ab60-vm-round2
exec env -i /usr/bin/qemu-system-x86_64 -name ab60-desktop -machine q35,accel=kvm -cpu host -smp 6 -m 8192 \
  -display none -vga none -device virtio-vga,xres=1280,yres=800 -device virtio-tablet-pci -device virtio-keyboard-pci \
  -drive file=$R/disk.qcow2,if=virtio,format=qcow2,cache=writeback \
  -drive driver=vvfat,dir=$R/seed,label=CIDATA,read-only=on,if=virtio \
  -virtfs local,path=$R/codex-login,mount_tag=codexlogin,security_model=none,readonly=on \
  -netdev user,id=n0,hostfwd=tcp:127.0.0.1:2260-:22 -device virtio-net-pci,netdev=n0 \
  -qmp unix:$R/qmp.sock,server=on,wait=off -serial file:$R/serial.log -daemonize -pidfile $R/qemu.pid "$@"
