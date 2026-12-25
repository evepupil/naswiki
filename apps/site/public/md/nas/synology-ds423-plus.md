# Synology DiskStation DS423+

- **Canonical URL**: https://naswiki.com/nas/synology-ds423-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: DSM 7.2 / 7.3 (Third-party OS bootable: No)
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
- **Minimum OS Version for Policy**: DSM 7.2+
- **Community Script Workaround**: Available (https://github.com/007revad/Synology_enable_M2_volume)
- **Policy Notes**: Official NVMe storage pools require Synology SNV3400/3410 drives; third-party NVMe pools require community script.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 2 GB (DDR4, SO-DIMM)
- **Physical Slots**: 1 slot(s) (2 GB soldered onboard)
- **Official Max RAM**: 6 GB
- **Community Verified Max RAM**: 18 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2GB soldered plus 1 SO-DIMM slot; official max is 6GB (+4GB) while community widely runs +16GB (18GB total).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `hcl_pool`, clearance 3mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `hcl_pool`, clearance 3mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `none` — No PCIe or 10GbE expansion slot.
- **Power (Sleep / Idle / Load)**: 8.45W / 20.5W / 28.3W (confidence: `official`)
- **Noise (Idle / Load)**: 19.8 dBA / 22.5 dBA

## Verified Compatibility Notes
- **Crucial 16GB DDR4-2666 SO-DIMM (CT16G4SFRA266)** (`ram`): official=`unlisted`, community=`verified_working` (DSM 7.2+) — Brings DS423+ to 18GB total (2GB soldered + 16GB); runs without DSM memory warning on most units.

## Engineering Notes
Retains Intel J4125 QuickSync for Plex/Jellyfin while omitting expansion port and 2.5GbE.

## Sources
- https://www.synology.cn/zh-cn/products/DS423+
- https://github.com/007revad/Synology_enable_M2_volume
