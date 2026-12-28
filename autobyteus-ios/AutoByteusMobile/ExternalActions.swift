import SafariServices
import UIKit

@MainActor
final class ExternalActions {
    func openTailscale(from presenter: UIViewController) {
        openExternal(URL(string: "https://tailscale.com/download/ios")!, from: presenter)
    }

    /// The WireGuard app's page in the App Store: no app can open WireGuard itself on an iPhone (autobyteus-951 UIS-004).
    func getWireGuard() {
        UIApplication.shared.open(URL(string: "https://apps.apple.com/app/wireguard/id1441195209")!)
    }

    func openSettings() {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
        UIApplication.shared.open(url)
    }

    func openExternal(_ url: URL, from presenter: UIViewController?) {
        if ["http", "https"].contains(url.scheme?.lowercased() ?? ""), let presenter {
            presenter.present(SFSafariViewController(url: url), animated: true)
            return
        }
        UIApplication.shared.open(url)
    }
}
