import AVFAudio
import XCTest
@testable import AutoByteus

/// Test-target PCM only. No engine, device tap, physical route change or user permission dialog.
private final class SampleInput: VoiceAudioInput {
    let format = AVAudioFormat(standardFormatWithSampleRate: 44_100, channels: 1)
    private var receive: ((AVAudioPCMBuffer) -> Void)?
    private(set) var lost: (() -> Void)?
    private(set) var stops = 0

    func start(onBuffer: @escaping (AVAudioPCMBuffer) -> Void, onInputLost: @escaping () -> Void) throws {
        receive = onBuffer
        lost = onInputLost
    }

    func deliver() throws {
        let buffer = try XCTUnwrap(AVAudioPCMBuffer(pcmFormat: XCTUnwrap(format), frameCapacity: 4410))
        buffer.frameLength = 4410
        let channel = try XCTUnwrap(buffer.floatChannelData)[0]
        for frame in 0..<4410 { channel[frame] = sin(Float(frame) * 0.1) * 0.25 }
        try XCTUnwrap(receive)(buffer)
    }

    func stop() {
        stops += 1
        receive = nil
        lost = nil
    }
}

final class VoiceAudioInputTests: XCTestCase {
    @MainActor
    private func start(_ input: SampleInput, onEnd: @escaping (ShellVoiceRecorder.Event) -> Void) async throws -> ShellVoiceRecorder {
        // Pregrant on an isolated simulator with simctl privacy <id> grant microphone org.autobyteus.mobile.
        try XCTSkipUnless(AVAudioApplication.shared.recordPermission == .granted, "Needs pregranted simulator permission")
        let recorder = ShellVoiceRecorder(input: input)
        let started = expectation(description: "input started")
        recorder.start { event in
            if case .started = event { started.fulfill() } else { onEnd(event) }
        }
        await fulfillment(of: [started], timeout: TestLimits.mustHappenSeconds)
        try input.deliver()
        return recorder
    }

    private func route(_ reason: AVAudioSession.RouteChangeReason) {
        NotificationCenter.default.post(name: AVAudioSession.routeChangeNotification,
                                        object: AVAudioSession.sharedInstance(),
                                        userInfo: [AVAudioSessionRouteChangeReasonKey: reason.rawValue])
    }

    @MainActor
    func testNewDeviceDoesNotInterruptAndStopConvertsTheInput() async throws {
        let input = SampleInput()
        let ended = expectation(description: "converted result")
        let recorder = try await start(input) { event in
            defer { ended.fulfill() }
            guard case .finished(let base64, false) = event, let wav = Data(base64Encoded: base64) else {
                return XCTFail("Expected a complete WAV")
            }
            // 100 ms of 44.1 kHz input must retain even the converter's last buffered samples.
            XCTAssertEqual(wav.count, 44 + 1600 * 2)
            XCTAssertEqual(Array(wav[20..<28]), [1, 0, 1, 0, 128, 62, 0, 0])
            XCTAssertTrue(wav.dropFirst(44).contains { $0 != 0 })
        }
        defer { recorder.cancel() }
        route(.newDeviceAvailable)
        let drained = expectation(description: "route handled")
        DispatchQueue.main.async { drained.fulfill() }
        await fulfillment(of: [drained], timeout: TestLimits.mustHappenSeconds)
        XCTAssertEqual(input.stops, 0)
        recorder.finish()
        await fulfillment(of: [ended], timeout: TestLimits.mustHappenSeconds)
        XCTAssertEqual(input.stops, 1)
    }

    @MainActor
    func testOldDeviceUnavailableInterruptsInsteadOfReturningPartialAudio() async throws {
        try await checkLoss { _ in self.route(.oldDeviceUnavailable) }
    }

    @MainActor
    func testStoppedEngineInputInterruptsInsteadOfReturningPartialAudio() async throws {
        try await checkLoss { input in input.lost?() }
    }

    @MainActor
    private func checkLoss(_ loseInput: (SampleInput) -> Void) async throws {
        let input = SampleInput()
        let ended = expectation(description: "interrupted")
        let recorder = try await start(input) { event in
            defer { ended.fulfill() }
            guard case .interrupted = event else { return XCTFail("Expected an interruption without audio") }
        }
        loseInput(input)
        await fulfillment(of: [ended], timeout: TestLimits.mustHappenSeconds)
        XCTAssertEqual(input.stops, 1)
        recorder.finish()
        recorder.cancel()
        XCTAssertEqual(input.stops, 1)
    }
}
