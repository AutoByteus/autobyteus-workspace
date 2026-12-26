import SwiftUI
@main struct ProtoApp: App {
    init() { if ProcessInfo.processInfo.environment["CRASH"] == "1" { fatalError("crash at launch") } }
    var body: some Scene { WindowGroup { Text("proto ready").accessibilityIdentifier("ready") } }
}
