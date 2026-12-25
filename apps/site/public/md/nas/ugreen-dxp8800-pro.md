# UGREEN NASync DXP8800 Pro

- **Canonical URL**: https://naswiki.com/nas/ugreen-dxp8800-pro/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 8x 3.5"/2.5" SATA (max 8 bays via `none`)
- **Operating System**: UGOS Pro (Third-party OS bootable: Yes)
- **Verification**: `community_consensus` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i7-1255U (10C/12T, x86_64 (Alder Lake-U))
- **Integrated GPU**: Yes (Intel Iris Xe Graphics (96 EU))
- **Estimated 4K HDR Hardware Streams**: 10 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open SATA and M.2 NVMe pools; supports third-party OS boot.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: 2 DDR5-4800 SO-DIMM slots; ships with 1x8GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 2.5mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 2.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen4_x4_half` — 1x half-height PCIe Gen4 x4 expansion slot.
- **Power (Sleep / Idle / Load)**: 21W / 43.5W / 88W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 26.5 dBA / 32.5 dBA

## Engineering Notes
Regional/CN flagship SKU upgrading DXP8800 Plus CPU to Core i7-1255U (96 EU Iris Xe); retains asymmetric M.2 wiring.

## Sources
- https://www.ugnas.com/products-detail/id-34.html
- https://nas.ugreen.com/products/ugreen-nasync-dxp8800-plus-nas-storage
