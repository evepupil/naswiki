# UGREEN NASync DXP6800 Pro

- **Canonical URL**: https://naswiki.com/nas/ugreen-dxp6800-pro/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA (max 6 bays via `none`)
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
- **Policy Notes**: Open SATA and M.2 NVMe pools; supports third-party OS installation.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: 2 DDR5-4800 SO-DIMM slots accessible from bottom panel.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 2.5mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 2.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `pcie_gen4_x4_half` — 1x low-profile PCIe 4.0 x4 slot for add-in NIC or HBA.
- **Power (Sleep / Idle / Load)**: 18W / 36W / 72W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 25.5 dBA / 31 dBA

## Engineering Notes
Dual 10GbE and Thunderbolt 4; shares asymmetric M.2 wiring (Slot 1 Gen4x4, Slot 2 Gen3x2).

## Sources
- https://nas.ugreen.com/products/ugreen-nasync-dxp6800-pro-nas-storage
- https://www.ugnas.com/products-detail/id-37.html
