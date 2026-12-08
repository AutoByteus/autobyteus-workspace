# Delivery Revision Record (autobyteus-760)

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | `Release Requested` from the Solution Designer: next beta, then the Your VPN extension and catalog | N/A | Released | `release-deployment-report.md`, `release-notes.md`, `steps-for-alex.md`, `follow-ups.md` |

## Revision Entries

### DR-001 — v1.5.16-beta.1 released; Your VPN 1.0.0 published and listed

- Date: 2026-12-08.
- Beta: tag `v1.5.16-beta.1` on `3761d5333e`; all four pipelines succeeded (two platform failures rerun).
- Extension: `private-network-own-vpn-v1.0.0` on `ad34684`; catalog `627cf13`, released and verified.
- Checked in test setups with the released builds; Alex's steps written.
- On the founder's request, his three Docker nodes were upgraded (`autobyteus-docker upgrade --all`); all run
  1.5.16-beta.1.
