# Synology DiskStation DS224+

- **Canonical URL**: https://naswiki.com/nas/synology-ds224-plus/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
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
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA drive compatibility; no built-in M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 2 GB (DDR4, SO-DIMM)
- **Physical Slots**: 1 slot(s) (2 GB soldered onboard)
- **Official Max RAM**: 6 GB
- **Community Verified Max RAM**: 18 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 2GB soldered onboard plus 1 DDR4 SO-DIMM slot; official max 6GB, community verified 18GB (+16GB stick).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 4.41W / 10.5W / 14.69W (confidence: `official`)
- **Noise (Idle / Load)**: 22 dBA / 24 dBA

## Verified Compatibility Notes
- **Crucial 16GB DDR4-2666 SO-DIMM (CT16G4SFRA266)** (`ram`): official=`unlisted`, community=`verified_working` (DSM 7.2+) — Brings DS224+ to 18GB total RAM (2GB soldered + 16GB) despite official 6GB rating.

## Engineering Notes
Upgraded from DS220+'s dual-core J4025 to quad-core J4125 with QuickSync.

## Sources
- https://www.synology.cn/zh-cn/products/DS224+
