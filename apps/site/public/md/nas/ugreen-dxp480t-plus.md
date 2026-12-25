# UGREEN NASync DXP480T Plus

- **Canonical URL**: https://naswiki.com/nas/ugreen-dxp480t-plus/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA (max 0 bays via `none`)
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
- **Policy Notes**: All-flash 4-slot M.2 NVMe chassis with separate internal 128GB M.2 2242 OS SSD.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: 2 DDR5-4800 SO-DIMM slots inside bottom assembly; requires full baseplate removal.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 3mm
- Slot 2: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 3mm
- Slot 3: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 3mm
- Slot 4: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Built-in 10GbE AQC107 + Wi-Fi 6E; no internal PCIe slot.
- **Power (Sleep / Idle / Load)**: 7.5W / 16W / 42W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 24 dBA / 31 dBA

## Verified Compatibility Notes
- **PCIe Gen4 x4 NVMe SSD (Slots 1-2 full, Slots 3-4 capped Gen3 x2)** (`nvme`): official=`supported`, community=`verified_working` (UGOS Pro 1.0+) — Measured ~7000 MB/s on Slots 1-2 and ~1700-1900 MB/s on Slots 3-4; single 10GbE port remains network ceiling (~1250 MB/s).

## Engineering Notes
4-bay all-flash NAS with asymmetric M.2 wiring: Slots 1-2 run PCIe 4.0 x4, Slots 3-4 drop to PCIe 3.0 x2.

## Sources
- https://nas.ugreen.com/products/ugreen-nasync-dxp480t-plus-nas-storage
- https://www.ugnas.com/products-detail/id-33.html
