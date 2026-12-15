import AutoByteusMobileCore
import AVFAudio
import UIKit
import WebKit

/// What a page asks the app through its shell bridge, Android's contract (`autobyteus-web/utils/remoteAccess/shellBridge.ts`).
enum ShellBridgeMessage: Equatable, CustomStringConvertible {
    case startRecording(String)
    case stopRecording(String)
    case cancelRecording(String)
    case hello
    case pageReady
    case paired(nodeName: String)
    case showNodeList
    case startScan
    case desktopFullScreen(on: Bool)
    case saveFile(fileName: String, mimeType: String, base64: String)
    /// The iOS demo's Leave demo (autobyteus-279 DS-004).
    case leaveDemo
    /// A protected node video or audio file to play in the app's player (autobyteus-574 D-2, D-5; autobyteus-642 D-2): the
    /// handler passes it on only for a file route of the page's own node; the credential is for this playback only and
    /// never printed.
    case playMedia(NodeMediaPlayRequest)

    /// Never the credential, a media file's URL or a file's bytes.
    var description: String {
        switch self {
        case .startRecording: return "startRecording"
        case .stopRecording: return "stopRecording"
        case .cancelRecording: return "cancelRecording"
        case .hello: return "hello"
        case .pageReady: return "pageReady"
        case .paired: return "paired"
        case .showNodeList: return "showNodeList"
        case .startScan: return "startScan"
        case .desktopFullScreen(let on): return "desktopFullScreen(\(on))"
        case .saveFile(let fileName, let mimeType, let base64): return "saveFile(\(fileName), \(mimeType), \(base64.count) chars)"
        case .leaveDemo: return "leaveDemo"
        case .playMedia(let request): return "playMedia(\(request))"
        }
    }

    /// The message the page posted (its JSON text), or `nil` for anything else.
    static func parse(_ raw: String) -> ShellBridgeMessage? {
        guard let data = raw.data(using: .utf8),
              let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let type = object["type"] as? String else { return nil }
        switch type {
        case "startRecording", "stopRecording", "cancelRecording":
            guard let id = object["id"] as? String,
                  id.range(of: "^[a-zA-Z0-9_-]{1,128}$", options: .regularExpression) != nil else { return nil }
            if type == "startRecording" { return .startRecording(id) }
            return type == "stopRecording" ? .stopRecording(id) : .cancelRecording(id)
        case "hello": return .hello
        case "pageReady": return .pageReady
        case "paired": return .paired(nodeName: object["nodeName"] as? String ?? "")
        case "showNodeList": return .showNodeList
        case "startScan": return .startScan
        case "desktopFullScreen": return .desktopFullScreen(on: object["on"] as? Bool ?? false)
        case "saveFile":
            guard let fileName = object["fileName"] as? String, let mimeType = object["mimeType"] as? String, let base64 = object["base64"] as? String else { return nil }
            return .saveFile(fileName: fileName, mimeType: mimeType, base64: base64)
        case "leaveDemo": return .leaveDemo
        case "playMedia": return NodeMediaPlayRequest.read(object).map(ShellBridgeMessage.playMedia)
        default: return nil
        }
    }
}

/// The app's answer to `hello`: this phone, the open node and what the app can do, never a credential.
struct ShellHello {
    let nodeCount: Int
    let deviceName: String
    let nodeName: String
    /// The file types the app's own player plays, per kind (autobyteus-642 D-2: `MediaKind.extensions`); `nil` for the
    /// demo, which has no node to play from, so its `hello` says nothing.
    let mediaPlayer: [MediaKind: [String]]?
}

@MainActor
protocol ShellBridgeDelegate: AnyObject {
    func shellBridgeHello() -> ShellHello
    func shellBridge(didReceive message: ShellBridgeMessage)
}

/// The phone app's shell bridge on iOS (autobyteus-279, design `ShellBridgeHandler`): `window.AutoByteusShell` for node
/// pages and the demo, with Android's contract plus `leaveDemo`. It is given to the main frame of the open origin only (a
/// document-start script for the main frame, and each message checked against that frame and origin). Only `playMedia`
/// carries the phone's credential, for that one playback, and only for a file route of the page's own node (574 D-5).
@MainActor
final class ShellBridgeHandler: NSObject, WKScriptMessageHandler {
    static let messageName = "autobyteusShell"

    /// The page's `window.AutoByteusShell`: `postMessage(text)`, and `message` events for the app's replies.
    private static let script = """
    (() => {
      if (window.AutoByteusShell) return;
      const listeners = new Set();
      Object.defineProperty(window, '__autobyteusShellReceive', { value: (data) => {
        for (const listener of [...listeners]) { try { listener({ data }); } catch (error) { console.error(error); } }
      } });
      Object.defineProperty(window, 'AutoByteusShell', { value: Object.freeze({
        postMessage: (message) => window.webkit.messageHandlers.\(messageName).postMessage(String(message)),
        addEventListener: (type, listener) => { if (type === 'message') listeners.add(listener); },
        removeEventListener: (type, listener) => { if (type === 'message') listeners.delete(listener); },
      }) });
    })();
    """

    private let allowedOrigin: (scheme: String, host: String, port: Int)
    private var recording: (id: String, recorder: ShellVoiceRecorder)?
    private let makeRecorder: (() -> ShellVoiceRecorder)?
    weak var delegate: ShellBridgeDelegate?
    weak var webView: WKWebView?

