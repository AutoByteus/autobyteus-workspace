import AutoByteusMobileCore
import AVFAudio
import Foundation

/// The tap owns the converter. Stop takes the finished value only after disconnecting the tap.
private final class VoiceSamples {
    private let converter: AVAudioConverter
    private let output: AVAudioPCMBuffer
    private let lock = NSLock()
    private var wav = VoiceWav()

    init?(format: AVAudioFormat) {
        guard format.channelCount > 0, format.sampleRate > 0,
              let mono = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: Double(VoiceWav.rate),
                                       channels: 1, interleaved: false),
              let converter = AVAudioConverter(from: format, to: mono),
              let output = AVAudioPCMBuffer(pcmFormat: mono, frameCapacity: AVAudioFrameCount(VoiceWav.rate)) else { return nil }
        self.converter = converter
        self.output = output
    }

    func consume(_ input: AVAudioPCMBuffer) throws -> Bool {
        var supplied = false
        var error: NSError?
        output.frameLength = 0
        let status = converter.convert(to: output, error: &error) { _, flag in
            if supplied {
                flag.pointee = .noDataNow
                return nil
            }
            supplied = true
            flag.pointee = .haveData
            return input
        }
        if let error { throw error }
        guard status != .error, let samples = output.int16ChannelData else { throw CocoaError(.coderInvalidValue) }
        return lock.withLock {
            wav.append(UnsafeBufferPointer(start: samples[0], count: Int(output.frameLength)))
            return wav.full
        }
    }

    func recording() -> VoiceWav { lock.withLock { wav } }
}

/// One attempt, including the permission prompt. The owning handler is the sole authority for its lifetime.
/// Capture and stop run on main; the tap converts on its audio thread, and WAV/base64 encoding runs off main.
final class ShellVoiceRecorder {
    enum Event {
        case started
        case failed(String)
        case interrupted
        case finished(String, Bool)
    }

    private let session = MediaAudioSession()
    private var engine: AVAudioEngine?
    private var samples: VoiceSamples?
    private var notify: ((Event) -> Void)?

    func start(_ notify: @escaping (Event) -> Void) {
        self.notify = notify
        AVAudioApplication.requestRecordPermission { [weak self] allowed in
            DispatchQueue.main.async { [weak self] in
                guard let self, self.notify != nil else { return }
                if allowed { self.record() } else { self.notify?(.failed("PERMISSION_DENIED")) }
            }
        }
    }

    private func record() {
        guard session.beginRecording(), AVAudioSession.sharedInstance().isInputAvailable else { return unavailable() }
        let engine = AVAudioEngine()
        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        guard let samples = VoiceSamples(format: format) else { return unavailable() }
        self.samples = samples
        self.engine = engine
        input.installTap(onBus: 0, bufferSize: 2048, format: format) { [weak self] buffer, _ in
            do {
                if try samples.consume(buffer) {
                    DispatchQueue.main.async { [weak self] in self?.finish() }
                }
            } catch {
                DispatchQueue.main.async { [weak self] in self?.notify?(.interrupted) }
            }
        }
        do {
            try engine.start()
            notify?(.started)
        } catch { unavailable() }
    }

    private func unavailable() {
        releaseInput()
        notify?(.failed("MICROPHONE_UNAVAILABLE"))
    }

    func finish() {
        guard let samples else { return }
        releaseInput()
        let wav = samples.recording()
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            let encoded = wav.data().base64EncodedString()
            DispatchQueue.main.async { [weak self] in self?.notify?(.finished(encoded, wav.full)) }
        }
    }

    private func releaseInput() {
        engine?.inputNode.removeTap(onBus: 0)
        engine?.stop()
        engine = nil
        samples = nil
        session.end()
    }

    func cancel() {
        notify = nil
        releaseInput()
    }

    deinit { cancel() }
}
