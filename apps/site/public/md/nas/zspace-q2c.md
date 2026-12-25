# ZSpace (极空间) Q2C

- **Canonical URL**: https://naswiki.com/nas/zspace-q2c/
- **Brand**: ZSpace (极空间) (`zspace`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: compact — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
- **Operating System**: ZOS (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Rockchip RK3568 (ARM Cortex-A55) (4C/4T, ARMv8.2 (Cortex-A55))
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
- **PCIe Expansion**: `none` — No PCIe slot.
- **Power (Sleep / Idle / Load)**: 4.2W / 9.5W / 15.5W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 20.5 dBA / 23 dBA

## Engineering Notes
Entry-level 2-bay consumer backup box with 1GbE and zero M.2 slots.

## Sources
- https://www.zspace.cn/q2c
