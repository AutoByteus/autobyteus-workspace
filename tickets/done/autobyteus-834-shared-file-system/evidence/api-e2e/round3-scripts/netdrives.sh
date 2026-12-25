# Inside my Linux VM: real CIFS, NFS and SSHFS mounts served by itself, and a second local disk as the control.
set -e
N=~/j/netsrc; mkdir -p $N/smb/project $N/nfs/project $N/sshfs/project; echo net > $N/smb/project/f.txt
[ -f ~/j/smbpass ] || { openssl rand -hex 12 > ~/j/smbpass; chmod 600 ~/j/smbpass; }
(cat ~/j/smbpass; cat ~/j/smbpass) | sudo smbpasswd -s -a admin >/dev/null
printf '[global]\n  map to guest = Never\n[office]\n  path = %s\n  read only = no\n  valid users = admin\n' "$N/smb" | sudo tee /etc/samba/smb.conf >/dev/null
chmod 755 ~ ; chmod 711 ~/j
sudo systemctl restart smbd
echo "$N/nfs 127.0.0.1(rw,sync,no_subtree_check,insecure)" | sudo tee /etc/exports >/dev/null
sudo systemctl restart nfs-kernel-server
sudo mkdir -p /mnt/e834-cifs /mnt/e834-nfs /mnt/e834-disk; mkdir -p ~/j/sshfsmnt
grep -q ' /mnt/e834-cifs ' /proc/mounts || sudo mount -t cifs //127.0.0.1/office /mnt/e834-cifs -o username=admin,password="$(cat ~/j/smbpass)",uid=admin,gid=admin
grep -q ' /mnt/e834-nfs ' /proc/mounts || sudo mount -t nfs 127.0.0.1:$N/nfs /mnt/e834-nfs
[ -f ~/.ssh/e834_self ] || { mkdir -p ~/.ssh; ssh-keygen -q -t ed25519 -N '' -f ~/.ssh/e834_self; cat ~/.ssh/e834_self.pub >> ~/.ssh/authorized_keys; }
grep -q ' /home/admin/j/sshfsmnt ' /proc/mounts || sshfs -o IdentityFile=$HOME/.ssh/e834_self,StrictHostKeyChecking=no,UserKnownHostsFile=/dev/null admin@127.0.0.1:$N/sshfs ~/j/sshfsmnt
if ! grep -q ' /mnt/e834-disk ' /proc/mounts; then truncate -s 64M ~/j/disk.img; /sbin/mkfs.ext4 -q -F ~/j/disk.img; sudo mount -o loop ~/j/disk.img /mnt/e834-disk; sudo mkdir -p /mnt/e834-disk/project; sudo chown admin:admin /mnt/e834-disk/project; fi
ln -sfn /mnt/e834-nfs/project ~/j/link-to-nfs
grep -E 'e834|sshfsmnt' /proc/mounts | awk '{print $3, $2}'
