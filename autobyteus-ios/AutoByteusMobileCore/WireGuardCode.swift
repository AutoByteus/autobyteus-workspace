import Foundation

/// Whether a text is a WireGuard configuration: the first of a phone's two codes, meant for the WireGuard app
/// (autobyteus-951). It holds the phone's private key, so only yes or no leaves here: nothing of it is kept, shown or
/// logged. Android's `WireGuardCode`.
public enum WireGuardCode {
    public static func matches(_ text: String) -> Bool {
        let lines = text.split(whereSeparator: \.isNewline).map { $0.trimmingCharacters(in: .whitespaces) }
        return lines.contains { $0.caseInsensitiveCompare("[Interface]") == .orderedSame }
            && lines.contains { $0.range(of: #"^PrivateKey\s*="#, options: [.regularExpression, .caseInsensitive]) != nil }
    }
}
