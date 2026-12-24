import Foundation

/// The computer that has just added this phone to its VPN, as the node list asks for it (autobyteus-945).
public protocol AddedNodeSource: Sendable {
    /// Whether one of the phone's own interfaces has an address in the VPN's network. No network traffic.
    func onVPN() -> Bool
    /// The name of the computer that has just added this phone, or `nil`.
    func name() async -> String?
    /// A pairing link to that computer, or `nil` when it no longer offers one.
    func pairingLink() async -> String?
}

/// The phone joined the VPN in the WireGuard app, which this app can't read. So the computer that runs the VPN has a
/// fixed address there, and it answers only a phone it has just added. It is asked only while the phone has an address
/// in the VPN's network, so a phone without it never waits (design D-11). Android's `AddedNodeFinder`.
public final class AddedNodeFinder: AddedNodeSource {
    public static let nodeOrigin = "http://10.94.0.1:8000"
    /// 10.94.0.0/24, the network of every AutoByteus WireGuard VPN.
    private static let networkPrefix = "10.94.0."

    private struct Answer: Decodable {
        let name: String?
        let mobileUrl: String?
    }

    private let addresses: @Sendable () -> [String]
    private let origin: String
    private let session: URLSession

    public init(
        addresses: @escaping @Sendable () -> [String] = { AddedNodeFinder.interfaceAddresses() },
        origin: String = AddedNodeFinder.nodeOrigin,
        timeoutSeconds: TimeInterval = 3
    ) {
        self.addresses = addresses
        self.origin = origin
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForRequest = timeoutSeconds
        configuration.timeoutIntervalForResource = timeoutSeconds
        configuration.waitsForConnectivity = false
        session = URLSession(configuration: configuration)
    }

    public func onVPN() -> Bool {
        addresses().contains { $0.hasPrefix(Self.networkPrefix) }
    }

    public func name() async -> String? {
        let name = await ask("GET")?.name?.trimmingCharacters(in: .whitespacesAndNewlines)
        return name?.isEmpty == false ? name : nil
    }

    public func pairingLink() async -> String? {
        let link = await ask("POST")?.mobileUrl?.trimmingCharacters(in: .whitespacesAndNewlines)
        return link?.isEmpty == false ? link : nil
    }

    /// The IPv4 addresses of the phone's interfaces, VPN tunnels included.
    public static func interfaceAddresses() -> [String] {
        var head: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&head) == 0, let first = head else { return [] }
        defer { freeifaddrs(head) }
        var found: [String] = []
        for interface in sequence(first: first, next: { $0.pointee.ifa_next }) {
            guard let address = interface.pointee.ifa_addr, address.pointee.sa_family == UInt8(AF_INET) else { continue }
            var host = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            if getnameinfo(address, socklen_t(address.pointee.sa_len), &host, socklen_t(host.count), nil, 0, NI_NUMERICHOST) == 0 {
                found.append(String(cString: host))
            }
        }
        return found
    }

    /// The answer, or `nil` for anything but a 200 with JSON: not found is all the screens need to know.
    private func ask(_ method: String) async -> Answer? {
        guard let url = URL(string: origin + "/rest/remote-access/added-phone") else { return nil }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if method == "POST" {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = Data("{}".utf8)
        }
        guard let (data, response) = try? await session.data(for: request),
              (response as? HTTPURLResponse)?.statusCode == 200
        else { return nil }
        return try? JSONDecoder().decode(Answer.self, from: data)
    }
}
