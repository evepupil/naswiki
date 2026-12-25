# LincPlus LincStation N1

- **Canonical URL**: https://naswiki.com/nas/lincplus-lincstation-n1/
- **Brand**: LincPlus (`lincplus`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA + 2x 2.5" (max 2 bays via `none`)
- **Operating System**: Unraid OS (licensed) (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron N5105 (4C/4T, x86_64 (Jasper Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU))
- **Estimated 4K HDR Hardware Streams**: 3 (tier: `quicksync_hdr`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open 6-bay hybrid flash NAS (4x M.2 NVMe + 2x 2.5 SATA); ships with Unraid license.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (LPDDR4X, soldered_only)
- **Physical Slots**: 0 slot(s) (16 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 16 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 16GB LPDDR4X soldered onboard + 128GB eMMC boot.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm
- Slot 3: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm
- Slot 4: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 5.5W / 9.8W / 22W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 20.5 dBA / 24.5 dBA

## Engineering Notes
Compact Unraid-partnered 6-bay flash NAS (4x M.2 NVMe + 2x 2.5 SATA) with 2.5GbE.

## Sources
- https://www.lincplus.com.cn/pages/lincstation-n1
- https://unraid.net/