    /// `origin` is the open page's (a node's `https://host:port`, or the demo's `autobyteus-demo://app`).
    init(origin: URL, makeRecorder: (() -> ShellVoiceRecorder)?) {
        self.makeRecorder = ["http", "https"].contains(origin.scheme ?? "") ? makeRecorder : nil
        self.allowedOrigin = (origin.scheme ?? "", origin.host ?? "", origin.port ?? 0)
        super.init()
        NotificationCenter.default.addObserver(self, selector: #selector(background(_:)),
                                                name: UIScene.didEnterBackgroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(interruption(_:)),
                                                name: AVAudioSession.interruptionNotification, object: nil)
    }

    /// Adds the bridge to a web view configuration (call before creating the web view).
    func install(in configuration: WKWebViewConfiguration) {
        configuration.userContentController.addUserScript(WKUserScript(source: Self.script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        configuration.userContentController.add(WeakScriptMessageHandler(self), name: Self.messageName)
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, isAllowed(message.frameInfo.securityOrigin),
              let raw = message.body as? String, let parsed = ShellBridgeMessage.parse(raw) else { return }
        // A media file is played only from a file route of this page's own node: the credential goes nowhere else (AC-003).
        if case .playMedia(let request) = parsed, !request.isFor(nodeOrigin: originText) { return }
        guard let delegate else { return }
        switch parsed {
        case .hello: reply(delegate.shellBridgeHello())
        case .startRecording(let id): startRecording(id)
        case .stopRecording(let id):
            if recording?.id == id { recording?.recorder.finish() }
        case .cancelRecording(let id):
            if recording?.id == id { cancelRecording() }
        case .playMedia:
            cancelRecording(reason: "INTERRUPTED")
            delegate.shellBridge(didReceive: parsed)
        case .showNodeList, .startScan:
            cancelRecording(reason: "BACKGROUND")
            delegate.shellBridge(didReceive: parsed)
        default: delegate.shellBridge(didReceive: parsed)
        }
    }

    /// The page's origin as text: `scheme://host[:port]` (an IPv6 host in brackets).
    private var originText: String {
        let host = allowedOrigin.host.contains(":") ? "[\(allowedOrigin.host)]" : allowedOrigin.host
        return "\(allowedOrigin.scheme)://\(host)" + (allowedOrigin.port != 0 ? ":\(allowedOrigin.port)" : "")
    }

    private func isAllowed(_ origin: WKSecurityOrigin) -> Bool {
        origin.protocol == allowedOrigin.scheme && origin.host == allowedOrigin.host && origin.port == allowedOrigin.port
    }

    @MainActor
    private func reply(_ hello: ShellHello) {
        var body: [String: Any] = [
            "type": "shell", "nodeCount": hello.nodeCount, "deviceName": hello.deviceName, "nodeName": hello.nodeName,
        ]
        if makeRecorder != nil { body["recording"] = true }
        if let player = hello.mediaPlayer {
            body["mediaPlayer"] = Dictionary(uniqueKeysWithValues: player.map { ($0.key.rawValue, $0.value) })
        }
        send(body)
    }

    /// The WAV is an argument, never JavaScript source. Use the same message event for every answer.
    func send(_ body: [String: Any]) {
        webView?.callAsyncJavaScript("window.__autobyteusShellReceive(JSON.stringify(message))",
                                     arguments: ["message": body], in: nil, in: .page, completionHandler: nil)
    }

    private func startRecording(_ id: String) {
        guard let makeRecorder else { return }
        guard recording == nil else {
            send(["type": "recordingFailed", "id": id, "code": "BUSY"])
            return
        }
        guard webView?.window?.windowScene?.activationState == .foregroundActive,
              webView?.window?.rootViewController?.presentedViewController == nil else {
            send(["type": "recordingEnded", "id": id, "reason": "BACKGROUND"])
            return
        }
        let recorder = makeRecorder()
        recording = (id, recorder)
        recorder.start { [weak self, weak recorder] event in
            guard let self, let recorder, self.recording?.recorder === recorder, self.webView != nil else { return }
            switch event {
            case .started:
                self.send(["type": "recordingStarted", "id": id])
            case .failed(let code):
                self.cancelRecording()
                self.send(["type": "recordingFailed", "id": id, "code": code])
            case .interrupted:
                self.cancelRecording(reason: "INTERRUPTED")
            case .finished(let base64, let limit):
                self.recording = nil
                self.send(["type": "recordingFinished", "id": id, "wavBase64": base64, "limitReached": limit])
            }
        }
    }

    func cancelRecording(reason: String? = nil) {
        guard let attempt = recording else { return }
        recording = nil
        attempt.recorder.cancel()
        if let reason { send(["type": "recordingEnded", "id": attempt.id, "reason": reason]) }
    }

    @objc private func background(_ notification: Notification) {
        guard let scene = notification.object as? UIScene, scene === webView?.window?.windowScene else { return }
        cancelRecording(reason: "BACKGROUND")
    }

    @objc private func interruption(_ notification: Notification) {
        if notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.began.rawValue {
            cancelRecording(reason: "INTERRUPTED")
        }
    }
}

/// `WKUserContentController` keeps its handlers strongly; this breaks the web view → handler → web view cycle.
final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
    private weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}
