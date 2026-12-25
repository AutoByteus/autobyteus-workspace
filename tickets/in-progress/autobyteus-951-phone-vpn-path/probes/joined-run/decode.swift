import CoreImage
import Foundation
// decode.swift <png> <out file>: writes the QR code's text to the file and prints only its kind.
let image = CIImage(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))!
let detector = CIDetector(ofType: CIDetectorTypeQRCode, context: nil, options: [CIDetectorAccuracy: CIDetectorAccuracyHigh])!
guard let text = (detector.features(in: image).first as? CIQRCodeFeature)?.messageString else { print("no code read"); exit(1) }
FileManager.default.createFile(atPath: CommandLine.arguments[2], contents: text.data(using: .utf8), attributes: [.posixPermissions: 0o600])
print(text.contains("[Interface]") ? "read: a WireGuard configuration" : text.hasPrefix("http") ? "read: a link" : "read: something else")
