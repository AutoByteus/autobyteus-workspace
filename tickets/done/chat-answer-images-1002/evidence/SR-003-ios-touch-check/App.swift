import SwiftUI
import WebKit
struct Web: UIViewRepresentable {
  func makeUIView(context: Context) -> WKWebView {
    let v = WKWebView(); let q = ProcessInfo.processInfo.environment["PAGE"] ?? ""
    v.load(URLRequest(url: URL(string: "http://127.0.0.1:47102/\(q)")!)); return v
  }
  func updateUIView(_ v: WKWebView, context: Context) {}
}
@main struct TouchApp: App { var body: some Scene { WindowGroup { Web().ignoresSafeArea() } } }
