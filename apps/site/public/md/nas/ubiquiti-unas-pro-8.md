# Ubiquiti UniFi UNAS Pro 8

- **Canonical URL**: https://naswiki.com/nas/ubiquiti-unas-pro-8/
- **Brand**: Ubiquiti (`ubiquiti`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: rackmount_2u — 8x 3.5"/2.5" SATA (max 8 bays via `none`)
- **Operating System**: UniFi Drive (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Quad-Core ARM Cortex-A57 (1.7-2.0 GHz) (4C/4T, ARMv8-A (Cortex-A57))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and dual M.2 NVMe cache slots under UniFi Drive.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 16 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (16 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 16 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 16GB fixed onboard memory.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `cache_only`, clearance 4mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `cache_only`, clearance 4mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (sfp_plus), 1x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: N/A / 55W / 220W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Enterprise 2U 8-bay rackmount with dual 10G SFP+ + 10G RJ45, dual hot-swap PSUs, and 2x M.2 NVMe cache.

## Sources
- https://store.ui.com/us/en/products/unas-pro-8
