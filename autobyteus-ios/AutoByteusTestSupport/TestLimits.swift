import Foundation

/// The limits every test target shares (autobyteus-784).
enum TestLimits {
    /// For anything that must happen. The release runner is a 3-core Mac at a load of several hundred, where a single
    /// network request has stood still for 45 s. A wait that expects nothing to happen keeps a short limit of its own.
    static let mustHappenSeconds: TimeInterval = 60
}
