# Synology DiskStation DS925+

- **Canonical URL**: https://naswiki.com/nas/synology-ds925-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 9 bays via `usbc_proprietary_dx525`)
- **Operating System**: DSM 7.3 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: AMD Ryzen Embedded V1500B (4C/8T, x86_64 (Zen))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `hcl_required_pool`
- **Minimum OS Version for Policy**: DSM 7.3+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_enable_M2_volume)
- **Policy Notes**: Launched locked on DSM 7.2.2; DSM 7.3 (2025-10-08) lifted 3.5/2.5 SATA restrictions while M.2 NVMe storage pools and cache remain HCL-locked.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4_ECC, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 32 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: Yes (confidence: `community_consensus`)
- **RAM Notes**: 2 ECC SO-DIMM slots; 32GB official max, 64GB (2x32GB ECC) verified in community testing.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1300 MB/s), usage: `hcl_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x2 (max ~1300 MB/s), usage: `hcl_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — Removed the Mini 10GbE upgrade slot present on DS923+; capped at dual 2.5GbE.
- **Power (Sleep / Idle / Load)**: 11.8W / 25.4W / 37.9W (confidence: `official`)
- **Noise (Idle / Load)**: 20.5 dBA / 24 dBA

## Verified Compatibility Notes
- **Third-party PCIe NVMe SSD (e.g. Samsung 990 PRO / WD Red SN700)** (`nvme`): official=`unsupported`, community=`works_with_script` (DSM 7.3+) — DSM 7.3 still blocks non-HCL M.2 NVMe drives for storage pools and cache; community script enables full usage.
- **WD Red Plus 8TB CMR (WD80EFPX)** (`hdd`): official=`supported`, community=`verified_working` (DSM 7.3+) — Allowed for storage pool creation and SMART reporting on DSM 7.3+ after the October 2025 SATA policy reversal.

## Engineering Notes
Upgrades to quad-core V1500B and dual 2.5GbE, omits iGPU and Mini 10GbE slot, uses proprietary USB-C DX525 expansion.

## Sources
- https://www.synology.cn/zh-cn/products/DS925+
- https://www.synology.com/en-global/releaseNote/DSM
