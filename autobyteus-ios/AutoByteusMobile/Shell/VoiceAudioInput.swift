import AVFAudio
import Foundation

/// One recording's input. Read the format only after permission and audio-session activation.
/// The tap delivers serial buffers of that format until stop disconnects it.
protocol VoiceAudioInput: AnyObject {
    var format: AVAudioFormat? { get }
    func start(onBuffer: @escaping (AVAudioPCMBuffer) -> Void, onInputLost: @escaping () -> Void) throws
    func stop()
}

/// The phone's microphone. Do not construct an engine while the permission prompt is still open.
final class DeviceMicrophoneInput: VoiceAudioInput {
    private lazy var engine = AVAudioEngine()
    private var configurationObserver: NSObjectProtocol?

    var format: AVAudioFormat? {
        guard AVAudioSession.sharedInstance().isInputAvailable else { return nil }
        return engine.inputNode.outputFormat(forBus: 0)
    }

    func start(onBuffer: @escaping (AVAudioPCMBuffer) -> Void, onInputLost: @escaping () -> Void) throws {
        engine.inputNode.installTap(onBus: 0, bufferSize: 2048, format: nil) { buffer, _ in onBuffer(buffer) }
        configurationObserver = NotificationCenter.default.addObserver(
            forName: .AVAudioEngineConfigurationChange, object: engine, queue: nil
        ) { [weak self] _ in
            // The engine can post from its own thread. Never stop it from that callback.
            DispatchQueue.main.async { [weak self] in
                guard let self, self.configurationObserver != nil, !self.engine.isRunning else { return }
                onInputLost()
            }
        }
        try engine.start()
    }

    func stop() {
        if let configurationObserver {
            NotificationCenter.default.removeObserver(configurationObserver)
            self.configurationObserver = nil
        }
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
    }
}
