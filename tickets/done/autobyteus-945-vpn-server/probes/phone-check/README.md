# Phone check: does an app see the address of a VPN another app made? (design D-11)

Two throwaway apps and a fake node for your own emulator, built with `build.sh <output folder>` (SDK build tools only).

- `vpnmaker`: a `VpnService` standing in for the WireGuard app. It gives the phone the addresses passed to it in
  `10.94.0.0/24`. With `--es forward 10.0.2.2:<port>` it also listens on port 8000 and passes connections to a fake node
  on the computer's loopback, so that `http://10.94.0.1:8000` answers inside the emulator (give it `10.94.0.1` too).
  Consent without the dialog: `adb shell appops set org.example.vpnmaker ACTIVATE_VPN allow`.
- `viewer`: a second app with only the Internet permission. It logs every address of every network interface
  (`adb logcat -s VPNVIEW`).

    adb shell am start -n org.example.vpnmaker/.StartActivity --es addresses 10.94.0.5
    adb shell am start -n org.example.vpnviewer/.ViewActivity
    adb shell am start -n org.example.vpnmaker/.StartActivity --ez stop true

`fake-node.py <port> http://10.94.0.1:8000` is the node side of the one-tap flow on the computer's loopback; reach it from
the emulator with `--es addresses 10.94.0.5,10.94.0.1 --es forward 10.0.2.2:<port>`.

`flow.py <serial> <port> <screenshot folder>` runs the whole flow and checks it (`NODE_LOG` = the fake node's output).
