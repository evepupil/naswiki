# ZSpace (极空间) T2

- **Canonical URL**: https://naswiki.com/nas/zspace-t2/
- **Brand**: ZSpace (极空间) (`zspace`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA (max 0 bays via `none`)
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
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Portable dual-M.2 all-flash NAS under ZOS.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (4 GB soldered onboard)
- **Official Max RAM**: 4 GB
- **Community Verified Max RAM**: 4 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 4GB soldered onboard; non-upgradeable.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~800 MB/s), usage: `open_pool`, clearance 2mm
- Slot 2: PCIe Gen3 x1 (max ~800 MB/s), usage: `open_pool`, clearance 2mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe slot.
- **Power (Sleep / Idle / Load)**: 3W / 5.8W / 12W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 18 dBA / 22 dBA

## Engineering Notes
Pocket-sized travel all-flash NAS with built-in SD backup, Wi-Fi 6, and dual M.2 NVMe.

## Sources
- https://www.zspace.cn/t2
