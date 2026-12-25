# QNAP TS-262-4G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-262/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 14 bays via `usb_generic`)
- **Operating System**: QTS 5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Celeron N4505 (2C/2T, x86_64 (Jasper Lake))
- **Integrated GPU**: Yes (Intel UHD Graphics (16 EU))
- **Estimated 4K HDR Hardware Streams**: 2 (tier: `quicksync_basic`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=false, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe storage pool support.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 4 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: Since 2024/01 ships with 4GB across 2x DDR4 SO-DIMM slots (16GB official max).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 10mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 10mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 1x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen3_x2_half` — 1x PCIe Gen3 x2 slot supports 10GbE NIC or QM2 M.2 card.
- **Power (Sleep / Idle / Load)**: 8.2W / 10.5W / 12.45W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Low-wattage 2-bay dual-core N4505 with QuickSync HDMI 2.1 and PCIe Gen3 x2 expandability.

## Sources
- https://www.qnap.com/en/product/ts-262/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-262.json
