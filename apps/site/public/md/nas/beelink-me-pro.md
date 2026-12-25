# Beelink ME Pro Hybrid NAS

- **Canonical URL**: https://naswiki.com/nas/beelink-me-pro/
- **Brand**: Beelink (`beelink`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
- **Operating System**: Open / Multi-OS (Third-party OS bootable: Yes)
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
- **Policy Notes**: Fully open modular drawer-style hybrid NAS (2x 3.5 SATA + 3x M.2 NVMe).

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (LPDDR5, soldered_only)
- **Physical Slots**: 0 slot(s) (16 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 16 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 12GB or 16GB LPDDR5-4800 soldered onboard depending on SKU.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `os_and_pool`, clearance 3.5mm
- Slot 2: PCIe Gen3 x1 (max ~950 MB/s), usage: `open_pool`, clearance 3.5mm
- Slot 3: PCIe Gen3 x1 (max ~950 MB/s), usage: `open_pool`, clearance 3.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 5GbE (rj45), 1x 2.5GbE (rj45) (max native 5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 5.5W / 11.5W / 28W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 21 dBA / 26.5 dBA

## Engineering Notes
Hybrid unibody 2-bay SATA + 3x M.2 NVMe NAS featuring 5GbE + 2.5GbE.

## Sources
- https://www.bee-link.com/products/beelink-me-pro
