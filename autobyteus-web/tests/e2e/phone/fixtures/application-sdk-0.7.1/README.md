# A page of the published application SDK 0.7.1

For the phone probe's MSP-986-9 (autobyteus-986 REQ-009, AC-009): an application built with the SDK from before the
phone's viewer keeps showing its computer on the phone, and taps work.

The two tarballs are the packages as published on npm, unchanged (tag `application-sdk-v0.7.1`, commit `5de16f128b`):

| File | npm `dist.integrity` |
| --- | --- |
| `autobyteus-application-frontend-sdk-0.7.1.tgz` | `sha512-rPjyuc0dAJuR2WTdjlIPDPomvkZXd8RsjUgk/32lxRP2Q9Hc+hv4CostShcxpdZ5ePyGxjBQI8nLrs3suOlSrA==` |
| `autobyteus-application-sdk-contracts-0.7.1.tgz` | `sha512-Ai7d/zelh4UrntgR7FbhpdqOoPqkm91enPxRYXtVe992bmGQP7aox/yK3QRl7voBqs4FoWSNyvAnf73UjfT72Q==` |

`computer-page.js` uses only that version's public API. The probe unpacks the tarballs into a temporary folder, bundles
the page against them (noVNC is the workspace's, the version 0.7.1 names) and puts the bundle in the place of the sample
application's page. Do not update these to a newer SDK: the point is the earlier one.
