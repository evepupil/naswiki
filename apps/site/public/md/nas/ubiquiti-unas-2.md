# Ubiquiti UniFi UNAS 2

- **Canonical URL**: https://naswiki.com/nas/ubiquiti-unas-2/
- **Brand**: Ubiquiti (`ubiquiti`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `none`)
- **Operating System**: UniFi Drive (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Quad-Core ARM Cortex-A55 (1.7 GHz) (4C/4T, ARMv8.2-A (Cortex-A55))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open 3.5-inch SATA bays under UniFi Drive; no M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (4 GB soldered onboard)
- **Official Max RAM**: 4 GB
- **Community Verified Max RAM**: 4 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 4GB fixed onboard memory.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — Powered via PoE++ (60W adapter included).
- **Power (Sleep / Idle / Load)**: N/A / 12W / 36W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
PoE++ powered compact 2-bay UniFi desktop NAS with 2.5GbE; pure SMB/NFS file storage without transcoding.

## Sources
- https://store.ui.com/us/en/products/unas-2
