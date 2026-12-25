# Aoostar R7 2-Bay NAS (AMD Ryzen 7 5700U)

- **Canonical URL**: https://naswiki.com/nas/aoostar-r7-5700u/
- **Brand**: Aoostar (`aoostar`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: compact — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
- **Operating System**: Barebone (TrueNAS / Unraid / Windows / Proxmox) (Third-party OS bootable: Yes)
- **Verification**: `community_consensus` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen 7 5700U (8C/16T, x86_64 (Zen 2 Lucienne))
- **Integrated GPU**: Yes (AMD Radeon Graphics (8 CU Vega))
- **Estimated 4K HDR Hardware Streams**: 2 (tier: `software_only`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open x86 BIOS hardware with full TrueNAS SCALE / Unraid compatibility.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: Dual-channel 2x DDR4-3200 SO-DIMM slots supporting up to 64GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x4 (max ~3500 MB/s), usage: `os_and_pool`, clearance 4mm
- Slot 2: PCIe Gen3 x4 (max ~3500 MB/s), usage: `os_and_pool`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — Dual Intel i226-V 2.5GbE; no internal PCIe slot.
- **Power (Sleep / Idle / Load)**: 7.5W / 14W / 38W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Compact 8C/16T 2-bay homelab NAS with dual M.2 2280 PCIe 3.0 x4 slots and dual DDR4 slots.

## Sources
- https://aoostar.com/products/aoostar-r7-2-bay-40t-nas-storage-amd-ryzen-7-5700u-mini-pc
- https://www.starryhope.com/
