# QNAP TS-433-4G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-433/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 8 bays via `usb_generic`)
- **Operating System**: QTS 5.2 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Rockchip RK3568 (ARM Cortex-A55) (4C/4T, ARMv8.2 (Cortex-A55))
- **Integrated GPU**: No iGPU — cannot hardware-transcode 4K Plex/Jellyfin
- **Estimated 4K HDR Hardware Streams**: 0 (tier: `none`)
- **Codecs**: H.264=false, HEVC 10-bit=false, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `cpu_only`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA drive support; no M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (4 GB soldered onboard)
- **Official Max RAM**: 4 GB
- **Community Verified Max RAM**: Same as official / unverified
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 4GB onboard RAM (non-expandable).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45), 1x 1GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe expansion slot.
- **Power (Sleep / Idle / Load)**: 8.45W / 15W / 22.54W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Budget 4-bay ARM NAS adding 2.5GbE + 1GbE; low power backup node without 4K transcoding.

## Sources
- https://www.qnap.com/en/product/ts-433/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-433.json
