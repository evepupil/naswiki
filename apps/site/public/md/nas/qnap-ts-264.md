# QNAP TS-264-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-ts-264/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 2x 3.5"/2.5" SATA (max 14 bays via `usb_generic`)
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
- **Policy Notes**: Open SATA and M.2 NVMe storage pool support.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 16 GB
- **Community Verified Max RAM**: 32 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: Since 2024/01 ships with 8GB SO-DIMM across 2 DDR4 slots (official max 16GB; community verified 32GB).

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 10mm
- Slot 2: PCIe Gen3 x1 (max ~900 MB/s), usage: `open_pool`, clearance 10mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen3_x2_half` — 1x PCIe Gen3 x2 slot supports QNAP 10GbE NIC or QM2 M.2 card (max 190x68.9x18.76mm).
- **Power (Sleep / Idle / Load)**: 18.29W / 22W / 29.09W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
2-bay N5095 NAS with dual 2.5GbE, PCIe Gen3 x2 slot, and dual M.2 PCIe Gen3 x1 slots.

## Sources
- https://www.qnap.com/en/product/ts-264/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TS-264.json
