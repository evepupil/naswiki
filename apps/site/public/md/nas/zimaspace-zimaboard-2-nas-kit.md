# ZimaSpace ZimaBoard 2 (1664) Mini NAS Kit

- **Canonical URL**: https://naswiki.com/nas/zimaspace-zimaboard-2-nas-kit/
- **Brand**: ZimaSpace (`zimaspace`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: compact — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
- **Operating System**: ZimaOS (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Processor N150 (4C/4T, x86_64 (Twin Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU, 1.0 GHz))
- **Estimated 4K HDR Hardware Streams**: 4 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open single-board NAS kit bundled with 2-bay HDD rack tray and PCIe-to-M.2 adapter.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (LPDDR5, soldered_only)
- **Physical Slots**: 0 slot(s) (16 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 16 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 16GB LPDDR5x soldered onboard (832 SKU has 8GB); 64GB onboard eMMC.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x4 (max ~3000 MB/s), usage: `os_and_pool`, clearance 8mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen3_x4_half` — Side PCIe Gen3 x4 edge connector occupied by bundled M.2 adapter in Mini NAS Kit.
- **Power (Sleep / Idle / Load)**: 3.5W / 7.5W / 22W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Fanless N150 maker NAS kit (2x SATA tray + dual 2.5GbE + PCIe M.2 adapter).

## Sources
- https://www.zimaspace.com/products/single-board-server
