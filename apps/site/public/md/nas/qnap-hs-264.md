# QNAP HS-264-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-hs-264/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: compact — 2x 3.5"/2.5" SATA (max 6 bays via `usb_generic`)
- **Operating System**: QTS 5.2 (Third-party OS bootable: No)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron N5105 (4C/4T, x86_64 (Jasper Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (24 EU))
- **Estimated 4K HDR Hardware Streams**: 3 (tier: `quicksync_hdr`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `not_applicable`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA bays; fanless chassis design with no M.2 slots.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, soldered_only)
- **Physical Slots**: 0 slot(s) (8 GB soldered onboard)
- **Official Max RAM**: 8 GB
- **Community Verified Max RAM**: Same as official / unverified
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 8GB onboard soldered RAM (non-expandable).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- No onboard M.2 slots.

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe slot.
- **Power (Sleep / Idle / Load)**: 11.32W / 18W / 25W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Fanless living-room set-top NAS with dual 4K@60Hz HDMI 2.0 and N5105 QuickSync.

## Sources
- https://www.qnap.com/en/product/hs-264/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/HS-264.json
