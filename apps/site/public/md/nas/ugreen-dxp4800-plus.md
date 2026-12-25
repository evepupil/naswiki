# UGREEN NASync DXP4800 Plus

- **Canonical URL**: https://naswiki.com/nas/ugreen-dxp4800-plus/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: UGOS Pro (Third-party OS bootable: Yes)
- **Verification**: `teardown_verified` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Pentium Gold 8505 (5C/6T, x86_64 (Alder Lake-U))
- **Integrated GPU**: Yes (Intel UHD Graphics (48 EU))
- **Estimated 4K HDR Hardware Streams**: 8 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open SATA and M.2 NVMe storage pool support; bootable with TrueNAS SCALE or Unraid.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: 2 accessible DDR5-4800 SO-DIMM slots under bottom cover; ships with 1x8GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 2.5mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 2.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 1x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Native 10GbE + 2.5GbE built in; no internal PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 13W / 27.5W / 48W (confidence: `teardown_verified`)
- **Noise (Idle / Load)**: 23.5 dBA / 28 dBA

## Verified Compatibility Notes
- **2x Crucial 32GB DDR5-4800 SO-DIMM (64GB kit)** (`ram`): official=`supported`, community=`verified_working` (UGOS Pro 1.0+) — Full dual-channel 64GB DDR5 upgrade verified under UGOS Pro, TrueNAS SCALE, and Proxmox.
- **Low-profile M.2 2280 NVMe SSD (bare or <=2.5mm pad)** (`nvme`): official=`supported`, community=`verified_working` (UGOS Pro 1.0+) — Bottom metal cover clearance restricts heatsink height to ~2.5mm thermal pads; tall desktop heatsinks will not close.
- **WD Red Plus 8TB CMR (WD80EFPX)** (`hdd`): official=`hcl_verified`, community=`verified_working` (UGOS Pro 1.0+) — Verified quiet CMR drive under UGOS Pro and TrueNAS SCALE.

## Engineering Notes
Watch asymmetric M.2 wiring: Slot 1 is PCIe 4.0 x4 while Slot 2 drops to PCIe 3.0 x2.

## Sources
- https://nas.ugreen.com/products/ugreen-nasync-dxp4800-plus-nas-storage
- https://www.ugnas.com/products-detail/id-39.html
