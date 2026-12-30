// The phone page in a web view of its own (adapted from IMP-11's App.swift). GO starts the answer; AGAIN asks for a
// second touch; both take a simulator screenshot through the control server.
import Network
import SwiftUI
import WebKit

let control = "http://127.0.0.1:47103"

final class Status: ObservableObject { @Published var text = "WAIT" }

func call(_ path: String) { URLSession.shared.dataTask(with: URL(string: "\(control)\(path)")!).resume() }

final class Receiver: NSObject, WKScriptMessageHandler {
  let status: Status
  let query: String
  init(_ status: Status, _ query: String) { self.status = status; self.query = query }
  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    guard let body = message.body as? String else { return }
    if body == "GO" { call("/go\(query)"); return }
    if body == "READY" { status.text = body; return }
    if body == "AGAIN" { call("/shot\(query)&at=after-answer"); DispatchQueue.main.asyncAfter(deadline: .now() + 2) { self.status.text = body }; return }
    var request = URLRequest(url: URL(string: "\(control)/result\(query)")!)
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
    configuration.userContentController.add(Receiver(status, query), name: "out")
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
