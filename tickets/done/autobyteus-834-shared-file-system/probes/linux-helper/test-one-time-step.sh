sudo useradd -m -s /bin/bash tom; sudo cp -r ~/p /home/tom/; sudo chown -R tom:tom /home/tom/p; sudo chmod 755 /home/tom
S=$(sha256sum /home/tom/p/helper.sh | cut -d' ' -f1)
echo "== changed file is refused"; sudo cp /home/tom/p/helper.sh /tmp/h2; echo 'echo evil' | sudo tee -a /tmp/h2 >/dev/null; sudo sh ~/p/one-time-step.sh /tmp/h2 $S tom; echo "exit $?"
echo "== the one-time step"; sudo sh ~/p/one-time-step.sh /home/tom/p/helper.sh $S tom; echo "exit $?"; ls -la /usr/local/lib/autobyteus-files /Volumes/autobyteus-files; sudo cat /etc/sudoers.d/autobyteus-files
cat > /tmp/tom1.sh <<'EOT'
H="sudo -n /usr/local/lib/autobyteus-files/helper"; echo "== tom: other sudo?"; sudo -n id 2>&1 | head -1
. ~/p/vm-lib.sh; : > client.log; files linux; storage; client; echo "door $DOOR"
took $H mount projects $DOOR $TOKEN; mount | grep autobyteus-files; ls -lan $M; echo hi > $M/a; cat ~/disk/a
echo "== misuse"
for a in "mount ../../etc $DOOR x" "mount .ssh $DOOR x" "mount projects 22 x" "mount projects $DOOR a,suid" "mount projects $DOOR x" "unmount /etc" "link ../x /etc" "link projects /etc" "rm -rf"; do printf '   %-40s ' "$a"; $H $a 2>&1 | head -1; done
printf '   %-40s ' "mount 'a b' with newline name"; $H mount "a
b" $DOOR x 2>&1 | head -1
echo "== tom can not touch the root-owned places"; rm -rf /Volumes/autobyteus-files/projects 2>&1 | head -1; mv /Volumes/autobyteus-files /Volumes/x 2>&1; echo x >> /usr/local/lib/autobyteus-files/helper
echo "== storage computer's link"; $H link second /home/tom/disk && ls -la /Volumes/autobyteus-files | sed 1,3d; $H unlink second
cat client.log | tail -3; cat files.log
EOT
chmod 755 /tmp/tom1.sh; sudo -iu tom bash /tmp/tom1.sh
