# Round 5 scripts (API-V14, API-V15)

Scratch copies, kept so a later round can rerun. They expect to sit in one folder with `in/` (model, static server,
port forward, `catalog.pub.pem`), `catalog/` and `out/`.

1. Image: `docker build -t ab60-e2e:run` with `Dockerfile.txt` and `systemd-run.txt` (on the extensions repository's
   `desktop-control-live` image).
2. Catalog: `catalog-r5.mjs <published catalog.json> <fresh extensions clone, packed> <journey folder>`.
3. Web client on the host: `BACKEND_NODE_BASE_URL=http://127.0.0.1:8650 pnpm dev --host 127.0.0.1 --port 3650`.
4. Journey: `r5-up`, `r5-host`, `r5-install`, look at the prompt's picture, `r5-allow`, `r5-act A1 new TEXT`,
   `r5-restart`, `r5-act A2 again TEXT`, `r5-offon`.
5. beta.7: copy the published AppImage into the container, unpack it there, `r5-beta7-up`, then the two `.cjs`.

`prompt.mjs` clicks the desktop's prompt at fixed places; check the screenshot first on another image or screen size.
