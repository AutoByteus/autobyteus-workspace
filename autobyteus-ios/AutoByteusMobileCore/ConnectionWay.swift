import Foundation

/// By which network a node's address reaches its computer, read from the address alone (autobyteus-951, D-10). Android's
/// `ConnectionWay`.
public enum ConnectionWay: Equatable {
    case vpn
    case tailscale
    case homeNetwork
    case other

    /// What stands after the state of two connections with one name.
    public var label: String {
        switch self {
        case .vpn: return "VPN"
        case .tailscale: return "Tailscale"
        case .homeNetwork: return "Wi-Fi"
        case .other: return "Other address"
        }
    }

    /// `host` as a saved node or an interface holds it: a name, an IPv4 address or an IPv6 address. Nothing is looked up.
    public static func of(_ host: String) -> ConnectionWay {
        var name = host.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if name.hasPrefix("[") { name.removeFirst() }
        if name.hasSuffix("]") { name.removeLast() }
        if name.hasSuffix(".") { name.removeLast() }
        if name.contains(":") { return isTailscaleIPv6(name) ? .tailscale : .other }
        guard let bytes = ipv4(name) else {
            if name.hasSuffix(".ts.net") { return .tailscale }
            if name.hasSuffix(".local") { return .homeNetwork }
            return .other
        }
        // 10.94.0.0/24 is the network of every AutoByteus VPN.
        if bytes[0] == 10 && bytes[1] == 94 && bytes[2] == 0 { return .vpn }
        if bytes[0] == 100 && (64...127).contains(bytes[1]) { return .tailscale }
        if bytes[0] == 192 && bytes[1] == 168 { return .homeNetwork }
        return .other
    }

    private static func ipv4(_ host: String) -> [UInt8]? {
        let parts = host.split(separator: ".", omittingEmptySubsequences: false)
        guard parts.count == 4 else { return nil }
        let bytes = parts.compactMap { part in
            part.count <= 3 && part.allSatisfy(\.isNumber) ? UInt8(part) : nil
        }
        return bytes.count == 4 ? bytes : nil
    }

    /// fd7a:115c:a1e0::/48.
    private static func isTailscaleIPv6(_ host: String) -> Bool {
        var address = in6_addr()
        guard inet_pton(AF_INET6, host, &address) == 1 else { return false }
        return withUnsafeBytes(of: &address) { $0.prefix(6).elementsEqual([0xfd, 0x7a, 0x11, 0x5c, 0xa1, 0xe0] as [UInt8]) }
    }
}
