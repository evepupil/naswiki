# WD My Cloud Home 4TB

- **Canonical URL**: https://naswiki.com/nas/wd-my-cloud-home-4tb/
- **Brand**: Western Digital (My Cloud) (`wd`)
- **Status / Year**: discontinued (2017)
- **Form Factor / Bays**: compact — 1x 3.5"/2.5" SATA (max 1 bays via `none`)
- **Operating System**: My Cloud Home OS (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Realtek RTD1295 (4C/4T, ARMv8-A (Quad Cortex-A53))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `vendor_locked`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: My Cloud Home OS
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Sealed pre-populated single-bay enclosure; not user-serviceable.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 1 GB (DDR3, soldered_only)
- **Physical Slots**: 0 slot(s) (1 GB soldered onboard)
- **Official Max RAM**: 1 GB
- **Community Verified Max RAM**: 1 GB
- **ECC Support**: No (confidence: `community_consensus`)
- **RAM Notes**: 1GB DDR3L soldered onboard.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `none` — Sealed consumer unit.
- **Power (Sleep / Idle / Load)**: 4W / 8W / 12W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Cautionary baseline: sealed cloud-dependent consumer drive lacking local admin UI and proper RAID.

## Sources
- https://www.westerndigital.com/products/cloud-storage/wd-my-cloud-home
