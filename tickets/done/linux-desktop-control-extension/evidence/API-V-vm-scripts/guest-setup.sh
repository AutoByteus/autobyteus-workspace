#!/usr/bin/env bash
# Inside the test machine, as the test user: what a developer's computer would have before using the app.
set -euo pipefail
printf '127.0.0.1 github.com api.github.com objects.githubusercontent.com release-assets.githubusercontent.com\n::1 github.com api.github.com\n' | sudo tee -a /etc/hosts >/dev/null
echo 'codexlogin /mnt/codex-login 9p trans=virtio,version=9p2000.L,ro,nofail 0 0' | sudo tee -a /etc/fstab >/dev/null
mkdir -p ~/.local/bin ~/.local/opt ~/.codex ~/.config/environment.d ~/.config/systemd/user ~/Apps
ln -sfn ~/.local/opt/codex/bin/codex ~/.local/bin/codex
ln -sfn /mnt/codex-login/auth.json ~/.codex/auth.json
printf 'model = "gpt-6.1-terra"\nmodel_reasoning_effort = "medium"\ncli_auth_credentials_store = "file"\n' > ~/.codex/config.toml
cp ~/guest/ab60.conf ~/.config/environment.d/10-ab60-catalog.conf
printf 'PATH=%s/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games:/snap/bin\n' "$HOME" > ~/.config/environment.d/20-ab60-path.conf
cat > ~/.config/systemd/user/ab60-catalog.service <<UNIT
[Unit]
Description=Throwaway extension catalog
[Service]
ExecStart=/usr/bin/python3 -m http.server 8781 --bind 127.0.0.1 --directory %h/guest/catalog
[Install]
WantedBy=default.target
UNIT
systemctl --user daemon-reload && systemctl --user enable --now ab60-catalog.service
sleep 1; curl -s -o /dev/null -w 'catalog %{http_code}\n' http://127.0.0.1:8781/extensions-catalog.json
