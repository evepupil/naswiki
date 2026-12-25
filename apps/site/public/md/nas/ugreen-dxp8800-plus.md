# UGREEN NASync DXP8800 Plus

- **Canonical URL**: https://naswiki.com/nas/ugreen-dxp8800-plus/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 8x 3.5"/2.5" SATA (max 8 bays via `none`)
- **Operating System**: UGOS Pro (Third-party OS bootable: Yes)
- **Verification**: `teardown_verified` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i5-1235U (10C/12T, x86_64 (Alder Lake-U))
- **Integrated GPU**: Yes (Intel Iris Xe Graphics (80 EU))
- **Estimated 4K HDR Hardware Streams**: 10 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open SATA and M.2 NVMe pools; supports TrueNAS SCALE and Unraid.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: 2 DDR5-4800 SO-DIMM slots under bottom cover; ships with 1x8GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 2.5mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 2.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen4_x4_half` — 1x half-height PCIe Gen4 x4 expansion slot (open-ended x8 connector on some revisions).
- **Power (Sleep / Idle / Load)**: 20W / 42W / 84W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 26.5 dBA / 32 dBA

## Engineering Notes
8-bay flagship with dual 10GbE and Thunderbolt 4; exhibits asymmetric M.2 wiring (Slot 1 Gen4x4, Slot 2 Gen3x2).

## Sources
- https://nas.ugreen.com/products/ugreen-nasync-dxp8800-plus-nas-storage
- https://www.ugnas.com/products-detail/id-35.html
