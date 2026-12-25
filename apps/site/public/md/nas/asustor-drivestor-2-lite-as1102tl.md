# ASUSTOR Drivestor 2 Lite AS1102TL

- **Canonical URL**: https://naswiki.com/nas/asustor-drivestor-2-lite-as1102tl/
- **Brand**: ASUSTOR (`asustor`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 2 bays via `usb_generic`)
- **Operating System**: ADM 4.3 / 5.0 (Third-party OS bootable: No)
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
- **Policy Notes**: Open SATA drive compatibility; no M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 1 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (1 GB soldered onboard)
- **Official Max RAM**: 1 GB
- **Community Verified Max RAM**: 1 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 1GB DDR4 soldered onboard; non-upgradeable.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 1GbE (rj45) (max native 1 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 5.3W / 9.8W / 15.2W (confidence: `official`)
- **Noise (Idle / Load)**: 19.7 dBA / 22 dBA

## Engineering Notes
Budget 2-bay Realtek ARM NAS with 1GbE and Btrfs snapshot support.

## Sources
- https://www.asustor.com/en/product?p_id=81
