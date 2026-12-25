# ZSpace (极空间) T2S

- **Canonical URL**: https://naswiki.com/nas/zspace-t2s/
- **Brand**: ZSpace (极空间) (`zspace`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: all_flash — 0x 3.5"/2.5" SATA (max 0 bays via `none`)
- **Operating System**: ZOS (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Rockchip RK3588C (8C/8T, ARMv8.2-A (4x A76 + 4x A55))
- **Integrated GPU**: Yes (ARM Mali-G610 MP4 + VPU)
- **Estimated 4K HDR Hardware Streams**: 1 (tier: `software_only`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Portable dual-M.2 all-flash NAS under ZOS.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (LPDDR4X, soldered_only)
- **Physical Slots**: 0 slot(s) (8 GB soldered onboard)
- **Official Max RAM**: 8 GB
- **Community Verified Max RAM**: 8 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 8GB LPDDR4X soldered onboard; non-upgradeable.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 2mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 2mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe slot.
- **Power (Sleep / Idle / Load)**: 3.5W / 6.5W / 15W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 18.5 dBA / 23 dBA

## Engineering Notes
Upgrades T2 to octa-core Rockchip RK3588C with 8GB RAM, 6 TOPS NPU, and 2.5GbE.

## Sources
- https://www.zspace.cn/t2s
