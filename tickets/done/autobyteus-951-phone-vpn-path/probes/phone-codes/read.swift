import CoreImage
import Foundation
let want=(try! JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath:"/tmp/p951/qr.json"))) as! [String:Any])["text"] as! String
for f in CommandLine.arguments.dropFirst(){let i=CIImage(contentsOf: URL(fileURLWithPath:f))!
let d=CIDetector(ofType: CIDetectorTypeQRCode, context:nil, options:[CIDetectorAccuracy:CIDetectorAccuracyHigh])!
let r=d.features(in:i).compactMap{($0 as? CIQRCodeFeature)?.messageString}
print(f, r.count, r.first==want ? "SAME TEXT":"DIFFERENT")}
