# ZSpace (极空间) Z423 旗舰版

- **Canonical URL**: https://naswiki.com/nas/zspace-z423-flagship/
- **Brand**: ZSpace (极空间) (`zspace`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `usb_generic`)
- **Operating System**: ZOS (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen 7 5825U (8C/16T, x86_64 (Zen 3 Barcelo))
- **Integrated GPU**: Yes (AMD Radeon Graphics (8 CU Vega))
- **Estimated 4K HDR Hardware Streams**: 2 (tier: `software_only`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe pools; flagship consumer ZOS model.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 32 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2 DDR4 SO-DIMM slots; community verified up to 64GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x4 (max ~3200 MB/s), usage: `open_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (rj45), 1x 2.5GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Built-in 10GbE + 2.5GbE; no add-in PCIe slot.
- **Power (Sleep / Idle / Load)**: 13.5W / 28W / 62W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 25 dBA / 31 dBA

## Engineering Notes
Flagship Ryzen 7 5825U consumer NAS with 10GbE, 32GB stock RAM, and bundled UPS accessory on select SKUs.

## Sources
- https://www.zspace.cn/z423
