# TerraMaster F6-424 Max

- **Canonical URL**: https://naswiki.com/nas/terramaster-f6-424-max/
- **Brand**: TerraMaster (`terramaster`)
- **Status / Year**: current (2024)
- **Form Factor / Bays**: desktop — 6x 3.5"/2.5" SATA (max 6 bays via `usb_generic`)
- **Operating System**: TOS 6 (Third-party OS bootable: Yes)
- **Verification**: `official` (verified 2026-12-24)

## CPU & 4K Hardware Transcoding
- **CPU**: Intel Core i5-1235U (10C/12T, x86_64 (Alder Lake-U))
- **Integrated GPU**: Yes (Intel Iris Xe Graphics (80 EU))
- **Estimated 4K HDR Hardware Streams**: 10 (tier: `high_perf`)
- **Codecs**: H.264=true, HEVC 10-bit=true, AV1 Decode=true, AV1 Encode=false
- **Immich AI Acceleration**: `openvino_igpu`

## Drive Lock & Compatibility Policy
- **SATA Drive Lock Policy**: `open`
- **M.2 NVMe Lock Policy**: `open`
- **Minimum OS Version for Policy**: N/A
- **Community Script Workaround**: Not required / None
- **Policy Notes**: Fully open SATA/NVMe compatibility; supports TrueNAS SCALE / Unraid.

## Memory (Official vs Community Unofficial Ceiling)
- **Stock RAM**: 8 GB (DDR5, SO-DIMM)
- **Physical Slots**: 2 slot(s) (0 GB soldered onboard)
- **Official Max RAM**: 64 GB
- **Community Verified Max RAM**: 64 GB
- **ECC Support**: No (confidence: `teardown_verified`)
- **RAM Notes**: 2x DDR5 SO-DIMM slots supporting dual-channel 64GB.

## M.2 NVMe Slots (Per-Slot PCIe Lanes)
- Slot 1: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 5mm
- Slot 2: PCIe Gen4 x4 (max ~7000 MB/s), usage: `open_pool`, clearance 5mm

## Networking, Expansion, Power & Acoustics
- **LAN Ports**: 2x 10GbE (rj45) (max native 10 GbE)
- **PCIe Expansion**: `none` — Dual native 10GBASE-T RJ45 ports built in; no internal PCIe slot.
- **Power (Sleep / Idle / Load)**: 19.5W / 32W / 56W (confidence: `official`)
- **Noise (Idle / Load)**: N/A / N/A

## Engineering Notes
6-bay i5-1235U flagship with dual 10GbE RJ45, 2x DDR5 slots (64GB), and dual PCIe 4.0 x4 M.2 slots.

## Sources
- https://www.terra-master.com/global/products/homesoho-nas/f6-424-max.html
