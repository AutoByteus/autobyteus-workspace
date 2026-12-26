# API/E2E probes (autobyteus-951)

Records of how the journeys were run; not maintained tests. They name the scratch folder of that run (deleted afterwards).

- `harness.mjs <code root> <run folder> <data folder> <catalog folder> <program folder> <node port> <web port>`: one
  test-owned node, the web app in headless Chrome with a stand-in desktop shell, step files run one at a time
  (`step.sh <run folder> <name>` with the JavaScript on stdin). `fake-host.mjs` gives the node a made-up computer name and
  LAN address; `publish.mjs` writes the signed test catalog.
- `cam.py` puts a picture in front of my emulator's virtual camera; `clip.py` sets its clipboard; `ui.py` reads and taps
  its screen; `devices.py` lists VPN entries without keys; `scan.swift` checks pictures for codes and addresses.
- `first-user-loop.mjs` and `first-user-tools.mjs`: API-40. The model gets the two tools and nothing else; the key comes
  from the test vault and is only sent as a request header. The tools log which code the camera saw, outside its reach.

Headless Chrome: use a real window size (`--window-size`, `viewport: null`). With an emulated viewport larger than the
window, a sandboxed frame loses mouse clicks near its bottom.
