# QNAP TS-253E-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-253e/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 14 bays via `usb_generic`)
- **Operating System**: QTS 5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron J6412 (4C/4T, x86_64 (Elkhart Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (16 EU))
- **Estimated 4K HDR Hardware Streams**: 2 (tier: `quicksync_basic`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Long-availability enterprise SKU (supported through 2029) with open drive compatibility.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: Since 2024/01 ships with 8GB across 2x DDR4 SO-DIMM slots (16GB official max).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 8mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 8mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `none` — No PCIe slot; upgrades onboard M.2 to PCIe Gen3 x2.
- **Power (Sleep / Idle / Load)**: 20.94W / 22.5W / 24.24W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Long-lifecycle 2-bay Celeron J6412 NAS (note QNAP only manufactures TS-253E and TS-453E; no TS-653E exists officially).

## Sources
- https://www.qnap.com/en/product/ts-253e/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-253E.json
