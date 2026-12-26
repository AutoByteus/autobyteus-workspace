import Foundation
let rounds = 60
var bad = 0
for i in 0..<rounds {
  let node = try TinyHTTPListener { _ in (200, ["Content-Type": "application/json"], Data(#"{"mobileUrl":"http://x/mobile?pairing=abc"}"#.utf8)) }
  let f = AddedNodeFinder(addresses: { [] }, origin: node.origin, timeoutSeconds: 2)
  let t = Date()
  let link = await f.pairingLink()
  if link == nil { bad += 1; print("round \(i) nil after \(Date().timeIntervalSince(t)) requests=\(node.requests.count)") }
  node.stop()
}
print("nil: \(bad)/\(rounds)")
