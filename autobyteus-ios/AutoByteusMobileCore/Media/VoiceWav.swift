import Foundation

/// A single mono 16 kHz PCM16 recording, capped at exactly ten minutes of samples.
public struct VoiceWav {
    public static let rate = 16_000
    private let capacity = VoiceWav.rate * 600 * 2
    private var pcm = Data()
    public var full: Bool { pcm.count == capacity }

    public init() {}

    public mutating func append(_ samples: UnsafeBufferPointer<Int16>) {
        // iOS is little endian, as is PCM format 1.
        pcm.append(contentsOf: UnsafeRawBufferPointer(samples).prefix(capacity - pcm.count))
    }

    public func data() -> Data {
        var wav = Data()
        func field<T: FixedWidthInteger>(_ value: T) {
            withUnsafeBytes(of: value.littleEndian) { wav.append(contentsOf: $0) }
        }
        wav.append(contentsOf: "RIFF".utf8)
        field(UInt32(36 + pcm.count))
        wav.append(contentsOf: "WAVEfmt ".utf8)
        field(UInt32(16))
        field(UInt16(1))
        field(UInt16(1))
        field(UInt32(Self.rate))
        field(UInt32(Self.rate * 2))
        field(UInt16(2))
        field(UInt16(16))
        wav.append(contentsOf: "data".utf8)
        field(UInt32(pcm.count))
        wav.append(pcm)
        return wav
    }
}
