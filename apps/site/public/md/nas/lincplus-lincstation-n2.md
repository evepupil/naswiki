# LincPlus LincStation N2

- **Canonical URL**: https://naswiki.com/nas/lincplus-lincstation-n2/
- **Brand**: LincPlus (`lincplus`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA + 2x 2.5" (max 2 bays via `none`)
- **Operating System**: Unraid OS (licensed) (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Processor N100 (4C/4T, x86_64 (Alder Lake-N))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU))
- **Estimated 4K HDR Hardware Streams**: 4 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open 6-bay hybrid flash NAS (4x M.2 NVMe + 2x 2.5 SATA); includes Unraid license.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (LPDDR5, soldered_only)
- **Physical Slots**: 0 slot(s) (16 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 16 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 16GB LPDDR5 soldered onboard + 128GB eMMC boot.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm
- Slot 3: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm
- Slot 4: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — No PCIe slot; upgraded from 2.5GbE to native 10GbE.
- **Power (Sleep / Idle / Load)**: 5.2W / 11.2W / 25W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 21 dBA / 26 dBA

## Engineering Notes
Upgrades LincStation N1 to Intel N100, LPDDR5, and native 10GbE RJ45.

## Sources
- https://www.lincplus.com.cn/pages/lincstation-n2
- https://unraid.net/
