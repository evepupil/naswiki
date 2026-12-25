# QNAP TVS-h874-i5-32G

- **Canonical URL**: https://naswiki.com/nas/qnap-tvs-h874/
- **Brand**: QNAP (`qnap`)
- **Status / Year**: current (2022)
- **Form Factor / Bays**: desktop — 8x 3.5"/2.5" SATA (max 24 bays via `usb_generic`)
- **Operating System**: QuTS hero h5.2 / QTS 5.2 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i5-12400 (6C/12T, x86_64 (Alder Lake-S))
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
- **Stock RAM**: 32 GB (DDR4, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `official`)
- **RAM Notes**: 2x DDR4 SO-DIMM slots (64GB max). Higher i9 SKU ships with 64GB and pre-installed dual 10GbE card.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 8mm
- Slot 2: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 8mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 2.5GbE (rj45) (max native 2.5 GbE)
- **PCIe Expansion**: `pcie_gen4_x8_half` — Slot 1: PCIe Gen4 x16, Slot 2: PCIe Gen4 x4 (up to 185x131.15mm).
- **Power (Sleep / Idle / Load)**: 58.13W / 68W / 81.87W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
8-bay flagship QuTS hero ZFS tower with dual PCIe Gen4 x4 M.2 slots and LGA1700 CPU upgradability.

## Sources
- https://www.qnap.com/en/product/tvs-h874/specs/hardware
- https://www.qnap.com/api/v1/compatibility/nas/TVS-h874.json
