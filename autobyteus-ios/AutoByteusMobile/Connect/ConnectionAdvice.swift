import AutoByteusMobileCore

/// What the message screen says and offers: why a node did not open (UIS-006), and what to do with a WireGuard code
/// (UIS-004). Android's `ConnectionAdvice`.
struct ConnectionAdvice {
    /// Tries the last node again.
    let retry: () -> Void
    let scan: () -> Void
    let openTailscale: () -> Void
    let getWireGuard: () -> Void

    func cantReach(nodeName: String, reason: CantReachReason) -> CantReachViewController.Content {
        let tryAgain = CantReachViewController.Action(title: "Retry", id: "retry", run: retry)
        var primary = reason.canRetry ? tryAgain : nil
        var secondary = CantReachViewController.Action(title: "Scan again", id: "scanAgain", run: scan)
        if reason.scanFirst {
            primary = CantReachViewController.Action(title: "Scan", id: "scan", run: scan)
            secondary = tryAgain
        }
        return CantReachViewController.Content(
            title: nodeName.isEmpty ? "Can’t connect" : "Can’t reach \(nodeName)",
            body: reason.text(nodeName: nodeName),
            link: reason.offersTailscale
                ? CantReachViewController.Action(title: "Open Tailscale", id: "tailscale", leavesApp: true, run: openTailscale)
                : nil,
            primary: primary,
            secondary: secondary
        )
    }

    func wireGuardCode() -> CantReachViewController.Content {
        CantReachViewController.Content(
            title: "This code is for the WireGuard app",
            body: "Scan it there and turn on its switch. Then come back here.",
            badge: .code,
            primary: CantReachViewController.Action(title: "Get WireGuard", id: "wireGuard", leavesApp: true, run: getWireGuard),
            secondary: CantReachViewController.Action(title: "Scan again", id: "scanAgain", run: scan)
        )
    }

    func oneMoreCode() -> CantReachViewController.Content {
        CantReachViewController.Content(
            title: "One more code to scan",
            body: "This phone is on your VPN. On your computer, press Next, or open Nodes › Phone Setup, and scan that code.",
            badge: .code,
            primary: CantReachViewController.Action(title: "Scan", id: "scan", run: scan)
        )
    }
}
