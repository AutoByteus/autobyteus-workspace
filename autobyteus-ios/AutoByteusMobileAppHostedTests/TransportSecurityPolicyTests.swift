import XCTest

/// phone-setup-followups PFU-002, D-2 (SR-006, investigation P-6/P-9, requirements DEC-012). ATS decides on the URL
/// *before* any connection: a refused load fails at once with -1022
/// (`NSURLErrorAppTransportSecurityRequiresSecureConnection`); an allowed load goes to the network and only then
/// succeeds or fails for a network reason (timeout, unreachable, refused, no such host). Asserting on that error
/// code alone proves the ATS decision without any address needing to answer — no loopback aliases, fake node, host
/// precheck or sudo, and the runner's local-network behaviour (P-9) no longer matters.
///
/// Runs in `AutoByteusMobileAppHostedTests`, a hosted unit-test target (`TEST_HOST`/`BUNDLE_LOADER` = the app), so
/// ATS applies the app's own `Info.plist`; the host-less `AutoByteusMobileCoreTests` cannot observe ATS at all.
final class TransportSecurityPolicyTests: XCTestCase {
    private struct Outcome: Sendable {
        let host: String
        let code: Int?
        let succeeded: Bool
        let elapsed: TimeInterval
    }

    // Port 9 (discard): nothing is expected to answer, so only the ATS-specific code (-1022, refused before any
    // connection) or its absence (allowed) is meaningful; a timeout/refused/no-such-host outcome proves nothing
    // either way about ATS.
    private static let port = 9
    private static let atsRequiresSecureConnection = URLError.Code.appTransportSecurityRequiresSecureConnection.rawValue

    // Must not be refused by ATS (REQ-001; AC-001, AC-002): the four private ranges Phone Setup offers.
    private static let mustNotBeRefused = ["100.64.0.10", "100.127.255.10", "10.255.0.10", "172.31.0.10", "192.168.255.10"]
    // Must be refused by ATS (REQ-002; AC-003): a public IP, one address just outside 100.64/10, and a public host
    // name (the reserved `.example` TLD never resolves, so a non-ATS failure here would be a different code; this
    // assumes ATS refuses before any DNS lookup, MP-004).
    private static let mustBeRefused = ["203.0.113.10", "100.128.0.10", "ats-check.autobyteus.example"]

    func testATSDecisionPerAddress() async {
        let hosts = Self.mustNotBeRefused + Self.mustBeRefused
        let outcomes = await Self.probeAll(hosts)
        attach(outcomes)

        for host in Self.mustNotBeRefused {
            guard let outcome = outcomes.first(where: { $0.host == host }) else {
                XCTFail("\(host): no outcome recorded")
                continue
            }
            XCTAssertNotEqual(outcome.code, Self.atsRequiresSecureConnection, "\(host) must not be refused by ATS (REQ-001; AC-001, AC-002)")
        }
        for host in Self.mustBeRefused {
            guard let outcome = outcomes.first(where: { $0.host == host }) else {
                XCTFail("\(host): no outcome recorded")
                continue
            }
            XCTAssertEqual(outcome.code, Self.atsRequiresSecureConnection, "\(host) must be refused by ATS (REQ-002; AC-003)")
        }
    }

    // N-4 (ARCH-REV-005): bound the run's wall-clock time by probing every host concurrently, each still capped at
    // the per-request 5 s timeout below, so eight hosts cost about 5 s total, not 40 s.
    private static func probeAll(_ hosts: [String]) async -> [Outcome] {
        await withTaskGroup(of: Outcome.self) { group in
            for host in hosts {
                group.addTask { await probe(host) }
            }
            var outcomes: [Outcome] = []
            for await outcome in group {
                outcomes.append(outcome)
            }
            return outcomes
        }
    }

    private static func probe(_ host: String) async -> Outcome {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForRequest = 5
        configuration.waitsForConnectivity = false
        let session = URLSession(configuration: configuration)
        let url = URL(string: "http://\(host):\(port)/rest/remote-access/status")!
        let start = Date()
        do {
            _ = try await session.data(from: url)
            return Outcome(host: host, code: nil, succeeded: true, elapsed: Date().timeIntervalSince(start))
        } catch {
            let code = (error as? URLError)?.code.rawValue ?? (error as NSError).code
            return Outcome(host: host, code: code, succeeded: false, elapsed: Date().timeIntervalSince(start))
        }
    }

    /// The evidence is the decision per address (code and elapsed time), not only pass/fail (design-spec.md D-2).
    private func attach(_ outcomes: [Outcome]) {
        let lines = outcomes.sorted { $0.host < $1.host }.map { outcome -> String in
            let result = outcome.succeeded ? "succeeded" : "code \(outcome.code.map(String.init) ?? "nil")"
            return "\(outcome.host): \(result) (\(String(format: "%.3f", outcome.elapsed))s)"
        }
        let text = lines.joined(separator: "\n")
        NSLog("TransportSecurityPolicyTests outcomes:\n%@", text)
        let attachment = XCTAttachment(string: text)
        attachment.name = "ATS decision per address (D-2, AC-001…003)"
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
