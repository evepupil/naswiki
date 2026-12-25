# Synology DiskStation DS225+

- **Canonical URL**: https://naswiki.com/nas/synology-ds225-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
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
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: DSM 7.3+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_HDD_db)
- **Policy Notes**: Launched locked on DSM 7.2.2; DSM 7.3 (2025-10-08) restored third-party 3.5/2.5 SATA drive pools. No built-in M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 2 GB (DDR4, SO-DIMM)
- **Physical Slots**: 1 slot(s) (2 GB soldered onboard)
- **Official Max RAM**: 6 GB
- **Community Verified Max RAM**: 18 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2GB soldered onboard plus 1 DDR4 SO-DIMM slot; official max 6GB (+4GB), community verified +16GB (18GB total).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45), 1x 1GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe or 10GbE upgrade slot.
- **Power (Sleep / Idle / Load)**: 6.08W / 11.4W / 16.98W (confidence: `official`)
- **Noise (Idle / Load)**: 19.6 dBA / 21.5 dBA

## Verified Compatibility Notes
- **WD Red Plus 8TB CMR (WD80EFPX)** (`hdd`): official=`supported`, community=`verified_working` (DSM 7.3+) — Third-party CMR SATA HDD pool creation restored on DSM 7.3+.

## Engineering Notes
2025 2-bay Plus refresh adds 1x 2.5GbE while keeping J4125 QuickSync and zero M.2 slots.

## Sources
- https://www.synology.cn/zh-cn/products/DS225+
- https://www.synology.com/en-global/releaseNote/DSM
