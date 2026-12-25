# QNAP TS-216G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-216g/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: compact — 2x 3.5"/2.5" SATA (max 6 bays via `usb_generic`)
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
- **Power (Sleep / Idle / Load)**: 4.97W / 9.5W / 13.91W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Upgrades TS-233 with 4GB RAM and 2.5GbE port at $239; ARM Cortex-A55 with NPU for QNAP photo recognition.

## Sources
- https://www.qnap.com/en/product/ts-216g/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-216G.json
