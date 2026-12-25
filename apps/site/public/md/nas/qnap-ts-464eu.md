# QNAP TS-464eU-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-464eu/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2023)
- **Form Factor / Bays**: rackmount_1u — 4x 3.5"/2.5" SATA (max 16 bays via `usb_generic`)
- **Operating System**: QTS 5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron N5095 (4C/4T, x86_64 (Jasper Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (16 EU))
- **Estimated 4K HDR Hardware Streams**: 3 (tier: `quicksync_hdr`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe compatibility.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: Since 2024/01 ships with 8GB across 2x DDR4 SO-DIMM slots (16GB official max).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 6mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 6mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe slot on short-depth 1U chassis.
- **Power (Sleep / Idle / Load)**: 21.11W / 28W / 35.3W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Short-depth 1U rackmount version of TS-464 retaining N5095 QuickSync and dual M.2 PCIe Gen3 x1 slots.

## Sources
- https://www.qnap.com/en/product/ts-464eu/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-464eU.json
