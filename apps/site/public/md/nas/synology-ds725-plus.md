# Synology DiskStation DS725+

- **Canonical URL**: https://naswiki.com/nas/synology-ds725-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 7 bays via `usbc_proprietary_dx525`)
- **Operating System**: DSM 7.3 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded R1600 (2C/4T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `hcl_required_pool`
- **Minimum OS Version for Policy**: DSM 7.3+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_enable_M2_volume)
- **Policy Notes**: DSM 7.3 (2025-10-08) reopened SATA bays; M.2 NVMe storage pools and caches remain HCL-locked.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `community_consensus`)
- **RAM Notes**: 2 ECC SO-DIMM slots; 32GB official max, community verified 64GB (2x32GB ECC).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `hcl_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `hcl_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45), 1x 1GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — Removed Mini 10GbE upgrade slot present on DS723+.
- **Power (Sleep / Idle / Load)**: 7.87W / 15.2W / 20.41W (confidence: `official`)
- **Noise (Idle / Load)**: 17.9 dBA / 20 dBA

## Verified Compatibility Notes
- **Synology DX525 5-Bay Expansion Unit (USB-C proprietary)** (`expansion_unit`): official=`hcl_verified`, community=`verified_working` (DSM 7.2.2+) — Requires proprietary locking USB-C DX525 cable; legacy eSATA DX517 is incompatible.

## Engineering Notes
2025 2-bay Ryzen R1600 model with 2.5GbE + proprietary USB-C DX525 expansion; no iGPU and no 10GbE upgrade slot.

## Sources
- https://www.synology.cn/zh-cn/products/DS725+
- https://www.synology.com/en-global/releaseNote/DSM
