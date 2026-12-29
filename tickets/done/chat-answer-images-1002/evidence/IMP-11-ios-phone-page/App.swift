// The phone page in a web view of its own. Its address leads to the probe node through the probe's proxy, as in the
// browser probes; page.js (from the probe's control server) opens the run and records every frame.
import Network
import SwiftUI
import WebKit

let control = "http://127.0.0.1:47103"

final class Status: ObservableObject { @Published var text = "WAIT" }

final class Receiver: NSObject, WKScriptMessageHandler {
  let status: Status
  init(_ status: Status) { self.status = status }
  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    guard let body = message.body as? String else { return }
    if body == "READY" { status.text = body; return }
    var request = URLRequest(url: URL(string: "\(control)/result")!)
    request.httpMethod = "POST"; request.httpBody = body.data(using: .utf8)
    URLSession.shared.dataTask(with: request) { _, _, _ in DispatchQueue.main.async { self.status.text = "DONE" } }.resume()
  }
}

struct Web: UIViewRepresentable {
  let status: Status
  func makeUIView(context: Context) -> WKWebView {
    let query = ProcessInfo.processInfo.environment["PAGE"] ?? ""
    let configuration = WKWebViewConfiguration()
    let store = WKWebsiteDataStore.nonPersistent()
    store.proxyConfigurations = [ProxyConfiguration(httpCONNECTProxy: .hostPort(host: "127.0.0.1", port: 47104))]
    configuration.websiteDataStore = store
    let source = try! String(contentsOf: URL(string: "\(control)/page.js\(query)")!, encoding: .utf8)
    let start = try! String(contentsOf: URL(string: "\(control)/pair")!, encoding: .utf8)
    configuration.userContentController.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    configuration.userContentController.add(Receiver(status), name: "out")
    let view = WKWebView(frame: .zero, configuration: configuration)
    view.load(URLRequest(url: URL(string: start)!))
    return view
  }
  func updateUIView(_ view: WKWebView, context: Context) {}
}

@main struct PhoneApp: App {
  @StateObject var status = Status()
  var body: some Scene { WindowGroup { VStack(spacing: 0) { Text(status.text).font(.caption); Web(status: status) } } }
}
