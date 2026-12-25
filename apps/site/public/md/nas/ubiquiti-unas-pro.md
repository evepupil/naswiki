# Ubiquiti UniFi UNAS Pro

- **Canonical URL**: https://naswiki.com/nas/ubiquiti-unas-pro/
- **Brand**: Ubiquiti (`ubiquiti`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: rackmount_2u — 7x 3.5"/2.5" SATA (max 7 bays via `none`)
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
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open 3.5/2.5 SATA drive support under UniFi Drive; no M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (8 GB soldered onboard)
- **Official Max RAM**: 8 GB
- **Community Verified Max RAM**: 8 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 8GB fixed onboard memory; non-upgradeable.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 10GbE (sfp_plus), 1x 1GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: N/A / 36W / 160W (confidence: `official`)
- **Noise (Idle / Load)**: 28 dBA / 38 dBA

## Engineering Notes
Aggressive $499 7-bay 2U rackmount with 10G SFP+ and UniFi Drive; ARM headless CPU (no Plex/Docker).

## Sources
- https://store.ui.com/us/en/category/all-integrations/products/unas-pro
