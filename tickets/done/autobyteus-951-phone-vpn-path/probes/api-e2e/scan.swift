import Foundation
import Vision
import AppKit
// Prints, per picture: how many barcodes it holds, and any recognised text line with an IP address or key-like run.
let pattern = try! NSRegularExpression(pattern: "(\\d{1,3}\\.){3}\\d{1,3}|PrivateKey|[A-Za-z0-9+/_-]{30,}=?|autobyteus://")
for path in CommandLine.arguments.dropFirst() {
  guard let image = NSImage(contentsOfFile: path), let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else { print("\(path): unreadable"); continue }
  let codes = VNDetectBarcodesRequest()
  let text = VNRecognizeTextRequest(); text.recognitionLevel = .accurate; text.usesLanguageCorrection = false
  try! VNImageRequestHandler(cgImage: cg, options: [:]).perform([codes, text])
  let hits = (text.results ?? []).compactMap { $0.topCandidates(1).first?.string }.filter { pattern.firstMatch(in: $0, range: NSRange($0.startIndex..., in: $0)) != nil }
  print("\((path as NSString).lastPathComponent): barcodes=\((codes.results ?? []).count)\(hits.isEmpty ? "" : " text=" + hits.joined(separator: " | "))")
}
