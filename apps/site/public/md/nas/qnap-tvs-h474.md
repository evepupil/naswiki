# QNAP TVS-h474-PT-8G / i3-8G

- **Canonical URL**: https://naswiki.com/nas/qnap-tvs-h474/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 4x 3.5"/2.5" SATA (max 16 bays via `usb_generic`)
- **Operating System**: QuTS hero h5.2 / QTS 5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i3-12100 (4C/8T, x86_64 (Alder Lake-S))
- **Integrated GPU**: Yes (Intel UHD Graphics 730)
- **Estimated 4K HDR Hardware Streams**: 6 (tier: `quicksync_hdr_av1`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Open SATA and M.2 NVMe support.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2x DDR4 SO-DIMM slots (64GB max). Chipset does not enable ECC mode even if ECC sticks are installed.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 8mm
- Slot 2: PCIe Gen3 x2 (max ~1700 MB/s), usage: `open_pool`, clearance 8mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen4_x8_half` — Slot 1: PCIe Gen4 x16 (physical), Slot 2: PCIe Gen3 x2.
- **Power (Sleep / Idle / Load)**: 34.91W / 52W / 78.57W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
Also offered with Pentium Gold G7400; M.2 slots on 4-bay TVS-h474 are PCIe Gen3 x2 (unlike Gen4 x4 on h674/h874).

## Sources
- https://www.qnap.com/en/product/tvs-h474/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TVS-h474.json
