# UGREEN NASync DH4300 Plus

- **Canonical URL**: https://naswiki.com/nas/ugreen-dh4300-plus/
- **Brand**: UGREEN (`ugreen`)
- **Status / Year**: current (2025)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 4 bays via `none`)
- **Operating System**: UGOS Pro (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Rockchip RK3588C (8C/8T, ARMv8.2-A (4x A76 + 4x A55))
- **Integrated GPU**: Yes (ARM Mali-G610 MP4 + VPU)
- **Estimated 4K HDR Hardware Streams**: 1 (tier: `software_only`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA compatibility; no M.2 NVMe slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (LPDDR4X, soldered_only)
- **Physical Slots**: 0 slot(s) (8 GB soldered onboard)
- **Official Max RAM**: 8 GB
- **Community Verified Max RAM**: 8 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 8GB LPDDR4X soldered onboard; non-upgradeable.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 6.5W / 16.5W / 30W (confidence: `community_consensus`)
- **Noise (Idle / Load)**: 21 dBA / 24.5 dBA

## Engineering Notes
Value 4-bay ARM RK3588C NAS with 2.5GbE, Docker support, and 6 TOPS NPU; lacks M.2 slots and VM support.

## Sources
- https://www.ugnas.com/products-detail/id-43.html
- https://nas.ugreen.com
