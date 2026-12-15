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
        try lock.withLock {
            _ = try convert(input)
            return wav.full
        }
    }

    private func convert(_ input: AVAudioPCMBuffer?) throws -> AVAudioConverterOutputStatus {
        var supplied = false
        var error: NSError?
        output.frameLength = 0
        let status = converter.convert(to: output, error: &error) { _, flag in
            guard let input else {
                flag.pointee = .endOfStream
                return nil
            }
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
        wav.append(UnsafeBufferPointer(start: samples[0], count: Int(output.frameLength)))
        return status
    }

    /// A converter can retain the tail of the last tap buffer until it receives end-of-stream.
    func recording() throws -> VoiceWav {
        try lock.withLock {
            while !wav.full {
                let status = try convert(nil)
                if status != .haveData || output.frameLength == 0 { break }
            }
            return wav
        }
    }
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
    private let input: VoiceAudioInput
    private var routeObserver: NSObjectProtocol?
    private var samples: VoiceSamples?
    private var notify: ((Event) -> Void)?

    init(input: VoiceAudioInput) {
        self.input = input
    }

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
        guard session.beginRecording(), let format = input.format,
              let samples = VoiceSamples(format: format) else { return unavailable() }
        self.samples = samples
        // This observer belongs to this capture, not to the app. A late notification cannot end a new take.
        let interrupted = { [weak self] in
            DispatchQueue.main.async { [weak self] in
                guard let self, self.samples != nil else { return }
                self.releaseInput()
                self.notify?(.interrupted)
            }
        }
        routeObserver = NotificationCenter.default.addObserver(
            forName: AVAudioSession.routeChangeNotification, object: nil, queue: nil
        ) { notification in
            let reason = notification.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt
            if reason == AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue { interrupted() }
        }
        do {
            try input.start(onBuffer: { [weak self] buffer in
                do {
                    if try samples.consume(buffer) {
                        DispatchQueue.main.async { [weak self] in self?.finish() }
                    }
                } catch { interrupted() }
            }, onInputLost: interrupted)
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
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let wav = try? samples.recording() else {
                DispatchQueue.main.async { [weak self] in self?.notify?(.interrupted) }
                return
            }
            let encoded = wav.data().base64EncodedString()
            DispatchQueue.main.async { [weak self] in self?.notify?(.finished(encoded, wav.full)) }
        }
    }

    private func releaseInput() {
        if let routeObserver {
            NotificationCenter.default.removeObserver(routeObserver)
            self.routeObserver = nil
        }
        if samples != nil {
            samples = nil
            input.stop()
        }
        session.end()
    }

    func cancel() {
        notify = nil
        releaseInput()
    }

    deinit { cancel() }
}
