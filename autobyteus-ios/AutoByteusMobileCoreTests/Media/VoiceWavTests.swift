@testable import AutoByteusMobileCore
import XCTest

final class VoiceWavTests: XCTestCase {
    func testLittleEndianMonoPCM16At16kAndTenMinuteCap() {
        var wav = VoiceWav()
        [Int16(513)].withUnsafeBufferPointer { wav.append($0) }
        let bytes = wav.data()
        XCTAssertEqual(bytes.count, 46)
        XCTAssertEqual(String(decoding: bytes[0..<4], as: UTF8.self), "RIFF")
        XCTAssertEqual(Array(bytes[20..<28]), [1, 0, 1, 0, 128, 62, 0, 0])
        XCTAssertEqual(Array(bytes[34..<36]), [16, 0])
        XCTAssertEqual(Array(bytes[40...]), [2, 0, 0, 0, 1, 2])
        XCTAssertFalse(wav.full)
        [Int16](repeating: 0, count: 16_000).withUnsafeBufferPointer { samples in
            for _ in 0..<600 { wav.append(samples) }
        }
        XCTAssertTrue(wav.full)
        XCTAssertEqual(wav.data().count, 19_200_044)
    }
}
