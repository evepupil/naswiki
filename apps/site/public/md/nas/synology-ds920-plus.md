# Synology DiskStation DS920+

- **Canonical URL**: https://naswiki.com/nas/synology-ds920-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: discontinued (2020)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 9 bays via `esata_dx517`)
- **Operating System**: DSM 7.2 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron J4125 (4C/4T, x86_64 (Gemini Lake Refresh))
- **Integrated GPU**: Yes (Intel UHD Graphics 600)
- **Estimated 4K HDR Hardware Streams**: 2 (tier: `quicksync_basic`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `cache_only_hcl`
- **Minimum OS Version for Policy**: DSM 7.2+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_enable_M2_volume)
- **Policy Notes**: Official DSM restricts M.2 slots on DS920+ to SSD cache; 007revad script unlocks third-party NVMe storage pools.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, SO-DIMM)
- **Physical Slots**: 1 slot(s) (4 GB soldered onboard)
- **Official Max RAM**: 8 GB
- **Community Verified Max RAM**: 20 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 4GB soldered onboard plus 1 free SO-DIMM slot; community widely verifies +16GB (20GB total).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `cache_only`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `cache_only`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `none` — No PCIe or Mini 10GbE upgrade slot; USB 2.5GbE adapters require third-party drivers.
- **Power (Sleep / Idle / Load)**: 9.7W / 22W / 32.2W (confidence: `official`)
- **Noise (Idle / Load)**: 19.8 dBA / 23 dBA

## Engineering Notes
Classic Plex QuickSync baseline; upgrading to DS923+ or DS925+ removes the integrated GPU.

## Sources
- https://www.synology.cn/zh-cn/products/DS920+
- https://github.com/007revad/Synology_enable_M2_volume
