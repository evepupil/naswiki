# Synology DiskStation DS425+

- **Canonical URL**: https://naswiki.com/nas/synology-ds425-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: DSM 7.3 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron J4125 (4C/4T, x86_64 (Gemini Lake Refresh))
- **Integrated GPU**: Yes (Intel UHD Graphics 600)
- **Estimated 4K HDR Hardware Streams**: 2 (tier: `quicksync_basic`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `hcl_required_pool`
- **Minimum OS Version for Policy**: DSM 7.3+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_enable_M2_volume)
- **Policy Notes**: DSM 7.3 (2025-10-08) reopened SATA bays; M.2 NVMe storage pools and caches remain HCL-locked without community script.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 2 GB (DDR4, SO-DIMM)
- **Physical Slots**: 1 slot(s) (2 GB soldered onboard)
- **Official Max RAM**: 6 GB
- **Community Verified Max RAM**: 18 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2GB soldered plus 1 DDR4 SO-DIMM slot; official max 6GB, community verified +16GB (18GB total).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `hcl_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `hcl_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45), 1x 1GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe or 10GbE upgrade slot.
- **Power (Sleep / Idle / Load)**: 6.1W / 19.5W / 28.25W (confidence: `official`)
- **Noise (Idle / Load)**: 21.6 dBA / 23.5 dBA

## Verified Compatibility Notes
- **Third-party M.2 NVMe SSD (e.g. WD Red SN700 / Samsung 990 PRO)** (`nvme`): official=`unsupported`, community=`works_with_script` (DSM 7.3+) — DSM 7.3 still blocks non-HCL M.2 NVMe drives for both storage pools and SSD cache without 007revad script.
- **WD Red Plus 8TB CMR (WD80EFPX)** (`hdd`): official=`supported`, community=`verified_working` (DSM 7.3+) — Confirmed working for storage pool creation after DSM 7.3 (2025-10-08) reopened SATA bays on 2025 Plus desktop units.

## Engineering Notes
Updates DS423+ with 1x 2.5GbE port while retaining legacy J4125 CPU and no expansion port.

## Sources
- https://www.synology.cn/zh-cn/products/DS425+
- https://www.synology.com/en-global/releaseNote/DSM
