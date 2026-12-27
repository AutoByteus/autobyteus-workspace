import WebKit
import XCTest
@testable import AutoByteus

/// The real shell delivery path with a maximum size synthetic recording. No network or microphone.
final class VoiceReplySizeTests: XCTestCase, WKNavigationDelegate {
    private let loaded = XCTestExpectation(description: "test page ready")

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded.fulfill()
    }

    @MainActor
    func testTenMinutesReachThePageIntact() async throws {
        let config = WKWebViewConfiguration()
        let bridge = ShellBridgeHandler(origin: URL(string: "https://voice.invalid")!, makeRecorder: nil)
        bridge.install(in: config)
        let view = WKWebView(frame: .zero, configuration: config)
        bridge.webView = view
        view.navigationDelegate = self
        view.loadHTMLString("""
            <script>
            window.receipt = new Promise(resolve => AutoByteusShell.addEventListener('message', e => {
              const reply = JSON.parse(e.data), wav = atob(reply.wavBase64);
              resolve([reply.id, reply.limitReached, wav.slice(0,4), wav.length].join(':'));
            }));
            </script>
            """, baseURL: nil)
        await fulfillment(of: [loaded], timeout: TestLimits.mustHappenSeconds)
        let base64 = (Data("RIFF".utf8) + Data(count: 19_200_040)).base64EncodedString()
        bridge.send(["type": "recordingFinished", "id": "d-test", "limitReached": true, "wavBase64": base64])
        let received = expectation(description: "B-1 received")
        view.callAsyncJavaScript("return await window.receipt", arguments: [:], in: nil, in: .page) { result in
            XCTAssertEqual((try? result.get()) as? String, "d-test:true:RIFF:19200044")
            received.fulfill()
        }
        await fulfillment(of: [received], timeout: TestLimits.mustHappenSeconds)
    }

    func testCommandsNeedARecordingID() {
        XCTAssertEqual(ShellBridgeMessage.parse(#"{"type":"startRecording","id":"d-7"}"#), .startRecording("d-7"))
        XCTAssertEqual(ShellBridgeMessage.parse(#"{"type":"stopRecording","id":"d-7"}"#), .stopRecording("d-7"))
        XCTAssertEqual(ShellBridgeMessage.parse(#"{"type":"cancelRecording","id":"d-7"}"#), .cancelRecording("d-7"))
        XCTAssertNil(ShellBridgeMessage.parse(#"{"type":"startRecording"}"#))
    }
}
