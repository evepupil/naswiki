# Ubiquiti UniFi UNAS Pro 4

- **Canonical URL**: https://naswiki.com/nas/ubiquiti-unas-pro-4/
- **Brand**: Ubiquiti (`ubiquiti`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: rackmount_1u — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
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
- **Stock RAM**: 8 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (8 GB soldered onboard)
- **Official Max RAM**: 8 GB
- **Community Verified Max RAM**: 8 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 8GB fixed onboard memory.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `cache_only`, clearance 3.5mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `cache_only`, clearance 3.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (sfp_plus), 1x 1GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: N/A / 30W / 120W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
1U 4-bay rackmount with dual 10G SFP+ and 2x M.2 NVMe cache; pure ARM file server.

## Sources
- https://store.ui.com/us/en/products/unas-pro-4
