# Ubiquiti UniFi UNAS 4

- **Canonical URL**: https://naswiki.com/nas/ubiquiti-unas-4/
- **Brand**: Ubiquiti (`ubiquiti`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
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
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and dual M.2 NVMe cache slots under UniFi Drive.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (4 GB soldered onboard)
- **Official Max RAM**: 4 GB
- **Community Verified Max RAM**: 4 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 4GB fixed onboard memory.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `cache_only`, clearance 3.5mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `cache_only`, clearance 3.5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — Powered via PoE+++ (90W adapter included).
- **Power (Sleep / Idle / Load)**: N/A / 22W / 68W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
PoE+++ powered 4-bay desktop UniFi NAS adding RAID 5/6/10 and 2x M.2 NVMe cache.

## Sources
- https://store.ui.com/us/en/products/unas-4
