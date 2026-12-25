# Beelink ME Mini (6-Bay NVMe NAS)

- **Canonical URL**: https://naswiki.com/nas/beelink-me-mini/
- **Brand**: Beelink (`beelink`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA (max 0 bays via `none`)
- **Operating System**: Open / Multi-OS (Third-party OS bootable: Yes)
- **Verification**: `teardown_verified` (verified 2026-12-24)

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
- **Policy Notes**: Fully open 6x M.2 NVMe cube with 64GB eMMC boot; ideal for TrueNAS, Unraid, or ZimaOS.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 12 GB (LPDDR5, soldered_only)
- **Physical Slots**: 0 slot(s) (12 GB soldered onboard)
- **Official Max RAM**: 12 GB
- **Community Verified Max RAM**: 12 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: 12GB LPDDR5-4800 soldered onboard; non-upgradeable.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~950 MB/s), usage: `open_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~950 MB/s), usage: `open_pool`, clearance 3mm
- Slot 3: PCIe Gen3 x1 (max ~950 MB/s), usage: `open_pool`, clearance 3mm
- Slot 4: PCIe Gen3 x2 (max ~1750 MB/s), usage: `os_and_pool`, clearance 3mm
- Slot 5: PCIe Gen3 x1 (max ~950 MB/s), usage: `open_pool`, clearance 3mm
- Slot 6: PCIe Gen3 x1 (max ~950 MB/s), usage: `open_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe slot; internal 45W AC PSU built into chassis.
- **Power (Sleep / Idle / Load)**: 4.2W / 7W / 18W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 20 dBA / 25 dBA

## Verified Compatibility Notes
- **6x M.2 2280 Gen3 NVMe SSDs (Slot 4 Gen3 x2, others Gen3 x1)** (`nvme`): official=`supported`, community=`verified_working` (TrueNAS SCALE / Unraid) — Confirmed 5x Gen3 x1 (~950 MB/s) + 1x Gen3 x2 (~1750 MB/s) lane split due to Intel N150 9-lane limit.

## Engineering Notes
Tiny 99mm cube with internal PSU and 6x M.2 slots; N150's 9 PCIe lanes split as 1x Gen3x2 + 5x Gen3x1 + 2x LAN.

## Sources
- https://www.bee-link.com/products/beelink-me-mini-n150
- https://www.virtualizationhowto.com/
