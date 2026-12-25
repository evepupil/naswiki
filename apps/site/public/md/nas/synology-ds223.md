# Synology DiskStation DS223

- **Canonical URL**: https://naswiki.com/nas/synology-ds223/
- **Brand**: Synology (`synology`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
- **Operating System**: DSM 7.2 / 7.3 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Realtek RTD1619B (4C/4T, ARMv8.2 (Cortex-A55))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA compatibility; no M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 2 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (2 GB soldered onboard)
- **Official Max RAM**: 2 GB
- **Community Verified Max RAM**: 2 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2GB DDR4 soldered onboard; non-upgradeable.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 4.08W / 11.2W / 17.34W (confidence: `official`)
- **Noise (Idle / Load)**: 14.6 dBA / 18 dBA

## Engineering Notes
Quiet ARM-based 2-bay home NAS with Btrfs support but no Docker/QuickSync parity with x86 Plus series.

## Sources
- https://www.synology.cn/zh-cn/products/DS223
