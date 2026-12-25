# WD My Cloud EX2 Ultra

- **Canonical URL**: https://naswiki.com/nas/wd-my-cloud-ex2-ultra/
- **Brand**: Western Digital (My Cloud) (`wd`)
- **Status / Year**: discontinued (2016)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
- **Operating System**: My Cloud OS 5 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Marvell Armada 385 (2C/2T, ARMv7-A (Dual Cortex-A9))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open 3.5-inch SATA bays; no M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 1 GB (DDR3, soldered_only)
- **Physical Slots**: 0 slot(s) (1 GB soldered onboard)
- **Official Max RAM**: 1 GB
- **Community Verified Max RAM**: 1 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 1GB DDR3 fixed onboard.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `none` — No PCIe slot.
- **Power (Sleep / Idle / Load)**: 5.5W / 11W / 22W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Legacy 2-bay consumer/SOHO baseline running My Cloud OS 5; slow dual-core ARMv7 CPU.

## Sources
- https://www.westerndigital.com/products/network-attached-storage/wd-my-cloud-expert-series-ex2-ultra
